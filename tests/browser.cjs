/* 在专用的临时资料目录运行 Chrome for Testing，测试数据和下载只写入临时目录。 */
const {chromium} = require("playwright-core");
const {spawnSync} = require("node:child_process");
const assert = require("node:assert/strict");
const path = require("node:path"), fs = require("node:fs"), os = require("node:os");
const http = require("node:http");
const crypto = require("node:crypto");
const qa = fs.mkdtempSync(path.join(os.tmpdir(),"jy-chrome-"));
const extension = path.join(qa,"extension");
const files = path.join(qa,"downloads");
const profile = path.join(qa,"profile");
fs.mkdirSync(files);
const source = path.resolve(__dirname,"../extension");
const hash = data => crypto.createHash("sha256").update(data).digest("hex");
const media = Buffer.alloc(12 * 1024 * 1024 + 193);
for(let i=0; i<media.length; i++) media[i]=(i*61+(i>>>17))%251;
const requests = [];
const sleep = ms => new Promise(resolve => setTimeout(resolve,ms));
const errors = [];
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
}
async function open(folder) {
  copyExtension(folder);
  ctx=await chromium.launchPersistentContext(profile,{
    executablePath:process.env.CHROME,
    ignoreDefaultArgs:["--disable-extensions"],
    args:["--load-extension="+extension,"--no-first-run"],
    headless:true,viewport:{width:360,height:760},reducedMotion:"reduce",acceptDownloads:true,
  });
  const worker=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:10000});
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
    const manage=await ctx.newPage();
    manage.setDefaultTimeout(4500);
    await manage.setViewportSize({width:1060,height:830});
    await manage.goto("chrome://extensions/");
    const mode=manage.locator("#devMode");
    if(!await mode.evaluate(el=>el.checked)) await mode.click();
    await waitFor(()=>mode.evaluate(el=>el.checked),"开启开发者模式",3000);
    await sleep(650);
    const item=manage.locator("extensions-item").filter({hasText:"即影"});
    await item.locator("#dev-reload-button").click();
    await sleep(900);
    await manage.screenshot({path:path.join(qa,"reload.png")});
    console.log("开发者模式",await mode.evaluate(el=>el.checked));
    await manage.close();
    {
      tab=await ctx.newPage();
      tab.setDefaultTimeout(6000);
      tab.on("pageerror",e=>errors.push(e.message));
    }
    await tab.goto(target);
    await tab.locator(".single-panel-header").waitFor();
    console.log("版本",await tab.evaluate(()=>chrome.runtime.getManifest().version),await call("updates",{action:"read"}));
    assert.deepEqual(await tab.evaluate(()=>["theme","jy-save-mode","jy-download-threads"].map(k=>localStorage.getItem(k))),["dark","ask","2"]);
    const records=await call("tasks");
    assert.equal(records.find(x=>x.id==="previous").status,"interrupted");
    assert.equal(records.find(x=>x.id==="complete").status,"completed");
    console.log("通过 0.4.15 覆盖升级，旧任务与设置保留，中断状态修复");
    await tab.evaluate(()=>{localStorage.setItem("jy-save-mode","default");localStorage.setItem("jy-download-threads","4");});
    await tab.reload();
  }
  await tab.getByLabel("打开设置").click();
  await tab.locator(".jy-updates").waitFor();
  if(process.env.LIVE) {
    const online=await call("updates",{action:"check"});
    assert.ok(!online.offline && online.lastCheck && !online.release);
    console.log("通过 GitHub 在线检查",online.current);
  }
  await tab.evaluate(async()=>chrome.storage.local.set({lastCheck:Date.now(),offline:false,lastTry:Date.now(),
    release:{version:"0.4.17",notes:["更新下载体验","改进视频处理"],sha256:"3".repeat(64)}}));
  await tab.locator("[data-update=true]").waitFor();
  await capture("updates");
  await tab.getByText("稍后提醒",{exact:true}).click();
  await tab.locator("[data-update=true]").waitFor({state:"detached"});
  await tab.getByText("查看 0.4.17 更新内容").click();
  await tab.getByText("恢复此版本提醒").click();
  await tab.getByText("跳过此版本").click();
  await tab.getByText("已跳过此版本").waitFor();
  const toggle=tab.getByRole("switch");
  const previous=await toggle.getAttribute("aria-checked");
  await toggle.click();
  await waitFor(async()=>(await toggle.getAttribute("aria-checked"))!==previous,"开关");
  await tab.getByText("查看 0.4.17 更新内容").click();
  await tab.getByText("恢复此版本提醒").click();
  console.log("通过 模拟新版红点、推迟、跳过、恢复和自动检查开关");
  const slow=await call("download",{url:base+"slow.mp4",title:"慢速.mp4",threads:4});
  await task(slow.id,t=>t.status==="downloading" && t.transport==="parallel");
  await call("control",{id:slow.id,action:"pause"});
  await task(slow.id,t=>t.status==="paused");
  await waitFor(()=>tab.getByText("下载新版 ZIP").isDisabled(),"任务中禁止更新");
  await assert.rejects(call("updates",{action:"download",version:"0.4.17"}),/完成或取消/);
  await call("control",{id:slow.id,action:"resume"});
  await call("control",{id:slow.id,action:"cancel"});
  await task(slow.id,t=>t.status==="cancelled");
  await sleep(300);
  console.log("通过 暂停、继续、取消、更新保护");
  await tab.locator(".single-back").click();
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
  assert.deepEqual(errors,[]);
  console.log("浏览器验证全部通过");
})().catch(async e=>{
  console.error(e,errors,requests.slice(-14));
  if(tab && !tab.isClosed()) {console.error(await tab.locator("body").innerText()); await tab.screenshot({path:path.join(qa,"error.png")});}
  process.exitCode=1;
}).finally(async()=>{await ctx?.close();server.closeAllConnections();server.close();});
