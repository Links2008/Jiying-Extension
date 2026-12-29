/* Windows 版独立解析引擎，在临时目录中读写设置，只访问本机生成的测试样片。 */
const {setup,client}=require("./native-components.cjs");
const {execFileSync}=require("node:child_process");
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
function serve(directory){
  const sample=path.join(directory,"sample.mp4");
  execFileSync(process.env.FFMPEG,["-loglevel","error","-f","lavfi","-i","testsrc2=size=320x180:rate=20:duration=8",
    "-f","lavfi","-i","anullsrc=channel_layout=stereo:sample_rate=48000","-t","8","-c:v","libx264","-preset","ultrafast","-pix_fmt","yuv420p","-c:a","aac","-movflags","+faststart",sample],{windowsHide:true});
  const bytes=fs.readFileSync(sample);
  return http.createServer((req,res)=>{
    const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/i);
    const begin=Number(range?.[1]||0),end=Math.min(bytes.length-1,Number(range?.[2]||bytes.length-1));
    if(!req.url.startsWith("/sample")){res.writeHead(404);return res.end();}
    if(begin>end){res.writeHead(416);return res.end();}
    const headers={"Content-Type":"video/mp4","Content-Length":end-begin+1,"Accept-Ranges":"bytes"};
    if(range)headers["Content-Range"]="bytes "+begin+"-"+end+"/"+bytes.length;
    res.writeHead(range?206:200,headers);
    res.end(req.method==="HEAD"?undefined:bytes.subarray(begin,end+1));
  });
}
module.exports={serve};
async function run(){
  const fixture=setup("native-media-");
  console.log("隔离目录",fixture.directory);
  const server=serve(fixture.directory);
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const url="http://127.0.0.1:"+server.address().port+"/sample.mp4";
  const {call,close}=client(fixture,"engine");
  try {
    await assert.rejects(call("probe",{url:"file:///local"}),/网址/);
    const state=await call("status");
    console.log("收到隔离引擎状态",state.settings,state.tool);
    assert.deepEqual(state.tasks,[]);
    await assert.rejects(call("reveal",{id:"../config"}),/编号/);
    await assert.rejects(call("start",{key:"invalid"}),/过期/);
    await assert.rejects(call("settings",{parallel:5,fragments:2,proxy:"system"}),/下载参数/);
    const saved=await call("settings",{parallel:2,fragments:4,proxy:"direct",aria:false});
    assert.deepEqual(saved.settings,{parallel:2,fragments:4,proxy:"direct",aria:false});
    assert.ok(fs.existsSync(path.join(fixture.helper,"components/media/VideoSubtitler/config.yaml")));
    // 在测试副本之外，还要防止回归成语音识别、翻译或桌面端烧录任务。
    const component=fs.readFileSync(path.join(fixture.helper,"desktop.ps1"),"utf8");
    assert.match(component,/recognize=\$false; translate=\$false; burn=\$false; langs=@\(\)/);
    const item=await call("probe",{url});
    assert.ok(!("probe_id" in item) && !("token" in item));
    console.log("真实桌面组件探测样片",item.engine,item.duration,item.format.length,item.audio.length);
    const input={key:item.key,format:item.format[0].id,clip:{start:1,end:4}};
    await assert.rejects(call("start",{...input,format:"unknown"}),/画质/);
    await assert.rejects(call("start",{...input,clip:{start:1,end:0}}),/时间/);
    const {id}=await call("start",input);
    await assert.rejects(call("start",input),/过期/);
    let next;
    for(let i=0;i<120;i++){
      const snapshot=await call("status");
      next=snapshot.tasks.find(t=>t.id===id);
      if(i===0 || i===9)console.log("匹配任务",id,snapshot.tasks.map(t=>[t.id,t.status]));
      if(next && !["running","queued"].includes(next.status))break;
      await new Promise(r=>setTimeout(r,500));
    }
    assert.equal(next?.status,"completed");
    const root=path.join(fixture.helper,"Downloads","即影","桌面引擎");
    const files=fs.readdirSync(root,{recursive:true}).filter(n=>/\.(?:mp4|mkv)$/i.test(n));
    assert.equal(files.length,1);
    assert.equal(next.bytes,fs.statSync(path.join(root,files[0])).size);
    assert.equal(next.format,path.extname(files[0]).slice(1).toUpperCase());
    assert.equal(next.progress,100);
    assert.ok(!JSON.stringify(next).includes("Downloads"));
    const info=JSON.parse(execFileSync(process.env.FFPROBE,["-v","error","-show_entries","stream=codec_type,width,height:format=duration","-of","json",path.join(root,files[0])],{windowsHide:true}));
    assert.ok(Math.abs(Number(info.format.duration)-3)<0.3);
    assert.equal(info.streams.some(s=>s.height===180),true);
    assert.equal(info.streams.some(s=>s.codec_type==="audio"),true);
    await assert.rejects(call("clear",{id}),/确认/);
    assert.equal((await call("clear",{id,confirmed:true})).tasks.length,0);
    assert.ok(fs.existsSync(path.join(root,files[0])));
    console.log("通过 真实解析引擎设置、画质与时间校验、下载并截取 1–4 秒、音画验证、清理记录保留文件",info.format.duration);
  } finally{server.closeAllConnections();server.close();await close();}
}
if(require.main===module)run().catch(e=>{console.error(e.stack?.slice(0,950));process.exitCode=1;});
