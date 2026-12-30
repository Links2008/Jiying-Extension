/* 使用隔离浏览器、合成帖子和自制清单测试侧栏。只在临时副本中预授测试网站访问权限。 */
const {chromium}=require("playwright-core");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),assert=require("node:assert/strict");
const tmp=fs.mkdtempSync(path.join(process.env.JIYING_QA||os.tmpdir(),"current19-"));
const ext=path.join(tmp,"extension"),root=process.env.TEST_EXTENSION||path.resolve("extension");
for(const file of fs.readdirSync(root,{recursive:true})){
  const src=path.join(root,file),dst=path.join(ext,file);
  if(!fs.statSync(src).isFile())continue;
  fs.mkdirSync(path.dirname(dst),{recursive:true});
  fs.writeFileSync(dst,fs.readFileSync(src));
}
const manifest=JSON.parse(fs.readFileSync(path.join(ext,"manifest.json")));
manifest.host_permissions=manifest.optional_host_permissions;
fs.writeFileSync(path.join(ext,"manifest.json"),JSON.stringify(manifest));
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const sampleUrl="https://video.twimg.com/ext_tw_video/50001/pu/vid/avc1/1280x720/demo.mp4";
const files=path.join(tmp,"downloads");
let server,sample,localUrl,parts=0;
async function setupSample(){
  if (!process.env.FFMPEG || manifest.version==="0.4.18") return;
  // 用本机生成的静音测试画面验证实际保存。只在测试副本中重定向一条指定的模拟地址。
  fs.mkdirSync(files);
  const profile=path.join(tmp,"profile","Default");
  fs.mkdirSync(profile,{recursive:true});
  fs.writeFileSync(path.join(profile,"Preferences"),JSON.stringify({download:{default_directory:files,prompt_for_download:false,directory_upgrade:true}}));
  const src=path.join(tmp,"sample.mp4");
  require("node:child_process").execFileSync(process.env.FFMPEG,["-loglevel","error","-f","lavfi","-i",
    "testsrc2=size=1280x720:rate=24:duration=5","-f","lavfi","-i","anullsrc=channel_layout=stereo:sample_rate=48000:d=5",
    "-c:v","libx264","-preset","ultrafast","-crf","9","-c:a","aac",src],{windowsHide:true});
  sample=fs.readFileSync(src);
  assert.ok(sample.length>2*1024*1024);
  server=require("node:http").createServer((req,res)=>{
    const m=/^bytes=(\d+)-(\d+)$/.exec(req.headers.range||"");
    if (!m || req.url!=="/sample.mp4"){res.writeHead(404);res.end();return;}
    const start=+m[1],end=+m[2];
    if (end>0) parts++;
    res.writeHead(206,{"Content-Type":"video/mp4","Content-Length":end-start+1,
      "Content-Range":"bytes "+start+"-"+end+"/"+sample.length,"ETag":'"fixture-50001"'});
    res.end(sample.subarray(start,end+1));
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  localUrl="http://127.0.0.1:"+server.address().port+"/sample.mp4";
  const html=path.join(ext,"offscreen.html");
  fs.writeFileSync(html,fs.readFileSync(html,"utf8").replace("<body>",'<body><script src="fixture.js"></script>'));
  fs.writeFileSync(path.join(ext,"fixture.js"),"const load=fetch;globalThis.fetch=(u,i)=>load(u==="+JSON.stringify(sampleUrl)+"?"+JSON.stringify(localUrl)+":u,i);");
}
async function until(fn,what,ms=4800) {
  const end=Date.now()+ms;
  while(Date.now()<end){if(await fn())return;await delay(65);}
  throw Error("等待超时 "+what);
}
const post=id=>"https://x.com/fixture/status/"+id;
function html(id,mode="direct"){
  const url="https://video.twimg.com/ext_tw_video/"+id+"/pu/vid/avc1/1280x720/demo.mp4";
  const video=(n,src)=>'<article data-testid="tweet"><a href="/fixture/status/'+n+'"><time>今天</time></a><div data-testid="tweetText">目标视频 '+n+'</div><video preload="none" width="480" height="180" poster="https://pbs.twimg.com/ext_tw_video_thumb/'+n+'/pu/img/demo.jpg" src="'+src+'"></video></article>';
  const related=video("99999","https://video.twimg.com/ext_tw_video/99999/pu/vid/1080x1920/wrong.mp4");
  if(mode==="missing")return "<title>加载中</title>"+related;
  return "<title>模拟 X</title>"+video(id,mode==="blob"?"blob:https://x.com/fixture":url)+related;
}
let ctx,tab;
(async()=>{
  console.log("验证版本",manifest.version,tmp);
  await setupSample();
  ctx=await chromium.launchPersistentContext(path.join(tmp,"profile"),{executablePath:process.env.CHROME,
    ignoreDefaultArgs:["--disable-extensions"],args:["--load-extension="+ext,"--no-first-run","--host-resolver-rules=MAP *.twimg.com ~NOTFOUND"],
    headless:true,viewport:{width:500,height:760}});
  const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:10000});
  await sw.evaluate(async({sampleUrl,localUrl})=>{
    await chrome.storage.local.set({autoCheck:false});
    const orig=globalThis.fetch;
    globalThis.tests=[];
    globalThis.fetch=async(url,init)=>{
      if (localUrl && url===sampleUrl) return orig(localUrl,init);
      if (String(url).startsWith("https://cdn.syndication.twimg.com/")) {
        const id=new URL(url).searchParams.get("id");
        tests.push(id);
        if (id==="30001") await new Promise(resolve=>setTimeout(resolve,1600));
        if (["30001","30002","40001"].includes(id)) return Response.json({id_str:id,text:"公开作品 "+id,mediaDetails:[
          {type:"video",video_info:{variants:[{content_type:"video/mp4",url:"https://video.twimg.com/ext_tw_video/"+id+"/pu/vid/1920x1080/top.mp4"}]}}
        ]});
        return new Response("{}",{status:403});
      }
      return orig(url,init);
    };
  },{sampleUrl,localUrl});
  tab=await ctx.newPage();
  if (sample) {
    const cdp=await ctx.newCDPSession(tab);
    await cdp.send("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:files});
  }
  tab.on("pageerror",e=>console.log("页面异常",e.message));
  await tab.goto(sw.url().replace("background.js","sidepanel.html"));
  await tab.getByLabel("打开设置").waitFor({timeout:7000});
  // 测试标签页模拟常驻侧栏的可见状态，当前网页由浏览器正常切换。
  await tab.evaluate(()=>{Object.defineProperty(document,"visibilityState",{get:()=>"visible"});});
  const install=async page=>{
    await page.route("**/*",route=>{
      const url=route.request().url();
      if(route.request().resourceType()==="document" && url.startsWith("https://x.com/")){
        const id=new URL(url).pathname.split("/").pop();
        return route.fulfill({contentType:"text/html; charset=utf-8",body:html(id,id==="20002"?"blob":id.startsWith("3")?"missing":"direct")});
      }
      if(url.startsWith("https://video.twimg.com/")&&url.includes("probe="))
        return route.fulfill({contentType:"video/mp4",body:"",headers:{"Access-Control-Allow-Origin":"*"}});
      if(url==="https://demo.invalid/sample")
        return route.fulfill({contentType:"text/html",body:'<video preload="none" src="https://demo.invalid/video-new.mp4"></video>'});
      return route.abort();
    });
  };
  const a=await ctx.newPage();await install(a);
  const go=async (p,url)=>{await p.goto(url,{waitUntil:"domcontentloaded"});await p.bringToFront();await delay(150);};
  const read=async()=>tab.evaluate(()=>{
    const button=[...document.querySelectorAll("button")].find(b=>b.textContent==="读取当前页"&&!b.disabled);
    if(!button)throw Error("没有可用的读取当前页入口");
    button.click();
  });
  const state=()=>sw.evaluate(async()=>(await chrome.storage.session.get("sniff")).sniff);
  const ready=async id=>{
    const current=await state();
    return current?.items?.length===1 && current.items[0].url.includes("/"+id+"/") &&
      await tab.locator(".jy-resolution strong").count()===1 && await tab.locator(".single-panel-footer button.primary").isEnabled();
  };
  const input=()=>tab.locator("input[aria-label='视频链接或当前页']").inputValue();
  await go(a,post("20001"));
  await read();
  if(manifest.version==="0.4.18"){
    await until(async()=>(await state())?.scanWarning,"原版 X 失败");
    console.log("原版读取情况",(await state()).scanWarning,"旧地址回填",await input());
    return;
  }
  await until(()=>ready("20001"),"X 公开接口拒绝时从当前播放器读取");
  assert.equal(await input(),"");
  assert.equal(await tab.locator(".jy-resolution").count(),1);
  await tab.screenshot({path:path.join(tmp,"current.png")});
  console.log("通过 X 返回 403 后的播放器回退，排除回复中的视频");
  await go(a,post("20002"));
  await a.evaluate(async()=>{
    for(const file of ["20001/pu/vid/1920x1080/old.mp4","20002/pu/seg/avc1/1280x720/part.mp4","20002/pu/vid/avc1/1280x720/current.mp4"])
      await fetch("https://video.twimg.com/ext_tw_video/"+file+"?probe=1");
  });
  await read();
  await until(()=>ready("20002"),"匹配新页面的播放记录");
  assert.ok((await state()).items[0].url.includes("/current.mp4"));
  console.log("通过完整跳转、临时播放地址、历史资源过滤和分片过滤");
  await go(a,post("20003"));
  await a.evaluate(()=>{
    const el=document.querySelector("video");
    el.src="blob:https://x.com/fixture";
    el.__reactFiber$fixture={return:{memoizedProps:{mediaEntity:{video_info:{variants:[
      {url:"https://video.twimg.com/ext_tw_video/20003/pu/vid/avc1/1920x1080/player.mp4",bitrate:2100000},
      {url:"https://video.twimg.com/ext_tw_video/88888/pu/vid/avc1/3840x2160/other.mp4"},
      {url:"https://demo.invalid/injected.mp4"}
    ]}}}}};
  });
  await read();
  await until(()=>ready("20003"),"原生播放器只提供临时地址时读取组件画质");
  assert.equal((await state()).items[0].bitrate,2100000);
  assert.equal(await sw.evaluate(()=>tests.includes("20003")),false);
  console.log("通过组件画质匹配，跳过不必要的网络查询，排除其它来源和作品");
  await a.evaluate(data=>{history.pushState(null,"",data.url);document.body.innerHTML=data.body;},{url:post("30001"),body:html("30001","missing")});
  await until(async()=>await tab.locator(".media-details").count()===0,"同一页面换帖后清空候选");
  await read();
  await until(()=>sw.evaluate(()=>tests.includes("30001")),"延迟请求启动");
  await a.evaluate(data=>{history.pushState(null,"",data.url);document.body.innerHTML=data.body;},{url:post("30002"),body:html("30002","missing")});
  await until(()=>tab.evaluate(()=>!![...document.querySelectorAll("button")].find(b=>b.textContent==="读取当前页"&&!b.disabled)),"切换后可以立即重读");
  await read();
  await until(()=>ready("30002"),"新作品不等待旧作品",1150);
  await delay(1750);
  assert.ok(await ready("30002"));
  console.log("通过同页换帖、前一条慢请求晚返回、旧作品不能覆盖新结果");
  const b=await ctx.newPage();await install(b);
  await go(b,"https://demo.invalid/sample");
  await until(async()=>await tab.locator(".media-details").count()===0,"切换标签清空旧结果");
  await read();
  await until(async()=>(await state())?.items?.some(x=>x.url.endsWith("video-new.mp4")),"新标签读取普通视频");
  await a.bringToFront();
  await until(async()=>await tab.locator(".media-details").count()===0,"切回 X");
  await read();await until(()=>ready("30002"),"切回 X 后重读");
  console.log("通过 X 和普通网页跨标签切换");
  const oldSession=await state();
  await tab.locator("input[aria-label='视频链接或当前页']").fill("https://demo.invalid/pasted.mp4");
  await until(async()=>!(await state())?.enabled,"手动粘贴结束后台跟踪");
  await b.bringToFront();await delay(180);
  assert.equal(await input(),"https://demo.invalid/pasted.mp4");
  await read();
  await until(async()=>(await state())?.items?.some(x=>x.url.endsWith("video-new.mp4")),"粘贴后独立读取新页");
  assert.equal(await input(),"");
  console.log("通过保留手动输入以及明确点击读取当前页时忽略旧链接");
  await tab.evaluate(data=>chrome.runtime.sendMessage({target:"background",action:"sniff-stop",data}),oldSession);
  assert.ok((await state()).enabled);
  const stop=()=>tab.evaluate(()=>[...document.querySelectorAll("button")].find(b=>b.textContent==="结束读取").click());
  await stop();
  await until(async()=>!(await state())?.enabled && !await tab.locator(".desktop-parse.has-result").count(),"明确结束时恢复默认布局");
  console.log("通过停止后清理结果，过期的停止请求不会中断新会话");
  await b.evaluate(async()=>{
    await Promise.all(Array.from({length:32},(_,i)=>fetch("https://video.twimg.com/ext_tw_video/99999/pu/vid/"+i+".m3u8?probe=1")));
  });
  await read();
  await until(async()=>(await state())?.items?.length===24,"包含大量播放记录的普通页面");
  assert.ok((await state()).items[0].url.endsWith("video-new.mp4"));
  assert.equal(await tab.locator(".quality-line input:checked").count(),1);
  console.log("通过超过 24 条播放记录时仍优先保留当前播放器");
  await go(a,post("60001"));
  await a.evaluate(()=>{
    const article=document.querySelector("article"),one=article.querySelector("video");
    one.width=140;
    const two=one.cloneNode(true);
    two.width=390;
    two.src=two.src.replace("/60001/","/60002/");
    two.poster=two.poster.replace("/60001/","/60002/");
    article.appendChild(two);
  });
  await read();
  await until(async()=>(await state())?.items?.length===2 && await tab.locator("button.jy-resolution").count()===1,"同一帖子两个视频");
  assert.match(await tab.locator("button.jy-resolution").innerText(),/视频 1/);
  await tab.locator("button.jy-resolution").click();
  assert.equal(await tab.locator(".quality-line").count(),2);
  assert.deepEqual((await state()).items.map(item=>item.part),[1,2]);
  assert.ok((await state()).items[0].url.includes("/60001/"));
  assert.match(await tab.locator(".quality-line").first().innerText(),/视频 1/);
  await a.evaluate(()=>history.pushState(null,"",location.pathname+"/video/2"));
  await until(async()=>!await tab.locator(".quality-line").count(),"切换帖子内序号");
  await read();
  await until(()=>ready("60002"),"选择同帖第 2 条");
  assert.equal((await state()).items[0].part,2);
  console.log("通过同一帖子多个视频按页面顺序选择，不受播放器大小干扰");
  await go(a,post("50001"));
  await a.evaluate(data=>{document.body.innerHTML=data;},html("50001","missing"));
  await read();
  await until(async()=>!!(await state())?.scanWarning,"播放器尚未加载时提示");
  assert.equal((await state()).items.length,0);
  await a.evaluate(data=>{document.body.innerHTML=data;},html("50001"));
  await until(()=>ready("50001"),"播放后自动补扫",6500);
  console.log("通过异步加载播放器，自动补扫成功");
  if (sample) {
    await tab.evaluate(()=>{
      const button=[...document.querySelectorAll("button")].find(b=>b.textContent.includes("下载文件")&&!b.disabled);
      if (!button) throw Error("当前清晰度没有下载入口");
      button.click();
    });
    let task;
    await until(async()=>{
      task=await tab.evaluate(async()=>(await chrome.runtime.sendMessage({target:"background",action:"tasks",data:{}})).data?.[0]);
      if(["failed","interrupted"].includes(task?.status))throw Error(task.error);
      return task?.status==="completed";
    },"保存当前 X 视频",15000);
    assert.equal(task.url,sampleUrl);
    assert.equal(task.transport,"parallel");
    const file=await tab.evaluate(async id=>(await chrome.downloads.search({id}))[0].filename,task.downloadId);
    assert.ok(path.resolve(file).startsWith(files+path.sep));
    assert.ok(parts>1);
    assert.ok(fs.readFileSync(file).equals(sample));
    console.log("通过当前页选择画质和下载按钮，静音样例文件与原始数据一致",sample.length,"字节",parts,"分片");
  }
})().catch(async e=>{
  console.error(e.message);
  if(tab&&!tab.isClosed())console.error((await tab.locator("body").innerText()).slice(0,520));
  process.exitCode=1;
}).finally(async()=>{await ctx?.close();server?.closeAllConnections();server?.close();});
