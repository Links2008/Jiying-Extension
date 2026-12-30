/* 真实 Native Messaging + runtime.reload。测试只注册随机命名的宿主，绝不改动用户的助手。 */
const { chromium } = require("playwright-core");
const { execFileSync, spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), os = require("node:os");
const http = require("node:http"), crypto = require("node:crypto");

const dir = fs.mkdtempSync(path.join(process.env.JIYING_QA || os.tmpdir(), "hot-update-"));
const extDir = path.join(dir, "即影插件"), hostDir = path.join(dir, "host");
const profileDir = path.join(dir, "profile");
const hostName = "com.jiying.qa_" + crypto.randomBytes(8).toString("hex");
const installId = crypto.randomBytes(16).toString("hex");
const extId = "dgmojgapobdgjmcjocckjagngfeopjpe";
const helper = process.env.TEST_UPDATER || path.resolve("updater");
const source = process.env.TEST_EXTENSION || path.resolve("extension");
const legacy = process.env.LEGACY_EXTENSION;
const regKey = "HKCU\\Software\\" + (/msedge/i.test(process.env.CHROME) ? "Microsoft\\Edge" : "Google\\Chrome") + "\\NativeMessagingHosts\\" + hostName;
const save = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2));
const sha = data => crypto.createHash("sha256").update(data).digest("hex");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reg = (...args) => execFileSync("reg.exe", args, { stdio: "ignore", windowsHide: true });
const getManifest = folder => JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"), "utf8"));
const version = getManifest(source).version;
let ctx, server, registered, tab;
const live = process.env.LIVE === "1";
const startup = process.env.STARTUP_HOT === "1";
const toolbarMode = startup || process.env.TOOLBAR_HOT === "1";
if (startup && (legacy || process.env.AUTO_HOT === "1")) {
  throw Error("冷启动工具栏验收与旧助手、空闲安装模式分开运行。");
}
const oldVersion = legacy ? "0.4.24" : process.env.FROM_VERSION || "0.5.0";
let feed, zip, readyToServe = true, zipRequests = 0;
const errors = [];

function copyTree(root, input=source) {
  for (const name of fs.readdirSync(input,{recursive:true})) {
    const file = path.join(input,name);
    if (!fs.statSync(file).isFile() || name === "jiying-install.json") continue;
    const output = path.join(root,name);
    fs.mkdirSync(path.dirname(output), {recursive:true});
    fs.writeFileSync(output, fs.readFileSync(file));
  }
}
function frame(msg) {
  const body = Buffer.from(JSON.stringify(msg)), head = Buffer.alloc(4);
  head.writeUInt32LE(body.length);
  return Buffer.concat([head, body]);
}
function callHost(msg, confirm = true) {
  return new Promise((resolve, reject) => {
    const child = spawn("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
      "-File", path.join(hostDir, "host.ps1")], { windowsHide: true });
    const timeout = setTimeout(() => { child.kill(); reject(Error("本地助手响应超时")); }, 30000);
    const done = val => { clearTimeout(timeout); child.stdin.end(); resolve(val); };
    let buffer = Buffer.alloc(0), err = "";
    child.stderr.on("data", x => { err += x; });
    child.stdout.on("data", data => {
      buffer = Buffer.concat([buffer, data]);
      while (buffer.length >= 4 && buffer.length >= buffer.readUInt32LE() + 4) {
        const length = buffer.readUInt32LE();
        const res = JSON.parse(buffer.subarray(4, length + 4));
        buffer = buffer.subarray(4 + length);
        if (res.type === "ready") child.stdin.write(frame({action:confirm ? "commit" : "abort",nonce:res.nonce}));
        if (res.type === "done") done(res);
      }
    });
    child.on("error", reject);
    child.on("exit", code => { clearTimeout(timeout); reject(Error("助手退出 " + code + " " + err)); });
    child.stdin.write(frame(msg));
  });
}

