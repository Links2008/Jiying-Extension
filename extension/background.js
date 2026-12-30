import {linkEngine} from "./engine-queue.mjs";
import {bridgeStatus, desktopCommand, desktopBusy} from "./desktop-bridge.mjs";
import {createBatchQueue, inQueue, pendingBatch, batchFields, chooseRefreshed, cleanFolder} from "./batch-queue.mjs";
import { updateCommand, syncUpdateBadge, installingUpdate, maybeAutoHotUpdate, sessionUpdateCheck } from "./updates.mjs";
import {existingTask,forgetFile,localFile,reserveTask,withFiles} from "./download-files.mjs";
import {connectionLimit as te,minParallelBytes} from "./transfer.mjs";
import {biliCid,biliSources,pairSources,sameBiliTrack} from "./bili-tracks.mjs";
import {isX,xId as U,publicMedia,readXPlayer,readXVariants,resolveXPage,xResource} from "./x-media.mjs";
import "./clip.js";
import "./bili-list.js";
import "./weibo.js";
import {readObject as readWeiboObject} from "./page-data.mjs";
import {resolvePlaylist} from "./playlist.mjs";
import {videoSites, shortSite, resolveShort} from "./video-sites.mjs";
import { identifyMedia, resolvePublic, listBiliParts } from "./public-sources.mjs";
function we(r) {
  let e = 0,
    t = [];
  return async function (a) {
    await new Promise((i) => {
      e < r ? (e++, i()) : t.push(i);
    });
    try {
      return await a();
    } finally {
      let i = t.shift();
      i ? i() : e--;
    }
  };
}
function He(r) {
  let e = r.get("etag");
  if (e && /^"[^"]*"$/.test(e)) return { name: "etag", value: e };
  let t = r.get("last-modified");
  return t && Date.parse(r.get("date")) - Date.parse(t) >= 6e4
    ? { name: "last-modified", value: t }
    : null;
}
function We(r) {
  return !r.has("content-encoding") || r.get("content-encoding") === "identity";
}
async function je(r, e, t = async () => {}) {
  let o = r.body.getReader(),
    a = new Uint8Array(e),
    i = 0;
  try {
    for (;;) {
      let { done: s, value: n } = await o.read();
      if (s) break;
      if (i + n.length > e) throw Error("分片返回字节过多");
      (a.set(n, i), (i += n.length), await t(n.length));
    }
    if (i !== e) throw Error("分片提前结束");
    return a;
  } catch (s) {
    throw (await o.cancel().catch(() => {}), s);
  } finally {
    o.releaseLock();
  }
}
async function ge(r, e) {
  let t = new AbortController(),
    o = () => t.abort();
  (e?.aborted && e.throwIfAborted(), e?.addEventListener("abort", o, { once: !0 }));
  let a = setTimeout(o, 2200);
  try {
    let i = await fetch(r, {
        headers: { Range: "bytes=0-0" },
        credentials: "omit",
        cache: "no-store",
        signal: t.signal,
      }),
      s = /^bytes 0-0\/(\d+)$/.exec(i.headers.get("content-range") || ""),
      n = Number(s?.[1]),
      l = He(i.headers);
    if (i.status===429 || (i.status===503 && i.headers.has("retry-after"))) {
      await i.body?.cancel().catch(()=>{});
      throw Object.assign(Error("来源暂时限流，请稍后再试。"),{rateLimited:true});
    }
    if (i.status!==206 || !l || !We(i.headers) || !Number.isSafeInteger(n) || n<minParallelBytes) {
      await i.body?.cancel();
      return null;
    }
    await je(i,1);
    const protocol=performance.getEntriesByName?.(r,"resource")?.at(-1)?.nextHopProtocol ||
      (i.url.startsWith("http:")?"http/1.1":"");
    return {size:n,tag:l,resolvedUrl:i.url,protocol};
  } catch (error) {
    if (error?.rateLimited) throw error;
    return (e?.throwIfAborted(), null);
  } finally {
    (clearTimeout(a), e?.removeEventListener("abort", o));
  }
}
var re;
function be() {
  return (
    re ||
      (re = new Promise((r, e) => {
        let t = indexedDB.open("jiying-independent-v1", 1);
        ((t.onupgradeneeded = () => {
          (t.result.createObjectStore("tasks", { keyPath: "id" }),
            t.result.createObjectStore("assets", { keyPath: "id" }));
        }),
          (t.onsuccess = () => r(t.result)),
          (t.onerror = () => e(t.error)));
      })),
    re
  );
}
async function L(r, e, t) {
  let o = await be();
  return new Promise((a, i) => {
    let s = o.transaction(r, e),
      n = s.objectStore(r),
      l;
    try {
      let h = t(n);
      h && ((h.onsuccess = () => (l = h.result)), (h.onerror = () => s.abort()));
    } catch (h) {
      (s.abort(), i(h));
      return;
    }
    ((s.oncomplete = () => a(l)),
      (s.onerror = () => i(s.error || Error("本地数据操作失败。"))),
      (s.onabort = () => i(s.error || Error("本地数据操作未完成。"))));
  });
}
var k = (r) => L("tasks", "readonly", (e) => e.get(r)),
  P = async () =>
    ((await L("tasks", "readonly", (r) => r.getAll())) || []).sort((r, e) =>
      e.createdAt - r.createdAt || String(r.batchId||r.id).localeCompare(String(e.batchId||e.id)) || (r.batchIndex||0)-(e.batchIndex||0)),
  oe = (r) => L("tasks", "readwrite", (e) => e.put(r));
var Ye = (r) => L("assets", "readwrite", (e) => e.delete(r));
async function v(r, e) {
  let t = await be();
  return new Promise((o, a) => {
    let i = t.transaction("tasks", "readwrite"),
      s = i.objectStore("tasks"),
      n,
      l = s.get(r);
    ((l.onsuccess = () => {
      l.result &&
        ((n = { ...l.result, ...(typeof e == "function" ? e(l.result) : e), updatedAt: Date.now() }),
        s.put(n));
    }),
      (i.oncomplete = () => {
        if (n && n.status !== l.result?.status && !inQueue(n)) {
          kickQueue();
          if (n.status === "completed") notifyFinished(n).catch(() => {});
        }
        o(n);
      }),
      (i.onabort = i.onerror = () => a(i.error || Error("任务状态保存失败。"))));
  });
}
async function ye(r) {
  let e = await k(r);
  await L("tasks", "readwrite", (a) => a.delete(r));
  let t = new Set((await P()).flatMap((a) => [a.sourceId, a.subtitleId, a.outputId]).filter(Boolean)),
    o = [];
  for (let a of new Set([e?.sourceId, e?.subtitleId, e?.outputId].filter(Boolean)))
    t.has(a) || (await Ye(a), o.push(a));
  return o;
}
async function xPage(url,tab,previous) {
  return resolveXPage({url,tab,previous,lookup:q,
    read:async (tabId,id)=>{
      const [frame]=await chrome.scripting.executeScript({target:{tabId},func:readXPlayer,args:[id]});
      const page=frame?.result;
      if (page?.videos?.length && page.url===tab.url) {
        try {
          const targets=page.videos.map(({id,index,poster,source})=>({id,index,poster,source}));
          const [info]=await chrome.scripting.executeScript({target:{tabId},world:"MAIN",func:readXVariants,args:[page.url,targets]});
          for (const [i,video] of page.videos.entries()) {
            if (Array.isArray(info?.result?.[i])) video.variants=info.result[i].slice(0,24);
          }
        } catch { /* 不支持页面组件读取时仍匹配原生视频和播放记录。 */ }
      }
      return page;
    },
    resolveHls:data=>x("resolve-hls",data)
  });
}
async function xLink(url) {
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const data=await xPage(url,tab);
  return {...data,pageUrl:url};
}
async function q(r) {
  let e = new URL("https://cdn.syndication.twimg.com/tweet-result");
  e.search = new URLSearchParams({
    id: r,
    lang: "en",
    token: ((Number(r) / 1e15) * Math.PI).toString(36).replace(/[0.]/g, ""),
  });
  let t = await fetch(e, { credentials: "omit", signal: AbortSignal.timeout(3800),referrerPolicy:"no-referrer" });
  if (!t.ok) throw Error("公开帖子信息读取失败（" + t.status + "）。");
  return publicMedia(await t.json(),r);
}
function F(r, e) {
  let t = new URL(r, e);
  if (
    t.protocol !== "https:" ||
    t.username ||
    t.password ||
    t.port ||
    !t.hostname.endsWith(".googlevideo.com")
  )
    throw Error("YouTube 媒体来源无效。");
  return t.href;
}
function Ve(r, e) {
  let t = [],
    o = r.trim().split(/\r?\n/);
  if (o[0] !== "#EXTM3U" || o.some((a) => a.startsWith("#EXT-X-SESSION-KEY:"))) return [];
  for (let a = 0; a < o.length - 1; a++) {
    if (!o[a].startsWith("#EXT-X-STREAM-INF:")) continue;
    let i = Object.fromEntries(
        [...o[a].slice(18).matchAll(/([\w-]+)=("[^"]*"|[^,]*)/g)].map((n) => [
          n[1],
          n[2].replace(/^"|"$/g, ""),
        ]),
      ),
      s = /^(\d+)x(\d+)$/.exec(i.RESOLUTION);
    !s ||
      i.AUDIO ||
      !(/mp4a/i.test(i.CODECS) && /avc[13]|hev1|hvc1/i.test(i.CODECS)) ||
      o[a + 1].startsWith("#") ||
      t.push({
        url: F(o[a + 1], e),
        width: +s[1],
        height: +s[2],
        fps: Number(i["FRAME-RATE"]) || 0,
        bitrate: Number(i.BANDWIDTH) || 0,
        alternate: !!i["YT-EXT-XTAGS"],
      });
  }
  return t.sort(
    (a, i) =>
      i.height - a.height ||
      Number(a.alternate) - Number(i.alternate) ||
      i.fps - a.fps ||
      i.bitrate - a.bitrate,
  );
}
function Je(r, e, t) {
  let o = r.trim().split(/\r?\n/),
    a = [];
  if (
    o[0] !== "#EXTM3U" ||
    !o.includes("#EXT-X-ENDLIST") ||
    o.some((n) => /^#EXT-X-(?:KEY|MAP|BYTERANGE|DISCONTINUITY|GAP)(?:$|:)/.test(n))
  )
    throw Error("仅支持完整、未加密的点播分片。");
  let i = 0,
    s = 0;
  for (let n of o)
    if (n.startsWith("#EXTINF:")) {
      if (s) throw Error("分片缺少地址。");
      if (((s = parseFloat(n.slice(8))), !(s > 0 && Number.isFinite(s)))) throw Error("分片时长无效。");
    } else if (n && !n.startsWith("#")) {
      if (!s) throw Error("分片缺少时长。");
      (a.push(F(n, e)), (i += s), (s = 0));
    }
  if (s || !a.length || !Number.isFinite(t) || t <= 0 || Math.abs(i - t) > 3)
    throw Error("视频清单不完整，请重新解析。");
  return a;
}
async function ie(r, e) {
  let t = await fetch(F(r), { credentials: "omit", redirect: "follow", signal: e });
  if ((F(t.url), t.status !== 200))
    throw (await t.body?.cancel(), Error("YouTube 分片请求失败（" + t.status + "）。"));
  return t;
}
async function Qe(r, e, t) {
  let o = await ie(r, t);
  return Je(await o.text(), o.url, e);
}
async function ve(r) {
  let e = () => AbortSignal.timeout(9e3);
  for (let t of r.manifests)
    try {
      let o = await ie(t, e()),
        a = Ve(await o.text(), o.url),
        i = [...new Set(a.map((l) => l.height))],
        s = [];
      async function n(l) {
        let h = a.find((m) => m.height === l);
        try {
          let m = await Qe(h.url, r.duration, e()),
            f = await ie(m[0], e()),
            u = f.body.getReader();
          try {
            let { value: d } = await u.read();
            if (d?.[0] !== 71) return;
          } finally {
            await u.cancel();
          }
          s.push({
            ...h,
            name: r.title,
            kind: "视频",
            source: "youtube",
            protocol: "HLS",
            downloadable: !0,
            videoId: r.videoId,
            duration: r.duration,
            format: l + "p",
            poster: r.thumbnail || "",
            estimatedSize: Math.round((h.bitrate * r.duration) / 8),
          });
        } catch {}
      }
      for (let l = 0; l < i.length; l += 4) await Promise.all(i.slice(l, l + 4).map(n));
      if (s.length) return s.sort((l, h) => h.height - l.height);
    } catch {}
  return [];
}
var X;
async function x(r, e = {}, target = "offscreen") {
  let t = chrome.runtime.getURL("offscreen.html");
  (await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [t] }))
    .length ||
    (X ||
      (X = chrome.offscreen
        .createDocument({
          url: "offscreen.html",
          reasons: ["BLOBS", "IFRAME_SCRIPTING"],
          justification: "在后台解析视频并合并音画，避免打开新标签页。",
        })
        .finally(() => {
          X = null;
        })),
    await X);
  let a = await chrome.runtime.sendMessage({ target, action: r, data: e });
  if (!a?.ok) throw Object.assign(Error(a?.error || "浏览器处理器未返回结果。"), { code: a?.code });
  return a.data;
}
var Ze =
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15",
  xe = Promise.resolve();
