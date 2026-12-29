// 只接受侧栏发起的显式操作。每种引擎独立使用一个本机端口，保留正在运行的传输。
import {hotHostName, probeHotHost, installingUpdate} from "./updates.mjs";

const operations = {
  pan: new Set(["status","detect","open","folder","close","stage","confirm","pause","resume",
    "startQR","pollQR","logout","submitCaptcha","refreshCaptcha","cancelCaptcha","reveal"]),
  engine: new Set(["status","probe","collection","start","cancel","retry","reveal","settings","upgrade","login","loginPoll","disconnect","clear"])
};
const sessions = new Map();
let publish = () => {};
export function watchDesktop(fn) { publish=fn; }
const busyStates = new Set(["pending","running","queued","downloading","processing","muxing","clipping","exporting"]);
export function desktopBusy() {
  let count=0;
  for (const entry of sessions.values()) count+=entry.active+entry.pending.size;
  return count;
}
export async function bridgeStatus(force=false) {
  const {available,reason,pan,engine,hostVersion}=await probeHotHost(force);
  return {available,reason,pan,engine,hostVersion};
}
const message = "无法连接本机组件，请检查即影和更新助手是否已安装。";
function connect(kind, installId, onIdle) {
  const port = chrome.runtime.connectNative(hotHostName);
  const entry = {port,active:0,pending:new Map(),lastUsed:Date.now()};
  let closed=false, timer;
  function close(error) {
    if (closed) return;
    closed = true;
    clearTimeout(timer);
    if (sessions.get(kind)===entry) sessions.delete(kind);
    for (const item of entry.pending.values()) {
      clearTimeout(item.timeout);
      item.reject(Error(error || message));
    }
    entry.pending.clear();
    try { port.disconnect(); } catch {}
    onIdle();
  }
  const monitor = () => {
    clearTimeout(timer);
    if (closed) return;
    timer=setTimeout(async()=>{
      if (closed) return;
      if (entry.pending.size) return monitor();
      if (entry.active) {
        try { await request({op:"status"},true); } catch { monitor(); }
      } else if (Date.now()-entry.lastUsed>120000) close();
      else monitor();
    },entry.active?2000:30000);
  };
  port.onMessage.addListener(msg=>{
    const item=entry.pending.get(msg?.request);
    if (!item) return;
    clearTimeout(item.timeout);
    entry.pending.delete(msg.request);
    const previous=entry.active;
    if (msg.ok) {
      if (Array.isArray(msg.data?.tasks)) {
        entry.active=msg.data.tasks.filter(t=>busyStates.has(t.status)).length;
        Promise.resolve(publish(kind,msg.data.tasks)).catch(()=>{});
      }
      else if (msg.data?.started) entry.active++;
      item.resolve(msg.data);
    } else item.reject(Error(msg.error || "本机操作未完成，请重试。"));
    if (!entry.active && (previous || item.op!=="status")) onIdle();
    monitor();
  });
  port.onDisconnect.addListener(()=>{void chrome.runtime.lastError;close();});
  function request(data,internal=false) {
    if (closed) throw Error(message);
    if (entry.pending.size>=12) throw Error("请求较多，请稍候。");
    if (!internal) entry.lastUsed=Date.now();
    const id = crypto.randomUUID();
    return new Promise((resolve,reject)=>{
      const timeout = setTimeout(()=>close("组件未及时响应，请重新打开工作区并核对任务。"),kind==="engine"?180000:100000);
      entry.pending.set(id,{timeout,resolve,reject,op:data.op});
      try {port.postMessage({action:kind,installId,op:data.op,args:data.args||{},request:id});}
      catch {close();}
    });
  }
  entry.request=request;
  sessions.set(kind,entry);
  return entry;
}

export async function desktopCommand(kind, data, onIdle) {
  if (!Object.hasOwn(operations,kind) || !operations[kind].has(data?.op)) throw Error("不支持的本机操作。");
  if (installingUpdate()) throw Error("正在安装更新，请稍后再试。");
  let entry=sessions.get(kind);
  if (!entry) {
    const host=await probeHotHost();
    if (!host.available) throw Error(host.reason || message);
    if (!host[kind]) throw Error("未找到相应组件，请安装即影 Windows 桌面版。");
    if (installingUpdate()) throw Error("正在安装更新，请稍后再试。");
    entry=sessions.get(kind)||connect(kind,host.installId,onIdle);
  }
  return entry.request(data);
}
