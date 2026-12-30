/* 在真实浏览器中关闭侧栏、重新启动资料目录，检查后台补位、持久化、批量控制和文件内容。 */
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http"),os=require("node:os");
const dir=fs.mkdtempSync(path.join(process.env.JIYING_QA||os.tmpdir(),"durable-"));
const root=process.env.TEST_EXTENSION||path.resolve("extension");
const files=path.join(dir,"downloads"), profile=path.join(dir,"profile");
fs.mkdirSync(files);fs.mkdirSync(path.join(profile,"Default"),{recursive:true});
fs.writeFileSync(path.join(profile,"Default","Preferences"),JSON.stringify({download:{default_directory:files,prompt_for_download:false}}));
const payload=name=>Buffer.concat([Buffer.from(name),Buffer.alloc(1024*50,0x21)]);
let running=0,max=0,failed=true;
const seen=[],errors=[];
const server=http.createServer((req,res)=>{
  const name=req.url.slice(1);
  if(name==="failure.wav" && failed){res.writeHead(404);res.end();return;}
  const data=payload(name);
  seen.push(name); running++;max=Math.max(max,running);
  res.writeHead(200,{"Content-Type":"audio/wav","Content-Length":data.length});
  res.write(data.subarray(0,10));
  const id=setTimeout(()=>res.end(data.subarray(10)),550);
  res.on("close",()=>{clearTimeout(id);running--;});
});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){
  const end=Date.now()+30000;
  while(Date.now()<end){const value=await fn();if(value)return value;await wait(100);}
  throw Error("等待超时 "+label);
}
let ctx,sw,tab,uri;
async function launch(){
  ctx=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROME,ignoreDefaultArgs:["--disable-extensions"],
    args:["--load-extension="+root,"--no-first-run"],headless:true,acceptDownloads:true,viewport:{width:380,height:765}});
  sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:15000});
  uri=sw.url().replace("background.js","sidepanel.html");
  const bootstrap=await ctx.newPage();
  await bootstrap.goto(uri.replace("sidepanel.html","manifest.json"));
  await bootstrap.evaluate(()=>chrome.storage.local.set({autoCheck:false,lastTry:Date.now(),batchConcurrency:2,numbered:true,folder:"即影/课程"}));
  await bootstrap.close();
  const session=await ctx.newCDPSession(ctx.pages()[0] || await ctx.newPage());
  // 让 Chrome 自行选择文件名。CDP 的 allow 会覆盖扩展提供的目录和文件名。
  await session.send("Browser.setDownloadBehavior",{behavior:"default"});
}
async function panel(){
  tab=await ctx.newPage();
  tab.setDefaultTimeout(6000);
  tab.on("pageerror",e=>errors.push(e.message));
  await tab.goto(uri);
  await tab.getByLabel("打开设置").waitFor();
  await tab.evaluate(()=>localStorage.setItem("jy-download-threads","1"));
  await tab.reload();
}
const call=(action,data={})=>tab.evaluate(async([action,data])=>{
  const resp=await chrome.runtime.sendMessage({target:"background",action,data});
  if(!resp?.ok) throw Error(resp?.error||"空响应");
  return resp.data;
},[action,data]);
const shot=async name=>{
  if(!process.env.VERIFY_SHOT_DIR)return;
  await tab.waitForTimeout(280);
  await tab.screenshot({path:path.join(process.env.VERIFY_SHOT_DIR,name+".png")});
};
(async()=>{
  console.log("测试目录",dir);
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const base="http://127.0.0.1:"+server.address().port+"/";
  await launch();await panel();
  await shot("home");
  await tab.getByRole("button",{name:"小工具",exact:true}).click();
  await tab.getByRole("button",{name:"批量添加",exact:true}).click();
  const names=Array.from({length:8},(_,i)=>"lesson-"+(i+1)+".wav");
  await tab.locator(".jy-import input[type=file]").setInputFiles({name:"lessons.txt",mimeType:"text/plain",
    buffer:Buffer.from([...names,names[0]].map(name=>base+name).join("\n"))});
  await tab.getByText("有效 8 条 · 去重 1").waitFor();
  await shot("batch-import");
  await tab.getByRole("button",{name:"开始解析",exact:true}).click();
  await tab.getByRole("button",{name:/开始下载（8）/}).click();
  await tab.locator('[data-view="tasks"][data-active="true"]').waitFor();
  let jobs=await call("tasks");
  assert.equal(jobs.length,8);
  assert.ok(jobs.filter(t=>t.kind==="batch").length>=4);
  await tab.close();
  await until(()=>seen.length>=8,"关侧栏后剩余任务完成");
  await until(()=>!running,"传输完成");
  await panel();
  jobs=await until(async()=>{const rows=await call("tasks");return rows.every(t=>t.status==="completed")&&rows;},"自动补位");
  assert.equal(max,2);assert.equal(new Set(seen).size,8);
  assert.deepEqual(jobs.map(job=>job.batchIndex),[1,2,3,4,5,6,7,8]);
  assert.ok(jobs.every(job=>job.format==="WAV"));
  for(const job of jobs){
    const [file]=await tab.evaluate(id=>chrome.downloads.search({id}),job.downloadId);
    assert.ok(file.filename.startsWith(files),file.filename);
    assert.equal(job.folder,"即影/课程");
    assert.ok(file.filename.includes("课程"));
    assert.ok(path.basename(file.filename).startsWith(String(job.batchIndex).padStart(3,"0")));
    assert.deepEqual(fs.readFileSync(file.filename),payload(names[job.batchIndex-1]));
  }
  console.log("通过 8 项 TXT 导入、去重、关闭侧栏、2 路并发自动补位、自定义子目录和逐文件字节比对");
  const rows=Array.from({length:6},(_,i)=>({url:base+"held-"+i+".wav",title:"held-"+i+".wav"}));
  const batch=await call("batch-start",{rows,threads:1});
  const held=batch.ids.slice(2);
  const duplicate=await call("batch-start",{rows:rows.slice(3),threads:1});
  assert.equal(duplicate.success,0);
  const stopped=await call("bulk-control",{ids:held,action:"pause"});
  assert.equal(stopped.success,4);
  await until(async()=> (await call("tasks")).filter(t=>t.batchId===batch.batchId&&t.status==="completed").length===2,"首轮完成");
  await tab.getByRole("button",{name:/下载记录/}).click();
  await tab.getByRole("button",{name:"批量操作"}).click();
  await shot("batch-controls");
  await ctx.close();
  await launch();await panel();
  const persisted=(await call("tasks")).filter(t=>held.includes(t.id));
  assert.equal(persisted.filter(t=>t.status==="paused").length,4);
  assert.equal((await call("bulk-control",{action:"cancel",ids:held.slice(-1)})).success,1);
  assert.equal((await call("bulk-control",{action:"resume",ids:held.slice(0,3)})).success,3);
  await until(async()=> (await call("tasks")).filter(t=>held.includes(t.id)&&t.status==="completed").length===3,"恢复");
  assert.ok(!seen.includes("held-5.wav"));
  console.log("通过 跨批次去重、暂停等待项、重启后继续、取消后不误下");
  const fail=await call("batch-start",{rows:[{url:base+"failure.wav",title:"失败测试.wav"}],threads:1});
  await until(async()=> (await call("tasks")).some(t=>t.id===fail.ids[0]&&["interrupted","failed"].includes(t.status)),"失败入历史");
  failed=false;
  await tab.getByRole("button",{name:"下载记录",exact:true}).click();
  assert.equal(await tab.locator(".single-filter").count(),0);
  await tab.getByLabel(/任务操作：失败测试/).waitFor();
  assert.equal(await tab.locator(".single-task").count(),(await call("tasks")).length);
  assert.equal(await tab.getByText("已取消",{exact:true}).count(),1);
  await tab.getByRole("button",{name:"批量操作",exact:true}).click();
  await shot("history");
  await tab.getByLabel(/任务操作：失败测试/).click();
  await tab.getByRole("menu").evaluate(el=>Promise.allSettled(el.getAnimations().map(a=>a.finished)));
  await shot("history-menu");
  const menu=await tab.getByRole("menu").boundingBox();
  console.log("历史操作菜单位置",menu);
  assert.ok(menu.x>=0 && menu.x+menu.width<=380 && menu.y>=0 && menu.height>40 && menu.y+menu.height<=765);
  assert.equal(await tab.getByRole("menuitem",{name:"显示下载文件"}).count(),0);
  await tab.getByRole("menuitem",{name:"收起菜单"}).click();
  await tab.getByRole("button",{name:/继续中断项|重试失败项/}).click();
  await until(async()=> (await call("tasks")).some(t=>t.id===fail.ids[0]&&t.status==="completed"),"批量重试");
  await tab.getByLabel("搜索任务",{exact:true}).fill("lesson-");
  await tab.getByText("共 8 项",{exact:true}).waitFor();
  if(!await tab.getByRole("button",{name:/清除记录（8）/}).isVisible())await tab.getByRole("button",{name:"批量操作",exact:true}).click();
  await tab.getByRole("button",{name:/清除记录（8）/}).click();
  await tab.getByRole("button",{name:"确认清除记录",exact:true}).click();
  await until(async()=> !(await call("tasks")).some(t=>t.title.startsWith("lesson-")),"仅删除匹配记录");
  assert.equal(fs.readdirSync(path.join(files,"即影","课程")).filter(n=>n.includes("lesson-")).length,8);
  await tab.getByLabel("打开设置").click();
  await tab.getByRole("button",{name:/主题与动效/}).click();
  // 延迟写入并快速连续切换，界面立即响应，最后一个选择落盘。
  await tab.evaluate(()=>{
    const put=chrome.storage.local.set.bind(chrome.storage.local);
    window.prefWrites=0;
    chrome.storage.local.set=async patch=>{
      if("motion" in patch || "accent" in patch)await new Promise(r=>setTimeout(r,125));
      await put(patch);
      if("motion" in patch || "accent" in patch)window.prefWrites++;
    };
  });
  await tab.getByRole("button",{name:"青玉"}).click();
  const motion=tab.getByLabel("界面动效",{exact:true});
  await motion.uncheck();
  await motion.check();
  await motion.uncheck();
  assert.equal(await tab.evaluate(()=>document.documentElement.dataset.motion),"off");
  await until(async()=>tab.evaluate(async()=>{
    const props=await chrome.storage.local.get(["accent","motion"]);
    return window.prefWrites===4 && props.accent==="jade" && props.motion===false;
  }),"设置落盘");
  await tab.waitForFunction(()=>document.documentElement.dataset.motion==="off");
  await tab.getByRole("button",{name:"解析",exact:true}).click();
  assert.equal(await tab.evaluate(()=>document.getAnimations().filter(x=>x.id?.startsWith("jy-")).length),0);
  await tab.reload();
  await tab.waitForFunction(()=>document.documentElement.dataset.accent==="jade" && document.documentElement.dataset.motion==="off");
  assert.deepEqual(errors,[]);
  console.log("通过 全部记录同屏、搜索后批量重试和清除记录、磁盘文件保留、配色与动效偏好持久化");
})().catch(async err=>{
  console.error(err.stack||err);
  if(tab&&!tab.isClosed())console.error((await tab.locator("body").innerText().catch(()=>"")).slice(0,650));
  process.exitCode=1;
}).finally(async()=>{await ctx?.close();server.closeAllConnections();server.close();});
