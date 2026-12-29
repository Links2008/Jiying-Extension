export const feed = "https://raw.githubusercontent.com/Links2008/Jiying-Extension/main/updates/extension.json";
export const releases = "https://github.com/Links2008/Jiying-Extension/releases";
const day = 86_400_000;
const storage = chrome.storage.local;
const current = chrome.runtime.getManifest().version;
const keys = [
  "autoCheck",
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
  try {
    if (state.badge && state.release?.version) {
      chrome.action.setBadgeText({ text: "新" }).catch?.(() => {});
      chrome.action.setBadgeBackgroundColor?.({ color: "#4359e6" })?.catch?.(() => {});
      chrome.action.setBadgeTextColor?.({ color: "#ffffff" })?.catch?.(() => {});
      chrome.action.setTitle?.({ title: "即影 · 发现新版本 " + state.release.version })?.catch?.(() => {});
    } else {
      chrome.action.setBadgeText({ text: "" }).catch?.(() => {});
      chrome.action.setTitle?.({ title: "打开即影" })?.catch?.(() => {});
    }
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
  return {
    current,
    release,
    skipped,
    later,
    badge: !!release && !skipped && !later,
    auto: record.autoCheck !== false,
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
    return checking.then(r => r.state);
  }
  if (action === "read") return snapshot();
  if (action === "auto") {
    return serializeMutation(async () => {
      await storage.set({ autoCheck: data.enabled === true });
      if (data.enabled) return updateCommand("daily", {}, activeCount);
      return snapshot();
    });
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
    if (action === "skip") {
      await storage.set({ skip: version, reminder: null });
    } else if (action === "later") {
      await storage.set({ reminder: { version, until: Date.now() + day }, skip: "" });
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