function H(r, e) {
  let t = xe.then(() => et(r, e));
  return ((xe = t.catch(() => {})), t);
}
async function et(r, e) {
  if (!/^[\w-]{11}$/.test(r) || !["sabr", "hls", "progressive"].includes(e))
    throw Error("视频参数无效。");
  let t = "jy-" + crypto.randomUUID(),
    o = "yt-hidden-" + t,
    a = [
      {
        id: 990005,
        priority: 1,
        action: {
          type: "modifyHeaders",
          requestHeaders: [
            { header: "Referer", operation: "set", value: "https://jiying." + chrome.runtime.id + "/" },
          ],
        },
        condition: {
          tabIds: [-1],
          initiatorDomains: [chrome.runtime.id],
          resourceTypes: ["sub_frame"],
          urlFilter: "|https://www.youtube.com/embed/" + r + "?",
        },
      },
    ];
  e === "hls" &&
    a.push({
      id: 990004,
      priority: 2,
      action: {
        type: "modifyHeaders",
        requestHeaders: [{ header: "User-Agent", operation: "set", value: Ze }],
      },
      condition: {
        tabIds: [-1],
        initiatorDomains: [chrome.runtime.id, "www.youtube.com"],
        requestDomains: ["youtube.com"],
        resourceTypes: ["sub_frame", "xmlhttprequest", "script", "other"],
      },
    });
  try {
    return (
      await chrome.scripting.registerContentScripts([
        {
          id: o,
          matches: ["https://www.youtube.com/embed/" + r + "*jiying=" + t + "*"],
          js: ["youtube-progressive.js", "youtube-reader.js"],
          world: "MAIN",
          allFrames: !0,
          runAt: "document_start",
          persistAcrossSessions: !1,
        },
      ]),
      await chrome.declarativeNetRequest.updateSessionRules({
        removeRuleIds: [990004, 990005],
        addRules: a,
      }),
      await x("youtube-parse", { videoId: r, mode: e, token: t })
    );
  } finally {
    (await chrome.scripting.unregisterContentScripts({ ids: [o] }).catch(() => {}),
      await chrome.declarativeNetRequest
        .updateSessionRules({ removeRuleIds: [990004, 990005] })
        .catch(() => {}));
  }
}
function tt(r) {
  if (!/^[\w-]{11}$/.test(r?.videoId || "") || !Number.isFinite(r.duration) || r.duration <= 0)
    return [];
  let e = (r.tracks || []).filter(
      (s) =>
        (s.contentLength == null ||
          (Number.isSafeInteger(Number(s.contentLength)) && Number(s.contentLength) > 0)) &&
        (s.approxDurationMs == null || Math.abs(Number(s.approxDurationMs) / 1e3 - r.duration) < 3),
    ),
    t = (s) =>
      Number(s.averageBitrate) ||
      Math.round((Number(s.contentLength) * 8) / (Number(s.approxDurationMs) / 1e3 || r.duration)) ||
      Number(s.bitrate) ||
      0,
    o = e
      .filter((s) => /^audio\/mp4.*mp4a/.test(s.mimeType || "") && !s.isDrc)
      .sort(
        (s, n) => +!!n.audioTrack?.audioIsDefault - +!!s.audioTrack?.audioIsDefault || t(n) - t(s),
      )[0];
  if (!o) return [];
  let a = e
      .filter(
        (s) =>
          s.height > 0 &&
          /^video\/(?:mp4|webm)/.test(s.mimeType || "") &&
          /av01|vp0?9|avc[13]/.test(s.mimeType),
      )
      .sort(
        (s, n) =>
          (parseInt(n.qualityLabel) || n.height) - (parseInt(s.qualityLabel) || s.height) ||
          (n.fps || 0) - (s.fps || 0) ||
          t(n) - t(s),
      ),
    i = new Set();
  return a
    .filter((s) => {
      let n = parseInt(s.qualityLabel) || s.height;
      return i.has(n) ? !1 : (i.add(n), !0);
    })
    .map((s) => ({
      url: "https://www.youtube.com/watch?v=" + r.videoId + "#" + s.itag + "-" + o.itag,
      source: "youtube",
      protocol: "SABR",
      kind: "视频",
      downloadable: !0,
      name: r.title,
      poster: r.poster,
      videoId: r.videoId,
      videoItag: s.itag,
      audioItag: o.itag,
      audioXtags: o.xtags || "",
      width: s.width,
      height: s.height,
      fps: s.fps || 0,
      bitrate: t(s),
      format: s.qualityLabel || s.height + "p",
      duration: r.duration,
      estimatedSize:
        (Number(s.contentLength) || Math.ceil((t(s) * r.duration) / 8)) +
        (Number(o.contentLength) || Math.ceil((t(o) * r.duration) / 8)),
    }));
}
async function W(r, e) {
  let { info: t, captured: o } = await H(e, "sabr"),
    a = tt(t);
  return (
    a.length &&
      (await chrome.storage.session.set({
        youtubeStream: { ...o, videoId: e, formats: t.tracks, createdAt: Date.now() },
      })),
    a
  );
}
function j(r, e) {
  if (
    !r ||
    r.videoId !== e ||
    !Number.isFinite(r.duration) ||
    !r.expectedDuration ||
    Math.abs(r.expectedDuration - r.duration) > 3 ||
    !Number.isSafeInteger(r.size) ||
    r.size <= 0
  )
    return null;
  let t;
  try {
    t = new URL(r.url);
  } catch {
    return null;
  }
  return t.protocol !== "https:" ||
    t.username ||
    t.password ||
    t.port ||
    !t.hostname.endsWith(".googlevideo.com") ||
    t.pathname !== "/videoplayback" ||
    t.searchParams.has("range")
    ? null
    : {
        url: t.href,
        name: r.title,
        format: r.height + "p",
        kind: "视频",
        width: Number(r.width) || 0,
        height: Number(r.height) || 0,
        poster: r.thumbnail || "",
        protocol: "直链",
        size: r.size,
        downloadable: !0,
        source: "youtube",
        videoId: e,
        duration: r.duration,
      };
}
async function rt(r, e, t = fetch) {
  let o = j(r, e);
  if (!o) return [];
  let a = [o];
  for (let i of r.alternatives || []) {
    let s = j({ ...r, ...i }, e);
    if (!s || !i.height || a.some((l) => l.format === s.format)) continue;
    let n;
    try {
      let l = await t(s.url, {
        headers: { Range: "bytes=0-31" },
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(3500),
      });
      n = l.body?.getReader();
      let h =
        l.status === 206
          ? Number(l.headers.get("content-range")?.split("/")[1])
          : Number(l.headers.get("content-length"));
      if (!l.ok || !n || h !== s.size || !/^video\/mp4/i.test(l.headers.get("content-type") || ""))
        continue;
      let m = [];
      for (; m.length < 8;) {
        let { value: f, done: u } = await n.read();
        if (u) break;
        m.push(...f.subarray(0, 8 - m.length));
      }
      String.fromCharCode(...m.slice(4, 8)) === "ftyp" && a.push(s);
    } catch {
    } finally {
      await n?.cancel().catch(() => {});
    }
  }
  return a.sort((i, s) => parseInt(i.format) - parseInt(s.format));
}
function ot(r) {
  let e = document.querySelector("#movie_player"),
    t = e?.getPlayerResponse?.(),
    o = t?.videoDetails,
    a = t?.streamingData;
  return o?.videoId !== r ||
    o.isLiveContent ||
    t.playabilityStatus?.status !== "OK" ||
    a?.licenseInfos?.length ||
    e.querySelector("video")?.mediaKeys ||
    e.classList.contains("ad-showing")
    ? null
    : {
        videoId: r,
        title: o.title,
        expectedDuration: Number(o.lengthSeconds),
        thumbnail: o.thumbnail?.thumbnails?.at(-1)?.url,
        tracks: (a?.adaptiveFormats || [])
          .filter(
            (i) =>
              i.url &&
              !i.drmFamilies?.length &&
              !i.drmTrackType &&
              !i.isDrc &&
              !i.isDescriptive &&
              i.audioTrack?.audioIsDefault !== !1,
          )
          .map((i) => ({
            url: i.url,
            width: i.width,
            height: i.height,
            fps: i.fps,
            bitrate: i.bitrate,
            size: Number(i.contentLength),
            duration: Number(i.approxDurationMs) / 1e3,
            mimeType: i.mimeType,
          })),
      };
}
async function it(r, e, t = fetch) {
  if (!r?.tracks?.length) return [];
  let o = r.tracks.filter((u) => j({ ...r, ...u }, e)),
    a = (u, d) => (d.bitrate || 0) - (u.bitrate || 0),
    i = o.filter((u) => /^audio\/mp4\b/i.test(u.mimeType) && /mp4a/i.test(u.mimeType)).sort(a),
    s = o
      .filter(
        (u) =>
          u.height > 0 &&
          /^video\/mp4\b/i.test(u.mimeType) &&
          /avc[13]|av01|hvc1|hev1|vp09/i.test(u.mimeType),
      )
      .sort((u, d) => d.height - u.height || (d.fps || 0) - (u.fps || 0) || a(u, d));
  async function n(u, d) {
    let c;
    try {
      c = await t(u.url, {
        headers: { Range: "bytes=0-7" },
        credentials: "omit",
        redirect: "error",
        signal: AbortSignal.timeout(3500),
      });
      let p =
        c.status === 206
          ? /^bytes 0-7\/(\d+)$/.exec(c.headers.get("content-range"))?.[1]
          : c.headers.get("content-length");
      if (!c.ok || Number(p) !== u.size || c.headers.get("content-type")?.split(";")[0] !== d) return !1;
      let g = c.body.getReader(),
        w = [];
      try {
        for (; w.length < 8;) {
          let { done: b, value: y } = await g.read();
          if (b) break;
          w.push(...y.subarray(0, 8 - w.length));
        }
        return String.fromCharCode(...w.slice(4)) === "ftyp";
      } finally {
        (await g.cancel().catch(() => {}), g.releaseLock());
      }
    } catch {
      return !1;
    } finally {
      c?.body && !c.body.locked && (await c.body.cancel().catch(() => {}));
    }
  }
  let l;
  for (let u of i)
    if (await n(u, "audio/mp4")) {
      l = u;
      break;
    }
  if (!l) return [];
  let h = [...new Set(s.map((u) => u.height))],
    m = [];
  async function f(u) {
    for (let d of s.filter((c) => c.height === u)) {
      if (!(await n(d, "video/mp4"))) continue;
      let c = j({ ...r, ...d }, e);
      m.push({
        ...c,
        protocol: "DASH",
        fps: d.fps || 0,
        size: 0,
        estimatedSize: d.size + l.size,
        pair: { video: d.url, audio: l.url },
      });
      break;
    }
  }
  for (let u = 0; u < h.length; u += 4) await Promise.all(h.slice(u, u + 4).map(f));
  return m.sort((u, d) => d.height - u.height);
}
async function Y(r, e) {
  if (!/^[\w-]{11}$/.test(e || "")) throw Error("请打开具体的 YouTube 视频页。");
  let t,
    o = await W(r, e).catch((l) => {
      if (l.code === "LOGIN_REQUIRED") throw l;
      return ((t = l), []);
    });
  if (o.length) return o;
  let a = [];
  if (Number.isInteger(r) && r >= 0)
    try {
      a = await chrome.scripting.executeScript({
        target: { tabId: r },
        world: "MAIN",
        func: ot,
        args: [e],
      });
    } catch {}
  let i = await it(a[0]?.result, e),
    s = await Se(r, e, !0).catch(() => []);
  if (s.length)
    return [
      ...o,
      ...i.filter((l) => !o.some((h) => h.height === l.height)),
      ...s.filter((l) => ![...o, ...i].some((h) => h.height === l.height)),
    ];
  let n;
  try {
    n = await Se(r, e);
  } catch (l) {
    if (i.length) return i;
    throw t || l;
  }
  return [
    ...o,
    ...n.filter((l) => !o.some((h) => h.height === l.height)),
    ...i.filter((l) => ![...n, ...o].some((h) => h.height === l.height && (h.fps || 0) >= (l.fps || 0))),
  ];
}
async function Se(r, e, t = !1) {
  let { info: o } = await H(e, t ? "hls" : "progressive");
  return t ? ve(o) : rt(o, e);
}
function G(r) {
  let e;
  try {
    e = new URL(r);
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(e.protocol) || e.username || e.password || e.port) return null;
  let t;
  return (
    e.hostname === "youtu.be"
      ? (t = e.pathname.match(/^\/([\w-]+)\/?$/)?.[1])
      : [
          "youtube.com",
          "www.youtube.com",
          "m.youtube.com",
          "music.youtube.com",
          "www.youtube-nocookie.com",
          "youtube-nocookie.com",
        ].includes(e.hostname) &&
        (t =
          e.pathname === "/watch"
            ? e.searchParams.get("v")
            : e.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]+)\/?$/)?.[1]),
    /^[\w-]{11}$/.test(t || "") ? t : null
  );
}
function N(r) {
  let e;
  try {
    e = new URL(r.url);
  } catch {
    return null;
  }
  if (!["http:", "https:"].includes(e.protocol) || r.statusCode >= 300 || r.statusCode < 200)
    return null;
  let t = Object.fromEntries(
      (r.responseHeaders || []).map((n) => [n.name.toLowerCase(), n.value || ""]),
    ),
    o = (t["content-type"] || "").split(";")[0].toLowerCase();
  if (/^(text\/html|application\/json|text\/plain)$/.test(o)) return null;
  let a = e.pathname.split(".").pop().toLowerCase(),
    i =
      /mpegurl/.test(o) || a === "m3u8"
        ? "HLS"
        : /dash\+xml/.test(o) || a === "mpd"
          ? "DASH"
          : /^(m4s|ts)$/.test(a) || o === "video/mp2t"
            ? "片段"
            : "直链";
  if (
    i === "直链" &&
    !/^(video|audio)\//.test(o) &&
    !["mp4", "m4v", "webm", "mov", "mkv", "flv", "mp3", "m4a", "ogg", "wav", "flac", "aac"].includes(a)
  )
    return null;
  e.hash = "";
  let s;
  try {
    s = decodeURIComponent(e.pathname.split("/").pop()) || "媒体资源";
  } catch {
    s = "媒体资源";
  }
  return {
    url: e.href,
    name: s,
    kind:
      o.startsWith("audio/") || ["mp3", "m4a", "ogg", "wav", "aac", "flac"].includes(a)
        ? "音频"
        : "视频",
    protocol: i,
    downloadable: i === "直链",
    format: i === "直链" ? (o.split("/")[1] || a).toUpperCase() : i,
    size: Number(t["content-range"]?.split("/")[1] || t["content-length"]) || 0,
  };
}
function ae(historySince) {
  let r = [...document.querySelectorAll("video,audio")].map((t) => ({
      url: t.currentSrc || t.src || t.querySelector("source")?.src,
      width: t.videoWidth || 0,
      height: t.videoHeight || 0,
      playing: !t.paused && !t.ended,
      visible: t.getClientRects().length>0 && t.getBoundingClientRect().bottom>0 && t.getBoundingClientRect().top<innerHeight,
      kind: t.tagName === "AUDIO" ? "音频" : "视频",
    })),
    e = performance
      .getEntriesByType("resource")
      .filter(t=>!historySince || performance.timeOrigin+500>=historySince || performance.timeOrigin+t.startTime>=historySince-100)
      .slice(-500)
      .map((t) => ({ url: t.name, history: !0 }));
  return {
    pageUrl: location.href,
    poster:
      document.querySelector("video[poster]")?.poster ||
      document.querySelector('meta[property="og:image"]')?.content ||
      "",
    media: [...r, ...e],
  };
}
function Ee() {
  if (!/(^|\.)bilibili\.com$/.test(location.hostname)) return null;
  let r = window.__playinfo__?.data;
  if (!r?.dash || r.drm_tech_type) return null;
  let e = (t) => ({
    url: t.baseUrl || t.base_url,
    backups: t.backupUrl || t.backup_url || [],
    mime: t.mimeType || t.mime_type,
    codecs: t.codecs,
    height: t.height,
    width: t.width,
    bandwidth: t.bandwidth,
    frameRate: t.frameRate || t.frame_rate,
    id: t.id,
  });
  return {
    title: document.title,
    pageUrl: location.href,
    duration: r.dash.duration,
    video: (r.dash.video || []).slice(0, 60).map(e),
    audio: (r.dash.audio || []).slice(0, 20).map(e),
  };
}
function selectAudio(item, rate) {
  if (!rate) return item;
  const track = item.source === "bilibili" && item.pair && item.audioTracks?.find(x=>x.rate===rate);
  if (!track) throw Error("原音轨已不可用，请重新解析后选取音质。");
  return {...item, audioRate:rate, audioSize:track.size,
    pair:{...item.pair, audio:track.url, mirrors:{...item.pair.mirrors, audio:track.backups}}};
}
function K(r) {
  if (!r) return [];
  const ranked=track=>{
    const [url,...backups]=biliSources(track.url,track.backups);
    return {...track,url,backups};
  };
  let e = (a) => {
      try {
        let i = new URL(a);
        return (
          i.protocol === "https:" &&
          /(^|\.)(bilivideo\.com|bilivideo\.cn|bilibili\.com|hdslb\.com)$/.test(i.hostname)
        );
      } catch {
        return !1;
      }
    },
    tracks = (r.audio || [])
      .map(ranked)
      .filter((a) => e(a.url) && /^mp4a/.test(a.codecs || ""))
      .sort((a, i) => (i.bandwidth || 0) - (a.bandwidth || 0))
      .filter((a,index,all)=>index === all.findIndex(b=>b.bandwidth===a.bandwidth)),
    t = tracks[0];
  if (!t) return [];
  let o = new Set();
  return (r.video || [])
    .map(ranked)
    .map((a) => {
      let [i, s = 1] = String(a.frameRate || a.fps || 0)
        .split("/")
        .map(Number);
      return { ...a, fps: Number.isFinite(i / s) ? i / s : 0 };
    })
    .filter((a) => e(a.url) && /^(avc1|avc3|hev1|hvc1|av01)(\.|$)/.test(a.codecs || ""))
    .sort(
      (a, i) =>
        (i.height || 0) - (a.height || 0) ||
        (i.fps || 0) - (a.fps || 0) ||
        (i.bandwidth || 0) - (a.bandwidth || 0),
    )
    .filter((a) => (o.has(a.height) ? !1 : (o.add(a.height), !0)))
    .map((a) => ({
      url: a.url,
      name: r.title.replace(/_哔哩哔哩.*$/, ""),
      kind: "视频",
      protocol: "DASH",
      format: (a.height || "?") + "P",
      width: a.width || 0,
      height: a.height || 0,
      is4k: a.width >= 3840 || a.height >= 2160,
      fps: a.fps || 0,
      bitrate: a.bandwidth || 0,
      size: 0,
      estimatedSize: Math.ceil((((a.bandwidth || 0) + (t.bandwidth || 0)) * (r.duration || 0)) / 8),
      audioTracks: tracks.map(track=>({url:track.url, backups:track.backups, rate:track.bandwidth || 0,
        size:Math.ceil(((track.bandwidth || 0) * (r.duration || 0)) / 8)})),
      audioSize: Math.ceil(((t.bandwidth || 0) * (r.duration || 0)) / 8),
      duration: Number(r.duration) || 0,
      downloadable: !0,
      pair: { video: a.url, audio: t.url,mirrors:{video:a.backups,audio:t.backups} },
      cid: String(r.cid||biliCid(a.url)||""),
      pageUrl:r.pageUrl,
      source: "bilibili",
    }));
}
// 页面切换时允许新请求立即开始，慢请求只能写回原来的读取会话。
const scans=new Map();
function Ie(r,e) {
  if (scans.has(e.sessionId)) return scans.get(e.sessionId);
  const run=(async()=>{
      const t=new URL(r.url||e.pageUrl);
      if (isX(t.href)) {
        const data=await xPage(t.href,r,e);
        await A(current=>current?.enabled && current.sessionId===e.sessionId
          ? {...current,...data,checkedAt:Date.now()} : null);
        return;
      }
      let a = G(t.href);
      if (a || ["www.youtube.com", "m.youtube.com", "youtube.com"].includes(t.hostname)) {
        if (
          e.youtubeAttempt === a &&
          e.youtubeChecked &&
          (e.items.some((u) => u.source === "youtube") || Date.now() - e.youtubeChecked < 6e4)
        )
          return;
        let m = [],
          f = "";
        try {
          m = await Y(r.id, a);
        } catch (u) {
          f = u.message;
        }
        await A((u) => {
          if (u?.enabled && u.sessionId===e.sessionId)
            return { ...u, items: m, scanWarning: f, youtubeAttempt: a, youtubeChecked: Date.now(),checkedAt:Date.now() };
        });
        return;
      }
      let i,
        s = "";
      try {
        i = await chrome.scripting.executeScript({ target: { tabId: r.id, allFrames: !0 }, func: ae,args:[e.historySince||0] });
      } catch {
        try {
          i = await chrome.scripting.executeScript({ target: { tabId: r.id }, func: ae,args:[e.historySince||0] });
        } catch (m) {
          ((s = "页面暂不可读，请等待加载完成后重新读取。"), (i = []));
        }
      }
      let n = [];
      if (/^https:\/\/([\w-]+\.)?bilibili\.com\//.test(r.url || ""))
        try {
          let [m] = await chrome.scripting.executeScript({
            target: { tabId: r.id },
            world: "MAIN",
            func: Ee,
          });
          n = m.result?.pageUrl===r.url ? K(m.result) : [];
        } catch (m) {
          s = "播放信息读取失败：" + m.message;
        }
      // 先保留当前播放器，再用最近的播放记录补足。重复请求不能挤掉主视频，也不应重复探测。
      const all=i.flatMap(m=>m.result?.media||[]).filter(m=>N({url:m.url,statusCode:200}));
      const visible=all.filter(m=>!m.history).sort((a,b)=>Number(b.playing)-Number(a.playing) ||
        Number(b.visible)-Number(a.visible) || (b.width*b.height)-(a.width*a.height));
      const history=all.filter(m=>m.history).reverse();
      const unique=new Map();
      for (const item of [...visible,...history]) {
        if (!unique.has(item.url)) unique.set(item.url,item);
        if (unique.size===24) break;
      }
      let l = [...unique.values()].reverse(),
        h = await Promise.all(
          l.map(async (m) => {
            let f = N({ url: m.url, statusCode: 200 });
            if (m.history && f.downloadable && !e.items.some((u) => u.url === f.url))
              try {
                let u = await fetch(f.url, {
                  method: "HEAD",
                  credentials: "omit",
                  signal: AbortSignal.timeout(3e3),
                });
                f = N({
                  url: f.url,
                  statusCode: u.status,
                  responseHeaders: [...u.headers].map(([d, c]) => ({ name: d, value: c })),
                });
              } catch {
                return null;
              }
            return f
              ? { ...f, ...(m.kind ? { kind: m.kind, width: m.width, height: m.height } : {}) }
              : null;
          }),
        );
      await A((m) => {
        if (m?.enabled && m.sessionId===e.sessionId) {
          m.checkedAt=Date.now();
          m.poster = i[0]?.result?.poster || "";
          // 新资源插在列表头部，先处理历史项，保证主播放器仍为首选。
          const fresh=new Set(h.filter(Boolean).map(f=>f.url));
          const prior=new Map(m.items.filter(f=>fresh.has(f.url)).map(f=>[f.url,f]));
          m.items=m.items.filter(f=>!fresh.has(f.url));
          for (const f of h) if (f) {
            const old=prior.get(f.url);
            ne(m,{...old,...f,poster:m.poster,size:f.size||old?.size||0});
          }
          for (let f of n) ne(m, { ...f, poster: m.poster });
          return ((m.scanWarning = s), m);
        }
      });
  })().finally(()=>scans.delete(e.sessionId));
  scans.set(e.sessionId,run);
  return run;
}
var se = Promise.resolve();
function A(r) {
  let e = se.then(async () => {
    let t = (await chrome.storage.session.get("sniff")).sniff,
      o = await r(t);
    return (o && (await chrome.storage.session.set({ sniff: o })), o);
  });
  return ((se = e.catch(() => {})), e);
}
function ne(r, e) {
  let t = r.items.findIndex((o) => o.url === e.url);
  return (
    t >= 0 ? (!r.items[t].pair || e.pair) && (r.items[t] = { ...r.items[t], ...e }) : r.items.unshift(e),
    (r.items = r.items.slice(0, 60)),
    r
  );
}
function onMediaHeaders(request) {
  if (request.tabId<0 || /\.googlevideo\.com$/i.test(new URL(request.url).hostname)) return;
  const item=N(request);
  if (!item) return;
  A(current=>{
    if (!current?.enabled || current.tabId!==request.tabId || request.timeStamp<current.startedAt) return;
    if (isX(current.pageUrl)) {
      const candidate=xResource(item.url);
      if (!candidate) return;
      const list=current.xResources||[];
      if (!list.includes(candidate.url)) return {...current,xResources:[...list.slice(-39),candidate.url]};
      return;
    }
    return ne(current,item);
  }).catch(()=>{});
}
// 仅在用户已经同意网页读取权限后启用网络监听，首次安装时不产生缺少主机权限的错误。
const sniffOrigins={origins:["http://*/*","https://*/*"]};
async function syncListeners() {
  const granted=await chrome.permissions.contains(sniffOrigins);
  if (granted && !chrome.webRequest.onHeadersReceived.hasListener(onMediaHeaders)) {
    chrome.webRequest.onHeadersReceived.addListener(onMediaHeaders,
      {urls:sniffOrigins.origins,types:["media","xmlhttprequest","other"]},["responseHeaders"]);
  }
  if (!granted) {
    chrome.webRequest.onHeadersReceived.removeListener(onMediaHeaders);
    await A(s=>s?.enabled?{enabled:false,items:[]}:null);
  }
  return granted;
}
chrome.permissions.onAdded.addListener(()=>syncListeners().catch(()=>{}));
chrome.permissions.onRemoved.addListener(()=>syncListeners().catch(()=>{}));
syncListeners().catch(()=>{});
const pageChanges=new Map();
chrome.tabs.onActivated.addListener(({tabId,windowId})=>{
  A(s=>s?.enabled && s.windowId===windowId && s.tabId!==tabId ? {enabled:false,items:[]}:null).catch(()=>{});
});
chrome.tabs.onUpdated.addListener((tabId,change)=>{
  if (!change.url && change.status!=="loading") return;
  if (change.url) {
    pageChanges.set(tabId,Date.now());
    if(pageChanges.size>64) pageChanges.delete(pageChanges.keys().next().value);
  }
  A(s=>s?.tabId===tabId && (change.url?s.pageUrl!==change.url:change.status==="loading")
    ? {enabled:false,items:[],pageUrl:change.url||""}:null).catch(()=>{});
});
chrome.tabs.onRemoved.addListener(tabId=>{
  pageChanges.delete(tabId);
  A(s=>s?.tabId===tabId?{enabled:false,items:[]}:null).catch(()=>{});
});
async function activePage(data={}) {
  const [tab]=await chrome.tabs.query({active:true,...(Number.isInteger(data.windowId)?{windowId:data.windowId}:{currentWindow:true})});
  if (data.tabId!=null && (tab?.id!==data.tabId || tab.url!==data.pageUrl)) return null;
  return tab;
}
async function V(action,data={}) {
  if (action==="sniff-stop") return A(current=>current?.enabled && data.sessionId===current.sessionId &&
    data.tabId===current.tabId ? {enabled:false,items:[]} : null);
  const tab=await activePage(data);
  const empty={enabled:false,items:[],pageUrl:tab?.url||""};
  if (!tab?.id || !/^https?:\/\//.test(tab.url||"")) {
    if (action==="sniff-status") return empty;
    throw Error(tab?"请先打开普通视频网页，浏览器内部页面无法读取。":"当前标签页已变化，请重新读取。");
  }
  const matches=s=>s?.enabled && s.tabId===tab.id && s.pageUrl===tab.url && !!s.sessionId;
  let scan;
  if (action==="sniff-start") {
    if (!await syncListeners()) throw Error("请允许网页访问后再读取当前页。");
    const change=pageChanges.get(tab.id);
    const sessionId=/^[a-f0-9-]{36}$/.test(data.sessionId)?data.sessionId:crypto.randomUUID();
    scan=await A(()=>({enabled:true,tabId:tab.id,windowId:tab.windowId,sessionId,
      pageUrl:tab.url,title:tab.title||"",items:[],startedAt:Date.now(),historySince:change||0}));
  } else {
    await se;
    scan=(await chrome.storage.session.get("sniff")).sniff;
    if (!matches(scan)) return empty;
  }
  if (action==="sniff-start" || Date.now()-(scan.checkedAt||0)>2200) await Ie(tab,scan);
  await se;
  const active=await activePage({tabId:tab.id,windowId:tab.windowId,pageUrl:tab.url});
  const current=(await chrome.storage.session.get("sniff")).sniff;
  return active && matches(current) && current.sessionId===scan.sessionId ? current : empty;
}
var I = {
  ...videoSites,
  douyin: {
    name: "抖音",
    referer: "https://www.douyin.com/",
    domains: ["douyinvod.com", "douyin.com", "iesdouyin.com", "byteimg.com", "zjcdn.com"],
  },
  xiaohongshu: {
    name: "小红书",
    referer: "https://www.xiaohongshu.com/",
    domains: ["xhscdn.com", "xiaohongshu.com"],
  },
  weibo: {
    name: "微博",
    referer: "https://weibo.com/",
    domains: ["weibocdn.com", "sinaimg.cn", "sina.com.cn", "miaopai.com", "weibo.com", "weibo.cn"],
  },
  tiktok: {
    name: "TikTok",
    referer: "https://www.tiktok.com/",
    domains: ["tiktok.com", "tiktokcdn.com", "tiktokcdn-us.com", "tiktokcdn-eu.com", "tiktokv.com"],
  },
};
async function Ae(r) {
  if (
    location.hostname !== "www.douyin.com" ||
    !/^\d{10,22}$/.test(r) ||
    /验证码|安全限制/.test(document.title)
  )
    return null;
  let e = await fetch("/aweme/v1/web/aweme/detail/?aweme_id=" + r, {
    credentials: "include",
    signal: AbortSignal.timeout(12e3),
  });
  if (!e.ok) return { status: e.status };
  let t = (await e.json()).aweme_detail;
  return t && String(t.aweme_id) === r
    ? { status: e.status, aweme_detail: { aweme_id: t.aweme_id, desc: t.desc, video: t.video } }
    : null;
}
function Te(r) {
  let e =
    String(r || "")
      .trim()
      .match(/https?:\/\/[^\s<>]+/g) || [];
  if (e.length !== 1) throw Error("请一次粘贴一个视频链接。");
  return e[0].replace(/[。，，；！？、）)\]】]+$/, "");
}
function S(r) {
  try {
    let e = new URL(r);
    if (!/^https?:$/.test(e.protocol) || e.username || e.password || e.port) return null;
    let t = e.hostname,
      o,
      a,
      i = "post";
    if (["www.tiktok.com", "tiktok.com", "m.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"].includes(t))
      return (
        (e.protocol = "https:"),
        ["vm.tiktok.com", "vt.tiktok.com"].includes(t) || /^\/t\/[\w-]+\/?$/.test(e.pathname)
          ? { source: "tiktok", short: !0, url: e.href }
          : ((o =
              e.pathname.match(
                /\/(?:video|share\/video|embed(?:\/v2)?|player\/v1)\/(\d{10,22})(?:\/|$)/,
              )?.[1] || e.pathname.match(/^\/v\/(\d{10,22})\.html$/)?.[1]),
            /\/photo\//.test(e.pathname)
              ? (i = "photo")
              : /\/live\/?$/.test(e.pathname)
                ? (i = "live")
                : o || (i = "unsupported"),
            { source: "tiktok", id: o, type: i, url: e.href })
      );
    if (
      [
        "www.douyin.com",
        "douyin.com",
        "www.iesdouyin.com",
        "iesdouyin.com",
        "jingxuan.douyin.com",
        "open.douyin.com",
      ].includes(t)
    )
      ((o =
        e.pathname.match(/\/(?:share\/|m\/)?video\/(\d+)/)?.[1] ||
        e.searchParams.get("modal_id") ||
        (t === "open.douyin.com" && e.pathname === "/player/video" ? e.searchParams.get("vid") : null)),
        (a = "douyin"));
    else if (["www.xiaohongshu.com", "xiaohongshu.com"].includes(t))
      ((o = e.pathname.match(/\/(?:explore|discovery\/item)\/([a-f\d]{24})(?:\/|$)/i)?.[1]),
        (a = "xiaohongshu"));
    else if (/(^|\.)weibo\.(com|cn)$/.test(t) || t==="t.cn") return globalThis.JiyingWeibo.parse(e);
    else if (["v.douyin.com", "xhslink.com", "www.xhslink.com"].includes(t))
      return {
        source: t === "v.douyin.com" ? "douyin" : "xiaohongshu",
        short: !0,
        url: e.href,
      };
    if (!o || !a) return null;
    if (a === "douyin") {
      if (!/^\d{10,22}$/.test(o)) return null;
      e.href = "https://www.douyin.com/video/" + o;
    }
    return (
      { source: a, id: o, type: i, url: e.href }
    );
  } catch {
    return null;
  }
}
function z(r, e) {
  try {
    let t = I[e];
    if (!t || typeof r != "string" || !r) return null;
    let o = new URL(r, t.referer);
    return (
      o.protocol === "http:" && (o.protocol = "https:"),
      o.protocol !== "https:" ||
      o.username ||
      o.password ||
      o.port ||
      !t.domains.some((a) => o.hostname === a || o.hostname.endsWith("." + a))
        ? null
        : ((o.hash = ""), o.href)
    );
  } catch {
    return null;
  }
}
function J(r, e) {
  let t = [r],
    o = new Set(),
    a = 0;
  for (; t.length && a++ < 6e3;) {
    let i = t.shift();
    if (!(!i || typeof i != "object" || o.has(i))) {
      if ((o.add(i), e(i))) return i;
      for (let s of Object.values(i)) s && typeof s == "object" && t.push(s);
    }
  }
  return null;
}
var E = (r) => (Array.isArray(r) ? r : []);
function _(r, e) {
  let t = S(r);
  if (!t || t.short) return { media: [] };
  let { source: o, id: a } = t,
    i = I[o],
    s = [],
    n = "",
    l = "",
    h = 0,
    m;
  function f(u, d = {}) {
    let c = [...new Set([u, ...E(d.backups)].map((y) => z(y, o)).filter(Boolean))];
    if (!c.length) return;
    let p = Number(d.width) || 0,
      g = Number(d.height) || 0,
      w = Number(d.fps) || 0,
      b = p && g ? Math.min(p, g) : 0;
    s.push({
      url: c[0],
      urls: c,
      kind: "视频",
      source: o,
      requiresMux: !0,
      downloadable: d.downloadable !== !1,
      width: p,
      height: g,
      fps: w,
      bitrate: Number(d.bitrate) || 0,
      size: Number(d.size) || 0,
      estimatedSize: Number(d.estimatedSize) || 0,
      format: b ? b + "p" + (w > 30 ? Math.round(w) : "") : "MP4",
      duration: h,
      pair: d.pair,
      protocol: d.pair ? "DASH" : "MP4",
    });
  }
  if (o === "douyin") {
    let u = J(e, (w) => String(w.aweme_id || w.awemeId || w.id) === a && w.video);
    if (!u) return { media: [] };
    let d = u.video;
    ((n = u.desc || u.title || ""),
      (h = (Number(d.duration) || 0) / 1e3),
      (l = d.cover?.url_list?.[0] || ""));
    let c = E(d.bit_rate_audio)
        .map((w) => w?.audio_meta)
        .filter((w) => w?.url_list)
        .sort((w, b) => (b.bitrate || 0) - (w.bitrate || 0))[0],
      p = c && [c.url_list.main_url, c.url_list.backup_url].map((w) => z(w, o)).find(Boolean),
      g = E(d.bit_rate).length ? d.bit_rate : [{ play_addr: d.play_addr, format: "mp4" }];
    for (let w of g) {
      let b = w?.play_addr;
      if (!b) continue;
      let y = E(b.url_list),
        T = String(w.format).toLowerCase() === "dash",
        R = T && p ? { video: y.map((M) => z(M, o)).find(Boolean), audio: p } : void 0;
      if (T && !R) {
        f(y[0], { ...b, backups: y.slice(1), fps: w.FPS, bitrate: w.bit_rate, downloadable: !1 });
        continue;
      }
      f(y[0], {
        ...b,
        backups: y.slice(1),
        size: b.data_size,
        fps: w.FPS,
        bitrate: w.bit_rate,
        pair: R,
        estimatedSize: T ? (Number(b.data_size) || 0) + (Number(c?.size) || 0) : 0,
      });
    }
  } else if (o === "tiktok") {
    if (t.type !== "post") return { media: [] };
    let u =
      e?.__DEFAULT_SCOPE__?.["webapp.video-detail"]?.itemInfo?.itemStruct ||
      e?.ItemModule?.[a] ||
      J(e, (g) => String(g.id) === a && g.video);
    if (!u?.video || String(u.id) !== a || u.imagePost || Number(u.video.duration) <= 0)
      return { media: [] };
    let d = u.video;
    ((n = u.desc || ""), (l = d.cover || d.originCover || ""), (h = Number(d.duration) || 0));
    for (let g of E(d.bitrateInfo)) {
      let w = g?.PlayAddr,
        b = E(w?.UrlList);
      w &&
        f(b[0], {
          backups: b.slice(1),
          width: w.Width,
          height: w.Height,
          size: w.DataSize,
          fps: g.FPS || d.fps,
          bitrate: g.Bitrate,
          downloadable: !/bytevc2|h266|vvc/i.test(g.CodecType || w.UrlKey || ""),
        });
    }
    let c =
      typeof d.playAddr == "string"
        ? [d.playAddr]
        : E(d.playAddr).map((g) => (typeof g == "string" ? g : g?.src));
    for (let g of c) f(g, { width: d.width, height: d.height, fps: d.fps, bitrate: d.bitrate });
    let p =
      typeof d.downloadAddr == "string"
        ? d.downloadAddr
        : d.downloadAddr?.download || d.downloadAddr?.url;
    p && f(p);
  } else if (o === "xiaohongshu") {
    let u =
      e?.note?.noteDetailMap?.[a]?.note ||
      J(e, (p) => String(p.noteId || p.note_id || p.id) === a && p.video) ||
      E(e?.data?.items).find((p) => p?.id === a)?.note_card;
    if (!u?.video) return { media: [] };
    ((n = u.title || u.desc || ""), (l = u.imageList?.[0]?.urlDefault || ""));
    let d = u.video.media?.stream || {};
    for (let p of Object.values(d))
      for (let g of E(p))
        g &&
          ((h = (Number(g.duration) || 0) / 1e3),
          f(g.masterUrl, {
            ...g,
            backups: g.backupUrls,
            bitrate: g.videoBitrate || g.avgBitrate,
            downloadable: g.audioCodec !== "none",
          }));
    let c = u.video.consumer?.originVideoKey;
    typeof c == "string" && c && !c.includes("..") && f("https://sns-video-bd.xhscdn.com/" + c);
  } else {
    let u = e?.data?.Component_Play_Playinfo;
    u && /^\d{5,20}$/.test(String(u.mid)) && (m = "https://m.weibo.cn/status/" + u.mid);
    let d = Array.isArray(e) ? e[0] : e,
      c =
        d?.status ||
        J(d, (p) => (String(p.idstr || p.id) === a || p.bid === a || p.mblogid === a) && p.page_info);
    if (c) {
      let p = c.page_info?.media_info || {};
      ((n = p.video_title || c.status_title || c.text_raw || ""),
        (l = c.page_info?.page_pic || ""),
        (h = Number(p.duration) || 0));
      for (let g of E(p.playback_list)) {
        let w = g?.play_info;
        w &&
          f(w.url, { ...w, bitrate: w.bitrate, size: w.size, downloadable: w.audio_codecs !== "none" });
      }
      if (!s.length)
        for (let g of ["stream_url_hd", "mp4_1080p_mp4", "mp4_720p_mp4", "mp4_hd_url", "stream_url"])
          p[g] && f(p[g]);
    }
  }
  return (
    s.sort(
      (u, d) =>
        Math.min(d.width, d.height) - Math.min(u.width, u.height) ||
        (d.fps || 0) - (u.fps || 0) ||
        (d.bitrate || 0) - (u.bitrate || 0),
    ),
    {
      pageUrl: t.url,
      title: typeof n == "string" ? n.replace(/<[^>]*>/g, "").trim() : i.name + "视频",
      poster: l,
      media: s,
      nextUrl: m,
    }
  );
}
const mediaRuleIds=[990001,990002,...Array.from({length:8},(_,i)=>991100+i)];
function ce(r, e, t = "bilibili") {
  let o = I[t];
  const tracks=t==="bilibili"?["video","audio"].map(key=>pairSources(r,key)):[[r.video],[r.audio]];
  if(tracks.some(list=>!list.length))throw Error("缺少受支持的平台媒体地址。");
  return [...new Set(tracks.flat())].map((a, i) => {
    let s = new URL(a);
    if (
      !(t === "bilibili"
        ? s.protocol === "https:" &&
          !s.username &&
          !s.password &&
          /(^|\.)(bilivideo\.com|bilivideo\.cn|bilibili\.com|hdslb\.com)$/.test(s.hostname)
        : !!z(a, t))
    )
      throw Error("播放地址不是受支持的平台媒体来源。");
    return {
      id: 991100 + i,
      priority: 1,
      action: {
        type: "modifyHeaders",
        requestHeaders: [
          { header: "Referer", operation: "set", value: o?.referer || "https://www.bilibili.com/" },
        ],
      },
      condition: {
        regexFilter: "^" + (s.origin + s.pathname).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?:\\?|$)",
        initiatorDomains: [e],
        resourceTypes: ["xmlhttprequest", "other"],
      },
    };
  });
}
function ue(r) {
  let e;
  try {
    e = new URL(r);
  } catch {
    return null;
  }
  if (
    e.protocol !== "https:" ||
    e.username ||
    e.password ||
    e.port ||
    !["www.bilibili.com", "m.bilibili.com", "bilibili.com"].includes(e.hostname)
  )
    return null;
  let t = /^\/video\/(BV[0-9A-Za-z]{10}|av\d+)\/?$/.exec(e.pathname);
  if (!t) return null;
  let o = Number(e.searchParams.get("p") || 1);
  return !Number.isSafeInteger(o) || o < 1 ? null : { id: t[1], part: o };
}
var Ne = Promise.resolve();
function Re(r) {
  let e = Ne.then(() => at(r));
  return ((Ne = e.catch(() => {})), e);
}
async function at(r) {
  let e = new URL(r);
  if (e.hostname === "b23.tv" && e.protocol === "https:") {
    let a = await fetch(e.href, { credentials: "include", signal: AbortSignal.timeout(15e3) });
    (await a.body?.cancel(), (e = new URL(a.url)));
  }
  let t = ue(e.href);
  if (!t) throw Error("请输入 B 站视频链接或 b23.tv 视频短链接。");
  async function o(a, i) {
    let s = await fetch("https://api.bilibili.com" + a + "?" + new URLSearchParams(i), {
      credentials: "include",
      signal: AbortSignal.timeout(15e3),
    });
    if (!s.ok) throw Error("B 站暂时无法读取（" + s.status + "），请稍后重试。");
    let n = await s.json();
    if (n.code !== 0) throw Error("B 站返回：" + (n.message || "此视频暂时无法读取。"));
    return n.data;
  }
  await chrome.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [990006],
    addRules: [
      {
        id: 990006,
        priority: 1,
        action: {
          type: "modifyHeaders",
          requestHeaders: [{ header: "Referer", operation: "set", value: "https://www.bilibili.com/" }],
        },
        condition: {
          initiatorDomains: [chrome.runtime.id],
          requestDomains: ["api.bilibili.com"],
          resourceTypes: ["xmlhttprequest"],
        },
      },
    ],
  });
  try {
    let a = t.id.startsWith("BV") ? { bvid: t.id } : { aid: t.id.slice(2) },
      i = await o("/x/web-interface/view", a),
      s = i.pages?.find((d) => d.page === t.part),
      n = s?.cid || (t.part === 1 ? i.cid : null);
    if (!n) throw Error("此视频不存在指定的分 P。");
    let l = await o("/x/player/playurl", {
        bvid: i.bvid,
        cid: String(n),
        qn: "127",
        fnval: "4048",
        fourk: "1",
      }),
      h = i.title + (t.part > 1 || i.pages?.length > 1 ? " · P" + t.part + " " + (s?.part || "") : ""),
      m = (d) => ({
        url: d.baseUrl || d.base_url,
        backups: d.backupUrl || d.backup_url || [],
        codecs: d.codecs,
        width: d.width,
        height: d.height,
        bandwidth: d.bandwidth,
        frameRate: d.frameRate || d.frame_rate,
      }),
      f =
        l.dash && !l.drm_tech_type
          ? {
              title: h,
              cid:n,
              duration: l.dash.duration,
              video: (l.dash.video || []).map(m),
              audio: (l.dash.audio || []).map(m),
            }
          : null,
      u = K(f).map((d) => ({
        ...d,
        poster: i.pic || "",
        pageUrl: "https://www.bilibili.com/video/" + i.bvid + "/?p=" + t.part,
      }));
    if (!u.length) throw Error("此视频未提供可下载的完整音画轨道。" + (l.message || ""));
    return {
      ...listBiliParts(i, t.part),
      title: h,
      poster: i.pic || "",
      pageUrl: "https://www.bilibili.com/video/" + i.bvid + "/?p=" + t.part,
      items: u,
    };
  } finally {
    await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [990006] }).catch(() => {});
  }
}
function st(r, e) {
  if (location.hostname !== "www.xiaohongshu.com") return null;
  if (/安全限制|访问受限|验证码/.test(document.title)) return { error: "小红书当前限制了页面访问。" };
  let t = location.pathname.match(/\/(?:explore|discovery\/item)\/([a-f\d]{24})/i)?.[1];
  if (!t || (r && t !== r)) return null;
  let o = window.__INITIAL_STATE__?.note?.noteDetailMap?.[t]?.note,
    a = document.querySelector("video");
  return a?.mediaKeys
    ? { error: "此视频使用受保护的播放方式。" }
    : (e && a && ((a.muted = !0), a.paused && a.play().catch(() => {})),
      o?.video
        ? {
            url: location.href,
            complete: document.readyState === "complete",
            data: JSON.parse(
              JSON.stringify({
                id: t,
                title: o.title || o.desc,
                video: o.video,
                imageList: o.imageList?.slice(0, 1),
              }),
            ),
          }
        : null);
}
async function Ue(r) {
  let e = S(r);
  if (e?.source !== "xiaohongshu") throw Error("请输入完整的小红书分享链接。");
  let t,
    o,
    a = "",
    i = 0,
    s;
  try {
    if (
      (e.id &&
        ([o] = await chrome.tabs.query({
          url: [
            "https://www.xiaohongshu.com/explore/" + e.id + "*",
            "https://www.xiaohongshu.com/discovery/item/" + e.id + "*",
          ],
        })),
      !o)
    ) {
      if (
        ((t = await chrome.windows.create({
          url: "about:blank",
          type: "popup",
          state: "minimized",
          focused: !1,
        })),
        (o = t?.tabs?.[0]),
        !Number.isInteger(o?.id) || o.id < 0)
      )
        throw Error("浏览器未能创建临时解析页。");
      (await chrome.tabs.update(o.id, { muted: !0, autoDiscardable: !1 }),
        await chrome.tabs.update(o.id, { url: e.url }));
    }
    let n = Date.now();
    for (; Date.now() - n < 8e3;) {
      let [l] = await chrome.scripting
          .executeScript({ target: { tabId: o.id }, world: "MAIN", func: st, args: [e.id || "", !!t] })
          .catch(() => []),
        h = l?.result;
      if (h?.error) throw Error(h.error);
      if (h?.data) {
        let m = _(h.url, h.data);
        if (m.media.length) {
          s = m;
          let f = JSON.stringify(m.media),
            u;
          try {
            u = JSON.parse(h.data.video.mediaV2 || "{}");
          } catch {}
          let d = Math.min(Number(u?.video?.width) || 0, Number(u?.video?.height) || 0),
            c = Math.max(...m.media.map((p) => Math.min(p.width, p.height)));
          if (f !== a) ((a = f), (i = Date.now()));
          else if ((h.complete || m.media.length > 1) && Date.now() - i >= 600 && (!d || c >= d - 2))
            return m;
        }
      }
      await new Promise((m) => setTimeout(m, 200));
    }
    if (s) return s;
    throw Error("小红书未返回可读取的视频，请确认分享链接仍有效。");
  } finally {
    if (t) {
      let n = await chrome.windows.get(t.id).catch(() => null);
      (!n || !n.focused || n.state === "minimized") &&
        (await chrome.windows.remove(t.id).catch(() => {}));
    }
  }
}
function nt(r, e) {
  if (!["www.tiktok.com", "m.tiktok.com"].includes(location.hostname)) return null;
  let t = location.pathname.match(/\/(?:video|embed(?:\/v2)?|player\/v1)\/(\d{10,22})/)?.[1];
  if (!t || (r && t !== r)) return null;
  let o;
  for (let i of ["__UNIVERSAL_DATA_FOR_REHYDRATION__", "SIGI_STATE", "sigi-persisted-data"])
    try {
      let s = JSON.parse(document.getElementById(i)?.textContent || "{}");
      if (
        ((o = s.__DEFAULT_SCOPE__?.["webapp.video-detail"]?.itemInfo?.itemStruct || s.ItemModule?.[t]),
        o)
      )
        break;
    } catch {}
  if (!o)
    return /verify to continue|security check|captcha|access denied|验证码/i.test(document.title)
      ? { error: "TikTok 当前要求验证，未取得可下载的视频。" }
      : null;
  if (String(o.id) !== t) return null;
  let a = document.querySelector("video");
  return a?.mediaKeys
    ? { error: "此 TikTok 视频使用受保护的播放方式。" }
    : (e && a && ((a.muted = !0), a.paused && a.play().catch(() => {})),
      {
        url: location.href,
        data: JSON.parse(
          JSON.stringify({ id: o.id, desc: o.desc, video: o.video, imagePost: o.imagePost }),
        ),
      });
}
async function _e(r) {
  let e = S(r);
  if (e?.source !== "tiktok" || (!e.short && e.type !== "post"))
    throw Error("请输入 TikTok 视频分享链接。");
  let t,
    o,
    a = "",
    i = 0,
    s;
  try {
    if (
      (e.id &&
        (o = (await chrome.tabs.query({ url: ["https://www.tiktok.com/*"] })).find(
          (h) => S(h.url)?.id === e.id,
        )),
      !o)
    ) {
      if (
        ((t = await chrome.windows.create({
          url: "about:blank",
          type: "popup",
          state: "minimized",
          focused: !1,
        })),
        (o = t?.tabs?.[0]),
        !Number.isInteger(o?.id) || o.id < 0)
      )
        throw Error("浏览器未能创建 TikTok 临时解析页。");
      (await chrome.tabs.update(o.id, { muted: !0, autoDiscardable: !1 }),
        await chrome.tabs.update(o.id, { url: e.url }));
    }
    let n = Date.now();
    for (; Date.now() - n < 12e3;) {
      let [l] = await chrome.scripting
          .executeScript({ target: { tabId: o.id }, world: "MAIN", func: nt, args: [e.id || "", !!t] })
          .catch(() => []),
        h = l?.result;
      if (h?.error) throw Error(h.error);
      if (h?.data) {
        let m = _(h.url, h.data);
        if (m.media.length) {
          s = m;
          let f = JSON.stringify(m.media);
          if (f !== a) ((a = f), (i = Date.now()));
          else if (Date.now() - i >= 600) return m;
        }
      }
      await new Promise((m) => setTimeout(m, 200));
    }
    if (s) return s;
    throw Error("TikTok 未返回可读取的视频，请确认链接可正常播放。");
  } finally {
    if (t) {
      let n = await chrome.windows.get(t.id).catch(() => null);
      (!n || !n.focused || n.state === "minimized") &&
        (await chrome.windows.remove(t.id).catch(() => {}));
    }
  }
}
function ct(r, e) {
  let t = new URL(r, e);
  if (
    !["http:", "https:"].includes(t.protocol) ||
    t.username ||
    t.password ||
    (e && t.origin !== new URL(e).origin)
  )
    throw Error("播放清单含有不支持的跨来源地址。");
  return ((t.hash = ""), t.href);
}
function Q(r) {
  try {
    return /\.m3u8$/i.test(new URL(ct(r)).pathname);
  } catch {
    return !1;
  }
}
async function ut(r) {
  if (r?.source !== "douyin") return null;
  let e = await chrome.tabs.query({ url: ["https://www.douyin.com/*"] });
  for (let t of e.slice(0, 3))
    try {
      let [o] = await chrome.scripting.executeScript({
          target: { tabId: t.id },
          world: "MAIN",
          args: [r.id],
          func: Ae,
        }),
        a = _(r.url, o?.result);
      if (a.media.length) return a;
    } catch {}
  return null;
}
var Z;
async function lt() {
  let r = Object.values(I);
  return (
    Z ||
      (Z = chrome.declarativeNetRequest
        .updateSessionRules({
          removeRuleIds: r.map((e, t) => 990008 + t),
          addRules: r.map((e, t) => ({
            id: 990008 + t,
            priority: 1,
            action: {
              type: "modifyHeaders",
              requestHeaders: [{ header: "Referer", operation: "set", value: e.referer }],
            },
            condition: {
              initiatorDomains: [chrome.runtime.id],
              requestDomains: e.domains,
              resourceTypes: e===I.weibo ? ["xmlhttprequest","other","media","image"] : ["xmlhttprequest", "other", "media"],
            },
          })),
        })
        .catch((e) => {
          throw ((Z = null), e);
        })),
    Z
  );
}
async function dt(r) {
  let e = S(r);
  if (e?.source === "tiktok" && !e.short && e.type !== "post")
    throw Error("TikTok 暂只支持具体视频链接，直播和图文不能保存为完整视频。");
  if (e?.short && ["xiaohongshu", "tiktok"].includes(e.source)) return e.url;
  if (e?.short) {
    let t = e;
    for (let o of ["HEAD", "GET"])
      try {
        let a = await fetch(t.url, { method: o, credentials: "omit", signal: AbortSignal.timeout(5e3) });
        await a.body?.cancel();
        let i = S(a.url);
        if(t.source==="weibo" && !i) {
          const landing=new URL(a.url);
          if(["passport.weibo.com","visitor.passport.weibo.cn","login.sina.com.cn"].includes(landing.hostname))
            i=globalThis.JiyingWeibo.parse(landing.searchParams.get("url")||landing.searchParams.get("backurl"));
        }
        if (i && !i.short) {
          e = i;
          break;
        }
      } catch {}
    if (e.short && e.source !== "xiaohongshu") throw Error("分享短链未指向可读取的视频详情。");
  }
  if (e?.source === "xiaohongshu" && !e.short && !new URL(e.url).searchParams.has("xsec_token"))
    throw Error("小红书需要保留分享链接中的完整参数。");
  return e?.url || r;
}
var De = Promise.resolve();
function Me(r) {
  let e = De.then(() => Le(r));
  return ((De = e.catch(() => {})), e);
}
async function Le(r, e = !1) {
  r = await dt(r);
  let t = S(r);
  t && (await lt());
  if(t?.source==="weibo")return globalThis.JiyingWeibo.resolve(t,readWeiboObject,fetch,
    ({type,id,uid})=>x("weibo-visit",{type,id,uid},"weibo-visitor"));
  let o,
    i =
      (t?.source === "xiaohongshu" ? await Ue(r).catch((c) => ((o = c), null)) : await ut(t)) ||
      (t?.short
        ? { pageUrl: r, media: [] }
        : await x("read-web-document", { url: r }).catch((c) => ((o = c), { pageUrl: r, media: [] }))),
    s = i;
  if (!s.media.length && t?.source === "tiktok")
    try {
      s = await _e(r);
    } catch (c) {
      throw o || c;
    }
  if (!s.media.length && t?.source === "xiaohongshu" && o) throw o;
  if (!s.media.length) {
    let c = new URL(
        t?.source === "douyin" ? "https://open.douyin.com/player/video?vid=" + t.id : t ? r : s.pageUrl,
      ),
      p = "jiying-page-" + crypto.randomUUID(),
      g = "page-" + p,
      w = (c.origin + c.pathname + c.search).replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");
    try {
      (await chrome.scripting.registerContentScripts([
        {
          id: g,
          matches: [c.origin + c.pathname + "*"],
          js: ["web-reader.js"],
          world: "MAIN",
          allFrames: !0,
          runAt: "document_start",
          persistAcrossSessions: !1,
        },
      ]),
        await chrome.declarativeNetRequest.updateSessionRules({
          removeRuleIds: [990007],
          addRules: [
            {
              id: 990007,
              priority: 1,
              action: {
                type: "modifyHeaders",
                responseHeaders: [
                  { header: "X-Frame-Options", operation: "remove" },
                  { header: "Content-Security-Policy", operation: "remove" },
                ],
              },
              condition: {
                tabIds: [-1],
                initiatorDomains: [chrome.runtime.id],
                resourceTypes: ["sub_frame"],
                regexFilter: "^" + w + "$",
              },
            },
          ],
        }));
      let b = await x("read-web-frame", {
        url: c.href,
        token: p,
        timeoutMs: i.media.length ? 4e3 : 16e3,
      }).catch((y) => {
        throw o || y;
      });
      s = {
        ...b,
        media: [...i.media, ...b.media],
        title: b.title || i.title || (t ? I[t.source].name + "视频" : "网页视频"),
      };
    } catch (b) {
      if (!i.media.length) throw b;
    } finally {
      (await chrome.scripting.unregisterContentScripts({ ids: [g] }).catch(() => {}),
        await chrome.declarativeNetRequest
          .updateSessionRules({ removeRuleIds: [990007] })
          .catch(() => {}));
    }
  }
  if (s.nextUrl) {
    let c = S(s.nextUrl);
    if (e || t?.source !== "weibo" || c?.source !== "weibo" || c.type !== "post")
      throw Error("平台返回的视频跳转无效。");
    return Le(c.url, !0);
  }
  let n = we(3),
    l = new Set(),
    h = s.media.filter((c) => (l.has(c.url) ? !1 : (l.add(c.url), !0))),
    f = (
      await Promise.all(
        h.slice(0, 24).map((c) =>
          n(async () => {
            for (let p of c.urls?.length ? c.urls : [c.url])
              try {
                let g = new URL(p);
                if (!/^https?:$/.test(g.protocol) || g.username || g.password) continue;
                if (!t && g.origin === new URL(s.pageUrl).origin && Q(g.href))
                  return (
                    await x("resolve-hls", {
                      url: g.href,
                      title: s.title,
                      poster: s.poster,
                      pageUrl: s.pageUrl,
                    })
                  ).items;
                let w = await fetch(
                  g.href,
                  t
                    ? {
                        headers: { Range: "bytes=0-1023" },
                        credentials: "include",
                        signal: AbortSignal.timeout(5e3),
                      }
                    : { method: "HEAD", credentials: "include", signal: AbortSignal.timeout(5e3) },
                );
                if (!w.ok) {
                  if ((await w.body?.cancel(), t)) continue;
                  w = await fetch(g.href, {
                    headers: { Range: "bytes=0-1023" },
                    credentials: "include",
                    signal: AbortSignal.timeout(5e3),
                  });
                }
                let b =
                  N({
                    url: w.url,
                    statusCode: w.status,
                    responseHeaders: [...w.headers].map(([y, T]) => ({ name: y, value: T })),
                  }) ||
                  (t && w.ok
                    ? {
                        url: w.url,
                        kind: "视频",
                        protocol: "直链",
                        downloadable: !0,
                        size:
                          Number(
                            w.headers.get("content-range")?.split("/")[1] ||
                              w.headers.get("content-length"),
                          ) || 0,
                      }
                    : null);
                if ((await w.body?.cancel(), b && b.kind === "视频")) {
                  let y = b.downloadable
                    ? await x("video-metadata", { url: b.url, size: b.size }).catch(() => ({}))
                    : {};
                  if (t && (!y.width || !y.height)) continue;
                  let T = y.width || c.width || 0,
                    R = y.height || c.height || 0,
                    M = c.fps || y.fps || 0,
                    pe = t ? Math.min(T, R) : R,
                    ee = parseInt(c.format) || 0,
                    fe = t && ee && Math.abs(ee - pe) <= 2 ? ee : pe,
                    Xe = t?.source === "tiktok" && c.downloadable !== !1 && y.hasAudio === !1;
                  return {
                    ...c,
                    ...b,
                    source: c.source,
                    requiresMux: !!c.requiresMux,
                    pair: c.pair ? { ...c.pair, video: b.url } : void 0,
                    videoOnly: Xe,
                    downloadable:
                      b.downloadable && c.downloadable !== !1 && (!t || !!c.pair || y.hasAudio === !0),
                    name: s.title,
                    width: T,
                    height: R,
                    duration: y.duration || c.duration || 0,
                    fps: M,
                    bitrate: c.bitrate || y.bitrate || 0,
                    size: c.pair ? 0 : b.size,
                    estimatedSize: c.estimatedSize || 0,
                    format: fe ? fe + "p" + (t && M > 30 ? Math.round(M) : "") : b.format,
                    poster: s.poster || "",
                    pageUrl: s.pageUrl,
                  };
                }
              } catch {}
          }),
        ),
      )
    )
      .flat()
      .filter(Boolean);
  if (t?.source === "tiktok") {
    let c = f.find((p) => p.downloadable && !p.pair && p.duration > 0);
    if (c)
      for (let p of f)
        p.videoOnly &&
          p.duration > 0 &&
          Math.abs(p.duration - c.duration) <= 1 &&
          ((p.pair = { video: p.url, audio: c.url }),
          (p.estimatedSize = p.size + c.size),
          (p.size = 0),
          (p.protocol = "DASH"),
          (p.downloadable = !0));
  }
  if (!f.length)
    throw Error(
      t
        ? I[t.source].name + "未返回可读取的完整视频，页面可能暂不可访问。"
        : "未发现可保存的视频资源，此站点可能需要专门适配。",
    );
  let u = new Set(),
    d = t
      ? f
          .sort(
            (c, p) =>
              Number(p.downloadable) - Number(c.downloadable) ||
              (parseInt(p.format) || 0) - (parseInt(c.format) || 0) ||
              (p.fps || 0) - (c.fps || 0) ||
              (p.bitrate || 0) - (c.bitrate || 0),
          )
          .filter((c) => {
            let p = c.format + "/" + Math.round(c.fps);
            return u.has(p) ? !1 : (u.add(p), !0);
          })
      : f.filter((c) => (u.has(c.url) ? !1 : (u.add(c.url), !0)));
  return { title: s.title, poster: s.poster || "", pageUrl: s.pageUrl, items: d };
}
var le = /\.(mp4|m4v|webm|mov|mkv|flv|mp3|m4a|wav|ogg|flac|aac)$/i,
  de = /\.(mp3|m4a|wav|ogg|flac|aac)$/i;
