export const feed = "https://raw.githubusercontent.com/Links2008/Jiying-Extension/main/updates/extension.json";
export const releases = "https://github.com/Links2008/Jiying-Extension/releases";
export const hotHostName = "com.jiying.extension_updater";
const day = 86_400_000;
const storage = chrome.storage.local;
const current = chrome.runtime.getManifest().version;
const keys = [
  "autoCheck",
  "autoHotUpdate",
  "autoPrefetch",
  "toolbarUpdate",
  "prefetchFailure",
  "justUpdated",
  "scheduledHot",
  "hotFailure",
  "lastCheck",
  "lastTry",
  "release",
  "skip",
  "reminder",
  "offline",
  "offlineReason",
  "offlineCode"
];

let checking = null;
let checkingManual = false;
const pendingZips = new Map();
const cancelledDownloads = new Set();
let mutationQueue = Promise.resolve();
let hotHostCache = { available: false, checkedAt: 0, hostVersion: "", extensionDir: "" };
let hotState = { stage: "", version: "", percent: 0, bytesReceived: 0, totalBytes: 0, speed: 0, error: "" };
let hotUpdating = null;
let prefetching = null;
export const installingUpdate = () => !!hotUpdating || hotState.stage === "restarting";

function broadcastHotState() {
  try {
    chrome.runtime?.sendMessage?.({ target: "panel", action: "hot-update-progress", data: { ...hotState } })?.catch?.(() => {});
  } catch { /* 无监听侧栏时静默忽略。 */ }
}

function setHotState(patch) {
  hotState = { ...hotState, ...patch };
  broadcastHotState();
}

const unavailable = reason => ({ available: false, checkedAt: Date.now(), reason, hostVersion: "" });
let probing;
// 只有浏览器实际加载的副本与本机登记目录拥有相同标记时才能原地升级。
async function identifyHost(msg) {
  if (!msg?.ok || !/^[a-f0-9]{32}$/.test(msg.installId || "") || !msg.installedVersion) {
    return unavailable(msg?.error || "请双击安装包里的「启用一键热更新.cmd」启用新版助手。");
  }
  let marker;
  try {
    const rsp = await fetch(chrome.runtime.getURL("jiying-install.json"), { cache: "no-store" });
    if (rsp.ok) marker = await rsp.json();
  } catch { /* 未注册的副本没有安装标记。 */ }
  if (!marker || marker.installId !== msg.installId)
    return unavailable("本机助手登记了另一份插件，请在当前目录重新启用。");
  return { available: true, checkedAt: Date.now(), installId: marker.installId, hostVersion: msg.hostVersion,
    installedVersion: msg.installedVersion, prefetch: msg.prefetch === true, cachedDigest: msg.cachedDigest, pan: msg.pan === true, engine: msg.engine === true };
}

export async function probeHotHost(force = false) {
  if (!chrome.runtime?.connectNative) return (hotHostCache = unavailable(""));
  if (!force && hotHostCache.checkedAt && Date.now() - hotHostCache.checkedAt < 30000) return hotHostCache;
  if (probing) return probing;
  probing = new Promise(resolve => {
    let settled = false, port;
    const finish = info => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { port?.disconnect(); } catch {}
      hotHostCache = info;
      resolve(info);
      syncUpdateBadge().catch(() => {});
    };
    const timer = setTimeout(() => finish(unavailable("本机助手响应超时，请重新检测。")), 8000);
    try {
      port = chrome.runtime.connectNative(hotHostName);
      port.onMessage.addListener(msg => identifyHost(msg).then(finish, () => finish(unavailable(""))));
      port.onDisconnect.addListener(() => {
        void chrome.runtime.lastError;
        finish(unavailable("请在解压后的安装包中双击「启用一键热更新.cmd」，仅需一次。"));
      });
      port.postMessage({ action: "ping" });
    } catch { finish(unavailable("当前浏览器暂不支持本机助手。")); }
  }).finally(() => { probing = null; });
  return probing;
}

