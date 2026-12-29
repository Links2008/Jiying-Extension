import {test} from "node:test";
import assert from "node:assert/strict";
import {mediaKey,existingTask,localFile,reserveTask,forgetFile} from "../extension/download-files.mjs";
const release={version:"0.4.24",notes:["测试"],sha256:"a".repeat(64)};
const local={release},files=new Map();
let count=0,resumed=0,pausedCount=0,cancelled=0,badgeText="",failNextResume=false,noopNextResume=false,downloadDelay=null;
globalThis.chrome={
  runtime:{id:"jiying",getManifest:()=>({version:"0.4.23"})},
  action:{
    async setBadgeText({text}){badgeText=text;},
    async setBadgeBackgroundColor(){},
    async setBadgeTextColor(){},
    async setTitle(){}
  },
  storage:{local:{
    async get(keys){return Object.fromEntries(keys.map(k=>[k,local[k]]));},
    async set(patch){Object.assign(local,patch);},
    async remove(keys){for(const k of keys)delete local[k];}
  }},
  downloads:{
    async search(q){return [...files.values()].filter(f=>q.id!=null?f.id===q.id:f.url===q.url);},
    async download(opts){
      assert.equal(opts.conflictAction,"prompt");
      if(downloadDelay){const p=downloadDelay;downloadDelay=null;await p;}
      const id=++count;
      files.set(id,{id,filename:opts.filename,state:"in_progress",paused:false,canResume:true,url:opts.url});
      return id;
    },
    async pause(id){pausedCount++;Object.assign(files.get(id),{paused:true,canResume:true});},
    async resume(id){
      if(failNextResume){failNextResume=false;throw Error("无法续传");}
      if(noopNextResume){noopNextResume=false;resumed++;return;}
      resumed++;Object.assign(files.get(id),{paused:false,state:"in_progress"});
    },
    async cancel(id){cancelled++;const item=files.get(id);if(item)Object.assign(item,{state:"interrupted",error:"USER_CANCELED"});}
  }
};
const {updateCommand,syncUpdateBadge}=await import("../extension/updates.mjs");
const download=()=>updateCommand("download",release,async()=>0);

test("不同地址的同集同画质可识别，不混淆不同分集、画质、片段、媒体类型和同名直链",()=>{
  const old={title:"测试",width:3840,height:2160,parameters:{source:"bilibili",pair:{video:"https://a.bilivideo.com/33-1-30120.m4s"}}};
  const recent={...old,parameters:{source:"bilibili",cid:33}};
  assert.equal(mediaKey(old),mediaKey(recent));
  for(const patch of [{height:1080},{parameters:{...recent.parameters,cid:44}},{mediaType:"audio"},
    {parameters:{...recent.parameters,clip:{start:1,end:20}}}])assert.notEqual(mediaKey(old),mediaKey({...recent,...patch}));
  const a={title:"测试",url:"https://example.org/video.mp4?v=2"};
  assert.notEqual(mediaKey(a),mediaKey({...a,url:a.url+"1"}));
  assert.equal(mediaKey({...a,url:"https://video.twimg.com/ext_tw_video/12/pu/vid/100x90/abc.mp4?tag=4"}),
    mediaKey({...a,url:"https://video.twimg.com/ext_tw_video/12/pu/vid/100x90/abc.mp4?tag=5"}));
});
test("只提醒本机存在的已完成文件，不把移走、历史已清、其它扩展的记录当作文件",async()=>{
  const old={status:"completed",id:"old",downloadId:88,url:"https://example.org/video.mp4"};
  const next={...old,id:"next"};
  const file={id:88,filename:"D:\\即影\\测试.mp4",state:"complete",fileSize:1024,exists:true};
  files.set(88,file);
  assert.equal((await existingTask(next,[old])).name,"测试.mp4");
  assert.equal(await existingTask(next,[{...old,id:"next"}]),null);
  file.exists=false;
  assert.equal(await existingTask(next,[old]),null);
  assert.equal((await localFile(old)).state,"missing");
  file.exists=true;file.byExtensionId="other";
  assert.equal(await existingTask(next,[old]),null);
  files.delete(88);forgetFile(88);
  assert.equal((await localFile(old)).state,"unknown");
});
test("并发提交同一任务只会入队一次，明确选择另存时可继续",async()=>{
  const items=[];
  const push=(id,allow)=>reserveTask({id,url:"https://example.com/1.mp4",status:"queued"},allow,async()=>[...items],async task=>items.push(task));
  const results=await Promise.all([push("a"),push("b")]);
  assert.equal(items.length,1);assert.ok(results[1].duplicate.active);
  Object.assign(items[0],{status:"completed",downloadId:98});
  files.set(98,{id:98,state:"complete",exists:true,fileSize:200,filename:"D:\\a.mp4"});
  assert.equal((await push("c")).duplicate.id,"a");
  assert.equal(await push("d","a"),null);assert.equal(items.length,2);
});
test("更新包并发合并，重开设置复用已完成包，丢失后允许重新获取，校验值变化不能复用",async()=>{
  const [a,b]=await Promise.all([download(),download()]);
  assert.equal(count,1);assert.equal(a.id,b.id);
  const f=files.get(a.id);
  assert.equal((await download()).id,a.id);
  Object.assign(f,{state:"interrupted",canResume:true});
  assert.equal((await download()).id,a.id);assert.equal(resumed,1);
  Object.assign(f,{state:"complete",exists:true,fileSize:4096});
  assert.equal((await updateCommand("read")).savedZip.done,true);
  assert.equal((await download()).id,a.id);assert.equal(count,1);
  f.exists=false;
  assert.equal((await updateCommand("read")).savedZip,null);
  assert.notEqual((await download()).id,a.id);assert.equal(count,2);
  local.release={...release,sha256:"b".repeat(64)};
  // 同 URL 存在更早的旧下载记录时，校验值变化后也不能复用任何旧记录。
  files.set(99,{id:99,filename:"Jiying-Extension-0.4.24.zip",state:"complete",exists:true,fileSize:4096,url:f.url});
  assert.equal((await updateCommand("read")).savedZip,null);
  assert.equal(badgeText,"新");
  assert.equal((await download()).id,3);
  const afterCancel=await updateCommand("cancel",local.release);
  assert.equal(cancelled,1);
  assert.equal(afterCancel.savedZip,null);
  assert.equal(afterCancel.zipStatus,"cancelled");
  await updateCommand("skip",local.release);
  assert.equal(badgeText,"");
});

