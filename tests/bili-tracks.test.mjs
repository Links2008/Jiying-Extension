import test from "node:test";
import assert from "node:assert/strict";
import {biliSources,downloadBiliTrack,sameBiliTrack} from "../extension/bili-tracks.mjs";

const video="https://upos-a.bilivideo.com/001/19100001-1-30120.m4s";
const audio=video.replace("30120","30280");
const backup=video.replace("upos-a","upos-b");
const pair={video,audio,mirrors:{video:[backup]}};

function fixture(t,fetcher,tracks=pair) {
  const calls=[],abort=new AbortController();
  const stats={closed:0,discarded:0};
  let saved=Buffer.alloc(0);
  const file={
    async createWritable() {
      const blocks=[];
      return {
        async write(chunk){blocks.push(Buffer.from(chunk));},
        async close(){saved=Buffer.concat(blocks);stats.closed++;},
        async abort(){stats.discarded++;}
      };
    },
    async getFile(){return {size:saved.length,data:saved};}
  };
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    calls.push({url,...options});
    return fetcher(url,options,abort,calls.length);
  });
  return {calls,stats,run:()=>downloadBiliTrack({file,pair:tracks,key:"video",signal:abort.signal,report:async()=>{}})};
}
function part(body,start,total,extra={}) {
  return new Response(body,{status:206,headers:{
    "Content-Length":String(body.length),"Content-Range":"bytes "+start+"-"+(start+body.length-1)+"/"+total,...extra
  }});
}

test("B 站候选按同一轨道筛选、去重并优先选常规线路",()=>{
  const slow=video.replace("upos-a.bilivideo.com","p.mcdn.bilivideo.cn:4483");
  assert.deepEqual(biliSources(slow,[backup,slow,audio,video.replace("19100001","9"),
    video.replace("https:","http:"),video.replace(".com/",".com.example.org/"),video.replace("//","//x@"),backup]),[backup,slow]);
});
test("B 站旧任务只认同分集同分辨率，不能把别集音轨或低清视频换进来",()=>{
  const old={width:3840,height:2160,parameters:{pair,duration:1059}};
  const next={source:"bilibili",width:3840,height:2160,pair:{video:backup,audio},duration:1058.5};
  assert.ok(sameBiliTrack(old,next));
  for(const change of [{height:1080},{width:1920},{duration:706},{cid:"12345678"},
    {pair:{video,audio:audio.replace("19100001","12345678")}},
    {pair:{video:video.replace("19100001","12345678"),audio}}]){
    assert.equal(sameBiliTrack(old,{...next,...change}),false);
  }
  assert.equal(sameBiliTrack({},next),false);
});
test("没有版本标记时逐段核对重叠字节，跨写入缓冲区后字节仍一致",async t=>{
  const data=Buffer.alloc(1123456);
  for(let i=0;i<data.length;i++)data[i]=i%251;
  const f=fixture(t,(_,options)=>{
    const start=Number(options.headers.Range.slice(6,-1));
    return part(data.subarray(start,start+8192),start,data.length);
  },{video});
  assert.deepEqual((await f.run()).data,data);
  assert.equal(f.calls[1].headers.Range,"bytes=4096-");
  assert.equal(f.stats.closed,1);
});
test("来源提前断开时丢弃已经写入的部分，备用地址从零开始",async t=>{
  const expected=Buffer.from([5,3,1]);
  const f=fixture(t,url=>url===video?new Response(Buffer.alloc(1048576),{headers:{"Content-Length":"1048580"}}):new Response(expected));
  assert.deepEqual((await f.run()).data,expected);
  assert.deepEqual(f.stats,{closed:1,discarded:1});
  assert.equal(f.calls[1].url,backup);
  assert.equal(f.calls[1].headers.Range,"bytes=0-");
  assert.ok(f.calls.every(c=>c.credentials==="omit"));
});
for(const [kind,get,message] of [
  ["分段错位",()=>part(Buffer.alloc(4),1,5),/起止位置/],
  ["版本变化",n=>part(Buffer.alloc(4),(n-1)*4,8,{etag:'"ver'+n+'"'}),/版本或总长度/],
  ["数据不符",n=>part(Buffer.alloc(4,n),(n-1)*2,8),/内容不一致/],
  ["服务端错误页",()=>new Response("<html>"),/未返回媒体/],
  ["缺少区间",()=>new Response(new Uint8Array(5),{status:206}),/字节范围/]
]){
  test("B 站拒绝错误数据且不保存残缺文件 · "+kind,async t=>{
    const f=fixture(t,(_u,_o,_a,n)=>get(n),{video});
    await assert.rejects(f.run(),message);
    assert.deepEqual(f.stats,{closed:0,discarded:1});
  });
}
test("B 站限流时不再尝试其他线路",async t=>{
  const f=fixture(t,()=>new Response(null,{status:429}));
  await assert.rejects(f.run(),/限流/);
  assert.equal(f.calls.length,1);
  assert.equal(f.stats.closed,0);
});
test("B 站传输取消时立即退出，不会重新开始",async t=>{
  const f=fixture(t,(_u,_o,abort)=>{abort.abort();return new Response(new Uint8Array(8));});
  await assert.rejects(f.run(),{name:"AbortError"});
  assert.equal(f.calls.length,1);
  assert.deepEqual(f.stats,{closed:0,discarded:1});
});