// 提前拉取的包只能进入助手的专用缓存。安装仍需重新核对发布清单、摘要和活动任务。
function fetchInBackground(release, host) {
  return new Promise((resolve, reject) => {
    let port, settled = false;
    function finish(error) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { port?.disconnect(); } catch {}
      if (error) reject(Error(error));
      else resolve();
    }
    const timer = setTimeout(() => finish("预下载超时。"), 150000);
    try {
      port = chrome.runtime.connectNative(hotHostName);
      port.onMessage.addListener(msg => {
        if (settled) return;
        if (msg?.type === "progress") {
          setHotState({ prefetchPercent: Number.isFinite(msg.percent) ? msg.percent : -1 });
        } else if (msg?.type === "done" && msg.ok && msg.cached && msg.version === release.version &&
            msg.sha256 === release.sha256) finish();
        else finish(msg?.error || "预下载未通过校验。");
      });
      port.onDisconnect.addListener(() => {
        void chrome.runtime.lastError;
        finish("更新助手连接中断。");
      });
      port.postMessage({ action: "prefetch", version: release.version, sha256: release.sha256,
        from: current, installId: host.installId });
    } catch (err) { finish(err.message); }
  });
}

export function maybePrefetch(state) {
  if (prefetching) return prefetching;
  if (!state?.auto || !state.autoPrefetch || state.offline || !state.badge || !state.release ||
      installingUpdate() || !chrome.runtime?.connectNative) return Promise.resolve();
  if (state.prefetchFailure && Date.now() - state.prefetchFailure.at < 3600000) return Promise.resolve();
  const { release } = state;
  prefetching = (async () => {
    const host = await probeHotHost();
    if (!host.available || !host.prefetch || host.installedVersion !== current || host.cachedDigest === release.sha256) return;
    const latest = buildBaseState(await storage.get(keys));
    if (!latest.auto || !latest.autoPrefetch || !latest.badge || latest.release?.sha256 !== release.sha256 ||
        latest.release.version !== release.version || latest.offline || installingUpdate()) return;
    setHotState({ prefetching: true, prefetchPercent: 0 });
    try {
      await fetchInBackground(release,host);
      if (hotHostCache.installId === host.installId) hotHostCache.cachedDigest = release.sha256;
      await storage.set({ prefetchFailure: null });
      chrome.runtime.sendMessage({target:"panel",action:"package-ready"}).catch(() => {});
    } catch (err) {
      await storage.set({ prefetchFailure: { version:release.version, sha256:release.sha256,
        at:Date.now(), error:err.message } });
    } finally { setHotState({ prefetching: false, prefetchPercent: 0 }); }
  })().finally(() => { prefetching = null; });
  return prefetching;
}

async function installRelease(release, activeCount, auto) {
  // 用户在预下载期间点击，只等待这一份包。预下载本身不阻塞任何传输。
  if (prefetching) await prefetching.catch(() => {});
  if (activeCount && await activeCount()) throw Error("请先完成或取消队列中的任务，再执行更新。");
  const host = await probeHotHost(true);
  if (!host.available) throw Error(host.reason || "没有检测到本机更新助手。");
  const verifyReady = async () => {
    const record = await storage.get(keys);
    const state = buildBaseState(record);
    if (state.release?.version !== release.version || state.release.sha256 !== release.sha256 ||
        (auto && (!state.badge || !(state.scheduled || (state.auto && state.autoHotUpdate)))))
      throw Error("版本或更新设置已变化，已停止安装。");
    if (activeCount && await activeCount()) throw Error("有任务正在处理，已停止安装。");
  };
  await verifyReady();
  let files = 0;
  if (host.installedVersion !== release.version) {
    if (host.installedVersion !== current) throw Error("浏览器与磁盘版本不同，请重新启动浏览器。");
    setHotState({ stage: "download", version: release.version, percent: 0, bytesReceived: 0, totalBytes: 0, speed: 0, error: "" });
    files = await new Promise((resolve, reject) => {
      let port, settled = false, committed = false;
      const finish = (error, result) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { port?.disconnect(); } catch {}
        if (error) reject(Error(error));
        else resolve(result);
      };
      const timer = setTimeout(() => finish("安装超时，请检查网络或文件占用后重试。"), 180000);
      try {
        port = chrome.runtime.connectNative(hotHostName);
        port.onMessage.addListener(async msg => {
          if (settled) return;
          try {
            if (msg?.type === "progress" && ["download", "verify", "apply"].includes(msg.stage)) {
              setHotState({ stage: msg.stage, percent: Number.isFinite(msg.percent) ? msg.percent : -1,
                bytesReceived: Number(msg.bytesReceived) || 0, totalBytes: Number(msg.totalBytes) || 0,
                speed: Number(msg.speed) || 0 });
            } else if (msg?.type === "ready" && msg.version === release.version && !committed &&
                /^[a-f0-9]{32}$/.test(msg.nonce)) {
              await verifyReady();
              if (settled) return;
              committed = true;
              port.postMessage({ action: "commit", nonce: msg.nonce });
            } else if (msg?.type === "done") {
              if (!msg.ok) finish(msg.error || "安装失败，请重试。");
              else if (!committed || msg.version !== release.version) finish("本机助手返回的版本不一致。");
              else finish(null, msg.files || 0);
            } else finish("本机助手响应异常，已停止更新。");
          } catch (err) { finish(err.message); }
        });
        port.onDisconnect.addListener(() => {
          void chrome.runtime.lastError;
          finish("更新助手连接中断，请重新检测。");
        });
        port.postMessage({ action: "prepare", version: release.version, sha256: release.sha256,
          from: current, installId: host.installId });
      } catch (err) { finish(err.message); }
    });
  }
  await storage.set({ justUpdated: { from: current, to: release.version, at: Date.now() },
    skip: "", reminder: null, scheduledHot: null, hotFailure: null, prefetchFailure: null }).catch(() => {});
  setHotState({ stage: "restarting", version: release.version, percent: 100, speed: 0, error: "" });
  setTimeout(() => chrome.runtime.reload(), 260);
  return { ok: true, version: release.version, restarting: true, files };
}

