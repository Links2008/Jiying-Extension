import {readObject,publicText} from "./page-data.mjs";

export function playlistId(value) {
  try {
    const u=new URL(value), id=u.searchParams.get("list");
    if (!/^https?:$/.test(u.protocol)||u.username||u.password||u.port||
        !/^(?:(?:www|m|music)\.youtube\.com|youtube\.com|youtu\.be|(?:www\.)?youtube-nocookie\.com)$/.test(u.hostname)||
        !/^[\w-]{2,128}$/.test(id||"")) return "";
    return id;
  } catch {return "";}
}

function textOf(value) {
  return String(value?.simpleText || value?.content || value?.runs?.map?.(run=>run.text).join("") || "").trim().slice(0,180);
}
// 仅信任 YouTube 官方缩略图域名，防止外域图片混入。
function safeYoutubePoster(list) {
  if (!Array.isArray(list) || !list.length) return "";
  const ordered = [...list].filter(item => typeof item?.url === "string" && item.url.trim());
  if (!ordered.length) return "";
  const preferred = ordered.find(item => Number(item.width) >= 320 && Number(item.width) <= 640) || ordered.at(-1);
  const raw = preferred.url.trim().startsWith("//") ? "https:" + preferred.url.trim() : preferred.url.trim();
  if (raw.length > 2048) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return "";
    const host = url.hostname.toLowerCase();
    return host === "ytimg.com" || host.endsWith(".ytimg.com") || host.endsWith(".ggpht.com") ? url.href : "";
  } catch { return ""; }
}
// 安全解析秒数或形如 4:05 / 1:02:03 的时长文案。
function parseDurationSeconds(rawSeconds, text) {
  const direct = Number(rawSeconds);
  if (Number.isFinite(direct) && direct > 0 && direct < 86400 * 7) return Math.round(direct);
  const match = /^\s*(\d{1,3}):([0-5]\d)(?::([0-5]\d))?\s*$/.exec(String(text || ""));
  if (!match) return 0;
  const total = match[3] !== undefined
    ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3])
    : Number(match[1]) * 60 + Number(match[2]);
  return Number.isFinite(total) && total > 0 && total < 86400 * 7 ? total : 0;
}
function modernDurationText(modern) {
  const overlays = modern?.contentImage?.thumbnailViewModel?.overlays;
  if (!Array.isArray(overlays)) return "";
  for (const overlay of overlays) {
    const badges = overlay?.thumbnailOverlayBadgeViewModel?.thumbnailBadges;
    if (!Array.isArray(badges)) continue;
    for (const badge of badges) {
      const text = badge?.thumbnailBadgeViewModel?.text;
      if (typeof text === "string" && /\d:\d\d/.test(text)) return text;
    }
  }
  return "";
}
function group(data) {
  const rows=list=>Array.isArray(list)&&list.some(item=>item?.playlistVideoRenderer||item?.lockupViewModel);
  const tabs=data.contents?.twoColumnBrowseResultsRenderer?.tabs || data.contents?.singleColumnBrowseResultsRenderer?.tabs || [];
  for (const tab of tabs) {
    const sections=tab.tabRenderer?.content?.sectionListRenderer?.contents;
    if (!Array.isArray(sections)) continue;
    for (const section of sections) {
      const items=section.itemSectionRenderer?.contents;
      if (!Array.isArray(items)) continue;
      const classic=items.find(x=>x.playlistVideoListRenderer)?.playlistVideoListRenderer;
      if (classic) return classic.contents;
      if (rows(items)) return items;
    }
  }
  for (const action of data.onResponseReceivedActions || data.onResponseReceivedEndpoints || []) {
    const items=action.appendContinuationItemsAction?.continuationItems;
    if (rows(items)) return items;
  }
  return data.continuationContents?.playlistVideoListContinuation?.contents || [];
}

export function parseRows(data,id) {
  const actual=data.header?.playlistHeaderRenderer?.playlistId;
  if (actual && actual!==id) throw Error("播放列表编号与返回页面不符。");
  const title=String(data.metadata?.playlistMetadataRenderer?.title||textOf(data.header?.playlistHeaderRenderer?.title)||"").slice(0,150);
  const entries=[];
  let next="",skipped=0;
  for(const item of group(data)) {
    if (!item) continue;
    const token=item.continuationItemRenderer?.continuationEndpoint?.continuationCommand?.token ||
      item.continuationItemViewModel?.continuationCommand?.innertubeCommand?.continuationCommand?.token;
    if (typeof token==="string" && token.length<16000) {next=token;continue;}
    const old=item.playlistVideoRenderer, modern=item.lockupViewModel;
    if (!old && !modern) continue;
    const target=old?.navigationEndpoint?.watchEndpoint || modern?.rendererContext?.commandContext?.onTap?.innertubeCommand?.watchEndpoint;
    if (modern && (modern.contentType!=="LOCKUP_CONTENT_TYPE_VIDEO" || target?.playlistId!==id)) continue;
    if (target?.playlistId && target.playlistId!==id) continue;
    const video=old?.videoId || modern?.contentId;
    const name=textOf(old?.title || modern?.metadata?.lockupMetadataViewModel?.title);
    if (old?.isPlayable===false || !/^[\w-]{11}$/.test(video||"") || (target?.videoId && target.videoId!==video) ||
        !name || /^\[(?:Private video|Deleted video|私人视频|私享视频|已删除的视频)\]$/i.test(name)) {skipped++;continue;}
    const poster = safeYoutubePoster(old?.thumbnail?.thumbnails || modern?.contentImage?.thumbnailViewModel?.image?.sources);
    const duration = parseDurationSeconds(old?.lengthSeconds, textOf(old?.lengthText) || modernDurationText(modern));
    entries.push({video,name,...(poster?{poster}:{}),...(duration>0?{duration}:{})});
  }
  return {entries,next,title,skipped};
}

