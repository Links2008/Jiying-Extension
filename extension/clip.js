/* 侧栏与后台共用时间校验。所有任务参数以秒为单位，最多保留三位小数。 */
(() => {
  function seconds(value) {
    const text=String(value).trim();
    if (!/^(?:\d+:){0,2}\d+(?:\.\d{1,3})?$/.test(text)) throw Error("请填写秒数、分:秒或时:分:秒，可保留三位小数。");
    const parts=text.split(":").map(Number);
    if (parts.slice(1).some(n=>n>=60)) throw Error("冒号后的分钟和秒数应小于 60。");
    const time=parts.reduce((sum,n)=>sum*60+n,0);
    if (!Number.isSafeInteger(Math.round(time*1000))) throw Error("时间数值过大。");
    return Math.round(time*1000)/1000;
  }
  function clock(time) {
    const ms=Math.round(time*1000), pad=x=>String(x).padStart(2,"0");
    return (ms>=3600000 ? pad(Math.floor(ms/3600000))+":" : "")+
      pad(Math.floor(ms/60000)%60)+":"+pad(Math.floor(ms/1000)%60)+
      (ms%1000 ? "."+String(ms%1000).padStart(3,"0").replace(/0+$/,"") : "");
  }
  function validate(range,duration) {
    if (range==null) return null;
    const start=seconds(range.start), end=seconds(range.end);
    if (end<=start) throw Error("结束时间应晚于开始时间。");
    if (duration>0 && (start>=duration || end>duration+0.001))
      throw Error("截取范围超过视频时长 "+clock(duration)+"，请调整时间。");
    return {start,end};
  }
  function name(title,clip) {
    if (!clip) return title;
    const suffix=(" ["+clock(clip.start)+"-"+clock(clip.end)+"]").replace(/:/g,"-");
    return title.replace(/\.(?:mp4|mov|m4v|webm|mkv|flv)$/i,"").slice(0,125-suffix.length)+suffix;
  }
  function state(item,range) {
    if (!item || item.directAudio || item.audioOnly || ["audio","音频"].includes(item.kind) || !item.downloadable) return {};
    const duration=Number(item.duration)||0;
    try { return {available:true,duration,clip:validate(range,duration)}; }
    catch (error) {return {available:true,duration,error:error.message};}
  }
  function Editor({React,info,range,change,engine=false}) {
    const h=React.createElement;
    const field=(key,label)=>h("label",null,label,h("input",{type:"text","aria-label":label,
      value:range[key],maxLength:18,placeholder:"00:00",spellCheck:false,autoComplete:"off",
      onChange:event=>change({...range,[key]:event.target.value})}));
    return h("section",{className:"jy-clip","aria-label":"片段设置"},
      h("label",{className:"jy-audio-only"},h("input",{type:"checkbox",checked:!!range,onChange:event=>
        change(event.target.checked?{start:"00:00",end:clock(Math.min(info.duration||30,30))}:null)}),
        "截取视频片段",info.duration>0 && h("small",null,"全长 "+clock(info.duration))),
      h(globalThis.JiyingMotion.Fold,{React,open:!!range},range && h("div",null,h("div",{className:"jy-times"},field("start","开始时间"),field("end","结束时间")),
        info.error ? h("p",{role:"alert",className:"inline-error"},info.error) :
          h("p",{className:"jy-hint"},"片段 "+clock(info.clip.end-info.clip.start)+" · 可填秒数或时:分:秒"),
        h("p",{className:"jy-hint"},engine?"先下载完整视频，再由本机引擎截取。仅保存所选片段。":"先下载完整视频，再在浏览器内截取。仅保存所选片段。"))));
  }
  globalThis.JiyingClip={seconds,clock,validate,name,state,Editor};
})();
