import { test } from "node:test";
import assert from "node:assert/strict";
import { readHls, fetchPart, rangedDownload } from "../extension/transfer.mjs";

const local = {};
let submitted;
globalThis.chrome = {
  runtime:{getManifest:()=>({version:"0.4.16"})},
  storage:{local:{
    async get(keys){return Object.fromEntries(keys.map(k=>[k,local[k]]));},
    async set(changes){Object.assign(local,changes);},
    async remove(keys){for(const k of keys) delete local[k];}
  }},
  downloads:{async search(){return [];},async download(request){submitted=request;return 17;}}
};
const {newer,validateRelease,updateCommand,sessionUpdateCheck}=await import("../extension/updates.mjs");
const next={product:"Jiying-Extension",channel:"stable",version:"0.4.17",notes:["下一版"],sha256:"1".repeat(64)};
test("版本按数字比较，拒绝无效版本与错误产品",()=>{
  assert.ok(newer("0.4.16","0.4.9"));
  assert.ok(!newer("0.4.16.0","0.4.16"));
  assert.ok(!newer("0.4.15","0.4.16"));
  for(const version of ["0.4.01","0.4.70000","0.4.17/extra","0.4.17-beta"]) assert.throws(()=>validateRelease({...next,version}));
  assert.throws(()=>validateRelease({...next,product:"其他"}));
  assert.throws(()=>validateRelease({...next,sha256:"错误"}));
});
test("更新限频、手动检查、跳过、失败保留缓存、限制下载来源",async()=>{
  let count=0;
  globalThis.fetch=async(url,options)=>{
    assert.equal(url,"https://raw.githubusercontent.com/Links2008/Jiying-Extension/main/updates/extension.json");
    assert.equal(options.credentials,"omit");
    count++;return Response.json({...next,url:"https://example.invalid/x"});
  };
  const [a,b]=await Promise.all([updateCommand("daily"),updateCommand("daily")]);
  assert.ok(a.badge&&b.badge);
  await updateCommand("daily");
  assert.equal(count,1);
  assert.equal((await updateCommand("skip",next)).badge,false);
  await updateCommand("auto",{enabled:false});
  local.lastTry=0;
  await updateCommand("daily");
  assert.equal(count,1);
  await updateCommand("check");
  assert.equal(count,2);
  await assert.rejects(updateCommand("download",next,()=>1));
  assert.equal(submitted,undefined);
  await updateCommand("download",next,()=>0);
  assert.equal(submitted.url,"https://github.com/Links2008/Jiying-Extension/releases/download/v0.4.17/Jiying-Extension-0.4.17.zip");
  globalThis.fetch=async()=>new Response("<html>错误</html>");
  const failed=await updateCommand("check");
  assert.ok(failed.offline&&failed.skipped);
  globalThis.fetch=async()=>Response.json({...next,version:"0.4.18"});
  assert.ok((await updateCommand("check")).badge);
});
test("离线失败细分超时、HTTP 状态码、网络异常和清单异常，手动检查不被限频吞掉",async()=>{
  // 验证安全请求参数（禁凭据、禁缓存、禁重定向）
  globalThis.fetch=async(url,options)=>{
    assert.equal(options.credentials,"omit");
    assert.equal(options.cache,"no-store");
    assert.equal(options.referrerPolicy,"no-referrer");
    assert.equal(options.redirect,"error");
    const err=new Error("aborted");err.name="TimeoutError";throw err;
  };
  const timedOut=await updateCommand("check");
  assert.equal(timedOut.offline,true);
  assert.equal(timedOut.offlineCode,"timeout");
  assert.match(timedOut.offlineReason,/超时/);
  assert.equal(timedOut.release.version,"0.4.18");

  globalThis.fetch=async()=>new Response("busy",{status:503});
  const httpErr=await updateCommand("check");
  assert.equal(httpErr.offline,true);
  assert.equal(httpErr.offlineCode,"http");
  assert.match(httpErr.offlineReason,/503/);

  globalThis.fetch=async()=>{throw new TypeError("Failed to fetch");};
  const netErr=await updateCommand("check");
  assert.equal(netErr.offline,true);
  assert.equal(netErr.offlineCode,"network");
  assert.match(netErr.offlineReason,/网络|连接/);

  globalThis.fetch=async()=>new Response("x".repeat(17000),{headers:{"content-length":"17000"}});
  const invalidErr=await updateCommand("check");
  assert.equal(invalidErr.offline,true);
  assert.equal(invalidErr.offlineCode,"invalid");

  // 关闭自动检查时，并发 daily + 手动 check 不会让手动检查被限频吞掉
  await updateCommand("auto",{enabled:false});
  let fetches=0;
  globalThis.fetch=async()=>{
    fetches++;
    return Response.json({...next,version:"0.4.16"});
  };
  const [,manualResult]=await Promise.all([updateCommand("daily"),updateCommand("check")]);
  assert.equal(fetches,1);
  assert.equal(manualResult.offline,false);
  assert.equal(manualResult.release,null);
  assert.equal(manualResult.badge,false);
  assert.ok(manualResult.lastCheck>0);
});
test("不重试永久错误、超长内容和文件标识变化",async()=>{
  let count=0;
  const signal=new AbortController().signal;
  globalThis.fetch=async()=>{count++;return new Response("",{status:403});};
  await assert.rejects(readHls("http://localhost/a",2,signal),/403/);
  globalThis.fetch=async()=>{count++;return new Response("too large");};
  await assert.rejects(readHls("http://localhost/a",2,signal),/超过/);
  globalThis.fetch=async()=>{count++;return new Response("ok",{status:206,headers:{etag:'"new"',"content-range":"bytes 0-1/2"}});};
  await assert.rejects(fetchPart("",{signal,limit:2,range:{start:0,end:1,size:2,resolvedUrl:"",tag:{name:"etag",value:'"old"'}}}),/版本/);
  assert.equal(count,3);
});
test("短读后补试不重复统计字节，用户取消立即退出",async()=>{
  let count=0,total=0;
  globalThis.fetch=async()=>new Response(++count===1?"ab":"abcd",{headers:{"content-length":"4"}});
  const bytes=await readHls("",6,new AbortController().signal,n=>total+=n);
  assert.equal(total,4);assert.equal(bytes.length,4);assert.equal(count,2);
  const cancel=new AbortController();
  globalThis.fetch=async()=>{count++;return new Response(null,{status:503});};
  setTimeout(()=>cancel.abort(),20);
  await assert.rejects(readHls("",5,cancel.signal),{name:"AbortError"});
  assert.equal(count,3);
});
test("持续失败最多三次，不写出半成品",async()=>{
  let count=0,aborted=false;
  globalThis.fetch=async()=>{count++;return new Response(null,{status:502});};
  const mock={createWritable:async()=>({abort:async()=>{aborted=true;},close:async()=>assert.fail("不应提交")})};
  await assert.rejects(rangedDownload(mock,"",{size:4,tag:{value:'"1"'}},1,new AbortController().signal,()=>{}),/502/);
  assert.equal(count,3);assert.ok(aborted);
});

