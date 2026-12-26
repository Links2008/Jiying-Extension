import test from "node:test";
import assert from "node:assert/strict";
import {identifyMedia,parsePublic,resolvePublic,listBiliParts} from "../extension/public-sources.mjs";
import "../extension/batch.js";
const {links,selectItem}=globalThis.JiyingBatch;

test("公开作品页面、嵌入链接和短链的识别边界",()=>{
  for (const [url,id] of [
    ["https://player.vimeo.com/video/12345","12345"],
    ["https://vimeo.com/channels/demo/12345","12345"],
    ["https://redd.it/abc123","abc123"],
    ["https://www.reddit.com/r/test/comments/abc123/demo","abc123"],
    ["https://dai.ly/x12345","x12345"],
    ["https://www.dailymotion.com/embed/video/x12345","x12345"],
    ["https://geo.dailymotion.com/player.html?video=x12345","x12345"]
  ]) assert.equal(identifyMedia(url)?.id,id);
  for (const url of ["https://example.com/123","https://vimeo.com.attacker.invalid/123",
    "https://user:pass@vimeo.com/123","https://www.reddit.com/r/test","https://vimeo.com/123?h=abc",
    "https://www.dailymotion.com/playlist/abc"]) assert.equal(identifyMedia(url),null);
});

test("Vimeo 多画质去重、过滤外域、拒绝不匹配编号",async()=>{
  const url="https://vimeo.com/12345", site=identifyMedia(url);
  const make = height=>({url:"https://vod.vimeocdn.com/"+height+".mp4",height});
  const data={video:{id:12345,title:"演示"},request:{files:{
    progressive:[make(720),make(1080),make(1080),{url:"https://example.com/fake.mp4",height:2160}]}}};
  const result=await resolvePublic(url,site,null,async(endpoint,options)=>{
    assert.equal(options.credentials,"omit");assert.equal(endpoint,site.endpoint);return Response.json(data);
  });
  assert.deepEqual(result.items.map(i=>i.format),["1080p","720p"]);
  data.video.id=999;
  assert.throws(()=>parsePublic(site,data),/匹配/);
  await assert.rejects(resolvePublic(url,site,null,async()=>new Response(null,{status:403})),/403/);
});
test("Reddit 跨帖保留配音，不能用无声轨替代有声视频",async()=>{
  const url="https://redd.it/abc123",site=identifyMedia(url);
  const media={has_audio:true,hls_url:"https://v.redd.it/abc/playlist.m3u8",fallback_url:"https://v.redd.it/abc/DASH_720.mp4"};
  const data=[{data:{children:[{data:{id:site.id,title:"测试",crosspost_parent_list:[{media:{reddit_video:media}}]}}]}}];
  const request=async()=>Response.json(data);
  const resolve=async()=>{throw Error("缺少音轨");};
  await assert.rejects(resolvePublic(url,site,resolve,request),/缺少音轨/);
  const result=await resolvePublic(url,site,async entry=>{
    assert.equal(entry.url,media.hls_url);
    return {items:[{source:"hls",requiresMux:true}]};
  },request);
  assert.ok(result.items[0].requiresMux);
  media.has_audio=false;
  assert.equal((await resolvePublic(url,site,resolve,request)).items[0].url,media.fallback_url);
});
test("Dailymotion 支持公开清单和直链，受保护内容给出明确提示",async()=>{
  const url="https://dai.ly/x1234",site=identifyMedia(url);
  const data={id:site.id,title:"视频",qualities:{auto:[{url:"https://www.dailymotion.com/video/master.m3u8",type:"application/x-mpegURL"}]}};
  const r=await resolvePublic(url,site,async info=>({items:[{source:"hls",url:info.url}]}),async()=>Response.json(data));
  assert.equal(r.items[0].source,"hls");
  data.qualities["720"]=[{type:"video/mp4",url:"https://proxy.dmcdn.net/v.mp4"}];
  assert.equal(parsePublic(site,data).items[0].format,"720p");
  data.drm=true;
  assert.throws(()=>parsePublic(site,data),/点播/);
});
test("B 站目录保留不同分 P、当前集和合集顺序",()=>{
  const bvid="BV1oq4y1S7T1";
  const info={bvid,title:"课程",pages:[{page:1,part:"上"},{page:2,part:"下"}],
    ugc_season:{sections:[{episodes:[{bvid},{bvid},{bvid:"BV1MP4y1m7Ci",title:"番外"},{bvid:"无效"}]}]}};
  const rows=listBiliParts(info,2).parts;
  assert.deepEqual(rows.map(r=>r.title),["P1 · 上","P2 · 下","番外"]);
  assert.deepEqual(rows.map(r=>r.current),[false,true,false]);
  const long=listBiliParts({bvid,pages:Array.from({length:501},(_,i)=>({part:"章节"+i,page:i+1}))},1);
  assert.ok(long.truncated && long.parts.length===500);
});
test("批量文案去重、规范化抖音与 B 站链接、保留直链参数",()=>{
  const input="一 https://m.bilibili.com/video/BV1oq4y1S7T1?p=1&share_source=foo\n"+
    "二 https://www.bilibili.com/video/BV1oq4y1S7T1/，https://www.bilibili.com/video/BV1oq4y1S7T1?p=2\n"+
    "三 https://www.douyin.com/?aweme_id=1234567890123456\nhttps://example.org/x.flv?t=1&v=2";
  const result=links(input);
  assert.equal(result.length,4);
  assert.match(result[1].url,/\?p=2$/);
  assert.equal(result[2].url,"https://www.douyin.com/video/1234567890123456");
  assert.equal(result[3].url,"https://example.org/x.flv?t=1&v=2");
  assert.throws(()=>links("https://pan.quark.cn/s/1234"),/网盘/);
  assert.throws(()=>links(Array.from({length:501},(_,i)=>"https://example.com/"+i).join(" ")),/500/);
});
test("批量画质遵守上限，含多个作品的页面不会静默只选第一个",()=>{
  const rows=[720,2160,1080].map(height=>({height,source:"bilibili",downloadable:true}));
  assert.equal(selectItem(rows,0).height,2160);
  assert.equal(selectItem(rows,1080).height,1080);
  assert.throws(()=>selectItem(rows,480),/画质/);
  assert.throws(()=>selectItem([{downloadable:true},{downloadable:true}],0),/多个作品/);
});