function C(r, e = "视频") {
  let t = String(r || e)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 130);
  return (t || (t = e), /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(t) && (t = "即影-" + t), t);
}
function D(r) {
  let e;
  try {
    e = new URL(String(r).trim());
  } catch {
    throw Error("请输入完整的 http 或 https 媒体链接。");
  }
  if (!["https:", "http:"].includes(e.protocol)) throw Error("仅支持 http 或 https 链接。");
  if (e.username || e.password) throw Error("请使用不含用户名和密码的链接。");
  return e.href;
}
function O(r, e) {
  let t = C(r);
  const audio = new URL(D(e)).pathname.match(de)?.[0];
  if (audio && !de.test(t)) return t + audio.toLowerCase();
  if (le.test(t)) return t;
  let o = new URL(D(e)).pathname.match(le)?.[0] || ".mp4";
  return t + o.toLowerCase();
}
function $(r) {
  let e = new URL(D(r));
  if (!le.test(e.pathname))
    throw Error("这不是可识别的媒体直链，请读取当前网页中的视频。");
  let title=e.pathname.split("/").pop() || "视频";
  try { title=decodeURIComponent(title); } catch {}
  return {
    url: e.href,
    title: C(title),
    kind: de.test(e.pathname) ? "audio" : "video",
    quality: "原始资源",
  };
}
function he(r, e, t = Date.now()) {
  let o = { ...r, ...e };
  if (!(o.kind === "mux" ? o.status === "running" && o.phase === "fetch" : o.status === "downloading"))
    return { ...e, speedAt: 0, speedBytesPerSecond: 0 };
  let i = o.bytesReceived;
  if (!Number.isFinite(i) || i < 0) return e;
  let s = t - (r.speedAt || t);
  if (!r.speedAt || i < (r.speedBytes || 0) || s < 0)
    return { ...e, speedAt: t, speedBytes: i, speedBytesPerSecond: 0 };
  if (s < 350) return e;
  let n = Math.max(0, ((i - (r.speedBytes || 0)) * 1e3) / s);
  return {
    ...e,
    speedAt: t,
    speedBytes: i,
    speedBytesPerSecond: n && r.speedBytesPerSecond ? n * 0.4 + r.speedBytesPerSecond * 0.6 : n,
  };
}
async function Pe(r) {
  if (r.status !== "completed" || !Number.isInteger(r.downloadId))
    throw Error("此任务没有可删除的完整视频，可选择仅清除记录。");
  let [e] = await chrome.downloads.search({ id: r.downloadId });
  if (!e || !e.exists) throw Error("视频已移动、删除或下载记录已不存在，可选择仅清除记录。");
  if (e.state !== "complete" || e.byExtensionId !== chrome.runtime.id)
    throw Error("无法确认此视频属于即影下载，文件和记录均已保留。");
  try {
    await chrome.downloads.removeFile(r.downloadId);
  } catch (t) {
    throw Error("视频未能删除，记录已保留：" + t.message);
  }
}
var Be = () => chrome.runtime.getURL(""),
  me;