test("更新包暂停、续传失败回退重下、中断与删文件状态识别、并发取消竞态与角标唤醒恢复",async()=>{
  await updateCommand("restore",local.release);
  assert.equal(badgeText,"新");
  // 开始新下载并测试暂停 -> 恢复
  const started=await updateCommand("download",local.release,async()=>0);
  const pausedState=await updateCommand("pause",local.release);
  assert.equal(pausedCount,1);
  assert.equal(pausedState.savedZip.paused,true);
  const resumedZip=await updateCommand("download",local.release,async()=>0);
  assert.equal(resumedZip.id,started.id);
  assert.equal(resumedZip.paused,false);
  // 网络中断且不可续传时准确透出 interrupted 状态和错误码
  const activeFile=files.get(started.id);
  Object.assign(activeFile,{state:"interrupted",error:"NETWORK_FAILED",canResume:false});
  const broken=await updateCommand("read");
  assert.equal(broken.savedZip,null);
  assert.equal(broken.zipStatus,"interrupted");
  assert.equal(broken.zipError,"NETWORK_FAILED");
  assert.equal(broken.zipCanResume,false);
  // 可续传但 chrome.downloads.resume 失败时自动回退发起全新下载
  Object.assign(activeFile,{canResume:true});
  failNextResume=true;
  const fresh=await updateCommand("download",local.release,async()=>0);
  assert.notEqual(fresh.id,started.id);
  // Edge/Chromium 中对 interrupted 项调用 resume 静默返回但状态未恢复时，同样自动回退发起全新下载
  Object.assign(files.get(fresh.id),{state:"interrupted",error:"SERVER_CONTENT_LENGTH_MISMATCH",canResume:true,paused:false});
  noopNextResume=true;
  const freshAfterNoop=await updateCommand("download",local.release,async()=>0);
  assert.notEqual(freshAfterNoop.id,fresh.id);
  // 完成包被从磁盘删除时标记 missing
  Object.assign(files.get(freshAfterNoop.id),{state:"complete",exists:false,fileSize:8192});
  const missing=await updateCommand("read");
  assert.equal(missing.savedZip,null);
  assert.equal(missing.zipStatus,"missing");
  // 下载尚未返回编号时触发取消，不会遗留孤儿下载
  let releaseDownload;
  downloadDelay=new Promise(resolve=>{releaseDownload=resolve;});
  const pending=updateCommand("download",local.release,async()=>0);
  const cancelling=updateCommand("cancel",local.release);
  releaseDownload();
  await assert.rejects(pending,/取消/);
  const cancelledState=await cancelling;
  assert.equal(cancelledState.savedZip,null);
  assert.equal(cancelledState.zipStatus,"cancelled");
  // 24 小时稍后提醒过期后，后台唤醒 syncUpdateBadge 自动恢复角标
  await updateCommand("later",local.release);
  assert.equal(badgeText,"");
  local.reminder={version:local.release.version,until:Date.now()-1000};
  const synced=await syncUpdateBadge();
  assert.equal(synced.badge,true);
  assert.equal(badgeText,"新");
});

