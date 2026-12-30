/* 可选 Windows 桌面引擎。页面只接收格式描述和短期选择编号。提交后与浏览器任务共用同一队列。 */
(()=>{
  const ui=globalThis.JiyingWorkspace;
  function EngineSettings({React,model,notify}) {
    const h=React.createElement,{busy,data,request,put,run,status,fail}=model;
    const [settings,edit]=React.useState(data.settings);
    const [qr,show]=React.useState(null),[prompt,ask]=React.useState(false);
    const update=patch=>edit(old=>({...old,...patch}));
    const save=()=>run("正在保存…",async()=>{put(await request("settings",settings));notify("已保存桌面引擎的传输设置");});
    const updateEngine=()=>run("正在检查解析组件…",async()=>{
      const state=await request("upgrade");put(state);
      notify(state.tool.pending?"下载完成，组件将在空闲时启用":"已检查解析组件");
    });
    React.useEffect(()=>{
      if(!qr?.qr)return;
      let ended=false,timer;
      const poll=async()=>{
        if (busy||document.hidden) {timer=setTimeout(poll,2000);return;}
        try {
          const result=await request("loginPoll",{qr:qr.qr});
          if(ended)return;
          if(result.state==="connected") {show(null);notify("B 站已连接，可重新解析原作品");await status();return;}
          if(result.state==="expired") {show(null);fail("登录二维码已过期，请重新获取。");return;}
          timer=setTimeout(poll,2000);
        }catch(err){if(!ended){show(null);fail(err.message);}}
      };
      timer=setTimeout(poll,1800);
      return ()=>{ended=true;clearTimeout(timer);};
    },[qr?.qr,request,fail,notify,status,busy]);
    const opts=(label,key,values)=>h("label",null,label,
      h("select",{value:settings[key],disabled:!!busy,onChange:e=>update({[key]:key==="proxy"?e.target.value:Number(e.target.value)})},
        ...values.map(([id,t])=>h("option",{key:id,value:id},t))));
    return h("details",{className:"jy-native-block jy-engine-prefs"},
      h("summary",null,"登录与引擎设置",h(ui.Icon,{React,name:"arrow"})),
      h("div",{className:"jy-engine-body"},
        h("div",{className:"jy-native-line"},
          h("h3",null,"哔哩哔哩"),
          h("button",{disabled:!!busy,onClick:()=>run("正在获取登录二维码…",async()=>{ask(false);show(await request("login"));})},"扫码登录")),
        qr && h("div",{className:"jy-qr"},
          h("img",{src:qr.image,alt:"B 站登录二维码"}),h("p",null,"使用哔哩哔哩客户端扫码，确认后重新解析。"),
          h("button",{onClick:()=>show(null)},"取消扫码")),
        h("p",null,"登录只用于本机插件引擎。其他平台可在已登录的网页中使用“读取当前页”。"),
        prompt ? h("div",{className:"jy-native-actions"},
          h("button",{onClick:()=>ask(false)},"返回"),
          h("button",{disabled:!!busy,onClick:()=>run("正在断开…",async()=>{put(await request("disconnect",{confirmed:true}));ask(false);notify("已断开插件引擎的 B 站登录来源");})},"确认断开 B 站")) :
          h("button",{onClick:()=>ask(true)},"断开登录来源"),
        h("h3",null,"网络与并发"),
        opts("下载任务","parallel",[1,2,3,4].map(n=>[n,"同时 "+n+" 项"])),
        opts("分片连接","fragments",Array.from({length:32},(_,i)=>[i+1,(i+1)+" 路"])),
        opts("网络代理","proxy",[["system","跟随系统"],["direct","直接连接"],["custom","自定义代理"]]),
        settings.proxy==="custom" && h("input",{placeholder:"http://127.0.0.1:端口","aria-label":"代理地址",value:settings.endpoint||"",onChange:e=>update({endpoint:e.target.value}),autoComplete:"off"}),
        h("label",null,h("input",{type:"checkbox",checked:settings.aria,onChange:e=>update({aria:e.target.checked})}),"允许使用 aria2c 下载"),
        h("button",{disabled:!!busy,onClick:save},"保存引擎设置"),
        h("div",{className:"jy-native-line"},h("strong",null,"yt-dlp "+(data.tool.active||"内置版")),
          h("button",{disabled:!!busy,onClick:updateEngine},"检查并更新组件")),
        !!data.tool.pending&&h("p",null,"等待启用 "+data.tool.pending)));
  }
  function formatLabel(f) {
    return [f.name||f.id,f.fps>=48?Math.round(f.fps)+" fps":"",f.ext?.toUpperCase(),
      f.size>0 ? (f.approx?"约 ":"")+JiyingBatch.formatBytes(f.size) : ""].filter(Boolean).join(" · ");
  }
  function Engine({React,text,send,back,backLabel,notify,showTasks,preferredQuality}) {
    const h=React.createElement,model=ui.useComponent(React,"engine",send);
    const {busy,run,data,request,fail}=model;
    const [raw,input]=React.useState(text||""), [list,load]=React.useState([]),[focus,focusOn]=React.useState(0);
    const [label,title]=React.useState(""),[max,limit]=React.useState(preferredQuality||0),[importing,add]=React.useState(false);
    const [term,search]=React.useState(""),[show,setShow]=React.useState(40);
    const row=list[focus],selected=list.filter(x=>x.checked), info=row?.meta;
    const options=row?.choice || {};
    const clipInfo=JiyingClip.state({downloadable:true,duration:info?.duration},options.clip);
    const patch=(i,update)=>load(old=>old.map((x,j)=>i===j?{...x,...update}:x));
    const change=values=>patch(focus,{choice:{...options,...values}});
    const updateRaw=value=>{input(value);load([]);focusOn(0);title("");fail("");search("");};
    const parse=async (item,index=0)=>{
      const meta=await request("probe",{url:item.url,force:!!item.meta});
      const short=f=>f.width&&f.height?Math.min(f.width,f.height):f.height||0;
      const sorted=[...meta.format].sort((a,b)=>short(b)-short(a)||(b.fps||0)-(a.fps||0));
      const format=(max && sorted.find(f=>short(f)>0 && short(f)<=max))||sorted[0];
      const only=!format && !!meta.audio.length;
      if(!format&&!only)throw Error("此链接没有可用的下载格式。");
      if(max && format && short(format)>max)notify("没有符合上限的档位，已列出原始画质供选择。");
      patch(index,{meta,title:meta.title||item.title,poster:meta.poster,
        choice:{audio:only?meta.audio[0].id:"",format:format?.id||"",audioOnly:only,clip:null}});
    };
    const prepare=(value,collection=false)=>run(collection?"正在读取选集…":"正在读取下载格式…",async()=>{
      let items=JiyingBatch.links(value),name="";
      if(!items.length)throw Error("请粘贴视频链接。");
      if(collection){
        if(items.length!==1)throw Error("请先填写一条选集链接。");
        const result=await request("collection",{url:items[0].url});
        items=result.items;
        if(!items.length)throw Error("未找到可下载的选集。");
        name=result.title;
        if(result.truncated || items.length>500)notify("选集内容较多，仅显示前 500 项。");
      }
      const rows=items.slice(0,500).map((x,i)=>({...x,checked:true,index:i+1}));
      title(name);focusOn(0);load(rows);search("");setShow(40);
      if(rows.length===1)await parse(rows[0]);
    });
    function submit() {
      return run("正在加入后台队列…",async()=>{
        if(!selected.length)throw Error("请选择至少一条。");
        const rows=selected.map(item=>{
          const choice=item.choice||{};
          const format=item.meta?.format.find(f=>f.id===choice.format);
          return {url:item.url,index:item.index,title:item.title,poster:item.poster,formatId:choice.format,
            height:format?.height,width:format?.width,probeKey:item.meta?.key,audioId:choice.audio,
            audioOnly:!!choice.audioOnly,clip:choice.clip,duration:item.meta?.duration||0};
        });
        const result=await send("batch-start",{title:label||"桌面引擎",rows,engine:true,limit:max,folder:"即影/桌面引擎"});
        notify("已加入 "+result.success+" 项"+(result.skipped.length?" · 跳过 "+result.skipped.length+" 项":" · 可关闭侧栏"));
        if(result.success)showTasks();
      });
    }
    const visible=list.filter(r=>r.title.toLowerCase().includes(term.trim().toLowerCase()));
    const all=visible.length>0&&visible.every(x=>x.checked);
    const checkbox=(name,checked,onChange,disabled=false)=>h("label",null,
      h("input",{type:"checkbox",disabled:disabled||!!busy,checked,onChange:e=>onChange(e.target.checked)}),name);
    const act=(op,item)=>run("正在更新…",async()=>model.put(await request(op,{id:item.id})));
    return h(ui.ComponentPage,{React,model,kind:"engine",title:"桌面引擎",back,backLabel},data && h(React.Fragment,null,
      h("div",{className:"jy-native-block"},
        h("div",{className:"jy-native-line"},h("h3",null,"视频与选集"),h("button",{onClick:()=>add(true),disabled:!!busy},"批量导入")),
        h("textarea",{rows:2,disabled:!!busy,placeholder:"粘贴一个或多个作品链接",value:raw,"aria-label":"桌面引擎链接",onChange:e=>updateRaw(e.target.value),spellCheck:false}),
        h("div",{className:"jy-native-line"},
          h("button",{disabled:!!busy||!raw.trim(),onClick:()=>prepare(raw,true)},"读取选集"),
          h("button",{disabled:!!busy||!raw.trim(),className:"primary",onClick:()=>prepare(raw)},"解析链接")),
        !row && h("p",null,"使用本机即影引擎读取视频，保存到 Downloads / 即影 / 桌面引擎。")),
      list.length>1 && h("div",{className:"jy-native-block"},
        h("h3",null,label||"选片 · "+list.length+" 项"),
        h("input",{type:"search",placeholder:"按标题筛选",value:term,onChange:e=>{search(e.target.value);setShow(40);}}),
        h("div",{className:"jy-native-line"},
          checkbox("全选当前 "+visible.length+" 项",all,value=>{const ids=new Set(visible);load(old=>old.map(item=>ids.has(item)?{...item,checked:value}:item));},!visible.length),
          h("small",null,"已选 "+selected.length)),
        h("div",{className:"jy-drive-list"},...visible.slice(0,show).map(r=>h("div",{key:r.index,className:"jy-native-line"},
          h("input",{type:"checkbox","aria-label":"选择 "+r.title,checked:r.checked,disabled:!!busy,onChange:e=>patch(r.index-1,{checked:e.target.checked})}),
          h("button",{className:"jy-file-label","aria-pressed":r.index-1===focus,disabled:!!busy,title:r.title,onClick:()=>focusOn(r.index-1)},
            h("small",null,r.index),h("span",null,r.title)),r.meta && h("small",null,r.choice.audioOnly?"音频":"已选画质"))),
          visible.length>show&&h("button",{onClick:()=>setShow(show+50)},"显示更多")),
        h("label",null,"未设置的作品",h("select",{disabled:!!busy,value:max,onChange:e=>limit(Number(e.target.value))},
          ...[0,2160,1080,720,480].map(n=>h("option",{key:n,value:n},n?"上限 "+n+"p":"最高可用画质")))),
        h("p",null,"点标题可逐条选画质。其余作品会在后台解析。")),
      row && h("div",{className:"jy-native-block jy-engine-item"},
        h("div",{className:"jy-native-line"},h("strong",{title:row.title},row.title),
          h("button",{disabled:!!busy,onClick:()=>run("正在读取画质…",()=>parse(row,focus))},info?"刷新画质":"读取本条画质")),
        info && h(React.Fragment,null,
          /^https:\/\//i.test(info.poster)&&h("img",{className:"jy-engine-poster",src:info.poster,alt:"",referrerPolicy:"no-referrer",onError:e=>e.currentTarget.hidden=true}),
          !!info.notice && h("p",null,info.notice),
          !!info.audio.length && checkbox("仅下载音频",options.audioOnly,only=>change({audioOnly:only,audio:only&&!options.audio?info.audio[0].id:options.audio,clip:null}),!info.format.length),
          !options.audioOnly && h("label",null,"画质",h("select",{disabled:!!busy,value:options.format,onChange:e=>change({format:e.target.value})},
            ...info.format.map((f,i)=>h("option",{key:f.id+i,value:f.id},formatLabel(f))))),
          !!info.audio.length && h("label",null,"音轨",h("select",{disabled:!!busy,value:options.audio,onChange:e=>change({audio:e.target.value})},
            !options.audioOnly && h("option",{value:""},"自动选择"),
            ...info.audio.map((f,i)=>h("option",{key:f.id+i,value:f.id},formatLabel(f))))),
          !options.audioOnly && info.clip && h(JiyingClip.Editor,{React,info:clipInfo,range:options.clip,
            change:clip=>change({clip}),engine:true})),
        h("button",{className:"primary wide",disabled:!!busy||!selected.length||!!clipInfo.error||(!info&&list.length===1),onClick:submit},
          list.length>1?"后台下载所选（"+selected.length+"）":"加入下载队列")),
      h(EngineSettings,{React,model,notify}),
      !!data.tasks.length && h(ui.RemoteTasks,{React,heading:"引擎任务",tasks:data.tasks,act,disabled:busy}),
      importing && h(ui.Importer,{React,initial:raw,notify,close:()=>add(false),submit:value=>{add(false);updateRaw(value);prepare(value);}})));
  }
  ui.Engine=Engine;
})();
