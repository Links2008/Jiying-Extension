/* 批量下载主卡与选片弹窗：对齐即影桌面端叠放封面翻片、单条独立选画质与选片工具体验。 */
(() => {
  const direct = /\.(?:mp4|m4v|webm|mov|mkv|flv|mp3|m4a|wav|ogg|flac|aac)$/i;
  const audio = /\.(?:mp3|m4a|wav|ogg|flac|aac)$/i;
  const playingSites = /^(?:(?:www|m)\.)?bilibili\.com$/;
  const cloud = /^(?:(?:pan|yun)\.baidu\.com|pan\.quark\.cn|(?:www\.)?123(?:pan\.(?:com|cn)|(?:684|865|912|592)\.com)|\d+\.share\.123pan\.cn)$/;
  function onlyDrive(text) {
    const links = String(text).match(/https?:\/\/[^\s<>"“”，；、]+/gi) || [];
    return links.length>0 && links.every(raw=>{
      try {
        const u=new URL(raw);
        return !u.port && !u.username && !u.password && cloud.test(u.hostname);
      } catch {return false;}
    });
  }
  const LIMIT_STORAGE_KEY = "jy-batch-limit";
  const VALID_LIMITS = new Set([0, 2160, 1080, 720, 480]);
  const WHEEL_THRESHOLD = 24;
  const WHEEL_COOLDOWN_MS = 240;
  const WHEEL_RESET_MS = 180;
  const COVER_CACHE_LIMIT = 200;
  const loadedCovers = new Set();
  const preloadingCovers = new Set();

  function normalizeLimit(value) {
    const num = Number(value);
    return VALID_LIMITS.has(num) ? num : 0;
  }

  function loadSavedLimit(storage = typeof localStorage !== "undefined" ? localStorage : null) {
    try {
      return normalizeLimit(storage?.getItem(LIMIT_STORAGE_KEY));
    } catch { return 0; }
  }

  function saveLimit(value, storage = typeof localStorage !== "undefined" ? localStorage : null) {
    const clean = normalizeLimit(value);
    try {
      storage?.setItem(LIMIT_STORAGE_KEY, String(clean));
    } catch { /* 忽略受限存储环境。 */ }
    return clean;
  }

  function motionAllowed() {
    if (typeof document === "undefined" || typeof matchMedia !== "function") return false;
    return document.documentElement.dataset.motion !== "off" && !matchMedia("(prefers-reduced-motion: reduce)").matches &&
      document.documentElement.dataset.input !== "keyboard";
  }

  function rememberLoadedCover(url) {
    if (!url) return;
    if (loadedCovers.size >= COVER_CACHE_LIMIT) {
      const oldest = loadedCovers.values().next().value;
      if (oldest) loadedCovers.delete(oldest);
    }
    loadedCovers.add(url);
  }

  /**
   * 收集当前位置前后指定半径内需要预加载的封面地址（默认前后各 2 张），消除切页闪白。
   */
  function neighborPosters(rows, currentIdx, radius = 2, failedMap = {}) {
    if (!Array.isArray(rows) || rows.length < 2) return [];
    const count = rows.length;
    const base = Math.max(0, Math.min(count - 1, Number(currentIdx) || 0));
    const seen = new Set();
    const result = [];
    for (let dist = 1; dist <= radius; dist++) {
      for (const offset of [dist, -dist]) {
        const idx = (base + offset + count) % count;
        if (idx === base) continue;
        const url = rows[idx]?.poster;
        if (!/^https?:\/\//i.test(url || "") || failedMap[url] || seen.has(url)) continue;
        seen.add(url);
        result.push(url);
      }
    }
    return result;
  }

  function preloadCover(url, onFail) {
    if (typeof Image !== "function" || !url || loadedCovers.has(url) || preloadingCovers.has(url)) return;
    preloadingCovers.add(url);
    const img = new Image();
    img.referrerPolicy = "no-referrer";
    img.onload = () => {
      preloadingCovers.delete(url);
      rememberLoadedCover(url);
    };
    img.onerror = () => {
      preloadingCovers.delete(url);
      onFail?.(url);
    };
    img.src = url;
  }

  /**
   * 计算封面区鼠标滚轮/触控板手势步进：
   * - 横向滚轮或 Shift+滚轮始终翻片并拦截默认行为；
   * - 纵向滚轮仅在未越过首尾边界时翻片，到达首/末条继续向外滚动则放行页面滚动；
   * - 内置累加阈值与冷却窗口，兼顾鼠标刻度滚轮与触控板惯性滑动。
   */
  function resolveWheelStep({ deltaX = 0, deltaY = 0, shiftKey = false, ctrlKey = false, metaKey = false, count = 0, currentIdx = 0, now = Date.now(), state }) {
    if (count < 2 || ctrlKey || metaKey) return { step: 0, prevent: false };
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);
    const horizontal = (absX > absY && absX >= 4) || (shiftKey && absY >= 4);
    const raw = horizontal ? (absX >= absY ? deltaX : deltaY) : deltaY;
    if (Math.abs(raw) < 4) return { step: 0, prevent: false };
    const dir = raw > 0 ? 1 : -1;

    // 纵向到达首尾边界时把滚动权交还给侧栏页面，避免卡住正常滚动。
    if (!horizontal && ((dir < 0 && currentIdx <= 0) || (dir > 0 && currentIdx >= count - 1))) {
      if (state) { state.acc = 0; state.dir = 0; }
      return { step: 0, prevent: false };
    }

    const tracker = state || { acc: 0, dir: 0, lastEventAt: 0, lastFlipAt: 0 };
    if (now - tracker.lastFlipAt < WHEEL_COOLDOWN_MS) {
      tracker.lastEventAt = now;
      tracker.acc = 0;
      return { step: 0, prevent: true };
    }
    if (now - tracker.lastEventAt > WHEEL_RESET_MS || (tracker.dir && tracker.dir !== dir)) {
      tracker.acc = 0;
    }
    tracker.lastEventAt = now;
    tracker.dir = dir;
    tracker.acc += raw;
    if (Math.abs(tracker.acc) < WHEEL_THRESHOLD) {
      return { step: 0, prevent: true };
    }
    tracker.acc = 0;
    tracker.lastFlipAt = now;
    return { step: dir, prevent: true };
  }

  function playlistLink(value) {
    try {
      const rows = links(value);
      if (rows.length !== 1) return "";
      const url = new URL(rows[0].url);
      const bili = globalThis.JiyingBiliLists?.parse(url);
      if (bili) return bili.href;
      if (url.port || !/^(?:(?:www|m|music)\.youtube\.com|youtube\.com|youtu\.be|(?:www\.)?youtube-nocookie\.com)$/.test(url.hostname) ||
          !url.searchParams.has("list")) return "";
      return url.href;
    } catch { return ""; }
  }

  function links(text) {
    const tokens = String(text).replace(/(?:[，；、。]|,\s*|;)(?=https?:\/\/)/gi, " ")
      .match(/https?:\/\/[^\s<>"“”]+/gi) || [];
    const seen = new Map();
    for (const raw of tokens) {
      let url;
      try { url = new URL(raw.replace(/[。，；！？、）)\]】,;!]+$/g, "")); }
      catch { throw Error("有一条链接格式不正确，请检查后再试。"); }
      if (url.username || url.password) throw Error("请移除链接里的用户名和密码。");
      if (cloud.test(url.hostname)) throw Error("请从「网盘」打开分享，视频链接和网盘分享请分开添加。");
      url.hash = "";
      const list = globalThis.JiyingBiliLists?.parse(url);
      const weibo=globalThis.JiyingWeibo?.parse(url);
      if(weibo)url=new URL(weibo.url);
      if (list) url = new URL(list.href);
      const match = playingSites.test(url.hostname) && url.pathname.match(/^\/(?:s\/)?video\/(BV[\da-zA-Z]{10}|av\d+)\/?$/);
      if (match) {
        const index = url.searchParams.get("p") || "1";
        if (!/^[1-9]\d{0,5}$/.test(index)) throw Error("B 站分 P 编号无效。");
        url = new URL("https://www.bilibili.com/video/" + match[1] + "/?p=" + index);
      }
      if (url.hostname === "m.douyin.com" || url.hostname === "www.douyin.com" || url.hostname === "douyin.com") {
        const id = ["modal_id", "aweme_id", "vid", "item_id"].map(k => url.searchParams.get(k)).find(v => /^\d{10,22}$/.test(v));
        if (id && !/\/video\/\d+/.test(url.pathname)) url = new URL("https://www.douyin.com/video/" + id);
      }
      let title = url.pathname.split("/").filter(Boolean).pop() || url.hostname;
      try { title = decodeURIComponent(title); } catch { /* 保持原始文件名。 */ }
      if (match) title = match[1] + " · P" + url.searchParams.get("p");
      seen.set(url.href, { url: url.href, title: title.slice(0, 150), current: true });
      if (seen.size > 500) throw Error("每批最多 500 条不同链接，请分批粘贴。");
    }
    return [...seen.values()];
  }

  function qualityHeight(item) {
    if (!item) return 0;
    const formatMatch = /^(\d{2,5})p$/i.exec(String(item.format || "").trim());
    if (formatMatch) return Number(formatMatch[1]);
    const w = Number(item.width) || 0, h = Number(item.height) || 0;
    if (w > 0 && h > 0) return Math.min(w, h);
    return h || w || parseInt(item.format, 10) || 0;
  }

  function rankItems(items) {
    const valid = (Array.isArray(items) ? items : []).filter(item => item?.downloadable && !["audio", "音频"].includes(item.kind));
    const ranked = [...valid].sort((a, b) => qualityHeight(b) - qualityHeight(a) || (b.fps || 0) - (a.fps || 0) || (b.bitrate || 0) - (a.bitrate || 0));
    if (!ranked.length) throw Error("未找到可下载的完整视频。");
    if (ranked.length > 1 && (!ranked[0].source || ranked.some(item => item.part && item.part !== ranked[0].part)))
      throw Error("该页面包含多个作品，请单独解析并选择。");
    return ranked;
  }

  function selectItem(items, limit) {
    const ranked = rankItems(items);
    if (!limit) return ranked[0];
    const choice = ranked.find(item => qualityHeight(item) > 0 && qualityHeight(item) <= limit);
    if (!choice && ranked.some(item => qualityHeight(item))) throw Error("没有符合画质上限的资源，请更改后重试。");
    return choice || ranked[0];
  }

  /**
   * 解析批量序号输入（对齐桌面端 BatchSelection.TryParseRange），支持全角数字、中英文分隔符和连续范围。
   */
  function parseRange(input, entries) {
    const text = String(input || "").trim();
    if (!text) return { ok: false, indexes: new Set(), error: "请填写序号，例如 1-5，8，12-15。" };
    const available = new Set(entries.map(item => item.index));
    const parsed = new Set();
    let pos = 0;
    const genericError = "序号格式有误，请输入正整数或连续范围，例如 1-5，8。";
    const skipSpace = () => { while (pos < text.length && /\s/.test(text[pos])) pos++; };
    const readInt = () => {
      let value = 0, digits = 0;
      while (pos < text.length) {
        const code = text.charCodeAt(pos);
        const digit = code >= 48 && code <= 57 ? code - 48 : code >= 65296 && code <= 65305 ? code - 65296 : -1;
        if (digit < 0) break;
        if (value > Math.floor((2147483647 - digit) / 10)) return 0;
        value = value * 10 + digit;
        digits++;
        pos++;
      }
      return digits > 0 && value > 0 ? value : 0;
    };
    while (pos < text.length) {
      skipSpace();
      const first = readInt();
      if (!first) return { ok: false, indexes: new Set(), error: genericError };
      let last = first;
      const beforeRange = pos;
      skipSpace();
      if (pos < text.length && "-－–—~～".includes(text[pos])) {
        pos++;
        skipSpace();
        last = readInt();
        if (!last) return { ok: false, indexes: new Set(), error: genericError };
        if (last < first) return { ok: false, indexes: new Set(), error: "范围起点不能大于终点。" };
        skipSpace();
      }
      for (let idx = first; idx <= last; idx++) {
        if (!available.has(idx)) return { ok: false, indexes: new Set(), error: "列表中没有序号 " + idx + "。" };
        parsed.add(idx);
      }
      if (pos >= text.length) break;
      if (",，、;；".includes(text[pos])) {
        pos++;
        skipSpace();
        if (pos >= text.length) return { ok: false, indexes: new Set(), error: genericError };
      } else if (pos === beforeRange) {
        return { ok: false, indexes: new Set(), error: genericError };
      }
    }
    return { ok: true, indexes: parsed, error: "" };
  }

  function parseSingleIndex(text) {
    const trimmed = String(text || "").trim();
    if (!trimmed) return 0;
    let value = 0;
    for (let i = 0; i < trimmed.length; i++) {
      const code = trimmed.charCodeAt(i);
      const digit = code >= 48 && code <= 57 ? code - 48 : code >= 65296 && code <= 65305 ? code - 65296 : -1;
      if (digit < 0) return 0;
      if (value > Math.floor((2147483647 - digit) / 10)) return 0;
      value = value * 10 + digit;
    }
    return value;
  }

  /**
   * 按标题关键词或精确序号及解析状态筛选批量条目。
   */
  function matchesEntry(row, query, state = "all") {
    const q = String(query || "").trim();
    if (q) {
      const titleHit = String(row.title || "").toLowerCase().includes(q.toLowerCase());
      const indexHit = parseSingleIndex(q);
      if (!titleHit && !(indexHit > 0 && row.index === indexHit)) return false;
    }
    if (state === "waiting") return !row.added && !row.ready && !row.probeFailed;
    if (state === "ready") return !row.added && !!row.ready && !!row.selectedUrl;
    if (state === "failed") return !row.added && (!!row.probeFailed || !!row.submitFailed);
    if (state === "submitted") return !!row.added;
    return true;
  }

  /**
   * 统计各状态条目数量，与 matchesEntry 口径保持 100% 一致。
   */
  function summarizeStates(rows) {
    const counts = { all: 0, waiting: 0, ready: 0, failed: 0, submitted: 0 };
    for (const row of Array.isArray(rows) ? rows : []) {
      counts.all++;
      if (matchesEntry(row, "", "waiting")) counts.waiting++;
      if (matchesEntry(row, "", "ready")) counts.ready++;
      if (matchesEntry(row, "", "failed")) counts.failed++;
      if (matchesEntry(row, "", "submitted")) counts.submitted++;
    }
    return counts;
  }

  /**
   * 对已解析条目统一匹配目标画质（0 表示各自最高，其余为短边/档位匹配），缺少该档位时返回 null。
   */
  function applyQuality(row, height) {
    if (!row?.ready || !Array.isArray(row.items) || !row.items.length || row.direct) return null;
    if (!height) return row.items[0];
    const exact = row.items.find(item => height >= 2160 ? qualityHeight(item) >= 2160 : qualityHeight(item) === height);
    return exact || null;
  }

  /**
   * 构建统一画质弹出菜单的各档位与实际命中数量提示，消除画质猜测。
   */
  function qualityMenuOptions(rows) {
    const targets = (Array.isArray(rows) ? rows : []).filter(r => r && r.checked && !r.added && r.ready && !r.direct);
    const total = targets.length;
    const hitCount = height => targets.filter(r => !!applyQuality(r, height)).length;
    const fourK = hitCount(2160);
    const options = [{
      value: 0,
      name: "各自最高画质",
      count: total,
      countText: total > 0 ? "（" + total + "）" : "",
      label: total > 0 ? "各自最高画质（" + total + "）" : "各自最高画质"
    }];
    if (fourK > 0) {
      options.push({
        value: 2160,
        name: "4K",
        count: fourK,
        countText: "（" + fourK + " 个视频）",
        label: "4K（" + fourK + " 个视频）"
      });
    }
    for (const height of [1080, 720, 480]) {
      const count = hitCount(height);
      options.push({
        value: height,
        name: height + "p",
        count,
        countText: "（" + count + "）",
        label: height + "p（" + count + "）"
      });
    }
    return options;
  }

  /**
   * 提交阶段刷新页面地址后，按用户已选画质精准匹配同一档位。
   */
  function matchPreferred(items, preferred) {
    const ranked = rankItems(items);
    if (!preferred) return ranked[0];
    const sameUrl = ranked.find(item => item.url === preferred.url);
    if (sameUrl) return sameUrl;
    const targetH = qualityHeight(preferred);
    const targetFmt = String(preferred.format || "").toLowerCase();
    const samePart = preferred.part ? ranked.filter(item => item.part === preferred.part) : ranked;
    const pool = samePart.length ? samePart : ranked;
    return pool.find(item => qualityHeight(item) === targetH && String(item.format || "").toLowerCase() === targetFmt && (item.fps || 0) === (preferred.fps || 0))
      || pool.find(item => qualityHeight(item) === targetH && String(item.format || "").toLowerCase() === targetFmt)
      || pool.find(item => qualityHeight(item) === targetH)
      || (targetH > 0 ? pool.find(item => qualityHeight(item) > 0 && qualityHeight(item) <= targetH) : null)
      || pool[0];
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return "";
    if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2).replace(/\.?0+$/, "") + " GB";
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + " MB";
    if (bytes >= 1024) return (bytes / 1024).toFixed(1) + " KB";
    return bytes + " B";
  }

  function formatDuration(seconds) {
    const s = Math.floor(Number(seconds) || 0);
    if (s <= 0) return "";
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    const pad = n => String(n).padStart(2, "0");
    return h > 0 ? h + ":" + pad(m) + ":" + pad(r) : pad(m) + ":" + pad(r);
  }

  function selectedFormat(row) {
    if (!row?.items?.length) return null;
    return row.items.find(item => item.url === row.selectedUrl) || row.items[0];
  }

  function sizeSummary(rows) {
    let bytes = 0, unknown = 0;
    for (const row of rows) {
      if (!row?.ready) continue;
      const item = selectedFormat(row);
      const audioBytes = item?.audioTracks?.find(t => t.rate === row.audioRate)?.size || item?.audioSize;
      const size = row.audioOnly ? Number(audioBytes || 0)
        : Number(item?.size || item?.estimatedSize || 0) + (audioBytes && item?.audioSize ? audioBytes - item.audioSize : 0);
      if (size > 0) bytes += size;
      else unknown++;
    }
    if (!bytes) return "";
    const text = formatBytes(bytes);
    return unknown === 0 ? "约 " + text : "已知约 " + text + "，另有 " + unknown + " 个大小未知";
  }

  function siteLabel(url, source) {
    const map = { weibo:"微博", bilibili: "哔哩哔哩", youtube: "YouTube", x: "X", vimeo: "Vimeo", reddit: "Reddit", dailymotion: "Dailymotion", kuaishou: "快手", ixigua: "西瓜视频", hls: "点播流" };
    if (source && map[source]) return map[source];
    try {
      const host = new URL(url).hostname.replace(/^www\./, "");
      if (/(?:^|\.)bilibili\.com$/.test(host)) return "哔哩哔哩";
      if (/(?:^|\.)youtube\.com$|youtu\.be$/.test(host)) return "YouTube";
      if (/(?:^|\.)(?:x|twitter)\.com$/.test(host)) return "X";
      if (/(?:^|\.)douyin\.com$/.test(host)) return "抖音";
      return host;
    } catch { return ""; }
  }

  function qualityShort(item) {
    if (!item) return "";
    const base = String(item.format || "原始资源").replace(/(\d)P/i, "$1p");
    const h = qualityHeight(item);
    const tag = h >= 4320 ? " 8K" : (item.is4k || h >= 2160) && !/4k/i.test(base) ? " 4K" : "";
    const fps = item.fps >= 50 ? " " + Math.round(item.fps) + "fps" : "";
    return base + tag + fps;
  }

  function qualityOptionLabel(item) {
    const name = qualityShort(item);
    const bytes = formatBytes(item?.size || item?.estimatedSize);
    const prefix = item?.size ? "" : bytes ? "约 " : "";
    return bytes ? name + " · " + prefix + bytes : name;
  }

  function qualityDetail(item) {
    if (!item) return "";
    const parts = [];
    if (item.fps >= 24) parts.push(Math.round(item.fps) + "fps");
    const bytes = formatBytes(item.size || item.estimatedSize);
    if (bytes) parts.push((item.size ? "" : "约 ") + bytes);
    if (item.pair || item.hls || item.requiresMux) parts.push("音画合并");
    else if (item.kind === "audio") parts.push("音频原文件");
    else if (item.direct) parts.push("直链原文件");
    return parts.join(" · ");
  }

  function buildEntry(raw, index, initial) {
    let path = "";
    try { path = new URL(raw.url).pathname; } catch { /* 保留默认路径。 */ }
    const isDirect = direct.test(path);
    const ext = (path.split(".").pop() || "媒体").toUpperCase();
    const directItem = isDirect ? {
      url: raw.url, name: raw.title, kind: audio.test(path) ? "audio" : "video",
      format: ext, downloadable: true, direct: true
    } : null;
    const base = {
      index: index + 1,
      url: raw.url,
      title: raw.title,
      listTitle: raw.listTitle || "",
      poster: raw.poster || "",
      duration: Number(raw.duration) || 0,
      source: raw.source || "",
      direct: isDirect,
      checked: raw.current !== false,
      added: false,
      skipped: false,
      ready: isDirect,
      probing: false,
      probeFailed: false,
      submitFailed: false,
      error: "",
      status: isDirect ? "直链 · " + ext : "待解析",
      items: directItem ? [directItem] : [],
      selectedUrl: directItem ? directItem.url : ""
    };
    if (initial && initial.url === raw.url && Array.isArray(initial.items) && initial.items.length) {
      try {
        const ranked = rankItems(initial.items);
        const chosen = ranked.find(item => item.url === initial.selectedUrl) || ranked[0];
        return {
          ...base,
          title: initial.title || base.title,
          poster: chosen.poster || initial.poster || base.poster,
          duration: Number(chosen.duration || initial.duration || base.duration) || 0,
          source: chosen.source || base.source,
          ready: true,
          status: qualityShort(chosen),
          items: ranked,
          selectedUrl: chosen.url
        };
      } catch { /* 单条初始结果不可用于批量时回退为待解析。 */ }
    }
    return base;
  }

  /**
   * 轻量出入场存在态：支持打开与关闭双向平滑过渡，且在减少动效或键盘模式下 0ms 瞬切。
   */
  function usePresence(React, open, exitMs = 140) {
    const [phase, setPhase] = React.useState(open ? "open" : "closed");
    const phaseRef = React.useRef(phase);
    phaseRef.current = phase;
    React.useEffect(() => {
      if (open) {
        setPhase("open");
        return;
      }
      if (phaseRef.current === "closed") return;
      if (!motionAllowed()) {
        setPhase("closed");
        return;
      }
      setPhase("closing");
      const timer = setTimeout(() => setPhase("closed"), exitMs);
      return () => clearTimeout(timer);
    }, [open, exitMs]);
    return { mounted: open || phase === "closing", closing: !open && phase === "closing" };
  }

  function useBatch(React, send) {
    const [rows, setRows] = React.useState([]);
    const [title, setTitle] = React.useState("");
    const [collection, setCollection] = React.useState(false);
    const [currentUrl, setCurrentUrl] = React.useState("");
    const [limit, setLimitState] = React.useState(() => loadSavedLimit());
    const [mode, setMode] = React.useState("");
    const [message, setMessage] = React.useState("");
    const [pickerOpen, setPickerOpen] = React.useState(false);
    const [notice, setNotice] = React.useState("");
    const stop = React.useRef(false);
    const lock = React.useRef(false);
    const rowsRef = React.useRef(rows);
    const limitRef = React.useRef(limit);
    const batchSeq = React.useRef(0);
    rowsRef.current = rows;
    limitRef.current = limit;

    const setLimit = next => {
      const clean = saveLimit(next);
      limitRef.current = clean;
      setLimitState(clean);
      return clean;
    };

    const busy = mode !== "";
    const selected = rows.filter(row => row.checked && !row.added);
    const readySelected = selected.filter(row => row.ready && !!selectedFormat(row));
    const unparsedSelected = selected.filter(row => !row.ready);
    const failedSelected = selected.filter(row => row.probeFailed);
    const submittedCount = rows.filter(row => row.added).length;
    const currentRow = rows.find(row => row.url === currentUrl) || rows[0] || null;
    const canSubmitCurrent = !!currentRow && currentRow.ready && !currentRow.added && selected.length === 0;
    const totalSize = sizeSummary(readySelected.length ? readySelected : canSubmitCurrent ? [currentRow] : []);

    const updateRows = updater => {
      setRows(old => {
        const next = updater(old);
        rowsRef.current = next;
        return next;
      });
    };

    const patch = (url, next) => updateRows(old => old.map(row => row.url === url ? { ...row, ...next } : row));

    function start(entries, heading, keepOrOptions = false) {
      if (lock.current) return;
      const options = typeof keepOrOptions === "boolean" ? { keep: keepOrOptions } : (keepOrOptions || {});
      const keep = !!options.keep;
      const isCollection = options.collection != null ? !!options.collection : /选集|播放列表/.test(heading || "");
      const initial = options.initial || null;
      batchSeq.current++;

      setTitle(heading);
      setCollection(isCollection);
      setMessage("");
      setNotice("");
      setPickerOpen(false);
      const previous = new Map(keep ? (options.previous || rowsRef.current).map(r => [r.url, r]) : []);
      const fresh = entries.map((entry, idx) => {
        const kept = previous.get(entry.url);
        return kept ? { ...kept, probing: false, index: idx + 1 } : buildEntry(entry, idx, initial);
      });
      rowsRef.current = fresh;
      setRows(fresh);
      const focusRow = (initial && fresh.find(r => r.url === initial.url))
        || (keep && fresh.find(r => r.url === currentUrl))
        || fresh.find(r => r.checked)
        || fresh[0];
      setCurrentUrl(focusRow ? focusRow.url : "");
      if (options.autoProbe) {
        const pendingUrls = fresh.filter(r => r.checked && !r.added && !r.ready && !r.direct).map(r => r.url);
        if (pendingUrls.length) setTimeout(() => { probeUrls(pendingUrls, {granted:!!options.granted}).catch(() => {}); }, 0);
      }
    }

    function clear() {
      if (lock.current) return;
      batchSeq.current++;

      rowsRef.current = [];
      setRows([]);
      setCurrentUrl("");
      setMessage("");
      setNotice("");
      setPickerOpen(false);
    }

    async function ensureHostPermission(targets) {
      if (!targets.some(row => !row.direct || row.clip)) return true;
      if (targets.every(row=>row.direct)) {
        const origins = [...new Set(targets.filter(row => row.clip).map(row=>new URL(row.url))
          .filter(url=>!["localhost","127.0.0.1","[::1]"].includes(url.hostname)).map(url=>url.protocol+"//"+url.hostname+"/*"))];
        return !origins.length || chrome.permissions.request({origins});
      }
      return chrome.permissions.request({ origins: ["http://*/*", "https://*/*"] });
    }

    async function probeUrls(urls, { silentPermission = false, granted = false } = {}) {
      if (lock.current) return;
      const seq = batchSeq.current;
      const wanted = new Set(urls);
      const targets = rowsRef.current.filter(row => wanted.has(row.url) && !row.added && !row.direct);
      if (!targets.length) return { ready: 0, failed: 0, stopped: false, summary: "" };
      if (silentPermission) {
        if (!chrome.permissions?.contains) return;
        const granted = await chrome.permissions.contains({ origins: ["http://*/*", "https://*/*"] }).catch(() => false);
        if (!granted) return;
      } else if (!granted && !(await ensureHostPermission(targets))) {
        const err = "需要网页访问权限才能解析所选作品。";
        setMessage(err);
        return { ready: 0, failed: 0, stopped: true, summary: err };
      }
      if (lock.current || seq !== batchSeq.current) return;
      stop.current = false;
      lock.current = true;
      setMode("probe");
      setMessage("");
      let readyCount = 0, failedCount = 0;
      try {
        for (let i = 0; i < targets.length; i++) {
          if (stop.current || seq !== batchSeq.current) break;
          const row = targets[i];
          setMessage(targets.length > 1 ? "正在解析 " + (i + 1) + " / " + targets.length : "正在读取当前视频画质…");
          patch(row.url, { probing: true, probeFailed: false, error: "", status: "正在读取画质…" });
          try {
            const result = await send("resolve-source", { url: row.url });
            if (seq !== batchSeq.current) break;
            const ranked = rankItems(result.items);
            const chosen = selectItem(ranked, limitRef.current);

            readyCount++;
            patch(row.url, {
              probing: false,
              ready: true,
              probeFailed: false,
              submitFailed: false,
              error: "",
              // 空间合集可能有专用标题和封面，读取正片画质后保留列表里的名称与 HTTPS 封面。
              title: row.listTitle || chosen.name || result.title || row.title,
              poster: (row.listTitle && row.poster) || chosen.poster || result.poster || row.poster,
              duration: Number(chosen.duration || result.duration || row.duration) || 0,
              source: chosen.source || row.source,
              items: ranked,
              selectedUrl: chosen.url,
              status: qualityShort(chosen)
            });
          } catch (error) {
            if (seq !== batchSeq.current) break;
            failedCount++;
            const reason = error?.message || "解析失败";
            patch(row.url, {
              probing: false,
              ready: false,
              probeFailed: true,
              error: reason,
              status: "解析失败 · " + reason
            });
          }
        }
        if (seq !== batchSeq.current) return;
        const summary = targets.length > 1
          ? (stop.current ? "已停止解析 · " : "") + "已解析 " + readyCount + " 项" + (failedCount ? "，" + failedCount + " 项失败，可重试" : "")
          : failedCount ? "解析失败，可重试本条" : "";
        setMessage(summary);
        return { ready: readyCount, failed: failedCount, stopped: stop.current, summary };
      } finally {
        if (seq === batchSeq.current) {
          lock.current = false;
          setMode("");
        }
      }
    }

    function probeSelected() {
      const urls = rowsRef.current.filter(row => row.checked && !row.added && !row.ready).map(row => row.url);
      return probeUrls(urls);
    }

    function probeOne(url) {
      return probeUrls([url]);
    }

    function setCurrent(url, autoProbe = false) {
      if (!url || url === currentUrl) return;
      setCurrentUrl(url);
      if (autoProbe && !lock.current) {
        const target = rowsRef.current.find(row => row.url === url);
        if (target && !target.ready && !target.probeFailed && !target.added && !target.direct) {
          probeUrls([url], { silentPermission: true }).catch(() => {});
        }
      }
    }

    function setRowQuality(url, itemUrl) {
      updateRows(old => old.map(row => {
        if (row.url !== url || !row.ready) return row;
        const nextItem = row.items.find(item => item.url === itemUrl);
        if (!nextItem) return row;
        return { ...row, selectedUrl: nextItem.url, status: qualityShort(nextItem) };
      }));
    }

    function applyQualityToSelected(height) {
      if (lock.current) return null;
      const h = setLimit(height);
      const targets = rowsRef.current.filter(row => row.checked && !row.added && row.ready && !row.direct);
      if (!targets.length) {
        const label = h ? "最高 " + h + "p" : "最高可用画质";
        setNotice("新解析的视频将默认选择" + label);
        return { changed: 0, unavailable: 0, label };
      }
      let changed = 0;
      const nextRows = rowsRef.current.map(row => {
        if (!row.checked || row.added || !row.ready || row.direct) return row;
        const match = applyQuality(row, h);
        if (!match) return row;
        changed++;
        return { ...row, selectedUrl: match.url, status: qualityShort(match) };
      });
      rowsRef.current = nextRows;
      setRows(nextRows);
      const unavailable = targets.length - changed;
      const label = h === 0 ? "各自最高画质" : h >= 2160 ? "4K" : h + "p";
      const tip = changed === 0
        ? "已选视频中没有 " + label + "，已保留原画质"
        : "已为 " + changed + " 个视频选择 " + label + (unavailable ? "（" + unavailable + " 个无此档位，保留原画质）" : "");
      setNotice(tip);
      return { changed, unavailable, label, tip };
    }

    async function submit(saveAs, threads, options = {}) {
      if (lock.current && !(options.all && mode === "probe")) return;
      if (mode === "probe") {
        batchSeq.current++;
        stop.current = true;
        updateRows(old => old.map(row => row.probing ? {...row, probing:false, status:"待解析"} : row));
      }
      let targets = rowsRef.current.filter(row => row.checked && !row.added && (options.all || row.ready));
      if (!targets.length && canSubmitCurrent) targets = [currentRow];
      if (!targets.length) { lock.current=false; setMode(""); return; }
      lock.current = true;
      setMode("submit");
      setMessage("");
      setNotice("");
      try {
        if (!(await ensureHostPermission(targets))) throw Error("需要网页访问权限才能解析所选作品。");
        const data = await send("batch-start", {
          title, saveAs, threads, limit: limitRef.current, folder: options.folder, numbered: options.numbered,
          rows: targets.map(row => {
            const item = selectedFormat(row);
            return {
              url: row.url, index: row.index, title: item?.name || row.title, poster: row.poster,
              audioOnly: !!row.audioOnly, audioRate: row.audioRate, clip: row.clip, duration: row.duration,
              item: !row.direct && item ? {
                url: item.url, format: item.format, source: item.source, fps: item.fps, width: item.width,
                height: item.height, size: item.size, part: item.part, cid: item.cid, videoId: item.videoId,
                refresh: !!(item.pair || item.requiresMux || item.hls || item.source === "youtube")
              } : null
            };
          })
        });
        const admitted = new Set(targets.map(t => t.url)), skipped = new Set(data.skipped), present = new Set(data.present);
        updateRows(old => old.map(row => admitted.has(row.url) ? {
          ...row, checked: false, added: !skipped.has(row.url), skipped: skipped.has(row.url),
          error: "", submitFailed: false, status: present.has(row.url) ? "已跳过 · 本机已有文件" : skipped.has(row.url) ? "已跳过 · 正在队列中" : "已入队"
        } : row));
        const summary = "已加入 " + data.success + " 项" +
          (skipped.size ? "，跳过 " + skipped.size + " 项重复任务" : "，关闭侧栏也会继续");
        setMessage(summary);
        return { success: data.success, skipped: skipped.size, failed: 0, summary };
      } catch (error) {
        const summary = error.message || "无法提交，请重试。";
        setMessage(summary);
        return { success: 0, failed: targets.length, summary };
      } finally {
        lock.current = false;
        setMode("");
      }
    }

    return {
      rows, selected, readySelected, unparsedSelected, failedSelected, submittedCount,
      title, collection, currentRow, canSubmitCurrent, totalSize,
      limit, setLimit, mode, busy, message, notice, setNotice,
      pickerOpen, setPickerOpen,
      start, clear, patch, setCurrent, setRowQuality, applyQualityToSelected,
      probeSelected, probeOne, submit,
      stop: () => {
        stop.current = true;
        setMessage(mode === "probe" ? "正在停止解析…" : "正在停止后续提交…");
      },
      all: (checked, urls) => updateRows(old => old.map(row => {
        if (row.added) return row;
        if (urls && !urls.has(row.url)) return row;
        return { ...row, checked };
      })),
      invert: urls => updateRows(old => old.map(row => {
        if (row.added) return row;
        if (urls && !urls.has(row.url)) return row;
        return { ...row, checked: !row.checked };
      })),
      keepOnly: urls => updateRows(old => old.map(row => row.added || urls.has(row.url) ? row : { ...row, checked: false })),
      selectOnly: urls => updateRows(old => old.map(row => row.added ? row : { ...row, checked: urls.has(row.url) })),
      selectByIndexes: (indexes, append) => updateRows(old => old.map(row => {
        if (row.added) return row;
        return { ...row, checked: indexes.has(row.index) || (append && row.checked) };
      }))
    };
  }

  /* 桌面端同款无封面深蓝播放图标占位（纯 CSS 渐变底，避免重复 SVG 渐变 ID）。 */
  function CoverPhoto({ React, url, failedMap, onFail, pending }) {
    const h = React.createElement;
    const valid = /^https?:\/\//i.test(url || "") && !failedMap[url];
    const [loadedUrl, setLoadedUrl] = React.useState(() => valid && loadedCovers.has(url) ? url : "");
    const imgRef = React.useRef(null);

    React.useLayoutEffect(() => {
      if (!valid) return;
      if (loadedCovers.has(url)) {
        setLoadedUrl(url);
        return;
      }
      const img = imgRef.current;
      if (img && img.complete && img.naturalWidth > 0) {
        rememberLoadedCover(url);
        setLoadedUrl(url);
      }
    }, [valid, url]);

    return h("div", { className: "jy-cover-media" },
      ((valid && loadedUrl !== url && !loadedCovers.has(url)) || (!url && pending)) &&
        h("i", {className:"jy-ghost jy-ghost-cover","aria-hidden":true}),
      h("svg", { className: "jy-cover-placeholder", viewBox: "0 0 256 144", "aria-hidden": "true" },
        h("rect", { x: "113", y: "61", width: "30", height: "22", rx: "5", fill: "none", stroke: "rgba(255,255,255,.78)", strokeWidth: "2" }),
        h("path", { d: "M125 66.5 L133.5 72 L125 77.5 Z", fill: "rgba(255,255,255,.92)" })),
      valid && h("img", {
        ref: imgRef,
        src: url,
        referrerPolicy: "no-referrer",
        alt: "",
        draggable: false,
        "data-loaded": loadedUrl === url || loadedCovers.has(url) ? "true" : "false",
        onLoad: () => { rememberLoadedCover(url); setLoadedUrl(url); },
        onError: () => onFail(url)
      }));
  }

  function List({ React, batch, close, openOne, playlist, reload, backgroundAll }) {
    const h = React.createElement;
    const {
      rows, title, collection, currentRow, limit, mode, busy, selected, readySelected,
      unparsedSelected, failedSelected, submittedCount, totalSize, message, notice, setNotice,
      pickerOpen, setPickerOpen
    } = batch;
    const [query, setQuery] = React.useState("");
    const [stateFilter, setStateFilter] = React.useState("all");
    const [rangeOpen, setRangeOpen] = React.useState(false);
    const [rangeText, setRangeText] = React.useState("");
    const [rangeError, setRangeError] = React.useState("");
    const [qualityMenuOpen, setQualityMenuOpen] = React.useState(false);
    const [flipState, setFlipState] = React.useState({ dir: 0, tick: 0 });
    const [failedCovers, setFailedCovers] = React.useState({});
    const dragRef = React.useRef(null);
    const wheelRef = React.useRef({ acc: 0, dir: 0, lastEventAt: 0, lastFlipAt: 0 });
    const deckRef = React.useRef(null);
    const chipRef = React.useRef(null);
    const pickerRef = React.useRef(null);
    const selectAllRef = React.useRef(null);
    const searchRef = React.useRef(null);
    const rangeInputRef = React.useRef(null);
    const qualityMenuRef = React.useRef(null);
    const qualityTriggerRef = React.useRef(null);
    const stepRef = React.useRef(null);
    const prevPickerOpen = React.useRef(false);
    globalThis.JiyingMotion.useDeckTurn(React,deckRef,flipState,currentRow?.url);

    const pickerPresence = usePresence(React, pickerOpen, 120);
    const qualityPresence = usePresence(React, pickerOpen && qualityMenuOpen, 90);

    const visible = React.useMemo(
      () => rows.filter(row => matchesEntry(row, query, stateFilter)),
      [rows, query, stateFilter]
    );
    const stateCounts = React.useMemo(() => summarizeStates(rows), [rows]);
    const failedRows = React.useMemo(() => rows.filter(r => matchesEntry(r, "", "failed")), [rows]);
    const filtered = query.trim().length > 0 || stateFilter !== "all";
    const visibleUrls = React.useMemo(() => new Set(visible.map(r => r.url)), [visible]);
    const selectableVisible = visible.filter(r => !r.added);
    const visibleSelected = selectableVisible.filter(r => r.checked).length;
    const hiddenSelected = selected.length - visibleSelected;
    const allVisibleChecked = selectableVisible.length > 0 && visibleSelected === selectableVisible.length;
    const partialVisibleChecked = visibleSelected > 0 && visibleSelected < selectableVisible.length;
    const anyReady = rows.some(r => r.ready && !r.direct);
    const readyCheckedCount = readySelected.filter(r => !r.direct).length;
    const menuOptions = React.useMemo(() => qualityMenuOptions(rows), [rows]);

    const currentIdx = currentRow ? Math.max(0, rows.findIndex(r => r.url === currentRow.url)) : 0;
    const count = rows.length;

    const markCoverFailed = React.useCallback(url => {
      setFailedCovers(old => old[url] ? old : { ...old, [url]: true });
    }, []);

    // 预加载当前条前后各 2 张封面，切页时直接从内存缓存瞬显无闪白。
    React.useEffect(() => {
      if (!currentRow || count < 2) return;
      const urls = neighborPosters(rows, currentIdx, 2, failedCovers);
      for (const url of urls) preloadCover(url, markCoverFailed);
    }, [rows, currentIdx, count, currentRow, failedCovers, markCoverFailed]);

    React.useEffect(() => {
      if (selectAllRef.current) selectAllRef.current.indeterminate = partialVisibleChecked;
    }, [partialVisibleChecked, pickerOpen]);

    React.useEffect(() => {
      if (!pickerOpen) {
        setQualityMenuOpen(false);
        if (prevPickerOpen.current) {
          prevPickerOpen.current = false;
          // 仅当焦点原本停留在弹窗内部时归还焦点到主卡入口胶囊，避免打断其他点击。
          if (!pickerRef.current || pickerRef.current.contains(document.activeElement)) {
            setTimeout(() => chipRef.current?.focus?.(), 0);
          }
        }
        return;
      }
      prevPickerOpen.current = true;
      const onKey = event => {
        if (event.key === "Escape") {
          if (qualityMenuOpen) {
            setQualityMenuOpen(false);
            qualityTriggerRef.current?.focus();
          } else if (rangeOpen) {
            setRangeOpen(false);
            setRangeError("");
          } else {
            setPickerOpen(false);
          }
        }
      };
      addEventListener("keydown", onKey);
      return () => removeEventListener("keydown", onKey);
    }, [pickerOpen, rangeOpen, qualityMenuOpen, setPickerOpen]);

    React.useEffect(() => {
      if (!qualityMenuOpen) return;
      const onDown = event => {
        if (qualityMenuRef.current && !qualityMenuRef.current.contains(event.target)) setQualityMenuOpen(false);
      };
      addEventListener("pointerdown", onDown);
      return () => removeEventListener("pointerdown", onDown);
    }, [qualityMenuOpen]);

    React.useEffect(() => {
      if (pickerOpen) {
        const t = setTimeout(() => searchRef.current?.focus(), 20);
        return () => clearTimeout(t);
      }
    }, [pickerOpen]);

    React.useEffect(() => {
      if (!notice) return;
      const t = setTimeout(() => setNotice(""), 3600);
      return () => clearTimeout(t);
    }, [notice, setNotice]);

    // 在封面区挂载非被动滚轮监听，实现横向/纵向轻滚翻片且不破坏页面正常滚动。
    React.useEffect(() => {
      const node = deckRef.current;
      if (!node || count < 2) return;
      const onWheel = event => {
        if (busy || pickerOpen) return;
        const verdict = resolveWheelStep({
          deltaX: event.deltaX,
          deltaY: event.deltaY,
          shiftKey: event.shiftKey,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
          count,
          currentIdx,
          now: Date.now(),
          state: wheelRef.current
        });
        if (verdict.prevent) event.preventDefault();
        if (verdict.step) stepRef.current?.(verdict.step);
      };
      node.addEventListener("wheel", onWheel, { passive: false });
      return () => node.removeEventListener("wheel", onWheel);
    }, [count, currentIdx, busy, pickerOpen]);

    if (!currentRow) return null;

    const deckPos = count < 2 ? "single" : currentIdx === 0 ? "first" : currentIdx === count - 1 ? "last" : "middle";
    const rearFirst = count < 2 ? null : deckPos === "last" ? rows[currentIdx - 1] : rows[currentIdx + 1];
    const rearSecond = count < 3 ? null
      : deckPos === "first" ? rows[currentIdx + 2]
      : deckPos === "last" ? rows[currentIdx - 2]
      : rows[currentIdx - 1];

    const step = (delta,moved=0,origin) => {
      if (count < 2) return;
      const next = rows[(currentIdx + delta + count) % count];
      const node=deckRef.current,front=node?.querySelector(".jy-photo-front"),old=node?.querySelector(".jy-photo-outgoing");
      const previous=origin || (front&&getComputedStyle(front).transform);
      const reverse=flipState.from===next.url && old?.getAnimations().some(a=>a.id==="jy-cover-out")
        ? getComputedStyle(old).transform : "";
      setFlipState(state=>({dir:delta>0?1:-1,tick:state.tick+1,from:currentRow.url,to:next.url,
        poster:currentRow.poster,pos:deckPos,moved,previous,reverse}));
      batch.setCurrent(next.url, collection);
    };
    stepRef.current = step;

    // 拖拽过程直接更新合成层 CSS 变量，零 React 重渲染、零布局抖动。
    const applyDragStyle = (dx, width, dragging) => {
      const node = deckRef.current;
      if (!node) return;
      if (!dragging) {
        delete node.dataset.dragging;
        node.style.setProperty("--drag-x", "0px");
        node.style.setProperty("--drag-p", "0");
        node.style.setProperty("--drag-abs", "0");
        node.style.setProperty("--drag-next", "0");
        node.style.setProperty("--drag-prev", "0");
        return;
      }
      const clamped = Math.max(-76, Math.min(76, dx));
      const progress = Math.max(-1, Math.min(1, clamped / Math.max(120, width * 0.62)));
      const abs = Math.abs(progress);
      if (node.dataset.dragging!=="true") {
        for (const a of node.getAnimations({subtree:true})) if (a.id.startsWith("jy-cover-")) a.cancel();
      }
      node.dataset.dragging = "true";
      node.style.setProperty("--drag-x", clamped.toFixed(1) + "px");
      node.style.setProperty("--drag-p", progress.toFixed(4));
      node.style.setProperty("--drag-abs", abs.toFixed(4));
      node.style.setProperty("--drag-next", progress < 0 ? (-progress).toFixed(4) : "0");
      node.style.setProperty("--drag-prev", progress > 0 ? progress.toFixed(4) : "0");
    };

    const finishDragVisual = () => {
      applyDragStyle(0, 1, false);
    };

    const onDeckPointerDown = event => {
      if (event.button !== 0 || count < 2) return;
      const rect = event.currentTarget.getBoundingClientRect();
      dragRef.current = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        width: Math.max(1, rect.width),
        moved: false,
        startRatio: (event.clientX - rect.left) / Math.max(1, rect.width)
      };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    };
    const onDeckPointerMove = event => {
      const drag = dragRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved) {
        if (Math.abs(dx) < Math.max(8, Math.abs(dy))) return;
        drag.moved = true;
      }
      // 直接在合成层写入 CSS 变量，零 React 重渲染且无额外一帧延迟。
      applyDragStyle(dx, drag.width, true);
    };
    const onDeckPointerUp = event => {
      const drag = dragRef.current;
      if (!drag || drag.id !== event.pointerId) return;
      dragRef.current = null;
      const dx = event.clientX - drag.x;
      const threshold = Math.min(32, drag.width * 0.18);
      const origin=drag.moved?getComputedStyle(deckRef.current.querySelector(".jy-photo-front")).transform:"";
      finishDragVisual();
      if (drag.moved) {
        const moved=Math.min(.88,Math.abs(dx)/drag.width);
        if (dx <= -threshold) step(1,moved,origin);
        else if (dx >= threshold) step(-1,moved,origin);
        return;
      }
      // 点中左侧露出的后层封面时返回上一条，其余短按翻到下一条（对齐桌面端 PreviousPhotoAt）。
      if (currentIdx > 0 && drag.startRatio < 0.16) step(-1);
      else step(1);
    };
    const onDeckPointerCancel = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      finishDragVisual();
    };

    const activeFormat = selectedFormat(currentRow);
    const metaParts = [
      String(currentRow.index).padStart(2, "0") + " / " + count,
      siteLabel(currentRow.url, currentRow.source),
      formatDuration(currentRow.duration)
    ].filter(Boolean);

    const summaryParts = [];
    const retryOnly = !busy && failedSelected.length > 0 && failedSelected.length === unparsedSelected.length;
    if (readySelected.length > 0 && readySelected.length < selected.length) summaryParts.push(readySelected.length + " 项可下载");
    else if (selected.length > 0) summaryParts.push("已选 " + selected.length + " 项");
    else if (batch.canSubmitCurrent) summaryParts.push("可直接下载当前项");
    else if (!submittedCount) summaryParts.push("请勾选要下载的视频");
    if (totalSize) summaryParts.push(totalSize);
    if (unparsedSelected.length !== selected.length && unparsedSelected.length > failedSelected.length) summaryParts.push((unparsedSelected.length - failedSelected.length) + " 个待解析");
    if (failedSelected.length > 0 && !retryOnly) summaryParts.push(failedSelected.length + " 项失败");
    if (submittedCount > 0) summaryParts.push(submittedCount + " 个已入队");

    const applyRange = append => {
      const parsed = parseRange(rangeText, rows);
      if (!parsed.ok) {
        setRangeError(parsed.error);
        rangeInputRef.current?.focus();
        return;
      }
      const selectable = rows.filter(r => !r.added && parsed.indexes.has(r.index));
      if (!selectable.length) {
        setRangeError("这些视频已加入队列，无需重复勾选。");
        rangeInputRef.current?.focus();
        return;
      }
      batch.selectByIndexes(parsed.indexes, append);
      setRangeOpen(false);
      setRangeText("");
      setRangeError("");
      setQuery("");
      setStateFilter("all");
      batch.setCurrent(selectable[0].url, false);
    };

    const resetFilter = () => {
      setQuery("");
      setStateFilter("all");
      searchRef.current?.focus();
    };

    const selectFailedOnly = () => {
      if (busy || !failedRows.length) return;
      const failedUrls = new Set(failedRows.map(r => r.url));
      batch.selectOnly(failedUrls);
      setNotice("已仅选 " + failedRows.length + " 个失败项，返回主卡可集中重试");
    };

    const jumpToFailed = () => {
      if (!failedRows.length) return;
      const currentFailedIdx = failedRows.findIndex(r => r.url === currentRow.url);
      const target = failedRows[(currentFailedIdx + 1) % failedRows.length] || failedRows[0];
      setPickerOpen(false);
      batch.setCurrent(target.url, false);
    };

    // 选片弹窗 Tab 焦点循环，防止焦点逸出到遮罩下方的主卡。
    const onPickerKeyDown = event => {
      if (event.key !== "Tab" || !pickerRef.current) return;
      const focusables = [...pickerRef.current.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'
      )].filter(el => el.offsetParent !== null);
      if (focusables.length < 2) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || !pickerRef.current.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    const onQualityMenuKeyDown = event => {
      if (!qualityMenuOpen) return;
      const buttons = [...(qualityMenuRef.current?.querySelectorAll('[role="menuitem"]') || [])];
      if (!buttons.length) return;
      const idx = buttons.indexOf(document.activeElement);
      if (event.key === "ArrowDown") {
        event.preventDefault();
        buttons[(idx + 1 + buttons.length) % buttons.length].focus();
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        buttons[(idx - 1 + buttons.length) % buttons.length].focus();
      }
    };

    const inlineSummary=!busy && !message && !notice && !(readySelected.length && unparsedSelected.length);
    return h("section", { className: "jy-list jy-batch-card", "aria-label": "批量选择" },
      /* 顶部栏：批次标题与返回单条 */
      h("div", { className: "jy-row jy-batch-head" },
        h("strong", {title:playlist?.title || title}, playlist?.heading && playlist.title && playlist.title!==title ? title+" · "+playlist.title : title),
        h("button", { type: "button", className: "jy-link-btn", disabled: busy, onClick: close },
          h(globalThis.JiyingWorkspace.Icon,{React,name:"back",size:14}),"返回单条")),

      /* 桌面端同款：叠放封面翻片器 + 悬停箭头 + 左下角选片/选集胶囊 */
      h("div", { className: "jy-deck-frame", "data-pos": deckPos },
        /^https?:\/\//i.test(currentRow.poster || "") && !failedCovers[currentRow.poster] && h(globalThis.JiyingWorkspace.CoverZoom,{
          React, url:currentRow.poster, title:currentRow.title, key:currentRow.poster
        }),
        h("div", {
          ref: deckRef,
          className: "jy-deck",
          tabIndex: count > 1 ? 0 : -1,
          role: count > 1 ? "region" : undefined,
          "aria-label": "第 " + currentRow.index + " 条，共 " + count + " 条，左右翻片切换视频",
          onContextMenu: event => { if (count > 1) { event.preventDefault(); step(-1); } },
          onKeyDown: event => {
            if (event.key === "ArrowLeft") { event.preventDefault(); step(-1); }
            else if (event.key === "ArrowRight") { event.preventDefault(); step(1); }
          }
        },
          h("div", {
            className: "jy-deck-stage",
            onPointerDown: onDeckPointerDown,
            onPointerMove: onDeckPointerMove,
            onPointerUp: onDeckPointerUp,
            onPointerCancel: onDeckPointerCancel,
            onLostPointerCapture: onDeckPointerCancel
          },
            flipState.to===currentRow.url && h("div",{className:"jy-photo jy-photo-outgoing",key:"previous-"+flipState.tick,"aria-hidden":true},
              h(CoverPhoto,{React,url:flipState.poster,failedMap:failedCovers,onFail:markCoverFailed})),
            rearSecond && h("div", { className: "jy-photo jy-photo-back", "aria-hidden": "true" },
              h(CoverPhoto, { React, url: rearSecond.poster, failedMap: failedCovers, onFail: markCoverFailed })),
            rearFirst && h("div", { className: "jy-photo jy-photo-mid", "aria-hidden": "true" },
              h(CoverPhoto, { React, url: rearFirst.poster, failedMap: failedCovers, onFail: markCoverFailed })),
            h("div", {
              key: currentRow.url + ":" + flipState.tick,
              className: "jy-photo jy-photo-front",
              "data-flip": flipState.dir > 0 ? "next" : flipState.dir < 0 ? "prev" : "idle"
            },
              h(CoverPhoto, { React, url: currentRow.poster, pending:currentRow.probing, failedMap: failedCovers, onFail: markCoverFailed }),
              currentRow.added && h("span", { className: "jy-photo-badge" }, "已入队"))),
          count > 1 && h("div", { className: "jy-deck-arrows" },
            h("button", {
              type: "button", className: "jy-deck-arrow", "aria-label": "上一条视频", title: "上一条",
              onClick: event => { event.stopPropagation(); step(-1); }
            }, "‹"),
            h("button", {
              type: "button", className: "jy-deck-arrow", "aria-label": "下一条视频", title: "下一条",
              onClick: event => { event.stopPropagation(); step(1); }
            }, "›")),
          h("button", {
            ref: chipRef,
            type: "button",
            className: "jy-deck-chip",
            disabled: busy,
            onClick: event => { event.stopPropagation(); setPickerOpen(true); }
          },
            h("span", null, collection ? "选集 · " + count + " 集" : "选片 · " + count + " 条"),
            h("svg", { className: "jy-chip-chevron", viewBox: "0 0 12 12", "aria-hidden": "true" },
              h("path", { d: "M4.5 2.5 L8 6 L4.5 9.5", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round" }))))),

      /* 当前浏览条目的标题、来源与独立分辨率选择 */
      h("div", { className: "jy-batch-detail" },
        h("h3", { className: "jy-batch-title", title: currentRow.title }, currentRow.title),
        h("div", { className:"jy-batch-byline" },
          h("div", { className: "jy-batch-meta" }, metaParts.join("  ·  ")),
          !currentRow.direct && openOne && h("button", {
            type: "button", className: "jy-link-btn", disabled: busy,
            onClick: () => openOne(currentRow.url)
          }, "单条打开",h(globalThis.JiyingWorkspace.Icon,{React,name:"arrow",size:13}))),
        currentRow.ready && activeFormat
          ? h("label", {className:"jy-resolution jy-batch-resolution",title:qualityDetail(activeFormat)},
              h("span",null,"画质"),
              h("select", {
                className: "jy-quality-select",
                "aria-label": "当前视频分辨率",
                disabled: busy || currentRow.added || currentRow.items.length < 2,
                value: activeFormat.url,
                onChange: e => batch.setRowQuality(currentRow.url, e.target.value)
              }, ...currentRow.items.map(item => h("option", { key: item.url, value: item.url }, qualityOptionLabel(item)))),
              currentRow.items.length>1 && !currentRow.added && h(globalThis.JiyingWorkspace.Icon,{React,name:"arrow",size:16}))
          : currentRow.probing ? h("div",{className:"jy-ghost jy-ghost-quality",role:"status","aria-label":"正在读取画质"})
          : !busy && !currentRow.added && !currentRow.error && !currentRow.probeFailed && !currentRow.submitFailed
          ? h("button",{type:"button",className:"jy-read-quality",onClick:()=>batch.probeOne(currentRow.url)},
              "读取本条画质",h(globalThis.JiyingWorkspace.Icon,{React,name:"arrow",size:16}))
          : h("div", { className: "jy-current-notice" },
              h("span", { className: currentRow.probeFailed || currentRow.submitFailed ? "jy-fail" : "" },
                currentRow.error || currentRow.status || "待解析"),
              !currentRow.added && !currentRow.probing && !busy && h("button", {
                type: "button", className: "jy-pill-btn",
                onClick: () => batch.probeOne(currentRow.url)
              }, currentRow.probeFailed ? "重试本条" : "读取本条画质"))),

      activeFormat && !currentRow.added && h(globalThis.JiyingWorkspace.BatchMedia, {
        key:currentRow.url, React, row:currentRow, item:activeFormat, disabled:busy, patch:next=>batch.patch(currentRow.url,next)
      }),
      /* 主卡操作栏：当前条勾选 + 辅助解析/停止按钮（不与底部主按钮重复） */
      h("div", { className: "jy-batch-bar" },
        h("label", { className: "jy-include-check", "data-disabled": busy || currentRow.added || undefined },
          h("input", {
            type: "checkbox",
            checked: !!currentRow.checked,
            disabled: busy || currentRow.added,
            onChange: e => batch.patch(currentRow.url, { checked: e.target.checked })
          }),
          h("span", null, currentRow.added ? "已入队" : "选中本条")),
        inlineSummary && h("span",{className:"jy-selection-count",role:"status"},summaryParts.join("  ·  ")),
        mode === "probe"
          ? h("button", { type: "button", className: "jy-pill-btn", onClick: batch.stop }, "停止解析")
          : !busy && readySelected.length > 0 && unparsedSelected.length > 0 && h("button", {
              type: "button", className: "jy-pill-btn",
              onClick: () => batch.probeSelected()
            }, retryOnly ? "重试失败项（" + failedSelected.length + "）" : "解析剩余项")),

      !inlineSummary && h("div", {
        className: !pickerOpen && notice ? "jy-batch-summary jy-batch-notice" : "jy-batch-summary",
        role: "status"
      }, (!pickerOpen && notice) || message || summaryParts.join("  ·  ")),

      mode !== "submit" && unparsedSelected.length > 0 && h("button", {
        type:"button", className:"jy-enqueue-all", onClick:backgroundAll
      }, h(globalThis.JiyingWorkspace.Icon,{React,name:"save",size:16}),"后台解析并下载所选（" + selected.length + "）"),
      /* 播放列表截断与补充说明 */
      playlist && ((!playlist.heading && playlist.title) || playlist.truncated || playlist.fromPage > 0 || playlist.skipped > 0) &&
        h("div", { className: "jy-playlist-title" },
          !playlist.heading && playlist.title && h("strong", null, playlist.title),
          playlist.truncated && h("p", { className: "jy-fail" }, rows.length >= 500
            ? "已达到 500 项上限。"
            : playlist.heading ? playlist.reason || "列表尚未读完，请稍后重新读取。"
            : "可能还有更多视频。在原播放列表页向下滚动后，可重新读取已加载的条目。"),
          playlist.fromPage > 0 && h("p", { className: "jy-hint" }, "含当前页面补充的 " + playlist.fromPage + " 项。"),
          playlist.truncated && rows.length < 500 && h("button", { type: "button", className: "jy-link-btn", disabled: busy, onClick: reload }, "重新读取列表"),
          playlist.skipped > 0 && h("p", { className: "jy-hint" }, "已跳过 " + playlist.skipped + " 个重复或不可用条目。")),

      /* 桌面端同款：选片 / 选集弹窗（退出态立即移除 dialog 语义与交互拦截） */
      pickerPresence.mounted && h("div", {
        className: "jy-picker-backdrop",
        "data-state": pickerPresence.closing ? "closing" : "open",
        "aria-hidden": pickerPresence.closing || undefined,
        onClick: event => { if (!pickerPresence.closing && event.target === event.currentTarget) setPickerOpen(false); }
      },
        h("div", {
          ref: pickerRef,
          className: "jy-picker",
          "data-state": pickerPresence.closing ? "closing" : "open",
          role: pickerPresence.closing ? undefined : "dialog",
          "aria-modal": pickerPresence.closing ? undefined : "true",
          "aria-label": pickerPresence.closing ? undefined : (collection ? "选集" : "选片"),
          inert: pickerPresence.closing ? "" : undefined,
          onKeyDown: pickerPresence.closing ? undefined : onPickerKeyDown
        },
          h("div", { className: "jy-picker-head" },
            h("div", null,
              h("strong", null, collection ? "选集" : "选片"),
              h("small", null, "勾选要下载的视频，点标题回主卡选画质")),
            h("button", { type: "button", className: "jy-picker-done", onClick: () => setPickerOpen(false) }, "完成")),

          h("div", { className: "jy-picker-tools" },
            h("div", { className: "jy-picker-select-row" },
              h("label", { className: "jy-select-all" },
                h("input", {
                  ref: selectAllRef,
                  type: "checkbox",
                  checked: allVisibleChecked,
                  disabled: busy || selectableVisible.length === 0,
                  onChange: () => batch.all(!allVisibleChecked, visibleUrls)
                }),
                h("span", null, filtered ? "匹配 " + visible.length + " · 已选 " + visibleSelected : "已选 " + visibleSelected + " / " + rows.length)),
              h("div", { className: "jy-picker-actions" },
                filtered && h("button", {
                  type: "button", className: "jy-pill-btn",
                  onClick: resetFilter
                }, "清空筛选"),
                h("button", {
                  type: "button", className: "jy-pill-btn", disabled: busy || selectableVisible.length === 0,
                  onClick: () => batch.invert(visibleUrls)
                }, "反选"),
                h("button", {
                  type: "button", className: "jy-pill-btn", "aria-expanded": rangeOpen,
                  disabled: busy || rows.every(r => r.added),
                  onClick: () => {
                    const next = !rangeOpen;
                    setRangeOpen(next);
                    setRangeError("");
                    if (next) setTimeout(() => rangeInputRef.current?.focus(), 20);
                  }
                }, rangeOpen ? "收起序号" : "按序号选"))),

            rangeOpen && h("div", {
              className: "jy-range-panel",
              "data-state": "open"
            },
              h("input", {
                ref: rangeInputRef,
                type: "text",
                placeholder: "整批序号，如 1-5, 8, 12-15",
                "aria-label": "输入整批中的序号范围",
                value: rangeText,
                onChange: e => { setRangeText(e.target.value); setRangeError(""); },
                onKeyDown: e => {
                  if (e.key === "Enter") { e.preventDefault(); applyRange(false); }
                  else if (e.key === "Escape") { e.stopPropagation(); setRangeOpen(false); setRangeError(""); }
                }
              }),
              h("div", { className: "jy-range-btns" },
                h("button", { type: "button", className: "jy-pill-btn primary-soft", onClick: () => applyRange(false) }, "仅选这些"),
                h("button", { type: "button", className: "jy-pill-btn", onClick: () => applyRange(true) }, "追加勾选")),
              rangeError && h("div", { className: "jy-fail jy-range-error", role: "alert" }, rangeError)),

            h("div", { className: "jy-picker-filter-row" },
              h("div", { className: "jy-search-box" },
                h("input", {
                  ref: searchRef,
                  type: "search",
                  placeholder: "搜索标题或序号",
                  "aria-label": "搜索批量标题",
                  value: query,
                  onChange: e => setQuery(e.target.value),
                  onKeyDown: e => {
                    if (e.key === "Enter" && visible.length > 0) {
                      e.preventDefault();
                      setPickerOpen(false);
                      batch.setCurrent(visible[0].url, collection);
                    } else if (e.key === "Escape" && (query || stateFilter !== "all")) {
                      e.stopPropagation();
                      resetFilter();
                    }
                  }
                }),
                query && h("button", {
                  type: "button", className: "jy-search-clear", "aria-label": "清空搜索",
                  onClick: () => { setQuery(""); searchRef.current?.focus(); }
                }, "×")),
              h("select", {
                "aria-label": "按解析状态筛选",
                value: stateFilter,
                onChange: e => setStateFilter(e.target.value)
              },
                h("option", { value: "all" }, "全部状态 (" + stateCounts.all + ")"),
                h("option", { value: "waiting" }, "待解析 (" + stateCounts.waiting + ")"),
                h("option", { value: "ready" }, "可下载 (" + stateCounts.ready + ")"),
                h("option", { value: "failed" }, "解析失败 (" + stateCounts.failed + ")"),
                h("option", { value: "submitted" }, "已入队 (" + stateCounts.submitted + ")")),
              anyReady
                ? h("div", { className: "jy-quality-menu-wrap", ref: qualityMenuRef, onKeyDown: onQualityMenuKeyDown },
                    h("button", {
                      ref: qualityTriggerRef,
                      type: "button",
                      className: "jy-pill-btn jy-menu-trigger",
                      "aria-label": "统一画质",
                      "aria-haspopup": "menu",
                      "aria-expanded": qualityMenuOpen,
                      disabled: busy || readyCheckedCount === 0,
                      onClick: () => setQualityMenuOpen(v => !v)
                    }, "统一画质", h("span", { "aria-hidden": "true" }, "▾")),
                    qualityPresence.mounted && h("div", {
                      className: "jy-quality-menu",
                      "data-state": qualityPresence.closing ? "closing" : "open",
                      role: qualityPresence.closing ? undefined : "menu",
                      "aria-label": qualityPresence.closing ? undefined : "统一设置画质",
                      "aria-hidden": qualityPresence.closing || undefined,
                      inert: qualityPresence.closing ? "" : undefined
                    },
                      ...menuOptions.map(opt => h("button", {
                        key: opt.value,
                        type: "button",
                        role: qualityPresence.closing ? undefined : "menuitem",
                        "aria-label": qualityPresence.closing ? undefined : opt.label,
                        "data-empty": opt.count === 0 || undefined,
                        onClick: () => {
                          setQualityMenuOpen(false);
                          batch.applyQualityToSelected(opt.value);
                        }
                      },
                        h("span", null, opt.name),
                        opt.countText && h("small", { className: "jy-menu-count", "aria-hidden": "true" }, opt.countText)))))
                : h("select", {
                    "aria-label": "批量画质",
                    disabled: busy,
                    value: String(limit),
                    onChange: e => batch.setLimit(Number(e.target.value))
                  },
                    ...[0, 2160, 1080, 720, 480].map(v => h("option", { key: v, value: String(v) },
                      v ? "默认 ≤" + v + "p" : "最高可用画质")))),

            failedRows.length > 0 && h("div", { className: "jy-failed-bar" },
              h("span", { className: "jy-fail" }, "有 " + failedRows.length + " 项失败"),
              h("div", { className: "jy-failed-actions" },
                h("button", {
                  type: "button", className: "jy-pill-btn", disabled: busy,
                  onClick: selectFailedOnly
                }, "仅选失败项"),
                h("button", {
                  type: "button", className: "jy-pill-btn",
                  onClick: jumpToFailed
                }, "定位失败项"))),

            notice && h("div", { className: "jy-batch-notice", role: "status" }, notice),

            hiddenSelected > 0 && h("div", { className: "jy-hidden-note" },
              h("span", null, "还有 " + hiddenSelected + " 个勾选项未显示，批量操作将包含这些视频。"),
              h("button", {
                type: "button", className: "jy-pill-btn", disabled: busy,
                onClick: () => batch.keepOnly(visibleUrls)
              }, "仅保留可见勾选"))),

          h("div", { className: "jy-entries jy-picker-list" },
            visible.length === 0
              ? h("div", { className: "jy-picker-empty" },
                  h("p", null, "没有符合条件的视频"),
                  h("button", { type: "button", className: "jy-pill-btn", onClick: resetFilter }, "清除筛选"))
              : visible.map(row => {
                  const fmt = row.ready ? selectedFormat(row) : null;
                  const rightText = row.added || row.skipped ? row.status : row.probeFailed || row.submitFailed ? (row.error || row.status) : fmt ? (row.audioOnly ? "M4A" : qualityShort(fmt)) + (row.clip ? " · 片段" : "") : row.status;
                  return h("div", {
                    key: row.url,
                    className: "jy-entry",
                    "data-added": !!row.added,
                    "data-current": row.url === currentRow.url || undefined
                  },
                    h("input", {
                      type: "checkbox",
                      "aria-label": row.title,
                      checked: !!row.checked,
                      disabled: busy || row.added,
                      onChange: e => batch.patch(row.url, { checked: e.target.checked })
                    }),
                    h("button", {
                      type: "button",
                      className: "jy-entry-jump",
                      title: row.title,
                      onClick: () => {
                        setPickerOpen(false);
                        batch.setCurrent(row.url, collection);
                      }
                    },
                      h("em", { className: "jy-entry-idx" }, String(row.index).padStart(2, "0")),
                      h("strong", null, row.title),
                      h("small", { className: row.probeFailed || row.submitFailed ? "jy-fail" : "" }, rightText)));
                })))));
  }

  globalThis.JiyingBatch = {
    links, onlyDrive, selectItem, useBatch, List, playlistLink,
    parseRange, matchesEntry, applyQuality, sizeSummary, matchPreferred, qualityHeight,
    LIMIT_STORAGE_KEY, loadSavedLimit, saveLimit, summarizeStates, qualityMenuOptions,
    selectedFormat, formatBytes,
    neighborPosters, resolveWheelStep
  };
})();
