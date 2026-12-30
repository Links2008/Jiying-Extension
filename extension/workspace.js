/* 侧栏工作区。页面状态交给 React，任务交给后台。 */
(() => {
  const active = t => ["queued", "running", "downloading", "paused"].includes(t.status);
  const pauseable = t => (t.kind === "batch" && ["queued","running"].includes(t.status)) ||
    (t.kind === "download" && t.status === "downloading");
  const terminal = t => !active(t);
  const defaults = { batchConcurrency: 3, folder: "即影", numbered: false, completionNotifications: false,
    accent:"blue", glass: 100, motion: true, autoParse: false, preferredQuality: 0 };
  const paths = {
    save:"M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4",
    expand:"M9 4H4v5M15 4h5v5M9 20H4v-5m11 5h5v-5",
    tools:"M5 3h4q1 0 1 1v5q0 1-1 1H4q-1 0-1-1V5q0-2 2-2ZM15 3h4q2 0 2 2v4q0 1-1 1h-5q-1 0-1-1V4q0-1 1-1ZM4 14h5q1 0 1 1v5q0 1-1 1H5q-2 0-2-2v-4q0-1 1-1Zm10 3.5h7M17.5 14v7",
    list: "M4 5h2M10 5h10M4 12h2M10 12h10M4 19h2M10 19h10",
    trim:"M9 9l11 11M9 15L20 4M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    engine: "M3 4h18v13H3zM8 21h8M12 17v4M10 8l5 2.5-5 2.5z",
    cloud: "M7 18H6a4.8 4.8 0 1 1 0-9.6A6.3 6.3 0 0 1 18.4 10 4 4 0 0 1 18 18h-1M12 12v9m-3-3 3 3 3-3",
    folder: "M3 5h6l2 2h10v12H3zM3 10h18",
    file: "M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h5",
    tabs: "M4 7V3h16v13h-3M2 9h13v12H2zM2 13h13",
    arrow: "m9 6 6 6-6 6",
    back: "m15 6-6 6 6 6",
    close:"m6 6 12 12M18 6 6 18",
    history: "M3 12a9 9 0 1 0 2.4-6.2L3 8M3 3v5h5M12 7v5l3 2",
    paste:"M8 5H5v16h14V5h-3M9 3h6v4H9zM9 12h6M9 16h4"
  };
  function Icon({React, name, size=16}) {
    const h = React.createElement;
    return h("svg",{viewBox:"0 0 24 24",width:size,height:size,fill:"none",stroke:"currentColor",
      strokeWidth:1.7,strokeLinecap:"round",strokeLinejoin:"round","aria-hidden":true},h("path",{d:paths[name]}));
  }
  function useOptions(React) {
    const [value, setValue] = React.useState(defaults);
    const pending=React.useRef(new Map()),revisions=React.useRef(new Map());
    const writes=React.useRef(Promise.resolve());
    React.useEffect(() => {
      let alive = true;
      // 只合并实际改变的字段。延迟返回的首次读取不能覆盖刚刚点过的开关。
      const sync = (changes, area) => {
        if(area!=="local")return;
        const patch={};
        for(const [key,entry] of Object.entries(changes)){
          if(!Object.hasOwn(defaults,key) || pending.current.has(key))continue;
          revisions.current.set(key,Symbol());
          patch[key]=entry.newValue ?? defaults[key];
        }
        if(Object.keys(patch).length)setValue(prev=>({...prev,...patch}));
      };
      chrome.storage.onChanged.addListener(sync);
      chrome.storage.local.get(defaults).then(data=>{
        if(!alive)return;
        const patch=Object.fromEntries(Object.entries(data).filter(([key])=>!revisions.current.has(key)));
        setValue(prev=>({...prev,...patch}));
      }).catch(()=>{});
      return () => { alive=false; chrome.storage.onChanged.removeListener(sync); };
    }, []);
    React.useLayoutEffect(() => {
      const root = document.documentElement;
      root.dataset.accent = value.accent;
      root.dataset.motion = value.motion ? "on" : "off";
      root.style.setProperty("--jy-glass", Math.max(0, Math.min(100, Number(value.glass))) + "%");
      if (!value.motion) globalThis.JiyingMotion?.finish?.();
    }, [value.accent, value.glass, value.motion]);
    const change = React.useCallback(async patch => {
      const keys=Object.keys(patch),id=Symbol();
      for(const key of keys){pending.current.set(key,id);revisions.current.set(key,id);}
      setValue(prev=>({...prev,...patch}));
      const save=writes.current.then(()=>chrome.storage.local.set(patch));
      writes.current=save.catch(()=>{});
      try {await save;}
      catch(err){
        const saved=await chrome.storage.local.get(defaults).catch(()=>defaults);
        const rollback=Object.fromEntries(keys.filter(k=>pending.current.get(k)===id).map(k=>[k,saved[k]]));
        setValue(prev=>({...prev,...rollback}));
        throw err;
      } finally {
        for(const key of keys)if(pending.current.get(key)===id)pending.current.delete(key);
      }
    },[]);
    return { value, change };
  }

  function Fold({React,title,summary,children,initial=false}) {
    const [open,setOpen]=React.useState(initial);
    const h=React.createElement;
    return h("div",{className:"single-setting-section jy-options"},
      h("button",{type:"button",className:"jy-fold-heading","aria-expanded":open,onClick:()=>setOpen(!open)},
        h("span",null,h("strong",null,title),h("small",null,summary)),h(Icon,{React,name:"arrow"})),
      h(globalThis.JiyingMotion.Fold,{React,open},h("div",{className:"jy-options-body"},children)));
  }
  function Options({React,options,notify}) {
    const h=React.createElement,{value,change}=options;
    const [folder,setFolder]=React.useState(value.folder);
    React.useEffect(()=>setFolder(value.folder),[value.folder]);
    const update = patch => change(patch).catch(err=>notify(err.message,true));
    const toggle = (label, key) => h("label",{className:"jy-pref-check"},
      h("span",null,label),h("input",{type:"checkbox",checked:!!value[key],onChange:async event=>{
        const enabled=event.target.checked;
        if (enabled && key==="completionNotifications") {
          try {
            if (!await chrome.permissions.request({permissions:["notifications"]})) return notify("未开启通知权限。",true);
          } catch (err) { return notify(err.message,true); }
        }
        update({[key]:enabled});
      }}));
    const saveFolder=()=>{
      const name=folder.trim()||"即影";
      const pieces=name.replace(/\\/g,"/").split("/").map(t=>t.trim());
      if (pieces.length>3 || pieces.some(p=>!p || /[<>:"|?*\u0000-\u001f]|^\.|\.$|^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(p))) {
        setFolder(value.folder);
        return notify("请填下载目录下的子文件夹名，最多三级。",true);
      }
      setFolder(pieces.join("/")); update({folder:pieces.join("/")});
    };
    return h(React.Fragment,null,
      h(Fold,{React,title:"批量与保存",summary:"同时下载 "+value.batchConcurrency+" 项 · "+value.folder,initial:true},
        h("label",null,"同时下载",h("select",{value:value.batchConcurrency,"aria-label":"批量同时下载数",onChange:e=>update({batchConcurrency:Number(e.target.value)})},
          ...[1,2,3,4,5,6].map(n=>h("option",{key:n,value:n},n+" 项"+(n===3?" · 推荐":""))))),
        h("label",null,"子文件夹",h("input",{type:"text",value:folder,spellCheck:false,maxLength:90,"aria-label":"下载子文件夹",
          onChange:e=>setFolder(e.target.value),onBlur:saveFolder,onKeyDown:e=>{if(e.key==="Enter"&&!e.nativeEvent.isComposing)e.currentTarget.blur();}})),
        toggle("批量文件名前加序号","numbered"),
        toggle("下载完成时通知","completionNotifications"),
        toggle("粘贴单条链接后自动解析","autoParse")),
      h(Fold,{React,title:"主题与动效",summary:"强调色、背景浓度和过渡动画"},
        h("div",{className:"jy-swatches"},h("span",null,"强调色"),
          ...[["blue","即影蓝"],["jade","青玉"],["amber","琥珀"],["iris","鸢尾"]].map(([accent,label])=>
            h("button",{type:"button",key:accent,"data-color":accent,"aria-label":label,title:label,
              "aria-pressed":value.accent===accent,onClick:()=>update({accent})}))),
        h("label",null,"背景浓度",h("input",{type:"range",min:0,max:100,step:5,value:value.glass,
          "aria-label":"背景浓度",onChange:e=>update({glass:Number(e.target.value)})})),
        toggle("界面动效","motion"),
        h("p",null,"减少动态效果的系统设置始终优先。")));
  }

  function Importer({React,initial,submit,close,notify}) {
    const h=React.createElement,box=React.useRef(null),area=React.useRef(null),file=React.useRef(null);
    const [text,setText]=React.useState(initial || ""),[tabs,setTabs]=React.useState([]),[drag,setDrag]=React.useState(false);
    const [selected,select]=React.useState(new Set());
    const sum=React.useMemo(()=>{
      const raw=[text,...tabs.filter(t=>selected.has(t.url)).map(t=>t.url)].filter(Boolean).join("\n");
      try {
        const rows=globalThis.JiyingBatch.links(raw);
        return {rows,raw,dupes:Math.max(0,(raw.match(/https?:\/\//ig)||[]).length-rows.length)};
      } catch(err) {return {error:err.message,rows:[]};}
    },[text,tabs,selected]);
    React.useLayoutEffect(()=>{
      const dialog=box.current;
      dialog.showModal();
      area.current?.focus();
      return ()=>dialog.close();
    },[]);
    const handleFile = async f => {
      if (!f) return;
      if (!/\.(?:txt|csv|m3u|url)$/i.test(f.name) || f.size>2*1024*1024)
        return notify("请选取 2 MB 以内的 TXT、CSV、M3U 或 URL 文本。",true);
      try {
        const raw=await f.text();
        if (/^#EXT-X-/m.test(raw)) return notify("请直接粘贴点播清单网址，无需导入分片。",true);
        setText(old=>[old,raw].filter(Boolean).join("\n"));
      } catch { notify("文件读取失败，请重试。",true); }
    };
    const chooseTabs=async()=>{
      try {
        if (tabs.length) { setTabs([]); select(new Set()); return; }
        if (!await chrome.permissions.request({permissions:["tabs"]})) return notify("未取得标签页读取权限。",true);
        const seen=new Set(),list=[];
        for(const t of await chrome.tabs.query({currentWindow:true})) {
          if(!/^https?:\/\//i.test(t.url||"")||seen.has(t.url))continue;
          seen.add(t.url); list.push({url:t.url,name:t.title || new URL(t.url).hostname});
        }
        setTabs(list);
        if(!list.length) notify("当前窗口没有可导入的网页。");
      } catch(err){notify(err.message,true);}
    };
    const go=()=>{if (sum.rows.length) submit(sum.rows.map(r=>r.url).join(" "));};
    return h("dialog",{className:"jy-import",ref:box,"aria-label":"批量添加",onCancel:close,
      onClick:e=>{if(e.target===box.current && (e.clientX<box.current.getBoundingClientRect().left || e.clientX>box.current.getBoundingClientRect().right ||
        e.clientY<box.current.getBoundingClientRect().top || e.clientY>box.current.getBoundingClientRect().bottom))close();}},
      h("div",{className:"jy-box-head"},h("h3",null,"批量添加"),h("button",{type:"button","aria-label":"关闭批量添加",onClick:close},h(Icon,{React,name:"close"}))),
      h("p",null,"每批最多 500 条，相同链接只保留一次。"),
      h("textarea",{ref:area,value:text,placeholder:"粘贴链接或分享文案，也可拖入链接文件",spellCheck:false,"aria-label":"多条视频链接",
        "data-drag":drag,maxLength:2097152,onDragOver:e=>{e.preventDefault();setDrag(true);},onDragLeave:()=>setDrag(false),
        onDrop:e=>{setDrag(false);if(e.dataTransfer.files.length){e.preventDefault();handleFile(e.dataTransfer.files[0]);}},
        onChange:e=>setText(e.target.value),onKeyDown:e=>{if(e.key==="Enter"&&e.ctrlKey)go();}}),
      h("input",{hidden:true,type:"file",ref:file,accept:".txt,.csv,.m3u,.url",onChange:e=>{handleFile(e.target.files[0]);e.target.value="";}}),
      h("div",{className:"jy-inline-tools"},
        h("button",{type:"button",onClick:()=>file.current.click()},h(Icon,{React,name:"file"}),"导入文件"),
        h("button",{type:"button",onClick:chooseTabs},h(Icon,{React,name:"tabs"}),tabs.length?"收起标签页":"选择标签页"),
        h("button",{type:"button",onClick:()=>{setText("");select(new Set());area.current.focus();}},"清空")),
      !!tabs.length && h("div",{className:"jy-tab-list"},...tabs.map(t=>h("label",{key:t.url,title:t.url},
        h("input",{type:"checkbox",checked:selected.has(t.url),onChange:()=>{
          const next=new Set(selected); if(next.has(t.url))next.delete(t.url);else next.add(t.url);select(next);
        }}),h("span",null,t.name)))),
      h("div",{className:"jy-import-foot"},
        h("span",{role:"status",className:sum.error?"danger-text":""},sum.error || ("有效 "+sum.rows.length+" 条"+(sum.dupes?" · 去重 "+sum.dupes:""))),
        h("button",{type:"button",disabled:!sum.rows.length,className:"jy-btn primary",onClick:go},"开始解析")));
  }

  function QueueTools({React,rows,send,refresh,notify,confirmDialog}) {
    const h=React.createElement;
    const [busy,setBusy]=React.useState(false),[confirm,setConfirm]=React.useState(null),[menu,open]=React.useState(false);
    const targets = (action) => rows.filter(t=>({
      pause:pauseable(t),resume:t.status==="paused",retry:t.status==="failed",
      interrupted:t.status==="interrupted",cancel:active(t),delete:terminal(t)
    })[action]).slice(0,500);
    const verbs = {pause:"暂停",resume:"继续",retry:"重试失败项",interrupted:"继续中断项",cancel:"取消任务",delete:"清除记录"};
    const act=async (key,ids)=>{
      if(busy)return;
      setBusy(true);
      try {
        const result=await send("bulk-control",{action:key==="interrupted"?"retry":key,ids});
        await refresh({quiet:true});
        notify(verbs[key]+" · 已处理 "+result.success+" 项"+(result.failed?"，"+result.failed+" 项未处理。"+result.error:""),!!result.failed);
      }catch(err){notify(err.message,true);}
      finally{setBusy(false);setConfirm(null);open(false);}
    };
    const actions = ["pause","resume","retry","interrupted","cancel","delete"]
      .map(key=>[key,targets(key).map(t=>t.id)]).filter(([,ids])=>ids.length);
    const transferring=rows.filter(active);
    const speed=transferring.reduce((sum,t)=>sum+(Date.now()-(t.speedAt||0)<6000?t.speedBytesPerSecond||0:0),0);
    const waiting=transferring.filter(t=>t.status==="queued").length;
    if(!rows.length&&!confirm)return null;
    return h("div",{className:"jy-queue-tools"},
      h("div",{className:"jy-tool-head"},
        h("span",null,transferring.length ? (waiting?waiting+" 项排队 · ":"")+ (speed ? globalThis.JiyingBatch.formatBytes(speed)+"/s" : "可关闭侧栏") :
          rows.every(t=>t.status==="completed") ? rows.length+" 项已完成" : rows.filter(t=>t.status!=="completed").length+" 项可处理"),
        !!actions.length && h("button",{type:"button","aria-expanded":menu,onClick:()=>open(!menu)},
          "批量操作",h(Icon,{React,name:"arrow",size:14}))),
      h(globalThis.JiyingMotion.Fold,{React,open:menu},h("div",{className:"jy-multi-actions"},
        ...actions.map(([key,ids])=>h("button",{type:"button",key,disabled:busy,
          onClick:()=>["cancel","delete"].includes(key)?setConfirm({key,ids}):act(key,ids)},
          verbs[key]+"（"+ids.length+"）")))),
      confirm && h(confirmDialog,{ title:verbs[confirm.key], onClose:()=>!busy && setConfirm(null),
        actions:h(React.Fragment,null,
          h("button",{className:"button",disabled:busy,onClick:()=>setConfirm(null)},"返回"),
          h("button",{className:"button danger",disabled:busy,onClick:()=>act(confirm.key,confirm.ids)},busy?"正在处理…":"确认"+verbs[confirm.key]))},
        h("p",null,confirm.key==="delete"?"将移除 "+confirm.ids.length+" 条记录，保留已下载的文件。":"将取消 "+confirm.ids.length+" 项未完成任务，已完成的文件会保留。")));
  }
  function Resolution({React,item,detail,bytes,multiple,children}) {
    const h=React.createElement;
    const [open,setOpen]=React.useState(false);
    const trigger=React.useRef(null), navigating=React.useRef(false);
    const id=React.useId();
    // 普通网页可能是多份不同的媒体，未选中时也要保留点播流的解析入口。
    if(!item)return children;
    const summary=[
      h("span",{key:"name"},"画质"),
      h("strong",{key:"format"},item.format?.replace(/(\d)P/,"$1p") || "原始画质"),
      h("small",{key:"detail",title:detail},detail),
      bytes && h("span",{key:"size"},bytes)
    ];
    if(!multiple)return h("div",{className:"jy-resolution"},...summary);
    const close=()=>{
      trigger.current?.focus({preventScroll:true});
      setOpen(false);
    };
    return h("div",{className:"jy-resolution-picker",
      onKeyDown:e=>{
        navigating.current=e.key.startsWith("Arrow");
        if(open && (e.key==="Escape" || (e.key==="Enter" && e.target.type==="radio"))){
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      },
      onPointerDown:()=>{navigating.current=false;}
    },
      h("button",{type:"button",className:"jy-resolution",ref:trigger,
        "aria-expanded":open,"aria-controls":id,onClick:()=>setOpen(v=>!v)},
        ...summary,h(Icon,{React,name:"arrow",size:16})),
      h("div",{id,onClick:e=>{
        // 原生单选组用方向键连续切换。鼠标、触屏或空格确认后才收起。
        if(e.target.type==="radio" && !navigating.current)close();
      }},h(globalThis.JiyingMotion.Fold,{React,open},children)));
  }

  function Track({React, item, rate, change, disabled}) {
    if (item?.source!=="bilibili" || !(item.audioTracks?.length>1)) return null;
    const h=React.createElement;
    const label=t=>Math.round(t.rate/1000)+" kbps"+(t.size ? " · 约 "+JiyingBatch.formatBytes(t.size) : "");
    return h("label",{className:"jy-track"},"音质",
      h("select",{value:rate||0,disabled,onChange:e=>change(Number(e.target.value)),"aria-label":"原音轨音质"},
        ...item.audioTracks.map((t,i)=>h("option",{key:t.rate,value:i ? t.rate : 0},(i ? "" : "最高 · ")+label(t)))));
  }

  function BatchMedia({React,row,item,disabled,patch}) {
    const h=React.createElement;
    const bili=item.source==="bilibili" && !!item.pair?.audio;
    if (!bili && (item.kind==="audio" || item.kind==="音频")) return null;
    const info=JiyingClip.state({...item,duration:row.duration},row.clip);
    return h("details",{className:"jy-row-media"},
      h("summary",null,h("span",null,"本条设置"),
        h("small",null,(row.audioOnly ? "仅音频" : row.clip ? "截取片段" : "完整视频")+(row.audioRate?" · "+Math.round(row.audioRate/1000)+" kbps":"")),
        h(Icon,{React,name:"arrow",size:14})),
      h("fieldset",{disabled},
        bili && h("label",{className:"jy-audio-only"},h("input",{type:"checkbox",checked:!!row.audioOnly,
          onChange:e=>patch({audioOnly:e.target.checked,clip:null})}),"仅下载原音轨（M4A）"),
        h(Track,{React,item,rate:row.audioRate,change:audioRate=>patch({audioRate})}),
        !row.audioOnly && info.available && h(JiyingClip.Editor,{React,info,range:row.clip,change:clip=>patch({clip})})));
  }

  function Tools({React,access,submit,notify,openComponent}) {
    const h=React.createElement;
    const [importing,showImporter]=React.useState(false);
    const items=[
      ["list","批量添加","从链接、文件或标签页导入",()=>showImporter(true)],
      ["cloud","网盘","查看分享，选择文件下载",()=>openComponent("pan",access.current?.text)],
      ["engine","桌面引擎","用电脑上的即影解析和下载",()=>openComponent("engine",access.current?.text)],
      ["trim","本地工具","截取片段、修补画面或提取音频",()=>chrome.tabs.create({url:chrome.runtime.getURL("studio.html")}).catch(e=>notify(e.message,true))]
    ];
    return h("section",{className:"jy-tools","aria-label":"小工具"},
      h("div",{className:"single-view-heading"},h("h2",null,"小工具")),
      h("div",{className:"jy-tool-list"},items.map(([name,label,hint,action])=>
        h("button",{key:name,type:"button",className:"jy-tool-item","data-icon":name,onClick:action,"aria-label":label,
            "aria-describedby":"jy-tip-"+name},
          h("span",{className:"jy-tool-icon"},h(Icon,{React,name,size:21})),
          h("span",{className:"jy-tool-text"},h("strong",null,label),h("small",{id:"jy-tip-"+name},hint)),
          h(Icon,{React,name:"arrow",size:17})))),
      importing && h(Importer,{React,initial:access.current?.text,notify,close:()=>showImporter(false),
        submit:value=>{if(submit(value))showImporter(false);}}));
  }

  function CoverZoom({React,url,title,whole=false}) {
    const h=React.createElement,modal=React.useRef(null),viewport=React.useRef(null),drag=React.useRef(null);
    const [open,setOpen]=React.useState(false),[zoom,setZoom]=React.useState(true);
    const center=()=>{
      const area=viewport.current;
      if(area)area.scrollTo((area.scrollWidth-area.clientWidth)/2,(area.scrollHeight-area.clientHeight)/2);
    };
    React.useLayoutEffect(()=>{
      if(!open)return;
      const dialog=modal.current;
      dialog.showModal();
      return ()=>dialog.close();
    },[open]);
    React.useLayoutEffect(()=>{if(open)center();},[open,zoom]);
    const start=e=>{
      if(!zoom || e.button!==0 || e.pointerType!=="mouse")return;
      const box=e.currentTarget;
      drag.current={x:e.clientX+box.scrollLeft,y:e.clientY+box.scrollTop};
      box.setPointerCapture(e.pointerId);
    };
    const pan=e=>{
      if(drag.current && e.currentTarget.hasPointerCapture(e.pointerId))
        e.currentTarget.scrollTo(drag.current.x-e.clientX,drag.current.y-e.clientY);
    };
    if(!url)return null;
    return h(React.Fragment,null,
      h("button",{type:"button",className:"jy-view-cover"+(whole?" jy-view-whole":""),title:"放大封面",
        "aria-label":"放大封面","aria-haspopup":"dialog",onClick:()=>{setZoom(true);setOpen(true);}},
        h("span",null,h(Icon,{React,name:"expand",size:16}))),
      open && h("dialog",{ref:modal,className:"jy-cover-dialog","aria-label":"封面预览",
        onClose:()=>setOpen(false),onKeyDown:e=>e.stopPropagation(),onClick:e=>{if(e.target===modal.current)modal.current.close();}},
        h("div",{className:"jy-view-toolbar"},
          h("strong",{title},title),
          h("button",{type:"button",onClick:()=>setZoom(!zoom)},zoom?"完整显示":"放大查看"),
          h("button",{type:"button","aria-label":"关闭预览",onClick:()=>modal.current.close()},h(Icon,{React,name:"close",size:19}))),
        h("div",{className:"jy-view-scroll",ref:viewport,tabIndex:0,"aria-label":"封面图片","data-zoom":zoom,
          onPointerDown:start,onPointerMove:pan,onLostPointerCapture:()=>{drag.current=null;},
          onClick:e=>{if(e.target===viewport.current)modal.current.close();}},
          h("img",{src:url,referrerPolicy:"no-referrer",alt:title,draggable:false,onLoad:center}))));
  }

  function Preview({React,title,site,poster,large,duration,readCurrent}) {
    const h=React.createElement;
    const [failed,setFailed]=React.useState(null),[loaded,setLoaded]=React.useState("");
    const url=[large,poster].find(src=>src && !failed?.has(src)) || "";
    const time=Number.isFinite(duration)&&duration>0 ? globalThis.JiyingClip.clock(Math.round(duration)).split(".")[0] : "";
    return h("div",{className:"resolved-title"},
      url && h("div",{className:"jy-picture","data-loaded":loaded===url},
        loaded!==url && h("i",{className:"jy-ghost","aria-label":"正在加载封面",role:"img"}),
        h("img",{key:url,src:url,alt:"视频封面",draggable:false,referrerPolicy:"no-referrer",
          onLoad:()=>setLoaded(url),onError:()=>setFailed(old=>new Set(old).add(url))}),
        loaded===url && h(CoverZoom,{React,url,title,whole:true,key:url})),
      h("div",{className:"jy-preview-caption"},
        h("h3",{title},title),
        (site || time || readCurrent) && h("div",{className:"jy-preview-meta"},
          h("small",null,[site,time].filter(Boolean).join("  ·  ")),
          readCurrent && h("button",{type:"button",onClick:readCurrent},"读取当前页"))));
  }

  function Skeleton({React,kind}) {
    const h=React.createElement;
    const collection=kind==="collection", component=kind==="component";
    const label=collection?"正在读取列表":component?"正在连接本机组件":"正在解析视频";
    const bar=shape=>h("i",{className:"jy-ghost jy-ghost-"+shape});
    return h("div",{className:"jy-skeleton jy-skeleton-"+kind,role:"status","aria-busy":true,"aria-label":label},
      (collection || component) && h("div",{className:"jy-skeleton-heading","aria-hidden":true},bar("caption"),bar("pill")),
      collection && h("div",{className:"jy-skeleton-deck","aria-hidden":true},bar("rear"),bar("front")),
      !component && h("div",{className:"jy-skeleton-media","aria-hidden":true},
        !collection && bar("thumb"),
        h("div",null,bar("title"),bar("meta"))),
      Array.from({length:component?3:1},(_,index)=>
        h("div",{className:"jy-skeleton-row","aria-hidden":true,key:index},
          bar("option"),bar("size"))),
      collection && h("div",{className:"jy-skeleton-heading","aria-hidden":true},bar("meta"),bar("pill")));
  }

  globalThis.JiyingWorkspace={Tools,Skeleton,Preview,CoverZoom,Resolution,Track,BatchMedia,Icon,Importer,Options,Fold,QueueTools,useOptions,terminal,active};
})();
