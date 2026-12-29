import {biliCid} from "./bili-tracks.mjs";

// 浏览器会异步刷新 exists。只查即影任务自身的下载编号，不枚举用户的其它下载。
const states=new Map();
const unknown={state:"unknown"};
export function forgetFile(id){states.delete(id);}
export async function localFile(task,fresh=false) {
  const id=task.downloadId;
  if(task.status!=="completed" || !Number.isInteger(id))return unknown;
  const cached=states.get(id);
  if(!fresh && cached?.until>Date.now())return cached.value;
  let value=unknown;
  try {
    const [file]=await chrome.downloads.search({id});
    if(file?.id===id && file.state==="complete" && (!file.byExtensionId || file.byExtensionId===chrome.runtime.id)){
      const bytes=file.fileSize>0?file.fileSize:file.bytesReceived;
      const name=String(file.filename||"").split(/[\\/]/).pop();
      const state=file.exists===false?"missing":file.exists===true && bytes>0?"present":"unknown";
      value={state,bytes:bytes>0?bytes:0,name};
    }
  } catch {return unknown;}
  if(states.size>=1500)states.delete(states.keys().next().value);
  states.set(id,{until:Date.now()+12000,value});
  return value;
}
export async function withFiles(tasks,refresh) {
  const queue=tasks.filter(t=>t.status==="completed" && t.kind!=="engine");
  let next=0;
  async function worker(){
    while(next<queue.length){
      const task=queue[next++];
      task.localFile=await localFile(task,refresh);
    }
  }
  await Promise.all(Array.from({length:Math.min(6,queue.length)},worker));
  return tasks;
}

// 作品编号优先，其次使用精确资源地址。不能依靠相同的标题或文件名推断内容相同。
export function mediaKey(task){
  const p=task.parameters||{};
  const audio=p.audioOnly || task.mediaType==="audio";
  const part=p.clip||task.clip;
  const cid=p.source==="bilibili" && (p.cid||biliCid(p.pair?.video)||biliCid(p.pair?.audio));
  const yt=p.videoId||task.youtubeId;
  let source;
  if(cid)source=["bilibili",String(cid)];
  else if(yt)source=["youtube",yt];
  else {
    try{
      const link=new URL(task.url||p.merged||p.playlist||p.pair?.video||p.url||p.hls?.video);
      link.hash="";
      if(link.hostname==="video.twimg.com" && /^\/(?:amplify_video|ext_tw_video|tweet_video)\/.+\.mp4$/i.test(link.pathname))
        link.search="";
      source=["url",link.href];
    }catch{return "";}
  }
  if(cid && p.audioRate)source.push("aac",p.audioRate);
  if(!audio && (cid||yt)){
    const height=task.height||p.height;
    if(!height)return "";
    source.push(height,task.width||p.width||0);
  }
  return JSON.stringify([source,audio?"audio":"video",part?[part.start,part.end]:null]);
}

export async function existingTask(task,tasks) {
  const key=mediaKey(task);
  if(!key)return null;
  // 已有在途任务时优先拦截，即便用户确认过同一文件的一条旧记录。
  const candidates=tasks.filter(item=>mediaKey(item)===key && item.id!==task.id);
  candidates.sort((a,b)=>Number(a.status==="completed")-Number(b.status==="completed"));
  for(const item of candidates){
    if(!["completed","queued","running","paused","downloading"].includes(item.status))continue;
    const active=item.status!=="completed";
    const file=active?null:await localFile(item,true);
    if(!active && file.state!=="present")continue;
    return {id:item.id,active,title:item.title,bytes:file?.bytes,name:file?.name,createdAt:item.createdAt};
  }
  return null;
}

// 将同一资源的查重与入队串行执行，防止多个侧栏同时提交。同名的其它作品无需等待。
const reservations=new Map();
export async function reserveTask(task,allowId,read,write){
  const key=mediaKey(task);
  if(!key){await write(task);return null;}
  const work=(reservations.get(key)||Promise.resolve()).catch(()=>{}).then(async()=>{
    const duplicate=await existingTask(task,await read());
    if(duplicate && (duplicate.active || duplicate.id!==allowId))return {duplicate};
    await write(task);
    return null;
  });
  reservations.set(key,work);
  try{return await work;}
  finally{if(reservations.get(key)===work)reservations.delete(key);}
}
