import {test} from "node:test";
import assert from "node:assert/strict";
import {mediaKey,existingTask,localFile,reserveTask,forgetFile} from "../extension/download-files.mjs";
const release={version:"0.4.24",notes:["测试"],sha256:"a".repeat(64)};
const local={release},files=new Map();
let count=0,resumed=0;
globalThis.chrome={
  runtime:{id:"jiying",getManifest:()=>({version:"0.4.23"})},
  storage:{local:{
    async get(keys){return Object.fromEntries(keys.map(k=>[k,local[k]]));},
    async set(patch){Object.assign(local,patch);}
  }},
  downloads:{
    async search(q){return [...files.values()].filter(f=>q.id!=null?f.id===q.id:f.url===q.url);},
    async download(opts){
      assert.equal(opts.conflictAction,"prompt");
      const id=++count;
      files.set(id,{id,filename:opts.filename,state:"in_progress",url:opts.url});
      return id;
    },
    async resume(id){resumed++;Object.assign(files.get(id),{paused:false,state:"in_progress"});}
  }
};
const {updateCommand}=await import("../extension/updates.mjs");
const download=()=>updateCommand("download",release,async()=>0);

test("不同地址的同集同画质可识别，不混淆不同分集、画质、片段、媒体类型和同名直链",()=>{
  const old={title:"测试",width:3840,height:2160,parameters:{source:"bilibili",pair:{video:"https://a.bilivideo.com/33-1-30120.m4s"}}};
  const recent={...old,parameters:{source:"bilibili",cid:33}};
  assert.equal(mediaKey(old),mediaKey(recent));
  for(const patch of [{height:1080},{parameters:{...recent.parameters,cid:44}},{mediaType:"audio"},
    {parameters:{...recent.parameters,clip:{start:1,end:20}}}])assert.notEqual(mediaKey(old),mediaKey({...recent,...patch}));
  const a={title:"测试",url:"https://example.org/video.mp4?v=2"};
  assert.notEqual(mediaKey(a),mediaKey({...a,url:a.url+"1"}));
  assert.equal(mediaKey({...a,url:"https://video.twimg.com/ext_tw_video/12/pu/vid/100x90/abc.mp4?tag=4"}),
    mediaKey({...a,url:"https://video.twimg.com/ext_tw_video/12/pu/vid/100x90/abc.mp4?tag=5"}));
});
test("只提醒本机存在的已完成文件，不把移走、历史已清、其它扩展的记录当作文件",async()=>{
  const old={status:"completed",id:"old",downloadId:88,url:"https://example.org/video.mp4"};
  const next={...old,id:"next"};
  const file={id:88,filename:"D:\\即影\\测试.mp4",state:"complete",fileSize:1024,exists:true};
  files.set(88,file);
  assert.equal((await existingTask(next,[old])).name,"测试.mp4");
  assert.equal(await existingTask(next,[{...old,id:"next"}]),null);
  file.exists=false;
  assert.equal(await existingTask(next,[old]),null);
  assert.equal((await localFile(old)).state,"missing");
  file.exists=true;file.byExtensionId="other";
  assert.equal(await existingTask(next,[old]),null);
  files.delete(88);forgetFile(88);
  assert.equal((await localFile(old)).state,"unknown");
});
test("并发提交同一任务只会入队一次，明确选择另存时可继续",async()=>{
  const items=[];
  const push=(id,allow)=>reserveTask({id,url:"https://example.com/1.mp4",status:"queued"},allow,async()=>[...items],async task=>items.push(task));
  const results=await Promise.all([push("a"),push("b")]);
  assert.equal(items.length,1);assert.ok(results[1].duplicate.active);
  Object.assign(items[0],{status:"completed",downloadId:98});
  files.set(98,{id:98,state:"complete",exists:true,fileSize:200,filename:"D:\\a.mp4"});
  assert.equal((await push("c")).duplicate.id,"a");
  assert.equal(await push("d","a"),null);assert.equal(items.length,2);
});
test("更新包并发合并，重开设置复用已完成包，丢失后允许重新获取，校验值变化不能复用",async()=>{
  const [a,b]=await Promise.all([download(),download()]);
  assert.equal(count,1);assert.equal(a.id,b.id);
  const f=files.get(a.id);
  assert.equal((await download()).id,a.id);
  Object.assign(f,{state:"interrupted",canResume:true});
  assert.equal((await download()).id,a.id);assert.equal(resumed,1);
  Object.assign(f,{state:"complete",exists:true,fileSize:4096});
  assert.equal((await updateCommand("read")).savedZip.done,true);
  assert.equal((await download()).id,a.id);assert.equal(count,1);
  f.exists=false;
  assert.equal((await updateCommand("read")).savedZip,null);
  assert.notEqual((await download()).id,a.id);assert.equal(count,2);
  local.release={...release,sha256:"b".repeat(64)};
  assert.equal((await updateCommand("read")).savedZip,null);
  assert.equal((await download()).id,3);
});