function beginInstall(release, activeCount, auto = false) {
  if (hotUpdating) return hotUpdating;
  if (hotState.stage === "restarting") return Promise.resolve({ ok: true, restarting: true });
  hotUpdating = installRelease(release, activeCount, auto).catch(async err => {
    setHotState({ stage: "", version: release.version, error: err.message, speed: 0 });
    if (auto) await storage.set({ hotFailure: { version: release.version, at: Date.now(), error: err.message } });
    await syncUpdateBadge().catch(() => {});
    throw err;
  }).finally(() => { hotUpdating = null; });
  return hotUpdating;
}


function serializeMutation(fn) {
  const run = mutationQueue.then(fn, fn);
  mutationQueue = run.catch(() => {});
  return run;
}

function packageInfo(release) {
  const filename = "Jiying-Extension-" + release.version + ".zip";
  return { filename, url: releases + "/download/v" + release.version + "/" + filename };
}

function releaseKey(release) {
  return release.version + "/" + release.sha256;
}

// 用官方发布地址查找本机下载，兼容旧版未记录编号的更新包。仅同名的文件不能作为更新包。
async function inspectPackage(release, resume = false) {
  const { filename, url } = packageInfo(release);
  const { updateZip } = await storage.get(["updateZip"]);
  const prior = updateZip?.version === release.version ? updateZip : null;
  // 同版本号的发布包校验值变化后，拒绝复用任何旧下载记录，避免安装旧包。
  if (prior && prior.sha256 && prior.sha256 !== release.sha256) {
    return { savedZip: null, zipStatus: "", zipError: "", zipCanResume: false };
  }
  // 主动取消后保留标记，避免回退复用更早的未知历史文件。
  if (prior && prior.id === -1) {
    return { savedZip: null, zipStatus: "cancelled", zipError: "", zipCanResume: false };
  }
  const rows = await chrome.downloads.search({ url, orderBy: ["-startTime"], limit: 50 });
  const valid = rows.filter(item => item.url === url);
  // 若已记录当前校验值对应的下载编号，优先匹配该记录，避免被更早的同 URL 历史文件劫持。
  const scoped = prior ? valid.filter(item => item.id === prior.id) : valid;
  const pool = scoped.length ? scoped : (prior ? [] : valid);
  const done = pool.find(item => item.state === "complete" && item.exists === true &&
    (item.fileSize > 0 || item.bytesReceived > 0) && /\.zip$/i.test(item.filename || ""));
  let file = done || pool.find(item => item.state === "in_progress");
  const interrupted = !file ? pool.find(item => item.id === prior?.id && item.state === "interrupted") : null;
  if (!file && resume && interrupted?.canResume) file = interrupted;
  if (!file) {
    const missing = prior
      ? pool.find(item => item.id === prior.id && item.state === "complete" && item.exists === false)
      : null;
    if (missing) {
      return { savedZip: null, zipStatus: "missing", zipError: "", zipCanResume: false };
    }
    if (interrupted) {
      if (interrupted.error === "USER_CANCELED") {
        return { savedZip: null, zipStatus: "cancelled", zipError: "USER_CANCELED", zipCanResume: false };
      }
      return {
        savedZip: null,
        zipStatus: "interrupted",
        zipError: interrupted.error || "",
        zipCanResume: !!interrupted.canResume
      };
    }
    if (prior && prior.id > 0) {
      return { savedZip: null, zipStatus: "missing", zipError: "", zipCanResume: false };
    }
    return { savedZip: null, zipStatus: "", zipError: "", zipCanResume: false };
  }
  let resumed = false;
  if (resume && (file.paused || file.state === "interrupted")) {
    const canControl = prior ? file.id === prior.id : file.state === "in_progress";
    if (canControl && file.canResume && chrome.downloads?.resume) {
      try {
        await chrome.downloads.resume(file.id);
        // Edge/Chromium 对 interrupted 项调用 resume 可能静默成功但状态仍停留在 interrupted，
        // 需立即复查下载项状态，未恢复为进行中或已完成时回退发起全新下载。
        if (file.state === "interrupted") {
          const [after] = await chrome.downloads.search({ id: file.id });
          if (!after || (after.state !== "in_progress" && after.state !== "complete")) {
            return {
              savedZip: null,
              zipStatus: "interrupted",
              zipError: after?.error || file.error || "",
              zipCanResume: false
            };
          }
          file = after;
        }
        resumed = true;
      } catch {
        // 中断记录已无法续传时返回空，让调用方发起全新下载。
        if (file.state === "interrupted") {
          return { savedZip: null, zipStatus: "interrupted", zipError: file.error || "", zipCanResume: false };
        }
      }
    } else if (file.state === "interrupted") {
      return { savedZip: null, zipStatus: "interrupted", zipError: file.error || "", zipCanResume: false };
    }
  }
  const isDone = !!done || (file.state === "complete" && file.exists === true);
  return {
    savedZip: {
      id: file.id,
      filename,
      version: release.version,
      sha256: release.sha256,
      done: isDone,
      reused: true,
      paused: !isDone && !!file.paused && !resumed,
      canResume: !!file.canResume,
      bytesReceived: file.bytesReceived || 0,
      totalBytes: file.totalBytes || file.fileSize || 0
    },
    zipStatus: "",
    zipError: "",
    zipCanResume: !!file.canResume
  };
}

