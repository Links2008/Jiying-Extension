(() => {
  const initial = {current:chrome.runtime.getManifest().version, auto:true};
  async function send(action, data = {}) {
    const result = await chrome.runtime.sendMessage({target:"background",action:"updates",data:{action,...data}});
    if (!result?.ok) throw Error(result?.error || "更新服务暂时不可用。");
    return result.data;
  }
  function useUpdates(React) {
    const [state, change] = React.useState(initial);
    const [pending, setPending] = React.useState("");
    const [error, setError] = React.useState("");
    const [saved, setSaved] = React.useState(null);
    const busy = React.useRef(false);
    const run = React.useCallback(async (action, data) => {
      if (action === "daily") {
        await send(action).catch(() => {});
        return;
      }
      if (busy.current) return;
      busy.current = true;
      setPending(action);
      setError("");
      try {
        const result = await send(action, data);
        if (action === "download") setSaved({...result, version:data.version});
        else change(result);
      } catch (e) {
        setError(e.message);
      } finally {
        busy.current = false;
        setPending("");
      }
    }, []);
    React.useEffect(() => {
      const read = () => send("read").then(change).catch(() => {});
      const sync = (changes, area) => {
        if (area === "local" && ["autoCheck","lastCheck","release","offline","skip","reminder"].some(k => changes[k])) read();
      };
      const poll = () => { if (document.visibilityState === "visible") run("daily"); };
      chrome.storage.onChanged.addListener(sync);
      document.addEventListener("visibilitychange", poll);
      read();
      poll();
      const timer = setInterval(poll, 3600000);
      return () => {
        clearInterval(timer);
        chrome.storage.onChanged.removeListener(sync);
        document.removeEventListener("visibilitychange", poll);
      };
    }, [run]);
    React.useEffect(() => {
      if (!saved || saved.done) return;
      const check = async () => {
        const [file] = await chrome.downloads.search({ id:saved.id });
        if (file?.state === "complete") setSaved({...saved,done:true});
        if (!file || file.state === "interrupted") {
          setSaved(null);
          setError("更新包下载中断，请重试或在 GitHub 下载。");
        }
      };
      const listener = delta => { if (delta.id === saved.id && delta.state) check().catch(() => {}); };
      chrome.downloads.onChanged.addListener(listener);
      check().catch(() => {});
      return () => chrome.downloads.onChanged.removeListener(listener);
    },[saved]);
    return { state, pending, run, error, saved };
  }

  function Section({ React, update, active }) {
    const h = React.createElement;
    const { state, pending, error, run, saved } = update;
    const { current, release, skipped, later, lastCheck, offline } = state;
    const version = release?.version;
    const held = skipped || later;
    const [expanded, expand] = React.useState(false);
    const open = !held || expanded;
    const [verified, verify] = React.useState("");
    React.useEffect(() => { verify(""); }, [version]);
    React.useEffect(() => {
      if (state.badge) document.querySelector(".jy-updates")?.scrollIntoView({block:"nearest"});
    }, []);
    const busy = !!pending;
    const downloaded = saved && saved.version === version;
    const button = (text, action, style = "", disabled = false) =>
      h("button",{type:"button",className:"jy-btn "+style,disabled:busy || disabled,onClick:action},text);
    const check = () => { expand(true); run("check"); };
    async function verifyZip(event) {
      const file = event.target.files[0];
      event.target.value = "";
      if (!file) return;
      if (file.size > 16 * 1024 * 1024) { verify("文件过大，请核对所选的 ZIP 包。"); return; }
      try {
        const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
        const actual = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2,"0")).join("");
        verify(actual === release.sha256 ? "校验通过，文件与发布包一致。" : "校验失败，请勿安装。");
      } catch { verify("无法读取文件，请重新选择。"); }
    }
    const status = error || (pending === "check" ? "正在连接 GitHub…" : offline
      ? "暂时无法检查更新，稍后可重试。" : release
      ? (skipped ? "已跳过此版本" : later ? "将在一天后提醒" : "发现新版本")
      : lastCheck ? (state.stableVersion && state.stableVersion !== current
        ? "GitHub 稳定版 "+state.stableVersion : "已是最新版本") : "尚未检查更新");
    return h("section",{className:"single-setting-section jy-updates","aria-label":"关于即影"},
      h("h3",null,"关于即影"),
      h("div",{className:"jy-line"},h("div",null,
        h("strong",null,"当前版本 ",chrome.runtime.getManifest().version_name || current),
        h("div",{className:"jy-status","aria-live":"polite"},status)),
        button(pending==="check"?"检查中…":"检查更新",check,"outline",!!pending)),
      h("div",{className:"jy-line jy-auto"},
        h("div",null,"自动检查更新",h("div",{className:"jy-status"},lastCheck ?
          "上次检查 "+new Date(lastCheck).toLocaleString("zh-CN",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"}) : "每天使用时检查一次")),
        h("button",{type:"button",role:"switch","aria-checked":state.auto,"aria-label":"自动检查更新",disabled:busy,
          className:"jy-switch",onClick:()=>run("auto",{enabled:!state.auto})},h("span"))),
      release && !open && button("查看 "+version+" 更新内容",()=>expand(true),"link"),
      release && open && h("div",{className:"jy-release"},
        h("div",{className:"jy-line"},h("strong",null,"即影 ",version),
          h("a",{href:"https://github.com/Links2008/Jiying-Extension/releases/tag/v"+version,target:"_blank",rel:"noreferrer"},"发布说明 ↗")),
        h("ul",null,...release.notes.map((note,index)=>h("li",{key:index},note))),
        !!active && h("p",{className:"jy-warn",role:"status"},"有 "+active+" 个任务未结束，请完成或取消后再更新。"),
        !downloaded && button("下载新版 ZIP",()=>run("download",{version}),"primary",!!active),
        downloaded && (!saved.done
          ? h("p",{role:"status"},"正在下载更新包…")
          : button("打开所在文件夹",()=>chrome.downloads.show(saved.id),"primary")),
        h("p",null,"下载完成后解压，覆盖原“即影插件”目录中的文件，再到扩展管理页点“重新加载”。请勿先卸载。"),
        h("details",null,
          h("summary",null,"校验安装包"),
          h("code",null,"SHA-256  "+release.sha256),
          h("input",{type:"file",accept:".zip","aria-label":"选择更新包进行本地校验",onChange:verifyZip}),
          h("div",{role:"status"},verified)),
        h("div",{className:"jy-line jy-choices"},
          held ? button("恢复此版本提醒",()=>run("restore",{version}),"link") :
          button("跳过此版本",()=>{expand(false);run("skip",{version});},"link"),
          button("稍后提醒",()=>{expand(false);run("later",{version});},"link"))),
      h("div",{className:"jy-foot"},
        h("a",{href:"https://github.com/Links2008/Jiying-Extension/releases",target:"_blank",rel:"noreferrer"},"历史版本 ↗"),
        h("span",null,"仅从 GitHub 检查和下载更新")));
  }
  globalThis.JiyingUpdates = {useUpdates,Section};
})();
