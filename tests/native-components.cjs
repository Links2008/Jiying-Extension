/* 在随机临时目录连接真实浏览器助手，只做离线识别、空账号和参数边界验证。 */
const {spawn}=require("node:child_process");
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto");
const assert=require("node:assert/strict");
const root=process.env.TEST_UPDATER || path.resolve("updater");
const source=process.env.TEST_EXTENSION || path.resolve("extension");

function setup(name="native-") {
  const directory=fs.mkdtempSync(path.join(process.env.JIYING_QA || os.tmpdir(),name));
  const helper=path.join(directory,"helper"),extension=path.join(directory,"extension");
  fs.mkdirSync(helper);
  // 部分 Windows Node 版本在同卷中文源路径调用 cpSync 时会直接退出。
  for(const name of fs.readdirSync(source,{recursive:true})){
    const file=path.join(source,name);
    if(name==="jiying-install.json" || !fs.lstatSync(file).isFile())continue;
    const target=path.join(extension,name);
    fs.mkdirSync(path.dirname(target),{recursive:true});
    const bytes=fs.readFileSync(file);
    fs.writeFileSync(target,bytes);
    assert.ok(bytes.equals(fs.readFileSync(target)),name);
  }
  const installId=crypto.randomBytes(16).toString("hex");
  const save=(file,obj)=>fs.writeFileSync(file,JSON.stringify(obj));
  save(path.join(extension,"jiying-install.json"),{installId});
  save(path.join(helper,"config.json"),{installId,extensionDir:extension});
  for(const f of ["host.cmd","host.ps1","desktop.ps1"])fs.copyFileSync(path.join(root,f),path.join(helper,f));
  const file=path.join(helper,"desktop.ps1");
  const script=fs.readFileSync(file,"utf8")
    .replace("([Environment]::GetFolderPath('UserProfile'))","$PSScriptRoot")
    .replace("Local\\JiyingExtension_","Local\\JiyingExtension_test_"+installId+"_");
  assert.ok(script.includes("Join-Path $PSScriptRoot 'Downloads\\即影'"));
  fs.writeFileSync(file,script);
  return {directory,helper,extension,installId};
}
function client(fixture,action="pan") {
  let bytes=Buffer.alloc(0),errors="",pending;
  const host=spawn("powershell.exe",["-NoProfile","-NonInteractive","-ExecutionPolicy","Bypass","-File",path.join(fixture.helper,"host.ps1")],{windowsHide:true});
  host.stderr.on("data",data=>errors+=data);
  host.stdout.on("data",data=>{
    bytes=Buffer.concat([bytes,data]);
    if (bytes.length>=4 && bytes.readUInt32LE(0)>1048576) {
      clearTimeout(pending.timer);
      pending.reject(Error("收到非协议数据，长度 "+bytes.length+" 开头 "+bytes.subarray(0,12).toString("hex")));
      pending=undefined;return;
    }
    if(bytes.length<4 || bytes.length<4+bytes.readUInt32LE(0))return;
    const frame=JSON.parse(bytes.subarray(4,4+bytes.readUInt32LE(0)).toString());
    bytes=bytes.subarray(4+bytes.readUInt32LE(0));
    if(process.env.TRACE_NATIVE)console.log(Date.now(),"返回",frame.ok);
    clearTimeout(pending.timer);
    if(!frame.ok)pending.reject(Error(frame.error));else pending.resolve(frame.data ?? frame);
    pending=undefined;
  });
  const ended=new Promise(resolve=>host.on("exit",code=>{
    if(pending){clearTimeout(pending.timer);pending.reject(Error("助手意外退出 "+errors.slice(0,350)));}
    resolve(code);
  }));
  function call(op,args={},extra={}) {
    return new Promise((resolve,reject)=>{
      if(process.env.TRACE_NATIVE)console.log(Date.now(),"开始",op);
      assert.equal(pending,undefined);
      const data=Buffer.from(JSON.stringify({action,op,args,installId:fixture.installId,request:crypto.randomUUID(),...extra}));
      const header=Buffer.alloc(4);header.writeUInt32LE(data.length);
      pending={resolve,reject,timer:setTimeout(()=>{host.kill();reject(Error("本机测试超时 "+op));},100000)};
      host.stdin.write(Buffer.concat([header,data]));
    });
  }
  return {call,close:async()=>{host.stdin.end();const exit=await ended;if(exit!==null)assert.equal(exit,0);}};
}
async function check() {
  const fixture=setup();
  console.log("隔离目录",fixture.directory);
  const {call,close}=client(fixture);
  try {
    const result=await call("ping",{},{action:"ping"});
    assert.equal(result.installId,fixture.installId);
    assert.equal(result.pan,true);
    await assert.rejects(call("status",{},{installId:"bad"}),/启用/);
    const state=await call("status");
    assert.deepEqual(state.tasks,[]);
    assert.equal(state.accounts.length,3);
    assert.ok(state.accounts.every(a=>!a.loggedIn && !a.loginId && !("uid" in a)));
    const links=await call("detect",{text:"https://pan.quark.cn/s/a12345678901 提取码: ABCD\nhttps://www.123pan.com/s/abcde\nhttps://pan.baidu.com/s/1aBcDefgHiJkmNOPqRstUvw?pwd=4321"});
    assert.deepEqual(links.links.map(l=>l.provider).sort(),["baidu","pan123","quark"]);
    assert.equal(JSON.stringify(links).includes("ABCD"),false);
    assert.ok(links.links.some(l=>l.hasCode));
    await assert.rejects(call("detect",{text:"https://pan.quark.cn.example.org/s/a12345678901"}),/未找到/);
    await assert.rejects(call("open",{key:"unknown"}),/重新识别/);
    await assert.rejects(call("confirm",{session:"",confirmation:""}),/会话/);
    await assert.rejects(call("startQR",{provider:"invalid"}),/未知网盘/);
    await assert.rejects(call("logout",{provider:"pan123"}),/确认/);
    await assert.rejects(call("addShareTasks",{}),/不支持/);
    assert.deepEqual((await call("status")).tasks,[]);
    console.log("通过 真实网盘组件启动、隔离账号、三种分享离线识别、敏感字段过滤、错误目录/账号/未确认请求拦截");
  } finally { await close(); }
}
module.exports={setup,client};
if(require.main===module)check().catch(err=>{console.error(err);process.exitCode=1;});
