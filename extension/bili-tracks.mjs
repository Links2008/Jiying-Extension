/* 只使用平台为同一条音轨或视频轨列出的地址。不能复用其它集、其它分辨率的分片。 */
import {minParallelBytes,rangedDownload} from "./transfer.mjs";

const domains=/(^|\.)(bilivideo\.com|bilivideo\.cn|bilibili\.com|hdslb\.com)$/;
export function biliUrl(value) {
  try {
    const url=new URL(value);
    if(url.protocol!=="https:" || !domains.test(url.hostname) || url.username || url.password ||
      (url.port && url.port!=="4483") || url.href.length>16384)return null;
    url.hash="";
    return url;
  } catch {return null;}
}
function trackKey(url) {
  return url?.pathname.split("/").pop()?.match(/^(\d+)-\d+-\d+(?:-[\w-]+)?\.(?:m4s|mp4|m4a)$/i)?.[0]||"";
}
export function biliCid(value){
  return trackKey(biliUrl(value)).split("-")[0];
}
function rank(url) {
  if(/^upos-/.test(url.hostname))return 0;
  return /(?:^|\.)(?:mcdn|pcdn)\./.test(url.hostname)||url.port?2:1;
}
export function biliSources(value,backups=[]) {
  const list=[],seen=new Set();
  for(const item of [value,...(Array.isArray(backups)?backups:[backups])]) {
    const url=biliUrl(item);
    if(!url || seen.has(url.href))continue;
    const key=trackKey(list[0]);
    if(key && trackKey(url)!==key)continue;
    list.push(url);seen.add(url.href);
  }
  return list.sort((a,b)=>rank(a)-rank(b)).slice(0,4).map(url=>url.href);
}
export function pairSources(pair,key) {
  return biliSources(pair?.[key],pair?.mirrors?.[key]);
}
export function sameBiliTrack(task,candidate) {
  const old=task?.parameters, key=old?.audioOnly?"audio":"video";
  if(!old?.pair || candidate?.source!=="bilibili" || !candidate.pair)return false;
  const width=task.width||old.width,height=task.height||old.height;
  if(!old.audioOnly && (!height || candidate.height!==height || (width && width!==candidate.width)))return false;
  const before=biliUrl(old.pair[key]),after=biliUrl(candidate.pair[key]);
  if(!before || !after)return false;
  const cid=String(old.cid || biliCid(before)||"");
  const next=String(candidate.cid || biliCid(after)||"");
  if(cid && next && cid!==next)return false;
  if(!cid || !next) {
    if (before.pathname!==after.pathname || before.pathname==="/")return false;
    if (before.hostname!==after.hostname && !trackKey(before))return false;
  }
  const audio=biliCid(candidate.pair.audio),video=biliCid(candidate.pair.video);
  if([audio,video].some(value=>value && (cid||next) && value!==(cid||next)))return false;
  if(old.duration>0 && candidate.duration>0 && Math.abs(old.duration-candidate.duration)>2)return false;
  return true;
}

function issue(message,flags={}) {return Object.assign(new Error(message),flags);}
function headersOf(response,start,previous) {
  const {headers:h,status}=response;
  if(status===429 || (status===503 && h.has("retry-after")))
    throw issue("来源限流（HTTP "+status+"），请稍后再试。",{rateLimited:true});
  if(status!==200 && status!==206)throw issue("来源返回 HTTP "+status+"。",{sourceError:true,status});
  if(!response.body || /^(?:text\/|application\/(?:json|xml|problem\+json))/i.test(h.get("content-type")||""))
    throw issue("来源未返回媒体数据。",{sourceError:true});
  if(h.has("content-encoding") && h.get("content-encoding")!=="identity")throw issue("媒体编码与分段长度不符。",{sourceError:true});
  const length=Number(h.get("content-length")||0);
  if(!Number.isSafeInteger(length) || length<0)throw issue("媒体长度无效。",{sourceError:true});
  const match=/^bytes\s+(\d+)-(\d+)\/(\d+)$/i.exec(h.get("content-range")||"");
  if((status===206 && !match) || (status===200 && (start!==0 || previous || h.has("content-range"))))
    throw issue("来源未按请求返回字节范围。",{sourceError:true});
  const size=match?Number(match[3]):length;
  const end=match?Number(match[2]):size-1;
  if(!Number.isSafeInteger(size) || (match && (Number(match[1])!==start || end<start || end>=size ||
      !Number.isSafeInteger(end) || (length && length!==end-start+1))))
    throw issue("来源分段起止位置或长度不符。",{sourceError:true});
  const etag=h.get("etag"),modified=h.get("last-modified");
  const tag=etag && /^"[^"]*"$/.test(etag)?{name:"etag",value:etag}:
    modified && Date.parse(h.get("date"))-Date.parse(modified)>=60000?{name:"last-modified",value:modified}:null;
  if(previous && (response.url!==previous.resolvedUrl || size!==previous.size ||
    (previous.tag && h.get(previous.tag.name)!==previous.tag.value)))
    throw issue("续传时轨道版本或总长度改变。",{sourceError:true});
  return {size,end,tag,resolvedUrl:response.url,protocol:response.url.startsWith("http:")?"http/1.1":"",
    supports:status===206 || /bytes/i.test(h.get("accept-ranges")||"")};
}

