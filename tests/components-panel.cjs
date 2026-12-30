/* 真实侧栏、真实本机端口和一份隔离助手。云端交互使用固定数据，绝不扫码或转存。 */
const {chromium}=require("playwright-core");
const {setup}=require("./native-components.cjs");
const {execFileSync}=require("node:child_process");
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const {directory,helper,extension}=setup("components-ui-");
const hostName="com.jiying.test_"+crypto.randomBytes(8).toString("hex");
const swPath=path.join(extension,"updates.mjs");
fs.writeFileSync(swPath,fs.readFileSync(swPath,"utf8").replace("com.jiying.extension_updater",hostName));
const manifest=path.join(helper,hostName+".json");
fs.writeFileSync(manifest,JSON.stringify({name:hostName,type:"stdio",description:"即影隔离测试",path:path.join(helper,"host.cmd"),
  allowed_origins:["chrome-extension://dgmojgapobdgjmcjocckjagngfeopjpe/"]}));
const regKey="HKCU\\Software\\"+(/msedge/i.test(process.env.CHROME)?"Microsoft\\Edge":"Google\\Chrome")+"\\NativeMessagingHosts\\"+hostName;
const reg=(...args)=>execFileSync("reg.exe",args,{stdio:"ignore",windowsHide:true});
let ctx,server,registered=false;
const shot=async(page,name)=>{
  if(!process.env.VERIFY_SHOT_DIR)return;
  await page.waitForTimeout(360);
  fs.mkdirSync(process.env.VERIFY_SHOT_DIR,{recursive:true});
  await page.screenshot({path:path.join(process.env.VERIFY_SHOT_DIR,name+".png")});
};
const live=process.env.LIVE_COMPONENTS==="1";
if(!live)fs.appendFileSync(path.join(helper,"desktop.ps1"),String.raw`
function Start-PanComponent { }
function Send-PanCommand {
    param([string]$Method, [hashtable]$Parameters = @{})
    switch ($Method) {
        'accounts' {return ,@(@{provider='baidu';canLogin=$true},@{provider='pan123';canLogin=$true},@{provider='quark';canLogin=$true;loggedIn=$true;loginId='mock'})}
        'listTasks' {return ,@($script:TestTask | Where-Object { $_ })}
        'pendingCaptchas' {return ,@()}
        'detect' {return @{shares=@(@{provider='quark';url='https://pan.quark.cn/s/000000000000';pwd='4321'})}}
        'openShare' {return @{provider='quark';sessionId='qa';title='雪线 · 拍摄素材';entries=@(
            @{name='第二天 · 山坡';id='1';isDir=$true},@{name='第一天 · 清晨.mp4';id='2';size=92052250},@{name='素材说明.txt';id='3';size=23412})}}
        'listDir' {return ,@(@{name='落日.mp4';id='4';size=137462002})}
        'downloadNote' {return ''}
        'stageNote' {return @{text='测试分享 · 不会向网盘提交文件'}}
        'addShareTasks' {
            if ($Parameters.entries.Count -ne 2 -or $Parameters.repeatBatch) {throw '条目错误'}
            $script:TestTask=@{provider='quark';name='第一天 · 清晨.mp4';id='demo';size=92052250;downloaded=46026125;status='running'}
            return @{added=@('demo','demo2');errors=@()}
        }
        'pause' {$script:TestTask.status='paused'; return @{}}
        'resume' {$script:TestTask.status='running';return @{}}
        'closeShare' {return @{}}
        default {throw '测试未提供此调用'}
    }
}
`);
(async()=>{
  console.log("隔离目录",directory);
  reg("add",regKey,"/ve","/t","REG_SZ","/d",manifest,"/f");registered=true;
  ctx=await chromium.launchPersistentContext(path.join(directory,"profile"),{
    executablePath:process.env.CHROME,ignoreDefaultArgs:["--disable-extensions"],headless:true,
    args:["--load-extension="+extension,"--no-first-run"],viewport:{width:388,height:840}});
  console.log("已启动隔离浏览器");
  const sw=ctx.serviceWorkers().find(w=>w.url().endsWith("background.js")) || await ctx.waitForEvent("serviceworker",{timeout:12000});
  console.log("准备后台",sw.url());
  const tab=await ctx.newPage(),errors=[];
  tab.setDefaultTimeout(30000);
  tab.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
  await tab.goto(sw.url().replace("background.js","sidepanel.html"));
  await tab.evaluate(()=>chrome.storage.local.set({autoCheck:false}));
  console.log("已进入侧栏");
  const alive=await tab.evaluate(async()=>{
    const reply=await chrome.runtime.sendMessage({target:"background",action:"tasks",data:{files:true}}).catch(e=>({error:e.message}));
    return reply?.ok===true?"已连接":reply?.error || "无法连接";
  });
  assert.equal(alive,"已连接");
  const button=name=>tab.getByRole("button",{name,exact:true});
  const link="https://pan.quark.cn/s/a12345678901 提取码 ABCD";
  await tab.locator(".probe input").fill(link);
  await tab.locator("form.probe").evaluate(node=>node.requestSubmit());
  await tab.getByText("网盘账号",{exact:true}).waitFor();
  assert.equal(await tab.getByLabel("网盘分享",{exact:true}).inputValue(),link);
  if(live) {
    assert.equal(await tab.getByText("扫码登录",{exact:true}).count(),3);
    await shot(tab,"drive-real");
    console.log("通过 真实本机宿主启动网盘引擎、三个空账号和原分享文案交接");
  } else {
    await button("读取分享").click();
    await tab.getByLabel("选择 第一天 · 清晨.mp4").check();
    await button("第二天 · 山坡").click();
    await tab.getByLabel("选择 落日.mp4").check();
    await button("上一级").click();
    await tab.getByText(/含当前列表外 1 项/).waitFor();
    await shot(tab,"drive-files");
    await tab.getByLabel("选择 第二天 · 山坡").check();
    await button("核对并下载所选").click();
    await tab.getByText(/请勿重复勾选/).waitFor();
    await tab.getByLabel("选择 第二天 · 山坡").uncheck();
    await button("核对并下载所选").click();
    await button("确认转存并下载").waitFor();
    assert.equal(await tab.locator(".jy-native-task").count(),0);
    await button("返回选择").click();
    await button("核对并下载所选").click();
    await button("确认转存并下载").click();
    await button("暂停").click();
    await button("继续").click();
    await button("暂停").waitFor();
    await tab.evaluate(()=>document.documentElement.dataset.theme="dark");
    await tab.setViewportSize({width:288,height:730});
    await button("暂停").scrollIntoViewIfNeeded();
    await shot(tab,"drive-small-dark");
    assert.equal(await tab.locator(".jy-component").evaluate(n=>n.scrollWidth<=n.clientWidth+2),true);
    console.log("通过 模拟分享、跨目录多选、父子去重、返回选择、二次确认、暂停和继续、深色窄屏");
  }
  await button("返回解析").click();
  await tab.locator(".probe input").waitFor();
  if(live && process.env.FFMPEG){
    server=require("./native-media.cjs").serve(directory);
    await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
    const url="http://127.0.0.1:"+server.address().port+"/sample.mp4";
    tab.setDefaultTimeout(55000);
    await tab.locator(".probe input").fill(url);
    await button("小工具").click();
    await button("桌面引擎").click();
    await button("解析链接").click();
    await tab.locator(".jy-engine-item").getByLabel("截取视频片段").check();
    await tab.locator(".jy-engine-item").getByLabel("开始时间").fill("1");
    await tab.locator(".jy-engine-item").getByLabel("结束时间").fill("4");
    await shot(tab,"engine-clip");
    await button("加入下载队列").click();
    await tab.locator(".single-task").first().waitFor();
    const check=async()=>{
      const result=await tab.evaluate(()=>chrome.runtime.sendMessage({target:"background",action:"tasks",data:{files:true}}));
      if(!result?.ok)throw Error(result?.error || "读取失败");
      return result.data;
    };
    let rows;
    for(let i=0;i<80;i++) {
      rows=await check();
      if(rows.length&&rows.every(t=>!["queued","downloading","running"].includes(t.status)))break;
      await tab.waitForTimeout(400);
    }
    assert.deepEqual(rows.map(x=>[x.kind,x.status,x.error||""]),[["engine","completed",""]]);
    await button("下载记录").click();
    await button("显示文件").waitFor();
    await shot(tab,"engine-finished");
    await tab.getByRole("button",{name:"解析",exact:true}).click();
    await button("小工具").click();
    await button("桌面引擎").click();
    await tab.getByLabel("桌面引擎链接",{exact:true}).fill(url+"?id=a\n"+url+"?id=b\n"+url+"?id=b");
    await button("解析链接").click();
    await button("后台下载所选（2）").click();
    await tab.locator(".single-task").nth(2).waitFor();
    const observer=await ctx.newPage();
    await observer.goto(sw.url().replace("background.js","manifest.json"));
    await tab.close();
    for(let i=0;i<100;i++) {
      rows=await observer.evaluate(()=>new Promise((resolve,reject)=>{
        const db=indexedDB.open("jiying-independent-v1",1);
        db.onsuccess=()=>{
          const req=db.result.transaction("tasks","readonly").objectStore("tasks").getAll();
          req.onsuccess=()=>{db.result.close();resolve(req.result);};req.onerror=()=>reject(req.error);
        };
      }));
      if(rows.length===3 && rows.every(t=>!["queued","downloading","running"].includes(t.status)))break;
      await new Promise(r=>setTimeout(r,500));
    }
    assert.equal(rows.length,3);
    assert.ok(rows.every(t=>t.status==="completed"&&t.engineId),JSON.stringify(rows.map(t=>[t.status,t.error])));
    const target=path.join(helper,"Downloads","即影","桌面引擎");
    assert.equal(fs.readdirSync(target,{recursive:true}).filter(n=>n.endsWith(".mp4")).length,3);
    console.log("通过 真实侧栏传递截取范围、引擎下载、记录同步、批量去重、关侧栏后完成三份文件落盘");
  }
  assert.deepEqual(errors,[]);
})().catch(e=>{console.error(e.stack?.slice(0,1000));process.exitCode=1;}).finally(async()=>{
  server?.closeAllConnections();server?.close();
  if(registered)reg("delete",regKey,"/f");
  await ctx?.close();
});