function ze() {
  me ||
    (me = setTimeout(() => {
      ((me = void 0),
        chrome.runtime.sendMessage({ target: "panel", action: "tasks-changed" }).catch(() => {}));
    }, 100));
}
async function Ce(r) {
  if (!r?.id || !/^https?:/.test(r.url || ""))
    throw Error("请在包含视频的网页上点击插件图标，再读取当前页。");
  let [e] = await chrome.scripting.executeScript({
      target: { tabId: r.id },
      func: () => ({
        pageUrl: location.href,
        title: document.title,
        media: [...document.querySelectorAll("video,audio")]
          .map((o) => ({
            url: o.currentSrc || o.src || o.querySelector("source")?.src || "",
            kind: o.tagName === "AUDIO" ? "audio" : "video",
            height: o.videoHeight || 0,
            loaded: o.readyState >= 1,
          }))
          .filter((o) => /^https?:/.test(o.url))
          .slice(0, 20),
      }),
    }),
    t = e?.result;
  if (!t) throw Error("没有读取到网页媒体。");
  return (await chrome.storage.session.set({ capture: t }), t);
}
async function mt(r) {
  r = D(r);
  try {
    return { title: $(r).title, pageUrl: r, media: [$(r)] };
  } catch {}
  let e = (await chrome.storage.session.get("capture")).capture;
  if (e?.pageUrl === r && e.media.length)
    return {
      ...e,
      media: e.media
        .filter((t) => {
          try {
            return ($(t.url), !0);
          } catch {
            return t.loaded && !/\.(m3u8|mpd)(?:\?|$)/i.test(t.url);
          }
        })
        .map((t) => ({
          ...t,
          captured: !0,
          title: e.title,
          quality: t.height ? `${t.height}P \xB7 当前资源` : "当前媒体资源",
        })),
    };
  throw Error(
    "此页面暂无可直接读取的媒体。请打开视频后从工具栏读取当前页；分段流和需要专门解析的站点暂不支持。",
  );
}
const isActive = inQueue;