async function findPackage(release, resume = false) {
  return (await inspectPackage(release, resume)).savedZip;
}

async function downloadPackage(release, activeCount, key) {
  const { version, sha256 } = release;
  if (await activeCount()) throw Error("请先完成或取消队列中的任务，再下载更新。");
  if (cancelledDownloads.has(key)) throw Error("已取消本次下载。");
  const found = await findPackage(release, true);
  if (found) return found;
  const { filename, url } = packageInfo(release);
  // 丢失下载记录时若目标位置仍有同名文件，由用户决定，避免静默覆盖或另存编号副本。
  const id = await chrome.downloads.download({ url, filename, saveAs: false, conflictAction: "prompt" });
  if (cancelledDownloads.has(key)) {
    await chrome.downloads.cancel?.(id)?.catch?.(() => {});
    throw Error("已取消本次下载。");
  }
  await storage.set({ updateZip: { id, version, sha256 } });
  return {
    id,
    filename,
    version,
    sha256,
    done: false,
    reused: false,
    paused: false,
    canResume: false,
    bytesReceived: 0,
    totalBytes: 0
  };
}

function versionParts(version) {
  if (typeof version !== "string" || !/^(?:0|[1-9]\d{0,4})(?:\.(?:0|[1-9]\d{0,4})){2,3}$/.test(version))
    throw Error("版本号格式错误");
  const numbers = version.split(".").map(Number);
  if (numbers.some(number => number > 65535)) throw Error("版本号超出范围");
  return numbers;
}

export function newer(version, installed) {
  const a = versionParts(version), b = versionParts(installed);
  for (let i = 0; i < 4; i++) {
    const difference = (a[i] || 0) - (b[i] || 0);
    if (difference) return difference > 0;
  }
  return false;
}

