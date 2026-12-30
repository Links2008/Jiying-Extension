(() => {
  const initial = {
    current: chrome.runtime.getManifest().version,
    auto: true,
    autoHotUpdate: false,
    autoPrefetch: true,
    toolbarUpdate: true,
    justUpdated: null,
    hotHost: { available: false, hostVersion: "", extensionDir: "" },
    hotState: { stage: "", version: "", percent: 0, bytesReceived: 0, totalBytes: 0, speed: 0, error: "" },
    loaded: false,
    zipStatus: "",
    zipError: "",
    zipCanResume: false
  };

  async function send(action, data = {}) {
    const result = await chrome.runtime.sendMessage({
      target: "background",
      action: "updates",
      data: { action, ...data }
    });
    if (!result?.ok) throw Error(result?.error || "更新服务暂时不可用。");
    return result.data;
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return "";
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + " MB";
    if (bytes >= 1024) return (bytes / 1024).toFixed(0) + " KB";
    return Math.round(bytes) + " B";
  }

  function formatSpeed(bps) {
    if (!Number.isFinite(bps) || bps <= 0) return "";
    if (bps >= 1048576) return (bps / 1048576).toFixed(1) + " MB/s";
    if (bps >= 1024) return (bps / 1024).toFixed(0) + " KB/s";
    return Math.round(bps) + " B/s";
  }

  function formatCheckTime(ts) {
    if (!Number.isFinite(ts) || ts <= 0) return "";
    const now = new Date();
    const diff = now.getTime() - ts;
    if (diff >= 0 && diff < 60_000) return "刚刚";
    const date = new Date(ts);
    const hm = date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });
    if (date.getFullYear() === now.getFullYear() &&
        date.getMonth() === now.getMonth() &&
        date.getDate() === now.getDate()) {
      return "今天 " + hm;
    }
    return (date.getMonth() + 1) + "/" + date.getDate() + " " + hm;
  }

  function formatDownloadInterrupt(code) {
    switch (code) {
      case "NETWORK_FAILED":
      case "NETWORK_TIMEOUT":
      case "NETWORK_DISCONNECTED":
      case "NETWORK_SERVER_DOWN":
      case "NETWORK_INVALID_REQUEST":
        return "网络连接中断，更新包未下载完成。";
      case "FILE_NO_SPACE":
        return "磁盘空间不足，更新包下载中断。";
      case "FILE_ACCESS_DENIED":
        return "目标目录无写入权限，更新包下载中断。";
      case "SERVER_FAILED":
      case "SERVER_UNREACHABLE":
      case "SERVER_BAD_CONTENT":
        return "GitHub 下载服务暂时不可用，请重试或手动下载。";
      default:
        return "更新包下载中断，可重试下载或在 GitHub 手动下载。";
    }
  }

  function packageDownloadUrl(version) {
    return "https://github.com/Links2008/Jiying-Extension/releases/download/v" +
      version + "/Jiying-Extension-" + version + ".zip";
  }

  function extensionsUrl(ua = navigator.userAgent) {
    return /\bEdg\//.test(ua) ? "edge://extensions" : "chrome://extensions";
  }

  function sameZip(a, b) {
    if (a === b) return true;
    if (!a || !b) return false;
    return a.id === b.id && a.version === b.version && a.sha256 === b.sha256 &&
      !!a.done === !!b.done && !!a.paused === !!b.paused &&
      (a.bytesReceived || 0) === (b.bytesReceived || 0) &&
      (a.totalBytes || 0) === (b.totalBytes || 0) &&
      !!a.canResume === !!b.canResume;
  }

  function sameState(a, b) {
    if (a === b) return true;
    if (!a || !b) return false;
    return a.loaded === b.loaded && a.current === b.current && a.auto === b.auto &&
      !!a.autoHotUpdate === !!b.autoHotUpdate &&
      a.toolbarUpdate === b.toolbarUpdate && a.autoPrefetch === b.autoPrefetch && a.prefetched === b.prefetched &&
      a.prefetchFailure?.at === b.prefetchFailure?.at && a.hotHost?.prefetch === b.hotHost?.prefetch &&
      a.hotState?.prefetching === b.hotState?.prefetching && a.hotState?.prefetchPercent === b.hotState?.prefetchPercent &&
      a.justUpdated?.to === b.justUpdated?.to &&
      !!a.hotHost?.available === !!b.hotHost?.available &&
      a.hotHost?.reason === b.hotHost?.reason && a.hotHost?.pan === b.hotHost?.pan && a.hotHost?.engine === b.hotHost?.engine &&
      a.scheduled === b.scheduled && a.hotFailure?.at === b.hotFailure?.at &&
      a.hotState?.stage === b.hotState?.stage &&
      a.hotState?.percent === b.hotState?.percent &&
      a.hotState?.bytesReceived === b.hotState?.bytesReceived &&
      a.hotState?.speed === b.hotState?.speed &&
      a.hotState?.error === b.hotState?.error &&
      a.badge === b.badge && a.skipped === b.skipped && a.later === b.later &&
      a.lastCheck === b.lastCheck && a.lastTry === b.lastTry &&
      a.offline === b.offline && a.offlineReason === b.offlineReason &&
      a.offlineCode === b.offlineCode && a.stableVersion === b.stableVersion &&
      a.zipStatus === b.zipStatus && a.zipError === b.zipError &&
      !!a.zipCanResume === !!b.zipCanResume &&
      a.release?.version === b.release?.version &&
      a.release?.sha256 === b.release?.sha256 &&
      sameZip(a.savedZip, b.savedZip);
  }

  function useUpdates(React) {
    const [state, change] = React.useState(initial);
    const [pending, setPending] = React.useState("");
    const [error, setError] = React.useState("");
    const [speedBps, setSpeedBps] = React.useState(0);
    const saved = state.savedZip;
    const savedId = saved?.id ?? null;
    const savedDone = !!saved?.done;
    const savedPaused = !!saved?.paused;
    const busy = React.useRef(false);
    const mutationSeqRef = React.useRef(0);
    const speedRef = React.useRef({ id: null, lastBytes: 0, lastAt: 0, smoothBps: 0 });

    const applyState = React.useCallback((next) => {
      const merged = { ...next, loaded: true };
      change(old => sameState(old, merged) ? old : merged);
    }, []);

    const readQuiet = React.useCallback(async () => {
      const seq = mutationSeqRef.current;
      try {
        const result = await send("read");
        // 避免滞后的轮询读回覆盖更新的操作结果。
        if (seq === mutationSeqRef.current) applyState(result);
      } catch { /* 静默忽略后台暂时不可用。 */ }
    }, [applyState]);

    const run = React.useCallback(async (action, data) => {
      if (action === "daily") {
        await send(action).catch(() => {});
        return;
      }
      if (action === "read") {
        await readQuiet();
        return;
      }
      if (action === "hot-status") {
        const seq = mutationSeqRef.current;
        send("hot-status").then(next => {
          if (seq === mutationSeqRef.current) applyState(next);
        }).catch(() => {});
        return;
      }
      if (busy.current) return;
      busy.current = true;
      mutationSeqRef.current += 1;
      setPending(action);
      setError("");
      try {
        const result = await send(action, data);
        if (action === "download") {
          speedRef.current = { id: result.id, lastBytes: result.bytesReceived || 0, lastAt: Date.now(), smoothBps: 0 };
          setSpeedBps(0);
          change(old => ({
            ...old,
            loaded: true,
            savedZip: result,
            zipStatus: "",
            zipError: "",
            zipCanResume: !!result.canResume
          }));
        } else if (action === "hot-update") {
          change(old => ({
            ...old,
            loaded: true,
            hotState: { ...old.hotState, stage: "restarting", version: data?.version || old.release?.version || "", percent: 100, speed: 0, error: "" }
          }));
        } else {
          if (action === "cancel" || action === "pause") {
            speedRef.current = { id: null, lastBytes: 0, lastAt: 0, smoothBps: 0 };
            setSpeedBps(0);
          }
          applyState(result);
        }
      } catch (e) {
        setError(e.message);
      } finally {
        busy.current = false;
        setPending("");
      }
    }, [applyState, readQuiet]);

    const markZipMissing = React.useCallback(() => {
      mutationSeqRef.current += 1;
      speedRef.current = { id: null, lastBytes: 0, lastAt: 0, smoothBps: 0 };
      setSpeedBps(0);
      change(old => ({
        ...old,
        savedZip: null,
        zipStatus: "missing",
        zipError: "",
        zipCanResume: false
      }));
    }, []);

    React.useEffect(() => {
      const watched = ["toolbarUpdate", "autoPrefetch", "prefetchFailure", "scheduledHot", "hotFailure", "autoCheck", "autoHotUpdate", "justUpdated", "lastCheck", "release", "offline", "offlineReason", "offlineCode", "skip", "reminder", "updateZip"];
      const sync = (changes, area) => {
        if (area === "local" && watched.some(k => changes[k])) readQuiet();
      };
      const onHotMessage = (msg, sender) => {
        if (sender?.id === chrome.runtime.id && msg?.target === "panel" && msg.action === "package-ready") readQuiet();
        if (sender?.id === chrome.runtime.id && msg?.target === "panel" && msg.action === "hot-update-progress" && msg.data) {
          change(old => ({ ...old, hotState: { ...old.hotState, ...msg.data } }));
        }
        return false;
      };
      const poll = () => {
        if (document.visibilityState === "visible") {
          run("daily");
          readQuiet();
        }
      };
      chrome.storage.onChanged.addListener(sync);
      chrome.runtime.onMessage?.addListener?.(onHotMessage);
      document.addEventListener("visibilitychange", poll);
      poll();
      const timer = setInterval(poll, 3600000);
      return () => {
        clearInterval(timer);
        chrome.storage.onChanged.removeListener(sync);
        chrome.runtime.onMessage?.removeListener?.(onHotMessage);
        document.removeEventListener("visibilitychange", poll);
      };
    }, [run, readQuiet]);

    React.useEffect(() => {
      if (state.badge) run("hot-status");
    }, [state.badge, state.release?.version, run]);

    // 仅在下载编号或核心状态（完成/暂停）切换时重新绑定监听器，避免轮询进度导致监听器高频抖动。
    React.useEffect(() => {
      if (savedId == null) {
        speedRef.current = { id: null, lastBytes: 0, lastAt: 0, smoothBps: 0 };
        setSpeedBps(0);
        return;
      }
      if (savedDone || savedPaused) {
        speedRef.current = { id: savedId, lastBytes: 0, lastAt: 0, smoothBps: 0 };
        setSpeedBps(0);
      }
      let active = true;
      const sampleSpeed = (received) => {
        const now = Date.now();
        const tracker = speedRef.current;
        if (tracker.id !== savedId || !tracker.lastAt || received < tracker.lastBytes) {
          speedRef.current = { id: savedId, lastBytes: received, lastAt: now, smoothBps: 0 };
          return;
        }
        const elapsed = now - tracker.lastAt;
        if (elapsed < 300) return;
        const delta = received - tracker.lastBytes;
        if (delta > 0) {
          const instant = (delta * 1000) / elapsed;
          const nextBps = tracker.smoothBps > 0 ? tracker.smoothBps * 0.55 + instant * 0.45 : instant;
          speedRef.current = { id: savedId, lastBytes: received, lastAt: now, smoothBps: nextBps };
          setSpeedBps(nextBps);
        } else if (elapsed >= 2000) {
          // 长时间无新字节到达时逐步衰减显示速率，避免速度卡死。
          const decayed = tracker.smoothBps > 1024 ? tracker.smoothBps * 0.4 : 0;
          speedRef.current = { id: savedId, lastBytes: received, lastAt: now, smoothBps: decayed };
          setSpeedBps(decayed);
        }
      };

      const check = async () => {
        const [file] = await chrome.downloads.search({ id: savedId });
        if (!active) return;
        const complete = file?.state === "complete";
        if (!file || (complete && !file.exists)) {
          speedRef.current = { id: null, lastBytes: 0, lastAt: 0, smoothBps: 0 };
          setSpeedBps(0);
          change(old => old.savedZip?.id === savedId
            ? {
                ...old,
                savedZip: null,
                zipStatus: savedDone || complete ? "missing" : "cancelled",
                zipError: "",
                zipCanResume: false
              }
            : old);
          return;
        }
        if (file.state === "interrupted") {
          speedRef.current = { id: null, lastBytes: 0, lastAt: 0, smoothBps: 0 };
          setSpeedBps(0);
          const isUserCancel = file.error === "USER_CANCELED";
          change(old => old.savedZip?.id === savedId
            ? {
                ...old,
                savedZip: null,
                zipStatus: isUserCancel ? "cancelled" : "interrupted",
                zipError: file.error || "",
                zipCanResume: !isUserCancel && !!file.canResume
              }
            : old);
          return;
        }
        const received = file.bytesReceived || 0;
        const total = file.totalBytes || file.fileSize || 0;
        const paused = !complete && !!file.paused;
        if (!complete && !paused) {
          sampleSpeed(received);
        } else {
          speedRef.current = { id: savedId, lastBytes: received, lastAt: 0, smoothBps: 0 };
          setSpeedBps(0);
        }
        change(old => {
          if (old.savedZip?.id !== savedId) return old;
          const prev = old.savedZip;
          if (prev.done === complete && !!prev.paused === paused &&
              (prev.bytesReceived || 0) === received &&
              (prev.totalBytes || 0) === total &&
              !!prev.canResume === !!file.canResume) {
            return old;
          }
          return {
            ...old,
            savedZip: {
              ...prev,
              done: complete,
              paused,
              canResume: !!file.canResume,
              bytesReceived: received,
              totalBytes: total
            },
            zipStatus: "",
            zipError: "",
            zipCanResume: !!file.canResume
          };
        });
      };

      const listener = delta => {
        if (delta.id === savedId && (delta.state || delta.exists || delta.paused || delta.error || delta.canResume)) {
          check().catch(() => {});
        }
      };
      const erased = id => { if (id === savedId) check().catch(() => {}); };
      chrome.downloads.onChanged.addListener(listener);
      chrome.downloads.onErased.addListener(erased);
      check().catch(() => {});
      const progressTimer = !savedDone && !savedPaused ? setInterval(() => check().catch(() => {}), 400) : null;
      return () => {
        active = false;
        if (progressTimer) clearInterval(progressTimer);
        chrome.downloads.onChanged.removeListener(listener);
        chrome.downloads.onErased.removeListener(erased);
      };
    }, [savedId, savedDone, savedPaused]);

    return { state, pending, run, error, saved, speedBps, markZipMissing };
  }

  function StatusIcon(h, kind) {
    if (kind === "check") {
      return h("svg", {
        className: "jy-ico",
        viewBox: "0 0 16 16",
        width: 13,
        height: 13,
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true"
      }, h("path", { d: "M3.2 8.4 6.4 11.5 12.8 4.8" }));
    }
    if (kind === "warn") {
      return h("svg", {
        className: "jy-ico",
        viewBox: "0 0 16 16",
        width: 13,
        height: 13,
        fill: "none",
        stroke: "currentColor",
        strokeWidth: 1.9,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": "true"
      },
      h("circle", { cx: 8, cy: 8, r: 6.2 }),
      h("path", { d: "M8 5v3.4" }),
      h("circle", { cx: 8, cy: 11.2, r: 0.6, fill: "currentColor", stroke: "none" }));
    }
    return h("svg", {
      className: "jy-ico",
      viewBox: "0 0 16 16",
      width: 15,
      height: 15,
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.6,
      strokeLinecap: "round",
      strokeLinejoin: "round",
      "aria-hidden": "true"
    },
    h("path", { d: "M8 10.5V3.5" }),
    h("path", { d: "M5.3 6 8 3.3 10.7 6" }),
    h("path", { d: "M3 11.5v1.3a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1.3" }));
  }

  function QuickUpdate({ React, update, active, details }) {
    const { state, run, pending, error } = update;
    const stage = state.hotState?.stage;
    const ready = state.hotHost?.available;
    if (!state.badge || !state.release) return null;
    const version = state.release.version;
    const loading = !!stage || pending === "hot-update";
    const failure = error || state.hotState?.error || state.hotFailure?.error;
    const label = loading ? (stage === "restarting" ? "正在重启" : stage === "apply" ? "正在安装" :
      stage === "verify" ? "正在校验" : stage === "download" && state.hotState.percent > 0 ? "更新 " + state.hotState.percent + "%" : "正在更新")
      : !ready ? "发现新版" : failure ? "更新详情" : state.scheduled ? "等待空闲" : active ? "空闲后更新" : "立即更新";
    return React.createElement("button", {
      type: "button", className: "jy-quick-update", disabled: !!pending || loading,
      title: failure || ("即影 " + version + (state.prefetched ? " · 已预下载并校验" : ready ? " · 自动校验并重载" : " · 查看更新方式")),
      onClick: () => {
        if (!ready || failure || state.scheduled) return details();
        run(active ? "schedule-hot" : "hot-update", { version });
      }
    }, React.createElement("span", { "aria-hidden": true }), label);
  }

  function Section({ React, update, active, show, setShow }) {
    const h=React.createElement;
    const current=chrome.runtime.getManifest().version_name || chrome.runtime.getManifest().version;
    return h("div",{className:"jy-update-entry"},
      h("button",{type:"button",className:"jy-check-only",title:"当前版本 "+current,"aria-haspopup":"dialog",
        onClick:()=>{
          setShow(true);
          if(!update.state.hotState?.stage && !update.pending)update.run("check");
        }},"检查更新"),
      show && h(UpdateDialog,{React,update,active,close:()=>setShow(false)}));
  }

  function UpdateDialog({ React, update, active, close }) {
    const h = React.createElement;
    const { state, pending, error, run, saved, speedBps = 0, markZipMissing } = update;
    const { current, release, skipped, later, lastCheck, lastTry, offline, offlineReason, zipStatus, zipError, zipCanResume, loaded, hotHost, hotState, autoHotUpdate, justUpdated } = state;
    const version = release?.version;
    const held = skipped || later;
    const hotReady = !!hotHost?.available;
    const hotStage = hotState?.stage || "";
    const hotRunning = !!hotStage || pending === "hot-update";
    const [expanded, expand] = React.useState(false);
    const open = !held || expanded;
    const [verifyState, setVerifyState] = React.useState({ status: "", message: "", fileName: "" });
    const [dragging, setDragging] = React.useState(false);
    const [copied, setCopied] = React.useState(false);
    const dragDepthRef = React.useRef(0);
    const verifySeqRef = React.useRef(0);
    const copyTimerRef = React.useRef(null);

    React.useEffect(() => {
      run("hot-status");
    }, []);

    React.useEffect(() => {
      verifySeqRef.current += 1;
      setVerifyState({ status: "", message: "", fileName: "" });
      setDragging(false);
      dragDepthRef.current = 0;
      setCopied(false);
    }, [version, release?.sha256, saved?.id]);

    const dialog=React.useRef(null);
    React.useLayoutEffect(()=>{
      const el=dialog.current;
      el.showModal();
      return ()=>el.close();
    },[]);

    React.useEffect(() => () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    }, []);

    const busy = !!pending;
    const downloaded = !!(saved && saved.version === version && saved.sha256 === release?.sha256);
    const downloadUrl = version ? packageDownloadUrl(version) : "";
    const button = (text, action, style = "", disabled = false) =>
      h("button", { type: "button", className: "jy-btn " + style, disabled: busy || disabled, onClick: action }, text);
    const check = () => { expand(true); run("check"); };
    const openExtensions = () => { chrome.tabs.create({ url: extensionsUrl() }).catch(() => {}); };

    async function copySha() {
      if (!release?.sha256 || !navigator.clipboard?.writeText) return;
      try {
        await navigator.clipboard.writeText(release.sha256);
        setCopied(true);
        if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
        copyTimerRef.current = setTimeout(() => {
          copyTimerRef.current = null;
          setCopied(false);
        }, 1800);
      } catch { /* 剪贴板不可用时静默忽略。 */ }
    }

    async function verifyFile(file) {
      if (!file || !release?.sha256) return;
      const seq = ++verifySeqRef.current;
      const fileName = file.name || "未命名文件";
      if (file.size === 0) {
        setVerifyState({ status: "error", fileName, message: "文件为空，请重新选择正确的 ZIP 安装包。" });
        return;
      }
      if (file.size > 16 * 1024 * 1024) {
        setVerifyState({ status: "error", fileName, message: "文件过大，请核对所选的 ZIP 包。" });
        return;
      }
      setVerifyState({ status: "checking", fileName, message: "正在校验…" });
      try {
        const buffer = await file.arrayBuffer();
        const digest = await crypto.subtle.digest("SHA-256", buffer);
        if (seq !== verifySeqRef.current) return;
        const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
        if (actual === release.sha256) {
          setVerifyState({ status: "pass", fileName, message: "校验通过，文件与官方发布包一致。" });
        } else {
          setVerifyState({ status: "fail", fileName, message: "校验失败，SHA-256 不一致，请勿安装。" });
        }
      } catch {
        if (seq !== verifySeqRef.current) return;
        setVerifyState({ status: "error", fileName, message: "无法读取文件，请重新选择。" });
      }
    }

    function onFileChange(event) {
      const file = event.target.files?.[0];
      event.target.value = "";
      if (file) verifyFile(file);
    }

    function onDragEnter(event) {
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current += 1;
      setDragging(true);
    }

    function onDragOver(event) {
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      if (!dragging) setDragging(true);
    }

    function onDragLeave(event) {
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) setDragging(false);
    }

    function onDrop(event) {
      event.preventDefault();
      event.stopPropagation();
      dragDepthRef.current = 0;
      setDragging(false);
      const file = event.dataTransfer?.files?.[0];
      if (file) verifyFile(file);
    }

    const percent = downloaded && saved.totalBytes > 0
      ? Math.min(100, Math.round((saved.bytesReceived || 0) * 100 / saved.totalBytes))
      : null;
    const bytesText = downloaded
      ? (saved.totalBytes > 0
        ? formatBytes(saved.bytesReceived || 0) + " / " + formatBytes(saved.totalBytes)
        : saved.bytesReceived > 0 ? "已下载 " + formatBytes(saved.bytesReceived) : "")
      : "";
    const speedText = formatSpeed(speedBps);

    const isLatest = loaded && !error && pending !== "check" && !offline && !release && !!lastCheck &&
      (!state.stableVersion || state.stableVersion === current);

    const statusTone = error || hotState?.error || state.hotFailure?.error
      ? "is-error"
      : pending === "check"
        ? ""
        : offline
          ? "is-warn"
          : release
            ? (skipped || later ? "" : "is-accent")
            : isLatest
              ? "is-latest"
              : "";

    const statusText = error || hotState?.error || state.hotFailure?.error || (pending === "check"
      ? "正在连接 GitHub…"
      : offline
        ? ("检查失败：" + (offlineReason || "暂时无法连接 GitHub"))
        : release
          ? (skipped ? "已跳过此版本" : later ? "将在一天后提醒" : "发现新版本 " + version)
          : !loaded
            ? "正在读取更新状态…"
            : lastCheck
              ? (state.stableVersion && state.stableVersion !== current
                ? "GitHub 稳定版 " + state.stableVersion
                : "已是最新版本")
              : "尚未检查更新");

    const checkTimeText = lastCheck
      ? "上次检查 " + formatCheckTime(lastCheck)
      : (lastTry && offline ? "最近尝试 " + formatCheckTime(lastTry) : "每天使用时检查一次");

    const recoveryText = zipStatus === "interrupted"
      ? formatDownloadInterrupt(zipError)
      : zipStatus === "missing"
        ? "本地更新包文件已被移动或删除，请重新下载。"
        : zipStatus === "cancelled"
          ? "已取消下载，可重新下载或在 GitHub 手动下载。"
          : "";

    const hotStageLabel = hotStage === "restarting"
      ? "更新完成，插件正在自动重启…"
      : hotStage === "apply"
        ? "正在替换插件文件…"
        : hotStage === "verify"
          ? "正在校验 SHA-256…"
          : "正在下载更新…";
    const hotPercent = hotState && Number.isFinite(hotState.percent) && hotState.percent >= 0
      ? Math.min(100, Math.round(hotState.percent))
      : null;
    const hotBytesText = hotState && hotState.totalBytes > 0
      ? formatBytes(hotState.bytesReceived || 0) + " / " + formatBytes(hotState.totalBytes)
      : hotState?.bytesReceived > 0 ? "已下载 " + formatBytes(hotState.bytesReceived) : "";
    const hotSpeedText = formatSpeed(hotState?.speed || 0);

    return h("dialog", { ref:dialog, className:"jy-import jy-updates", "aria-label":"检查更新",onCancel:close,
      onClick:e=>{
        if(e.target!==dialog.current)return;
        const rect=dialog.current.getBoundingClientRect();
        if(e.clientX<rect.left || e.clientX>rect.right || e.clientY<rect.top || e.clientY>rect.bottom)close();
      } },
      h("div",{className:"jy-box-head"},
        h("h3",null,"检查更新"),
        h("button",{type:"button","aria-label":"关闭更新",onClick:close},
          h(globalThis.JiyingWorkspace.Icon,{React,name:"close",size:18}))),
      justUpdated && h("div", { className: "jy-updated-banner", role: "status" },
        h("div", { className: "jy-updated-copy" },
          StatusIcon(h, "check"),
          h("span", null, "已自动热更新至 " + justUpdated.to + (justUpdated.from ? "（原 " + justUpdated.from + "）" : ""))),
        button("知道了", () => run("dismiss-updated"), "link")),
      h("div", { className: "jy-line jy-head-row" },
        h("div", { className: "jy-head-meta" },
          h("strong", null, "当前版本 ", chrome.runtime.getManifest().version_name || current),
          h("div", { className: "jy-status " + statusTone, "aria-live": "polite" },
            isLatest && StatusIcon(h, "check"),
            h("span", null, statusText))),
        button(pending === "check" ? "检查中…" : "重新检查", check, "outline jy-check-btn", !!pending || hotRunning)),
      offline && pending !== "check" && h("div", { className: "jy-offline-bar", role: "status" },
        h("div", { className: "jy-offline-copy" },
          h("strong", null, offlineReason || "无法连接 GitHub"),
          h("span", null, lastCheck ? "上次成功检查 " + formatCheckTime(lastCheck) : "尚未成功获取更新记录")),
        button("一键重试", check, "outline jy-retry-btn", !!pending || hotRunning)),
      release && !open && button("查看 " + version + " 更新内容", () => expand(true), "link"),
      release && open && h("div", { className: "jy-release" },
        h("div", { className: "jy-line" },
          h("strong", null, "即影 ", version),
          h("a", {
            href: "https://github.com/Links2008/Jiying-Extension/releases/tag/v" + version,
            target: "_blank",
            rel: "noreferrer"
          }, "发布说明 ↗")),
        offline && h("p", { className: "jy-status" }, "当前离线，以下为上次检查记录。"),
        h("ul", null, ...release.notes.map((note, index) => h("li", { key: index }, note))),
        !!active && h("p", { className: "jy-warn", role: "status" }, "有 " + active + " 个任务未结束。" +
          (hotReady ? "更新会等到队列空闲。" : "请完成或取消后再更新。")) ,
        hotReady && hotRunning && h("div", { className: "jy-update-progress jy-hot-progress", role: "status" },
          h("div", { className: "jy-progress-head" },
            h("span", null, hotStageLabel),
            hotPercent != null && h("span", { className: "jy-progress-pct" }, hotPercent + "%")),
          h("div", {
            className: "jy-update-bar" + (hotPercent == null ? " is-indeterminate" : ""),
            role: "progressbar",
            "aria-label": "热更新进度",
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            "aria-valuenow": hotPercent != null ? hotPercent : undefined
          }, h("span", hotPercent != null ? { style: { width: hotPercent + "%" } } : null)),
          (hotSpeedText || hotBytesText) && h("div", { className: "jy-progress-meta" },
            h("span", { className: "jy-progress-speed" }, hotSpeedText || (hotStage === "restarting" ? "即将重新启动" : "请稍候…")),
            hotBytesText && h("span", { className: "jy-progress-bytes" }, hotBytesText))),
        hotReady && !hotRunning && h("div", { className: "jy-update-actions" },
          state.scheduled
            ? button("取消本次预约", () => run("unschedule-hot", { version }), "outline")
            : button(active ? "空闲后更新" : "立即更新", () => run(active ? "schedule-hot" : "hot-update", { version }), "primary"),
          h("p", { className: "jy-update-steps" }, state.scheduled ? "已预约安装。暂停中的任务也需先完成或取消。" : "自动下载、校验并重载，保留设置和下载记录。")),
        !hotReady && !downloaded && !zipStatus && button("下载新版 ZIP", () => run("download", { version }), "primary", !!active),
        !hotReady && !downloaded && !!zipStatus && h("div", { className: "jy-update-recovery", role: "status" },
          h("p", { className: "jy-recovery-note " + (zipStatus === "cancelled" ? "is-muted" : "is-warn") }, recoveryText),
          h("div", { className: "jy-update-actions" },
            button(zipStatus === "interrupted" ? "重试下载" : "重新下载", () => run("download", { version }), "primary", !!active),
            h("div", { className: "jy-line jy-recovery-foot" },
              h("span", { className: "jy-status" }, zipStatus === "interrupted" && zipCanResume ? "支持断点续传" : "也可直接从 GitHub 获取"),
              h("a", { href: downloadUrl, target: "_blank", rel: "noreferrer" }, "GitHub 手动下载 ↗")))),
        !hotReady && downloaded && saved.done && h("div", { className: "jy-update-done" },
          h("p", { className: "jy-done-note", role: "status" },
            StatusIcon(h, "check"),
            h("span", null, "本机已有此版本的更新包" + (saved.totalBytes > 0 ? "（" + formatBytes(saved.totalBytes) + "）" : "") + "，可直接使用。")),
          h("div", { className: "jy-update-actions" },
            button("打开所在文件夹", async () => {
              const [item] = await chrome.downloads.search({ id: saved.id }).catch(() => []);
              if (item?.exists && item.state === "complete") return chrome.downloads.show(saved.id);
              if (markZipMissing) markZipMissing();
              else run("read");
            }, "primary"),
            button("打开扩展管理页", openExtensions, "outline"))),
        !hotReady && downloaded && saved.paused && !saved.done && h("div", { className: "jy-update-progress is-paused", role: "status" },
          h("div", { className: "jy-progress-head" },
            h("span", null, "更新包下载已暂停"),
            percent != null && h("span", { className: "jy-progress-pct" }, percent + "%")),
          percent != null && h("div", {
            className: "jy-update-bar is-paused",
            role: "progressbar",
            "aria-label": "更新包下载进度",
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            "aria-valuenow": percent
          }, h("span", { style: { width: percent + "%" } })),
          bytesText && h("div", { className: "jy-progress-meta" },
            h("span", null, "已暂停"),
            h("span", { className: "jy-progress-bytes" }, bytesText)),
          h("div", { className: "jy-update-actions" },
            button("继续下载更新包", () => run("download", { version }), "primary", !!active),
            h("div", { className: "jy-line jy-progress-ops" },
              button("取消下载", () => run("cancel", { version }), "link"),
              h("a", { href: downloadUrl, target: "_blank", rel: "noreferrer" }, "GitHub 手动下载 ↗")))),
        !hotReady && downloaded && !saved.done && !saved.paused && h("div", { className: "jy-update-progress", role: "status" },
          h("div", { className: "jy-progress-head" },
            h("span", null, "正在下载更新包…"),
            percent != null && h("span", { className: "jy-progress-pct" }, percent + "%")),
          h("div", {
            className: "jy-update-bar" + (percent == null ? " is-indeterminate" : ""),
            role: "progressbar",
            "aria-label": "更新包下载进度",
            "aria-valuemin": 0,
            "aria-valuemax": 100,
            "aria-valuenow": percent != null ? percent : undefined
          }, h("span", percent != null ? { style: { width: percent + "%" } } : null)),
          h("div", { className: "jy-progress-meta" },
            h("span", { className: "jy-progress-speed" }, speedText || "正在连接…"),
            bytesText && h("span", { className: "jy-progress-bytes" }, bytesText)),
          h("div", { className: "jy-progress-ops" },
            h("div", { className: "jy-progress-btns" },
              button("暂停下载", () => run("pause", { version }), "link"),
              button("取消下载", () => run("cancel", { version }), "link")),
            h("a", { href: downloadUrl, target: "_blank", rel: "noreferrer" }, "GitHub 手动下载 ↗"))),
        !hotReady && h("p", { className: "jy-update-steps" }, "1. 解压覆盖原“即影插件”目录（请勿先卸载） · 2. 在扩展管理页点“重新加载”。双击安装包内「启用一键热更新.cmd」后，后续版本可直接点一下自动重启更新。"),
        h("details", { className: "jy-verify" },
          h("summary", null, "校验安装包"),
          h("div", { className: "jy-sha-row" },
            h("code", null, "SHA-256  " + release.sha256),
            button(copied ? "已复制" : "复制", copySha, "outline")),
          h("label", {
            className: "jy-dropzone" + (dragging ? " is-dragover" : "") + (verifyState.status === "checking" ? " is-checking" : ""),
            onDragEnter,
            onDragOver,
            onDragLeave,
            onDrop
          },
            h("input", {
              type: "file",
              accept: ".zip",
              className: "jy-drop-input",
              "aria-label": "选择更新包进行本地校验",
              onChange: onFileChange
            }),
            StatusIcon(h, "upload"),
            h("span", { className: "jy-drop-title" },
              dragging
                ? "松开鼠标开始校验 ZIP"
                : verifyState.status === "checking"
                  ? "正在校验…"
                  : "拖拽 ZIP 安装包到此处校验"),
            h("span", { className: "jy-drop-hint" },
              dragging ? "本地 WebCrypto 计算 SHA-256，不上传文件" : "或点击选择本地 .zip 文件")),
          verifyState.status && h("div", {
            className: "jy-verify-result is-" + verifyState.status,
            role: "status",
            "aria-live": "polite"
          },
            h("span", { className: "jy-verify-badge" },
              verifyState.status === "pass" && StatusIcon(h, "check"),
              (verifyState.status === "fail" || verifyState.status === "error") && StatusIcon(h, "warn"),
              verifyState.status === "checking" && h("span", { className: "jy-verify-spinner", "aria-hidden": "true" }),
              verifyState.status === "pass"
                ? "校验通过"
                : verifyState.status === "fail"
                  ? "校验失败"
                  : verifyState.status === "checking"
                    ? "正在校验…"
                    : "校验异常"),
            h("span", { className: "jy-verify-text" },
              verifyState.status === "checking"
                ? (verifyState.fileName ? "正在计算 " + verifyState.fileName + " 的 SHA-256…" : "正在计算 SHA-256…")
                : verifyState.message))),
        h("div", { className: "jy-line jy-choices" },
          held
            ? button("恢复此版本提醒", () => run("restore", { version }), "link")
            : button("跳过此版本", () => { expand(false); run("skip", { version }); }, "link"),
          button("稍后提醒", () => { expand(false); run("later", { version }); }, "link"))),
      h("details",{className:"jy-update-prefs"},
        h("summary",null,"更新偏好"),
        h("div", { className: "jy-line jy-auto" },
          h("div", null,
            "自动检查更新",
            h("div", { className: "jy-status" }, checkTimeText)),
          h("button", {
            type: "button",
            role: "switch",
            "aria-checked": state.auto,
            "aria-label": "自动检查更新",
            disabled: busy || hotRunning,
            className: "jy-switch",
            onClick: () => run("auto", { enabled: !state.auto })
          }, h("span"))),
        !hotReady && loaded && h("div", { className: "jy-host-hint" },
          h("strong", null, "启用一键更新"),
          h("p", null, hotHost?.reason || "Windows 用户可双击安装包内的「启用一键热更新.cmd」，以后直接在侧栏更新。"),
          button("重新检测助手", () => run("hot-status"), "link", busy)),
        hotReady && h("div", { className: "jy-line jy-auto" },
          h("div", null, "工具栏单击更新",
            h("div", { className: "jy-status" }, state.toolbarUpdate ? "图标显示“更新”时单击安装，右键可打开侧栏" : "单击工具栏图标始终打开侧栏")),
          h("button", { type: "button", role: "switch", "aria-checked": state.toolbarUpdate,
            "aria-label": "工具栏单击更新", disabled: busy || hotRunning, className: "jy-switch",
            onClick: () => run("toolbar", { enabled: !state.toolbarUpdate }) }, h("span"))),
        hotReady && hotHost.prefetch && h("div", { className: "jy-line jy-auto" },
          h("div", null, "自动下载更新包",
            h("div", { className: "jy-status" }, state.prefetched ? version + " 已预下载并校验" :
              hotState?.prefetching ? "正在预下载" + (hotState.prefetchPercent > 0 ? " · " + hotState.prefetchPercent + "%" : "…") :
              !state.auto ? "开启自动检查后生效" : state.prefetchFailure ? "预下载失败，仍可点立即更新" :
              state.autoPrefetch ? "发现新版时提前下载，安装前再次校验" : "点击更新时再下载")),
          h("button", { type: "button", role: "switch", "aria-checked": state.autoPrefetch,
            "aria-label": "自动下载更新包", disabled: busy || hotRunning, className: "jy-switch",
            onClick: () => run("auto-prefetch", { enabled: !state.autoPrefetch }) }, h("span"))),
        hotReady && h("div", { className: "jy-line jy-auto" },
          h("div", null,
            "空闲时自动热更新",
            h("div", { className: "jy-status" }, state.auto ? "传输、导出和编辑结束后自动安装并重载" : "开启自动检查后生效")),
          h("button", {
            type: "button",
            role: "switch",
            "aria-checked": !!autoHotUpdate,
            "aria-label": "空闲时自动热更新",
            disabled: busy || hotRunning,
            className: "jy-switch",
            onClick: () => run("auto-hot", { enabled: !autoHotUpdate })
          }, h("span"))),
        h("div", { className: "jy-foot" },
        h("a", { href: "https://github.com/Links2008/Jiying-Extension/releases", target: "_blank", rel: "noreferrer" }, "历史版本 ↗"),
        h("span", null, "仅从 GitHub 检查和下载更新"))));
  }

  globalThis.JiyingUpdates = {
    useUpdates,
    Section, QuickUpdate,
    formatBytes,
    formatSpeed,
    formatDownloadInterrupt
  };
})();