// 浏览器重启或扩展重新加载会清空会话。后台工作线程休眠重启时则保留会话。
async function recoverQueue() {
  const awake = (await chrome.storage.session.get("queueReady")).queueReady;
  const tasks = await P();
  for (const task of tasks) {
    if (pendingBatch(task)) {
      if (task.status === "running") await v(task.id, { status: "queued", phase: "", error: "" });
      continue;
    }
    if (awake || task.kind==="engine") continue;
    if (!isActive(task) || Number.isInteger(task.downloadId)) continue;
    await v(task.id, current => isActive(current) && !Number.isInteger(current.downloadId)
      ? { status: "interrupted", error: "插件已重新加载，请重试。若链接已失效，请重新解析。", note: "", speedBytesPerSecond: 0 }
      : {});
  }
  if (tasks.some(t=>t.kind==="engine" && inQueue(t))) await engineQueue.restore();
  await chrome.storage.session.set({ queueReady: true });
}
let startup;
function ready() {
  return startup ??= recoverQueue()
    .then(() => {
      // Service Worker 休眠唤醒后同步工具栏更新角标（含已过期的 24 小时稍后提醒恢复）。
      syncUpdateBadge().catch(() => {});
      queueMicrotask(kickQueue);
    })
    .catch(error => { startup = null; throw error; });
}

