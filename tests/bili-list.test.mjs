import test from "node:test";
import assert from "node:assert/strict";
import "../extension/bili-list.js";
import "../extension/batch.js";

const {parse,resolve}=globalThis.JiyingBiliLists;
const {links,playlistLink}=globalThis.JiyingBatch;
const url="https://space.bilibili.com/946974/lists/2046621?type=season";
const item=i=>({bvid:"BV"+String(i).padStart(10,"0"),title:"第 "+i+" 期",duration:150,pic:"http://i1.hdslb.com/example.jpg"});
const page=(medias,total=medias.length,info={})=>Response.json({code:0,data:{
  info:{id:2046621,title:"样片日记",upper:{mid:946974},media_count:total,...info},medias}});
test("空间合集、系列及旧链接统一去重，保留独立分 P 与 YouTube 识别",()=>{
  const old="http://space.bilibili.com/946974/channel/collectiondetail?sid=2046621";
  assert.equal(parse(old).href,url);
  assert.equal(playlistLink("分享 "+url+"&spm_id_from=12#top。"),url);
  assert.equal(parse(old.replace("collection","series")).type,"series");
  assert.equal(playlistLink(url.replace("season","series")),url.replace("season","series"));
  assert.equal(playlistLink("https://www.youtube.com/playlist?list=PL123"),"https://www.youtube.com/playlist?list=PL123");
  assert.equal(playlistLink("https://www.bilibili.com/video/BV1be41127ft/"),"");
  const direct="https://www.bilibili.com/video/BV1be41127ft/?p=2";
  assert.deepEqual(links([url,old,url+"&foo=2",direct].join("\n")).map(row=>row.url),[url,direct]);
});
test("仅接受指定的空间链接和正整数编号，拒绝凭据、伪域名、错误类型和端口",async()=>{
  for(const value of [url.replace("space.","someone@space."),url.replace(".com/",".com:8000/"),url.replace(".com/",".com.invalid/"),
    url.replace("https:","ftp:"),url.replace("946974","0"),url.replace("2046621","abc"),url.replace("season","favlist"),url.replace("lists","video"),url+"/abc"]){
    assert.equal(parse(value),null);
    let called=false;
    await assert.rejects(resolve(value,()=>{called=true;}),/请输入完整/);
    assert.equal(called,false);
  }
});
test("目录按顺序分页，检查作品地址、标题、时长与可信封面，忽略失效条目",async()=>{
  const pages=[];
  const r=await resolve(url,(input,options)=>{
    const u=new URL(input);
    assert.equal(u.origin,"https://api.bilibili.com");
    assert.equal(u.searchParams.get("season_id"),"2046621");
    assert.equal(options.credentials,"omit");assert.equal(options.redirect,"error");
    pages.push(u.searchParams.get("pn"));
    return pages.length===1?page([item(1),{...item(2),pic:"//i.hdslb.com.invalid/image"},item(2)],7):
      page([{...item(3),state:-1},{bvid:"invalid"},null,item(4)],7);
  });
  assert.deepEqual(pages,["1","2"]);
  assert.equal(r.heading,"B 站合集");assert.equal(r.title,"样片日记");
  assert.equal(r.skipped,4);assert.equal(r.truncated,false);
  assert.deepEqual(r.entries.map(e=>e.url),[1,2,4].map(i=>"https://www.bilibili.com/video/"+item(i).bvid+"/?p=1"));
  assert.equal(r.entries[0].duration,150);assert.equal(r.entries[0].poster,"https://i1.hdslb.com/example.jpg");
  assert.equal(r.entries[1].poster,"");assert.equal(r.entries[0].listTitle,item(1).title);
});
test("合集接口不可用时兼容公开归档格式，校验空间所有者和列表编号",async()=>{
  let calls=0;
  const got=await resolve(url,u=>{
    if(++calls===1)return Response.json({code:-404});
    assert.match(u,/seasons_archives_list\?mid=946974&season_id=2046621/);
    return Response.json({code:0,data:{archives:[item(2)],meta:{mid:946974,season_id:2046621,total:1}}});
  });
  assert.equal(got.entries.length,1);
  for(const bad of [{id:100},{upper:{mid:23}},{upper:{}}])await assert.rejects(resolve(url,()=>page([item(1)],1,bad)),/不符/);
});
test("系列只读取目标空间和系列，返回稳定序号",async()=>{
  const result=await resolve(url.replace("season","series"),input=>{
    const u=new URL(input);
    assert.equal(u.pathname,"/x/series/archives");assert.equal(u.searchParams.get("series_id"),"2046621");
    assert.equal(u.searchParams.get("mid"),"946974");
    return Response.json({code:0,data:{page:{total:1},archives:[item(1)]}});
  });
  assert.equal(result.kind,"bili-series");
  assert.equal(result.heading,"B 站系列");
});
test("权限、访问限制、空列表和超时给出明确原因，均不自动重试",async()=>{
  for(const [get,message] of [[()=>Response.json({code:-403}),/访问权限/],[()=>Response.json({code:-352}),/限制/],
    [()=>page([]),/没有可用/],[()=>{throw new DOMException("","TimeoutError");},/超时/],[()=>new Response("",{status:429}),/429/]]){
    let calls=0;
    await assert.rejects(resolve(url,()=>{calls++;return get();}),message);assert.equal(calls,1);
  }
});
test("后续分页失败或循环时停止，保留可用项目并提示重新读取",async()=>{
  for(const [second,reason] of [[()=>page([item(1)],2),/未读到新的/],[()=>page([],2),/未返回/],
    [()=>Response.json({code:-412}),/限制/]]){
    let calls=0;
    const r=await resolve(url,()=>++calls===1?page([item(1)],2):second());
    assert.equal(calls,2);assert.equal(r.entries.length,1);assert.ok(r.truncated);assert.match(r.reason,reason);
  }
});
test("大合集正好 500 条和超过 500 条时分别报告完整与截断",async()=>{
  for(const total of [500,501]){
    let calls=0;
    const r=await resolve(url,()=>{
      const from=calls++*30;
      return page(Array.from({length:Math.min(30,total-from)},(_,i)=>item(from+i)),total);
    });
    assert.equal(calls,17);assert.equal(r.entries.length,500);assert.equal(r.truncated,total>500);
  }
});
