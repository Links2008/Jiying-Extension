import {Input, BlobSource, ALL_FORMATS, Conversion, Output, Mp4OutputFormat, StreamTarget} from "mediabunny";

// 非关键帧起点需要解码和重编码。只在用户勾选截取时加载处理模块。
export async function cut(file, folder, range, signal, report, expectedHeight) {
  const open=blob=>new Input({source:new BlobSource(blob),formats:ALL_FORMATS});
  const input=open(file);
  let output, writer, conversion, check;
  const stop=()=>{conversion?.cancel().catch(()=>{});};
  try {
    signal.throwIfAborted();
    await report("render","正在检查截取范围",{progress:0});
    const video=await input.getPrimaryVideoTrack(), audio=await input.getPrimaryAudioTrack();
    if (!video) throw Error("未找到可截取的视频轨道。");
    const height=await video.getDisplayHeight(),width=await video.getDisplayWidth();
    if (expectedHeight && height!==expectedHeight) throw Error("原视频尺寸与所选画质不符，请重新解析。");
    const origin=Math.max(0,await input.getFirstTimestamp([video]));
    const duration=await input.computeDuration([video])-origin;
    if (!Number.isFinite(duration) || duration<=0) throw Error("无法读取视频时长，请改用完整下载。");
    if (range.start>=duration || range.end>duration+0.1)
      throw Error("截取范围超过实际视频时长 "+duration.toFixed(2)+" 秒，请调整时间。");
    const trim={start:origin+range.start,end:origin+Math.min(range.end,duration)};
    signal.throwIfAborted();
    const handle=await folder.getFileHandle("clip.mp4",{create:true});
    writer=await handle.createWritable();
    output=new Output({format:new Mp4OutputFormat({fastStart:false}),
      target:new StreamTarget(writer,{chunked:true,chunkSize:2*1024*1024})});
    conversion=await Conversion.init({input,output,trim,video:{codec:"avc",forceTranscode:true},showWarnings:false});
    if (!conversion.isValid || conversion.discardedTracks.some(x=>x.track===video || x.track===audio))
      throw Error("当前浏览器无法处理这段视频的编码，请切换画质或下载完整视频。");
    let last=0;
    conversion.onProgress=value=>{
      if (Date.now()-last<350 || signal.aborted) return;
      last=Date.now();
      report("render","正在截取视频片段",{progress:value}).catch(()=>{});
    };
    signal.throwIfAborted();
    signal.addEventListener("abort",stop,{once:true});
    await conversion.execute();
    signal.throwIfAborted();
    const result=await handle.getFile();
    check=open(result);
    const picture=await check.getPrimaryVideoTrack(),sound=await check.getPrimaryAudioTrack();
    if (!picture || (audio && !sound)) throw Error("截取后缺少音画轨道，已停止保存。");
    const actual=await check.computeDuration([picture]), length=trim.end-trim.start;
    if (!(actual>0) || Math.abs(actual-length)>0.15 ||
        (sound && Math.abs(await check.computeDuration([sound])-length)>0.2))
      throw Error("片段音画时长校验失败，请调整起止时间或下载完整视频。");
    signal.throwIfAborted();
    return {file:result,meta:{width,height,format:"MP4"}};
  } catch(error) {
    if (output && output.state!=="finalized") await output.cancel().catch(()=>{});
    if (writer && !writer.locked) await writer.abort().catch(()=>{});
    signal.throwIfAborted();
    if (error.name==="QuotaExceededError" || /[\u4e00-\u9fff]/.test(error.message)) throw error;
    throw Error("浏览器截取失败，请检查视频格式和编解码支持，或改用完整下载。"+error.message.slice(0,120));
  } finally {
    signal.removeEventListener("abort",stop);
    check?.dispose();
    input.dispose();
  }
}
