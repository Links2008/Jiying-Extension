/* 在临时 Edge 资料目录使用本机自制视频和空 ZIP，验证真实下载、记录恢复与复用。 */
const {chromium}=require("playwright-core");
const {execFileSync}=require("node:child_process");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),os=require("node:os");
const dir=fs.mkdtempSync(path.join(process.env.JIYING_QA||os.tmpdir(),"files23-"));
const ext=path.join(dir,"extension"),files=path.join(dir,"downloads"),profile=path.join(dir,"profile");
const root=process.env.TEST_EXTENSION||path.resolve("extension");
for(const name of fs.readdirSync(root,{recursive:true})){
  const input=path.join(root,name),output=path.join(ext,name);
  if(!fs.statSync(input).isFile())continue;
  fs.mkdirSync(path.dirname(output),{recursive:true});
  fs.writeFileSync(output,fs.readFileSync(input));
}
fs.mkdirSync(files);fs.mkdirSync(path.join(profile,"Default"),{recursive:true});
fs.writeFileSync(path.join(profile,"Default","Preferences"),JSON.stringify({download:{default_directory:files,prompt_for_download:false}}));
execFileSync(process.env.FFMPEG,["-v","error","-f","lavfi","-i","testsrc2=size=320x180:duration=2:rate=8","-an","-c:v","libx264","-preset","ultrafast","sample.mp4"],{cwd:dir,windowsHide:true});
const sample=fs.readFileSync(path.join(dir,"sample.mp4"));
const zip=Buffer.alloc(22);zip.writeUInt32LE(0x06054b50,0);
const hits=[];
const server=http.createServer((req,res)=>{
  const pack=req.url.endsWith(".zip");
  hits.push([req.method,req.url]);
  res.writeHead(200,{"Content-Type":pack?"application/zip":"video/mp4","Content-Length":pack?zip.length:sample.length});
  res.end(pack?zip:sample);
});
let ctx;
(async()=>{
  console.log("测试目录",dir);
  await new Promise(done=>server.listen(0,"127.0.0.1",done));
  const base="http://127.0.0.1:"+server.address().port+"/";
  // 仅改写隔离副本中的发布根地址。下载、文件落盘、下载记录查询都使用浏览器接口。
  const source=path.join(ext,"updates.mjs");
  fs.writeFileSync(source,fs.readFileSync(source,"utf8").replace("https://github.com/Links2008/Jiying-Extension/releases",base+"releases"));
  ctx=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROME,
    ignoreDefaultArgs:["--disable-extensions"],args:["--load-extension="+ext,"--no-first-run"],headless:true,
    acceptDownloads:true,viewport:{width:388,height:810},reducedMotion:"no-preference"});
  const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:10000});
  const version=JSON.parse(fs.readFileSync(path.join(ext,"manifest.json"),"utf8")).version
    .replace(/\.(\d+)$/,(_,n)=>"."+(Number(n)+1));
  const release={version,notes:["测试"],sha256:require("node:crypto").createHash("sha256").update(zip).digest("hex")};
  await sw.evaluate(release=>{
    const fetchImpl=self.fetch;
    self.fetch=(url,...args)=>String(url).endsWith("/updates/extension.json")?
      Promise.resolve(Response.json({product:"Jiying-Extension",channel:"stable",...release})):fetchImpl(url,...args);
    return chrome.storage.local.set({autoCheck:false,lastTry:Date.now(),release});
  },release);
  const tab=await ctx.newPage();
  const errors=[];
  tab.on("pageerror",e=>errors.push(e.message));
  tab.setDefaultTimeout(5700);
  const session=await ctx.newCDPSession(tab);
  // 强制指定下载路径会让无头浏览器绕开扩展的文件名和冲突处理，使用隔离资料目录的原生设置。
  await session.send("Browser.setDownloadBehavior",{behavior:"default"});
  await tab.goto(sw.url().replace("background.js","sidepanel.html"));
  const call=(action,data={})=>tab.evaluate(async([action,data])=>{
    const res=await chrome.runtime.sendMessage({target:"background",action,data});
    if(!res?.ok)throw Error(res?.error||"无响应");return res.data;
  },[action,data]);
  const tasks=()=>call("tasks",{files:true,refresh:true});
  const until=async(test)=>{
    for(let i=0;i<100;i++){const data=await test();if(data)return data;await tab.waitForTimeout(90);}
    throw Error("等待任务超时");
  };
  const remove=async id=>{
    const [f]=await tab.evaluate(id=>chrome.downloads.search({id}),id);
    assert.ok(path.resolve(f.filename).startsWith(files+path.sep));
    await tab.evaluate(id=>chrome.downloads.removeFile(id),id);
    assert.equal(fs.existsSync(f.filename),false);
  };
  const button=name=>tab.getByRole("button",{name,exact:true});
  await tab.locator(".probe input").waitFor();
  await tab.evaluate(()=>localStorage.setItem("jy-download-threads","1"));
  const title="周末 · 海上的第一缕阳光";
  const url=base+"ocean.mp4";
  const job=await call("download",{title,url,threads:1,width:320,height:180});
  const first=await until(async()=>(await tasks()).find(t=>t.id===job.id && t.localFile?.state==="present"));
  assert.equal(first.localFile.bytes,sample.length);
  const second=await call("download",{url:base+"mountain.mp4",title:"城市风光 · 落日余晖",threads:1,width:320,height:180});
  const old=await until(async()=>(await tasks()).find(t=>t.id===second.id && t.status==="completed"));
  await remove(old.downloadId);
  await sw.evaluate(async id=>{
    const req=indexedDB.open("jiying-independent-v1",1);
    await new Promise((r,j)=>{req.onsuccess=r;req.onerror=j;});
    const db=req.result,tx=db.transaction("tasks","readwrite"),store=tx.objectStore("tasks"),row=store.get(id);
    row.onsuccess=()=>store.put({...row.result,createdAt:Date.now()-86400000});
    await new Promise((r,j)=>{tx.oncomplete=r;tx.onerror=j;});db.close();
  },second.id);
  await button("传输队列").click();
  await button("刷新任务").click();
  await tab.getByText("原位置已无文件",{exact:true}).waitFor();
  assert.equal(await tab.locator(".jy-task-day").count(),2);
  assert.equal(await tab.locator(".single-task time").count(),2);
  await tab.locator(".single-search svg").first().click();
  const input=tab.getByLabel("搜索任务",{exact:true});
  assert.ok(await input.evaluate(el=>el===document.activeElement));
  await input.fill("阳光");
  assert.equal(await tab.locator(".single-task").count(),1);
  await button("清空搜索").click();
  assert.ok(await input.evaluate(el=>el===document.activeElement && !el.value));
  await input.fill(first.localFile.name);
  assert.equal(await tab.locator(".single-task").count(),1);
  await input.fill((await tab.locator(".jy-task-day").last().innerText()).slice(-10));
  assert.equal(await tab.locator(".single-task").count(),1);
  await input.press("Escape");
  await tab.locator(".single-search").click({position:{x:2,y:10}});
  assert.ok(await input.evaluate(el=>el===document.activeElement));
  await tab.screenshot({path:path.join(dir,"queue-focus.png")});
  await button("进行中").click();
  await tab.waitForTimeout(45);
  const mid=await tab.locator(".single-filter").evaluate(el=>{
    const transform=getComputedStyle(el,"::before").transform;
    return [new DOMMatrix(transform).m41,el.clientWidth/3];
  });
  assert.ok(mid[0]>0 && mid[0]<mid[1]+3,JSON.stringify(mid));
  await button("已完成").click();
  await tab.waitForTimeout(300);
  assert.equal(await button("已完成").getAttribute("aria-pressed"),"true");
  await tab.evaluate(()=>document.documentElement.dataset.theme="dark");
  await tab.screenshot({path:path.join(dir,"queue-dark.png")});
  await tab.setViewportSize({width:290,height:760});
  assert.equal(await tab.locator(".single-task").evaluateAll(rows=>rows.every(el=>el.scrollWidth<=el.clientWidth+1)),true);
  await tab.screenshot({path:path.join(dir,"queue-small.png")});
  await tab.setViewportSize({width:388,height:810});
  console.log("通过分组、日期搜索、图标与外框聚焦、清空、滑块平移、窄屏与文件缺失状态",mid);
  await button("重新下载").click();
  await until(async()=>(await tasks()).find(t=>t.id===second.id && t.downloadId!==old.downloadId && t.localFile?.state==="present"));
  assert.equal((await tasks()).length,2);
  await button("解析").click();
  const submit=async()=>{
    await tab.locator(".probe input").fill(url);
    await tab.locator("form.probe").evaluate(el=>el.requestSubmit());
    await tab.locator(".single-panel-footer button.primary").click();
    await tab.getByRole("dialog",{name:"本机已有这个文件"}).waitFor();
  };
  await submit();
  await tab.waitForTimeout(370);
  await tab.screenshot({path:path.join(dir,"duplicate.png")});
  assert.equal((await tasks()).length,2);
  assert.equal(hits.filter(([method,name])=>name==="/ocean.mp4"&&method==="GET").length,1);
  await button("仍要下载").click();
  await until(async()=>(await tasks()).filter(t=>t.localFile?.state==="present").length===3);
  assert.equal(fs.readdirSync(files,{recursive:true}).filter(n=>n.endsWith(".mp4")).length,3);
  console.log("通过原记录重新下载、重复提醒、允许保留两份");
  await button("解析").click();
  await tab.locator(".probe input").evaluate((el,value)=>{
    const data=new DataTransfer();
    data.setData("text/plain",value);
    el.dispatchEvent(new ClipboardEvent("paste",{clipboardData:data,bubbles:true,cancelable:true}));
  },url+"\n"+base+"mountain.mp4");
  await tab.locator("form.probe").evaluate(el=>el.requestSubmit());
  await button("开始下载（2）").click();
  await tab.locator(".jy-list").getByText(/跳过 2 项重复任务/).waitFor();
  await tab.locator(".jy-deck-chip").click();
  assert.equal(await tab.locator(".jy-entry").getByText(/本机已有文件/).count(),2);
  await tab.getByRole("button",{name:"完成"}).click();
  assert.equal((await tasks()).length,3);
  console.log("通过批量跳过本机已存在的文件");
  await button("打开设置").click();
  await button("检查更新").click();
  await button("下载新版 ZIP").waitFor();
  const next={action:"download",version:release.version};
  const [a,b]=await Promise.all([call("updates",next),call("updates",next)]);
  assert.equal(a.id,b.id);
  await button("打开所在文件夹").waitFor();
  await tab.reload();
  await button("打开设置").click();
  await button("检查更新").click();
  await button("打开所在文件夹").waitFor();
  assert.equal((await call("updates",next)).id,a.id);
  assert.equal(hits.filter(([,n])=>n.endsWith(".zip")).length,1);
  await remove(a.id);
  const redownload=tab.locator(".jy-update-recovery").getByRole("button",{name:"重新下载",exact:true});
  await redownload.waitFor();
  await redownload.click();
  await button("打开所在文件夹").waitFor();
  assert.equal(hits.filter(([,n])=>n.endsWith(".zip")).length,2);
  assert.equal(fs.readdirSync(files,{recursive:true}).filter(n=>n.endsWith(".zip")).length,1);
  assert.deepEqual(errors,[]);
  console.log("通过同版更新并发合并、重开复用、文件删除后重取，最终仅一份 ZIP");
})().catch(e=>{console.error(e.stack?.slice(0,850));process.exitCode=1;}).finally(async()=>{
  await ctx?.close();server.closeAllConnections();server.close();
});
