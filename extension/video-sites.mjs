import {readObject,publicText} from "./page-data.mjs";

export const videoSites={
  kuaishou:{name:"快手",referer:"https://www.kuaishou.com/",
    domains:["kuaishou.com","kwai.net","kwaicdn.com","kwaivod.com","gifshow.com","ksapisrv.com","kspkg.com",
      "yximgs.com","kwimgs.com","kwaivideo.com","ksyungslb.com","kwai.com","ks-cdn.com","wskwai.com"]},
  ixigua:{name:"西瓜视频",referer:"https://www.ixigua.com/",
    domains:["ixigua.com","ixiguavideo.com","bytecdn.cn","bytedance.com","toutiaovod.com","toutiao.com",
      "zjcdn.com","byteimg.com","douyinvod.com","pstatp.com","snssdk.com","bytegoofy.com","volccdn.com"]}
};

export function shortSite(value) {
  let url;
  try {url=new URL(value);} catch {return null;}
  if (!/^https?:$/.test(url.protocol)||url.username||url.password||url.port) return null;
  const host=url.hostname, path=url.pathname;
  let site,id,short=false;
  if (/^(?:(?:www|m|c|v|v\.m|photo)\.)?(?:kuaishou|chenzhongtech|gifshow)\.com$/.test(host)) {
    site="kuaishou";
    id=path.match(/^\/(?:short-video|photo|fw\/photo|fw\/long-video|shortvideo)\/([\w-]{5,80})\/?$/)?.[1];
    if (!id) short=/^\/(?:f|s)\/[\w-]{3,80}\/?$/.test(path) ||
      (host.startsWith("v.") && /^\/[\w-]{3,80}\/?$/.test(path));
  } else if (/^(?:(?:www|m|v)\.)?(?:ixigua|toutiao)\.com$/.test(host)) {
    site="ixigua";
    id=path.match(/^\/(?:video\/|i|group\/|share\/video\/|embed\/)?(\d{10,22})\/?$/)?.[1];
    if (!id) short=host.startsWith("v.") && /^\/[\w-]{3,80}\/?$/.test(path);
  }
  if (!id && !short) return null;
  url.protocol="https:";
  url.hash="";
  return {site,id,short,url:url.href};
}

