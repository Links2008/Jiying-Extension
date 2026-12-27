/* 在独立的浏览器配置中测量本地限速源，含任务提交、写盘和校验，不请求外网视频。 */
const {chromium}=require("playwright-core"), {createHash}=require("node:crypto");
const fs=require("node:fs"),path=require("node:path"), http=require("node:http"),assert=require("node:assert/strict");
const base=fs.mkdtempSync(path.join(process.env.JIYING_QA||require("node:os").tmpdir(),"speed-"));
const dir=path.join(base,"files"), profile=path.join(base,"profile");
fs.mkdirSync(dir); fs.mkdirSync(path.join(profile,"Default"),{recursive:true});
fs.writeFileSync(path.join(profile,"Default","Preferences"),JSON.stringify({download:{default_directory:dir,directory_upgrade:true,prompt_for_download:false}}));
const hash=buf=>createHash("sha256").update(buf).digest("hex"),wait=ms=>new Promise(r=>setTimeout(r,ms));
const body=Buffer.alloc(24*1024*1024);
for(let i=0;i<body.length;i++) body[i]=(i*53+(i>>15))%251;
let active=0,peak=0,reqs=0;
const server=http.createServer(async(req,res)=>{
  const size=req.url.startsWith("/small")?6*1024*1024:body.length;
  const m=/^bytes=(\d+)-(\d+)$/.exec(req.headers.range||"");
  const start=m?+m[1]:0,end=m?+m[2]:size-1;
  res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Access-Control-Allow-Methods","GET,HEAD,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers","*");res.setHeader("Access-Control-Expose-Headers","ETag,Content-Range,Content-Length,Date");
  if(req.method==="OPTIONS"){res.writeHead(204);res.end();return;}
  reqs++;
  res.setHeader("ETag",'"speed-v1"');res.setHeader("Content-Type","video/mp4");res.setHeader("Content-Length",end-start+1);
  if (m) res.setHeader("Content-Range","bytes "+start+"-"+end+"/"+size);
  if(end===0){res.writeHead(206);res.end(body.subarray(0,1));return;}
  active++;peak=Math.max(peak,active);
  res.once("close",()=>active--);
  await wait(35);
  res.writeHead(m?206:200);
  for(let i=start;i<=end&&!res.destroyed;i+=65536){res.write(body.subarray(i,Math.min(i+65536,end+1)));await wait(18);}
  res.end();
});
(async()=>{
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const ext=process.env.TEST_EXTENSION || path.resolve("extension");
  const ctx=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROME,ignoreDefaultArgs:["--disable-extensions"],
    args:["--load-extension="+ext,"--no-first-run"],headless:true,acceptDownloads:true});
  try {
    const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:9000});
    await sw.evaluate(()=>chrome.storage.local.set({autoCheck:false}));
    const tab=await ctx.newPage();
    const cdp=await ctx.newCDPSession(tab);await cdp.send("Browser.setDownloadBehavior",{behavior:"allow",downloadPath:dir});
    await tab.goto(sw.url().replace("background.js","sidepanel.html"));
    const version=await tab.evaluate(()=>chrome.runtime.getManifest().version);
    const send=(action,data)=>tab.evaluate(async([action,data])=>{
      const r=await chrome.runtime.sendMessage({target:"background",action,data});if(!r.ok)throw Error(r.error);return r.data;
    },[action,data]);
    // 两次大文件测速使用独立样本，避免触发已有文件提示。
    for (const key of ["large-1","small","large-2"]) {
      active=peak=reqs=0;
      const url="http://127.0.0.1:"+server.address().port+"/"+key+".mp4";
      const size=key==="small"?6291456:body.length;
      const start=Date.now(),{id}=await send("download",{url,title:key+".mp4"});
      let job;
      while(Date.now()-start<24000){
        job=(await send("tasks",{})).find(t=>t.id===id);
        if(job && !["queued","running","downloading"].includes(job.status)) break;
        await wait(75);
      }
      const ms=Date.now()-start;
      assert.equal(job?.status,"completed",job?.error);
      const filename=await tab.evaluate(async n=>(await chrome.downloads.search({id:n}))[0].filename,job.downloadId);
      assert.ok(filename.startsWith(dir+path.sep));
      assert.equal(hash(fs.readFileSync(filename)),hash(body.subarray(0,size)));
      console.log(JSON.stringify({version,size,ms,MiBs:(size*1000/ms/1048576).toFixed(2),peak,reqs,mode:job.transport,sha256:true}));
      await wait(200);
    }
  } finally {await ctx.close();}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{server.closeAllConnections();server.close();});
