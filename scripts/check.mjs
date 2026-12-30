// npm test 面向每次提交，npm run test:release 在 Windows 的隔离目录回归实际 ZIP。
import {spawnSync} from "node:child_process";
import {existsSync,readFileSync,readdirSync,mkdtempSync,mkdirSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {tmpdir} from "node:os";
import {join,resolve} from "node:path";
import assert from "node:assert/strict";

const dir=fileURLToPath(new URL("../",import.meta.url));
process.chdir(dir);
const win=process.platform==="win32";
const node=process.execPath;
const python=process.env.PYTHON || (win?"py":"python3");
const pyArgs=!process.env.PYTHON && win?["-3"]:[];
const env={...process.env,PYTHONUTF8:"1"};
for(const key of ["LIVE","LIVE_BILI","LIVE_COMPONENTS","FROM_VERSION","STARTUP_HOT","AUTO_HOT","TOOLBAR_HOT","BUSY_HOT","FAST_HOT","LEGACY_EXTENSION","TEST_EXTENSION","TEST_UPDATER"])delete env[key];
const run=(command,args,custom={},input)=>{
  const result=spawnSync(command,args,{env:{...env,...custom},windowsHide:true,input,
    stdio:input?["pipe","inherit","inherit"]:"inherit"});
  if(result.error)throw result.error;
  if(result.status!==0)throw Error("检查失败 "+args.slice(0,3).join(" ")+" ("+(result.status??result.signal)+")");
};
const digest=path=>createHash("sha256").update(readFileSync(path)).digest("hex");
const flags=new Set(process.argv.slice(2));
const manifest=JSON.parse(readFileSync("extension/manifest.json","utf8"));
const {version}=manifest;
const name="Jiying-Extension-"+version+".zip";
const archive=resolve("dist",name);
const feed="updates/extension.json";
const previous=digest(feed);
const start=Date.now();
console.log("检查源码与媒体构建产物",version);
for(const directory of ["extension","tests","scripts","src"]) {
  for(const path of readdirSync(directory,{recursive:true}).filter(p=>/\.[cm]?js$/.test(p))){
    const file=join(directory,path);
    if(path.endsWith(".cjs"))run(node,["--check",file]);
    else run(node,["--input-type=module","--check"],{},readFileSync(file));
  }
}
if(win)run("powershell.exe",["-NoProfile","-NonInteractive","-Command",
  "$ErrorActionPreference='Stop'; Get-ChildItem -LiteralPath updater -Filter '*.ps1' | ForEach-Object { $e=$null; $null=[Management.Automation.Language.Parser]::ParseFile($_.FullName,[ref]$null,[ref]$e); if($e){ throw $e[0] } }"]);
run(node,["scripts/build-clip.cjs","--check"]);
run(node,["--test",...readdirSync("tests").filter(p=>p.endsWith(".test.mjs")).sort().map(p=>join("tests",p))]);
const build=()=>run(python,[...pyArgs,"scripts/package.py"]);
build();
assert.equal(digest(feed),previous,"预打包不能改变正式源");
if(!manifest.version_name?.includes("测试版")){
  const sha=digest(archive);
  assert.equal(JSON.parse(readFileSync("dist/extension-"+version+".json","utf8")).sha256,sha);
  assert.equal(readFileSync(archive+".sha256","utf8"),sha+"  "+name+"\n");
  build();
  assert.equal(digest(archive),sha,"在同一环境下重新打包的校验必须一致");
}
if(flags.has("--browser")){
  if(manifest.version_name?.includes("测试版"))throw Error("正式包回归需要稳定版本。");
  for(const key of ["CHROME","FFMPEG","FFPROBE"]){
    if(!process.env[key] || !existsSync(process.env[key]))throw Error("请设置 "+key+" 的完整文件路径。");
  }
  const base=resolve(env.JIYING_QA||tmpdir());
  mkdirSync(base,{recursive:true});
  const qa=mkdtempSync(join(base,"jy-release-"));
  const extracted=join(qa,"package");
  console.log("回归候选包",archive,qa);
  run(python,[...pyArgs,"-m","zipfile","-e",archive,extracted]);
  Object.assign(env,{TEST_EXTENSION:join(extracted,"即影插件"),TEST_UPDATER:extracted,JIYING_QA:qa,AUDIO_FIXTURE:"1"});
  const series=[
    ["panel-motion"],["batch-panel"],["batch-background"],["tools-collections"],["queue-files"],
    ["updates-panel"],["studio"],["current-page"],["weibo-save"],["bili-tracks"],["browser"],["speed"]
  ];
  if(win) {
    series.push(["components-panel"],["hot-update"],["hot-update",{AUTO_HOT:"1",FAST_HOT:"1"}]);
    if(flags.has("--toolbar")){
      series.push(["hot-update",{STARTUP_HOT:"1",FAST_HOT:"1"}],
        ["hot-update",{TOOLBAR_HOT:"1",FAST_HOT:"1"}],
        ["hot-update",{TOOLBAR_HOT:"1",BUSY_HOT:"1",FAST_HOT:"1"}]);
    }
    if(flags.has("--desktop")) series.push(["native-components"],["native-media"],["components-panel",{LIVE_COMPONENTS:"1"}]);
    if(process.env.LEGACY_EXTENSION)series.push(["hot-update",{LEGACY_EXTENSION:process.env.LEGACY_EXTENSION,FAST_HOT:"1"}]);
  } else if(flags.has("--desktop")||flags.has("--toolbar")) throw Error("本机助手回归需在 Windows 运行。");
  const stamp=digest(archive);
  for(const [suite,options={}] of series){
    console.log("\n▶",suite,Object.keys(options).join(" "),new Date().toISOString());
    run(node,["tests/"+suite+".cjs"],options);
  }
  build();
  assert.equal(digest(archive),stamp,"验收期间源码或资源发生变动，请重新运行");
  assert.equal(digest(feed),previous);
  console.log("完整通过",series.length,"组 ZIP 回归",stamp);
}
console.log("检查结束",Math.round((Date.now()-start)/1000),"秒");
