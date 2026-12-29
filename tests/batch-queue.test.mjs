import {test} from "node:test";
import assert from "node:assert/strict";
import {planBatch,concurrency,cleanFolder,nextJob,batchFields,chooseRefreshed,
        inQueue,createBatchQueue} from "../extension/batch-queue.mjs";
import {mediaKey,existingTask} from "../extension/download-files.mjs";

const link=(index=1, patch={})=>({url:"https://example.org/media/"+index+".mp4",index,...patch});
const rows=n=>Array.from({length:n},(_,i)=>link(i+1));
const direct=n=>planBatch({rows:rows(n)},[],100).jobs;
const format=(height,extra={})=>({
  url:"https://cdn.example.org/"+height+".m4s",width:height*16/9,height,format:height+"P",
  source:"bilibili",downloadable:true,fps:60,part:1,cid:"151",...extra
});

test("一次接收 500 条，拒绝空批次和第 501 条，编号与标题保持输入顺序",()=>{
  const data=planBatch({rows:rows(500),numbered:true,folder:"即影\\自制视频",title:" 两季 "},[],30);
  assert.equal(data.jobs.length,500);
  assert.equal(new Set(data.jobs.map(row=>row.id)).size,500);
  assert.equal(data.jobs[0].namePrefix,"001 · ");
  assert.deepEqual(batchFields(data.jobs.at(-1)),{
    batchId:data.batchId,batchIndex:500,batchTitle:"两季",batchKey:data.jobs.at(-1).batchKey,
    originUrl:link(500).url,createdAt:30,folder:"即影/自制视频",namePrefix:"500 · "
  });
  for(const n of [0,501])assert.throws(()=>planBatch({rows:rows(n)},[]),/500/);
});

test("只接收普通链接和相对目录，不能越界或悄悄截断",()=>{
  for(const name of ["../杂项","test/..","C:\\video","/root","a//b","a/b/c/d","aux","nul.txt","COM5","1.",".tmp","a?".repeat(2),"影".repeat(91)]) {
    assert.throws(()=>cleanFolder(name));
  }
  assert.equal(cleanFolder("  "), "即影");
  assert.equal(cleanFolder(" 今日 / 练习 "), "今日/练习");
  for(const url of ["file:///x.mp4","http://a:b@localhost/","blob:https://example.org/1","data:bad",null,"?" ]){
    assert.throws(()=>planBatch({rows:[link(),{url}]},[]));
  }
  assert.throws(()=>planBatch({rows:[{url:"https://example.org/a.mp3",clip:{start:1,end:3}}]},[]),/音频/);
  assert.throws(()=>planBatch({rows:[link(1,{duration:3,clip:{start:1,end:4}})]},[]),/时长/);
});

test("同批和在途任务合并重复链接，保留不同片段、不同音轨和资源片段标识",()=>{
  const page="https://example.org/watch?v=5";
  const item={...format(1080),url:"https://example.org/play#track=1",refresh:true};
  const row={url:page,item,audioOnly:true};
  const batch=planBatch({rows:[link(),{url:link().url+"#t=1"},link(1,{clip:{start:1,end:3}}),
    row,{...row,audioRate:64000},{...row,audioRate:64000}]},[]);
  assert.equal(batch.jobs.length,4);
  assert.equal(batch.skipped.length,2);
  assert.equal(batch.jobs[2].intent.preferred.url,item.url);
  assert.equal(batch.jobs[3].intent.audioRate,64000);
  assert.equal(planBatch({rows:[row]},batch.jobs).jobs.length,0);
  assert.equal(planBatch({rows:[row]},batch.jobs.map(t=>({...t,status:"cancelled"}))).jobs.length,1);
  const p={source:"bilibili",cid:"151",audioOnly:true};
  assert.notEqual(mediaKey({parameters:p}),mediaKey({parameters:{...p,audioRate:64000}}));
});

test("刷新只允许同来源、同作品、同分集、同画质、同帧率，自动选择遵守画质上限",()=>{
  const preferred=format(1080);
  const updated={...preferred,url:preferred.url+"?signature=new",fps:59.94};
  assert.equal(chooseRefreshed([updated],{preferred}),updated);
  for(const item of [{...updated,source:"youtube"},{...updated,cid:"152"},{...updated,part:2},
    format(720),{...updated,fps:24},{...updated,fps:0}]) {
    assert.throws(()=>chooseRefreshed([item],{preferred}),/已变化|不可用/);
  }
  assert.equal(chooseRefreshed([format(2160),format(1080),format(720)],{limit:1080}).height,1080);
  assert.throws(()=>chooseRefreshed([format(2160)],{limit:720}),/上限/);
  assert.throws(()=>chooseRefreshed([],{limit:0}),/未找到/);
});

