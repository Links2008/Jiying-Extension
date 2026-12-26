export const feed = "https://raw.githubusercontent.com/Links2008/Jiying-Extension/main/updates/extension.json";
export const releases = "https://github.com/Links2008/Jiying-Extension/releases";
const day = 86_400_000;
const storage = chrome.storage.local;
const current = chrome.runtime.getManifest().version;
const keys = ["autoCheck", "lastCheck", "lastTry", "release", "skip", "reminder", "offline"];
let checking;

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

async function snapshot() {
  const record = await storage.get(keys);
  let release = null;
  try {
    if (record.release && newer(record.release.version, current))
      release = validateRelease({ ...record.release, product: "Jiying-Extension", channel: "stable" });
  } catch { /* 忽略已损坏的旧缓存。 */ }
  const skipped = !!release && record.skip === release.version;
  const later = !!release && record.reminder?.version === release.version && record.reminder.until > Date.now();
  return {
    current, release, skipped, later, badge: !!release && !skipped && !later,
    auto: record.autoCheck !== false, lastCheck: record.lastCheck || 0, offline: !!record.offline,
    stableVersion: record.release?.version
  };
}

async function check(manual) {
  const record = await storage.get(keys);
  const now = Date.now();
  if (!manual && (record.autoCheck === false ||
      (record.lastTry <= now && now - record.lastTry < (record.offline ? 3600000 : day)))) return snapshot();
  await storage.set({ lastTry: now });
  try {
    const response = await fetch(feed, {
      credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer", redirect: "error",
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok || Number(response.headers.get("content-length")) > 16384) throw Error("读取失败");
    const text = await response.text();
    if (text.length > 16384) throw Error("更新信息过长");
    const release = validateRelease(JSON.parse(text));
    await storage.set({ release, lastCheck: Date.now(), offline: false });
  } catch {
    // 保留上次验过格式的版本信息，网络失败不能被解释为已是最新版。
    await storage.set({ offline: true });
  }
  return snapshot();
}

export async function updateCommand(action, data, activeCount) {
  if (action === "check" || action === "daily") {
    if (!checking) checking = check(action === "check").finally(() => { checking = null; });
    return checking;
  }
  if (action === "auto") {
    await storage.set({ autoCheck: data.enabled === true });
    if (data.enabled) return updateCommand("daily", {}, activeCount);
  } else if (action !== "read") {
    const {release} = await snapshot();
    if (!release || data.version !== release.version) throw Error("版本信息已变化，请重新检查。");
    const version = release.version;
    if (action === "skip") await storage.set({ skip: version, reminder: null });
    else if (action === "later") await storage.set({ reminder: { version, until: Date.now() + day }, skip: "" });
    else if (action === "restore") await storage.remove(["skip", "reminder"]);
    else if (action === "download") {
      if (await activeCount()) throw Error("请先完成或取消队列中的任务，再下载更新。");
      const filename = "Jiying-Extension-" + version + ".zip";
      const id = await chrome.downloads.download({
        url: releases + "/download/v" + version + "/" + filename,
        filename, saveAs: false, conflictAction: "uniquify"
      });
      return { id, filename };
    } else throw Error("未知的更新操作");
  }
  return snapshot();
}