let refreshing;
function Oe() {
  return refreshing ??= syncDownloads().finally(() => { refreshing = null; });
}
async function syncDownloads() {
  await ready();
  let r = await P();
  if (!r.some(task => isActive(task) && Number.isInteger(task.downloadId))) return r;
  return (
    await Promise.all(
      r
        .filter(
          (e) =>
            isActive(e) &&
            Number.isInteger(e.downloadId),
        )
        .map(async (e) => {
          let [t] = await chrome.downloads.search({ id: e.downloadId });
          if (!t) {
            await v(e.id, current => current.downloadId === e.downloadId && isActive(current)
              ? {status:"interrupted", error:"浏览器中已找不到此下载，可重试。",speedBytesPerSecond:0}
              : {});
            return;
          }
          let o =
              t.state === "complete" &&
              ((t.fileSize <= 0 && t.bytesReceived <= 0) ||
                (e.expectedBytes > 0 && (t.fileSize > 0 ? t.fileSize : t.bytesReceived) !== e.expectedBytes)),
            a = o
              ? "failed"
              : t.state === "complete"
                ? "completed"
                : t.state === "interrupted"
                  ? "interrupted"
                  : t.paused
                    ? "paused"
                    : "downloading";
          if (e.status === a && e.bytesReceived === t.bytesReceived && e.totalBytes === t.totalBytes &&
              !e.speedBytesPerSecond) return;
          await v(e.id, (i) =>
            i.downloadId !== t.id || !isActive(i)
              ? {}
              : he(i, {
                  status: i.status === "cancelled" ? "cancelled" : a,
                  bytesReceived: t.bytesReceived,
                  totalBytes: t.totalBytes,
                  progress: a === "completed" ? 1 : t.totalBytes > 0 ? Math.min(1,t.bytesReceived / t.totalBytes) : null,
                  error: o
                    ? "文件大小与原视频不符，请重新获取下载地址。"
                    : i.status === "cancelled"
                      ? ""
                      : a === "interrupted" ? "下载中断，点击重试可优先尝试续传。" : "",
                }),
          );
        }),
    ),
    P()
  );
}
async function $e(r) {
  let e = await chrome.downloads.download({
    url: r.url,
    filename: destination(r, O(r.title, r.url)),
    conflictAction: "uniquify",
    saveAs: !!r.saveAs,
  });
  (
    await v(r.id, (o) =>
      o.status === "cancelled"
        ? {}
        : { downloadId: e, status: "downloading", transport: "native", note: "", progress: null },
    )
  )?.status === "cancelled" && (await chrome.downloads.cancel(e).catch(() => {}));
}
async function qe(r, job) {
  let e = D(r.url);
  const isAudio = de.test(new URL(e).pathname);
  if (!isAudio && ["音频", "audio"].includes(r.kind))
    throw Error("音频地址缺少可识别的文件后缀。");
  r.captured || $(e);
  let t = job?.id || crypto.randomUUID(),
    o = te(r.threads),
    a = {
      id: t,
      kind: "download",
      mediaType: isAudio ? "audio" : "video",
      title: C(r.title || new URL(e).pathname.split("/").pop() || "视频"),
      youtubeId:r.youtubeId||undefined,
      url: e,
      width: Number(r.width) || 0,
      height: Number(r.height) || 0,
      format: String(r.format || job?.format || (/\.([a-z0-9]{2,5})$/i.exec(new URL(e).pathname)?.[1]||"").toUpperCase()),
      poster: r.poster || "",
      status: "queued",
      createdAt: Date.now(),
      progress: null,
      expectedBytes: r.expectedBytes || 0,
      saveAs: !!r.saveAs, folder: cleanFolder(r.folder),
      ...batchFields(job),
    },
    i = r.expectedBytes || r.size,
    s = null;
  if (r.clip != null) {
    if (isAudio || r.audioOnly) throw Error("仅视频任务支持片段截取。");
    const clip=globalThis.JiyingClip.validate(r.clip,Number(r.duration));
    a.kind="mux";
    a.title=globalThis.JiyingClip.name(a.title,clip);
    a.parameters={id:t,kind:"mux",merged:e,threads:o,title:a.title,source:"direct",clip};
    const existing=await reserveTask(a,r.allowDuplicateOf,P,job ? putClaimed : oe);
    if(existing)return existing;
    try {
      await x("enqueue",a.parameters);
      return {id:t};
    } catch(error) {
      await v(t,{status:"failed",error:error.message});
      throw error;
    }
  }
  const existing=await reserveTask(a,r.allowDuplicateOf,P,async task=>{
    if(o>1 && (!i || i>=minParallelBytes))s=await ge(e);
    if(s && i && i!==s.size)s=null;
    if(s){
      task.transport="parallel";
      task.expectedBytes=task.totalBytes=s.size;
      task.parameters={id:t,kind:"ranged-download",url:e,range:s,threads:o,title:O(task.title,e)};
    }
    await (job ? putClaimed : oe)(task);
  });
  if(existing)return existing;
  try {
    return (s ? await x("enqueue", a.parameters) : await $e(a), { id: t });
  } catch (n) {
    throw (await v(t, { status: "failed", error: n.message }), n);
  }
}
// 旧版任务没有保存作品页。只在原轨道的分集编号或媒体路径能对应上时补齐地址。
async function refreshedBili(task) {
  const old=task.parameters;
  const [active]=await chrome.tabs.query({active:true,currentWindow:true});
  const source=ue(old.pageUrl)?old.pageUrl:null;
  const tab=ue(active?.url),known=ue(source);
  const same=tab && (!known || (tab.id===known.id && tab.part===known.part));
  const select=(items,pageUrl)=>{
    const item=items?.find(row=>sameBiliTrack(task,row));
    if(!item)return null;
    return {...old,pair:selectAudio(item,old.audioRate).pair,cid:item.cid||old.cid,pageUrl,
      width:item.width,height:item.height,duration:item.duration||old.duration};
  };
  if(same){
    try{
      const [frame]=await chrome.scripting.executeScript({target:{tabId:active.id},world:"MAIN",func:Ee});
      if(frame?.result?.pageUrl===active.url){
        const matched=select(K(frame.result),active.url);
        if(matched)return matched;
      }
    }catch{ /* 页面处于跳转阶段，仍可使用原作品接口。 */ }
  }
  const link=source || (same?active.url:null);
  if(link && (old.cid || biliCid(old.pair?.video))){
    try{
      const fresh=await Re(link);
      const matched=select(fresh.items,fresh.pageUrl);
      if(matched)return matched;
    }catch{ /* 不更换分集或降低画质。仍可尝试原来的媒体地址。 */ }
  }
  return old;
}
const probeRuleIds=Array.from({length:8},(_,i)=>991120+i);
let checkingBili=false;
async function checkBili(task) {
  if(checkingBili)throw Error("正在检查其它任务，请稍后再试。");
  if (task.parameters?.source!=="bilibili" || !["failed","interrupted"].includes(task.status))
    throw Error("只能检查未完成的 B 站轨道任务。");
  checkingBili=true;
  try {
    const next=await refreshedBili(task);
    const rules=ce(next.pair,chrome.runtime.id).map((rule,i)=>({...rule,id:probeRuleIds[i]}));
    await chrome.declarativeNetRequest.updateSessionRules({removeRuleIds:probeRuleIds,addRules:rules});
    async function head(key){
      const label=key==="video"?"视频轨":"音轨";
      const urls=pairSources(next.pair,key);
      let reason="";
      for(const [index,url] of urls.entries()){
        try{
          const res=await fetch(url,{method:"HEAD",credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(5000)});
          reason="HTTP "+res.status;
          if(res.status===429 || (res.status===503 && res.headers.has("retry-after")))break;
          if(![200,206].includes(res.status))continue;
          if(/^(text\/|application\/(?:json|xml))/i.test(res.headers.get("content-type")||"")){
            reason="未返回媒体";continue;
          }
          const size=Number(res.headers.get("content-range")?.split("/")[1]||res.headers.get("content-length"));
          if(!(size>0)){reason="未提供长度";continue;}
          const sizeText=size<1048576?Math.max(1,Math.round(size/1024))+" KB":(size/1048576).toFixed(1)+" MB";
          return {ok:true,text:label+(index?"备用":"")+" HTTP "+res.status+"（"+sizeText+"）"};
        }catch{reason="连接超时或不可达";}
      }
      return {ok:false,text:label+" "+reason};
    }
    const checks=await Promise.all((next.audioOnly?["audio"]:["video","audio"]).map(head));
    const ok=checks.every(item=>item.ok);
    if(ok && next!==task.parameters)await v(task.id,current=>
      current.status===task.status?{parameters:next}:{});
    const size=!next.audioOnly && task.height?task.width+"×"+task.height+" · ":"";
    return {message:size+checks.map(c=>c.text).join(" · ")+(ok?(next===task.parameters?" · 原地址可连接":" · 同集地址已更新"):" · 请在原视频页重试"),warning:!ok};
  } finally {
    await chrome.declarativeNetRequest.updateSessionRules({removeRuleIds:probeRuleIds}).catch(()=>{});
    checkingBili=false;
  }
}
async function pt(r) {
  let e = { ...r.parameters };
  await v(r.id, {
    status: "queued",
    error: "",
    progress: null,
    downloadId: null,
    bytesReceived: 0,
    totalBytes: 0,
    speedAt: 0,
    speedBytesPerSecond: 0,
  });
  try {
    let t;
    if(e.source==="bilibili" && e.pair)e=await refreshedBili(r);
    if (e.videoId) {
      let i = (await W(void 0, e.videoId)).find((s) => s.height === e.height);
      if (!i) throw Error("原画质暂时无法读取，请重新解析视频。");
      (Object.assign(e, {
        videoItag: i.videoItag,
        audioItag: i.audioItag,
        audioXtags: i.audioXtags,
        estimatedSize: i.estimatedSize,
      }),
        (t = (await chrome.storage.session.get("youtubeStream")).youtubeStream));
    }
    if ((await k(r.id))?.status === "cancelled") return;
    (await v(r.id, { parameters: e }), await x("enqueue", { ...e, id: r.id, sabr: t }));
  } catch (t) {
    throw (
      await v(r.id, (o) => (o.status === "cancelled" ? {} : { status: "failed", error: t.message })),
      t
    );
  }
}
const pendingControls = new Map();
function ft(action, id) {
  if (pendingControls.has(id)) throw Error("正在处理上一次操作，请稍候。");
  const operation = controlTask(action, id).finally(() => pendingControls.delete(id));
  pendingControls.set(id, operation);
  return operation;
}
async function controlTask(r, e) {
  let t = await k(e);
  if (t && pendingBatch(t)) return batches.control(r, t);
  if (t?.kind==="engine") return engineQueue.control(r,t);
  if (!t || !["download", "mux"].includes(t.kind)) throw Error("下载任务已不存在。");
  if (r==="check-bili")return checkBili(t);
  if (r === "retry" || r==="redownload") {
    if(r==="redownload"){
      if(t.status!=="completed" || (await localFile(t,true)).state!=="missing")
        throw Error("文件状态已变化，请先刷新任务。");
    }else if (!["failed","interrupted","cancelled"].includes(t.status)) throw Error("该任务当前不能重试。");
    const duplicate=await existingTask(t,await P());
    if(duplicate)throw Error(duplicate.active?"相同任务正在队列中。":"此文件已通过另一条任务下载，请在已完成中查看。");
    if (t.kind === "download" && t.transport !== "parallel" && Number.isInteger(t.downloadId)) {
      const [native] = await chrome.downloads.search({id:t.downloadId});
      if (native?.state === "interrupted" && native.canResume) {
        try {
          await chrome.downloads.resume(t.downloadId);
          await v(e, {status:"downloading", error:"", note:"正在续传"});
          return;
        } catch { /* 地址不再支持续传，重新提交完整下载。 */ }
      }
    }
    if (t.parameters && (t.kind === "mux" || t.transport === "parallel")) return pt(t);
    if (t.kind !== "download") throw Error("请重新解析视频。");
    await v(e, {status:"queued", downloadId:null, progress:null, bytesReceived:0, speedAt:0, speedBytesPerSecond:0, error:""});
    try { return await $e(t); }
    catch (error) {
      await v(e, {status:"failed", error:error.message});
      throw error;
    }
  }
  if (t.transport === "parallel" && !Number.isInteger(t.downloadId) && ["pause", "resume"].includes(r)) {
    if ((r === "pause" && t.status !== "downloading") || (r === "resume" && t.status !== "paused"))
      throw Error("当前状态无法执行此操作");
    (await x(r, { id: e }), await v(e, { status: r === "pause" ? "paused" : "downloading" }));
    return;
  }
  if (["delete", "delete-video"].includes(r)) {
    if (["running", "queued", "downloading", "paused"].includes(t.status))
      throw Error("请先取消正在进行的任务。");
    return (r === "delete-video" && (await Pe(t)), ye(e));
  }
  if (Number.isInteger(t.downloadId)) {
    if (r === "pause") await chrome.downloads.pause(t.downloadId);
    else if (r === "resume") await chrome.downloads.resume(t.downloadId);
    else if (r === "cancel")
      (await chrome.downloads.cancel(t.downloadId), await v(e, { status: "cancelled" }));
    else if (r === "show") {
      if(t.status==="completed" && (await localFile(t,true)).state!=="present"){
        ze();
        throw Error("原位置找不到文件或下载记录已清除，请刷新任务。");
      }
      await chrome.downloads.show(t.downloadId);
    }
    else throw Error("不支持此操作。");
    return;
  }
  if (!["queued", "running", "downloading", "paused"].includes(t.status))
    throw Error("任务已经结束，请先刷新任务状态。");
  if (r === "cancel") {
    (await x("cancel", { id: e }), await v(e, { status: "cancelled", error: "" }));
    return;
  }
  throw Error("请重新解析视频并下载。");
}
async function wt(r, e, t, job, resolved) {
  await ready();
  if (r==="toolbar-upgrade") {
    // 只接受真实的工具栏弹窗。普通标签页导航到同一 HTML 不会触发安装。
    // Chromium 工具栏弹窗的 MessageSender 可能没有 documentId，也没有关联标签页。
    if (t.tab || t.url!==chrome.runtime.getURL("quick-update.html") ||
        !(await chrome.runtime.getContexts({contextTypes:["POPUP"]})).some(context=>
          context.documentUrl===t.url && (!t.documentId || t.documentId===context.documentId)))
      throw Error("请从即影工具栏图标更新。");
    const state=await updateCommand("hot-status",{},activeCount);
    if(!state.badge || !state.release || !state.toolbarUpdate || state.scheduled) return {skipped:true};
    if(!state.hotHost?.available)throw Error(state.hotHost?.reason || "请重新启用本机助手。");
    const version=state.release.version;
    if(await activeCount()){
      await updateCommand("schedule-hot",{version},activeCount);
      return {scheduled:true,version};
    }
    return updateCommand("hot-update",{version},activeCount);
  }
  if (r==="studio-done" && t.url===chrome.runtime.getURL("studio.html")) {
    if(!Number.isInteger(e.id)) throw Error("未找到导出的文件。");
    const [file]=await chrome.downloads.search({id:e.id});
    if(!file || file.state!=="complete" || file.byExtensionId!==chrome.runtime.id ||
       !file.url?.startsWith("blob:"+chrome.runtime.getURL("")) || !(file.fileSize>0 || file.bytesReceived>0))
      throw Error("无法确认导出文件。");
    const task={id:crypto.randomUUID(),kind:"download",status:"completed",createdAt:Date.now(),
      title:file.filename.split(/[\\/]/).pop(),mediaType:e.audio?"audio":"video",
      format:e.audio?"M4A":"MP4",width:e.audio?0:e.width,height:e.audio?0:e.height,
      localTool:String(e.label||"导出").slice(0,12),clip:e.clip,progress:1,downloadId:e.id,
      bytesReceived:file.bytesReceived,totalBytes:file.fileSize};
    await oe(task);ze();
    return {id:task.id};
  }
  if (t.url === chrome.runtime.getURL("sidepanel.html")) {
    if (r === "updates") return updateCommand(e.action, e, activeCount);
    if (r === "components") return bridgeStatus(e.force === true);
    if (r === "pan" || r === "engine") return desktopCommand(r,e,kickQueue);
  }
  if (installingUpdate() && ["batch-start", "download", "sniff-download", "control", "bulk-control"].includes(r))
    throw Error("正在安装新版，请稍后再试。");
  if (["sniff-start", "sniff-stop", "sniff-status"].includes(r)) return V(r,e);
  switch (r) {
    case "batch-start":
      if (e.engine) {
        const support=await bridgeStatus();
        if (!support.available || !support.engine) throw Error(support.reason || "请先安装桌面版。");
      }
      await ensureAlarm("jy-queue",1);
      return batches.start(e).finally(kickQueue);
    case "bulk-control":
      return bulkControl(e);
    case "resolve-playlist": {
      const url = D(Te(e.url));
      return globalThis.JiyingBiliLists.parse(url) ? globalThis.JiyingBiliLists.resolve(url) : resolvePlaylist(url);
    }
    case "resolve-source":
    case "resolve-youtube": {
      let o = D(Te(e.url)),
        a = G(o),
        i = U(o),
        provider = identifyMedia(o),
        s;
      if (Q(o) || e.hls === !0) s = await x("resolve-hls", { url: o, title: e.title });
      else if (shortSite(o)) s = await resolveShort(o,data=>x("resolve-hls",data));
      else if (provider) s = await resolvePublic(o, provider, data => x("resolve-hls", data));
      else if (a) {
        let n = await Y(void 0, a);
        if (!n.length) throw Error("暂未读取到可下载视频，请稍后重试。");
        ((s = { pageUrl: "https://www.youtube.com/watch?v=" + a, title: n[0].name, items: n }),
          await chrome.storage.session.set({ youtubeResolved: s }));
      } else
        i
          ? (s = await xLink(o))
          : ue(o) || new URL(o).hostname === "b23.tv"
            ? (s = await Re(o))
            : (s = await Me(o));
      if (!job) await chrome.storage.session.set({ resolvedSource: s });
      return s;
    }
    case "resolve-x": {
      let o = U(e.url);
      if (!o) throw Error("请输入具体的 X 帖子链接。");
      const result=await xLink(D(e.url));
      await chrome.storage.session.set({resolvedSource:result});
      return result;
    }
    case "sniff-download": {
      let o = resolved || (await chrome.storage.session.get("resolvedSource")).resolvedSource,
        a = o?.items.some((h) => h.url === e.url) ? o : await V("sniff-status"),
        i = a.items.find(
          (h) =>
            h.url === e.url &&
            (h.source === "youtube" ||
              (h.pair && h.source === "bilibili") ||
              (h.requiresMux && I[h.source]) ||
              (h.source === "hls" && h.downloadable && h.hls)),
        );
      if (!i) throw Error("该资源已不在当前页面中，请重新嗅探。");
      i = selectAudio(i,e.audioRate);
      const audioOnly = e.audioOnly === true;
      const clip=globalThis.JiyingClip.validate(e.clip,Number(i.duration));
      if (clip && audioOnly) throw Error("仅视频任务支持片段截取。");
      if (audioOnly && !(i.source === "bilibili" && i.pair?.audio && i.downloadable))
        throw Error("该资源没有可独立保存的 B 站音轨。");
      if (i.source === "youtube" && !i.pair && !["HLS", "SABR"].includes(i.protocol))
        return qe({
          url: i.url,
          youtubeId:i.videoId||G(a.pageUrl||""),
          allowDuplicateOf:e.allowDuplicateOf,
          title: i.name + ".mp4",
          clip,
          captured: !0,
          saveAs: e.saveAs,
          expectedBytes: i.size,
          threads: e.threads,
          width: i.width,
          height: i.height,
          format: i.format,
          poster: i.poster, folder: e.folder,
        }, job);
      ["youtube", "hls"].includes(i.source) ||
        ce(i.pair || { video: i.url, audio: i.url }, chrome.runtime.id, i.source);
      let s = job?.id || crypto.randomUUID(),
        n = {
          id: s,
          kind: "mux",
          title: globalThis.JiyingClip.name(i.name,clip),
          source: i.source,
          clip,
          pair: i.pair,
          audioOnly, audioRate:i.audioRate || 0,
          duration: Number(i.duration) || 0,
          threads: te(e.threads),
        };
      if(i.source==="bilibili"){
        const original=i.pageUrl||a.pageUrl;
        Object.assign(n,{pageUrl:ue(original)?original:undefined,cid:i.cid||biliCid(i.pair.video),
          width:i.width,height:i.height});
      }
      (i.hls
        ? Object.assign(n, { hls: i.hls, width: i.width, height: i.height })
        : i.requiresMux &&
          Object.assign(n, {
            merged: i.pair ? void 0 : i.url,
            pageUrl: a.pageUrl,
            duration: i.duration,
            height: i.height,
          }),
        i.source === "youtube" &&
          i.protocol === "HLS" &&
          Object.assign(n, { playlist: i.url, duration: i.duration, height: i.height }));
      let l;
      if (i.protocol === "SABR") {
        if (
          ((l = (await chrome.storage.session.get("youtubeStream")).youtubeStream),
          l?.videoId !== i.videoId)
        )
          throw Error("播放会话已失效，请重新解析。");
        Object.assign(n, {
          videoId: i.videoId,
          videoItag: i.videoItag,
          audioItag: i.audioItag,
          audioXtags: i.audioXtags,
          duration: i.duration,
          height: i.height,
          estimatedSize: i.estimatedSize,
        });
      }
      const existing=await reserveTask({
        id: s,
        kind: "mux",
        youtubeId:i.source==="youtube"?(i.videoId||G(a.pageUrl||"")):undefined,
        title: n.title,
        mediaType: audioOnly ? "audio" : "video",
        width: audioOnly ? 0 : i.width || 0,
        height: audioOnly ? 0 : i.height || 0,
        format: audioOnly ? "M4A" : i.format,
        poster: i.poster || a.poster || "",
        status: "queued",
        createdAt: Date.now(),
        progress: null,
        saveAs: !!e.saveAs,
        folder: cleanFolder(e.folder), ...batchFields(job),
        parameters: n,
      },e.allowDuplicateOf,P,job ? putClaimed : oe);
      if(existing)return existing;
      try {
        await x("enqueue", { ...n, sabr: l });
      } catch (h) {
        throw (await v(s, { status: "failed", error: h.message }), h);
      }
      return { id: s };
    }
    case "scratch-in-use": {
      if (!t.url.endsWith("/offscreen.html")) throw Error("来源无效");
      let o = await k(e.id);
      if (!Number.isInteger(o?.downloadId)) return !1;
      let [a] = await chrome.downloads.search({ id: o.downloadId });
      return a?.state === "in_progress";
    }
    case "prepare-source": {
      if (!t.url.endsWith("/offscreen.html")) throw Error("来源无效");
      let o = await k(e.id);
      if (o?.kind !== "mux" || o.status === "cancelled") throw Error("合并任务已失效");
      if (["youtube", "hls", "direct"].includes(o.parameters.source)) return;
      let a = o.parameters;
      await chrome.declarativeNetRequest.updateSessionRules({
        removeRuleIds: mediaRuleIds,
        addRules: ce(a.pair || { video: a.merged, audio: a.merged }, chrome.runtime.id, a.source),
      });
      return;
    }
    case "release-source": {
      if (!t.url.endsWith("/offscreen.html")) throw Error("来源无效");
      await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: mediaRuleIds });
      return;
    }
    case "native-fallback": {
      if (!t.url.endsWith("/offscreen.html")) throw Error("来源无效");
      let o = await k(e.id);
      if (o?.transport !== "parallel" || o.status === "cancelled") throw Error("任务已停止");
      await $e(o);
      return;
    }
    case "capture": {
      let [o] = await chrome.tabs.query({ active: !0, currentWindow: !0 });
      try {
        return await Ce(o);
      } catch (a) {
        let i = (await chrome.storage.session.get("capture")).capture;
        if (i && i.pageUrl===o?.url) return i;
        throw a;
      }
    }
    case "resolve": {
      let o = await mt(e.url);
      if (!o.media.length) throw Error("当前资源是暂不支持的分段媒体，无法直接保存为视频。");
      return o;
    }
    case "download":
      return qe(e, job);
    case "tasks": {
      const items=(await Oe()).filter((o) => pendingBatch(o) || ["download", "mux", "engine"].includes(o.kind));
      return e.files?withFiles(items,!!e.refresh):items;
    }
    case "control":
      try { return await ft(e.action, e.id); } finally { kickQueue(); }
    case "event": {
      if (!t.url.endsWith("/offscreen.html")) throw Error("事件来源无效。");
      let o = await k(e.id);
      return !o || (o.status === "cancelled" && e.patch.status !== "cancelled")
        ? void 0
        : v(e.id, (a) => (a.status === "cancelled" ? {} : he(a, e.patch)));
    }
    case "export-blob": {
      if (!t.url.endsWith("/offscreen.html") || !String(e.url).startsWith("blob:" + Be()))
        throw Error("文件来源无效。");
      let o = await k(e.id);
      if (!o || o.status === "cancelled") throw Error("任务已取消。");
      let a = await chrome.downloads.download({
          url: e.url,
          filename: destination(o, C(e.name)),
          conflictAction: "uniquify",
          saveAs: !!o.saveAs,
        }),
        i = await v(e.id, (s) =>
          s.status === "cancelled"
            ? {}
            : {
                downloadId: a,
                expectedBytes: Number.isSafeInteger(e.expectedBytes) ? e.expectedBytes : 0,
                status: "downloading",
                phase: "export",
                note: "",
              },
        );
      if (!i || i.status === "cancelled") {
        try {
          await chrome.downloads.cancel(a);
        } catch {}
        throw Error("任务已取消。");
      }
      return a;
    }
    default:
      throw Error("不支持的插件操作。");
  }
}
function destination(task, filename) {
  const folder = cleanFolder(task.folder);
  return folder + "/" + (task.namePrefix || "") + filename;
}

