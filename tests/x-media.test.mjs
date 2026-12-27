import {test} from "node:test";
import assert from "node:assert/strict";
import {xResource,xId,isX,publicMedia,playerMedia,resolveXPage} from "../extension/x-media.mjs";
import {planRanges,connectionLimit,fetchPart,rangedDownload} from "../extension/transfer.mjs";

const id="2034578923631200000",url="https://x.com/fixture/status/"+id;
const host="https://video.twimg.com/ext_tw_video/9000/pu/";
const poster="https://pbs.twimg.com/ext_tw_video_thumb/9000/pu/img/test.jpg";
const master=host+"pl/abcdef.m3u8?tag=1";
const mp4=host+"vid/avc1/1280x720/clip.mp4?tag=1&v=2";
const tab={id:12,url};
const page={url,id,videos:[{poster,source:"blob:https://x.com/demo"}],resources:[master]};
const denied=async()=>{throw Error("403");};

test("保留大整数帖子编号，拒绝非 X 地址和伪造域名",()=>{
  for (const value of [url+"/video/2",url+"?s=20","https://twitter.com/i/web/status/"+id,
    "https://mobile.x.com/i/status/"+id,"https://www.twitter.com/test/statuses/"+id]) assert.equal(xId(value),id);
  for (const value of ["https://x.com.example.org/a/status/1","https://evil@x.com/a/status/1",
    "https://x.com:8899/a/status/1","file://x.com/a/status/1","https://twitter.com@demo.invalid/"]) {
    assert.equal(isX(value),false);
    assert.equal(xId(value),null);
  }
  assert.equal(xId("https://x.com/home"),null);
  assert.equal(xId("https://x.com/user/status/1garbage"),null);
});
test("X 资源只保留完整视频，保留原参数，忽略音频、初始化段和分片",()=>{
  assert.equal(xResource(mp4+"#playing").url,mp4);
  assert.equal(xResource(master).master,true);
  assert.equal(xResource(host+"pl/avc1/640x360/a.m3u8").master,false);
  for(const s of ["seg/avc1/part.mp4","init/avc1/header.mp4","seg/part.m4s","pl/mp4a/a.m3u8","mp4a/a.mp4","vid/thumb.jpg"]) {
    assert.equal(xResource(host+s),null);
  }
  assert.equal(xResource("https://video.twimg.com.example.org/file.mp4"),null);
  assert.equal(xResource("http://video.twimg.com/file.mp4"),null);
});
test("公开作品支持新旧信息格式、清晰度及大小估算，排除受保护或编号不符的作品",()=>{
  const record={id_str:id,text:"样例 https://t.co/example",mediaDetails:[{type:"video",media_url_https:poster,
    video_info:{duration_millis:5000,variants:[{url:mp4,bitrate:2000000},{url:mp4},{url:master}]}}]};
  const result=publicMedia(record,id);
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].format,"720p");
  assert.equal(result.items[0].estimatedSize,1250000);
  assert.equal(result.items[0].name,"样例");
  assert.equal(result.lists[0].url,master);
  assert.equal(publicMedia({id_str:id,video:{poster,variants:[{src:mp4}]}},id).items[0].url,mp4);
  assert.throws(()=>publicMedia({...record,user:{protected:true}},id));
  assert.throws(()=>publicMedia(record,"3"));
});
test("封面按媒体编号关联当前视频，不把其它帖子的片段和清单拼到本帖",()=>{
  const result=playerMedia(page,[mp4,mp4,mp4.replace("9000","9001"),host+"pl/avc1/640x360/a.m3u8"]);
  assert.deepEqual(result.items.map(x=>x.url),[mp4]);
  assert.deepEqual(result.lists.map(x=>x.url),[master]);
  const unbound=playerMedia({...page,videos:[{source:"blob:empty"}]},[mp4]);
  assert.equal(unbound.items.length+unbound.lists.length,0);
});
test("公开接口拒绝时仅解析匹配的主清单，已有可用结果时不重复发请求",async()=>{
  let reads=0,lookups=0,lists=0;
  const opts={url,tab,lookup:()=>{lookups++;return denied();},read:async()=>{reads++;return page;},
    resolveHls:async data=>{
      lists++;assert.equal(data.url,master);
      return {items:[{url:master,downloadable:true,source:"hls",requiresMux:true}]};
    }};
  const first=await resolveXPage(opts);
  assert.equal(first.scanWarning,"");
  assert.equal(first.items[0].part,1);
  const second=await resolveXPage({...opts,previous:first});
  assert.deepEqual(first.items,second.items);
  assert.deepEqual([reads,lookups,lists],[1,1,1]);
});
test("不接受跳转后遗留的其他页面结果。播放器延迟提供资源时可立即补读",async()=>{
  let n=0;
  const opts={url,tab,lookup:()=>{n++;return denied();},read:async()=>({...page,url:url+"1",resources:[mp4]})};
  const before=await resolveXPage(opts);
  assert.equal(before.items.length,0);
  const after=await resolveXPage({...opts,previous:before,read:async()=>({...page,resources:[mp4]})});
  assert.equal(after.items[0].url,mp4);
  assert.equal(n,1);
});
test("片段链接指定序号时只返回对应视频",async()=>{
  const result=await resolveXPage({url:url+"/video/2",lookup:async()=>({items:[{part:1,url:mp4},{part:2,url:mp4+"2",downloadable:true}]})});
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].part,2);
});
test("点开第二个视频时不会退回第一个，缺失条目会等播放器加载",async()=>{
  const opts={url:url+"/video/2",lookup:async()=>({items:[{part:1,url:mp4,downloadable:true}]})};
  const before=await resolveXPage(opts);
  assert.equal(before.items.length,0);
  assert.match(before.scanWarning,/第 2/);
  const after=await resolveXPage({...opts,previous:before,tab,read:async()=>({
    url,id,videos:[{part:2,source:mp4}],resources:[]
  })});
  assert.equal(after.items[0].part,2);
  assert.equal(after.items[0].url,mp4);
});
test("指定的第二个视频只有主清单时，不能被首条直链遮盖",async()=>{
  let calls=0;
  const lookup=async()=>({items:[{part:1,url:mp4,downloadable:true}],lists:[{part:2,url:master}]});
  const result=await resolveXPage({url:url+"/video/2",lookup,resolveHls:async data=>{
    calls++;
    assert.equal(data.url,master);
    return {items:[{url:master,downloadable:true,source:"hls"}]};
  }});
  assert.equal(calls,1);
  assert.equal(result.items[0].part,2);
});
test("同一条帖子更换视频序号时重新选择，缓存不能覆盖新的序号",async()=>{
  const lookup=async()=>({items:[{part:1,url:mp4,downloadable:true},{part:2,url:mp4+"2",downloadable:true}]});
  const previous=await resolveXPage({url:url+"/video/1",lookup});
  const result=await resolveXPage({url:url+"/video/2",lookup,previous});
  assert.equal(result.items[0].part,2);
});
test("批量画质上限按照 X 竖屏显示的档位计算",async()=>{
  await import("../extension/batch.js");
  const vertical={downloadable:true,source:"x",width:720,height:1280,format:"720p"};
  assert.equal(globalThis.JiyingBatch.selectItem([vertical],720),vertical);
});
const MiB=1048576;
test("按文件大小、手动设置及传输协议分配并发，限制分片缓冲",()=>{
  assert.equal(connectionLimit(undefined),8);
  assert.equal(planRanges(2*MiB,8).lanes,2);
  assert.equal(planRanges(3*MiB,8).lanes,3);
  assert.equal(planRanges(60*MiB,8,"http/1.1").lanes,6);
  assert.equal(planRanges(60*MiB,8,"h2").lanes,8);
  for(const cap of [1,2,4,8]){
    const {lanes,partSize}=planRanges(200*MiB,cap,"h3");
    assert.equal(lanes,cap);
    assert.ok(lanes*partSize<=32*MiB);
  }
});
test("来源要求长时间等待时中止此次下载，避免连续请求",async t=>{
  let count=0,wait;
  t.mock.method(globalThis,"fetch",async()=>{
    count++;
    return new Response(null,{status:429,headers:{"Retry-After":"60"}});
  });
  await assert.rejects(fetchPart("https://demo.invalid/",{limit:4,signal:new AbortController().signal,onThrottle:ms=>wait=ms}),
    {rateLimited:true});
  assert.equal(wait,60000);
  assert.equal(count,1);
});
test("短暂限流后减少并发，重试保留文件完整性和准确进度",async t=>{
  const size=4*MiB,source=Buffer.alloc(size),output=Buffer.alloc(size);
  for(let i=0;i<size;i++) source[i]=(i^(i>>18))%253;
  let count=0,report,complete=false;
  t.mock.method(globalThis,"fetch",async(_,opts)=>{
    if(++count===1) return new Response(null,{status:429,headers:{"Retry-After":"1"}});
    const [a,b]=opts.headers.Range.slice(6).split("-").map(Number);
    return new Response(source.subarray(a,b+1),{status:206,headers:{etag:'"ok"',"content-range":"bytes "+a+"-"+b+"/"+size}});
  });
  const file={createWritable:async()=>({async write({position,data}){output.set(data,position);},
    async close(){complete=true;},async abort(){assert.fail("不应放弃已完成文件");}}),getFile:async()=>({size})};
  const range={size,tag:{name:"etag",value:'"ok"'},resolvedUrl:""};
  await rangedDownload(file,"",range,8,new AbortController().signal,(...values)=>{report=values;});
  assert.deepEqual(report,[size,size,2]);
  assert.ok(complete);
  assert.equal(count,5);
  assert.ok(source.equals(output));
});
