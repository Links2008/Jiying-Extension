/* 从公开作品信息中提取候选资源。只使用对应平台的来源，保持用户分享的作品标识。 */
const providers = {
  vimeo: { name: "Vimeo", domains: ["vimeocdn.com","vimeo.com","akamaized.net"] },
  reddit: { name: "Reddit", domains: ["v.redd.it"] },
  dailymotion: { name: "Dailymotion", domains: ["dailymotion.com","dmcdn.net"] }
};

export function identifyMedia(input) {
  let url;
  try { url = new URL(input); } catch { return null; }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port) return null;
  const {hostname: host, pathname:path} = url;
  if (["vimeo.com","www.vimeo.com","player.vimeo.com"].includes(host)) {
    const id = path.match(/^\/(?:(?:video|channels\/[\w-]+)\/)?(\d{1,15})\/?$/)?.[1];
    if (id && !url.searchParams.has("h")) return {site:"vimeo",id,
      endpoint:"https://player.vimeo.com/video/"+id+"/config"};
  }
  if (["www.reddit.com","reddit.com","old.reddit.com","np.reddit.com","m.reddit.com","redd.it"].includes(host)) {
    const id = (host === "redd.it" ? path.match(/^\/([a-z0-9]{3,15})\/?$/i)
      : path.match(/^\/(?:r\/[\w-]+\/)?comments\/([a-z0-9]{3,15})(?:\/|$)/i))?.[1]?.toLowerCase();
    if (id) return {site:"reddit",id,endpoint:"https://www.reddit.com/comments/"+id+".json?raw_json=1"};
  }
  if (["dailymotion.com","www.dailymotion.com","geo.dailymotion.com","dai.ly"].includes(host)) {
    const id = host === "dai.ly" ? path.match(/^\/([a-z0-9]+)\/?$/i)?.[1] :
      path.match(/^\/(?:embed\/)?video\/([a-z0-9]+)(?:_|\/|$)/i)?.[1] ||
      (host === "geo.dailymotion.com" && /^\/player(?:\/[^/]+)?\.html$/.test(path) ? url.searchParams.get("video") : "");
    if (/^[a-z0-9]{3,20}$/i.test(id || "")) return {site:"dailymotion",id,
      endpoint:"https://www.dailymotion.com/player/metadata/video/"+id};
  }
  return null;
}

function trusted(site, value) {
  if (typeof value !== "string" || value.length > 12288) return "";
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      providers[site].domains.some(host => url.hostname === host || url.hostname.endsWith("."+host))
      ? url.href : "";
  } catch { return ""; }
}
function number(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n < 100000 ? n : 0;
}
export function parsePublic({site,id},data) {
  const provider = providers[site];
  const found = new Map(), playlists = new Set();
  let title, poster;
  const direct = (url, item, label) => {
    url = trusted(site,url);
    if (!url || found.has(url)) return;
    const height = number(item.height || parseInt(label)), width = number(item.width);
    found.set(url,{url, width, height, fps:number(item.fps), format:height ? height+"p" : "MP4",
      protocol:"直链", source:site, kind:"视频", downloadable:true});
  };
  const hls = url => { const valid = trusted(site,url); if (valid) playlists.add(valid); };
  if (site === "vimeo") {
    const video=data?.video, files=data?.request?.files;
    if (!video || String(video.id)!==id || !files || video.live_event || files.drm || video.drm)
      throw Error("Vimeo 未提供匹配的公开点播资源。");
    title=video.title;
    poster=video.thumbs?.["640"] || video.thumbs?.base;
    for (const item of Array.isArray(files.progressive) ? files.progressive : []) {
      if (item && !item.drm && (!item.mime || item.mime==="video/mp4")) direct(item.url,item,item.quality);
    }
    const list=files.hls;
    hls(list?.cdns?.[list?.default_cdn]?.url);
    for (const cdn of Object.values(list?.cdns || {})) hls(cdn?.url);
  } else if (site === "reddit") {
    const post=data?.[0]?.data?.children?.[0]?.data;
    if (!post || post.id!==id || post.removed_by_category) throw Error("无法确认 Reddit 帖子或帖子已移除。");
    const read = p => p?.secure_media?.reddit_video || p?.media?.reddit_video;
    const media=read(post) || read(post.crosspost_parent_list?.[0]);
    if (!media || media.is_live || media.drm) throw Error("该帖子没有可读取的 Reddit 原生点播视频。");
    title=post.title;
    hls(media.hls_url);
    // 有声帖的 fallback_url 通常只含视频。仅当平台明确表示原片无声时才可用。
    if (media.has_audio===false) direct(media.fallback_url,media);
  } else if (site === "dailymotion") {
    if (!data || data.error || data.live || data.is_live || data.drm || data.protected ||
        (data.id && String(data.id)!==id)) throw Error("Dailymotion 未提供可用的公开点播资源。");
    title=data.title;
    poster=data.posters?.["720"] || data.posters?.["480"];
    for (const [label,items] of Object.entries(data.qualities || {})) {
      for (const item of Array.isArray(items) ? items : []) {
        if (!item || item.drm || item.protected) continue;
        if (/mpegurl/i.test(item.type)) hls(item.url);
        else if (item.type==="video/mp4") direct(item.url,item,label);
      }
    }
  }
  const name=String(title || provider.name+" "+id).trim().slice(0,120);
  const image=trusted(site,poster);
  const items=[...found.values()].sort((a,b)=>b.height-a.height || b.fps-a.fps)
    .map(item=>({...item,name,poster:image}));
  return {title:name,poster:image,items,playlists:[...playlists].slice(0,2)};
}

