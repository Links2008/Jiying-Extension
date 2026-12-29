import {captionEditor} from "./caption-editor.mjs";
import {normalizeBox,suggestedBox,applyRegion,makeFilter} from "./region.mjs";

const byId=id=>document.getElementById(id);
const video=byId("source"),canvas=byId("canvas"),ctx=canvas.getContext("2d",{alpha:false,willReadFrequently:true});
const box=byId("box"),timeline=byId("position"),start=byId("start"),end=byId("end");
const clock=globalThis.JiyingClip.clock;
let file,objectUrl,region,origin,mode="repair",compare=false,operation,exported,animation,sequence=0;
const editing=()=>["repair","blur","mosaic"].includes(mode);
const hints={
  repair:"拖动框选固定区域，用周围画面填补。建议贴近边缘，避开人物和字幕。",
  blur:"拖动框选需要柔化的区域。整段视频将使用相同的位置。",
  mosaic:"拖动框选需要遮挡的区域。移动的内容可能离开选区，导出后请检查。",
  captions:"导入或编写字幕，校准时间和样式。保存 MP4 时会将文字绘制到画面中。",
  trim:"设置起止时间，只保留所选片段，另存为 MP4。",
  audio:"提取音频到 M4A。原始 AAC 优先直接封装，其他编码取决于浏览器支持。"
};
// 保留尚未另存的手动编辑，避免一次后台重载让用户丢失文字。
let draftPort,keepDraft;
function updateEditorState() {
  if(file)duration();
  if(captions.unsaved()&&!draftPort) {
    const port=draftPort=chrome.runtime.connect({name:"studio-draft"});
    port.onMessage.addListener(response=>{
      if(!response.ok)notice("即影正在更新，请先保存正在编辑的字幕。",true);
    });
    port.onDisconnect.addListener(()=>{
      void chrome.runtime.lastError;
      if(draftPort===port){clearInterval(keepDraft);draftPort=null;}
    });
    keepDraft=setInterval(()=>{try{port.postMessage("editing");}catch{}},15000);
  }else if(!captions.unsaved()&&draftPort){
    clearInterval(keepDraft);draftPort.disconnect();draftPort=null;
  }
}
const captions=captionEditor({video,paint:display,span,updateSave:updateEditorState});
const match=matchMedia("(prefers-color-scheme:dark)");
async function preferences() {
  const options=await chrome.storage.local.get({accent:"blue",glass:100,motion:true});
  const root=document.documentElement;
  const choice=localStorage.getItem("theme")||"auto";
  root.dataset.theme=choice==="auto"?(match.matches?"dark":"light"):choice;
  root.dataset.accent=options.accent;root.dataset.motion=options.motion?"on":"off";
  root.style.setProperty("--jy-glass",Math.max(0,Math.min(100,options.glass))+"%");
}
match.addEventListener("change",preferences);
window.addEventListener("storage",e=>{if(e.key==="theme")preferences();});
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==="local" && ["glass","motion","accent"].some(k=>changes[k]))preferences();
});
preferences();
function notice(text,error=false) {
  byId("status").textContent=text;
  byId("status").classList.toggle("error",error);
}
function display() {
  if (!file || video.readyState<2) return;
  ctx.drawImage(video,0,0,canvas.width,canvas.height);
  if(compare && editing())applyRegion(ctx,region,mode);
  captions.draw(ctx,video.currentTime);
  timeline.value=video.currentTime;
  byId("clock").textContent=clock(Math.floor(video.currentTime))+" / "+clock(Math.max(1,Math.round(video.duration)));
}
function placeBox() {
  if(!region)return;
  const {x,y,w,h}=region;
  Object.assign(box.style,{left:100*x/canvas.width+"%",top:100*y/canvas.height+"%",
    width:100*w/canvas.width+"%",height:100*h/canvas.height+"%"});
  byId("dimensions").textContent=w+" × "+h+" px";
  box.hidden=!editing()||compare;
  byId("flag").hidden=!compare || !editing();
  canvas.dataset.tool=editing()?"select":"none";
  display();
}
function preview(next) {
  compare=!!next && editing();
  const button=byId("compare");
  button.hidden=!editing();
  button.setAttribute("aria-pressed",compare+"");
  button.textContent=compare?"查看原画":mode==="repair"?"预览修补":"预览效果";
  placeBox();
}
function fit() {
  const {clientWidth:width,clientHeight:height}=byId("screen");
  const scale=Math.min(width/canvas.width,height/canvas.height);
  byId("frame").style.width=Math.floor(canvas.width*scale)+"px";
  byId("frame").style.height=Math.floor(canvas.height*scale)+"px";
}
new ResizeObserver(fit).observe(byId("screen"));
function span() {
  if (!byId("trim").checked)return null;
  return JiyingClip.validate({start:start.value,end:end.value},video.duration);
}
function duration() {
  try{
    const range=span();
    byId("length").textContent=clock(range?range.end-range.start:video.duration);
    byId("save").disabled=!!operation || !captions.canSave();
    if(byId("status").classList.contains("error"))notice("");
  }catch(err){
    byId("length").textContent="请检查范围";
    byId("save").disabled=true;notice(err.message,true);
  }
}
function trim() {
  byId("times").hidden=byId("rangeHint").hidden=!byId("trim").checked;
  duration();
}
function selectMode(key) {
  mode=key;
  for(const button of document.querySelectorAll("[data-mode]"))button.setAttribute("aria-pressed",String(button.dataset.mode===key));
  byId("box-info").hidden=!editing();
  byId("trim").disabled=mode==="trim";
  if(mode==="trim")byId("trim").checked=true;
  byId("hint").textContent=hints[key];
  byId("save").textContent=mode==="audio"?"另存为 M4A":"另存为 MP4";
  captions.visibility(mode);preview(false);trim();
}
for(const button of document.querySelectorAll("[data-mode]"))button.onclick=()=>selectMode(button.dataset.mode);
byId("compare").onclick=()=>{
  try{preview(!compare);}catch(err){preview(false);notice(err.message,true);}
};
function resetRegion() {region=suggestedBox(canvas.width,canvas.height);preview(false);}
byId("reset").onclick=resetRegion;
function point(e) {
  const rect=canvas.getBoundingClientRect();
  return {x:(e.clientX-rect.left)*canvas.width/rect.width,y:(e.clientY-rect.top)*canvas.height/rect.height};
}
canvas.onpointerdown=e=>{
  if(!editing()||operation||e.button!==0)return;
  video.pause();preview(false);
  origin={start:point(e),id:e.pointerId,previous:region};
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove=e=>{
  if(origin?.id!==e.pointerId)return;
  region=normalizeBox(origin.start,point(e),canvas.width,canvas.height);
  placeBox();
};
canvas.onpointerup=e=>{
  if(origin?.id!==e.pointerId)return;
  if(region.w<4 || region.h<4 || (region.w===canvas.width && region.h===canvas.height))region=origin.previous;
  origin=null;placeBox();
};
canvas.onlostpointercapture=()=>{if(origin){region=origin.previous;origin=null;placeBox();}};
canvas.onkeydown=e=>{
  if(!editing() || !region || operation)return;
  const axis={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(!axis)return;
  e.preventDefault();const amount=e.shiftKey?10:1;
  region.x=Math.max(0,Math.min(canvas.width-region.w,region.x+axis[0]*amount));
  region.y=Math.max(0,Math.min(canvas.height-region.h,region.y+axis[1]*amount));
  placeBox();
};
video.onplay=()=>{
  byId("play").setAttribute("aria-label","暂停");
  byId("play").querySelector("path").setAttribute("d","M6 4h4v16H6zM14 4h4v16h-4z");
  const draw=()=>{display();if(!video.paused)animation=requestAnimationFrame(draw);};
  draw();
};
video.onpause=()=>{
  cancelAnimationFrame(animation);
  byId("play").setAttribute("aria-label","播放");
  byId("play").querySelector("path").setAttribute("d","M7 4v16l13-8z");
};
video.onseeked=display;
byId("play").onclick=()=>video.paused?video.play().catch(()=>notice("无法播放该格式。",true)):video.pause();
timeline.oninput=()=>{video.pause();video.currentTime=Number(timeline.value);};
byId("trim").onchange=trim;
start.oninput=end.oninput=duration;
function mark(field) {field.value=clock(video.currentTime);byId("trim").checked=true;trim();}
byId("mark-in").onclick=()=>mark(start);
byId("mark-out").onclick=()=>mark(end);
function choose(next) {
  if(!next || operation || !captions.canReplace())return;
  sequence++;
  const revision=sequence;
  video.pause();file=null;origin=null;captions.reset(next.name);
  if(objectUrl)URL.revokeObjectURL(objectUrl);
  byId("reveal").hidden=true;byId("replace").hidden=true;byId("drop").hidden=false;byId("editor").hidden=true;
  notice("正在读取视频…");
  const invalid=()=>{
    if(revision===sequence)notice("无法读取视频，请选用浏览器可播放的本地视频文件。",true);
  };
  video.onerror=invalid;
  video.onloadeddata=()=>{
    if(revision!==sequence)return;
    if(!video.videoWidth||!video.videoHeight||!Number.isFinite(video.duration)||video.duration<=0)return invalid();
    file=next;byId("name").textContent=next.name;byId("name").title=next.name;
    canvas.width=video.videoWidth;canvas.height=video.videoHeight;
    const size=next.size<1048576?Math.max(1,Math.round(next.size/1024))+" KB":(next.size/1048576).toFixed(1)+" MB";
    byId("meta").textContent=canvas.width+" × "+canvas.height+" · "+size;
    timeline.max=video.duration;start.value="00:00";end.value=clock(video.duration);
    byId("trim").checked=false;byId("editor").hidden=false;byId("replace").hidden=false;byId("drop").hidden=true;
    fit();resetRegion();selectMode("repair");notice("");
  };
  video.src=objectUrl=URL.createObjectURL(next);video.load();
}
byId("pick").onclick=byId("replace").onclick=()=>byId("picker").click();
byId("picker").onchange=e=>{choose(e.target.files[0]);e.target.value="";};
window.addEventListener("dragover",event=>{event.preventDefault();if(!operation)document.body.classList.add("drag");});
window.addEventListener("dragleave",event=>{if(!event.relatedTarget)document.body.classList.remove("drag");});
window.addEventListener("drop",event=>{event.preventDefault();document.body.classList.remove("drag");choose(event.dataTransfer.files[0]);});

const scratchName="jy-studio-";
async function cleanAbandoned() {
  const root=await navigator.storage.getDirectory();
  for await (const [name,handle] of root.entries()) {
    if(handle.kind==="directory" && /^jy-studio-[0-9a-f-]{36}$/.test(name)){
      await navigator.locks.request(name,{ifAvailable:true},async lock=>{
        if(lock)await root.removeEntry(name,{recursive:true}).catch(()=>{});
      });
    }
  }
}
cleanAbandoned().catch(()=>{});
function waitForFile(id,signal) {
  return new Promise((resolve,reject)=>{
    function finish(error) {
      clearInterval(timer);chrome.downloads.onChanged.removeListener(listener);
      signal.removeEventListener("abort",abort);
      if(error)reject(error);else resolve();
    }
    async function check() {
      try {
        const [item]=await chrome.downloads.search({id});
        if(!item||item.state==="interrupted")finish(Error("保存已取消或中断。"));
        else if(item.state==="complete")finish();
      } catch(err){finish(err);}
    }
    function listener(delta){if(delta.id===id&&delta.state)check();}
    function abort(){chrome.downloads.cancel(id).catch(()=>{});finish(Error("已停止导出。"));}
    const timer=setInterval(check,1800);
    signal.addEventListener("abort",abort,{once:true});
    chrome.downloads.onChanged.addListener(listener);
    if(signal.aborted)abort();else check();
  });
}
const send=async(action,data={})=>{
  const result=await chrome.runtime.sendMessage({target:"background",action,data});
  if(!result?.ok)throw Error(result?.error || "助手暂时无法响应。");
  return result.data;
};
function lockUI(value) {
  byId("replace").disabled=value;
  document.querySelector("fieldset").disabled=value;
  captions.lock(value);
  for(const id of ["save","mark-in","mark-out","play","position","compare"])byId(id).disabled=value;
  byId("save").hidden=value;
  byId("cancel").hidden=byId("progress").hidden=!value;
}
byId("reveal").onclick=()=>chrome.downloads.show(exported).catch(()=>notice("下载记录已失效。",true));
byId("cancel").onclick=()=>operation?.abort();
byId("save").onclick=async()=>{
  if(!file||operation)return;
  const name=scratchName+crypto.randomUUID();
  const controller=new AbortController(),signal=controller.signal;
  operation=controller;lockUI(true);video.pause();byId("progress").value=0;byId("reveal").hidden=true;
  let port,heartbeat;
  try {
    const range=span();
    const subtitles=captions.overlay(range);
    port=chrome.runtime.connect({name:"studio-export"});
    const ready=new Promise((resolve,reject)=>{
      port.onMessage.addListener(reply=>reply.ok?resolve():reject(Error(reply.error)));
      port.onDisconnect.addListener(()=>{void chrome.runtime.lastError;reject(Error("本地工具连接已断开。"));});
    });
    await ready;
    signal.throwIfAborted();
    heartbeat=setInterval(()=>{try{port.postMessage("busy");}catch{}},15000);
    await navigator.locks.request(name,async()=>{
      const root=await navigator.storage.getDirectory(),folder=await root.getDirectoryHandle(name,{create:true});
      let blobUrl;
      try {
        const runtime=await import("./clip-runtime.mjs");
        const audio=mode==="audio";
        const report=async(_phase,label,stats)=>{
          if(signal.aborted)return;
          const fraction=Math.min(1,Math.max(0,stats.progress||0));
          byId("progress").value=fraction;
          notice(label+" · "+Math.floor(fraction*100)+"%");
        };
        notice("正在检查音画轨道…");
        const result=audio ? await runtime.extractAudio(file,folder,range,signal,report)
          : await runtime.cut(file,folder,range||{start:0,end:video.duration},signal,report,canvas.height,
            makeFilter(canvas.width,canvas.height,{...region},mode,subtitles));
        signal.throwIfAborted();
        notice("正在保存…");byId("progress").value=1;
        const label={repair:"修补",mosaic:"马赛克",blur:"模糊",trim:"片段",audio:"音频",captions:"字幕"}[mode]+(subtitles&&mode!=="captions"?"字幕":"");
        const clean=file.name.replace(/\.[^.]+$/,"").replace(/[<>:"/\\|?*\u0000-\u001f]/g,"_").slice(0,100).trim()||"即影";
        const filename=clean+" · "+label+(audio?".m4a":".mp4");
        blobUrl=URL.createObjectURL(result.file);
        const {folder:dest}=await chrome.storage.local.get({folder:"即影"});
        signal.throwIfAborted();
        const id=await chrome.downloads.download({url:blobUrl,filename:dest?dest+"/"+filename:filename,saveAs:true,conflictAction:"uniquify"});
        await waitForFile(id,signal);
        exported=id;
        let saved=true;
        await send("studio-done",{id,audio,width:canvas.width,height:canvas.height,label,clip:range}).catch(()=>{saved=false;});
        notice(saved?"导出完成，已加入下载记录。":"文件已保存，未能同步到下载记录。");
        byId("reveal").hidden=false;
      } finally {
        if(blobUrl)URL.revokeObjectURL(blobUrl);
        await root.removeEntry(name,{recursive:true}).catch(()=>{});
      }
    });
  }catch(err) {
    notice(signal.aborted?"已停止导出，原文件保持不变。":err.name==="QuotaExceededError"?"本地缓存空间不足，请清理空间后重试。":err.message||"导出失败。",!signal.aborted);
  }finally{
    clearInterval(heartbeat);port?.disconnect();operation=null;lockUI(false);
  }
};
window.addEventListener("beforeunload",e=>{if(operation || captions.unsaved()){e.preventDefault();e.returnValue=true;}});
window.addEventListener("pagehide",()=>{clearInterval(keepDraft);draftPort?.disconnect();if(objectUrl)URL.revokeObjectURL(objectUrl);});