test("启动与后台就绪并发只检查一次，休眠复用标记，重开浏览器允许再次判断",async()=>{
  let calls=0;
  const state={};
  const session={
    async get(name){return {[name]:state[name]};},
    async set(patch){Object.assign(state,patch);}
  };
  const check=async()=>{calls++;await Promise.resolve();};
  const launch=sessionUpdateCheck(check,session);
  await Promise.all([launch(),launch(),launch()]);
  await launch();
  assert.equal(calls,1);
  assert.equal(state.updateSessionChecked,true);
  await sessionUpdateCheck(check,session)();
  assert.equal(calls,1);
  delete state.updateSessionChecked;
  await sessionUpdateCheck(check,session)();
  assert.equal(calls,2);
});
test("启动检查异常时不留下成功标记，允许后续唤醒补查",async()=>{
  let calls=0;
  const state={};
  const session={async get(){return state;},async set(data){Object.assign(state,data);}};
  const launch=sessionUpdateCheck(async()=>{
    if(++calls===1)throw Error("临时失败");
  },session);
  await assert.rejects(launch(),/临时失败/);
  assert.equal(state.updateSessionChecked,undefined);
  await Promise.all([launch(),launch()]);
  assert.equal(calls,2);
  assert.equal(state.updateSessionChecked,true);
});
