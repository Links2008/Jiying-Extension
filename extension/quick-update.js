(() => {
  const get=id=>document.getElementById(id);
  const title=get("phase"),detail=get("detail"),progress=get("progress"),panel=get("panel");
  const current=chrome.runtime.getManifest().version;
  get("version").textContent=current;
  const labels={download:"正在拉取安装包",verify:"正在校验文件",apply:"正在安装",restarting:"已安装，正在重载…"};
  function complete(name,message) {
    title.textContent=name;
    detail.textContent=message;
    progress.hidden=true;
    panel.hidden=false;
  }
  panel.onclick=async()=>{
    try {
      const {id}=await chrome.windows.getCurrent();
      await chrome.sidePanel.open({windowId:id});
      window.close();
    }catch {detail.textContent="请右键单击即影图标，选择「打开即影侧栏」。";}
  };
  chrome.runtime.onMessage.addListener((msg,sender)=>{
    if(sender.id!==chrome.runtime.id||msg.action!=="hot-update-progress")return;
    const {stage,version,percent,prefetching,prefetchPercent}=msg.data;
    if(!labels[stage]&&!prefetching)return;
    if(version)get("version").textContent=current+" → "+version;
    title.textContent=labels[stage]||"正在准备新版…";
    const pct=prefetching?prefetchPercent:percent;
    if(pct>=0)progress.value=pct;else progress.removeAttribute("value");
    detail.textContent="可以关闭这里，更新会继续进行。";
  });
  if (!chrome.extension.getViews({type:"popup"}).includes(window)) {
    complete("未能完成更新","请从即影工具栏图标更新。");
    return;
  }
  chrome.runtime.sendMessage({target:"background",action:"toolbar-upgrade"}).then(response=>{
    if(!response?.ok)throw Error(response?.error||"请稍后重试。");
    const state=response.data;
    if(state.scheduled)complete("已预约更新至 "+state.version,"传输、导出和未保存的编辑处理完后会自动安装。");
    else if(state.skipped)complete("本次无需更新","可以继续使用即影。");
  }).catch(err=>complete("未能完成更新",err.message||"请检查网络和本机助手。"));
})();
