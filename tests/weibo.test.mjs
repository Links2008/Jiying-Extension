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
