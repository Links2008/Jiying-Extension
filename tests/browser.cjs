/* 在专用的临时资料目录运行 Chrome for Testing，测试数据和下载只写入临时目录。 */
const {chromium} = require("playwright-core");
const {spawnSync} = require("node:child_process");
const assert = require("node:assert/strict");
const path = require("node:path"), fs = require("node:fs"), os = require("node:os");
const http = require("node:http");
const crypto = require("node:crypto");
const qa = fs.mkdtempSync(path.join(process.env.JIYING_QA || os.tmpdir(),"jy-chrome-"));
const extension = path.join(qa,"extension");
const files = path.join(qa,"downloads");
const profile = path.join(qa,"profile");
fs.mkdirSync(files);
const source = process.env.TEST_EXTENSION || path.resolve(__dirname,"../extension");
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
const media = Buffer.alloc(12 * 1024 * 1024 + 193);
for(let i=0; i<media.length; i++) media[i]=(i*61+(i>>>17))%251;
const requests = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
const errors = [];
// 自制静音 WAV 和短视频作为直链测试数据，不使用个人媒体。
const silence=Buffer.alloc(1644);
silence.write("RIFF");silence.writeUInt32LE(silence.length-8,4);silence.write("WAVEfmt ",8);
silence.writeUInt32LE(16,16);silence.writeUInt16LE(1,20);silence.writeUInt16LE(1,22);
silence.writeUInt32LE(8000,24);silence.writeUInt32LE(16000,28);silence.writeUInt16LE(2,32);
silence.writeUInt16LE(16,34);silence.write("data",36);silence.writeUInt32LE(1600,40);
const ffmpeg = process.env.FFMPEG;
function tool(exe,args) {
  const p = spawnSync(exe,args,{cwd:qa, encoding:"utf8",windowsHide:true});
  if (p.status !== 0) throw Error(p.error || p.stderr);
  return p.stdout;
}
if (ffmpeg) tool(ffmpeg,["-hide_banner","-loglevel","error","-f","lavfi","-i","testsrc2=size=320x180:rate=24:duration=6",
  "-f","lavfi","-i","anullsrc=channel_layout=stereo:sample_rate=48000:d=6","-c:v","libx264","-preset","ultrafast",
  "-g","48","-sc_threshold","0","-c:a","aac","-f","hls","-hls_time","2","-hls_playlist_type","vod",
  "-hls_flags","independent_segments","-hls_segment_filename","part%d.ts","sample.m3u8"]);
if (ffmpeg) tool(ffmpeg,["-hide_banner","-loglevel","error","-f","lavfi","-i","testsrc2=size=160x90:rate=24:duration=1",
  "-an","-c:v","flv","preview.flv"]);
