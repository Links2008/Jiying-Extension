import {parseCaptions,readTime,showTime,checkCue,writeCaptions,timeline,drawCaptions,shiftCaptions,maxCues,clipCaptions} from "./captions.mjs";

const el=id=>document.getElementById(id);
const count=20;
export function captionEditor({video,paint,span,updateSave}) {
  let cues=[],at=timeline(cues),history=[],title="",selected=-1,page=0,dirty=false,writing=false,mode="",revision=0;
  let draft=false,playing=-1,lastWarning="";
  const list=el("cue-list"),panel=el("cue-panel"),control=el("captions-control"),input=el("cue-text"),burn=el("burn");
  const from=el("cue-start"),to=el("cue-end"),info=el("cue-advice");
  const message=(text,error=false)=>{
    el("cue-message").textContent=text;
    el("cue-message").classList.toggle("error",error);
    info.textContent=text;
    info.classList.toggle("error",error);
  };
  const style=()=>({size:+el("cue-size").value,position:el("cue-position").value,
    color:el("cue-color").value,backdrop:el("cue-bg").checked,margin:+el("cue-margin").value});
  const touch=()=>{draft=true;el("cue-undo").disabled=false;updateSave();};
  for(const field of [from,to,input])field.oninput=touch;
  const seek=cue=>{
    video.pause();
    video.currentTime=Math.min(Math.max(0,(cue.start+1)/1000),video.duration);
    paint();
  };
  function select(index,play=false) {
    selected=index;
    const cue=cues[selected];
    if(!cue)return;
    el("cue-index").textContent="第 "+(selected+1)+" 句";
    from.value=showTime(cue.start);
    to.value=showTime(cue.end);
    input.value=cue.text;
    draft=false;
    for(const row of list.children)row.setAttribute("aria-pressed",String(+row.dataset.id===selected));
    if(play)seek(cue);
    updateSave();
  }
  function showPage() {
    const query=el("cue-search").value.trim().toLowerCase();
    const matches=cues.map((_,i)=>i).filter(i=>!query||String(i+1)===query||cues[i].text.toLowerCase().includes(query));
    const pages=Math.ceil(matches.length/count);
    page=Math.max(0,Math.min(page,pages-1));
    el("cue-prev").disabled=page===0;
    el("cue-next").disabled=page+1>=pages;
    el("cue-page").textContent=pages?(page+1)+" / "+pages:"没有匹配的字幕";
    const fragment=document.createDocumentFragment();
    for(const index of matches.slice(page*count,(page+1)*count)) {
      const cue=cues[index],button=document.createElement("button");
      button.type="button";button.dataset.id=index;
      button.setAttribute("aria-pressed",String(index===selected));
      button.classList.toggle("playing",index===playing);
      const time=document.createElement("small"),text=document.createElement("span");
      time.textContent=showTime(cue.start).replace(/^00:/,"");
      text.textContent=cue.text||"新字幕";
      button.append(time,text);
      button.title=(index+1)+" · "+cue.text;
      button.onclick=()=>{
        if(draft && !apply(false))return;
        const i=cues.indexOf(cue);
        select(i<0?selected:i,true);
        if(video.getBoundingClientRect().bottom<0)el("screen").scrollIntoView({block:"center"});
      };
      fragment.append(button);
    }
    list.replaceChildren(fragment);
    list.scrollTop=0;
  }
  function visibility(next=mode) {
    mode=next;
    const enabled=mode!=="audio" && (!!cues.length||mode==="captions");
    control.hidden=!enabled;
    panel.hidden=!enabled || !cues.length;
    el("cue-count").textContent=cues.length?cues.length+" 句":"";
    el("cue-undo").disabled=!history.length;
    el("cue-origin").textContent=title;
    el("cue-origin").title=title;
    el("cue-add").disabled=cues.length>=maxCues;
    burn.disabled=mode==="captions";
    if(mode==="captions")burn.checked=true;
    el("cue-style").hidden=!cues.length || !burn.checked;
    updateSave();
  }
  function reset(name) {
    ++revision;
    title=name||"";cues=[];at=timeline(cues);page=0;selected=-1;history=[];playing=-1;lastWarning="";
    dirty=false;draft=false;burn.checked=true;el("cue-search").value="";
    message("可编辑已有字幕，或在播放位置添加新的一句。");
    visibility();
  }
  function remember() {
    if(history.length>=15)history.shift();
    history.push({cues,selected,dirty});
  }
  function refresh(next,spec,modified=true) {
    cues=next.sort((a,b)=>a.start-b.start);
    at=timeline(cues);
    dirty=modified;
    draft=false;lastWarning="";
    selected=typeof spec==="number"?Math.min(cues.length-1,spec):cues.indexOf(spec);
    selected=Math.max(0,selected);
    page=Math.floor(selected/count);el("cue-search").value="";
    visibility();showPage();select(selected);paint();
  }
  function apply(jump) {
    try{
      const cue=checkCue({start:readTime(from.value),end:readTime(to.value),text:input.value});
      if(cue.start>=Math.ceil(video.duration*1000))throw Error("出现时间超过了视频长度。");
      if(draft) {
        remember();
        refresh(cues.map((c,i)=>i===selected?cue:c),cue);
      }
      if(jump)seek(cue);
      message("修改已应用，可另存字幕或导出带字幕的视频。");
      return true;
    }catch(err){message(err.message,true);return false;}
  }
  el("cue-import").onclick=()=>el("cue-file").click();
  el("cue-file").onchange=async event=>{
    const file=event.target.files[0];
    event.target.value="";
    if(!file || !canReplace())return;
    const id=++revision;
    try {
      if(file.size>2*1024*1024)throw Error("请选择 2 MB 以内的 SRT 或 VTT 文件。");
      const bytes=await file.arrayBuffer();
      if(id!==revision)return;
      let text;
      try {text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}
      catch {throw Error("请先将字幕另存为 UTF-8 编码的文件。");}
      const result=parseCaptions(text);
      if(result[0].start>=Math.ceil(video.duration*1000))throw Error("全部字幕都在视频时长之外，请核对所选文件。");
      title=file.name;history=[];burn.checked=true;
      refresh(result,0,false);seek(cues[0]);
      message("已导入 "+result.length+" 句。点击字幕可预览对应画面。");
    }catch(err){message(err.message,true);}
  };
  el("cue-add").onclick=()=>{
    if(cues.length>=maxCues || (draft&&!apply(false)))return;
    const end=Math.round(video.duration*1000);
    const start=Math.max(0,Math.min(end-200,Math.round(video.currentTime*1000)));
    const cue={start,end:Math.min(end,start+2500),text:"新字幕"};
    video.pause();remember();refresh([...cues,cue],cue);message("输入字幕后，点击“应用修改”。");
    input.focus();input.select();
  };
  el("cue-apply").onclick=()=>apply(true);
  el("cue-delete").onclick=()=>{
    if(cues.length===1&&!confirm("移除最后一条字幕？"))return;
    remember();
    refresh(cues.filter((_,i)=>i!==selected),selected);
    if(!cues.length){dirty=false;title="";history=[];updateSave();}
    message(cues.length?"已移除，点击“撤销”可以恢复。":"已移除字幕。");
  };
  el("cue-jump").onclick=()=>{if(draft&&!apply(false))return;seek(cues[selected]);el("screen").scrollIntoView({block:"center"});};
  el("cue-undo").onclick=()=>{
    if(draft){select(selected);message("已还原这句字幕。");return;}
    const item=history.pop();
    if(!item)return;
    refresh([...item.cues],item.selected,item.dirty);
    message("已撤销上次操作。");
  };
  el("cue-shift").onclick=()=>{
    if(draft&&!apply(false))return;
    try {
      const amount=el("cue-offset").valueAsNumber;
      if(!Number.isFinite(amount)||Math.abs(amount)<.001)throw Error("请输入需要提前或延后的秒数。");
      const shifted=shiftCaptions(cues,Math.round(amount*1000));
      if(shifted[0].start>=video.duration*1000)throw Error("全部字幕会被移到视频结束之后。");
      remember();refresh(shifted,selected);
      seek(cues[selected]);message("所有字幕已"+(amount<0?"提前":"延后")+Math.abs(amount)+" 秒。");
    }catch(err){message(err.message,true);}
  };
  el("cue-search").oninput=()=>{page=0;showPage();};
  el("cue-prev").onclick=()=>{page--;showPage();};
  el("cue-next").onclick=()=>{page++;showPage();};
  burn.onchange=()=>{visibility();paint();};
  for(const id of ["cue-size","cue-position","cue-color","cue-bg","cue-margin"])el(id).oninput=paint;

  async function save(format) {
    if(writing || (draft&&!apply(false)))return;
    let url;
    const rev=revision;
    try {
      const range=span(),content=writeCaptions(cues,format,range);
      writing=true;
      panel.querySelector("fieldset").disabled=true;
      control.closest("fieldset").disabled=true;
      updateSave();
      const base=(title||"字幕").replace(/\.[a-z\d]+$/i,"").replace(/[<>:"/\\|?*\u0000-\u001f]/g,"_").slice(0,90);
      const name="即影/"+(base||"字幕")+(range?" · 片段":" · 校订")+"."+format;
      url=URL.createObjectURL(new Blob([content],{type:format==="vtt"?"text/vtt;charset=utf-8":"application/x-subrip;charset=utf-8"}));
      const id=await chrome.downloads.download({url,filename:name,saveAs:true,conflictAction:"uniquify"});
      while(true) {
        const [item]=await chrome.downloads.search({id});
        if(!item || item.state==="interrupted")throw Error("保存字幕已取消或中断。");
        if(item.state==="complete")break;
        await new Promise(resolve=>setTimeout(resolve,350));
      }
      if(rev===revision){
        if(!range || (range.start===0 && cues.every(cue=>range.end*1000>=cue.end)))dirty=false;
        message("已保存 "+format.toUpperCase()+" 文件"+(dirty?"，原时间轴仍可编辑。":"。"));
      }
    }catch(err){if(rev===revision)message(err.message||"保存失败，请重试。",true);}
    finally {
      writing=false;
      panel.querySelector("fieldset").disabled=false;
      control.closest("fieldset").disabled=false;
      if(url)URL.revokeObjectURL(url);
      updateSave();
    }
  }
  el("save-srt").onclick=()=>save("srt");
  el("save-vtt").onclick=()=>save("vtt");

  function draw(ctx,time) {
    if(panel.hidden)return;
    const active=at(time);
    const index=active[0]?cues.indexOf(active[0]):-1;
    if(index!==playing){
      playing=index;
      for(const row of list.children)row.classList.toggle("playing",+row.dataset.id===playing);
      if(playing>=0&&!video.paused&&!draft&&!el("cue-search").value &&
          !panel.contains(document.activeElement)){
        const nextPage=Math.floor(playing/count);
        if(page!==nextPage){page=nextPage;showPage();}
        select(playing);
        const row=list.querySelector('[data-id="'+playing+'"]');
        if(row)list.scrollTop=row.offsetTop-list.clientHeight/2+row.clientHeight/2;
      }
    }
    if(!burn.checked || !active.length)return;
    try{drawCaptions(ctx,active,style());}
    catch(err){if(lastWarning!==err.message){message(err.message,true);lastWarning=err.message;}}
  }
  function overlay(range) {
    if(mode==="audio")return;
    if(mode==="captions" && !cues.length)throw Error("请先导入字幕或添加一句。");
    if(!burn.checked || !cues.length)return;
    if(draft && !apply(false))throw Error("请先修正正在编辑的字幕。");
    const clipped=clipCaptions(cues,range);
    if(!clipped.length)throw Error("所选片段内没有字幕，请调整时间或关闭烧录。");
    const options=style(),lookup=timeline(clipped);
    return (ctx,seconds)=>drawCaptions(ctx,lookup(seconds),options);
  }
  function unsaved(){return dirty||draft||writing;}
  function canReplace(){
    if(writing)return false;
    return !unsaved() || confirm("字幕编辑尚未另存，仍要更换文件吗？");
  }
  return {reset,visibility,draw,overlay,canReplace,unsaved,
    canSave:()=>!writing && (mode!=="captions"||cues.length>0),
    lock:value=>{panel.querySelector("fieldset").disabled=value||writing;}};
}