export function validateRelease(data) {
  if (data?.product !== "Jiying-Extension" || data.channel !== "stable") throw Error("版本来源不匹配");
  versionParts(data.version);
  if (!Array.isArray(data.notes) || data.notes.length > 10 ||
      data.notes.some(note => typeof note !== "string" || !note.trim() || note.length > 180) ||
      typeof data.sha256 !== "string" || !/^[a-f0-9]{64}$/i.test(data.sha256))
    throw Error("更新信息无效");
  // 下载地址只使用固定仓库和通过格式检查的版本号，不接受远程跳转指令或脚本。
  return { version: data.version, notes: data.notes, sha256: data.sha256.toLowerCase() };
}

// 同步扩展工具栏图标角标与悬浮提示，无需打开侧栏即可感知新版。
function syncActionBadge(state) {
  if (!chrome.action?.setBadgeText) return;
  const version = state.badge && state.release?.version;
  if (version && state.toolbarUpdate && chrome.runtime?.connectNative && (!hotHostCache.checkedAt || Date.now()-hotHostCache.checkedAt > 30000))
    probeHotHost().catch(() => {});
  const quick = !!(version && state.toolbarUpdate && state.hotHost?.available && !state.scheduled &&
    !state.hotFailure && !state.hotState?.error && chrome.action.setPopup && chrome.runtime.getContexts);
  const text = !version ? "" : state.scheduled ? "等" : quick ? "更新" : "新";
  const title = !version ? "打开即影" : state.scheduled ? "即影 · 将在任务结束后安装 " + version :
    quick ? "即影 · 单击更新至 " + version + "，右键可打开侧栏" : "即影 · 发现新版本 " + version;
  try {
    chrome.action.setPopup?.({ popup: quick ? "quick-update.html" : "" })?.catch?.(() => {});
    chrome.action.setBadgeText({ text })?.catch?.(() => {});
    if (version) {
      chrome.action.setBadgeBackgroundColor?.({ color: "#4359e6" })?.catch?.(() => {});
      chrome.action.setBadgeTextColor?.({ color: "#ffffff" })?.catch?.(() => {});
    }
    chrome.action.setTitle?.({ title })?.catch?.(() => {});
  } catch { /* 测试或无权限环境忽略角标设置。 */ }
}

function buildBaseState(record) {
  let release = null;
  try {
    if (record.release && newer(record.release.version, current))
      release = validateRelease({ ...record.release, product: "Jiying-Extension", channel: "stable" });
  } catch { /* 忽略已损坏的旧缓存。 */ }
  const skipped = !!release && record.skip === release.version;
  const later = !!release && record.reminder?.version === release.version && record.reminder.until > Date.now();
  const justUpdated = record.justUpdated?.to === current ? record.justUpdated : null;
  return {
    current,
    release,
    skipped,
    later,
    badge: !!release && !skipped && !later,
    auto: record.autoCheck !== false,
    autoHotUpdate: record.autoHotUpdate === true,
    autoPrefetch: record.autoPrefetch !== false,
    toolbarUpdate: record.toolbarUpdate !== false,
    prefetched: !!release && !!hotHostCache.available && hotHostCache.cachedDigest === release.sha256,
    prefetchFailure: release && record.prefetchFailure?.version === release.version &&
      record.prefetchFailure.sha256 === release.sha256 ? record.prefetchFailure : null,
    scheduled: !!release && record.scheduledHot?.version === release.version && record.scheduledHot?.sha256 === release.sha256,
    hotFailure: release && record.hotFailure?.version === release.version ? record.hotFailure : null,
    justUpdated,
    hotHost: {
      available: !!hotHostCache.available,
      hostVersion: hotHostCache.hostVersion || "",
      reason: hotHostCache.reason || "",
      prefetch: !!hotHostCache.prefetch, pan: !!hotHostCache.pan, engine: !!hotHostCache.engine
    },
    hotState: { ...hotState, error: hotState.version === release?.version ? hotState.error : "" },
    lastCheck: record.lastCheck || 0,
    lastTry: record.lastTry || 0,
    offline: !!record.offline,
    offlineReason: record.offline ? (record.offlineReason || "") : "",
    offlineCode: record.offline ? (record.offlineCode || "") : "",
    stableVersion: record.release?.version
  };
}

