/* 隔离测试：用自制的 4K 测试图与静音 AAC 复现旧版的 HTTP 错误和分段响应。 */
const {chromium}=require("playwright-core");
const fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const {execFileSync}=require("node:child_process"),assert=require("node:assert/strict");
const dir=fs.mkdtempSync(path.join(process.env.JIYING_QA||require("node:os").tmpdir(),"bili22-"));
const ext=path.join(dir,"extension"),files=path.join(dir,"downloads"),profile=path.join(dir,"profile");
const root=process.env.TEST_EXTENSION||path.resolve("extension");
for(const name of fs.readdirSync(root,{recursive:true})){
  const input=path.join(root,name),output=path.join(ext,name);
  if(fs.statSync(input).isFile()){
    fs.mkdirSync(path.dirname(output),{recursive:true});
    fs.writeFileSync(output,fs.readFileSync(input));
  }
}
const manifest=JSON.parse(fs.readFileSync(path.join(ext,"manifest.json")));
manifest.host_permissions=manifest.optional_host_permissions;
fs.writeFileSync(path.join(ext,"manifest.json"),JSON.stringify(manifest));
fs.mkdirSync(files);fs.mkdirSync(path.join(profile,"Default"),{recursive:true});
fs.writeFileSync(path.join(profile,"Default","Preferences"),JSON.stringify({download:{default_directory:files,prompt_for_download:false}}));
function create(args,name){
  execFileSync(process.env.FFMPEG,["-v","error","-f","lavfi","-i",...args,"-movflags","+frag_keyframe+empty_moov",name],
    {cwd:dir,windowsHide:true});
  return fs.readFileSync(path.join(dir,name));
}
const video=create(["testsrc2=size=3840x2160:duration=3:rate=8","-an","-c:v","libx264","-preset","ultrafast","-g","8","-threads","4"],"video.mp4");
const audio=create(["anullsrc=channel_layout=stereo:sample_rate=48000:d=3","-c:a","aac"],"audio.m4a");
const mono=create(["anullsrc=channel_layout=mono:sample_rate=44100:d=3","-c:a","aac","-b:a","64k"],"mono.m4a");
const requests=[];
const server=http.createServer((req,res)=>{
  const body=req.url.includes("30280")?audio:req.url.includes("30232")?mono:video;
  const range=req.headers.range||"";
  const start=Number(/^bytes=(\d+)-/.exec(range)?.[1]||0);
  requests.push({method:req.method,range,url:req.url});
  if (req.url.startsWith("/old/") || req.url.startsWith("/bad/")){
    res.writeHead(403);res.end();return;
  }
  const headers={"ETag":'"bili-test"',"Accept-Ranges":"bytes","Content-Type":"application/octet-stream"};
  if(req.method==="HEAD"){
    res.writeHead(200,{...headers,"Content-Length":body.length});res.end();return;
  }
  const end=Math.min(body.length,start+(body===audio?1048576:196608))-1;
  res.writeHead(206,{...headers,"Content-Range":"bytes "+start+"-"+end+"/"+body.length,"Content-Length":end-start+1});
  res.end(body.subarray(start,end+1));
});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let ctx;
(async()=>{
  console.log("验证版本",manifest.version,dir,video.length,audio.length);
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port+"/";
  const code='const rawFetch=globalThis.fetch;globalThis.fetch=(u,o)=>rawFetch(typeof u==="string"?u.replace("https://jy-test.bilivideo.com/","'+base+'"):u,o);';
  const html=path.join(ext,"offscreen.html");
  fs.writeFileSync(html,fs.readFileSync(html,"utf8").replace("<body>",'<body><script src="fixture.js"></script>'));
  fs.writeFileSync(path.join(ext,"fixture.js"),code);
  const bg=path.join(ext,"background.js");
  fs.writeFileSync(bg,code+"\n"+fs.readFileSync(bg,"utf8"));
  ctx=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROME,
    ignoreDefaultArgs:["--disable-extensions"],args:["--load-extension="+ext,"--no-first-run","--host-resolver-rules=MAP *.bilivideo.com ~NOTFOUND, MAP api.bilibili.com ~NOTFOUND"],
    headless:true,acceptDownloads:true,viewport:{width:395,height:780},reducedMotion:"reduce"});
  const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:10000});
  const panel=await ctx.newPage();
  await panel.goto(sw.url().replace("background.js","manifest.json"));
  await panel.evaluate(()=>chrome.storage.local.set({autoCheck:false}));
  const cdp=await ctx.newCDPSession(panel);
  await cdp.send("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:files});
  await panel.goto(sw.url().replace("background.js","sidepanel.html"));
  await panel.locator(".probe").waitFor({timeout:6000});
  const call=(action,data={})=>panel.evaluate(async({action,data})=>{
    const res=await chrome.runtime.sendMessage({target:"background",action,data});
    if(!res?.ok)throw Error(res?.error||"无响应");
    return res.data;
  },{action,data});
  const track=(source,n)=>"https://jy-test.bilivideo.com/"+source+"/19100001-1-"+n+".m4s";
  const a=await ctx.newPage();
  await a.route("**/*",route=>route.fulfill({contentType:"text/html",body:"<title>4K test</title>"}));
  await a.goto("https://www.bilibili.com/video/BV1oq4y1S7T1/");
  await a.evaluate(data=>{window.__playinfo__={data};},{dash:{duration:3,
    video:[{baseUrl:track("bad",30120),backupUrl:[track("good",30120)],codecs:"avc1.640033",width:3840,height:2160,frameRate:"8",bandwidth:4000000}],
    audio:[{base_url:track("good",30280),codecs:"mp4a.40.2",bandwidth:160000},
      {base_url:track("good",30232),codecs:"mp4a.40.2",bandwidth:64000}]}});
  await a.bringToFront();
  const current=await call("sniff-start");
  const item=current.items.find(row=>row.height===2160);
  assert.equal(item.pair.video,track("bad",30120));
  const until=async(id)=>{
    for(let i=0;i<200;i++){
      const job=(await call("tasks")).find(t=>t.id===id);
      if(["completed","failed","cancelled","interrupted"].includes(job?.status))return job;
      await wait(100);
    }
    throw Error("等待合并超时");
  };
  if(manifest.version==="0.4.21"){
    const job=await until((await call("sniff-download",{url:item.url,threads:8})).id);
    assert.equal(job.status,"failed");assert.match(job.error,/不完整的轨道/);
    console.log("复现旧版主地址返回 403",job.error);
    return;
  }
  assert.deepEqual(item.pair.mirrors.video,[track("good",30120)]);
  const id=crypto.randomUUID();
  await panel.evaluate(async({id,pair})=>{
    const req=indexedDB.open("jiying-independent-v1",1);
    await new Promise((r,j)=>{req.onsuccess=r;req.onerror=j;});
    const db=req.result,tx=db.transaction("tasks","readwrite");
    tx.objectStore("tasks").put({id,kind:"mux",status:"failed",error:"媒体来源返回了不完整的轨道，请重新嗅探。",
      title:"4K test",width:3840,height:2160,format:"2160P",createdAt:Date.now(),
      parameters:{id,kind:"mux",pair,source:"bilibili",title:"4K test",threads:8,duration:3}});
    await new Promise((r,j)=>{tx.oncomplete=r;tx.onerror=j;});db.close();
  },{id,pair:{video:track("old",30120),audio:track("old",30280)}});
  await panel.locator(".single-tabs button").nth(1).evaluate(b=>b.click());
  await panel.locator("[aria-label='刷新任务']").evaluate(b=>b.click());
  await panel.getByText("检查轨道",{exact:true}).click({timeout:5000});
  const message=panel.locator(".single-task-state [role=status]");
  await message.waitFor({timeout:8000});
  const details=await message.innerText();
  console.log("检查旧任务",details);
  assert.match(details,/视频轨备用 HTTP 200.*音轨 HTTP 200.*同集地址已更新/s);
  assert.ok(requests.every(r=>r.method==="HEAD"));
  const old=(await call("tasks"))[0];
  assert.equal(old.status,"failed");
  assert.equal(old.parameters.pair.video,track("bad",30120));
  assert.equal(old.parameters.cid,"19100001");
  await panel.getByText("重试",{exact:true}).click({timeout:5000});
  await wait(300);
  const result=await until(id);
  assert.equal(result.status,"completed",result.error);
  assert.equal((await call("tasks")).length,1);
  const filename=await panel.evaluate(async id=>(await chrome.downloads.search({id}))[0].filename,result.downloadId);
  assert.ok(path.resolve(filename).startsWith(files+path.sep));
  const data=JSON.parse(execFileSync(process.env.FFPROBE,["-v","error","-show_entries","stream=codec_type,width,height,duration","-of","json",filename],{encoding:"utf8",windowsHide:true}));
  const v=data.streams.find(s=>s.codec_type==="video"),au=data.streams.find(s=>s.codec_type==="audio");
  assert.equal(v.width,3840);assert.equal(v.height,2160);
  assert.ok([v,au].every(s=>Math.abs(Number(s.duration)-3)<.15));
  const gets=requests.filter(r=>r.method==="GET");
  assert.ok(gets.some(r=>r.url.startsWith("/bad/")));
  assert.equal(gets.filter(r=>r.url.includes("30280")).length,1);
  assert.ok(gets.some(r=>r.range==="bytes=196608-"));
  console.log("通过 403 换同轨备用地址、206 连续补齐、音轨仅请求一次、原任务重试、4K 音画合并",JSON.stringify(data.streams),gets.length);
  assert.deepEqual(item.audioTracks.map(t=>t.rate),[160000,64000]);
  await assert.rejects(call("sniff-download",{url:item.url,audioOnly:true,audioRate:99999}),/原音轨已不可用/);
  const job=await until((await call("sniff-download",{url:item.url,audioOnly:true,audioRate:64000,threads:2})).id);
  assert.equal(job.status,"completed",job.error);
  assert.equal(job.parameters.audioRate,64000);
  assert.equal(job.parameters.pair.audio,track("good",30232));
  const name=await panel.evaluate(async id=>(await chrome.downloads.search({id}))[0].filename,job.downloadId);
  assert.ok(path.resolve(name).startsWith(files+path.sep));
  const info=JSON.parse(execFileSync(process.env.FFPROBE,["-v","error","-show_entries","stream=channels,sample_rate,codec_name","-of","json",name],{encoding:"utf8",windowsHide:true}));
  assert.deepEqual(info.streams,[{codec_name:"aac",sample_rate:"44100",channels:1}]);
  assert.equal(requests.filter(r=>r.method==="GET"&&r.url.includes("30232")).length,1);
  assert.equal(requests.filter(r=>r.method==="GET"&&r.url.includes("30280")).length,1);
  assert.equal((await call("sniff-download",{url:item.url,audioOnly:true,audioRate:64000})).duplicate.id,job.id);
  console.log("通过 原音轨选择、拒绝不存在音质、单声道 AAC 44100 Hz 实测、同分集音轨查重");
})().catch(err=>{console.error(err.stack?.slice(0,550));process.exitCode=1;}).finally(async()=>{
  await ctx?.close();server.closeAllConnections();server.close();
});
