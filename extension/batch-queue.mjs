// 先在一个事务中保存整批意图，之后只由后台分配下载名额。侧栏可随时关闭。
import "./batch.js";
import "./clip.js";
import {existingTask,mediaKey} from "./download-files.mjs";

const active = new Set(["queued", "running", "downloading", "paused"]);
export const pendingBatch = task => task.kind === "batch";
export const inQueue = task => ["download", "mux", "batch", "engine"].includes(task.kind) && active.has(task.status);
export const concurrency = n => [1, 2, 3, 4, 5, 6].includes(Number(n)) ? Number(n) : 3;
export const isDirect = url => /\.(?:mp4|m4v|webm|mov|mkv|flv|mp3|m4a|wav|ogg|flac|aac)$/i.test(new URL(url).pathname);
const isAudio = url => /\.(?:mp3|m4a|wav|ogg|flac|aac)$/i.test(new URL(url).pathname);
const trim = (value, max) => String(value || "").trim().slice(0, max);
function validUrl(input, keepFragment=false) {
  if (typeof input !== "string" || input.length > 16384) throw Error("链接过长或格式不正确。");
  const url = new URL(input);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password)
    throw Error("批量下载仅支持不含账号和密码的网页链接。");
  if (!keepFragment) url.hash = "";
  return url.href;
}
export function cleanFolder(value) {
  const name = String(value || "").trim();
  if (name.length > 90) throw Error("保存目录请控制在 90 个字符以内。");
  const parts = name.replace(/\\/g, "/").split("/").map(p => p.trim());
  if (!parts[0] && parts.length === 1) return "即影";
  if (parts.length > 3 || parts.some(p => !p || /[<>:"|?*\u0000-\u001f]/.test(p) ||
      /^[.]|[.]$|^(?:con|prn|aux|nul|com\d|lpt\d)(?:\.|$)/i.test(p)))
    throw Error("请输入下载目录下的子文件夹名，最多三级，不能含盘符或特殊字符。");
  return parts.join("/");
}
function selection(item) {
  if (!item) return null;
  const positive = value => Number.isFinite(value) && value > 0 ? value : 0;
  return {
    url: validUrl(item.url,true), cid: trim(item.cid,32), videoId: trim(item.videoId,24), format: trim(item.format, 40), width: positive(item.width),
    height: positive(item.height), fps: positive(item.fps), part: item.part,
    source: trim(item.source, 32), size: positive(item.size),
    refresh: !!(item.refresh || item.pair || item.requiresMux || item.hls || item.source === "youtube")
  };
}
export function planBatch(input, existing, now = Date.now()) {
  if (!Array.isArray(input?.rows) || !input.rows.length || input.rows.length > 500) throw Error("每批请选择 1 至 500 条。");
  const batchId = crypto.randomUUID();
  const keys = new Set(existing.filter(inQueue).map(t => t.batchKey).filter(Boolean));
  const jobs = [], skipped = [];
  const limit = globalThis.JiyingBatch.saveLimit(input.limit, null);
  const folder = cleanFolder(input.folder);
  for (const [ix, row] of input.rows.entries()) {
    const url = validUrl(row?.url);
    const engine = input.engine === true;
    const direct = !engine && isDirect(url);
    const preferred = direct || engine ? null : selection(row.item);
    const route = engine ? {format:trim(row.formatId,128),audio:trim(row.audioId,128),
      key:trim(row.probeKey,32),height:Number(row.height)||0,width:Number(row.width)||0} : null;
    const audioOnly = !!row.audioOnly && !direct;
    const clip = row.clip == null ? null : globalThis.JiyingClip.validate(row.clip, Number(row.duration) || 0);
    if (clip && (audioOnly || isAudio(url))) throw Error("无法对纯音频任务设置视频片段。");
    const audioRate = preferred?.source === "bilibili" && Number.isSafeInteger(row.audioRate) && row.audioRate > 0 ? row.audioRate : 0;
    const index = Number.isInteger(row.index) && row.index > 0 && row.index <= 500 ? row.index : ix + 1;
    const batchKey = JSON.stringify([url, route ? [route.format,route.audio,limit] : "", audioOnly ? "audio" : direct ? "direct" : preferred ? [preferred.format, preferred.height, preferred.fps, preferred.part] : limit, audioRate, clip]);
    if (keys.has(batchKey)) { skipped.push(url); continue; }
    keys.add(batchKey);
    const title = trim(row.title, 160) || "媒体 " + index;
    jobs.push({
      id: crypto.randomUUID(), kind: "batch", batchId, batchKey, batchIndex: index,
      batchTitle: trim(input.title, 100) || "批量下载", originUrl: url,
      mediaType: audioOnly || isAudio(url) ? "audio" : "video", title,
      poster: /^https:\/\//i.test(row.poster || "") ? trim(row.poster, 4096) : "",
      width: preferred?.width || route?.width || 0, height: preferred?.height || route?.height || 0,
      format: audioOnly ? "M4A" : preferred?.format || (direct ? new URL(url).pathname.split(".").pop().toUpperCase() : ""),
      status: "queued", createdAt: now, progress: null,
      folder, namePrefix: input.numbered ? String(index).padStart(3, "0") + " · " : "",
      intent: { direct, route, preferred, limit, audioOnly, audioRate, clip, saveAs: !!input.saveAs, threads: Number(input.threads) || 8 }
    });
  }
  return { jobs, skipped, batchId };
}

export function batchFields(job) {
  if (!job) return {};
  const { batchId, batchIndex, batchTitle, batchKey, originUrl, createdAt, folder, namePrefix } = job;
  return { batchId, batchIndex, batchTitle, batchKey, originUrl, createdAt, folder, namePrefix };
}

// 延迟到有空位才解析临时地址。严格保留用户选中的分集和画质，不能无提示降档或错片。
export function chooseRefreshed(items, intent) {
  const { preferred, limit } = intent;
  const { selectItem, matchPreferred, qualityHeight } = globalThis.JiyingBatch;
  if (!preferred) return selectItem(items, limit);
  const choice = matchPreferred(items, preferred);
  if ((preferred.source && preferred.source !== choice.source) ||
      (preferred.cid && preferred.cid !== String(choice.cid || "")) ||
      (preferred.videoId && preferred.videoId !== String(choice.videoId || "")))
    throw Error("原作品已变化，请重新解析。");
  if ((preferred.part != null && choice.part !== preferred.part) ||
      (qualityHeight(preferred) && qualityHeight(choice) !== qualityHeight(preferred)) ||
      (preferred.fps && (!choice.fps || Math.abs(choice.fps - preferred.fps) >= 1)))
    throw Error("原分集或所选画质已不可用，请重新解析。");
  return choice;
}

export function nextJob(tasks, max) {
  const slots = tasks.filter(task => !pendingBatch(task) && inQueue(task)).length;
  if (slots >= concurrency(max)) return;
  return tasks.filter(task => pendingBatch(task) && task.status === "queued")
    .sort((a, b) => a.createdAt - b.createdAt || a.batchIndex - b.batchIndex)[0];
}

export function createBatchQueue({ read, append, get, patch, remove, launch, changed, getLimit, blocked }) {
  let saving = Promise.resolve(), drain, dirty = false, holds = 0;
  const isClaimed = task => task && pendingBatch(task) && task.status === "running";
  async function run() {
    do {
      dirty = false;
      while (!holds && !blocked()) {
        const job = nextJob(await read(), await getLimit());
        if (!job || holds || blocked()) break;
        const claimed = await patch(job.id, t => pendingBatch(t) && t.status === "queued"
          ? { status: "running", phase: "resolve", error: "" } : {});
        if (!isClaimed(claimed)) continue;
        changed();
        try {
          const result = await launch(claimed);
          if (result?.duplicate && isClaimed(await get(job.id))) {
            await remove(job.id);
          }
        } catch (error) {
          await patch(job.id, t => isClaimed(t)
            ? { status: "failed", error: String(error?.message || "提交失败，请重试。").slice(0, 500) } : {});
        }
        changed();
      }
    } while (dirty && !holds && !blocked());
  }
  function wake() {
    dirty = true;
    if (!drain) {
      drain = run().finally(() => {
        drain = undefined;
        if (dirty && !holds && !blocked()) wake().catch(() => {});
      });
    }
    return drain;
  }
  function start(input) {
    const save = saving.then(async () => {
      if (blocked()) throw Error("正在安装新版，请更新完成后再提交。");
      const existing = await read();
      const { jobs: plans, skipped, batchId } = planBatch(input, existing);
      const lookup = new Map(), jobs = [], present = [];
      for (const task of existing) {
        const key = mediaKey(task);
        if (!key) continue;
        if (!lookup.has(key)) lookup.set(key, []);
        lookup.get(key).push(task);
      }
      for (const job of plans) {
        const {direct, preferred, clip} = job.intent;
        if (job.intent.route) { jobs.push(job); continue; }
        const candidate = { id: job.id, url: direct ? job.originUrl : preferred?.url, mediaType: job.mediaType, clip,
          width:job.width, height:job.height, youtubeId:preferred?.videoId,
          parameters:{source:preferred?.source, cid:preferred?.cid, audioRate:job.intent.audioRate} };
        const previous = lookup.get(mediaKey(candidate));
        const match = previous && await existingTask(candidate, previous);
        if (match) {
          skipped.push(job.originUrl);
          if (!match.active) present.push(job.originUrl);
        } else jobs.push(job);
      }
      if (blocked()) throw Error("正在安装新版，请更新完成后再提交。");
      if (jobs.length) await append(jobs);
      changed();
      wake().catch(() => {});
      return { batchId, success: jobs.length, skipped, present, ids: jobs.map(j => j.id) };
    });
    saving = save.catch(() => {});
    return save;
  }
  async function control(action, job) {
    if (action === "delete" && !inQueue(job)) return remove(job.id);
    const transitions = {
      pause: [["queued", "running"], "paused"], resume: [["paused"], "queued"],
      retry: [["cancelled", "interrupted", "failed"], "queued"],
      cancel: [["queued", "running", "paused"], "cancelled"]
    };
    const rule = transitions[action];
    if (!rule || !rule[0].includes(job.status)) throw Error("任务状态已变化，请刷新后再试。");
    const result = await patch(job.id, t => pendingBatch(t) && rule[0].includes(t.status)
      ? { status: rule[1], phase: "", error: "" } : {});
    if (!result || !pendingBatch(result) || result.status !== rule[1]) throw Error("任务状态已变化，请刷新后再试。");
    changed();
    wake().catch(() => {});
  }
  async function hold(operation) {
    holds++;
    try { return await operation(); }
    finally { holds--; wake().catch(() => {}); }
  }
  return { start, wake, control, hold };
}