test("本地热更新支持宿主探测、活跃任务拦截、进度回传、重启标记与空闲自动开关", async () => {
  const events = [];
  let reloaded = false;
  const origFetch = globalThis.fetch;
  const origGetURL = globalThis.chrome.runtime.getURL;
  const installId = "a".repeat(32);
  globalThis.chrome.runtime.getURL = path => "chrome-extension://jiying/" + path;
  globalThis.fetch = async url => ({ ok: true, json: async () => ({ installId }) });
  const origConnect = globalThis.chrome.runtime.connectNative;
  const origReload = globalThis.chrome.runtime.reload;
  const origSend = globalThis.chrome.runtime.sendMessage;
  globalThis.chrome.runtime.sendMessage = async msg => { events.push(msg); };
  globalThis.chrome.runtime.reload = () => { reloaded = true; };
  globalThis.chrome.runtime.connectNative = name => {
    assert.equal(name, "com.jiying.extension_updater");
    const msgListeners = [];
    const discListeners = [];
    return {
      onMessage: { addListener: fn => msgListeners.push(fn) },
      onDisconnect: { addListener: fn => discListeners.push(fn) },
      disconnect() {},
      postMessage(payload) {
        queueMicrotask(() => {
          if (payload.action === "ping") {
            msgListeners.forEach(fn => fn({ type: "done", ok: true, hostVersion: "2.0.0", installedVersion:"0.4.23", installId }));
          } else if (payload.action === "prepare") {
            msgListeners.forEach(fn => fn({ type: "progress", stage: "download", percent: 50, bytesReceived: 500, totalBytes: 1000, speed: 204800 }));
            msgListeners.forEach(fn => fn({ type: "ready", version: payload.version, nonce: "b".repeat(32) }));
          } else if (payload.action === "commit") {
            assert.equal(payload.nonce, "b".repeat(32));
            msgListeners.forEach(fn => fn({ type: "done", ok: true, version: "0.4.25", files: 39 }));
          }
        });
      }
    };
  };
  try {
    local.skip = "";
    local.reminder = null;
    local.release = { version: "0.4.25", notes: ["热更新测试"], sha256: "c".repeat(64) };
    const status = await updateCommand("hot-status", {}, async () => 0);
    assert.equal(status.hotHost.available, true);
    assert.equal(status.hotHost.hostVersion, "2.0.0");

    await assert.rejects(
      updateCommand("hot-update", { version: "0.4.25" }, async () => 1),
      /请先完成或取消队列中的任务/
    );

    const applied = await updateCommand("hot-update", { version: "0.4.25" }, async () => 0);
    assert.equal(applied.ok, true);
    assert.equal(applied.restarting, true);
    assert.equal(local.justUpdated.to, "0.4.25");
    assert.ok(events.some(e => e.action === "hot-update-progress" && e.data?.percent === 50));
    assert.ok(events.some(e => e.action === "hot-update-progress" && e.data?.stage === "restarting"));
    await new Promise(resolve=>setTimeout(resolve,330));
    assert.equal(reloaded, true);

    const on = await updateCommand("auto-hot", { enabled: true }, async () => 1);
    assert.equal(on.autoHotUpdate, true);
    const off = await updateCommand("auto-hot", { enabled: false }, async () => 0);
    assert.equal(off.autoHotUpdate, false);
    await updateCommand("dismiss-updated", {}, async () => 0);
    assert.equal(local.justUpdated, undefined);
  } finally {
    globalThis.fetch = origFetch;
    globalThis.chrome.runtime.getURL = origGetURL;
    globalThis.chrome.runtime.connectNative = origConnect;
    globalThis.chrome.runtime.reload = origReload;
    globalThis.chrome.runtime.sendMessage = origSend;
  }
});