// 只有仍在解析的任务才能变成实际下载。暂停、取消和移除都能拦截迟到的解析结果。
async function putClaimed(task) {
  const db = await be();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction("tasks", "readwrite");
    const store = transaction.objectStore("tasks");
    const req = store.get(task.id);
    req.onsuccess = () => {
      if (!req.result || !pendingBatch(req.result) || req.result.status !== "running")
        return transaction.abort();
      store.put(task);
    };
    transaction.oncomplete = resolve;
    transaction.onabort = () => reject(transaction.error || Error("任务已暂停或取消。"));
  });
}

async function launchJob(job) {
  const { originUrl: url, intent } = job;
  if (intent.route) return engineQueue.launch(job);
  if (intent.retry) {
    const previous = {...job, kind:intent.retry.kind, status:intent.retry.status, downloadId:intent.retry.downloadId};
    delete previous.intent;
    await putClaimed(previous);
    try { await ft("retry",previous.id); }
    catch (err) {
      await v(previous.id,t=>inQueue(t) || t.status==="cancelled" ? {} : {status:"failed",error:err.message});
      throw err;
    }
    return {id:previous.id};
  }
  const options = { threads: intent.threads, saveAs: intent.saveAs, clip: intent.clip };
  if (intent.direct) return qe({ ...$(url), title: job.title, ...options }, job);
  const sender = { url: chrome.runtime.getURL("sidepanel.html") };
  let item = intent.preferred;
  let source;
  if (!item || item.refresh || Date.now() - job.createdAt > 180000) {
    source = await wt("resolve-source", { url }, sender, job);
    item = chooseRefreshed(source.items, intent);
  }
  if (item.pair || item.source === "youtube" || item.requiresMux || item.hls || intent.audioOnly)
    return wt("sniff-download", { ...options, url: item.url, audioOnly: intent.audioOnly, audioRate:intent.audioRate }, sender, job, source);
  return qe({ ...item, ...options, title: item.name || job.title, poster: job.poster, captured: true }, job);
}

