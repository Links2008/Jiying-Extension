/* 批量页仅保留原始作品链接。点击下载后逐条解析并立即提交，避免混用多个页面的临时音画地址。 */
(() => {
  const direct = /\.(?:mp4|m4v|webm|mov|mkv|flv|mp3|m4a|wav|ogg|flac|aac)$/i;
  const audio = /\.(?:mp3|m4a|wav|ogg|flac|aac)$/i;
  const playingSites = /^(?:(?:www|m)\.)?bilibili\.com$/;
  const cloud = /^(?:pan\.baidu\.com|pan\.quark\.cn|(?:www\.)?123(?:pan|684|865|912|592|panx)\.(?:com|cn))$/;
  const delay = ms => new Promise(resolve => setTimeout(resolve,ms));
  function playlistLink(value) {
    try {
      const rows=links(value);
      if (rows.length!==1) return "";
      const url=new URL(rows[0].url);
      if (url.port || !/^(?:(?:www|m|music)\.youtube\.com|youtube\.com|youtu\.be|(?:www\.)?youtube-nocookie\.com)$/.test(url.hostname) ||
          !url.searchParams.has("list")) return "";
      return url.href;
    } catch {return "";}
  }

  function links(text) {
    const tokens = String(text).replace(/(?:[，；、。]|,\s*|;)(?=https?:\/\/)/gi," ")
      .match(/https?:\/\/[^\s<>"“”]+/gi) || [];
    const seen = new Map();
    for (const raw of tokens) {
      let url;
      try { url = new URL(raw.replace(/[。，；！？、）)\]】,;!]+$/g,"")); }
      catch { throw Error("有一条链接格式不正确，请检查后再试。"); }
      if (url.username || url.password) throw Error("请移除链接里的用户名和密码。");
      if (cloud.test(url.hostname)) throw Error("网盘分享请在即影桌面版打开，插件无法处理登录和转存。");
      url.hash = "";
      const match = playingSites.test(url.hostname) && url.pathname.match(/^\/(?:s\/)?video\/(BV[\da-zA-Z]{10}|av\d+)\/?$/);
      if (match) {
        const index = url.searchParams.get("p") || "1";
        if (!/^[1-9]\d{0,5}$/.test(index)) throw Error("B 站分 P 编号无效。");
        url = new URL("https://www.bilibili.com/video/"+match[1]+"/?p="+index);
      }
      if (url.hostname === "m.douyin.com" || url.hostname === "www.douyin.com" || url.hostname === "douyin.com") {
        const id=["modal_id","aweme_id","vid","item_id"].map(k=>url.searchParams.get(k)).find(v=>/^\d{10,22}$/.test(v));
        if (id && !/\/video\/\d+/.test(url.pathname)) url=new URL("https://www.douyin.com/video/"+id);
      }
      let title=url.pathname.split("/").filter(Boolean).pop() || url.hostname;
      try { title=decodeURIComponent(title); } catch { /* 保持原始文件名。 */ }
      if (match) title=match[1]+" · P"+url.searchParams.get("p");
      seen.set(url.href,{url:url.href,title:title.slice(0,150),current:true});
      if (seen.size>500) throw Error("每批最多 500 条不同链接，请分批粘贴。");
    }
    return [...seen.values()];
  }

  function selectItem(items,limit) {
    const valid=items.filter(item=>item.downloadable && !["audio","音频"].includes(item.kind));
    const height = item => Number(/^(\d{2,5})p$/i.exec(item.format)?.[1]) || Number(item.height) || parseInt(item.format) || 0;
    const ranked=valid.sort((a,b)=>height(b)-height(a) || (b.fps||0)-(a.fps||0) || (b.bitrate||0)-(a.bitrate||0));
    if (!ranked.length) throw Error("未找到可下载的完整视频。");
    if (ranked.length>1 && (!ranked[0].source || ranked.some(item=>item.part && item.part!==ranked[0].part)))
      throw Error("该页面包含多个作品，请单独解析并选择。");
    if (!limit) return ranked[0];
    const choice=ranked.find(item=>height(item)>0 && height(item)<=limit);
    if (!choice && ranked.some(item=>height(item))) throw Error("没有符合画质上限的资源，请更改后重试。");
    return choice || ranked[0];
  }

  function useBatch(React, send) {
    const [rows,setRows]=React.useState([]);
    const [title,setTitle]=React.useState("");
    const [limit,setLimit]=React.useState(0);
    const [busy,setBusy]=React.useState(false);
    const [message,setMessage]=React.useState("");
    const stop=React.useRef(false), lock=React.useRef(false);
    const selected=rows.filter(row=>row.checked && !row.added);
    const patch=(url,next)=>setRows(old=>old.map(row=>row.url===url?{...row,...next}:row));
    function start(entries, heading,keep=false) {
      if (lock.current) return;
      setTitle(heading);
      setMessage("");
      const previous=new Map(keep?rows.map(r=>[r.url,r]):[]);
      const fresh=entries.map(row=>previous.get(row.url)||{...row,checked:row.current!==false,added:false});
      setRows(fresh);
    }
    function clear(){ if (!lock.current) {setRows([]);setMessage("");} }
    async function submit(saveAs,threads) {
      if (lock.current || !selected.length) return;
      stop.current=false;
      lock.current=true;
      setBusy(true);
      setMessage("");
      let success=0, failed=0, skipped=0;
      const active=new Set();
      try {
        if (selected.some(row=>!direct.test(new URL(row.url).pathname)) &&
            !(await chrome.permissions.request({origins:["http://*/*","https://*/*"]})))
          throw Error("需要网页访问权限才能解析所选作品。");
        for (const row of selected) {
          while (!stop.current && active.size>=3) {
            setMessage("已有 3 个任务正在处理，等待空位…");
            const tasks = await send("tasks");
            for(const id of active) {
              if (!tasks.some(job=>job.id===id && ["queued","running","downloading","paused"].includes(job.status))) active.delete(id);
            }
            if (active.size>=3) await delay(1000);
          }
          if (stop.current) break;
          setMessage("正在提交 "+(success+failed+skipped+1)+" / "+selected.length);
          patch(row.url,{error:"",progress:"解析中…"});
          try {
            const path=new URL(row.url).pathname;
            let item;
            if (direct.test(path)) {
              item={url:row.url,name:row.title,kind:audio.test(path)?"audio":"video",format:path.split(".").pop().toUpperCase()};
            } else {
              const result=await send("resolve-source",{url:row.url});
              item=selectItem(result.items,limit);
            }
            if (stop.current) {patch(row.url,{progress:""}); break;}
            const result = item.pair || item.source==="youtube" || item.requiresMux
              ? await send("sniff-download",{url:item.url,saveAs,threads})
              : await send("download",{...item,title:item.name,captured:true,saveAs,threads});
            if(result.duplicate){
              skipped++;
              patch(row.url,{checked:false,title:item.name||row.title,
                progress:result.duplicate.active?"已跳过 · 正在队列中":"已跳过 · 本机已有文件"});
              continue;
            }
            active.add(result.id);
            patch(row.url,{added:true,checked:false,title:item.name || row.title,progress:"已加入 · "+(item.format||"原始资源")});
            success++;
          } catch(error) {
            patch(row.url,{error:error.message || "提交失败",progress:""});
            failed++;
          }
        }
        const summary=(stop.current?"已停止提交 · ":"")+"已加入 "+success+" 项"+(skipped?"，跳过 "+skipped+" 项重复任务":"")+(failed?"，"+failed+" 项失败，可重试":"");
        setMessage(summary);
        return {success, failed, skipped, stopped:stop.current, summary};
      } catch(error) {
        setMessage(error.message);
      } finally {
        lock.current=false;
        setBusy(false);
      }
    }
    return {rows,selected,title,limit,setLimit,start,clear,busy,message,patch,submit,stop:()=>{stop.current=true;setMessage("正在停止后续提交…");},
      all:checked=>setRows(old=>old.map(row=>row.added?row:{...row,checked}))};
  }

  function List({React,batch,close,openOne,playlist,reload}) {
    const h=React.createElement;
    const {rows,title,limit,setLimit,busy,selected,message}=batch;
    const [query,search]=React.useState("");
    const visible=rows.filter(row=>row.title.toLowerCase().includes(query.trim().toLowerCase()));
    const all=rows.every(row=>row.added||row.checked);
    const added=rows.filter(r=>r.added).length;
    return h("section",{className:"jy-list","aria-label":"批量选择"},
      h("div",{className:"jy-row"},
        h("strong",null,title),h("button",{type:"button",disabled:busy,onClick:close},"返回单条")),
      playlist && h("div",{className:"jy-playlist-title"},
        playlist.title && h("strong",null,playlist.title),
        playlist.truncated && h("p",{className:"jy-fail"},rows.length>=500?"已达到 500 项上限。":"可能还有更多视频。在原播放列表页向下滚动后，可重新读取已加载的条目。"),
        playlist.fromPage>0 && h("p",{className:"jy-hint"},"含当前页面补充的 "+playlist.fromPage+" 项。"),
        playlist.truncated && rows.length<500 && h("button",{type:"button",disabled:busy,onClick:reload},"重新读取列表"),
        playlist.skipped>0 && h("p",{className:"jy-hint"},"已跳过 "+playlist.skipped+" 个重复或不可用条目。")),
      h("div",{className:"jy-row jy-count"},
        h("span",null,"已选 "+selected.length+" / "+rows.length+(added?" · 已加入 "+added:"")),
        h("button",{type:"button",disabled:busy||added===rows.length,onClick:()=>batch.all(!all)},all?"全部取消":"全部选择")),
      h("div",{className:"jy-row jy-options"},
        h("input",{type:"search",placeholder:"搜索标题","aria-label":"搜索批量标题",value:query,onChange:e=>search(e.target.value)}),
        h("select",{"aria-label":"批量画质",disabled:busy,value:limit,onChange:e=>setLimit(Number(e.target.value))},
          ...[0,2160,1080,720,480].map(value=>h("option",{key:value,value},value?"最高 "+value+"p":"最高可用画质")))),
      h("div",{className:"jy-hint",role:"status"},message || (playlist?"勾选要下载的视频。点“单条”可选画质或截取片段，提交时请保持侧栏打开。":"直链保留原文件。按列表顺序提交，请保持侧栏打开。")),
      query.trim() && h("div",{className:"jy-hint"},"匹配 "+visible.length+" 项，隐藏的勾选仍会下载。"),
      busy && h("button",{type:"button",onClick:batch.stop},"停止后续提交"),
      h("div",{className:"jy-entries"},...visible.map(row=>
        h("label",{key:row.url,className:"jy-entry","data-added":!!row.added},
          h("input",{type:"checkbox",checked:row.checked,disabled:busy||row.added,onChange:e=>batch.patch(row.url,{checked:e.target.checked})}),
          h("span",null,h("strong",{title:row.title},row.title),
            h("small",{className:row.error?"jy-fail":""},row.error || row.progress || new URL(row.url).hostname)),
          playlist && h("button",{type:"button",disabled:busy,onClick:event=>{event.preventDefault();openOne(row.url);}},"单条")))));
  }
  globalThis.JiyingBatch={links,selectItem,useBatch,List,playlistLink};
})();
