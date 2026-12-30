import test from "node:test";
import assert from "node:assert/strict";
import "../extension/weibo.js";
import "../extension/batch.js";
import {readObject} from "../extension/page-data.mjs";

const {parse,fromPost,fromTv,resolve}=globalThis.JiyingWeibo;
const id="5352479323588068",bid="Rm1e4f3q4",uid="2459025125",oid="1034:5350770048958484";
const post=parse("https://weibo.com/"+uid+"/"+bid);
const tv=parse("https://weibo.com/tv/show/"+oid);
const mp4=n=>"https://f.video.weibocdn.com/test/"+n+".mp4?key=test&quality="+n;
const info={object_id:oid,type:"video",page_pic:{url:"//wx1.sinaimg.cn/cover.jpg"},media_info:{duration:85,
  video_title:"测试视频",playback_list:[{play_info:{url:mp4(720),quality_label:"720p",mime:"video/mp4",
    width:864,height:486,audio_codecs:"mp4a.40.5",size:8820}}]}};
const status={idstr:id,mblogid:bid,user:{idstr:uid},page_info:info};

test("微博正文、手机详情、搜索详情、视频号与短链识别和去重",()=>{
  assert.equal(parse("https://weibo.com/2/detail/"+id).id,id);
  assert.equal(parse("https://m.weibo.cn/status/"+bid+"?from=page").id,bid);
  assert.equal(parse("https://weibo.cn/comment/"+bid).id,bid);
  assert.deepEqual(parse("https://video.weibo.com/show?fid="+encodeURIComponent(oid)),tv);
  assert.deepEqual(parse("https://weibo.com/tv/show/"+encodeURIComponent(oid)+"/?abc=1"),tv);
  assert.equal(parse("http://t.cn/Abcd123").short,true);
  assert.equal(JiyingBatch.links("https://m.weibo.cn/status/"+id+" https://weibo.com/2/detail/"+id).length,1);
  for(const u of ["https://user@weibo.com/1/"+id,"https://weibo.com:8042/status/"+bid,
      "https://weibo.com.invalid/tv/show/"+oid,"https://weibo.com/tv/show/not-an-object",
      "https://video.weibo.com/show?fid=1034:%2Ftest","https://weibo.com/"+uid])assert.equal(parse(u),null);
});
test("桌面微博只保留完整 MP4，保留真实尺寸和站点画质，滤掉音频、缩略图、字幕和重复地址",()=>{
  const p=structuredClone(status),m=p.page_info.media_info;
  m.playback_list.push(...[
    {url:mp4(1),mime:"audio/mp4"},{url:mp4(2),mime:"application/x-subrip"},
    {url:mp4(3),mime:"image/jpeg"},{url:mp4(4),audio_codecs:"none"},
    {url:mp4(5).replace("weibocdn.com","weibocdn.com.other.org")},
    {url:"https://other.org@f.video.weibocdn.com/a.mp4"},{url:"https://wx1.sinaimg.cn/a.jpg"},
    {url:mp4(1080),quality_label:"1080P"}
  ].map(play_info=>({play_info})));
  m.stream_url=mp4(720)+"&again=1";m.mp4_hd_url=mp4(4);
  const out=fromPost(post,p);
  assert.deepEqual(out.items.map(i=>i.format),["1080p","720p"]);
  assert.equal(out.items[1].height,486);assert.equal(out.items[1].size,8820);
  assert.equal(out.poster,"https://wx1.sinaimg.cn/cover.jpg");
  assert.ok(out.items.every(i=>i.videoId===oid && i.source==="weibo" && i.requiresMux));
});
test("手机微博、转发正文与直接画质映射，拒绝混入推荐流",()=>{
  const outer={idstr:id,bid,related:[status]};
  assert.equal(fromPost(post,outer),null);
  const content={idstr:"8888888",text:"测试",page_info:{type:"video",urls:{mp4_1080p_mp4:mp4(1080)}}};
  const row=fromPost(post,{data:{...outer,retweeted_status:content}});
  assert.equal(row.title,"测试");assert.equal(row.items[0].format,"1080p");
  assert.throws(()=>fromPost(post,{...status,mblogid:"other"}),/编号不符/);
  assert.throws(()=>fromPost(post,{...status,user:{id:99999}}),/编号不符/);
  assert.throws(()=>fromPost(post,{...status,page_info:{media_info:{is_drm:true}}}),/不可下载/);
});
test("微博 TV 播放器可独立返回资源，编号错配则拒绝，不依赖再次跳转微博",async()=>{
  const data={Component_Play_Playinfo:{oid,mid:id,title:"<b>测试</b>",duration_time:1.2,
    urls:{"高清 720P":mp4(720),"标清 480P":mp4(480),"低清":"https://evil.example/v.mp4"}}};
  const out=await resolve(tv,readObject,(url,opt)=>{
    assert.equal(url,"https://weibo.com/tv/api/component?page=/tv/show/"+oid);
    assert.equal(opt.method,"POST");assert.deepEqual(JSON.parse(opt.body.get("data")),{Component_Play_Playinfo:{oid}});
    return Response.json({data});
  });
  assert.equal(out.title,"测试");assert.deepEqual(out.items.map(i=>i.format),["720p","480p"]);
  data.Component_Play_Playinfo.oid="1034:555555";
  assert.throws(()=>fromTv(tv,{data}),/编号不符/);
});
test("微博公开详情的移动端回退和已返回的正文数据，不执行网页脚本",async()=>{
  const r=await resolve(post,readObject,url=>url.includes("/status/") ?
    new Response("<script>var $render_data = "+JSON.stringify([{status}])+"; throw Error()</script>"):
    new Response("",{status:403}));
  assert.equal(r.items[0].url,mp4(720));
  const d=await resolve(post,readObject,u=>u.includes("m.weibo.cn")?Response.json({data:status}):new Response("未登录"));
  assert.equal(d.items[0].videoId,oid);
});
test("微博拒绝无权限、限流和循环跳转，不使用别的作品",async()=>{
  let count=0;
  await assert.rejects(resolve(tv,readObject,url=>{
    count++;
    return url.includes("/tv/api/")?Response.json({data:{Component_Play_Playinfo:{oid,mid:id}}}):
      Response.json({...status,page_info:{...info,object_id:"1034:543210"}});}),/编号不符/);
  assert.equal(count,2);
  await assert.rejects(resolve(post,readObject,()=>new Response("登录",{status:403})),/打开原微博/);
  count=0;
  await assert.rejects(resolve(post,readObject,()=>{count++;return new Response("",{status:429});}),/频繁/);
  assert.equal(count,1);
});