const engineQueue = linkEngine({read:P,get:k,patch:v,remove:ye,put:putClaimed,changed:ze,wake:kickQueue});
const batches = createBatchQueue({
  read: P, get: k, patch: v, changed: ze, remove: ye, launch: launchJob, blocked: installingUpdate,
  getLimit: async () => (await chrome.storage.local.get("batchConcurrency")).batchConcurrency,
  append: jobs => L("tasks", "readwrite", store => { for (const job of jobs) store.add(job); })
});

let queueTimer;
function kickQueue() {
  if (queueTimer) return;
  queueTimer = setTimeout(() => {
    queueTimer = undefined;
    ready().then(async () => {
      await batches.wake();
      const pending=(await P()).some(t=>pendingBatch(t) && ["running","queued"].includes(t.status));
      if(pending)await ensureAlarm("jy-queue",1);
      else if(!submissions)await chrome.alarms.clear("jy-queue");
      const { scheduledHot, autoHotUpdate } = await chrome.storage.local.get(["scheduledHot", "autoHotUpdate"]);
      if (scheduledHot || autoHotUpdate) await maybeAutoHotUpdate(await syncUpdateBadge(), activeCount);
    }).catch(() => {});
  }, 120);
}
const studioPorts=new Set();
chrome.runtime.onConnect.addListener(port=>{
  if(!["studio-export","studio-draft"].includes(port.name) || port.sender?.id!==chrome.runtime.id || port.sender.url!==chrome.runtime.getURL("studio.html"))return;
  if(installingUpdate()){
    port.postMessage({ok:false,error:"正在更新，请稍后再导出。"});return;
  }
  studioPorts.add(port);
  port.onDisconnect.addListener(()=>{void chrome.runtime.lastError;studioPorts.delete(port);kickQueue();});
  port.postMessage({ok:true});
});
async function activeCount() {
  const tasks = await Oe();
  return submissions + studioPorts.size + desktopBusy() + tasks.filter(inQueue).length;
}
async function notifyFinished(task) {
  const { completionNotifications } = await chrome.storage.local.get("completionNotifications");
  if (!completionNotifications || !chrome.notifications?.create) return;
  let title = "下载完成", message = task.title;
  if (task.batchId) {
    const group = (await P()).filter(t => t.batchId === task.batchId);
    if (group.some(inQueue)) return;
    const completed = group.filter(t => t.status === "completed").length;
    title = "批量下载已结束";
    message = "共 " + group.length + " 项，已完成 " + completed + " 项";
  }
  await chrome.notifications.create("jy:" + (task.batchId || task.id), {
    type: "basic", iconUrl: chrome.runtime.getURL("assets/logo.png"), title, message, silent: true
  });
}
async function bulkControl({ action, ids }) {
  if (!Array.isArray(ids) || !ids.length || ids.length > 500 ||
      !["pause", "resume", "retry", "cancel", "delete"].includes(action))
    throw Error("请选择 1 至 500 项再操作。");
  const unique = new Set(ids);
  const tasks = (await P()).filter(t => unique.has(t.id) && (pendingBatch(t) || ["download","mux","engine"].includes(t.kind)));
  let success = 0, firstError = "";
  await batches.hold(async () => {
    // 先处理尚未分配名额的项，避免“暂停全部”触发新的后台传输。
    tasks.sort((a,b) => Number(pendingBatch(b)) - Number(pendingBatch(a)));
    for (const task of tasks) {
      try {
        if (action==="retry" && ["download","mux"].includes(task.kind) && ["failed","cancelled","interrupted"].includes(task.status)) {
          const next=await v(task.id,current=>current.kind===task.kind && current.status===task.status
            ? {kind:"batch",status:"queued",error:"",phase:"",downloadId:null,progress:null,
              intent:{retry:{kind:task.kind,status:task.status,downloadId:task.downloadId}}} : {});
          if (!next || !pendingBatch(next)) throw Error("状态已变化，请重试。");
        } else await ft(action, task.id);
        success++;
      }
      catch (err) { firstError ||= err.message; }
    }
  });
  ze();
  return { success, failed: unique.size - success, error: firstError };
}

// 定时器只做休眠唤醒兜底。正常情况下由任务完成、失败或用户控制事件立即补位。
async function ensureAlarm(name, periodInMinutes) {
  if (!await chrome.alarms.get(name)) await chrome.alarms.create(name, { periodInMinutes });
}
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === "jy-check") updateCommand("daily", {}, activeCount).catch(() => {});
  if (alarm.name === "jy-queue") Oe().then(kickQueue).catch(() => {});
});
ensureAlarm("jy-check", 60).catch(() => {});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.batchConcurrency) kickQueue();
});

// 收到侧栏的写入请求后先计入忙碌数，防止在写入 IndexedDB 之前恰好触发重载。
let submissions = 0;
async function dispatch(r, e) {
  const submits = ["batch-start", "download", "sniff-download", "bulk-control", "control", "pan", "engine"].includes(r.action);
  if (submits) submissions++;
  try { return await wt(r.action, r.data || {}, e); }
  finally {
    if (submits) {
      submissions--;
      if (["bulk-control","batch-start","control"].includes(r.action)) kickQueue();
    }
  }
}
chrome.runtime.onMessage.addListener((r, e, t) =>
  r?.target !== "background" || e.id !== chrome.runtime.id || !e.url?.startsWith(Be())
    ? !1
    : (dispatch(r, e)
        .then((o) => {
          (["event", "download", "sniff-download", "control", "export-blob", "native-fallback"].includes(
            r.action,
          ) && ze(),
            t({ ok: !0, data: o }));
        })
        .catch((o) => t({ ok: !1, error: o.message })),
      !0),
);
chrome.downloads.onErased.addListener(id=>{forgetFile(id);ze();});
chrome.downloads.onChanged.addListener((r) => {
  if(r.exists || r.filename || r.state){forgetFile(r.id);if(r.exists || r.filename)ze();}
  (!r.state && !r.paused && !r.error) ||
    (Oe()
      .then(() => { ze(); kickQueue(); })
      .catch(() => {}),
    (r.state?.current === "complete" || r.state?.current === "interrupted") &&
      chrome.runtime
        .sendMessage({ target: "offscreen", action: "release", data: { downloadId: r.id } })
        .catch(() => {}));
});
// 有的解压版在启动事件之后才载入。后台首次运行时补查，保留日常限频和用户的自动检查开关。
const checkAtLaunch = sessionUpdateCheck(() => updateCommand("daily", {}, activeCount));
chrome.runtime.onStartup.addListener(() => {
  ready().then(Oe).catch(() => {});
  checkAtLaunch().catch(() => {});
});
// 给下载队列和首屏留出启动时间。后续仍由 jy-check 闹钟唤醒。
setTimeout(() => checkAtLaunch().catch(() => {}), 1800);
chrome.runtime.onInstalled.addListener(() => {
  ready().catch(() => {});
  updateCommand("read", {}).catch(() => {});
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && ["release", "skip", "reminder", "toolbarUpdate", "scheduledHot", "hotFailure"].some(key => key in changes)) {
    syncUpdateBadge().catch(() => {});
  }
});
function Fe(r, e) {
  (ready().catch(() => {}),
    chrome.sidePanel.open({ windowId: r.windowId }).catch(() => {}),
    e &&
      /^https?:/.test(e) &&
      (chrome.storage.session
        .set({ capture: { pageUrl: e, title: r.title || "", media: [] } })
        .catch(() => {}),
      Ce(r).catch(() => {})));
}
chrome.action.onClicked.addListener((r) => Fe(r, r.url));
chrome.runtime.onInstalled.addListener(() =>
  chrome.contextMenus.removeAll(() =>
    [chrome.contextMenus.create({ id: "jy-open", contexts: ["action"], title: "打开即影侧栏" }),
    chrome.contextMenus.create({ id: "jy-update", contexts: ["action"], title: "检查并更新即影" }),
    chrome.contextMenus.create({
      id: "jiying",
      title: "在即影侧边栏处理",
      contexts: ["page", "link", "video", "audio"],
    })],
  ),
);
chrome.contextMenus.onClicked.addListener((r, e) => {
  r.menuItemId === "jiying" && Fe(e, r.srcUrl || r.linkUrl || r.pageUrl);
  if (r.menuItemId === "jy-open") Fe(e,e.url);
  if (r.menuItemId === "jy-update") {
    (async () => {
      await chrome.action.setBadgeText({ text: "…" });
      const state = await updateCommand("check", {}, activeCount);
      if (state.offline) throw Error(state.offlineReason);
      if (!state.release) {
        await chrome.action.setBadgeText({ text: "✓" });
        setTimeout(() => syncUpdateBadge().catch(() => {}), 4000);
        return;
      }
      await updateCommand(await activeCount() ? "schedule-hot" : "hot-update", { version: state.release.version }, activeCount);
    })().catch(async err => {
      await chrome.action.setTitle({ title: "即影 · " + err.message });
      await chrome.action.setBadgeText({ text: "!" });
    });
  }
});