test("先处理早批次，尊重正在传输的名额，后台暂停的待解析项可跳过",()=>{
  const [a,b,c]=direct(3);
  assert.equal(nextJob([c,b,a],3),a);
  a.status="paused";
  assert.equal(nextJob([a,b,c],1),b);
  const running={...c,kind:"download",status:"downloading"};
  assert.ok(inQueue(running));
  assert.equal(nextJob([a,b,running],1),undefined);
  assert.equal(nextJob([a,b,running],2),b);
  assert.equal(concurrency("6"),6);
  for(const n of [-1,0,7,5.5,null]) assert.equal(concurrency(n),3);
});

function deferred() {
  let resolve,reject;
  const promise=new Promise((r,j)=>{resolve=r;reject=j;});
  return {resolve,reject,promise};
}
function harness({limit=2,launch,blocked=()=>false,append}={}) {
  const tasks=new Map(), order=[];
  const get=id=>structuredClone(tasks.get(id));
  const patch=async(id,fn)=>{
    if(!tasks.has(id))return;
    const task=get(id);
    tasks.set(id,{...task,...fn(task)});
    return get(id);
  };
  const read=async()=>structuredClone([...tasks.values()]);
  const q=createBatchQueue({read,get,patch,blocked,
    append:async list=>{if(append)await append(list);for(const row of list)tasks.set(row.id,structuredClone(row));},
    changed:()=>{},remove:async id=>tasks.delete(id),getLimit:async()=>limit,
    launch:async job=>{
      order.push(job.batchIndex);
      if(launch)return launch(job,get,patch);
      await patch(job.id,()=>({status:"downloading",kind:"download"}));
    }
  });
  return {q,get,read,tasks,order,patch};
}
test("并发提交只写一批，补位时不超过并发数，失败的事务不阻塞下一批",async()=>{
  let fail=true;
  const {q,read,order,patch}=harness({append:()=>{if(fail){fail=false;throw Error("存储空间不足");}}});
  await assert.rejects(q.start({rows:rows(5)}),/存储空间/);
  assert.deepEqual(await read(),[]);
  const [a,b]=await Promise.all([q.start({rows:rows(5)}),q.start({rows:rows(5)})]);
  assert.equal(a.success,5);
  assert.equal(b.success,0);
  await Promise.all(Array.from({length:25},()=>q.wake()));
  assert.deepEqual(order,[1,2]);
  await patch(a.ids[0],()=>({status:"completed"}));
  await q.wake();
  assert.deepEqual(order,[1,2,3]);
  assert.equal((await read()).filter(t=>t.status==="downloading").length,2);
});
test("整批控制过程中不偷跑，单项失败不拖垮后续，重试后重新排队",async()=>{
  let failed=false;
  const {q,get,order}=harness({launch:async(job,get,patch)=>{
    if(!failed){failed=true;throw Error("该作品已失效");}
    await patch(job.id,()=>({kind:"download",status:"downloading"}));
  }});
  let ids;
  await q.hold(async()=>{
    ({ids}=await q.start({rows:rows(3)}));
    await q.control("pause",get(ids[1]));
    await q.wake();
    assert.deepEqual(order,[]);
  });
  await q.wake();
  assert.deepEqual(order,[1,3]);
  assert.equal(get(ids[0]).error,"该作品已失效");
  assert.equal(get(ids[1]).status,"paused");
  await q.control("retry",get(ids[0]));
  await q.wake();
  assert.deepEqual(order,[1,3,1]);
  await q.control("cancel",get(ids[1]));
  await q.control("delete",get(ids[1]));
  assert.equal(get(ids[1]),undefined);
});

test("暂停或取消期间返回的过期解析结果和异常都不能改变用户选择",async()=>{
  for(const action of ["pause","cancel"]) {
    const entered=deferred(),reply=deferred();
    const {q,get,order}=harness({launch:()=>{entered.resolve();return reply.promise;}});
    const {ids}=await q.start({rows:rows(1)});
    await entered.promise;
    await q.control(action,get(ids[0]));
    if(action==="pause")reply.resolve({duplicate:{id:"old"}});
    else reply.reject(Error("过期错误"));
    await q.wake();
    assert.equal(get(ids[0]).status,action==="pause"?"paused":"cancelled");
    assert.equal(get(ids[0]).error,"");
    assert.deepEqual(order,[1]);
  }
});
test("确认过一条历史记录也不能跳过同一作品的在途任务",async()=>{
  const url=link().url;
  const duplicate=await existingTask({id:"new",url},[
    {id:"old",url,status:"completed",downloadId:3},
    {id:"active",url,status:"downloading"}
  ]);
  assert.deepEqual([duplicate.id,duplicate.active],["active",true]);
});
test("安装期间禁止入队，解除后接受新任务",async()=>{
  let lock=true;
  const {q,order}=harness({blocked:()=>lock});
  await assert.rejects(q.start({rows:rows(2)}),/安装新版/);
  lock=false;
  await q.start({rows:rows(2)});
  await q.wake();
  assert.deepEqual(order,[1,2]);
});