(async () => {
  console.log("测试目录", dir);
  copyTree(extDir,legacy||source);
  const old = getManifest(extDir);
  old.version = oldVersion;
  save(path.join(extDir, "manifest.json"), old);
  save(path.join(extDir, "jiying-install.json"), {installId});
  const updates = path.join(extDir, "updates.mjs");
  fs.writeFileSync(updates, fs.readFileSync(updates, "utf8").replace("com.jiying.extension_updater", hostName));
  fs.writeFileSync(path.join(extDir, "用户备注.txt"), "保留");
  fs.mkdirSync(hostDir);
  fs.copyFileSync(path.join(helper,"host.cmd"),path.join(hostDir,"host.cmd"));
  let ps = fs.readFileSync(path.join(helper,"host.ps1"),"utf8")
    .replace("JiyingExtensionUpdate'",hostName+"'");
  if (!live) {
    const zipPath = path.join(dir, "release.zip");
    const stage = path.join(dir,"new-pkg");
    copyTree(path.join(stage,"即影插件"));
    fs.copyFileSync(path.join(helper,"host.ps1"),path.join(stage,"host.ps1"));
    fs.writeFileSync(path.join(stage,"即影插件","新增文件.js"),"// 新版文件");
    execFileSync("powershell.exe", ["-NoProfile","-Command",
      "Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory($env:QA_STAGE,$env:QA_ZIP)"],
      { windowsHide:true, env:{...process.env, QA_STAGE:stage, QA_ZIP:zipPath} });
    zip = fs.readFileSync(zipPath);
    feed = { product:"Jiying-Extension",channel:"stable",version,sha256:sha(zip),notes:["自动重载"] };
    server = http.createServer((req,res)=>{
      if (!readyToServe) return res.destroy();
      if (req.url !== "/feed") zipRequests++;
      const body = req.url==="/feed" ? Buffer.from(JSON.stringify(feed)) : zip;
      res.writeHead(200,{"content-length":body.length, "Access-Control-Allow-Origin":"chrome-extension://"+extId,
        "Access-Control-Allow-Private-Network":"true","Cache-Control":"no-store"});
      res.end(body);
    });
    await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
    const base = "http://127.0.0.1:" + server.address().port;
    // 只在测试副本中把固定 GitHub 入口和域名检查改为固定本地服务器。产品消息协议没有地址参数。
    fs.writeFileSync(updates,fs.readFileSync(updates,"utf8")
      .replace(/^export const feed = .*$/m,'export const feed = "'+base+'/feed";'));
    ps = ps.replace(/^\$script:FeedUrl = .*$/m, '$script:FeedUrl = "' + base + '/feed"')
      .replace(/^\$script:ReleaseBase = .*$/m, '$script:ReleaseBase = "' + base + '"')
      .replace(/if \(\$Uri\.Scheme -cne 'https'[\s\S]+?\) \{\r?\n\s*throw "更新地址/, 'if ($Uri.Authority -ne "127.0.0.1:' + server.address().port + '") {\n            throw "更新地址');
  } else {
    feed = JSON.parse(fs.readFileSync(path.resolve("updates/extension.json"),"utf8"));
    assert.equal(feed.version, version);
  }
  fs.writeFileSync(path.join(hostDir,"host.ps1"),ps);
  save(path.join(hostDir,"config.json"),{extensionDir:extDir,installId});
  const nm = path.join(hostDir,hostName+".json");
  save(nm,{name:hostName,description:"Jiying QA",path:path.join(hostDir,"host.cmd"),type:"stdio",allowed_origins:["chrome-extension://"+extId+"/"]});
  reg("add",regKey,"/ve","/t","REG_SZ","/d",nm,"/f");
  registered = true;
  const info = await callHost({action:"ping"});
  assert.equal(info.installId,installId,JSON.stringify(info));
  if (!live && !process.env.FAST_HOT) {
    const request = {action:"prepare",installId,from:oldVersion,version,sha256:feed.sha256};
    assert.equal((await callHost({...request,action:"apply"})).ok,false);
    const original = sha(fs.readFileSync(updates));
    const validZip = zip;
    zip = Buffer.from("wrong");
    const bad = await callHost(request);
    assert.equal(bad.ok,false);
    assert.match(bad.error,/SHA-256/);
    zip = validZip;
    const wrong = await callHost({...request,installId:"0".repeat(32)});
    assert.match(wrong.error,/不匹配/);
    const cache = path.join(hostDir,"cache","release.zip");
    assert.equal(fs.existsSync(cache+".part"),false);
    const before = zipRequests;
    const prefetched = await callHost({...request,action:"prefetch"});
    assert.ok(prefetched.cached && prefetched.ok,JSON.stringify(prefetched));
    assert.equal(sha(fs.readFileSync(cache)),feed.sha256);
    assert.equal(zipRequests,before+1);
    assert.equal(sha(fs.readFileSync(updates)),original);
    const aborted = await callHost(request, false);
    assert.equal(zipRequests,before+1,"同一包不应重复拉取");
    fs.writeFileSync(cache,"tampered");
    const repaired = await callHost({...request,action:"prefetch"});
    assert.equal(repaired.cached,true,JSON.stringify(repaired));
    assert.equal(sha(fs.readFileSync(cache)),feed.sha256);
    assert.equal(zipRequests,before+2);
    assert.equal(getManifest(extDir).version,oldVersion);
    console.log("通过 预下载不改安装目录、缓存复用、损坏后重新下载、完整性校验");
    assert.match(aborted.error,/中止/);
    assert.equal(sha(fs.readFileSync(updates)),original);
    assert.equal(getManifest(extDir).version,oldVersion);
    // 让最后一个文件不可替换，验证已经写入的文件可回滚、新增文件能清理。
    const manifest = path.join(extDir,"manifest.json");
    fs.chmodSync(manifest,0o444);
    try {
      const result = await callHost(request);
      assert.equal(result.ok,false,JSON.stringify(result));
      assert.match(result.error,/回滚/);
      assert.equal(sha(fs.readFileSync(updates)),original);
      assert.ok(!fs.existsSync(path.join(extDir,"新增文件.js")));
      assert.equal(getManifest(extDir).version,oldVersion);
    } finally { fs.chmodSync(manifest,0o644); }
    fs.unlinkSync(cache);
    console.log("通过 错误校验值、错目录、撤销确认、文件占用时完整回滚、新增文件清理");
  }
  // 还原解压版首次安装的前置条件，仅在这次创建的空白浏览器资料中打开开发者模式。
  fs.mkdirSync(path.join(profileDir,"Default"),{recursive:true});
  save(path.join(profileDir,"Default","Preferences"),{extensions:{ui:{developer_mode:true}}});
  const launch = () => chromium.launchPersistentContext(profileDir,{
    executablePath:process.env.CHROME, ignoreDefaultArgs:["--disable-extensions"],
    args:["--load-extension="+extDir,"--no-first-run"], headless:true, viewport:{width:385,height:740}
  });
  ctx=await launch();
  const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:15000});
  assert.equal(new URL(sw.url()).hostname,extId);
  if(!/msedge/i.test(process.env.CHROME)) {
    const setup = await ctx.newPage();
    await setup.goto("chrome://extensions/");
    const toggle = setup.locator("extensions-toolbar #devMode");
    await toggle.waitFor({timeout:5000});
    if(await toggle.getAttribute("aria-pressed")!=="true" && !await toggle.evaluate(el=>el.checked)) await toggle.click();
    await setup.waitForFunction(()=>document.querySelector("extensions-manager")?.shadowRoot
      ?.querySelector("extensions-toolbar")?.shadowRoot?.querySelector("#devMode")?.checked === true,null,{timeout:5000});
    await setup.close();
  }
  const url = "chrome-extension://"+extId+"/sidepanel.html";
  const manifestUrl=url.replace("sidepanel.html","manifest.json");
  const inspect=async()=>{
    const page=await ctx.newPage();
    page.on("pageerror",e=>errors.push(e.message));
    page.setDefaultTimeout(12000);
    await page.goto(manifestUrl);
    return page;
  };
  tab=await inspect();
  const beforeFetch=zipRequests;
  let install;
  if(startup) {
    // 首次启动仅初始化临时资料。重开后不写更新状态、不调用检查接口、不打开侧栏。
    await tab.evaluate(async()=>{
      await chrome.storage.local.remove(["autoCheck","lastTry","lastCheck","release","prefetchFailure","offline"]);
      await chrome.storage.local.set({userKeepToken:"keep-across-hot-reload"});
      localStorage.setItem("theme","dark");
    });
    await ctx.close();
    const cache=path.join(hostDir,"cache","release.zip");
    if(fs.existsSync(cache))fs.unlinkSync(cache);
    const boot=Date.now();
    ctx=await launch();
    tab=await inspect();
    let ready=false,previous;
    do {
      const state=await tab.evaluate(async()=>{
        const data=await chrome.storage.local.get(["release","lastCheck","offline","offlineReason","prefetchFailure"]);
        return { ...data, badge:await chrome.action.getBadgeText({}), popup:await chrome.action.getPopup({}) };
      });
      const status=[state.lastCheck?state.lastCheck-boot:null,state.release?.version,state.badge,state.offline];
      if(previous!==JSON.stringify(status))console.log("启动检查相对毫秒、版本、角标、离线",status);
      previous=JSON.stringify(status);
      if(state.offline)throw Error(state.offlineReason||"启动检查失败");
      if(state.prefetchFailure)throw Error(state.prefetchFailure.error);
      if(state.lastCheck>=boot && state.release?.version===version && state.badge==="更新" &&
         state.popup?.endsWith("/quick-update.html") && fs.existsSync(cache)){
        assert.equal(state.release.sha256,feed.sha256);
        assert.equal(sha(fs.readFileSync(cache)),feed.sha256);
        ready=true;
        break;
      }
      await sleep(350);
    }while(Date.now()-boot<(live?90000:40000));
    assert.ok(ready,"重启后未自动拉取更新清单和正确安装包");
    assert.equal(ctx.pages().some(page=>page.url()===url),false);
    console.log("通过 冷启动未打开侧栏，自动获取清单、预下载校验和工具栏角标");
  } else {
    await tab.evaluate(async data=>{
      await chrome.storage.local.set({autoCheck:false,lastTry:Date.now(),lastCheck:Date.now(),offline:false,
        userKeepToken:"keep-across-hot-reload",release:data});
      localStorage.setItem("theme","dark");
    },feed);
    await tab.goto(url);
    install=tab.getByRole("button",{name:"立即更新",exact:true});
    if(legacy){
      await tab.getByLabel("打开设置").click();
      await tab.getByText("当前版本 "+oldVersion,{exact:true}).waitFor();
      const expand=tab.getByRole("button",{name:"查看 "+version+" 更新内容"});
      if(await expand.isVisible())await expand.click();
    }
    await install.waitFor();
    if(process.env.VERIFY_SHOT_DIR)await tab.screenshot({path:path.join(process.env.VERIFY_SHOT_DIR,"update-main.png")});
    console.log("已从首页识别独立助手",info.hostVersion);
    if(legacy) {
      copyTree(extDir);
      assert.equal((await callHost({action:"apply",version,sha256:"0".repeat(64)})).ok,false);
      assert.equal((await callHost({action:"apply",version,sha256:feed.sha256})).files,0);
      console.log("通过 迁移后旧协议只允许确认磁盘现有版本，不执行安装");
    } else {
      await tab.evaluate(async()=>{
        const result=await chrome.runtime.sendMessage({target:"background",action:"updates",data:{action:"auto",enabled:true}});
        if(!result?.ok)throw Error(result?.error || "无法开启预下载");
      });
      const cachedBy=Date.now()+(live?90000:40000);
      let cached=false;
      do {
        const next=await tab.evaluate(async()=> (await chrome.runtime.sendMessage({target:"background",action:"updates",data:{action:"read"}})).data);
        if(next?.prefetched){cached=true;break;}
        if(next?.prefetchFailure)throw Error(next.prefetchFailure.error);
        await sleep(250);
      }while(Date.now()<cachedBy);
      assert.ok(cached,"未能完成自动预下载");
      assert.equal(sha(fs.readFileSync(path.join(hostDir,"cache","release.zip"))),feed.sha256);
      if(!live)assert.equal(zipRequests,beforeFetch+1);
      console.log("通过 浏览器自动预下载、校验完成、等待安装");
    }
  }
  if(!legacy)assert.equal(getManifest(extDir).version,oldVersion);
  let attempts=0;
  if (toolbarMode) {
    const toolbar=await tab.evaluate(async()=>[await chrome.action.getPopup({}),await chrome.action.getBadgeText({})]);
    assert.deepEqual(toolbar,[url.replace("sidepanel.html","quick-update.html"),"更新"]);
    const deny=await tab.evaluate(()=>chrome.runtime.sendMessage({target:"background",action:"toolbar-upgrade"}));
    assert.equal(deny.ok,false);
    const popup=await ctx.newPage();
    await popup.goto(toolbar[0]);
    await popup.getByText("请从即影工具栏图标更新。").waitFor({timeout:8000});
    await popup.close();
    assert.equal(getManifest(extDir).version,oldVersion);
    let busy;
    if(process.env.BUSY_HOT==="1"){
      busy=await ctx.newPage();
      await busy.goto(url.replace("sidepanel.html","studio.html"));
      await busy.evaluate(()=>new Promise((resolve,reject)=>{
        const port=window.testExport=chrome.runtime.connect({name:"studio-export"});
        port.onMessage.addListener(response=>response.ok?resolve():reject(Error(response.error)));
      }));
    }
    await tab.bringToFront();
    console.log("通过 工具栏提示和普通页面拒绝验证，准备打开真实工具栏弹窗");
    await tab.evaluate(()=>chrome.action.openPopup());
    if(busy){
      await tab.waitForFunction(()=>chrome.extension.getViews({type:"popup"}).some(p=>p.document.body.innerText.includes("已预约更新")),
        null,{timeout:9000});
      assert.equal((await tab.evaluate(()=>chrome.storage.local.get("scheduledHot"))).scheduledHot.version,version);
      assert.equal(getManifest(extDir).version,oldVersion);
      await busy.evaluate(()=>window.testExport.disconnect());
      await busy.close();
      console.log("通过 本地导出端口占用时只预约，释放后自动安装");
    }
  } else if (process.env.AUTO_HOT==="1") {
    await tab.getByLabel("打开设置").click();
    if(await tab.locator(".jy-check-only").count()){
      await tab.locator(".jy-check-only").click();
      await tab.locator(".jy-update-prefs summary").click();
    }
    await tab.getByText(version+" 已预下载并校验",{exact:true}).waitFor();
    await tab.getByRole("switch",{name:"空闲时自动热更新"}).click();
  } else await install.click();
  // Chromium 可能复用原来的 Worker 包装对象。只在读取到新版前端及真实后台版本时判定成功。
  // 等待期间只读清单页，不反复启动整套侧栏。确认浏览器已加载新清单后再检查侧栏和后台。
  // 预约是在导出结束后才进入安装阶段，单独计时，避免把操作弹窗的时间算作重载耗时。
  const accepted=Date.now(),installDeadline=accepted+(live?180000:60000);
  let page,probe,installedAt;
  while(Date.now()<(installedAt?installedAt+30000:installDeadline)) {
    await sleep(500);
    if(getManifest(extDir).version!==version)continue;
    if(!installedAt){
      installedAt=Date.now();
      console.log("磁盘已更新，等待加载新版",installedAt-accepted,"ms");
    }
    try {
      if(!probe||probe.isClosed())probe=await ctx.newPage();
      await probe.goto(manifestUrl,{timeout:3200});
      const loaded=await probe.evaluate(()=>chrome.runtime.getManifest().version);
      if(loaded!==version)continue;
      await probe.goto(url,{timeout:5000});
      const versions=await probe.evaluate(async()=>[chrome.runtime.getManifest().version,
        (await chrome.runtime.sendMessage({target:"background",action:"updates",data:{action:"read"}})).data.current]);
      if(versions.every(v=>v===version)){page=probe;break;}
    } catch (err) {if(++attempts<=3)console.log("重载等待",err.message.slice(0,300));}
  }
  if(!page){
    console.log("页面提示",await tab.locator("body").innerText({timeout:1200}).then(v=>v.slice(-500)).catch(()=>"closed"));
    console.log("弹窗状态", await tab.evaluate(async()=>chrome.runtime.getContexts({contextTypes:["POPUP"]})).catch(()=>"closed"));
    for(const target of ctx.pages())if(target.url().endsWith("quick-update.html"))console.log(await target.locator("body").innerText());
    const mgmt=await ctx.newPage();
    await mgmt.goto("chrome://extensions/");
    await sleep(800);
    console.log("隔离配置中的扩展状态", await mgmt.locator("extensions-item").allInnerTexts(),ctx.serviceWorkers().map(w=>w.url()));
    await mgmt.screenshot({path:path.join(dir,"debug.png")});
  }
  assert.ok(installedAt,"未观察到安装清单切换");
  assert.ok(page,"安装后未能重载至目标版本");
  console.log("重载后已读到新版清单、侧栏和后台",Date.now()-installedAt,"ms");
  if(!live)assert.equal(zipRequests,beforeFetch+(legacy?0:1),"不应重复拉取已安装或已校验的包");
  assert.equal(getManifest(extDir).version,version);
  assert.equal(fs.existsSync(path.join(extDir,"host.ps1")),false);
  assert.equal(fs.readFileSync(path.join(extDir,"用户备注.txt"),"utf8"),"保留");
  const kept=await page.evaluate(async()=>[(await chrome.storage.local.get("userKeepToken")).userKeepToken,localStorage.getItem("theme")]);
  assert.deepEqual(kept,["keep-across-hot-reload","dark"]);
  await page.getByLabel("打开设置").click();
  // 新版已替换为打包后的生产文件。离线回归只在这个临时会话固定更新清单。
  if(!live)await page.evaluate(()=>{
    const orig=chrome.runtime.sendMessage.bind(chrome.runtime);
    chrome.runtime.sendMessage=(msg,...args)=>orig(msg?.action==="updates" && msg.data?.action==="check"?
      {...msg,data:{action:"read"}}:msg,...args);
  });
  await page.getByRole("button",{name:"检查更新",exact:true}).click();
  await page.getByText("当前版本 "+version,{exact:true}).waitFor();
  await page.getByText("已自动热更新至 "+version+"（原 "+oldVersion+"）").waitFor();
  await page.getByRole("button",{name:"知道了"}).click();
  assert.equal(await page.getByText(/已自动热更新至/).count(),0);
  assert.deepEqual(errors,[]);
  console.log("通过",live?"GitHub 正式源":"本地模拟源",legacy?"旧助手迁移重载":toolbarMode?"工具栏图标一键更新":process.env.AUTO_HOT==="1"?"空闲自动更新":"侧栏首页一键更新",oldVersion,"->",version,"真实后台重载、设置保留、成功提示");
})().catch(async err=>{
  console.error(err.stack||err);
  if(tab && tab.url().endsWith("/sidepanel.html")) console.error(await tab.evaluate(async()=>await chrome.runtime.sendMessage({target:"background",action:"updates",data:{action:"read"}})).catch(()=>""));
  process.exitCode=1;
}).finally(async()=>{
  if(registered) reg("delete",regKey,"/f");
  await ctx?.close().catch(()=>{});
  server?.closeAllConnections?.();
  server?.close();
});