function trusted(site,value) {
  if (typeof value!=="string" || value.length>12288) return "";
  try {
    if (site==="ixigua" && /^[\w+/=-]+$/.test(value))
      value=atob(value.replace(/-/g,"+").replace(/_/g,"/"));
    const url=new URL(value.replace(/^\/\//,"https://").replace(/&amp;/g,"&"));
    if (!/^https?:$/.test(url.protocol)||url.username||url.password||url.port||
        !videoSites[site].domains.some(domain=>url.hostname===domain||url.hostname.endsWith("."+domain))) return "";
    url.protocol="https:";
    url.hash="";
    return url.href;
  } catch {return "";}
}

function collectData(html) {
  const states=[];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    let [,attrs,script]=match;
    if (/id\s*=\s*["'](?:RENDER_DATA|__NEXT_DATA__|__NUXT_DATA__)["']|type\s*=\s*["']application\/(?:ld\+)?json["']/i.test(attrs)) {
      try {
        if (/^\s*%/i.test(script)) script=decodeURIComponent(script.trim());
        states.push(readObject(script,0));
      } catch { /* 跳过残缺的内嵌数据。 */ }
    } else {
      const mark=/(?:__APOLLO_STATE__|INIT_STATE|__INITIAL_STATE__|_SSR_HYDRATED_DATA|__SSR_HYDRATED_DATA__|__INITIAL_DATA__|__NEXT_DATA__|__INIT_PROPS__|__DATA__)\s*=\s*/g;
      let count=0;
      for (const hit of script.matchAll(mark)) {
        if (++count>8) break;
        states.push(readObject(script,hit.index+hit[0].length));
      }
    }
    if (states.length>80) break;
  }
  const tags={};
  for (const meta of html.matchAll(/<meta\b([^>]{1,16000})>/gi)) {
    const fields={};
    for (const attr of meta[1].matchAll(/([\w-]+)\s*=\s*(["'])(.*?)\2/gi)) fields[attr[1].toLowerCase()]=attr[3];
    const key=fields.property||fields.name;
    if (key?.startsWith("og:") && fields.content) tags[key]=fields.content.replace(/&amp;/g,"&");
  }
  return {states:states.filter(Boolean),tags};
}

const array=value=>Array.isArray(value)?value:value==null?[]:[value];
const number=value=>Number.isFinite(+value) && +value>0 && +value<1000000 ? +value : 0;
const restricted=obj=>obj && [obj.isPrivate,obj.is_private,obj.private,obj.isLive,obj.is_live,obj.drm,
  obj.is_drm,obj.encrypted,obj.isEncrypted,obj.is_pay,obj.need_pay,obj.needLogin,obj.isDeleted]
  .some(x=>x && x!=="0" && x!=="false");

export function parseShort(target,page) {
  const {site,id}=target;
  const {states,tags}=collectData(page.html||"");
  const found=new Map(), playlists=new Set();
  let name="",image="",denied=false,mismatch=false,matched=false;
  function add(value,info={},parent={},sound="") {
    const url=trusted(site,value);
    if (!url || found.has(url) || restricted(info) || restricted(parent) || found.size>=25) return;
    const path=new URL(url).pathname;
    if (/\.(?:m3u8)$/i.test(path)) {playlists.add(url);return;}
    if (/\.(?:mpd|ts|m4a|mp3|json|html|jpg|png|webp|jpeg|gif)$/i.test(path) || (!sound && /\.m4s$/i.test(path))) return;
    if ((new URL(url).hostname===new URL(target.url).hostname && path===new URL(target.url).pathname)) return;
    const height=number(info.height||info.vheight||parseInt(info.definition)||parent.height||parent.videoHeight);
    const width=number(info.width||info.vwidth||parent.width||parent.videoWidth);
    const duration=number(info.durationSeconds||parent.durationSeconds||parent.video_duration||
      (site==="kuaishou" ? Number(parent.duration)/1000 : parent.duration));
    const label=info.qualityLabel || info.qualityType || info.definition || info.quality;
    const format=height ? height+"p" : typeof label==="string" ? label.slice(0,15) : "MP4";
    const item={url,height,width,duration,format,kind:"视频",source:site,downloadable:true,
      protocol:sound?"DASH":"直链",fps:number(info.fps),bitrate:number(info.avgBitrate||info.bitrate)};
    if (sound) Object.assign(item,{requiresMux:true,pair:{video:url,audio:sound}});
    found.set(url,item);
  }
  function media(video) {
    if (!video || typeof video!=="object" || restricted(video)) return;
    const resource=video.videoResource || video.video_resource || {};
    if (restricted(resource)) {denied=true;return;}
    const address=item=>[item.main_url,item.mainUrl,item.url,item.backup_url_1,item.backupUrl].map(v=>trusted(site,v)).find(Boolean);
    const dash=resource.dash || video.dynamic_video;
    if (site==="ixigua" && dash && !restricted(dash)) {
      const allowed=item=>item && !restricted(item) && !item.encrypt;
      const audio=array(dash.dynamic_audio_list || dash.audio_list).filter(allowed)
        .sort((a,b)=>number(b.bitrate)-number(a.bitrate)).map(address).find(Boolean);
      if (audio) for (const item of array(dash.dynamic_video_list || dash.video_list).filter(allowed))
        add(address(item),item,video,audio);
    }
    const list=resource.normal?.video_list || resource.video_list || video.video_list || video.videoList || {};
    for (const item of Object.values(list)) {
      if (!item || typeof item!=="object" || restricted(item) || item.encrypt || item.is_dash) continue;
      add(address(item),item,video);
    }
    for (const format of [resource.h264,resource.h265,resource.av1,video.manifest,resource]) {
      if (!format || restricted(format) || !format.adaptationSet) continue;
      const sets=array(format.adaptationSet).filter(x=>x&&!restricted(x));
      const isSound=x=>/audio/i.test(x.contentType||x.mimeType||x.type||x.representation?.[0]?.mimeType||"");
      const audioSets=sets.filter(isSound);
      const audio=audioSets.flatMap(set=>array(set.representation)).filter(x=>x&&!restricted(x))
        .map(x=>trusted(site,x.url||x.baseURL||x.baseUrl)).find(Boolean);
      if (audioSets.length && !audio) continue;
      for (const set of sets.filter(x=>!isSound(x))) {
        for(const item of array(set.representation)) {
          if (!item || restricted(item) || isSound(item)) continue;
          add(item.url||item.baseUrl||item.baseURL,item,video,audio);
        }
      }
    }
    const addresses=[video.playUrl,video.play_url,video.photoUrl,video.contentUrl,
      ...array(video.mainMvUrls),...array(video.playUrls),...array(video.play_addr?.url_list),...array(video.playAddr?.urlList)];
    for (const item of addresses) {
      if (typeof item==="string") add(item,video,video);
      else if (item && !restricted(item)) add(item.url || item.src,item,video);
    }
  }
  // 不遍历推荐列表、广告或用户动态。没有作品编号的节点只接受明确的作品详情字段。
  let count=0;
  function inspect(obj,key,depth,scoped=false) {
    if (!obj || typeof obj!=="object" || depth>16 || ++count>12000) return;
    if (Array.isArray(obj)) {for(const entry of obj.slice(0,120)) inspect(entry,key,depth+1,scoped);return;}
    const photo=site==="kuaishou" && (/photo/i.test(key) || obj.mainMvUrls || obj.playUrl || obj.videoResource);
    const actual=site==="kuaishou" ? (obj.photoId||obj.photo_id||(photo?obj.id:"")) :
      (obj.group_id||obj.groupId||obj.item_id||obj.itemId||(/packerData|videoInfo/i.test(key)?obj.id:""));
    if (actual && id && String(actual)!==id) {mismatch=true;return;}
    if (obj["@type"]==="VideoObject" && obj.url && shortSite(obj.url)?.id && shortSite(obj.url).id!==id) return;
    const detail=!!actual || scoped || obj["@type"]==="VideoObject" ||
      /^(?:photo|photoInfo|shortVideo|videoInfo|packerData|videoDetail|visionVideoDetail|videoData|videoResource|videoObject)$/i.test(key);
    if (detail && restricted(obj)) {denied=true;return;}
    if (detail) {
      if (actual) matched=true;
      name ||= obj.caption || obj.title || obj.videoTitle || (obj["@type"]==="VideoObject" && obj.name) || "";
      image ||= obj.coverUrl || obj.poster || obj.cover?.url || obj.thumbnailUrl || "";
      media(obj);
    }
    for (const [field,value] of Object.entries(obj)) {
      if (/recommend|related|suggest|advert|comment|hotList|feedList|playlist|author|userInfo|moreVideo/i.test(field)) continue;
      if (field==="videoResource" || field==="video_resource") {if (!detail && !depth) media(obj); continue;}
      if (["video_list","videoList","mainMvUrls","playUrls","manifest","play_addr","playAddr"].includes(field)) continue;
      if (value && typeof value==="object") inspect(value,field,depth+1,detail);
    }
  }
  for (const state of states) inspect(state,"",0);
  if (denied || (mismatch && !matched)) throw Error("页面作品编号不符，或当前作品未提供公开下载。");
  if (!found.size) {
    add(tags["og:video:secure_url"]||tags["og:video:url"]||tags["og:video"],{width:tags["og:video:width"],height:tags["og:video:height"]});
    if (!found.size && page.media) add(page.media.url,page.media,page.media);
  }
  const title=String(name||tags["og:title"]||page.title||videoSites[site].name+" "+(id||"视频")).trim().slice(0,120);
  const poster=trusted(site,array(image)[0]||tags["og:image"]||page.media?.poster);
  const items=[...found.values()].sort((a,b)=>b.height-a.height||b.bitrate-a.bitrate).map(item=>({...item,name:title,poster}));
  return {pageUrl:target.url,title,poster,items,playlists:[...playlists].slice(0,2)};
}

// 仅在用户正在查看同一条作品时读取已有播放器，不读取账号资料或登录信息。
async function currentPage(target) {
  if (!target.id || !globalThis.chrome?.scripting) return null;
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const active=shortSite(tab?.url);
  if (active?.site!==target.site || active.id!==target.id) return null;
  const [frame]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>{
    const list=[...document.querySelectorAll("video")].filter(el=>{
      const box=el.getBoundingClientRect();
      return box.width>60 && box.height>60 && box.bottom>0 && box.right>0 && box.top<innerHeight && box.left<innerWidth;
    });
    const playing=list.filter(el=>!el.paused && !el.ended);
    const video=playing.length===1 ? playing[0] : list.length===1 ? list[0] : null;
    if (video?.mediaKeys || /验证|登录后|私密|已删除/.test(document.title)) return null;
    let html="";
    for (const script of document.scripts) {
      if (script.src || !/^(?:RENDER_DATA|__NEXT_DATA__)$/.test(script.id) && !/application\/(?:ld\+)?json/.test(script.type) &&
          !/(?:__APOLLO_STATE__|INIT_STATE|__INITIAL_STATE__|_SSR_HYDRATED_DATA|__NEXT_DATA__)\s*=/.test(script.textContent)) continue;
      if (html.length+script.textContent.length<6000000) html+=script.outerHTML;
    }
    return {url:location.href,title:document.title,html,media:video && {url:video.currentSrc||video.src,
      width:video.videoWidth,height:video.videoHeight,durationSeconds:video.duration,poster:video.poster}};
  }});
  const page=frame?.result, after=shortSite(page?.url);
  return after?.site===target.site && after.id===target.id ? page : null;
}

export async function resolveShort(input,resolveHls,load=publicText,read=currentPage) {
  let target=shortSite(input);
  if (!target) throw Error("请粘贴快手或西瓜视频的具体作品链接。");
  const provider=videoSites[target.site];
  const finish=async page=>{
    const {playlists,...result}=parseShort(target,page);
    if (result.items.length) return result;
    for (const url of playlists) {
      try {
        const hls=await resolveHls({url,title:result.title,poster:result.poster,pageUrl:target.url});
        if (hls.items?.length) return {...result,items:hls.items};
      } catch { /* 只使用原有点播解析器认可的清单。 */ }
    }
    return null;
  };
  let page;
  try {page=await load(target.url);} catch { /* 当前页可能已经加载完成。 */ }
  if (page) {
    const next=shortSite(page.url);
    if (!next || next.site!==target.site || (target.id && next.id!==target.id))
      throw Error(provider.name+"跳转后未找到同一作品，请打开正确的详情页后重试。");
    target=next;
    const result=await finish(page);
    if (result) return result;
  }
  const active=await read(target).catch(()=>null);
  if (active) {
    const result=await finish(active);
    if (result) return result;
  }
  throw Error(provider.name+"未提供可保存的公开地址。请在浏览器打开该作品并播放，再点“读取当前页”。");
}
