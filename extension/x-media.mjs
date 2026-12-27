/* 只使用公开帖子信息和正在显示的播放器。按作品、媒体编号匹配，排除评论、推荐和历史分片。 */
const host=/^(?:(?:www|mobile|m)\.)?(?:x|twitter)\.com$/;
export function isX(value) {
  try {
    const u=new URL(value);
    return /^https?:$/.test(u.protocol) && !u.port && !u.username && !u.password && host.test(u.hostname);
  } catch {return false;}
}
export function xId(value) {
  if (!isX(value)) return null;
  return new URL(value).pathname.match(/^\/(?:[\w]+\/status(?:es)?|i\/web\/status)\/(\d{1,20})(?:\/|$)/i)?.[1]||null;
}
function mediaKey(value) {
  try {
    const u=new URL(value);
    if (!["pbs.twimg.com","video.twimg.com"].includes(u.hostname) || u.protocol!=="https:" || u.port || u.username || u.password) return "";
    const match=/^\/(ext_tw_video|amplify_video|tweet_video)(?:_thumb)?\/([\w-]+)(?:\.[a-z0-9]+)?(?:\/|$)/i.exec(u.pathname);
    return match?match[1]+"/"+match[2]:"";
  } catch {return "";}
}
export function xResource(value) {
  if (typeof value!=="string" || value.length>8192) return null;
  try {
    const u=new URL(value);
    if (u.protocol!=="https:" || u.hostname!=="video.twimg.com" || u.port || u.username || u.password) return null;
    const path=u.pathname;
    // 播放器缓存的音轨、初始化文件和分片即便以 mp4 结尾，也不是完整视频。
    if (/\/(?:seg|init|audio|mp4a|chunk|segments?|images?)\/|\/(?:init|chunk|seg[-_]\d+)\.mp4$/i.test(path)) return null;
    const type=/\.m3u8$/i.test(path)?"hls":/\.mp4$/i.test(path)?"mp4":"";
    if (!type) return null;
    u.hash="";
    return {url:u.href,key:mediaKey(u.href),type,master:type==="hls"&&!/\/(?:avc1|hvc1|hevc|av01|vp9|mp4a|aac)(?:[./]|$)|\/\d+x\d+\//i.test(path)};
  } catch {return null;}
}
function videoItem(url,title,part,poster,metadata={}) {
  const dimensions=new URL(url).pathname.match(/\/(\d{2,5})x(\d{2,5})\//);
  const width=Number(dimensions?.[1]||metadata.width)||0,height=Number(dimensions?.[2]||metadata.height)||0;
  const bitrate=Number(metadata.bitrate)||0,duration=Number(metadata.duration)||0;
  return {url,name:title,source:"x",kind:"视频",protocol:"直链",downloadable:true,width,height,
    format:width&&height?Math.min(width,height)+"p":"MP4",part,poster,bitrate,duration,
    quality:width&&height?width+"×"+height:"MP4",estimatedSize:Math.round(bitrate*duration/8)};
}
const titleOf=value=>String(value||"").replace(/https:\/\/t\.co\/\S+/g,"").trim().slice(0,100)||"X 帖子视频";
export function publicMedia(data,id) {
  if (String(data?.id_str||data?.id)!==id || data?.user?.protected) throw Error("未获取到匹配的公开帖子。");
  const title=titleOf(data.text),items=[],lists=[],seen=new Set();
  let media=data.mediaDetails || data.extended_entities?.media;
  if (!Array.isArray(media) || !media.length) media=data.video?.variants?[{type:"video",video_info:data.video,media_url_https:data.video.poster}]:[];
  for (const [i,item] of media.entries()) {
    if (!["video","animated_gif"].includes(item?.type) || item.drm || item.video_info?.drm) continue;
    const info=item.video_info||item.video||{},poster=item.media_url_https||"";
    for (const variant of Array.isArray(info.variants)?info.variants:[]) {
      const f=xResource(variant?.url||variant?.src);
      if (!f||seen.has(f.url)) continue;
      seen.add(f.url);
      if (f.type==="mp4") items.push(videoItem(f.url,title,i+1,poster,{
        bitrate:variant.bitrate,duration:(info.duration_millis||0)/1000
      }));
      else if (f.master) lists.push({url:f.url,poster,part:i+1});
    }
  }
  return {items,lists,title};
}

// 在扩展隔离环境执行，仅返回当前作品的可见视频信息及媒体域名的候选地址。
export function readXPlayer(requested) {
  if (!/^(?:(?:www|mobile|m)\.)?(?:x|twitter)\.com$/.test(location.hostname)) return null;
  const candidates=[];
  const players=[...document.querySelectorAll('video,[data-testid="videoPlayer"],[data-testid="videoComponent"]')];
  const actual=new Set(players.filter(node=>node.tagName==="VIDEO"||!node.querySelector('video,[data-testid="videoComponent"]')));
  for (const [index,node] of players.entries()) {
    if (!actual.has(node)) continue;
    const video=node.tagName==="VIDEO"?node:null;
    if (video?.mediaKeys) continue;
    const box=node.getBoundingClientRect();
    const area=Math.max(0,Math.min(box.right,innerWidth)-Math.max(box.left,0))*
      Math.max(0,Math.min(box.bottom,innerHeight)-Math.max(box.top,0));
    const article=node.closest('article[data-testid="tweet"],article');
    const main=article?.querySelector('a[href*="/status/"] time')?.closest("a") || article?.querySelector('a[href*="/status/"][href$="/analytics"]') || article?.querySelector('a[href*="/status/"]');
    const id=main?.pathname?.match(/\/status\/(\d{1,20})(?:\/|$)/)?.[1];
    const dialog=!!node.closest('[role="dialog"]');
    if (requested && id && requested!==id) continue;
    if (requested && !id && !dialog && actual.size>1) continue;
    if (!requested && (!id || area<1200)) continue;
    if (area===0 && (!requested || id!==requested)) continue;
    const source=video?.currentSrc || video?.src || video?.querySelector("source[src]")?.src || "";
    const wrapper=node.closest('[data-testid="videoPlayer"]')||node.closest('[data-testid="videoComponent"]');
    const poster=video?.poster||wrapper?.querySelector('img[src*="twimg.com"]')?.src||
      wrapper?.querySelector('[style*="pbs.twimg.com"]')?.style.backgroundImage.match(/https:\/\/pbs\.twimg\.com\/[^"')]+/)?.[0]||"";
    const link=node.closest('a[href*="/video/"]')?.pathname || (dialog?location.pathname:"");
    const match=link.match(/\/status\/(\d+)\/video\/([1-9]\d?)\/?$/);
    if (match && match[1]!== (id||requested)) continue;
    candidates.push({index,id:id||requested,part:match?Number(match[2]):0,area,playing:!!video&&!video.paused&&!video.ended,dialog,
      title:article?.querySelector('[data-testid="tweetText"]')?.innerText?.slice(0,160)||"",
      poster,source,width:video?.videoWidth,height:video?.videoHeight,duration:video?.duration||0});
  }
  // 仅用播放状态选中信息流内的帖子。帖子内序号始终按原页面链接和文档顺序确定。
  const best=candidates.slice().sort((a,b)=>Number(b.dialog)-Number(a.dialog)||Number(b.playing)-Number(a.playing)||b.area-a.area)[0];
  const id=requested||best?.id;
  const videos=candidates.filter(v=>v.id===id).slice(0,8);
  const used=new Set(videos.map(v=>v.part));
  let next=1;
  for (const video of videos) {
    if (video.part) continue;
    while (used.has(next)) next++;
    video.part=next++;
  }
  const resources=performance.getEntriesByType("resource").map(r=>r.name)
    .filter(url=>/^https:\/\/video\.twimg\.com\/[^?#]*\.(?:mp4|m3u8)(?:[?#]|$)/i.test(url)).slice(-180);
  return {url:location.href,id,videos,resources};
}

// 播放器有时只暴露临时地址。仅查看当前播放器组件传入的媒体字段，不读取账号、凭据或整页状态。
export function readXVariants(url,targets) {
  if (location.href!==url) return [];
  const nodes=document.querySelectorAll('video,[data-testid="videoPlayer"],[data-testid="videoComponent"]');
  return targets.map(({index,id,poster,source})=>{
    const node=nodes[index],variants=[],seen=new Set();
    if (!node || node.mediaKeys) return [];
    // 两次读取之间页面可能复用同一位置，避免把新渲染的回复识别成原视频。
    if (poster && node.poster && node.poster!==poster) return [];
    if (source && node.currentSrc && node.currentSrc!==source) return [];
    const time=node.closest("article")?.querySelector('a[href*="/status/"] time');
    const owner=time?.closest("a")?.pathname?.match(/\/status\/(\d+)(?:\/|$)/)?.[1];
    if (owner && id!==owner) return [];
    const add=value=>{
      if (!value || typeof value!=="object" || value.drm || value.isDrm || value.protected || seen.has(value)) return;
      seen.add(value);
      const info=value.video_info||value.videoInfo||value;
      if (!Array.isArray(info.variants) || info.drm) return;
      for (const v of info.variants.slice(0,24)) {
        const src=v?.url||v?.src;
        if (variants.length>=24 || typeof src!=="string" || src.length>8192 || !src.startsWith("https://video.twimg.com/")) continue;
        variants.push({url:src,bitrate:Number(v.bitrate)||0,duration:Number(info.duration_millis||0)/1000});
      }
    };
    const read=props=>{
      if (!props || typeof props!=="object") return;
      if (props.tweetId && String(props.tweetId)!==id) return;
      for (const field of ["media","mediaEntity","video","videoInfo","video_info","videoData","mediaItem","videoConfig","source"]) {
        const media=props[field];
        if (Array.isArray(media)) {if (media.length===1) add(media[0]);}
        else add(media);
      }
      add(props);
      const tweet=props.tweet;
      if (tweet?.id_str===id && !tweet.user?.protected) {
        const media=tweet.extended_entities?.media||tweet.mediaDetails||tweet.entities?.media;
        if (Array.isArray(media) && media.length===1) add(media[0]);
      }
    };
    try {
      for (let el=node,level=0;el&&level<15&&!variants.length;el=el.parentElement,level++) {
        const keys=Object.keys(el);
        read(el[keys.find(k=>k.startsWith("__reactProps$"))]);
        let fiber=el[keys.find(k=>k.startsWith("__reactFiber$"))];
        for (let n=0;fiber&&n<32&&!variants.length;n++,fiber=fiber.return) {
          read(fiber.memoizedProps);
          if (fiber.type==="article") break;
        }
        if (el.matches("article")) break;
      }
    } catch { /* 页面重绘时仍可从播放器和播放记录读取。 */ }
    return variants;
  });
}

export function playerMedia(page,extra=[]) {
  const videos=page?.videos||[],title=titleOf(videos[0]?.title);
  const items=[],lists=[],seen=new Set();
  const sources=[...(page?.resources||[]),...extra].map(xResource).filter(Boolean);
  for (const [index,video] of videos.entries()) {
    const part=video.part||index+1;
    const current=xResource(video.source),key=mediaKey(video.poster)||current?.key;
    const matched=key?sources.filter(s=>s.key===key):[];
    const variants=(Array.isArray(video.variants)?video.variants:[]).slice(0,24);
    for (const candidate of [current,...variants.map(v=>xResource(v?.url)),...matched]) {
      if (!candidate || seen.has(candidate.url) || (key && candidate.key && candidate.key!==key)) continue;
      seen.add(candidate.url);
      if (candidate.type==="mp4") {
        const info=variants.find(v=>v?.url===candidate.url);
        items.push(videoItem(candidate.url,title,part,video.poster,{...video,bitrate:info?.bitrate,duration:info?.duration||video.duration}));
      }
      else if (candidate.master || candidate===current) lists.push({url:candidate.url,poster:video.poster,part});
    }
  }
  return {id:page?.id,items,title,lists};
}

export async function resolveXPage({url,tab,previous={},lookup,read,resolveHls}) {
  const requested=xId(url);
  const pick=Number(new URL(url).pathname.match(/\/video\/(\d+)\/?$/)?.[1]||0);
  const samePost=id=>!!id && previous.postAttempt===id && previous.postPart===pick;
  const ready=id=>samePost(id) && previous.items?.length && previous.items.every(item=>item.downloadable);
  if (requested && ready(requested)) return previous;
  let page;
  if (tab && isX(tab.url) && (!requested || requested===xId(tab.url))) {
    try {page=await read(tab.id,requested);} catch { /* 公开帖子仍可独立解析。 */ }
    if (page && (page.url!==tab.url || (requested && page.id!==requested))) page=null;
  }
  const local=playerMedia(page,previous.xResources);
  const id=requested||local.id;
  if (!id) return {items:[],title:"X",scanWarning:"请在 X 播放目标视频，或点开视频所在的帖子后再读取。"};
  const same=samePost(id);
  const matches=item=>!pick || item.part===pick;
  let remote,problem="",checked=previous.postChecked||0;
  if (ready(id)) return previous;
  const hasVariants=local.items.some(matches) && page?.videos.some(v=>matches(v)&&v.variants?.length);
  if (!hasVariants && (!same || Date.now()-checked>30000)) {
    checked=Date.now();
    try {remote=await lookup(id);} catch(error) {problem=error.message;}
  } else problem=previous.xProblem||"";
  const title=remote?.title||local.title;
  // 先锁定目标条目再选择媒体形式。第一个视频的直链不能替代第二个视频的点播清单。
  let items=(remote?.items||[]).filter(matches);
  if (!items.length) items=local.items.filter(matches);
  const lists=[...(remote?.lists||[]),...local.lists].filter(matches).filter((item,index,all)=>all.findIndex(other=>other.url===item.url)===index);
  if (!items.length && lists.length) {
    const list=lists[0];
    if (list.url!==previous.xTriedList || !same || checked!==previous.postChecked) {
      try {
        const data=await resolveHls({url:list.url,pageUrl:url,title,poster:list.poster});
        items=data.items.map(item=>({...item,part:list.part}));
      } catch {problem="已找到播放清单，但暂未确认完整音画。请播放后重新读取。";}
    }
    if (!items.length) items=[{url:list.url,source:"x",protocol:"HLS",downloadable:false,part:list.part,name:title,format:"HLS",kind:"视频"}];
  }
  if (pick>1 || new Set(items.map(i=>i.part)).size>1) {
    items=items.map(item=>({...item,name:title+" · 视频 "+item.part}));
  }
  const usable=items.some(i=>i.downloadable);
  return {items,title,postAttempt:id,postPart:pick,postChecked:checked,xProblem:problem,xTriedList:lists[0]?.url||"",
    scanWarning:usable?"":lists.length?problem||"请重试解析点播流。":
      pick?"尚未找到第 "+pick+" 个视频。请打开目标视频并播放后再读取。":
      (page?.videos?.length?"已定位当前视频，尚未读到完整播放地址。":"当前帖子还没加载视频。")+"请播放原视频，侧栏会继续读取。"};
}
