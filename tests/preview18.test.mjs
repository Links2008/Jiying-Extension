import test from "node:test";
import assert from "node:assert/strict";
import {parseShort,shortSite,resolveShort} from "../extension/video-sites.mjs";
import {playlistId,resolvePlaylist,parseRows} from "../extension/playlist.mjs";
import "../extension/batch.js";
import "../extension/clip.js";
const clip=globalThis.JiyingClip;
const ks="https://www.kuaishou.com/short-video/3xtest008";
const xg="https://www.ixigua.com/7388888999999999999";
const yt="https://www.youtube.com/playlist?list=PL_test123";
const ksFile="https://sample.kwaicdn.com/video.mp4";
const xgFile="https://vod.toutiaovod.com/movie.mp4";
const html=data=>"<script>window.__APOLLO_STATE__="+JSON.stringify(data)+";</script>";
const single=(url,body)=>parseShort(shortSite(url),{html:body});

test("快手和西瓜视频详情页、短链及域名边界",()=>{
  for(const url of [ks,"https://v.m.chenzhongtech.com/fw/photo/3xtest008","https://c.kuaishou.com/fw/photo/3xtest008"])
    assert.equal(shortSite(url)?.id,"3xtest008");
  for(const url of [xg,"https://www.toutiao.com/video/7388888999999999999/","https://m.ixigua.com/video/7388888999999999999"])
    assert.equal(shortSite(url).id,"7388888999999999999");
  for(const url of ["https://v.kuaishou.com/3aaa11","https://v.ixigua.com/xx111x/","https://www.kuaishou.com/f/ABCdef"])
    assert.ok(shortSite(url).short);
  for(const url of [ks.replace("com","com.bad.org"),ks.replace("www.","a@"),ks.replace("short-video","profile"),"https://live.kuaishou.com/u/abc","https://ixigua.com/home/123"])
    assert.equal(shortSite(url),null);
});

test("快手匹配当前作品、多画质、独立音画和去重，过滤推荐与外域",()=>{
  const data={defaultClient:{photo:{id:"3xtest008",caption:'测试 "} 作品',duration:12500,
    mainMvUrls:[{url:ksFile},{url:ksFile},{url:"https://kwaicdn.com.fake.org/abc"}],height:360,
    videoResource:{h264:{adaptationSet:[{mimeType:"video/mp4",representation:[{url:ksFile+"?high",height:720}]},
      {mimeType:"audio/mp4",representation:[{url:ksFile+".m4a"}]}]}}},
    recommendList:[{photo:{id:"3xtest002",playUrl:ksFile+"?bad"}}]}};
  const result=single(ks,html(data));
  assert.equal(result.items.length,2);
  assert.equal(result.items[0].height,720);
  assert.equal(result.items[0].duration,12.5);
  assert.equal(result.items[0].pair.audio,ksFile+".m4a");
  assert.equal(result.items[1].url,ksFile);
  assert.equal(result.title,data.defaultClient.photo.caption);
  data.defaultClient.photo.id="3xwrong123";
  assert.throws(()=>single(ks,html(data)),/编号不符/);
});

test("西瓜视频读取长整数编号、清晰度、备用地址及页面内嵌结构",()=>{
  const page='<script>window._SSR_HYDRATED_DATA = {"anyVideo":{"gidInformation":{"packerData":{"groupId":7388888999999999999,"title":"教学","aux":undefined,"video":{"videoResource":{"normal":{"video_list":{"video_1":{"main_url":"bad","backup_url_1":"'+btoa(xgFile)+'","vheight":720},"video_2":{"main_url":"'+btoa(xgFile+"?hd")+'","definition":"1080p"}}}}}}}}}</script>';
  const result=single(xg,page);
  assert.equal(result.title,"教学");
  assert.deepEqual(result.items.map(v=>v.url),[xgFile+"?hd",xgFile]);
  assert.equal(result.items[0].height,1080);
  assert.throws(()=>single(xg,page.replace("7388888999999999999","7388888999999999998")),/编号不符/);
  const render=encodeURIComponent(JSON.stringify({videoInfo:{title:"演示",play_addr:{url_list:[xgFile]}}}));
  assert.equal(single(xg,'<script id="RENDER_DATA">'+render+"</script>").items[0].url,xgFile);
});

test("西瓜分轨要求可用音轨，保留选中视频与音频配对",()=>{
  const dash={dynamic_video_list:[{main_url:btoa(xgFile),vheight:1080}],dynamic_audio_list:[]};
  const page=()=>single(xg,html({videoInfo:{videoResource:{dash}}}));
  assert.equal(page().items.length,0);
  dash.dynamic_audio_list.push({main_url:btoa(xgFile+".m4a"),bitrate:128000});
  assert.deepEqual(page().items[0].pair,{video:xgFile,audio:xgFile+".m4a"});
});

test("短链跳转、公开播放器回退、清单和付费或加密资源边界",async()=>{
  const post=await resolveShort("https://v.kuaishou.com/3xxaaa",null,async()=>({url:ks,html:html({photo:{id:"3xtest008",playUrl:ksFile}})}));
  assert.equal(post.pageUrl,ks);
  await assert.rejects(resolveShort(ks,null,async()=>({url:xg,html:""})),/跳转/);
  const fallback=await resolveShort(xg,null,async()=>{throw Error();},async()=>({url:xg,media:{url:xgFile,height:540}}));
  assert.equal(fallback.items[0].height,540);
  const hls=await resolveShort(xg,async({url})=>({items:[{url,source:"hls"}]}),async()=>({url:xg,html:'<meta property="og:video" content="https://vod.ixigua.com/demo.m3u8">'}));
  assert.equal(hls.items[0].source,"hls");
  assert.throws(()=>single(ks,html({photo:{isPrivate:true,playUrl:ksFile}})),/公开下载/);
  assert.throws(()=>single(xg,html({videoInfo:{drm:true,playUrl:xgFile}})),/公开下载/);
  assert.equal(single(ks,html({photo:{playUrl:"https://not-kwaicdn.com/file.mp4"}})).items.length,0);
  assert.equal(single(ks,html({photo:{playUrl:"blob:https://www.kuaishou.com/id"}})).items.length,0);
});

