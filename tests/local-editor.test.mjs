import {test} from "node:test";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import {normalizeBox,interpolateRegion,suggestedBox} from "../extension/region.mjs";
import {parseCaptions,readTime,showTime,writeCaptions,shiftCaptions,clipCaptions,timeline} from "../extension/captions.mjs";
const sample="\ufeff1\r\n00:00:01,250 --> 00:00:03,750\r\n第一行\r\n第二行\r\n\r\n2\r\n00:00:02,000 --> 00:00:03,000\r\n同屏文字\r\n";
test("SRT 与 WebVTT 保留毫秒与换行，不转义执行标签",()=>{
  const parsed=parseCaptions(sample);
  assert.deepEqual(parsed,[{start:1250,end:3750,text:"第一行\n第二行"},{start:2000,end:3000,text:"同屏文字"}]);
  assert.equal(showTime(readTime("02:03:04,5")),"02:03:04.500");
  const vtt="WEBVTT\n\nNOTE 说明\n\n样例\n00:01.250 --> 00:03.750 position:50%\n<i>第一行</i>\n第二行\n";
  assert.deepEqual(parseCaptions(vtt),[parsed[0]]);
  for(const ext of ["srt","vtt"])assert.deepEqual(parseCaptions(writeCaptions(parsed,ext)),parsed);
  const literal=[{start:0,end:3000,text:"<b>仅文字</b> & 2 > 1"}];
  assert.deepEqual(parseCaptions(writeCaptions(literal,"vtt")),literal);
});
test("坏字幕按条定位，限制无效时间、空行与过大输入",()=>{
  for(const t of ["01:60:00.123","12:73.001","12.2","-1:50:01","00:00:00.0001"])assert.throws(()=>readTime(t));
  assert.throws(()=>parseCaptions(sample+"\n3\n00:03.000 --> 00:02.000\n测试"),/第 3 条/);
  assert.throws(()=>parseCaptions("WEBVTT\n"),/没有找到/);
  assert.throws(()=>parseCaptions("1\n00:00.000 --> 00:01.000"),/字幕内容/);
  assert.throws(()=>parseCaptions("字".repeat(2*1024*1024+1)),/2 MB/);
});
test("重叠字幕按时间显示，半开区间，前移校验，裁剪同步切分",()=>{
  const cues=parseCaptions(sample);
  const at=timeline(cues);
  assert.deepEqual(at(1),[]);
  assert.deepEqual(at(1.25),[cues[0]]);
  assert.deepEqual(at(2),cues);
  assert.deepEqual(at(3),[cues[0]]);
  assert.deepEqual(at(3.75),[]);
  assert.throws(()=>shiftCaptions(cues,-1500),/开始之前/);
  assert.equal(shiftCaptions(cues,500)[0].start,1750);
  assert.equal(cues[0].start,1250);
  assert.deepEqual(clipCaptions(cues,{start:2.25,end:3.5}).map(t=>[t.start,t.end]),[[0,1250],[0,750]]);
  assert.throws(()=>writeCaptions(cues,"srt",{start:4,end:6}),/没有字幕/);
});
test("反向拖动、越界和四边选区归一化，保留未选择的像素",()=>{
  assert.deepEqual(normalizeBox({x:49,y:29},{x:-12,y:-6},40,30),{x:0,y:0,w:40,h:29});
  assert.throws(()=>normalizeBox({x:NaN,y:1},{x:1,y:5},5,5));
  assert.throws(()=>interpolateRegion(new Uint8ClampedArray(16),2,2,{x:0,y:0,w:2,h:2}),/保留/);
  assert.ok(suggestedBox(3840,2160).x>2500);
  for(const [x,y,w,h] of [[0,0,3,3],[4,4,4,4],[0,0,8,7],[1,0,7,8],[3,4,2,3]]){
    const img=new Uint8ClampedArray(8*8*4);
    for(let i=0;i<64;i++)img.set([21,89,135,255],4*i);
    const original=img.slice();
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)img.set([255,255,255,255],(8*j+i)*4);
    assert.deepEqual(interpolateRegion(img,8,8,{x,y,w,h}),original);
  }
});
test("浏览器本地工具无语音识别或翻译接口，引擎任务只请求媒体下载",()=>{
  for(const path of ["studio.js","studio.html","caption-editor.mjs","captions.mjs","engine.js","engine-queue.mjs"]){
    const code=readFileSync(new URL("../extension/"+path,import.meta.url),"utf8");
    assert.doesNotMatch(code,/SpeechRecognition|webkitSpeechRecognition|Whisper|字幕识别|语音识别|音频转写|翻译字幕|\btranscrib(?:e|er)\b/i);
    if(path!=="engine.js" && path!=="engine-queue.mjs")assert.doesNotMatch(code,/\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
  }
  const bridge=readFileSync(new URL("../updater/desktop.ps1",import.meta.url),"utf8");
  assert.match(bridge,/recognize=\$false; translate=\$false; burn=\$false; langs=@\(\)/);
  assert.doesNotMatch(bridge,/(?:recognize|translate|burn)\s*=\s*\$true/i);
});
