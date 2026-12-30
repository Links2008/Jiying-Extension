/* 浏览器工作区只保存本次交互所需的状态。登录、传输、文件选择校验由隔离的本机组件负责。 */
(() => {
  const ui=globalThis.JiyingWorkspace;
  const labels={baidu:"百度网盘",quark:"夸克网盘",pan123:"123 云盘"};
  const states={running:"下载中",queued:"排队中",paused:"已暂停",completed:"已完成",failed:"失败"};
  const active=t=>["running","queued"].includes(t.status);
  const size=n=>JiyingBatch.formatBytes(n) || (n===0 ? "0 B" : "大小未知");

  function useComponent(React, kind, send) {
    const [info,putInfo]=React.useState(null), [data,put]=React.useState(null);
    const [error,fail]=React.useState(""), [busy,progress]=React.useState("");
    const working=React.useRef(false),alive=React.useRef(true),revision=React.useRef(0);
    const request=React.useCallback((op,args)=>send(kind,{op,args}),[kind,send]);
    const run=React.useCallback(async (label,fn)=>{
      if (working.current) return;
      working.current=true;
      revision.current++;
      progress(label); fail("");
      try {return await fn();}
      catch(err){if (alive.current) fail(err.message || "操作未完成，请稍后重试。");}
      finally {working.current=false;if(alive.current)progress("");}
    },[]);
    const status=React.useCallback(async()=>{
      const seq=revision.current;
      const next=await request("status");
      if(alive.current && seq===revision.current)put(next);
      return next;
    },[request]);
    const check=React.useCallback(force=>run("正在连接本机组件…",async()=>{
      const support=await send("components",{force:!!force});
      if(!alive.current)return;
      putInfo(support);
      if (support.available && support[kind]) await status();
    }),[run,send,kind,status]);
    React.useEffect(()=>{
      alive.current=true;
      check(false);
      return ()=>{alive.current=false;};
    },[check]);
    React.useEffect(()=>{
      if(!data)return;
      let checking=false;
      const tick=async()=>{
        if(working.current || checking || document.hidden)return;
        checking=true;
        try{await status();}
        catch(err){if(alive.current)fail(err.message);}
        finally{checking=false;}
      };
      const timer=setInterval(tick,(data.tasks||[]).some(t=>active(t)||t.status==="processing")?1500:16000);
      document.addEventListener("visibilitychange",tick);
      return ()=>{clearInterval(timer);document.removeEventListener("visibilitychange",tick);};
    },[data,status]);
    return {data,put,error,fail,busy,run,info,check,request,status};
  }

  function ComponentPage({React,kind,title,model,back,backLabel="返回解析",children}) {
    const h=React.createElement;
    const {busy,error,info,data,check}=model;
    const connecting=!data && (busy || (!info && !error));
    return h("section",{className:"jy-component","aria-label":title},
      h("div",{className:"single-view-heading"},
        h("button",{className:"single-back",onClick:back,"aria-label":backLabel},h(ui.Icon,{React,name:"back",size:18}),h("h2",null,title)),
        h("button",{type:"button",className:"jy-link-btn",onClick:()=>check(true),disabled:!!busy},data?"刷新":"重新检测")),
      connecting && h(ui.Skeleton,{React,kind:"component"}),
      !data && !connecting && h("div",{className:"jy-native-block"},
        h("h3",null,"连接即影 Windows 版"),
        h("p",null,kind==="pan"?"用百度、夸克或 123 云盘查看分享并下载。":"通过本机即影引擎解析更多站点并下载。"),
        h("p",null,!info?.available ? info?.reason || "请在安装包中运行「启用一键热更新.cmd」。" :
          !info[kind] ? "请安装 Windows x64 桌面版到默认目录，再点重新检测。" : "请确认本机组件可用，再点重新检测。"),
        h("a",{href:"https://github.com/Links2008/Jiying/releases/latest",rel:"noreferrer",target:"_blank"},"获取即影桌面版 ↗")),
      busy && !connecting && h("div",{className:"jy-working",role:"status"},h("i"),busy),
      error && h("p",{className:"inline-error",role:"alert"},error),
      !!data && children);
  }

  function RemoteTasks({React,tasks=[],heading,act,disabled,drive=false,openFolder}) {
    const h=React.createElement;
    const [filter,change]=React.useState("all"), [limit,more]=React.useState(20);
    const visible=tasks.filter(t=>filter==="all" || (filter==="done" ? t.status==="completed" : t.status!=="completed"));
    const count=tasks.filter(active).length;
    return h("div",{className:"jy-native-block jy-remote-tasks"},
      h("div",{className:"jy-native-line"},h("h3",null,heading+(count?" · "+count+" 项进行中":"")),
        openFolder && h("button",{type:"button",onClick:openFolder,disabled:!!disabled||!tasks.length},"打开目录")),
      !tasks.length ? h("p",null,"暂无任务") :
        h(React.Fragment,null,
          h("div",{className:"jy-native-actions"},...[["all","全部"],["active","未完成"],["done","已完成"]].map(([id,text])=>
            h("button",{key:id,type:"button","aria-pressed":filter===id,onClick:()=>{change(id);more(20);}},text))),
          ...visible.slice(0,limit).map(task=>{
            const running=active(task),done=task.status==="completed";
            const pc=done?100:Math.min(100, Math.max(0,Number(task.progress??(task.size?100*task.downloaded/task.size:0))));
            const op=done ? "reveal" : running ? (drive?"pause":"cancel") : drive ? "resume" : "retry";
            const title=done?"显示文件":running?(drive?"暂停":"取消"):task.status==="paused"?"继续":"重试";
            const summary=[labels[task.provider],task.needLogin ? "登录后重试" : states[task.status] || task.label || "准备中",
              task.size>0 ? (done?"":size(task.downloaded)+" / ")+size(task.size) : running && pc ? Math.floor(pc)+"%" : "",
              task.speed>0&&running ? size(task.speed)+"/s" : ""].filter(Boolean).join(" · ");
            return h("div",{key:task.id,className:"jy-native-task"},
              h("div",{className:"jy-native-line"},h("strong",{title:task.name},task.name),
                h("button",{onClick:()=>act(op,task),disabled:!!disabled},title)),
              h("small",null,summary),
              !done && h("progress",{max:100,value:pc || !running ? pc : undefined,"aria-label":task.name+" 进度"}),
              !!task.error && h("p",{className:"inline-error"},task.error));
          }),
          visible.length===0 && h("p",null,"此分类暂无记录"),
          visible.length>limit && h("button",{onClick:()=>more(limit+30)},"显示更多")));
  }

  function Accounts({React,model,only}) {
    const h=React.createElement, {data,request,run,put,busy,status,fail}=model;
    const [qr,show]=React.useState(null), [prompt,signOff]=React.useState(""),[code,fill]=React.useState("");
    const captcha=data?.captcha;
    React.useEffect(()=>fill(""),[captcha?.id]);
    React.useEffect(()=>{
      if (!qr?.qr) return;
      let ended=false,timer;
      const poll=async()=>{
        if (document.hidden || busy) { timer=setTimeout(poll,2000);return; }
        try{
          const {state}=await request("pollQR",{provider:qr.provider,qr:qr.qr});
          if (ended)return;
          if(state==="confirmed"){show(null);await status();return;}
          if(!["waiting","scanned"].includes(state)){show(null);fail("扫码已取消或二维码已过期，请重新获取。");return;}
          if(state==="scanned")show(old=>old?{...old,hint:"已扫码，请在手机上确认登录。"}:null);
          timer=setTimeout(poll,2000);
        }catch(err){if(!ended){show(null);fail(err.message);}}
      };
      timer=setTimeout(poll,1700);
      return ()=>{ended=true;clearTimeout(timer);};
    },[qr?.qr,busy,request,status,fail]);
    function login(provider) {
      signOff("");show(null);
      run("正在获取登录二维码…",async()=>show(await request("startQR",{provider})));
    }
    const answer=op=>run("正在提交…",async()=>put(await request(op,{id:captcha.id,code})));
    return h("div",{className:"jy-native-block jy-drive-accounts"},
      h("h3",null,"网盘账号"),
      h("div",{className:"jy-native-actions"},...Object.keys(labels).map(provider=>{
        const account=data.accounts?.find(a=>a.provider===provider);
        return h("button",{key:provider,"data-linked":!!account?.loggedIn,
          disabled:!!busy || (!account?.loggedIn && account?.canLogin===false),
          "aria-pressed":provider===only, title:account?.loggedIn?"退出本插件中的登录":"扫码登录",
          onClick:()=>account?.loggedIn?signOff(provider):login(provider)},
          h("span",null,labels[provider]),h("small",null,account?.loggedIn?"已登录":account?.expired?"重新登录":"扫码登录"));
      })),
      !!prompt && h("div",{className:"jy-confirm"},
        h("p",null,"退出插件中的"+labels[prompt]+"账号？可能会影响正在传输的文件。"),
        h("div",{className:"jy-native-actions"},
          h("button",{onClick:()=>signOff("")},"返回"),
          h("button",{disabled:!!busy,onClick:()=>run("正在退出…",async()=>{
            put(await request("logout",{provider:prompt,confirmed:true}));signOff("");
          })},"确认退出"))),
      qr && h("div",{className:"jy-qr"},
        h("img",{src:qr.image,alt:labels[qr.provider]+"登录二维码",referrerPolicy:"no-referrer"}),
        h("p",{role:"status"},qr.hint||"使用"+labels[qr.provider]+"扫码登录"),
        h("div",{className:"jy-native-actions"},h("button",{onClick:()=>show(null)},"取消扫码"),h("button",{onClick:()=>login(qr.provider)},"刷新二维码"))),
      captcha && h("div",{className:"jy-qr"},
        h("img",{src:captcha.image,alt:"百度网盘验证码"}),h("p",null,captcha.prompt || "请填写图片中的字符"),
        h("input",{"aria-label":"图片验证码",value:code,onChange:e=>fill(e.target.value),maxLength:32,autoComplete:"off"}),
        h("div",{className:"jy-native-actions"},
          h("button",{disabled:!!busy,onClick:()=>answer("cancelCaptcha")},"取消"),
          h("button",{disabled:!!busy,onClick:()=>answer("refreshCaptcha")},"换一张"),
          h("button",{disabled:!!busy||!code.trim(),onClick:()=>answer("submitCaptcha")},"提交验证码"))),
      h("p",null,"登录状态保存在本机助手的独立目录，与桌面版分开。"));
  }

  function Drive({React,send,text,back,backLabel,notify}) {
    const h=React.createElement, model=useComponent(React,"pan",send);
    const {busy,data,request,run,put,status,fail}=model;
    const [raw,input]=React.useState(text), [pwd,setPwd]=React.useState("");
    const [shares,detected]=React.useState([]), [key,choose]=React.useState("");
    const [stack,navigate]=React.useState([]), [selected,pick]=React.useState(new Map());
    const [search,query]=React.useState(""), [order,sort]=React.useState("original"), [plan,stage]=React.useState(null);
    const [limit,more]=React.useState(80);
    const view=stack.at(-1), locked=!!busy||!!plan;
    const link=shares.find(x=>x.key===key);
    const rows=(view?.entries||[]).filter(row=>row.name.toLowerCase().includes(search.trim().toLowerCase()));
    if (order==="size") rows.sort((a,b)=>b.size-a.size);
    if (order==="name") rows.sort((a,b)=>a.name.localeCompare(b.name,"zh",{numeric:true}));
    if (order==="folder") rows.sort((a,b)=>Number(b.folder)-Number(a.folder));
    const all=rows.length>0 && rows.every(item=>selected.has(item.id));
    const unseen=selected.size-rows.filter(row=>selected.has(row.id)).length;
    const bytes=[...selected.values()].reduce((n,row)=>n+(row.folder?0:row.size||0),0);
    function reset(list=[]) {
      navigate(list);stage(null);pick(new Map());query("");more(80);
    }
    const open=()=>run("正在读取分享…",async()=>{
      let current=link;
      if(!current) {
        const {links}=await request("detect",{text:raw});
        detected(links);current=links[0];choose(current.key);
        if(links.length>1){notify("识别到 "+links.length+" 个分享，请选择后打开。");return;}
      }
      reset();
      const result=await request("open",{key:current.key,pwd});
      setPwd("");
      if(result.needPassword)throw Error(result.wrongPassword?"提取码错误，请重新填写。":"请填写分享提取码。");
      reset([result]);
    });
    const follow=row=>run("正在打开文件夹…",async()=>{
      const next=await request("folder",{session:view.session,id:row.id});
      navigate([...stack,{...next,title:row.name}]);query("");more(80);
    });
    function toggle(items,checked) {
      const next=new Map(selected);
      for (const row of items) {
        if (checked) next.set(row.id,row);
        else next.delete(row.id);
      }
      if (next.size>500) {fail("单次最多勾选 500 项，请缩小选择范围。");return;}
      pick(next);fail("");
    }
    const prepare=()=>run("正在核对账号和空间…",async()=>{
      stage(await request("stage",{session:view.session,ids:[...selected.keys()]}));
    });
    const confirm=()=>run("正在添加下载任务…",async()=>{
      stage(null);
      const result=await request("confirm",{session:view.session,confirmation:plan.confirmation});
      if(result.added && !result.failed)pick(new Map());
      notify(result.duplicate?"这些文件已在队列中。":"已加入 "+result.added+" 个文件"+(result.failed?"，另有 "+result.failed+" 项未能添加":""),!!result.failed);
      await status();
    });
    const reveal=()=>run("正在打开目录…",()=>request("reveal"));
    const act=(op,row)=>op==="reveal"?reveal():run("正在更新任务…",async()=>put(await request(op,{id:row.id})));
    return h(ComponentPage,{React,kind:"pan",title:"网盘下载",model,back,backLabel},data && h(React.Fragment,null,
      h("div",{className:"jy-native-block"},
        h("h3",null,"打开分享"),
        h("textarea",{value:raw,disabled:locked,rows:3,"aria-label":"网盘分享",autoComplete:"off",spellCheck:false,maxLength:16384,
          placeholder:"粘贴百度、夸克或 123 云盘分享文案",onChange:e=>{input(e.target.value);detected([]);choose("");setPwd("");reset();}}),
        shares.length>1 && h("select",{"aria-label":"选择分享",disabled:locked,value:key,onChange:e=>{choose(e.target.value);setPwd("");reset();}},
          ...shares.map((l,i)=>h("option",{key:l.key,value:l.key},labels[l.provider]+" · 分享 "+(i+1)+" / "+shares.length))),
        h("div",{className:"jy-native-line"},
          h("input",{type:"password",maxLength:32,autoComplete:"off",value:pwd,disabled:locked,placeholder:link?.hasCode?"已识别提取码":"提取码（选填）",
            "aria-label":"提取码",onChange:e=>setPwd(e.target.value),onKeyDown:e=>{if(e.key==="Enter" && raw.trim())open();}}),
          h("button",{className:"primary",disabled:locked||!raw.trim(),onClick:open},"读取分享"))),
      h(Accounts,{React,model,only:view?.provider||link?.provider}),
      view && h("div",{className:"jy-native-block jy-drive-files"},
        h("div",{className:"jy-native-line"},
          stack.length>1 && h("button",{disabled:locked,onClick:()=>{navigate(stack.slice(0,-1));query("");more(80);}},"上一级"),
          h("strong",{title:view.title},view.title || labels[view.provider]),
          h("button",{disabled:locked,onClick:()=>{request("close",{session:view.session}).catch(()=>{});reset();}},"关闭分享")),
        h("div",{className:"jy-native-line"},
          h("input",{type:"search",placeholder:"搜索此目录",value:search,disabled:locked,onChange:e=>{query(e.target.value);more(80);}}),
          h("select",{value:order,disabled:locked,"aria-label":"文件排序",onChange:e=>sort(e.target.value)},
            ...[["original","默认顺序"],["name","按名称"],["size","按大小"],["folder","文件夹优先"]].map(([v,t])=>h("option",{key:v,value:v},t)))),
        h("div",{className:"jy-native-line"},
          h("label",null,h("input",{type:"checkbox",checked:all,disabled:locked||!rows.length,onChange:e=>toggle(rows,e.target.checked)}),"全选当前 "+rows.length+" 项"),
          h("button",{disabled:locked||!selected.size,onClick:()=>pick(new Map())},"清空选择")),
        h("div",{className:"jy-drive-list"},...rows.slice(0,limit).map(row=>
          h("div",{className:"jy-native-line",key:row.id},
            h("input",{type:"checkbox",checked:selected.has(row.id),"aria-label":"选择 "+row.name,disabled:locked,onChange:e=>toggle([row],e.target.checked)}),
            h("button",{type:"button",className:"jy-file-label",disabled:locked,title:row.name,
              onClick:()=>row.folder?follow(row):toggle([row],!selected.has(row.id))},
              h(ui.Icon,{React,name:row.folder?"folder":"file"}),h("span",null,row.name)),
            h("small",null,row.folder?"打开 ›":size(row.size)))),
          !rows.length && h("p",null,search?"没有匹配的文件":"此目录为空"),
          limit<rows.length && h("button",{onClick:()=>more(limit+100)},"显示更多")),
        h("p",null,"已选 "+selected.size+" 项"+(unseen?" · 含当前列表外 "+unseen+" 项":"")+(bytes?" · 已知 "+size(bytes):"")),
        plan ? h("div",{className:"jy-confirm",role:"group","aria-label":"确认网盘转存"},
          h("h3",null,"下载 "+plan.count+" 项"+(plan.folders?"，含子目录全部文件":"")),
          plan.note && h("p",null,plan.note),
          h("p",null,"临时转存可能占用"+labels[view.provider]+"空间。部分副本会保留，请自行核对并清理。"),
          h("div",{className:"jy-native-actions"},
            h("button",{disabled:!!busy,onClick:()=>stage(null)},"返回选择"),
            h("button",{disabled:!!busy,className:"primary",onClick:confirm},"确认转存并下载"))):
          h("button",{disabled:!!busy||!selected.size,className:"primary wide",onClick:prepare},"核对并下载所选")),
      h(RemoteTasks,{React,tasks:data.tasks,heading:"网盘传输",act,disabled:busy,drive:true,openFolder:reveal}),
      data.cleanup && h("p",null,"网盘中可能留有临时副本，请检查剩余空间。"),
      h("p",null,"保存到个人文件夹的 Downloads / 即影 / 网盘。关闭侧栏后将继续下载，请保留浏览器运行。")));
  }
  Object.assign(ui,{Drive,useComponent,ComponentPage,RemoteTasks});
})();