const classic=(videoId,title,isPlayable=true)=>({playlistVideoRenderer:{videoId,isPlayable,title:{runs:[{text:title}]}}});
const modern=(videoId,id)=>({lockupViewModel:{contentId:videoId,contentType:"LOCKUP_CONTENT_TYPE_VIDEO",
  metadata:{lockupMetadataViewModel:{title:{content:"新结构"}}},
  rendererContext:{commandContext:{onTap:{innertubeCommand:{watchEndpoint:{videoId,playlistId:id}}}}}}});
const first=items=>({metadata:{playlistMetadataRenderer:{title:"教学列表"}},contents:{twoColumnBrowseResultsRenderer:{tabs:[
  {tabRenderer:{content:{sectionListRenderer:{contents:[{itemSectionRenderer:{contents:items}}]}}}}]}}});
const body=data=>'{"INNERTUBE_CLIENT_VERSION":"2.20261222.01"}<script>var ytInitialData = '+JSON.stringify(data)+';</script>';

test("播放列表识别单视频携带的列表信息，排除账号专属链接和仿冒域名",async()=>{
  for(const link of [yt,"https://youtu.be/ABCDEFGHIJK?list=PL_test123","https://m.youtube.com/watch?v=abcdef12345&list=PL_test123"]){
    assert.equal(playlistId(link),"PL_test123");
    assert.equal(globalThis.JiyingBatch.playlistLink(link),link);
  }
  assert.equal(playlistId(yt.replace(".com",".com.example")),"");
  assert.equal(playlistId(yt.replace("PL_test123","a%26b")),"");
  assert.equal(globalThis.JiyingBatch.playlistLink(yt+" "+ks),"");
  await assert.rejects(resolvePlaylist(yt.replace("PL_test123","WL")),/私人列表/);
});

test("YouTube 新旧列表按顺序跨页去重，过滤私享和推荐，默认不选",async()=>{
  const id="PL_test123";
  const start=first([{playlistVideoListRenderer:{contents:[classic("11111111111","第一课"),classic("22222222222","[Private video]",false),
    {continuationItemRenderer:{continuationEndpoint:{continuationCommand:{token:"next"}}}}]}}]);
  const result=await resolvePlaylist(yt,async (url,options)=>{
    if (!options) return {url,html:body(start)};
    assert.equal(JSON.parse(options.body).continuation,"next");
    return {url,html:JSON.stringify({onResponseReceivedActions:[{appendContinuationItemsAction:{continuationItems:[
      classic("11111111111","重复"),modern("33333333333",id),modern("44444444444","other")]}}]})};
  });
  assert.deepEqual(result.entries.map(x=>x.title),["第一课","新结构"]);
  assert.ok(result.entries.every(x=>!x.current));
  assert.equal(result.skipped,2);
  assert.equal(result.truncated,false);
  const now=parseRows(first([modern("55555555555",id),{continuationItemViewModel:{continuationCommand:{innertubeCommand:{continuationCommand:{token:"second"}}}}}]),id);
  assert.equal(now.next,"second");
  assert.equal(now.entries.length,1);
});

test("列表分页失败不丢前页，超过 500 条时明确提示",async()=>{
  const data=first([classic("11111111111","第一课"),{continuationItemRenderer:{continuationEndpoint:{continuationCommand:{token:"next"}}}}]);
  const partial=await resolvePlaylist(yt,async(url,options)=>{if (options) throw Error();return {url,html:body(data)};});
  assert.equal(partial.truncated,true);
  assert.equal(partial.entries.length,1);
  const expanded=await resolvePlaylist(yt,async(url,options)=>{if (options) throw Error();return {url,html:body(data)};},
    async()=>[{video:"11111111111",name:"第一课"},{video:"22222222222",name:"第二课"},{video:"22222222222",name:"重复"}]);
  assert.equal(expanded.entries.length,2);
  assert.equal(expanded.fromPage,1);
  assert.equal(expanded.truncated,true);
  const large=first(Array.from({length:501},(_,i)=>classic(String(i).padStart(11,"0"),"示例"+i)));
  const limit=await resolvePlaylist(yt,async url=>({url,html:body(large)}));
  assert.equal(limit.entries.length,500);
  assert.ok(limit.truncated);
  await assert.rejects(resolvePlaylist(yt,async url=>({url,html:body(first([]))})),/公开视频/);
});

test("截取输入、时间边界、文件名和音频模式互斥",()=>{
  assert.equal(clip.seconds("01:02:03.125"),3723.125);
  assert.equal(clip.clock(3723.125),"01:02:03.125");
  assert.equal(clip.seconds("65:10.25"),3910.25);
  for (const raw of ["00:60","-1","1e2","0.1234","1:02:60","","00::11",Infinity,null])
    assert.throws(()=>clip.seconds(raw));
  assert.deepEqual(clip.validate({start:"01.25",end:"0:03.75"},5),{start:1.25,end:3.75});
  assert.throws(()=>clip.validate({start:2,end:2},5));
  assert.throws(()=>clip.validate({start:2,end:3},2.99));
  assert.equal(clip.name("视频.mp4",{start:1.5,end:3}),"视频 [00-01.5-00-03]");
  assert.equal(clip.state({downloadable:true,audioOnly:true},{start:1,end:2}).available,undefined);
});