test("首次粘贴微博正文遇到访客跳转时，只重试一次并选择 1080p，保留单条与批量限高",async()=>{
  const target=parse(post.url+"?from=feed#comment");
  const full=structuredClone(status);
  full.page_info.media_info.playback_list=[480,1080,720].map(h=>({play_info:{
    url:mp4(h),quality_label:h+"p",height:h,width:h===480?852:h*16/9,mime:"video/mp4",audio_codecs:"aac"}}));
  let calls=0,visits=0;
  const out=await resolve(target,readObject,(u,opt)=>{
    assert.ok(u.startsWith("https://weibo.com/ajax/statuses/show?"));
    assert.equal(opt.redirect,"manual");
    return ++calls===1 ? {type:"opaqueredirect"} : Response.json(full);
  },async link=>{assert.deepEqual(link,post);visits++;return true;});
  assert.equal(calls,2);assert.equal(visits,1);
  assert.deepEqual(out.items.map(i=>i.format),["1080p","720p","480p"]);
  assert.equal(JiyingBatch.selectItem(out.items,0).url,mp4(1080));
  assert.equal(JiyingBatch.selectItem(out.items,720).url,mp4(720));
});

test("访客跳转未完成时使用手机版真实尺寸，地址和签名不改写",async()=>{
  let count=0,visits=0;
  const sd=mp4(480)+"&template=852x480.25.0";
  const mobile={...status,page_info:{object_id:oid,urls:{
    mp4_720p_mp4:mp4(720)+"&template=1280x720.25.0",mp4_hd_mp4:sd},media_info:{stream_url:sd}}};
  const out=await resolve(post,readObject,u=>{
    count++;
    return u.includes("m.weibo.cn") ? Response.json({data:mobile}) : {type:"opaqueredirect"};
  },async()=>{visits++;return true;});
  assert.equal(visits,1);assert.equal(count,3);
  assert.deepEqual(out.items.map(i=>[i.format,i.width,i.height]),[["720p",1280,720],["480p",852,480]]);
  assert.equal(out.items[1].url,sd);
});