// 只补充用户已经在同一公开列表页内加载的条目。页面可能还有下一页，保留未读完提示。
async function renderedEntries(id) {
  if (!globalThis.chrome?.scripting) return [];
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if (playlistId(tab?.url)!==id || new URL(tab.url).pathname!=="/playlist") return [];
  const [frame]=await chrome.scripting.executeScript({
    target:{tabId:tab.id},args:[id],func:expected=>{
      const url=new URL(location.href);
      if (!/^(?:(?:www|m)\.)?youtube\.com$/.test(url.hostname) ||
          url.pathname!=="/playlist" || url.searchParams.get("list")!==expected) return [];
      const list=new Map();
      const selectors=["ytd-playlist-video-renderer a#video-title","ytd-item-section-renderer yt-lockup-view-model a[href]",
        "ytd-item-section-renderer .yt-lockup-view-model a[href]","ytm-playlist-video-renderer a[href]"];
      for (const link of document.querySelectorAll(selectors.join(","))) {
        const target=new URL(link.href,location.href),video=target.searchParams.get("v");
        const index=Number(target.searchParams.get("index"));
        const name=(link.title || link.textContent || "").trim().slice(0,180);
        if (target.origin!==url.origin || target.pathname!=="/watch" || target.searchParams.get("list")!==expected ||
            !/^[\w-]{11}$/.test(video||"") || !Number.isSafeInteger(index) || index<1 || !name ||
            /^\[(?:Private video|Deleted video|私人视频|私享视频|已删除的视频)\]$/i.test(name)) continue;
        const card = link.closest("ytd-playlist-video-renderer,yt-lockup-view-model,ytm-playlist-video-renderer");
        const lengthText = card?.querySelector("ytd-thumbnail-overlay-time-status-renderer #text,badge-shape .badge-shape-wiz__text")?.textContent?.trim() || "";
        if (!list.has(index) || link.title || link.closest("h3")) list.set(index,{video,name,index,lengthText});
        if (list.size>=501) break;
      }
      return [...list.values()].sort((a,b)=>a.index-b.index);
    }
  });
  return frame?.result || [];
}

export async function resolvePlaylist(url,load=publicText,read=renderedEntries) {
  const id=playlistId(url);
  if (!id || /^(?:WL|LL|RD.*)$/i.test(id)) throw Error("请使用公开的固定播放列表，暂不支持私人列表和动态混播。");
  const endpoint="https://www.youtube.com/playlist?list="+id;
  let page;
  try {page=await load(endpoint);}
  catch (e) {throw Error("无法读取 YouTube 公开播放列表。"+e.message);}
  if (playlistId(page.url)!==id) throw Error("该播放列表需要登录、确认或已跳转，请先检查链接。");
  const marker=/(?:\bytInitialData|window\["ytInitialData"\])\s*=\s*/.exec(page.html);
  const data=marker&&readObject(page.html,marker.index+marker[0].length);
  if (!data) throw Error("当前网络或页面未返回公开播放列表。");
  const version=/"INNERTUBE_CLIENT_VERSION"\s*:\s*"([\d.]{4,40})"/.exec(page.html)?.[1];
  let result=parseRows(data,id), skipped=0, truncated=false;
  const title=result.title, seen=new Set(), visited=new Set(), entries=[];
  for (;;) {
    skipped+=result.skipped;
    for(const {video,name,poster,duration} of result.entries) {
      if (seen.has(video)) {skipped++;continue;}
      if (entries.length>=500) {truncated=true;break;}
      seen.add(video);
      entries.push({url:"https://www.youtube.com/watch?v="+video,title:name,current:false,
        poster:poster || "https://i.ytimg.com/vi/"+video+"/mqdefault.jpg",
        ...(duration>0?{duration}:{})});
    }
    const token=result.next;
    if (!token || truncated) break;
    if (!version || visited.has(token) || visited.size>=7 || entries.length>=500) {truncated=true;break;}
    visited.add(token);
    try {
      const more=await load("https://www.youtube.com/youtubei/v1/browse?prettyPrint=false",{
        method:"POST",redirect:"error",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({context:{client:{clientName:"WEB",clientVersion:version}},continuation:token})
      });
      result=parseRows(JSON.parse(more.html),id);
      if (!result.entries.length) {truncated=true;break;}
    } catch {truncated=true;break;}
  }
  if (!entries.length) throw Error("没有可读取的公开视频，请检查播放列表是否公开。");
  let fromPage=0;
  if (truncated && entries.length<500) {
    const displayed=await read(id).catch(()=>[]);
    const anchor=displayed.findIndex(row=>row.video===new URL(entries.at(-1).url).searchParams.get("v"));
    if (anchor>=0) for (const {video,name,lengthText} of displayed.slice(anchor+1)) {
      if (entries.length>=500) break;
      if (seen.has(video) || !/^[\w-]{11}$/.test(video||"") || !name) continue;
      seen.add(video);
      const duration=parseDurationSeconds(0,lengthText);
      entries.push({url:"https://www.youtube.com/watch?v="+video,title:name,current:false,
        poster:"https://i.ytimg.com/vi/"+video+"/mqdefault.jpg",
        ...(duration>0?{duration}:{})});
      fromPage++;
    }
  }
  return {title,entries,skipped,truncated,fromPage};
}
