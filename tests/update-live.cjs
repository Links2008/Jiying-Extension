/* 在临时资料目录内模拟旧版插件，验证 GitHub 的正式更新链路。只校验下载内容，不执行或安装下载包。 */
const {chromium}=require("playwright-core");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto");
const dir=fs.mkdtempSync(path.join(process.env.JIYING_QA||os.tmpdir(),"update-live-"));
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
const manifest=path.join(ext,"manifest.json");
const config=JSON.parse(fs.readFileSync(manifest));
config.version=process.env.FROM_VERSION||"0.4.18";delete config.version_name;
fs.writeFileSync(manifest,JSON.stringify(config));
let ctx;
(async()=>{
  const launch=()=>chromium.launchPersistentContext(profile,{executablePath:process.env.CHROME,
    ignoreDefaultArgs:["--disable-extensions"],args:["--load-extension="+ext,"--no-first-run"],headless:true,acceptDownloads:true});
  ctx=await launch();
  const sw=ctx.serviceWorkers()[0]||await ctx.waitForEvent("serviceworker",{timeout:10000});
  const tab=await ctx.newPage();
  const cdp=await ctx.newCDPSession(tab);
  await cdp.send("Browser.setDownloadBehavior",{behavior:"default"});
  await tab.goto(sw.url().replace("background.js","sidepanel.html"));
  const call=(action,version)=>tab.evaluate(async([action,version])=>{
    const result=await chrome.runtime.sendMessage({target:"background",action:"updates",data:{action,version}});
    if(!result?.ok)throw Error(result?.error||"无响应");return result.data;
  },[action,version]);
  const {offline,release}=await call("check");
  assert.ok(!offline && release,"GitHub 正式更新清单不可用");
  if(process.env.EXPECT_VERSION)assert.equal(release.version,process.env.EXPECT_VERSION);
  console.log("GitHub 正式更新清单",release.version);
  const [one,two]=await Promise.all([call("download",release.version),call("download",release.version)]);
  assert.equal(one.id,two.id);
  let done;
  for(let i=0;i<180;i++){
    const [item]=await tab.evaluate(id=>chrome.downloads.search({id}),one.id);
    if(item?.state==="interrupted")throw Error("GitHub 正式包下载中断 "+item.error);
    if(item?.state==="complete"){done=item;break;}
    await tab.waitForTimeout(250);
  }
  assert.ok(done && path.resolve(done.filename).startsWith(files+path.sep),"没有在隔离目录中找到正式包");
  const digest=crypto.createHash("sha256").update(fs.readFileSync(done.filename)).digest("hex");
  assert.equal(digest,release.sha256);
  if(process.env.EXPECT_SHA256)assert.equal(digest,process.env.EXPECT_SHA256);
  await tab.reload();
  await tab.getByLabel("打开设置").click();
  await tab.getByRole("button",{name:"检查更新",exact:true}).click();
  await tab.getByText("打开所在文件夹",{exact:true}).waitFor({timeout:8000});
  const again=await call("download",release.version);
  assert.equal(again.id,one.id);assert.ok(again.done);
  assert.equal(fs.readdirSync(files).length,1);
  console.log("通过 GitHub 官方 ZIP 校验，真实并发与重开使用同一份文件",done.fileSize,digest);
  // 重开同一临时资料目录，仅改变测试副本的版本号，模拟新版已加载。
  await ctx.close();
  config.version=release.version;
  fs.writeFileSync(manifest,JSON.stringify(config));
  ctx=await launch();
  const after=await ctx.newPage();
  after.setDefaultTimeout(8000);
  await after.goto("chrome-extension://"+new URL(sw.url()).hostname+"/sidepanel.html");
  await after.getByLabel("打开设置").click();
  await after.getByRole("button",{name:"检查更新",exact:true}).click();
  await after.getByText("当前版本 "+release.version,{exact:true}).waitFor();
  assert.equal(await after.getByText("下载新版 ZIP",{exact:true}).count(),0);
  assert.ok(fs.existsSync(done.filename));
  assert.equal(fs.readdirSync(files).length,1);
  assert.equal(crypto.createHash("sha256").update(fs.readFileSync(done.filename)).digest("hex"),digest);
  console.log("通过模拟新版加载后安装包仍在、内容未变、同一版本只保留一个文件");
  // 仅移除本测试在隔离临时目录内生成的样本，用户目录不参与测试。
  fs.unlinkSync(done.filename);
})().catch(err=>{console.error(err.stack?.slice(0,590));process.exitCode=1;}).finally(async()=>{await ctx?.close();});
