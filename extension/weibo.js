/* 微博详情和视频号共用链接识别，读取原站返回的目标作品元数据。 */
(() => {
  const hosts=new Set(["weibo.com","www.weibo.com","m.weibo.cn","weibo.cn","m.weibo.com","video.weibo.com"]);
  const oidPattern=/^\d{3,8}:[A-Za-z0-9_-]{5,40}$/;
  const postPattern=/^[A-Za-z0-9]{5,22}$/;
  const text=v=>typeof v==="string"?v.replace(/<[^>]*>/g,"").replace(/&amp;/g,"&")
    .replace(/&nbsp;/g," ").replace(/\s+/g," ").trim().slice(0,160):"";
  const num=v=>Number.isFinite(+v) && +v>0 ? +v : 0;

  function parse(value) {
    let u;
    try{u=new URL(value);}catch{return null;}
    if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port)return null;
    if(u.hostname==="t.cn" && /^\/[\w-]{4,32}\/?$/.test(u.pathname))
      return {source:"weibo",short:true,url:"https://t.cn"+u.pathname};
    if(!hosts.has(u.hostname))return null;
    const path=u.pathname.replace(/%3a/ig,":");
    const post=path.match(/^\/(?:(?:2\/)?(?:status|detail)|comment|(\d{4,20}))\/([A-Za-z0-9]{5,22})\/?$/);
    if(post) {
      const id=post[2],uid=post[1];
      return {source:"weibo",type:"post",id,uid,url:uid?"https://weibo.com/"+uid+"/"+id:"https://m.weibo.cn/detail/"+id};
    }
    const id=path.match(/^\/(?:tv\/show|show|video\/show|video)\/([^/]+)\/?$/)?.[1] ||
      (/^\/(?:(?:tv\/)?show|tv|video|video\/show)?\/?$/.test(path) && u.searchParams.get("fid"));
    if(id && oidPattern.test(id))return {source:"weibo",type:"tv",id,url:"https://weibo.com/tv/show/"+id};
    return null;
  }

  function asset(raw,poster=false) {
    if(typeof raw!=="string" || raw.length>12288)return "";
    try{
      const u=new URL(raw.replace(/^\/\//,"https://").replace(/&amp;/g,"&"));
      if(!/^https?:$/.test(u.protocol)||u.username||u.password||u.port||
        !/(^|\.)(weibocdn\.com|sinaimg\.cn|sina\.com\.cn|miaopai\.com|weibo\.com|weibo\.cn)$/.test(u.hostname))return "";
      if(!poster && (!/\.mp4$/i.test(u.pathname) || /^podcast\./i.test(u.hostname)))return "";
      u.protocol="https:";u.hash="";
      return u.href;
    }catch{return "";}
  }

  const unavailable="微博暂未提供公开视频。请打开原微博，确认能正常播放后再点「读取当前页」。";
  const mismatch="微博返回的作品编号不符，请检查链接。";
  function postIdMatches(status,target) {
    const ids=[status?.idstr,status?.mid,status?.id,status?.mblogid,status?.bid];
    if(!ids.some(id=>id!=null && String(id)===target.id))return false;
    const uid=status.user?.idstr || status.user?.id;
    return !target.uid || !uid || String(uid)===target.uid;
  }
  function variants(target,{info,media={},tv,title,poster,duration,id}) {
    if(media.drm || media.is_drm || media.video_download_strategy?.abandon_download===1 ||
       tv?.is_drm || tv?.is_live===true)throw Error("微博标记了受保护或不可下载的内容。");
    const rows=new Map(),excluded=new Set();
    const add=(value,label="",meta={})=>{
      const url=asset(value);
      if(!url)return;
      const key=url.split("?")[0];
      if((meta.mime && !/^video\/mp4\b/i.test(meta.mime)) || meta.audio_codecs==="none" || meta.drm || meta.is_drm) {
        excluded.add(key);rows.delete(key);return;
      }
      if(rows.has(key)||excluded.has(key))return;
      // 手机版有时只返回 MP4 地址。保留签名原样，仅读取原站的转码尺寸。
      const template=new URL(url).searchParams.get("template")?.match(/^(\d{2,5})x(\d{2,5})(?:[.]|$)/i);
      const width=num(meta.width)||num(template?.[1]),height=num(meta.height)||num(template?.[2]);
      const tier=Number(String(label).match(/(\d{3,4})p/i)?.[1] || 0);
      const quality=tier || (width && height ? Math.min(width,height) : 0);
      const fps=num(meta.fps);
      rows.set(key,{url,name:title,pageUrl:target.url,poster,source:"weibo",kind:"视频",protocol:"直链",
        videoId:id,requiresMux:true,downloadable:true,width,height,fps,size:num(meta.size),bitrate:num(meta.bitrate),
        duration:num(meta.duration)||duration,format:quality?quality+"p"+(fps>30?Math.round(fps):""):"MP4"});
    };
    const play=Array.isArray(media.playback_list)?media.playback_list:[];
    for(const record of play.slice(0,48)) {
      const p=record?.play_info;
      if(p)add(p.url,p.quality_label||p.label,p);
    }
    for(const [name,value] of Object.entries(tv?.urls || {}).slice(0,32))add(value,name);
    for(const bag of [info?.urls,media,info]) {
      if(!bag)continue;
      for(const key of ["mp4_4k_mp4","mp4_2160p_mp4","mp4_1440p_mp4","mp4_1080p_mp4","mp4_720p_mp4",
          "mp4_hd_mp4","mp4_hd_url","mp4_sd_url","stream_url_hd","stream_url","mp4_ld_mp4"])add(bag[key],key);
    }
    const items=[...rows.values()].sort((a,b)=>(parseInt(b.format)||0)-(parseInt(a.format)||0)||b.bitrate-a.bitrate);
    if(!items.length)return null;
    const seen=new Set();
    return {title,poster,pageUrl:target.url,items:items.filter(item=>{
      const k=item.format+"/"+Math.round(item.fps);
      if(seen.has(k))return false;
      seen.add(k);return true;
    })};
  }

  function fromPost(target,body) {
    const status=body?.data?.status || body?.status || body?.data || body;
    if(!status || typeof status!=="object" || !(status.idstr||status.id||status.mid||status.mblogid||status.bid))return null;
    if(!postIdMatches(status,target))throw Error(mismatch);
    for(const post of [status,status.retweeted_status]) {
      if(!post)continue;
      const info=post.page_info || {},media=info.media_info || {};
      const id=String(info.object_id || info.page_id || "");
      const title=([media.video_title,info.title,info.content2,post.text_raw,post.text,post.status_title]
        .map(text).find(Boolean) || "微博视频").slice(0,100);
      const poster=asset(info.page_pic?.url||info.page_pic||media.poster,true);
      const result=variants(target,{info,media,title,poster,duration:num(media.duration||info.duration),
        id:oidPattern.test(id)?id:String(post.idstr||post.mid||post.id||target.id)});
      if(result){
        const large=asset(media.big_pic_info?.pic_big?.url,true);
        if(large)result.posterLarge=large;
        return result;
      }
      if(oidPattern.test(id) && (info.type==="video"||media.media_type==="video"||id.startsWith("1034:")))
        return {tv:id};
    }
    return null;
  }

  function fromTv(target,body) {
    const tv=body?.data?.Component_Play_Playinfo;
    if(!tv)return null;
    if(String(tv.oid || tv.id)!==target.id)throw Error(mismatch);
    const title=text(tv.title)||text(tv.text)||"微博视频";
    return variants(target,{tv,id:target.id,title,poster:asset(tv.cover_image,true),duration:num(tv.duration_time)||num(tv.duration)}) ||
      (/^\d{5,20}$/.test(String(tv.mid))?{mid:String(tv.mid)}:null);
  }

  async function request(url,fetcher,options={},embedded,visit) {
    const send=()=>fetcher(url,{...options,credentials:"include",redirect:"manual",
      cache:"no-store",signal:AbortSignal.timeout(9000)});
    let response=await send();
    // 新资料首次访问可能进入访客页，此时手机版往往只有低档。只补查一次。
    if(response.type==="opaqueredirect" && visit && await visit())response=await send();
    if(response.status===429)throw Object.assign(Error("微博请求过于频繁，请稍后再试。"),{stop:true});
    if(!response.ok || +response.headers.get("content-length")>4*1024*1024){
      await response.body?.cancel();return null;
    }
    const reader=response.body?.getReader(),decoder=new TextDecoder();
    if(!reader)return null;
    let data="",size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>4*1024*1024){await reader.cancel();return null;}
      data+=decoder.decode(value,{stream:true});
    }
    data+=decoder.decode();
    if(embedded) {
      const mark=/(?:window\.)?\$render_data\s*=\s*/.exec(data);
      return mark ? embedded(data,mark.index+mark[0].length)?.[0] : null;
    }
    try{return JSON.parse(data);}catch{return null;}
  }

  async function resolve(target,readObject,fetcher=fetch,visit) {
    if(!target?.id || !(target.type==="tv"?oidPattern:postPattern).test(target.id))throw Error("请提供微博正文或视频链接。");
    let visited=false;
    const onRedirect=async()=>{
      if(!visit||visited)return false;
      visited=true;
      return visit(target);
    };
    const get=async(...args)=>{
      try{return await request(args[0],fetcher,...args.slice(1));}
      catch(e){if(e.stop)throw e;return null;}
    };
    const video=async link=>{
      const body=new URLSearchParams({data:JSON.stringify({Component_Play_Playinfo:{oid:link.id}})});
      return fromTv(link,await get("https://weibo.com/tv/api/component?page=/tv/show/"+link.id,
        {method:"POST",headers:{"X-Requested-With":"XMLHttpRequest"},body},null,onRedirect));
    };
    const improveLowQuality=async result=>{
      // 正文只给低档时，再核对同一视频号，不能混入其他作品或重复档位。
      const first=result.items?.[0];
      if(!first || !oidPattern.test(first.videoId) || (parseInt(first.format)||0)>480)return result;
      const extra=await video(parse("https://weibo.com/tv/show/"+first.videoId));
      const better=extra?.items?.filter(item=>parseInt(item.format)>(parseInt(first.format)||0) &&
        !result.items.some(old=>old.url.split("?")[0]===item.url.split("?")[0]));
      if(!better?.length)return result;
      return {...result,items:[...better.map(item=>({...item,name:result.title,poster:result.poster||item.poster})),...result.items]};
    };
    const post=async link=>{
      const desktop="https://weibo.com/ajax/statuses/show?id="+link.id;
      const mobile="https://m.weibo.cn/statuses/show?id="+link.id;
      const headers={"X-Requested-With":"XMLHttpRequest"};
      for(const u of [desktop,mobile]) {
        const result=fromPost(link,await get(u,{headers},null,u===desktop?onRedirect:null));
        if(result)return result;
      }
      if(readObject)return fromPost(link,await get("https://m.weibo.cn/status/"+link.id,{},readObject));
      return null;
    };
    let result=target.type==="tv"?await video(target):await post(target);
    if(target.type==="post" && result?.items)result=await improveLowQuality(result);
    if(result?.tv)result=await video(parse("https://weibo.com/tv/show/"+result.tv));
    else if(result?.mid){
      const linked=await post(parse("https://m.weibo.cn/detail/"+result.mid));
      if(linked?.items && linked.items[0]?.videoId!==target.id)throw Error(mismatch);
      result=linked;
    }
    if(!result?.items)throw Error(unavailable);
    return {...result,pageUrl:target.url,items:result.items.map(item=>({...item,pageUrl:target.url}))};
  }
  globalThis.JiyingWeibo=Object.freeze({parse,resolve,fromPost,fromTv});
})();