test("正文仅 480p 时补查相同视频号，不重复低档，也不覆盖原作品地址",async()=>{
  const low={...status,page_info:{object_id:oid,media_info:{playback_list:[{play_info:{
    url:mp4(480),width:852,height:480,quality_label:"480p"}}]}}};
  const result=await resolve(post,readObject,url=>url.includes("/tv/api/")?
    Response.json({data:{Component_Play_Playinfo:{oid,urls:{"超清 1080p":mp4(1080),"标清 480p":mp4(480)}}}}):
    Response.json(low));
  assert.deepEqual(result.items.map(i=>i.format),["1080p","480p"]);
  assert.ok(result.items.every(i=>i.videoId===oid&&i.pageUrl===post.url));
  const fallback=await resolve(post,readObject,url=>url.includes("/tv/api/")?
    new Response("",{status:503}):Response.json(low));
  assert.equal(fallback.items[0].url,mp4(480));
});

test("微博不为访问拒绝、限流或受保护内容打开访客页",async()=>{
  for(const reply of [()=>new Response("",{status:403}),()=>new Response("",{status:429}),
    ()=>Response.json({...status,page_info:{...info,media_info:{is_drm:true}}})]){
    let visits=0;
    await assert.rejects(resolve(post,readObject,reply,async()=>{visits++;return true;}));
    assert.equal(visits,0);
  }
});

test("微博手机详情在新资料中使用桌面正文访客页，并发合并且用完即移除",async()=>{
  const {runInNewContext}=await import("node:vm");
  const {readFileSync}=await import("node:fs");
  const frames=[];
  let receive,removed=0;
  const runtime={id:"fixture",onMessage:{addListener:handler=>{receive=handler;}}};
  const document={createElement(tag){assert.equal(tag,"iframe");return {remove(){removed++;}};},
    body:{appendChild(frame){frames.push(frame);}}};
  runInNewContext(readFileSync(new URL("../extension/weibo-visit.js",import.meta.url),"utf8"),
    {chrome:{runtime},document,setTimeout,clearTimeout});
  const message={target:"weibo-visitor",action:"weibo-visit",data:parse("https://m.weibo.cn/detail/"+id)};
  assert.equal(receive(message,{id:"external"},()=>assert.fail()),false);
  const send=payload=>new Promise(resolve=>assert.equal(receive(payload,{id:runtime.id},r=>resolve(r.data)),true));
  assert.equal(await send({...message,data:{type:"post",id:"../other"}}),false);
  const pair=[send(message),send(message)];
  assert.equal(frames.length,1);
  assert.equal(frames[0].src,"https://weibo.com/detail/"+id);
  assert.equal(frames[0].hidden,true);
  frames[0].onload();frames[0].onload();
  assert.deepEqual(await Promise.all(pair),[true,true]);
  assert.equal(removed,1);
  assert.equal(await send(message),false);
  assert.equal(frames.length,1);
});

test("微博单条封面优先使用原站大图，任务列表继续用小图，忽略外站大图",()=>{
  const full=structuredClone(status);
  const big={url:"https://wx1.sinaimg.cn/orj1080/cover.jpg"};
  full.page_info.media_info.big_pic_info={pic_big:big};
  const result=fromPost(post,full);
  assert.equal(result.posterLarge,big.url);
  assert.equal(result.items[0].poster,"https://wx1.sinaimg.cn/cover.jpg");
  big.url="https://wx1.sinaimg.cn.invalid/picture";
  assert.equal(fromPost(post,full).posterLarge,undefined);
});
