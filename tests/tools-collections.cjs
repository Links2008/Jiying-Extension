/* 独立资料目录。默认走固定目录响应，LIVE_BILI=1 时检查用户给出的公开合集，不下载视频。 */
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const base=fs.mkdtempSync(path.join(process.env.JIYING_QA || os.tmpdir(),"collection-"));
const live=process.env.LIVE_BILI==="1", source=process.env.TEST_EXTENSION||path.resolve("extension");
const link="https://space.bilibili.com/946974/lists/2046621?type=season";
let ctx,tab;
const errors=[];
const shot=async(name)=>{
  if(!process.env.VERIFY_SHOT_DIR)return;
  await tab.waitForTimeout(320);
  await tab.screenshot({path:path.join(process.env.VERIFY_SHOT_DIR,name+".png")});
};
const button=name=>tab.getByRole("button",{name,exact:true});
const fits=async()=>{
  const overflow=await tab.evaluate(()=>[document.documentElement,...document.querySelectorAll(".panel-page[data-active=true] .single-panel-scroll,.jy-tool-list,.jy-updates,.jy-batch-card,.jy-picker")]
    .filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>[el.className,el.scrollWidth,el.clientWidth]));
  assert.deepEqual(overflow,[]);
};
(async()=>{
  const extension=path.join(base,"extension");
  fs.cpSync(source,extension,{recursive:true,filter:file=>path.basename(file)!=="jiying-install.json"});
  // 无头模式在临时副本中预授予与实际操作相同的可选网站权限，不触碰浏览器用户配置。
  const m=path.join(extension,"manifest.json"), manifest=JSON.parse(fs.readFileSync(m));
  manifest.host_permissions=manifest.optional_host_permissions;delete manifest.optional_host_permissions;
  fs.writeFileSync(m,JSON.stringify(manifest));
  ctx=await chromium.launchPersistentContext(path.join(base,"profile"),{executablePath:process.env.CHROME,headless:true,
    colorScheme:"dark",ignoreDefaultArgs:["--disable-extensions"],args:["--load-extension="+extension,"--no-first-run"],
    viewport:{width:385,height:810}});
  const sw=ctx.serviceWorkers().find(w=>w.url().endsWith("background.js")) || await ctx.waitForEvent("serviceworker",{timeout:12000});
  await sw.evaluate(async live=>{
    await chrome.storage.local.set({autoCheck:false,lastTry:Date.now()});
    if(live)return;
    const real=self.fetch;
    self.fetch=async(url,...args)=>{
      if(String(url).startsWith("https://api.bilibili.com/x/space/fav/season/list?")){
        await new Promise(done=>setTimeout(done,1050));
        return Response.json({code:0,data:{info:{title:"样片日记",upper:{mid:946974},id:2046621,media_count:26},
          medias:Array.from({length:26},(_,i)=>({bvid:"BV"+String(i+1).padStart(10,"0"),title:"片段 "+(i+1),duration:301+i}))}});
      }
      if(String(url)==="https://t.cn/Ab123456"){
        const redirect=new Response(null);
        Object.defineProperty(redirect,"url",{value:"https://weibo.com/1234567/ABCdef123"});
        return redirect;
      }
      if(String(url).startsWith("https://weibo.com/ajax/statuses/show?")){
        await new Promise(r=>setTimeout(r,550));
        return Response.json({idstr:"5123456789123456",mblogid:"ABCdef123",user:{id:1234567},
          page_info:{object_id:"1034:1234567890123456",page_pic:"https://wx1.sinaimg.cn/qa/small.jpg",
            media_info:{video_title:"微博样例",big_pic_info:{pic_big:{url:"https://wx1.sinaimg.cn/qa/large.jpg"}},
            playback_list:[{play_info:{url:"https://f.video.weibocdn.com/movie.mp4",mime:"video/mp4",
              audio_codecs:"aac",quality_label:"720p",width:1280,height:720,duration:7}},
              {play_info:{url:"https://wx1.sinaimg.cn/storyboard.jpg",mime:"image/jpeg"}}]}}});
      }
      if(String(url).startsWith("https://weibo.com/tv/api/component?"))
        return Response.json({data:{Component_Play_Playinfo:{title:"视频号样例",oid:"1034:1234567890123456",
          urls:{"高清 1080P":"https://f.video.weibocdn.com/hd.mp4","标清 480P":"https://f.video.weibocdn.com/sd.mp4"}}}});
      if(String(url).endsWith("/updates/extension.json"))
        return Response.json({product:"Jiying-Extension",channel:"stable",version:chrome.runtime.getManifest().version,notes:["本地验收"],sha256:"1".repeat(64)});
      return real(url,...args);
    };
  },live);
  tab=await ctx.newPage();
  tab.setDefaultTimeout(live?22000:6500);
  tab.on("pageerror",e=>errors.push(e.message));
  await tab.addInitScript(()=>{
    const send=chrome.runtime.sendMessage.bind(chrome.runtime);
    window.lists=[];
    chrome.runtime.sendMessage=(msg,...args)=>{
      const response=send(msg,...args);
      if(msg?.action==="resolve-playlist")response.then(v=>window.lists.push(v.data));
      return response;
    };
  });
  await tab.goto(sw.url().replace("background.js","sidepanel.html"));
  const nav=tab.locator(".single-tabs");
  await nav.waitFor();
  assert.deepEqual(await nav.locator("button").allTextContents(),["解析","下载记录","小工具"]);
  assert.equal(await tab.locator(".jy-home-tools,.jy-tool-item").count(),0);
  await shot("home-dark");
  if(!live) {
    await button("小工具").click();
    assert.deepEqual(await tab.locator(".jy-tool-text strong").allTextContents(),["批量添加","网盘","桌面引擎","本地工具"]);
    await shot("tools-dark");await fits();
    await tab.setViewportSize({width:320,height:675});await fits();
    await tab.emulateMedia({colorScheme:"light"});
    await shot("tools-small-light");
    await button("网盘").focus();await tab.keyboard.press("Enter");
    await button("返回小工具").click();
    await button("桌面引擎").click();await button("返回小工具").click();
    await button("批量添加").click();
    await tab.getByRole("dialog",{name:"批量添加"}).waitFor();
    await tab.keyboard.press("Escape");
    await button("下载记录").click();await fits();
    assert.equal(await button("下载记录").count(),1);
    assert.equal(await tab.locator(".single-filter").count(),0);
    for(const text of ["全部","进行中","未完成","已完成"])assert.equal(await button(text).count(),0);
    await tab.getByLabel("搜索任务",{exact:true}).waitFor();
    await button("打开设置").click();
    await tab.emulateMedia({colorScheme:"dark"});
    await tab.setViewportSize({width:385,height:810});
    const entry=tab.locator(".jy-update-entry");
    await entry.scrollIntoViewIfNeeded();
    assert.deepEqual(await entry.locator("button").allTextContents(),["检查更新"]);
    assert.equal(await tab.locator(".jy-updates,.jy-auto,.jy-foot").count(),0);
    await shot("settings-dark");await fits();
    await button("检查更新").click();
    await tab.getByText("已是最新版本",{exact:true}).waitFor();
    assert.equal(await tab.getByRole("switch").count(),0);
    await shot("check-dark");await fits();
    await button("关闭更新").click();
    await entry.locator("button").waitFor();
    await nav.getByText("解析",{exact:true}).click();
    console.log("通过 小工具四个入口、键盘返回、记录入口、设置单按钮、弹窗检查、深浅窄屏");
  }
  const field=tab.locator(".probe input");
  const submit=async value=>{await field.fill(value);await tab.locator("form.probe button[type=submit]").click();};
  const loaded=async()=>{
    await tab.locator(".jy-deck-chip,.desktop-parse .inline-error").first().waitFor();
    if(await tab.locator(".desktop-parse .inline-error").count())throw Error(await tab.locator(".desktop-parse .inline-error").innerText());
    return tab.evaluate(()=>window.lists.at(-1));
  };
  if(!live){
    const hits=[];
    await tab.route("https://wx1.sinaimg.cn/qa/*",route=>{
      const large=route.request().url().endsWith("large.jpg");
      hits.push(large?"large":"small");
      if(large)return route.abort();
      return route.fulfill({contentType:"image/svg+xml",body:'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="#526be7"/></svg>'});
    });
    await submit("分享微博 http://t.cn/Ab123456");
    await tab.locator(".jy-skeleton-single").waitFor();
    assert.equal(await tab.locator(".jy-skeleton-single .jy-skeleton-row").count(),1);
    const ghost=await tab.locator(".jy-ghost-thumb").boundingBox();
    await tab.getByRole("heading",{name:"微博样例",exact:true}).waitFor();
    assert.equal(await tab.locator("button.jy-resolution").count(),0);
    assert.equal(await tab.locator(".jy-resolution strong").textContent(),"720p");
    await tab.locator(".jy-picture[data-loaded=true]").waitFor();
    assert.deepEqual(hits,["large","small"]);
    const photo=await tab.locator(".jy-picture").boundingBox();
    assert.ok(photo.width>330 && Math.abs(ghost.width-photo.width)<2 && Math.abs(ghost.height-photo.height)<2);
    await button("放大封面").click();
    const dialog=tab.getByRole("dialog",{name:"封面预览"});
    await dialog.waitFor();
    const scroll=dialog.locator(".jy-view-scroll");
    await tab.waitForFunction(()=>{const el=document.querySelector(".jy-view-scroll");return el.scrollWidth>el.clientWidth*1.9&&el.scrollLeft>0;});
    await button("完整显示").click();
    assert.ok(await scroll.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    await button("关闭预览").click();
    await dialog.waitFor({state:"hidden"});
    await tab.setViewportSize({width:300,height:630});await fits();
    await tab.setViewportSize({width:385,height:810});
    console.log("通过 高清封面失效回退、单条预览尺寸、骨架一致、放大与收起");
    await button("清空链接").click();
    await submit("https://video.weibo.com/show?fid=1034%3A1234567890123456");
    await tab.getByRole("heading",{name:"视频号样例",exact:true}).waitFor();
    const quality=tab.locator("button.jy-resolution"), levels=tab.getByRole("group",{name:"下载画质"});
    const selected=async value=>{
      await tab.locator(".jy-resolution[aria-expanded=false]").waitFor();
      await levels.waitFor({state:"hidden"});
      assert.equal(await quality.locator("strong").innerText(),value);
      assert.ok((await tab.locator(".single-panel-footer button.primary").innerText()).includes(value));
    };
    await selected("1080p");
    await tab.setViewportSize({width:300,height:630});
    await quality.click();await levels.waitFor();await fits();
    assert.deepEqual(await tab.locator(".quality-line b").allTextContents(),["1080p","480p"]);
    await levels.getByText("480p").click();
    await selected("480p");
    assert.ok(await quality.evaluate(b=>b===document.activeElement));
    await quality.press("Enter");
    await tab.keyboard.press("Tab");
    assert.ok(await levels.locator("input:checked").evaluate(b=>b===document.activeElement));
    await tab.keyboard.press("ArrowUp");
    assert.equal(await quality.getAttribute("aria-expanded"),"true");
    await tab.keyboard.press("Enter");
    await selected("1080p");
    await quality.click();await levels.waitFor();
    await tab.keyboard.press("Escape");
    await selected("1080p");
    await tab.setViewportSize({width:385,height:810});
    console.log("通过 单档直接显示、多档默认收起、点选后同步下载、方向键选择和 Esc 收起");
    assert.equal(await tab.locator(".jy-picture,.jy-view-cover").count(),0);
    await button("清空链接").click();
    await submit("https://weibo.com/1234567/Wrong1234");
    await tab.getByText(/作品编号不符/).waitFor();
    await button("打开原作品").waitFor();
    assert.equal(await tab.locator(".quality-line,.jy-resolution").count(),0);
    await button("清空链接").click();
    console.log("通过 微博短链接、单条骨架、视频号清晰度与错片保护");
  }
  await submit(link);
  if(!live) {
    await tab.getByRole("status",{name:"正在读取列表"}).waitFor();
    await shot("skeleton-dark");await fits();
    await button("清空链接").click();await tab.waitForTimeout(1200);
    assert.equal(await tab.locator(".jy-skeleton,.jy-batch-card").count(),0);
    await tab.emulateMedia({reducedMotion:"reduce"});
    await submit(link);
    await tab.locator(".jy-skeleton-collection").waitFor();
    assert.equal(await tab.locator(".jy-skeleton").evaluate(el=>el.getAnimations({subtree:true}).length),0);
  }
  const list=await loaded();
  const count=list.entries.length;
  assert.equal(list.heading,"B 站合集");
  assert.equal(list.title,"样片日记");
  assert.ok(count>0 && !list.truncated);
  assert.equal(count,new Set(list.entries.map(x=>x.url)).size);
  assert.ok(list.entries.every(x=>/^https:\/\/www.bilibili.com\/video\/BV[\w]{10}\/\?p=1$/.test(x.url)));
  if(!live)assert.equal(count,26);
  if(live && process.env.BILI_EXPECTED){
    const data=JSON.parse(fs.readFileSync(process.env.BILI_EXPECTED,"utf8")).data;
    const expected=data.medias || data.archives;
    assert.deepEqual(list.entries.map(x=>[x.url,x.title]),expected.map(x=>["https://www.bilibili.com/video/"+x.bvid+"/?p=1",x.title]));
  }
  await button("后台解析并下载所选（"+count+"）").waitFor();
  await button("选集 · "+count+" 集").waitFor();
  await fits();
  if(live){await tab.waitForTimeout(650);await shot("season-live");}
  await tab.locator(".jy-deck-chip").click();
  assert.deepEqual(await tab.locator(".jy-entry-jump strong").allTextContents(),list.entries.map(x=>x.title));
  if(live)await shot("picker-live");
  await tab.locator(".jy-entry input").first().uncheck();await button("完成").click();
  await button("后台解析并下载所选（"+(count-1)+"）").waitFor();
  console.log("通过 "+(live?"在线":"模拟")+"粘贴、选集、勾选数量、逐条核对",list.title,count,list.entries[0].url);
  await button("返回单条").click();
  await field.waitFor();
  // 让真实浏览器返回空间页标签的地址，隔离页只提供网页外壳，避免自动播放。
  const active=await ctx.newPage();
  await active.route(link,r=>r.fulfill({contentType:"text/html",body:"<title>合集页面</title>"}));
  await active.goto(link);await active.bringToFront();
  await tab.locator("form.probe").evaluate(form=>form.requestSubmit());
  assert.deepEqual((await loaded()).entries.map(x=>x.url),list.entries.map(x=>x.url));
  await active.close();await tab.bringToFront();
  console.log("通过 从当前标签页读取同一合集");
  if(!live){
    await button("返回单条").click();
    await submit(link+" "+list.entries[0].url+" https://example.org/a.mp4");
    await loaded();
    await button("选集 · 27 集").waitFor();
    console.log("通过 旧响应隔离、减少动效、混合导入去重");
  } else if(process.env.BILI_QUALITY==="1"){
    await button("读取本条画质").click();
    await tab.locator(".jy-quality-select,.jy-current-notice .jy-fail").first().waitFor({timeout:45000});
    if(await tab.locator(".jy-current-notice .jy-fail").count())throw Error(await tab.locator(".jy-current-notice .jy-fail").innerText());
    console.log("首条画质",await tab.locator(".jy-quality-select option").allTextContents());
    assert.equal(await tab.locator(".jy-batch-title").innerText(),list.entries[0].title);
    assert.equal(await tab.locator(".jy-photo-front img").getAttribute("src"),list.entries[0].poster);
    await shot("season-quality");
  }
  assert.deepEqual(errors,[]);
})().catch(async e=>{
  console.error(e.stack?.slice(0,600),errors);
  if(tab && !tab.isClosed())console.error((await tab.locator("body").innerText().catch(()=>"")).slice(0,350));
  process.exitCode=1;
}).finally(async()=>{await ctx?.close();});
