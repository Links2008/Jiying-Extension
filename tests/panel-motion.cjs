/* 在独立 Edge / Chrome 资料目录中验证平移方向、页面状态和减少动态效果设置。 */
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const dir=fs.mkdtempSync(path.join(process.env.JIYING_QA||os.tmpdir(),"panel21-"));
const extension=process.env.TEST_EXTENSION||path.resolve("extension");
let ctx,tab;
(async()=>{
  console.log("测试目录",dir);
  ctx=await chromium.launchPersistentContext(path.join(dir,"profile"),{
    executablePath:process.env.CHROME,ignoreDefaultArgs:["--disable-extensions"],
    args:["--load-extension="+extension,"--no-first-run"],headless:true,
    viewport:{width:385,height:720},reducedMotion:"no-preference"
  });
  const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:10000});
  await worker.evaluate(()=>chrome.storage.local.set({autoCheck:false,lastTry:Date.now()}));
  tab=await ctx.newPage();
  const errors=[];
  tab.on("pageerror",e=>errors.push(e.message));
  tab.setDefaultTimeout(4500);
  await tab.addInitScript(()=>{
    if (!globalThis.chrome?.runtime?.id) return;
    const send=chrome.runtime.sendMessage.bind(chrome.runtime);
    chrome.runtime.sendMessage=async (msg,...args)=>{
      if(msg?.action==="tasks")return {ok:true,data:Array.from({length:28},(_,i)=>({
        id:String(i),title:"Demo · 测试文件 "+(i+1),status:i<24?"completed":"downloading",progress:window.progress??.14,
        kind:"download",width:1280,height:720,createdAt:Date.now()-i*1000
      }))};
      if(msg?.action==="download")return new Promise(resolve=>{
        window.finishSubmit=()=>resolve({ok:true,data:{id:"new"}});
      });
      return send(msg,...args);
    };
    window.transitions=[];
    const animate=Element.prototype.animate;
    Element.prototype.animate=function(frames,options){
      const animation=animate.call(this,frames,options);
      if(options?.id?.startsWith("jy-")){
        window.transitions.push(animation);
        if(window.freeze!=null){animation.pause();animation.currentTime=window.freeze;}
      }
      return animation;
    };
  });
  await tab.goto(worker.url().replace("background.js","sidepanel.html"));
  const one=sel=>tab.locator(sel);
  const stage=one(".panel-stage");
  await stage.waitFor();
  const nav={tasks:".single-tabs button:nth-of-type(2)",download:".single-tabs button:first-of-type",settings:"[aria-label='打开设置']",back:".single-back"};
  const settle=async()=>{
    await tab.evaluate(async()=>{
      window.freeze=null;
      const active=document.getAnimations().filter(a=>a.id?.startsWith("jy-"));
      for(const a of active)if(a.playState==="paused")a.play();
      await Promise.allSettled(active.map(a=>a.finished));
    });
    await tab.waitForTimeout(45);
  };
  const freeze=(ms=60)=>tab.evaluate(v=>{window.freeze=v;},ms);
  const go=async key=>{
    await one(nav[key]).click();
    await settle();
  };
  const input=one(".probe input");
  await input.fill("https://demo.invalid/sample.mp4");
  const form=one(".probe");
  const oldTop=(await form.boundingBox()).y;
  await freeze(0);
  await one(".probe button[type=submit]").click();
  await one(".quality-line").waitFor();
  const startTop=(await form.boundingBox()).y;
  const hero=await tab.evaluate(()=>document.getAnimations().filter(a=>a.id.startsWith("jy-")).map(a=>a.id));
  console.log("解析框首次位置",oldTop,startTop,hero);
  assert.ok(Math.abs(startTop-oldTop)<1);
  assert.ok(["jy-parse-position","jy-result-in","jy-action-in","jy-clip-in"].every(id=>hero.includes(id)));
  await settle();
  const compactTop=(await form.boundingBox()).y;
  assert.ok(compactTop<startTop-60);
  const toggle=one(".jy-clip input[type=checkbox]");
  await freeze(83);
  await toggle.click();
  const mid=await one(".jy-fold").evaluate(el=>[el.getBoundingClientRect().height,el.scrollHeight]);
  assert.ok(mid[0]>0 && mid[0]<mid[1]);
  await freeze(0);
  await toggle.click();
  const returning=await one(".jy-fold").evaluate(el=>el.getBoundingClientRect().height);
  assert.ok(Math.abs(mid[0]-returning)<1);
  await settle();
  assert.equal(await one(".jy-times").count(),0);
  console.log("通过输入框原位移动、结果卡片进入和截取区中途反向");
  const motion=async key=>{
    await freeze(58);
    await one(nav[key]).click();
    const data=await tab.evaluate(()=>{
      const read=active=>{
        const page=document.querySelector(".panel-page[data-active="+active+"]:not([hidden])");
        const style=getComputedStyle(page),matrix=new DOMMatrix(style.transform);
        const animation=page.getAnimations().find(a=>a.id.startsWith("jy-page"));
        return {x:matrix.m41,y:matrix.m42,scale:matrix.a,opacity:+style.opacity,
          ms:animation.effect.getTiming().duration,inert:page.inert};
      };
      return {before:read(false),after:read(true)};
    });
    console.log("平移",key,JSON.stringify(data));
    await tab.screenshot({path:path.join(dir,"motion-"+key+".png")});
    const direction=["back","download"].includes(key)?-1:1;
    assert.ok(data.before.y*direction<0 && data.before.y*direction>-5 && data.after.y*direction>0 && data.after.y*direction<14);
    assert.equal(data.before.ms,105);assert.equal(data.after.ms,250);
    assert.ok(data.before.inert && !data.after.inert);
    for(const item of [data.before,data.after]){
      assert.ok(item.opacity>0 && item.opacity<1);
      assert.equal(item.scale,1);assert.equal(item.x,0);
    }
    await settle();
    assert.equal(await one(".panel-page:not([hidden])").count(),1);
  };
  await motion("tasks");
  await tab.evaluate(()=>{window.progress=.77;});
  await freeze(78);
  await one("[aria-label='刷新任务']").click();
  await tab.waitForFunction(()=>document.getAnimations().some(a=>a.id==="jy-progress"));
  const progress=await tab.evaluate(()=>document.getAnimations().find(a=>a.id==="jy-progress").effect.getTiming().duration);
  assert.equal(progress,150);
  await settle();
  await tab.evaluate(()=>{window.progress=.22;});
  await one("[aria-label='刷新任务']").click();
  await tab.waitForTimeout(50);
  assert.equal(await tab.evaluate(()=>document.getAnimations().filter(a=>a.id==="jy-progress").length),0);
  console.log("通过进度前进平滑更新、进度回退直接显示");
  await one(".single-filter button:last-child").click();
  await one("[aria-label='搜索任务']").fill("  DEMO   ");
  assert.equal(await one(".single-task").count(),24);
  const scroll=await one(".panel-page[data-active=true] .single-panel-scroll").evaluate(e=>{e.scrollTop=325;return e.scrollTop;});
  assert.ok(scroll>200);
  await motion("settings");
  await motion("back");
  assert.equal(await one("[aria-label='搜索任务']").inputValue(),"  DEMO   ");
  assert.equal(await one(".single-filter .selected").innerText(),"已完成");
  assert.ok(Math.abs(await one(".panel-page[data-active=true] .single-panel-scroll").evaluate(e=>e.scrollTop)-scroll)<2);
  await motion("download");
  assert.equal(await input.inputValue(),"https://demo.invalid/sample.mp4");
  assert.equal(await one(".quality-line input:checked").count(),1);
  console.log("通过四次进入和返回、画质选择、队列过滤及滚动恢复");
  await freeze(72);
  await one(nav.tasks).click();
  const readPosition=()=>tab.evaluate(()=>{
    const s=getComputedStyle(document.querySelector('[data-view="download"]'));
    return [new DOMMatrix(s.transform).m42,+s.opacity];
  });
  const prev=await readPosition();
  await freeze(0);
  await one(nav.download).click();
  const now=await readPosition();
  assert.ok(Math.abs(prev[0]-now[0])<.03 && Math.abs(prev[1]-now[1])<.005);
  console.log("通过切页反向时位置与透明度连续",prev,now);
  await settle();
  await tab.evaluate(()=>{
    const btn=document.querySelectorAll("nav button");
    btn[1].click();
    const old=document.getAnimations().find(a=>a.id==="jy-page-out");
    document.querySelector("[aria-label='打开设置']").click();
    window.sharedExit=!!old && document.getAnimations().includes(old);
  });
  assert.ok(await tab.evaluate(()=>window.sharedExit),"连续切第三页时没有保留原退场动画");
  await settle();
  assert.equal(await stage.getAttribute("data-pane"),"settings");
  assert.equal(await one(".panel-page:not([hidden])").count(),1);
  await go("download");
  await tab.evaluate(()=>{const buttons=document.querySelectorAll("nav button");for(const n of [1,0,1,0,1])buttons[n].click();});
  await settle();
  assert.equal(await stage.getAttribute("data-pane"),"tasks");
  await go("download");
  await one(".single-panel-footer .primary").click();
  await tab.waitForFunction(()=>typeof window.finishSubmit==="function");
  await go("settings");
  await tab.evaluate(()=>window.finishSubmit());
  await tab.waitForTimeout(400);
  assert.equal(await stage.getAttribute("data-pane"),"settings");
  await go("back");
  await one(".clear-source").click();
  await one(".desktop-parse>h2").waitFor();
  assert.equal(await one(".quality-line").count(),0);
  await tab.emulateMedia({reducedMotion:"reduce"});
  const count=await tab.evaluate(()=>window.transitions.length);
  await go("tasks");
  assert.equal(await tab.evaluate(()=>window.transitions.length),count);
  await tab.emulateMedia({reducedMotion:"no-preference"});
  await one(nav.download).focus();
  await tab.keyboard.press("Enter");
  await tab.waitForTimeout(120);
  assert.equal(await stage.getAttribute("data-pane"),"download");
  assert.equal(await tab.evaluate(()=>window.transitions.length),count);
  console.log("通过快速连点、提交期间进设置、清空链接、键盘和减少动态效果");
  for(const width of [320,435]){
    await tab.setViewportSize({width,height:630});
    await tab.emulateMedia({colorScheme:width===320?"dark":"light"});
    for(const key of ["tasks","settings","download"]){
      await go(key);
      assert.ok(await one(".panel-page[data-active=true] .single-panel-scroll").evaluate(m=>m.scrollWidth<=m.clientWidth+1 && document.documentElement.scrollWidth<=innerWidth));
      await tab.screenshot({path:path.join(dir,key+"-"+width+".png")});
    }
  }
  assert.deepEqual(errors,[]);
  console.log("通过窄屏、正常宽度、亮暗主题和控制台错误检查");
})().catch(e=>{console.error(e.stack?.slice(0,600));process.exitCode=1;}).finally(async()=>{await ctx?.close();});
