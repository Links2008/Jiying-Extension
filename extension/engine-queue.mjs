// 本机引擎只接受它自己解析出的格式。浏览器重启后使用原链接重新探测，避免把过期选项套到别的作品上。
import {desktopCommand,watchDesktop} from "./desktop-bridge.mjs";
import {inQueue,pendingBatch} from "./batch-queue.mjs";

export function chooseFormat(formats,route,limit) {
  if (route.format) {
    const item=formats.find(v=>v.id===route.format);
    if(!item || (route.height && item.height!==route.height) || (route.width && item.width!==route.width))
      throw Error("原画质已变化，请重新解析后选择。");
    return item;
  }
  function short(f) {return f.width && f.height?Math.min(f.width,f.height):f.height||f.width||0;}
  const sorted=[...formats].sort((a,b)=>short(b)-short(a) || (b.fps||0)-(a.fps||0));
  const pick=limit && sorted.some(short) ? sorted.find(v=>short(v)>0 && short(v)<=limit) : sorted[0];
  if (!pick)throw Error("桌面引擎没有找到符合所选上限的视频格式。");
  return pick;
}
const running = task => task && pendingBatch(task) && task.status==="running";
export function linkEngine({read,get,patch,remove,put,changed,wake}) {
  const send=(op,args)=>desktopCommand("engine",{op,args},wake);
  let syncing=Promise.resolve();
  async function refresh(rows) {
    const map=new Map(rows.map(row=>[row.id,row]));
    const tasks=(await read()).filter(t=>t.kind==="engine" && t.engineId);
    let dirty=false;
    for (const task of tasks) {
      const row=map.get(task.engineId);
      if(!row)continue;
      const status=row.status==="running" ? "downloading" : row.status;
      const artifact=status==="completed" && row.bytes>0 ? {totalBytes:row.bytes,bytesReceived:row.bytes,format:row.format||task.format} : {};
      if (task.status===status && (!artifact.totalBytes || task.totalBytes===artifact.totalBytes) && (status!=="downloading" ||
          (task.progress===row.progress/100 && task.speedBytesPerSecond===row.speed && Date.now()-(task.speedAt||0)<4500)))continue;
      await patch(task.id,t=>t.engineId===row.id ? {...artifact,status, progress:row.progress/100,
        error:row.error||"", speedAt:Date.now(),speedBytesPerSecond:row.speed||0, title:row.name || task.title} : {});
      dirty=true;
    }
    if(dirty)changed();
  }
  watchDesktop((kind,rows)=>{
    if(kind==="engine") {
      syncing=syncing.catch(()=>{}).then(()=>refresh(rows));
      return syncing;
    }
    // 网盘仅把计数同步给主导航，分享、文件名、二维码和登录状态不存入扩展存储。
    const jobs=rows.filter(t=>["running","queued"].includes(t.status));
    return chrome.storage.session.set({driveCounts:{total:rows.length,active:jobs.length}});
  });
  async function restore() {
    const active=(await read()).filter(t=>t.kind==="engine" && inQueue(t));
    if(!active.length)return;
    const result=await send("status").catch(()=>null);
    await syncing.catch(()=>{});
    for(const job of active) if (!result?.tasks?.some(row=>row.id===job.engineId)) {
      await patch(job.id,t=>inQueue(t)?{status:"interrupted",error:"暂未连接桌面引擎，请重新检测后重试。"}:{});
    }
  }

  async function launch(job) {
    const {route,limit,audioOnly,clip}=job.intent;
    let key=route.key, source, format=route;
    const submit=async()=>{
      if(!running(await get(job.id)))throw Error("已取消或暂停。");
      return send("start",{key,format:format.id || route.format,audio:route.audio,audioOnly,clip});
    };
    let remote;
    if (key && (route.format || audioOnly)) {
      try {remote=await submit();}
      catch(err){if(!err.message.includes("已过期"))throw err;}
    }
    if(!remote){
      source=await send("probe",{url:job.originUrl});
      key=source.key;
      if(!audioOnly)format=chooseFormat(source.format,route,limit);
      if(route.audio && !source.audio.some(a=>a.id===route.audio))throw Error("原音轨已变化，请重新解析。");
      remote=await submit();
    }
    const other=(await read()).find(t=>t.kind==="engine"&&t.engineId===remote.id&&t.id!==job.id);
    if(other)return {duplicate:{id:other.id}};
    const task={...job,kind:"engine",status:"queued",phase:"",engineId:remote.id,
      clip, title:source?.title||job.title,folder:"即影/桌面引擎",format:audioOnly?"音频":format.name||job.format,
      width:audioOnly?0:format.width,height:audioOnly?0:format.height,poster:source?.poster||job.poster};
    delete task.intent;
    try {await put(task);}
    catch(err) {await send("cancel",{id:remote.id}).catch(()=>{});throw err;}
    // 极短文件可能在首次轮询前已完成，主动刷新一次。
    send("status").catch(()=>{});
    return {id:task.id};
  }

  async function control(action,task) {
    const id=task.engineId;
    if(action==="show" && task.status==="completed")return send("reveal",{id});
    if(action==="delete" && !inQueue(task)) {
      await send("clear",{id,confirmed:true});
      return remove(task.id);
    }
    if ((action==="cancel" && inQueue(task)) || (action==="retry" && ["interrupted","failed","cancelled"].includes(task.status))) {
      await send(action,{id});await syncing;
      return;
    }
    throw Error("任务状态已变化，请刷新后重试。");
  }
  return {launch,control,restore};
}