// 后台休眠唤醒或本地缓存变更时轻量化同步图标角标，不查询下载记录。
export async function syncUpdateBadge() {
  const record = await storage.get(keys);
  const base = buildBaseState(record);
  syncActionBadge(base);
  return base;
}

async function snapshot() {
  const record = await storage.get(keys);
  const base = buildBaseState(record);
  const inspected = base.release
    ? await inspectPackage(base.release).catch(() => ({ savedZip: null, zipStatus: "", zipError: "", zipCanResume: false }))
    : { savedZip: null, zipStatus: "", zipError: "", zipCanResume: false };
  const result = {
    ...base,
    savedZip: inspected.savedZip,
    zipStatus: inspected.zipStatus,
    zipError: inspected.zipError,
    zipCanResume: inspected.zipCanResume
  };
  syncActionBadge(result);
  return result;
}

function classifyError(err) {
  if (err?.name === "TimeoutError" || err?.name === "AbortError") {
    return { code: "timeout", reason: "连接 GitHub 超时" };
  }
  if (Number.isInteger(err?.httpStatus)) {
    const status = err.httpStatus;
    const detail = status === 403 || status === 429
      ? "（请求受限）"
      : status === 404
        ? "（未找到更新清单）"
        : status >= 500
          ? "（服务暂时不可用）"
          : "";
    return { code: "http", reason: "GitHub 返回 HTTP " + status + detail };
  }
  if (err?.invalidManifest || err instanceof SyntaxError) {
    return { code: "invalid", reason: "更新清单格式异常" };
  }
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { code: "network", reason: "当前无网络连接" };
  }
  return { code: "network", reason: "无法连接 GitHub，请检查网络" };
}

