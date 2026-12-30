/* 模拟微博详情，媒体请求只使用本地生成的测试图和静音音轨。在临时资料内验证真实文件。 */
const {chromium}=require("playwright-core"),assert=require("node:assert/strict");
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{execFileSync}=require("node:child_process");
const root=fs.mkdtempSync(path.join(process.env.JIYING_QA||os.tmpdir(),"wb-save-")),ext=path.join(root,"ext");
const src=process.env.TEST_EXTENSION||path.resolve("extension");
for (const rel of fs.readdirSync(src,{recursive:true})){
 const file=path.join(src,rel),dest=path.join(ext,rel);
 if(!fs.statSync(file).isFile())continue;
 fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,fs.readFileSync(file));
}
const manifest=JSON.parse(fs.readFileSync(path.join(ext,"manifest.json")));
manifest.host_permissions=manifest.optional_host_permissions;
fs.writeFileSync(path.join(ext,"manifest.json"),JSON.stringify(manifest));
const media=path.join(root,"sample.mp4"),folder=path.join(root,"downloads");
fs.mkdirSync(folder);
execFileSync(process.env.FFMPEG,["-v","error","-f","lavfi","-i","testsrc2=size=1920x1080:rate=24:duration=3",
 "-f","lavfi","-i","anullsrc=channel_layout=stereo:sample_rate=48000:d=3","-c:v","libx264","-preset","ultrafast","-c:a","aac","-movflags","+faststart",media],{windowsHide:true});
const sample=fs.readFileSync(media);
const sampleUrl="https://f.video.weibocdn.com/qa/test.mp4";
let ctx;
const server=require("node:http").createServer((req,res)=>{
 const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||"");
 const from=match?+match[1]:0, end=match && match[2]?Math.min(+match[2],sample.length-1):sample.length-1;
 if(from> end||req.url!=="/test.mp4"){res.writeHead(416);res.end();return;}
 res.writeHead(match?206:200,{"Content-Type":"video/mp4","Accept-Ranges":"bytes","Content-Length":end-from+1,
 ...(match?{"Content-Range":"bytes "+from+"-"+end+"/"+sample.length}:{})});
 res.end(sample.subarray(from,end+1));
});
(async()=>{
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const url="http://127.0.0.1:"+server.address().port+"/test.mp4";
 const off=path.join(ext,"offscreen.html");
 fs.writeFileSync(off,fs.readFileSync(off,"utf8").replace("<body>",'<body><script src="fixture.js"></script>'));
 fs.writeFileSync(path.join(ext,"fixture.js"),"const load=fetch;globalThis.fetch=(u,i)=>load(u==="+JSON.stringify(sampleUrl)+"?"+JSON.stringify(url)+":u,i);");
 ctx=await chromium.launchPersistentContext(path.join(root,"profile"),{executablePath:process.env.CHROME,headless:true,
  ignoreDefaultArgs:["--disable-extensions"],args:["--load-extension="+ext,"--no-first-run","--host-resolver-rules=MAP *.weibocdn.com ~NOTFOUND"]});
 const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:12000});
 await sw.evaluate(async({sampleUrl,length,url})=>{
  await chrome.storage.local.set({autoCheck:false,lastTry:Date.now()});
  const load=self.fetch;
  self.fetch=async (u,...args)=>{
   if(String(u).startsWith("https://weibo.com/ajax/statuses/show?"))return Response.json({
    idstr:"1234567890123456",mblogid:"Ab1234567",page_info:{object_id:"1034:1234567890123456",
    media_info:{duration:3,video_title:"微博下载测试",playback_list:[
      {play_info:{url:"https://f.video.weibocdn.com/qa/480.mp4",width:852,height:480,mime:"video/mp4"}},
      {play_info:{url:sampleUrl,width:1920,height:1080,mime:"video/mp4",audio_codecs:"aac",size:length}}]}}});
   return load(u===sampleUrl?url:u,...args);
  };
 },{sampleUrl,length:sample.length,url});
 const tab=await ctx.newPage();tab.setDefaultTimeout(10000);
 const cdp=await ctx.newCDPSession(tab);await cdp.send("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:folder});
 await tab.goto(sw.url().replace("background.js","sidepanel.html"));
 await tab.locator(".probe input").fill("https://weibo.com/1234567/Ab1234567");
 await tab.locator("form.probe").evaluate(e=>e.requestSubmit());
 await tab.getByRole("heading",{name:"微博下载测试"}).waitFor();
 assert.deepEqual(await tab.evaluate(async()=>(await chrome.storage.session.get("resolvedSource")).resolvedSource.items.map(r=>[r.source,r.format])),
   [["weibo","1080p"],["weibo","480p"]]);
 assert.match(await tab.locator(".single-panel-footer button.primary").innerText(),/1080p/);
 await tab.locator(".single-panel-footer button.primary").click();
 let job;
 for(let i=0;i<140;i++){
  await tab.waitForTimeout(180);
  job=await tab.evaluate(async()=>(await chrome.runtime.sendMessage({target:"background",action:"tasks",data:{}})).data?.[0]);
  if(["failed","interrupted","completed"].includes(job?.status))break;
 }
 assert.equal(job?.status,"completed",job?.error);assert.equal(job.kind,"mux");
 const file=await tab.evaluate(async id=>(await chrome.downloads.search({id}))[0].filename,job.downloadId);
 assert.ok(path.resolve(file).startsWith(folder+path.sep));
 const data=JSON.parse(execFileSync(process.env.FFPROBE,["-v","error","-show_entries","format=duration:stream=codec_type,width,height","-of","json",file],{windowsHide:true}));
 assert.ok(data.streams.some(s=>s.width===1920&&s.height===1080));assert.ok(data.streams.some(s=>s.codec_type==="audio"));
 assert.ok(Math.abs(data.format.duration-3)<.15);console.log("通过模拟微博链接至本地保存，成品音画",data);
})().catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=1;}).finally(async()=>{await ctx?.close();server.closeAllConnections();server.close()});