export async function resolvePublic(url, provider, resolveHls, request=fetch) {
  const name=providers[provider.site].name;
  let data;
  try {
    const response=await request(provider.endpoint,{credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",
      headers:{Accept:"application/json"},signal:AbortSignal.timeout(9000)});
    if (!response.ok) {
      await response.body?.cancel();
      throw Error(name+" 公开信息请求失败（"+response.status+"），请稍后重试或在原网页读取。");
    }
    if (Number(response.headers.get("content-length"))>4*1024*1024) throw Error("作品信息过大。");
    data=await response.json();
  } catch (error) {
    if (error.message?.startsWith(name)) throw error;
    throw Error(name+" 公开信息暂时不可用，请稍后重试或打开视频网页读取。");
  }
  const {title,poster,items,playlists}=parsePublic(provider,data);
  const base={title,poster,pageUrl:url};
  if (items.length && provider.site!=="reddit") return {...base,items};
  let problem;
  for (const playlist of playlists) {
    try {
      let root=playlist;
      if (provider.site==="dailymotion" && new URL(playlist).hostname==="cdndirector.dailymotion.com") {
        // 先取得清单最终位置，再以此为基准解析相对分片路径。
        const res=await request(playlist,{credentials:"omit",signal:AbortSignal.timeout(8000),referrerPolicy:"no-referrer"});
        await res.body?.cancel();
        root=trusted(provider.site,res.url);
        if (!root || !res.ok) throw Error("播放清单暂时不可用。");
      }
      const result=await resolveHls({...base,url:root});
      if (result.items?.length) return {...result,...base};
    } catch (error) { problem=error; }
  }
  if (items.length) return {...base,items};
  throw Error(name+" · "+(problem?.message || "没有可保存的完整视频，建议在原网页播放后读取。"));
}

// 仅信任 B 站官方图床封面，自动补齐协议相对路径并将 http 升级为 https。
function safeBiliPoster(value) {
  if (typeof value !== "string") return "";
  const raw = value.trim();
  if (!raw || raw.length > 2048) return "";
  const normalized = raw.startsWith("//") ? "https:" + raw : raw.replace(/^http:\/\//i, "https://");
  try {
    const url = new URL(normalized);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return "";
    const host = url.hostname.toLowerCase();
    return host === "hdslb.com" || host.endsWith(".hdslb.com") || host === "bilibili.com" || host.endsWith(".bilibili.com")
      ? url.href : "";
  } catch { return ""; }
}

function safeDuration(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n < 86400 * 7 ? Math.round(n) : 0;
}

// 保留不同分 P，合集中重复出现的同一集只展示一次。
export function listBiliParts(info, current) {
  if (!info || typeof info !== "object") return { parts: [], truncated: false };
  const result = new Map();
  const currentPart = Number(current) || 1;
  const infoId = info.bvid || (info.aid ? "av" + info.aid : "");
  const fallbackPoster = safeBiliPoster(info.pic) || safeBiliPoster(info.ugc_season?.cover);
  const add = episode => {
    if (!episode || typeof episode !== "object") return;
    const rawAid = episode.aid || episode.arc?.aid;
    const id = episode.bvid || episode.arc?.bvid || (rawAid ? "av" + rawAid : "");
    if (!/^(?:BV[A-Za-z0-9]{10}|av\d{1,18})$/.test(id)) return;
    let pages = episode.pages?.length ? episode.pages : [episode.page || {}];
    if (id === infoId && info.pages?.length > pages.length) pages = info.pages;
    if (!Array.isArray(pages)) return;
    const epPoster = safeBiliPoster(episode.arc?.pic) || safeBiliPoster(episode.pic) || fallbackPoster;
    for (const [index, page] of pages.entries()) {
      const part = Number(page?.page ?? index + 1);
      if (!Number.isSafeInteger(part) || part < 1 || part > 999999) continue;
      const url = "https://www.bilibili.com/video/" + id + "/?p=" + part;
      if (result.has(url)) continue;
      const title = String(episode.title || episode.arc?.title || id).trim();
      const label = pages.length > 1 || part !== 1 ? "P" + part + " · " + (page?.part || title) : title;
      const poster = safeBiliPoster(page?.first_frame) || epPoster;
      const duration = safeDuration(page?.duration)
        || (pages.length === 1
          ? safeDuration(episode.arc?.duration) || safeDuration(episode.duration) || (id === infoId ? safeDuration(info.duration) : 0)
          : 0);
      result.set(url, {
        url,
        title: label.slice(0, 150),
        current: id === infoId && currentPart === part,
        ...(poster ? { poster } : {}),
        ...(duration > 0 ? { duration } : {})
      });
      if (result.size > 500) break;
    }
  };
  for (const section of info.ugc_season?.sections || []) {
    for (const episode of section?.episodes || []) {
      add(episode);
      if (result.size > 500) break;
    }
    if (result.size > 500) break;
  }
  if (!result.size || ![...result.values()].some(row => row.current)) add(info);
  return { parts: [...result.values()].slice(0, 500), truncated: result.size > 500 };
}