async function check(manual) {
  const record = await storage.get(keys);
  const now = Date.now();
  if (!manual && (record.autoCheck === false ||
      (record.lastTry <= now && now - record.lastTry < (record.offline ? 3600000 : day)))) {
    return { state: await snapshot(), fetched: false };
  }
  await storage.set({ lastTry: now });
  try {
    const response = await fetch(feed, {
      credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", redirect: "error",
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw Object.assign(Error("GitHub 返回 HTTP " + response.status), { httpStatus: response.status });
    if (Number(response.headers.get("content-length")) > 16384) throw Object.assign(Error("更新信息过长"), { invalidManifest: true });
    const text = await response.text();
    if (text.length > 16384) throw Object.assign(Error("更新信息过长"), { invalidManifest: true });
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw Object.assign(Error("更新信息无效"), { invalidManifest: true });
    }
    let release;
    try {
      release = validateRelease(parsed);
    } catch (e) {
      throw Object.assign(e, { invalidManifest: true });
    }
    await storage.set({ release, lastCheck: Date.now(), offline: false, offlineReason: "", offlineCode: "" });
  } catch (err) {
    // 保留上次验过格式的版本信息，网络失败不能被解释为已是最新版。
    const { code, reason } = classifyError(err);
    await storage.set({ offline: true, offlineReason: reason, offlineCode: code });
  }
  return { state: await snapshot(), fetched: true };
}

export async function maybeAutoHotUpdate(state, activeCount) {
  if (!state?.badge || !state.release || installingUpdate() || !chrome.runtime?.connectNative) return;
  if (!state.scheduled && (!state.auto || !state.autoHotUpdate || state.offline)) return;
  if (state.hotFailure && Date.now() - state.hotFailure.at < 3600000) return;
  if (activeCount && await activeCount()) return;
  if (!(await probeHotHost()).available || installingUpdate()) return;
  await beginInstall(state.release, activeCount, true);
}

// 合并启动事件与首次后台运行。仅在同一个浏览器会话内去重，Worker 休眠后无需再查一次。
export function sessionUpdateCheck(check, session = chrome.storage.session) {
  let currentCheck;
  return () => currentCheck ??= (async () => {
    if ((await session.get("updateSessionChecked")).updateSessionChecked) return;
    await check();
    await session.set({ updateSessionChecked: true });
  })().catch(error => {
    currentCheck = undefined;
    throw error;
  });
}

export async function updateCommand(action, data = {}, activeCount) {
  if (action === "check" || action === "daily") {
    const manual = action === "check";
    if (checking) {
      if (!manual || checkingManual) return checking.then(r => r.state);
      const prev = await checking;
      if (prev.fetched) return prev.state;
    }
    if (!checking) {
      checkingManual = manual;
      checking = check(manual).finally(() => {
        checking = null;
        checkingManual = false;
      });
    }
    const state = await checking.then(r => r.state);
    if (!manual && (state.autoHotUpdate || state.scheduled)) {
      maybeAutoHotUpdate(state, activeCount).then(() => maybePrefetch(state)).catch(() => {});
    } else maybePrefetch(state).catch(() => {});
    return state;
  }
  if (action === "read") return snapshot();
  if (action === "hot-status") {
    await probeHotHost(true);
    return snapshot();
  }
  if (action === "dismiss-updated") {
    await storage.remove?.(["justUpdated"])?.catch?.(() => {});
    return snapshot();
  }
  if (action === "auto") {
    return serializeMutation(async () => {
      await storage.set({ autoCheck: data.enabled === true });
      if (data.enabled) return updateCommand("daily", {}, activeCount);
      return snapshot();
    });
  }
  if (action === "toolbar") {
    return serializeMutation(async () => {
      await storage.set({ toolbarUpdate: data.enabled === true });
      return snapshot();
    });
  }
  if (action === "auto-prefetch") {
    return serializeMutation(async () => {
      const enabled = data.enabled === true;
      await storage.set({ autoPrefetch: enabled, prefetchFailure: null });
      const state = await snapshot();
      if (enabled) maybePrefetch(state).catch(() => {});
      return state;
    });
  }
  if (action === "auto-hot") {
    return serializeMutation(async () => {
      const enabled = data.enabled === true;
      await storage.set({ autoHotUpdate: enabled });
      const state = await snapshot();
      if (enabled) maybeAutoHotUpdate(state, activeCount).catch(() => {});
      return state;
    });
  }
  if (action === "hot-update") {
    const { release } = await snapshot();
    if (!release || data.version !== release.version) throw Error("版本信息已变化，请重新检查。");
    return beginInstall(release, activeCount);
  }
  if (action === "download") {
    const { release } = await snapshot();
    if (!release || data.version !== release.version) throw Error("版本信息已变化，请重新检查。");
    const key = releaseKey(release);
    cancelledDownloads.delete(key);
    if (!pendingZips.has(key)) {
      pendingZips.set(key, downloadPackage(release, activeCount, key).finally(() => pendingZips.delete(key)));
    }
    return pendingZips.get(key);
  }
  return serializeMutation(async () => {
    const { release } = await snapshot();
    if (!release || data.version !== release.version) throw Error("版本信息已变化，请重新检查。");
    const version = release.version;
    const key = releaseKey(release);
    if (action === "schedule-hot" || action === "unschedule-hot") {
      const scheduledHot = action === "schedule-hot" ? { version, sha256: release.sha256 } : null;
      await storage.set({ scheduledHot, hotFailure: null, skip: "", reminder: null });
      const state = await snapshot();
      if (scheduledHot) maybeAutoHotUpdate(state, activeCount).catch(() => {});
      return state;
    }
    if (action === "skip") {
      await storage.set({ skip: version, reminder: null, scheduledHot: null });
    } else if (action === "later") {
      await storage.set({ reminder: { version, until: Date.now() + day }, skip: "", scheduledHot: null });
    } else if (action === "restore") {
      await storage.remove(["skip", "reminder"]);
    } else if (action === "pause") {
      const found = await findPackage(release);
      if (found && !found.done && !found.paused && chrome.downloads?.pause) {
        await chrome.downloads.pause(found.id).catch(() => {});
      }
    } else if (action === "cancel") {
      cancelledDownloads.add(key);
      try {
        const inflight = pendingZips.get(key);
        if (inflight) {
          const started = await inflight.catch(() => null);
          if (started?.id != null && !started.done && chrome.downloads?.cancel) {
            await chrome.downloads.cancel(started.id).catch(() => {});
          }
        }
        const found = await findPackage(release);
        if (found && !found.done && chrome.downloads?.cancel) {
          await chrome.downloads.cancel(found.id).catch(() => {});
        }
        // 保留该版本的已取消标记，防止清掉 updateZip 后回退复用更早的未知历史文件。
        await storage.set({ updateZip: { id: -1, version: release.version, sha256: release.sha256 } });
      } finally {
        cancelledDownloads.delete(key);
      }
    } else {
      throw Error("未知的更新操作");
    }
    return snapshot();
  });
}