// 每次换源都用新的写入流。只有同一响应地址、连续范围及版本校验通过，才会追加下一段。
async function readSource({file,url,signal,report,threads,schedule,parallel}) {
  const state=await schedule(async()=>{
    signal.throwIfAborted();
    const stream=await file.createWritable();
    const block=new Uint8Array(1024*1024);
    let fill=0,received=0,meta,done=false,last=0,tail=new Uint8Array(),switchAt=0;
    const started=Date.now();
    try {
      for(let index=0;index<16384;index++) {
        signal.throwIfAborted();
        const overlap=meta && !meta.tag?Math.min(4096,tail.length,Math.floor((meta.end+1)/2)):0;
        const start=received-overlap;
        const headers={Range:"bytes="+start+"-"};
        if(meta?.tag)headers["If-Range"]=meta.tag.value;
        const idle=new AbortController();
        let timer,reader,response;
        const arm=ms=>{clearTimeout(timer);timer=setTimeout(()=>idle.abort(),ms);};
        try {
          arm(12000);
          response=await fetch(url,{headers,credentials:"omit",cache:"no-store",signal:AbortSignal.any([signal,idle.signal])});
          const info=headersOf(response,start,meta);
          if(meta && info.end<received)throw issue("下一段没有新数据。",{sourceError:true});
          if(!meta)meta=info;
          reader=response.body.getReader();
          let checked=0;
          const canSplit=parallel && !index && meta.supports && meta.tag && meta.size===meta.end+1;
          while(true){
            arm(30000);
            const chunk=await reader.read();
            signal.throwIfAborted();
            if(chunk.done)break;
            let p=0;
            while(checked<overlap && p<chunk.value.length){
              if(chunk.value[p++]!==tail[tail.length-overlap+checked++])
                throw issue("续传处的媒体内容不一致。",{sourceError:true});
            }
            if(meta.size && received+chunk.value.length-p>info.end+1)
              throw issue("媒体数据超出声明范围。",{sourceError:true});
            while(p<chunk.value.length){
              const take=Math.min(block.length-fill,chunk.value.length-p);
              block.set(chunk.value.subarray(p,p+take),fill);
              fill+=take;received+=take;p+=take;
              if(fill===block.length){
                clearTimeout(timer);
                await stream.write(block);
                if(!meta.tag)tail=block.slice(-4096);
                fill=0;
                const now=Date.now();
                if(now-last>=350){last=now;await report(received,meta.size,1);}
                if(canSplit && now-started>=400 && meta.size-received>=minParallelBytes &&
                  (meta.size-received)*(now-started)/received>1350){switchAt=received;break;}
                arm(30000);
              }
            }
            if(switchAt)break;
          }
          if(switchAt)break;
          if(checked!==overlap || (meta.size && received!==info.end+1))
            throw issue("连接提前结束，轨道未收完整。",{sourceError:true});
          if(!meta.size || received===meta.size)break;
          if(!meta.tag && fill)tail=block.slice(Math.max(0,fill-4096),fill);
          if(!meta.tag && received<2)throw issue("分段太短，无法核对续传内容。",{sourceError:true});
        } catch(error){
          signal.throwIfAborted();
          if(idle.signal.aborted)throw issue("读取超时。",{sourceError:true});
          if(error instanceof TypeError)throw issue("连接中断或来源暂时不可达。",{sourceError:true});
          throw error;
        } finally {
          clearTimeout(timer);
          if(reader){await reader.cancel().catch(()=>{});reader.releaseLock();}
          else if(response?.body)await response.body.cancel().catch(()=>{});
        }
      }
      signal.throwIfAborted();
      if(!received || (!switchAt && meta.size && received!==meta.size))
        throw issue("未读到完整轨道。",{sourceError:true});
      if(fill)await stream.write(block.subarray(0,fill));
      signal.throwIfAborted();
      await stream.close();done=true;
      const result=await file.getFile();
      if(result.size!==received)throw Error("轨道写入长度不符，请检查磁盘空间。");
      return {meta,switchAt,result};
    } finally {if(!done)await stream.abort().catch(()=>{});}
  });
  if(!state.switchAt) {
    await report(state.result.size,state.result.size,1);
    return state.result;
  }
  try {
    return await rangedDownload(file,url,state.meta,threads,signal,report,async()=>{},schedule,"omit",state.switchAt);
  } catch(error){
    signal.throwIfAborted();
    if(error.rateLimited || error.name==="QuotaExceededError")throw error;
    await report(0,0,1);
    return readSource({file,url,signal,report,threads,schedule,parallel:false});
  }
}

export async function downloadBiliTrack({file,pair,key,signal,report,threads=1,schedule=fn=>fn()}) {
  const urls=pairSources(pair,key),label=key==="video"?"视频轨":"音轨";
  if(!urls.length)throw Error("没有可用的 B 站"+label+"地址。");
  let last;
  for(const [index,url] of urls.entries()){
    signal.throwIfAborted();
    if(index)await report(0,0,1);
    try {
      return await readSource({file,url,signal,report,threads,schedule,parallel:threads>1});
    } catch(error){
      signal.throwIfAborted();
      if(!error.sourceError)throw error;
      last=error;
    }
  }
  throw Error("B 站"+label+"读取失败，已尝试 "+urls.length+" 个地址。"+last.message+"请打开原视频后重试。");
}