const server=http.createServer(async (req,res)=>{
  const name = new URL(req.url,"http://localhost").pathname.slice(1);
  res.setHeader("Access-Control-Allow-Origin","*");
  res.setHeader("Access-Control-Expose-Headers","ETag, Content-Range, Content-Length, Date, Accept-Ranges");
  res.setHeader("Access-Control-Allow-Headers","*");
  res.setHeader("Access-Control-Allow-Methods","GET,HEAD,OPTIONS");
  res.setHeader("Cache-Control","no-store");
  if (req.method==="OPTIONS") {res.writeHead(204);res.end();return;}
  let range=req.headers.range||"";
  requests.push({name,range});
  if(name==="throttled.mp4"){
    res.writeHead(429,{"Retry-After":"30"});res.end();return;
  }
  if (name==="clip.mp4" || name==="mute.mp4") {
    const body=fs.readFileSync(path.join(qa,name));
    res.setHeader("Content-Type","video/mp4");
    res.setHeader("Content-Length",body.length);
    res.end(body);
    return;
  }
  if(name==="audio.m4s" || name==="video.m4s") {
    res.setHeader("Content-Type","audio/mp4");
    res.end(fs.readFileSync(path.join(qa,"silent.m4a")));
    return;
  }
  if (name.endsWith(".wav") || name==="preview.flv") {
    const wav=name.endsWith(".wav");
    res.setHeader("Content-Type",wav?"audio/wav":"video/x-flv");
    res.end(wav?silence:fs.readFileSync(path.join(qa,"preview.flv")));
    return;
  }
  if (/^(sample\.m3u8|part\d+\.ts)$/.test(name)) {
    if (name==="part1.ts" && requests.filter(x=>x.name===name).length===1) {res.writeHead(502); res.end();return;}
    res.setHeader("Content-Type", name.endsWith(".ts")?"video/mp2t":"application/vnd.apple.mpegurl");
    res.end(fs.readFileSync(path.join(qa,name)));return;
  }
  const match=/^bytes=(\d+)-(\d*)$/.exec(range);
  const start=match?Number(match[1]):0;
  const end=match && match[2]?Number(match[2]):media.length-1;
  if (name==="range.mp4" && match && start>0 && requests.filter(x=>x.name===name&&x.range===range).length===1 && start<media.length/3){
    res.writeHead(503);res.end();return;
  }
  const part=!!match && name!=="native.mp4";
  if (part) res.setHeader("Content-Range","bytes "+start+"-"+end+"/"+media.length);
  res.setHeader("ETag",'"jy-1"');
  res.setHeader("Content-Type","video/mp4");
  const data=part?media.subarray(start,end+1):media;
  res.setHeader("Content-Length",data.length);
  res.writeHead(part?206:200);
  if(name==="slow.mp4" && data.length>1) {
    for(let i=0;i<data.length&&!res.destroyed;i+=65536){
      res.write(data.subarray(i,i+65536));await sleep(35);
    }
    res.end();
  } else res.end(data);
});
async function waitFor(fn, label, ms=18000) {
  const start=Date.now();
  while(Date.now()-start<ms) {
    const value=await fn();
    if (value) return value;
    await sleep(180);
  }
  throw Error("等待超时 "+label);
}
let ctx,tab;
function copyExtension(folder) {
  for (const name of fs.readdirSync(folder,{recursive:true})) {
    const input=path.join(folder,name), output=path.join(extension,name);
    if (fs.statSync(input).isFile()) {
      fs.mkdirSync(path.dirname(output),{recursive:true});
      fs.writeFileSync(output,fs.readFileSync(input));
    }
  }
  if (folder===source && process.env.AUDIO_FIXTURE) {
    // 无界面的媒体页不受普通标签页路由拦截。仅在测试副本里将虚构样例域名映射到本机。
    const html=path.join(extension,"offscreen.html");
    fs.writeFileSync(html,fs.readFileSync(html,"utf8").replace("<body>",'<body><script src="fixture.js"></script>'));
    fs.writeFileSync(path.join(extension,"fixture.js"),
      'const load=fetch; globalThis.fetch=(url,init)=>load(typeof url==="string"?url.replace(/^https:\\/\\/jy-fixture\\.(?:bilivideo|kwaicdn|toutiaovod)\\.com\\//,"http://127.0.0.1:'+server.address().port+'/"):url,init);');
  }
}
async function open(folder) {
  copyExtension(folder);
  // 重新加载扩展时原调试会话会断开。临时配置自身也必须指向隔离的下载目录。
  const defaults=path.join(profile,"Default");
  fs.mkdirSync(defaults,{recursive:true});
  fs.writeFileSync(path.join(defaults,"Preferences"),JSON.stringify({
    download:{default_directory:files,directory_upgrade:true,prompt_for_download:false},
    savefile:{default_directory:files}
  }));
  ctx=await chromium.launchPersistentContext(profile,{
    executablePath:process.env.CHROME,
    ignoreDefaultArgs:["--disable-extensions"],
    args:["--load-extension="+extension,"--no-first-run"],
    headless:true,viewport:{width:360,height:760},reducedMotion:"reduce",acceptDownloads:true,
  });
  const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:10000});
  if(!process.env.LIVE) await worker.evaluate(()=>chrome.storage.local.set({autoCheck:false,lastTry:Date.now()}));
  assert.ok(worker.url().includes("dgmojgapobdgjmcjocckjagngfeopjpe"));
  tab=await ctx.newPage();
  tab.setDefaultTimeout(6000);
  tab.on("pageerror",e=>errors.push(e.message));
  const cdp=await ctx.newCDPSession(tab);
  await cdp.send("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:files});
  await tab.goto(worker.url().replace("background.js","sidepanel.html"));
  await tab.getByLabel("打开设置").waitFor();
}
async function call(action,data={}) {
  const response=await tab.evaluate(([action,data])=>chrome.runtime.sendMessage({target:"background",action,data}),[action,data]);
  if(!response?.ok) throw Error(response?.error || "后台未响应");
  return response.data;
}
async function task(id,condition) {
  return waitFor(async()=>{
    const value=(await call("tasks")).find(x=>x.id===id);
    if (value?.status==="failed" || value?.status==="interrupted") throw Error(JSON.stringify(value));
    return value && condition(value)?value:null;
  },"任务 "+id);
}
async function fileFor(job) {
  const item=await tab.evaluate(async id=>(await chrome.downloads.search({id}))[0],job.downloadId);
  assert.ok(path.resolve(item.filename).startsWith(files+path.sep),"测试文件超出临时目录");
  if(!fs.existsSync(item.filename)) throw Error("找不到下载文件 "+item.filename);
  return item.filename;
}
async function capture(name) {
  await tab.locator(".jy-foot").scrollIntoViewIfNeeded();
  await tab.screenshot({path:path.join(qa,name+".png")});
  assert.ok(await tab.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && document.querySelector(".jy-updates").scrollWidth<=document.querySelector(".jy-updates").clientWidth+1));
}
(async()=>{
  console.log("测试目录",qa);
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port+"/";
  if(process.env.PREVIOUS) {
    await open(process.env.PREVIOUS);
    await tab.evaluate(async()=>{
      localStorage.setItem("jy-download-threads","2");
      localStorage.setItem("jy-save-mode","ask");
      localStorage.setItem("theme","dark");
      await chrome.storage.local.set({autoCheck:false});
      await new Promise((resolve,reject)=>{
        const req=indexedDB.open("jiying-independent-v1",1);
        req.onsuccess=()=>{
          const tx=req.result.transaction("tasks","readwrite");
          tx.objectStore("tasks").put({id:"previous",kind:"mux",status:"running",title:"旧合并任务",createdAt:1});
          tx.objectStore("tasks").put({id:"complete",kind:"download",status:"completed",title:"已完成的旧任务",createdAt:2});
          tx.oncomplete=resolve;tx.onerror=reject;
        };
      });
    });
    copyExtension(source);
  } else {
    await open(source);
  }
  if(process.env.PREVIOUS) {
    const target=tab.url();
    // 使用浏览器提供的扩展重载入口，确保后台脚本也随新包切换。仅重启浏览器可能保留旧后台缓存。
    const next=ctx.waitForEvent("serviceworker",{predicate:w=>w.url()===target.replace("sidepanel.html","background.js"),timeout:12000});
    await tab.evaluate(()=>{setTimeout(()=>chrome.runtime.reload(),50);});
    await next;
    await sleep(350);
    {
      tab=await ctx.newPage();
      tab.setDefaultTimeout(6000);
      tab.on("pageerror",e=>errors.push(e.message));
    }
    await tab.goto(target);
    const current=await ctx.newCDPSession(tab);
    await current.send("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:files});
    await tab.locator(".single-panel-header").waitFor();
  }
  if(process.env.PREVIOUS){
    const loaded=await tab.evaluate(()=>chrome.runtime.getManifest().version);
    assert.equal(loaded,JSON.parse(fs.readFileSync(path.join(source,"manifest.json"))).version);
    const background=await call("updates",{action:"read"});
    assert.equal(background.current,loaded);
    assert.ok(Object.hasOwn(background,"savedZip"),"浏览器仍在使用旧版更新后台");
    console.log("前台与后台均已重载",loaded);
    assert.deepEqual(await tab.evaluate(()=>["theme","jy-save-mode","jy-download-threads"].map(k=>localStorage.getItem(k))),["dark","ask","2"]);
    const records=await call("tasks");
    assert.equal(records.find(x=>x.id==="previous").status,"interrupted");
    assert.equal(records.find(x=>x.id==="complete").status,"completed");
    console.log("通过旧版覆盖升级，旧任务与设置保留，中断状态修复");
    await tab.evaluate(()=>{localStorage.setItem("jy-save-mode","default");localStorage.setItem("jy-download-threads","4");});
    await tab.reload();
  }
  await tab.getByLabel("打开设置").click();
  await tab.locator(".jy-check-only").waitFor();
  if(process.env.LIVE) {
    const online=await call("updates",{action:"check"});
    assert.ok(!online.offline && online.lastCheck && !online.release);
    console.log("通过 GitHub 在线检查",online.current);
  }
  const nextVersion=JSON.parse(fs.readFileSync(path.join(source,"manifest.json"),"utf8")).version
    .replace(/\.(\d+)$/,(_,n)=>"."+(Number(n)+1));
  await tab.evaluate(async version=>chrome.storage.local.set({lastCheck:Date.now(),offline:false,lastTry:Date.now(),
    release:{version,notes:["更新下载体验","改进视频处理"],sha256:"3".repeat(64)}}),nextVersion);
  await tab.locator("[data-update=true]").waitFor();
  // 固定模拟清单，仍通过真实侧栏按钮、后台检查与去重逻辑。
  await ctx.serviceWorkers().find(w=>w.url().endsWith("background.js")).evaluate(version=>{
    const real=self.fetch;
    self.fetch=(url,...args)=>String(url).endsWith("/updates/extension.json")?
      Promise.resolve(Response.json({product:"Jiying-Extension",channel:"stable",version,notes:["测试"],sha256:"3".repeat(64)})):real(url,...args);
  },nextVersion);
  await tab.locator(".jy-check-only").click();
  await tab.locator(".jy-update-prefs summary").click();
  await capture("updates");
  await tab.getByText("稍后提醒",{exact:true}).click();
  await tab.locator("[data-update=true]").waitFor({state:"detached"});
  await tab.getByText("查看 "+nextVersion+" 更新内容").click();
  await tab.getByText("恢复此版本提醒").click();
  await tab.getByText("跳过此版本").click();
  await tab.getByText("已跳过此版本").waitFor();
  const toggle=tab.getByRole("switch",{name:"自动检查更新"});
  const previous=await toggle.getAttribute("aria-checked");
  await toggle.click();
  await waitFor(async()=>(await toggle.getAttribute("aria-checked"))!==previous,"开关");
  await tab.getByText("查看 "+nextVersion+" 更新内容").click();
  await tab.getByText("恢复此版本提醒").click();
  console.log("通过 模拟新版红点、推迟、跳过、恢复和自动检查开关");
  await assert.rejects(call("download",{url:base+"throttled.mp4",title:"限流.mp4",threads:8}),/限流/);
  assert.equal(requests.filter(r=>r.name==="throttled.mp4").length,1);
  console.log("通过探测遇到 429 后停止，避免重复发起原生下载");
  const slow=await call("download",{url:base+"slow.mp4",title:"慢速.mp4",threads:4});
  await task(slow.id,t=>t.status==="downloading" && t.transport==="parallel");
  await call("control",{id:slow.id,action:"pause"});
  await task(slow.id,t=>t.status==="paused");
  await waitFor(()=>tab.getByText("下载新版 ZIP").isDisabled(),"任务中禁止更新");
  await assert.rejects(call("updates",{action:"download",version:nextVersion}),/完成或取消/);
  await call("control",{id:slow.id,action:"resume"});
  await call("control",{id:slow.id,action:"cancel"});
  await task(slow.id,t=>t.status==="cancelled");
  await sleep(300);
  console.log("通过 暂停、继续、取消、更新保护");
  await tab.getByLabel("关闭更新").click();
  await tab.locator(".single-back").click();
  await tab.evaluate(()=>localStorage.setItem("jy-download-threads","4"));
  await tab.reload();
  await tab.locator("input[aria-label='视频链接或当前页']").fill(base+"range.mp4");
  await tab.locator("form.probe").evaluate(e=>e.requestSubmit());
  await tab.locator(".single-panel-footer button.primary").click();
  const ranged=await waitFor(async()=>(await call("tasks")).find(x=>x.url===base+"range.mp4"),"界面提交");
  const finished=await task(ranged.id,t=>t.status==="completed");
  assert.equal(finished.transport,"parallel");
  assert.equal(hash(fs.readFileSync(await fileFor(finished))),hash(media));
  const parts=requests.filter(r=>r.name==="range.mp4");
  assert.equal(parts.length,6);
  assert.ok(parts.every(r=>r.range));
  console.log("通过 四路并行、一次 503 重试，字节一致",media.length,parts.length);
  const native=await call("download",{url:base+"native.mp4",threads:4,title:"单连接.mp4"});
  const completed=await task(native.id,t=>t.status==="completed");
  assert.equal(completed.transport,"native");
  assert.equal(hash(fs.readFileSync(await fileFor(completed))),hash(media));
  console.log("通过 不支持分片时自动单连接下载，字节一致");
  if(ffmpeg) {
    const sourceInfo=await call("resolve-source",{url:base+"sample.m3u8"});
    assert.equal(sourceInfo.items[0].height,180);
    const item=await call("sniff-download",{url:sourceInfo.items[0].url,threads:4});
    const movie=await fileFor(await task(item.id,t=>t.status==="completed"));
    const info=JSON.parse(tool(process.env.FFPROBE,["-v","error","-show_entries","format=duration:stream=codec_type,width,height","-of","json",movie]));
    assert.ok(Math.abs(+info.format.duration-6)<0.2);
    assert.ok(info.streams.some(s=>s.codec_type==="audio")&&info.streams.some(s=>s.height===180));
    assert.ok(requests.filter(x=>x.name==="part1.ts").length>=2);
    console.log("通过 HLS 点播、502 重试、音视频轨与时长检查",info.format.duration);
  }
  await tab.locator(".single-tabs button").first().click();
  const input=tab.locator("input[aria-label='视频链接或当前页']");
  const submit=async value=>{
    await input.fill(value);
    await tab.locator("form.probe").evaluate(e=>e.requestSubmit());
  };
  await submit("https://pan.quark.cn/s/demo");
  await tab.getByRole("heading",{name:"网盘下载"}).waitFor();
  await tab.getByRole("button",{name:"返回解析"}).click();
  await submit(base+"single.wav");
  await tab.getByText("下载 WAV 音频",{exact:true}).click();
  const getJob=async name=>waitFor(async()=>(await call("tasks")).find(t=>t.url===base+name && t.status==="completed"),"等待 "+name);
  const audio=await getJob("single.wav");
  assert.equal(audio.mediaType,"audio");
  assert.deepEqual(fs.readFileSync(await fileFor(audio)),silence);
  await tab.locator(".single-tabs button").first().click();
  const links=["clip-a.wav","clip-b.wav","clip-a.wav",ffmpeg?"preview.flv":"clip-c.wav","clip-d.wav","clip-e.wav"];
  const pasted=links.map(n=>base+n).join("\n");
  await input.evaluate((el,value)=>{
    const data=new DataTransfer();
    data.setData("text/plain",value);
    el.dispatchEvent(new ClipboardEvent("paste",{clipboardData:data,bubbles:true,cancelable:true}));
  },pasted);
  await tab.locator("form.probe").evaluate(e=>e.requestSubmit());
  await tab.locator(".jy-deck-chip").getByText(/选片 · 5 条/).waitFor();
  await tab.locator(".jy-deck-arrow").nth(1).click();
  await tab.locator(".jy-deck-chip").click();
  await tab.getByText("已选 5 / 5",{exact:true}).waitFor();
  await tab.locator(".jy-entry input").nth(1).uncheck();
  await tab.getByRole("button",{name:"完成"}).click();
  await tab.screenshot({path:path.join(qa,"batch.png")});
  const list=tab.locator(".jy-list");
  assert.ok(await list.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  await tab.getByText("开始下载（4）",{exact:true}).click();
  for (const name of [...new Set(links)].filter(n=>n!=="clip-b.wav")) {
    const job=await getJob(name);
    const expected=name.endsWith("flv")?fs.readFileSync(path.join(qa,"preview.flv")):silence;
    const actual=await fileFor(job);
    assert.equal(path.extname(actual),path.extname(name));
    assert.deepEqual(fs.readFileSync(actual),expected);
  }
  const jobs=await call("tasks");
  assert.equal(jobs.filter(j=>j.url===base+"clip-a.wav").length,1);
  assert.equal(jobs.filter(j=>j.url===base+"clip-b.wav").length,0);
  console.log("通过 网盘提示、音频单条、批量粘贴去重、勾选、四项排队、FLV 与 WAV 内容校验");
  if (ffmpeg) {
    tool(ffmpeg,["-hide_banner","-loglevel","error","-f","lavfi","-i","testsrc2=size=320x180:rate=24:duration=6",
      "-f","lavfi","-i","anullsrc=r=48000:cl=stereo:d=6","-c:v","libx264","-g","48","-c:a","aac","clip.mp4"]);
    tool(ffmpeg,["-hide_banner","-loglevel","error","-i","clip.mp4","-an","-c:v","copy","mute.mp4"]);
    await tab.locator(".single-tabs button").first().click();
    await submit(base+"clip.mp4");
    await tab.getByText("截取视频片段",{exact:true}).click();
    await tab.getByLabel("开始时间").fill("00:01.25");
    await tab.getByLabel("结束时间").fill("1");
    const cutButton=tab.getByText("下载所选片段 MP4",{exact:true});
    assert.equal(await cutButton.isDisabled(),true);
    await tab.getByLabel("结束时间").fill("3.75");
    await tab.getByLabel("结束时间").scrollIntoViewIfNeeded();
    await tab.screenshot({path:path.join(qa,"clip.png")});
    await cutButton.click();
    const entry=await waitFor(async()=>(await call("tasks")).find(t=>t.parameters?.clip),"截取");
    async function verifyCut(id,length,audio=true) {
      const movie=await fileFor(await task(id,t=>t.status==="completed"));
      const info=JSON.parse(tool(process.env.FFPROBE,["-v","error","-show_entries","format=duration:stream=codec_type,width,height,start_time,duration","-of","json",movie]));
      assert.equal(info.streams.some(s=>s.codec_type==="audio"),audio);
      assert.ok(info.streams.some(s=>s.height===180 && s.width===320));
      for(const track of info.streams) {
        assert.ok(Math.abs(+track.start_time)<0.1);
        assert.ok(Math.abs(+track.duration-length)<0.12);
      }
      console.log("通过截取",path.basename(movie),info.streams);
      return movie;
    }
    const cutMovie=await verifyCut(entry.id,2.5);
    // 无头浏览器会把临时对象地址转换为随机文件名，任务标题保留真实的截取时间。
    assert.match(entry.title,/00-01\.25-00-03\.75/);
    const comparison=tool(ffmpeg,["-hide_banner","-loglevel","error","-ss","1.25","-i","clip.mp4","-i",cutMovie,
      "-filter_complex","[0:v][1:v]ssim=stats_file=-:shortest=1","-frames:v","59","-an","-f","null","-"]);
    const frames=[...comparison.matchAll(/All:([0-9.]+)/g)].map(m=>Number(m[1]));
    assert.ok(frames.length>=58 && frames.reduce((a,b)=>a+b,0)/frames.length>0.90,"片段画面与原片时间位置不符");
    const muted=await call("download",{url:base+"mute.mp4",title:"无音轨",clip:{start:2,end:4}});
    await verifyCut(muted.id,2,false);
    const stream=await call("resolve-source",{url:base+"sample.m3u8"});
    const sliced=await call("sniff-download",{url:stream.items[0].url,threads:2,clip:{start:1.5,end:4.75}});
    await verifyCut(sliced.id,3.25);
    await assert.rejects(call("download",{url:base+"clip.mp4",clip:{start:5,end:3}}),/结束时间/);
    const over=await call("download",{url:base+"clip.mp4",clip:{start:2,end:8}});
    const failed=await waitFor(async()=>(await call("tasks")).find(t=>t.id===over.id&&t.status==="failed"),"越界截取");
    assert.match(failed.error,/超过实际视频时长/);
    assert.ok(!failed.downloadId);
    const worker=ctx.serviceWorkers().find(w=>w.url().endsWith("/background.js"));
    await worker.evaluate(()=>{
      const realFetch=globalThis.fetch;
      const html=(url,body)=>{
        const response=new Response(body,{headers:{"Content-Type":"text/html; charset=utf-8"}});
        Object.defineProperty(response,"url",{value:url});
        return response;
      };
      globalThis.fetch=(url,options)=>{
        if(url==="https://www.youtube.com/playlist?list=PL_test123") {
          const contents=["第一课","第二课","第三课"].map((text,index)=>({playlistVideoRenderer:{
            title:{runs:[{text}]},videoId:"ABCDEFGHIJ"+index,isPlayable:true}}));
          const data={metadata:{playlistMetadataRenderer:{title:"本地播放列表测试"}},
            contents:{twoColumnBrowseResultsRenderer:{tabs:[{tabRenderer:{content:{sectionListRenderer:{
              contents:[{itemSectionRenderer:{contents:[{playlistVideoListRenderer:{contents}}]}}]}}}}]}}};
          return html(url,"<script>var ytInitialData="+JSON.stringify(data)+";</script>");
        }
        if (url==="https://v.kuaishou.com/3sample") {
          const photo={id:"3xtest008",caption:"快手测试短片",duration:6000,
            videoResource:{h264:{adaptationSet:[
              {mimeType:"video/mp4",representation:[{url:"https://jy-fixture.kwaicdn.com/mute.mp4",width:320,height:180}]},
              {mimeType:"audio/mp4",representation:[{url:"https://jy-fixture.kwaicdn.com/clip.mp4"}]}]}}};
          return html("https://www.kuaishou.com/short-video/3xtest008","<script>window.INIT_STATE="+JSON.stringify({photo})+"</script>");
        }
        if (url==="https://www.ixigua.com/7388888999999999999") {
          const videoInfo={title:"西瓜测试短片",duration:6,video_list:{video_1:{
            main_url:btoa("https://jy-fixture.toutiaovod.com/clip.mp4"),vwidth:320,vheight:180}}};
          return html(url,"<script>window._SSR_HYDRATED_DATA="+JSON.stringify({videoInfo})+"</script>");
        }
        return realFetch(url,options);
      };
    });
    await tab.evaluate(()=>{chrome.permissions.request=async()=>true;});
    await tab.locator(".single-tabs button").first().click();
    const before=(await call("tasks")).length;
    await submit("https://www.youtube.com/playlist?list=PL_test123");
    await tab.locator(".jy-deck-chip").getByText(/选集 · 3 集/).waitFor();
    await tab.locator(".jy-deck-chip").click();
    await tab.getByText("已选 0 / 3",{exact:true}).waitFor();
    await tab.locator(".jy-entry input").nth(1).check();
    await tab.getByText("已选 1 / 3",{exact:true}).waitFor();
    await tab.getByLabel("搜索批量标题").fill("第一");
    assert.equal(await tab.locator(".jy-entry").count(),1);
    await tab.getByRole("button",{name:"按序号选"}).click();
    await tab.getByLabel("输入整批中的序号范围").fill("1-2");
    await tab.getByRole("button",{name:"仅选这些"}).click();
    await tab.getByText("已选 2 / 3",{exact:true}).waitFor();
    await tab.getByRole("button",{name:"完成"}).click();
    await tab.getByText("返回单条",{exact:true}).click();
    await input.fill("https://www.youtube.com/watch?v=ABCDEFGHIJ1&list=PL_test123");
    await tab.getByText("展开播放列表",{exact:true}).click();
    await tab.getByText("本地播放列表测试",{exact:true}).waitFor();
    await tab.screenshot({path:path.join(qa,"list18.png")});
    assert.ok(await tab.locator(".jy-list").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    assert.equal((await call("tasks")).length,before);
    console.log("通过 模拟播放列表、勾选搜索、单条展开和未自动提交");
    for (const [link,name] of [["https://v.kuaishou.com/3sample","快手测试短片"],["https://www.ixigua.com/7388888999999999999","西瓜测试短片"]]) {
      await submit(link);
      await tab.locator(".resolved-title h3").filter({hasText:name}).waitFor();
      await tab.getByRole("checkbox",{name:/截取视频片段/}).check();
      assert.equal(await tab.getByLabel("结束时间").inputValue(),"00:06");
      await tab.getByLabel("结束时间").fill("6.1");
      assert.ok(await cutButton.isDisabled());
      if (process.env.AUDIO_FIXTURE) {
        await tab.getByLabel("开始时间").fill("1.25");
        await tab.getByLabel("结束时间").fill("4");
        await cutButton.click();
        const job=await waitFor(async()=>(await call("tasks")).find(t=>t.title.startsWith(name)),"模拟站点截取");
        await verifyCut(job.id,2.75);
        await tab.locator(".single-tabs button").first().click();
      }
    }
    console.log("通过 模拟快手短链分轨与西瓜作品解析，时长越界拦截");
  }
  if(ffmpeg && process.env.AUDIO_FIXTURE) {
    tool(ffmpeg,["-hide_banner","-loglevel","error","-f","lavfi","-i","anullsrc=r=48000:cl=stereo:d=3",
      "-c:a","aac","-movflags","+frag_keyframe+empty_moov","silent.m4a"]);
    const bytes=fs.readFileSync(path.join(qa,"silent.m4a"));
    const stream="https://jy-fixture.bilivideo.com/video.m4s";
    await tab.evaluate(async stream=>{
      const one={url:stream,pair:{video:stream,audio:"https://jy-fixture.bilivideo.com/audio.m4s"},name:"静音测试",
        source:"bilibili",kind:"视频",protocol:"DASH",duration:3,format:"720P",height:720,downloadable:true};
      const fake={items:[one],title:one.name,pageUrl:"https://www.bilibili.com/video/BV1oq4y1S7T1/"};
      await chrome.storage.session.set({resolvedSource:fake});
      const original=chrome.runtime.sendMessage.bind(chrome.runtime);
      chrome.runtime.sendMessage=async message=>message.action==="resolve-source"?{ok:true,data:fake}:original(message);
      chrome.permissions.request=async()=>true;
    },stream);
    await tab.locator(".single-tabs button").first().click();
    await submit("https://www.bilibili.com/video/BV1oq4y1S7T1/");
    await tab.getByText("仅下载原音轨（M4A）").click();
    await tab.getByText("下载原音轨 M4A",{exact:true}).click();
    const entry=await waitFor(async()=>(await call("tasks")).find(t=>t.parameters?.audioOnly),"原音轨");
    const out=await fileFor(await task(entry.id,t=>t.status==="completed"));
    assert.equal(path.extname(out),".m4a");
    assert.deepEqual(fs.readFileSync(out),bytes);
    assert.deepEqual(requests.filter(x=>x.name.endsWith(".m4s")).map(x=>x.name),["audio.m4s"]);
    console.log("通过 模拟 B 站独立音轨，未请求视频轨，导出 M4A 字节一致");
  }
  assert.deepEqual(errors,[]);
  console.log("浏览器验证全部通过");
})().catch(async e=>{
  console.error(e,errors,requests.slice(-14));
  if(tab && !tab.isClosed()) {console.error(await tab.locator("body").innerText()); await tab.screenshot({path:path.join(qa,"error.png")});}
  process.exitCode=1;
}).finally(async()=>{await ctx?.close();server.closeAllConnections();server.close();});
