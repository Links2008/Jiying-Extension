/* 侧栏和后台共用 B 站空间链接识别。仅向固定的公开目录接口请求元数据。 */
(() => {
  const max = 500, size = 30;
  const idPattern = /^[1-9]\d{0,17}$/;
  function parse(value) {
    let url;
    try { url = new URL(value); } catch { return null; }
    if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port ||
        url.hostname !== "space.bilibili.com") return null;
    const modern = url.pathname.match(/^\/(\d+)\/lists\/(\d+)\/?$/);
    const older = url.pathname.match(/^\/(\d+)\/channel\/(collectiondetail|seriesdetail)\/?$/);
    if (!modern && !older) return null;
    const mid = (modern || older)[1];
    const id = modern ? modern[2] : url.searchParams.get("sid");
    const type = modern ? url.searchParams.get("type") || "season" :
      older[2] === "seriesdetail" ? "series" : "season";
    if (!idPattern.test(mid) || !idPattern.test(id) || !["season","series"].includes(type)) return null;
    return {mid,id,type,href:"https://space.bilibili.com/"+mid+"/lists/"+id+"?type="+type};
  }

  function poster(value) {
    try {
      const url = new URL(String(value).replace(/^\/\//,"https://"));
      if (!/^https?:$/.test(url.protocol) || url.port || url.username || url.password ||
          !/(^|\.)(hdslb\.com|biliimg\.com|bilibili\.com)$/.test(url.hostname)) return "";
      url.protocol = "https:";
      return url.href;
    } catch {return "";}
  }

  function endpoint({mid,id},kind,page) {
    const [path,params]=kind==="series" ? ["/x/series/archives",{mid,series_id:id,only_normal:"true",pn:page,ps:size,sort:"asc"}] :
      kind==="media" ? ["/x/space/fav/season/list",{season_id:id,pn:page,ps:size}] :
      ["/x/polymer/web-space/seasons_archives_list",{mid,season_id:id,sort_reverse:"false",page_num:page,page_size:size}];
    return "https://api.bilibili.com"+path+"?"+new URLSearchParams(params);
  }

  async function request(link,kind,page,fetcher) {
    let response;
    try {
      response=await fetcher(endpoint(link,kind,page),{credentials:"omit",redirect:"error",referrerPolicy:"no-referrer",
        signal:AbortSignal.timeout(12000)});
    } catch (e) {
      throw Error(e?.name==="TimeoutError"?"B 站列表读取超时，请重试。":"无法连接 B 站，检查网络和网站访问权限后重试。");
    }
    if(!response.ok)throw Object.assign(Error("B 站列表暂不可用（HTTP "+response.status+"），请稍后重试。"),{missing:response.status===404});
    let body;
    try {body=await response.json();} catch {throw Error("B 站列表响应异常，请稍后重试。");}
    if(body?.code!==0) {
      if(body?.code===-101 || body?.code===-403)throw Error("此列表需要访问权限，请在 B 站确认它是否公开。");
      if([-352,-412,-509].includes(body?.code))throw Error("B 站暂时限制了请求，请稍后重试。");
      throw Object.assign(Error("无法读取 B 站列表。"+String(body?.message || "请确认链接仍然有效。").slice(0,120)),
        {missing:body?.code===-404});
    }
    const data=body.data, items=kind==="media"?data?.medias:data?.archives;
    const meta=kind==="media"?data?.info:data?.meta;
    if(!Array.isArray(items))throw Object.assign(Error("未读到有效的 B 站列表。"),{missing:true});
    const mid=meta?.mid??meta?.upper?.mid, id=kind==="media"?meta?.id:meta?.[kind+"_id"];
    if((mid!=null && String(mid)!==link.mid) || (id!=null && String(id)!==link.id) ||
       (kind==="media" && (!mid || !id)))throw Error("B 站返回的列表与链接不符，请检查 UP 主和列表编号。");
    const total=Number(data?.page?.total??meta?.total??meta?.media_count);
    return {items,title:String(meta?.title||meta?.name||"").trim().slice(0,160),
      total:Number.isSafeInteger(total) && total>=0 ? total : null,
      pageSize:Number(data?.page?.page_size || data?.page?.size)||size};
  }

  async function resolve(value,fetcher=fetch) {
    const link=parse(value);
    if (!link) throw Error("请输入完整的 B 站空间合集或系列链接。");
    const heading=link.type==="season"?"B 站合集":"B 站系列";
    const entries=[], seen=new Set();
    let kind=link.type==="season"?"media":link.type, title="", total=null, read=0, skipped=0, truncated=false, reason="";
    for(let page=1;page<=max;page++) {
      let chunk;
      try {
        try {chunk=await request(link,kind,page,fetcher);}
        catch(error){
          if(kind!=="media" || page!==1 || !error.missing)throw error;
          kind="season";
          chunk=await request(link,kind,page,fetcher);
        }
      } catch(err) {
        if (!entries.length) throw err;
        truncated=true;
        reason=err.message;
        break;
      }
      if(!title)title=chunk.title;
      if(chunk.total!=null)total=chunk.total;
      const before=entries.length;
      for(const item of chunk.items) {
        if(entries.length>=max){truncated=true;break;}
        const bv=String(item?.bvid || "");
        if (!/^BV[A-Za-z0-9]{10}$/.test(bv) || seen.has(bv) || Number(item?.state)<0 || item?.is_invalid===true) {
          skipped++;
          continue;
        }
        seen.add(bv);
        const name=String(item.title||bv).trim().slice(0,200)||bv;
        const duration=Number(item.duration);
        entries.push({url:"https://www.bilibili.com/video/"+bv+"/?p=1",current:true,
          title:name,listTitle:name,poster:poster(item.pic || item.cover),
          duration:Number.isFinite(duration) && duration>0 ? duration:0,source:"bilibili"});
      }
      read+=chunk.items.length;
      if (page>1 && chunk.items.length && before===entries.length) {
        truncated=true;
        reason="未读到新的作品，已保留之前的条目。";
        break;
      }
      const more=total!=null ? read<total : chunk.items.length>=chunk.pageSize;
      if(!more)break;
      if(entries.length>=max || page>=Math.ceil(max/size)+2){truncated=true;break;}
      if(!chunk.items.length) {
        truncated=true;
        reason="B 站未返回后续作品，已保留已读取的条目。";
        break;
      }
    }
    if(!entries.length)throw Error("该"+(link.type==="season"?"合集":"系列")+"没有可用的公开视频，请确认链接和访问权限。");
    return {kind:"bili-"+link.type,heading,title:title||heading,entries,skipped,total,truncated,reason};
  }

  globalThis.JiyingBiliLists=Object.freeze({parse,resolve});
})();
