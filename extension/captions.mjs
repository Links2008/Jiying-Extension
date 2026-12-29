// 本地 SRT / WebVTT。所有时间用整数毫秒，解析、偏移、裁剪、导出共用一条时间轴。
export const maxCues = 10000;
export function readTime(value) {
  const match=/^(?:(\d{1,3}):)?(\d{1,2}):(\d{2})(?:[,.](\d{1,3}))?$/.exec(String(value).trim());
  if (!match || +match[2]>59 || +match[3]>59) throw Error("时间格式请用 时:分:秒.毫秒。");
  return ((Number(match[1]||0)*60+Number(match[2]))*60+Number(match[3]))*1000
    + Number((match[4]||"0").padEnd(3,"0"));
}
export function showTime(value,separator=".") {
  if (!Number.isSafeInteger(value) || value<0 || value>=3600000000) throw Error("时间超出可编辑范围。");
  const pad=(v,n=2)=>String(v).padStart(n,"0");
  return [Math.floor(value/3600000),Math.floor(value/60000)%60,Math.floor(value/1000)%60].map(v=>pad(v)).join(":")
    + separator + pad(value%1000,3);
}
const plain=text=>text.replace(/<br\s*\/?>/gi,"\n")
  .replace(/<\/?(?:i|b|u|s|font|c|ruby|rt|v|lang)(?:\.[^>\n ]+)?(?:\s[^>\n]*)?>/gi,"")
  .replace(/<(?:\d+:)?\d{2}:\d{2}\.\d{3}>/g,"")
  .replace(/&(lt|gt|amp|nbsp);/g,(_,key)=>({lt:"<",gt:">",amp:"&",nbsp:" "})[key]);

export function checkCue(cue) {
  showTime(cue.start);
  showTime(cue.end);
  if(cue.end<=cue.start) throw Error("结束时间应晚于开始时间。");
  if(!cue.text.trim()) throw Error("请填写字幕内容。");
  if(cue.text.length>2000) throw Error("一条字幕最多 2,000 个字符。");
  if(/\n\s*\n/.test(cue.text.trim())) throw Error("同一条字幕内不能留空行。");
  return {...cue,text:cue.text.trim()};
}
export function parseCaptions(text) {
  if(typeof text!=="string" || text.length>2*1024*1024) throw Error("请使用 2 MB 以内的字幕文件。");
  const source=text.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n").trim();
  const parts=source.split(/\n[ \t]*\n+/);
  const web=/^WEBVTT(?:\s|$)/.test(source);
  const cues=[];
  for(const block of parts) {
    const lines=block.trim().split("\n");
    if(web && /^(?:WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0])) {
      if(lines[0].startsWith("WEBVTT") && lines.some(line=>line.includes("-->"))) lines.shift();
      else continue;
    }
    if(!lines[0]?.includes("-->")) lines.shift();
    const timing=lines.shift()?.match(/^\s*(\S+)\s*-->\s*(\S+)(?:\s.*)?$/);
    try {
      if(!timing) throw Error("缺少起止时间，请检查 SRT 或 WebVTT 文件。");
      cues.push(checkCue({start:readTime(timing[1]),end:readTime(timing[2]),text:plain(lines.join("\n"))}));
    }catch(err){throw Error("第 "+(cues.length+1)+" 条 · "+err.message);}
    if(cues.length>maxCues)throw Error("一份字幕最多 10,000 条。");
  }
  if(!cues.length)throw Error("没有找到可编辑的字幕。");
  return cues.sort((a,b)=>a.start-b.start);
}
export function shiftCaptions(cues,amount) {
  if(!Number.isSafeInteger(amount) || Math.abs(amount)>86400000)throw Error("请填写一天以内的偏移量。");
  return cues.map(cue=>{
    if(cue.start+amount<0)throw Error("有字幕会移到视频开始之前，请减小提前量。");
    return checkCue({...cue,start:cue.start+amount,end:cue.end+amount});
  });
}
export function clipCaptions(cues,range) {
  if(!range) return [...cues];
  const s=Math.round(range.start*1000),e=Math.round(range.end*1000);
  return cues.filter(t=>t.start<e && t.end>s).map(t=>({...t,start:Math.max(t.start,s)-s,end:Math.min(t.end,e)-s}));
}
export function writeCaptions(cues,format="srt",range=null) {
  if(!["srt","vtt"].includes(format)) throw Error("请选择 SRT 或 VTT。");
  const rows=clipCaptions(cues,range);
  if(!rows.length)throw Error("所选时间内没有字幕。");
  const web=format==="vtt",clock=n=>showTime(n,web?".":",");
  const escape=text=>text.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  return (web?"WEBVTT\n\n":"")+rows.map((t,i)=>{
    const cue=checkCue(t);
    return (web?"":(i+1)+"\n")+clock(cue.start)+" --> "+clock(cue.end)+"\n"+escape(cue.text);
  }).join("\n\n")+"\n";
}

// 二分定位当前时间附近的字幕。可重叠显示，不会因为后一条结束而把前一条提前清空。
export function timeline(cues) {
  const sorted=[...cues].sort((a,b)=>a.start-b.start);
  const last=[];
  for(const cue of sorted)last.push(Math.max(last.at(-1)||0,cue.end));
  return seconds=>{
    const now=Math.round(seconds*1000);
    let l=0,r=sorted.length;
    while(l<r){const mid=(l+r)>>1;if(sorted[mid].start<=now)l=mid+1;else r=mid;}
    const active=[];
    for(let i=l-1;i>=0 && last[i]>now;i--)if(sorted[i].end>now)active.push(sorted[i]);
    return active.reverse();
  };
}

function wrap(context,text,limit) {
  const lines=[];
  for(const input of text.split("\n")){
    let line="";
    for(const word of input.match(/[A-Za-z0-9]+(?:['’.-][A-Za-z0-9]+)*|./gu)||[]){
      if(line && context.measureText(line+word).width>limit){lines.push(line.trim());line="";}
      if(context.measureText(word).width>limit){
        for(const part of word) {
          if(line && context.measureText(line+part).width>limit){lines.push(line);line="";}
          line+=part;
        }
      }else line+=word;
    }
    if(line.trim())lines.push(line.trim());
  }
  return lines;
}

export function drawCaptions(ctx,active,options) {
  if(!active.length)return;
  const {width,height}=ctx.canvas;
  const nominal=Math.round(Math.min(height,width*1.45)*(options.size||5)/100);
  const maxWidth=width*.9;
  const top=options.position==="top",edge=Math.round(height*(options.margin??7)/100);
  let size=Math.max(9,nominal),lines;
  ctx.save();
  try {
    do {
      ctx.font="600 "+size+"px 'Microsoft YaHei UI','Segoe UI',sans-serif";
      lines=wrap(ctx,active.map(c=>c.text).join("\n"),maxWidth);
      if(lines.length*size*1.32<=height*.76 || size<=7)break;
      size=Math.max(7,Math.floor(size*.85));
    }while(true);
    if(lines.length*size*1.32>height-edge)throw Error("同时出现的字幕行数太多，请拆分或错开时间。");
    const step=1.32*size;
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.lineJoin="round";
    const base=top?edge+step/2:height-edge-(lines.length-.5)*step;
    for(const [index,line] of lines.entries()){
      const y=base+step*index;
      if(options.backdrop) {
        const w=ctx.measureText(line).width+size*.85;
        ctx.fillStyle="rgba(0,0,0,.65)";
        ctx.fillRect((width-w)/2,y-step/2,w,step);
      }
      ctx.strokeStyle="rgba(0,0,0,.95)";
      ctx.lineWidth=Math.max(1.5,size*.1);
      ctx.strokeText(line,width/2,y);
      ctx.fillStyle=options.color||"#ffffff";
      ctx.fillText(line,width/2,y);
    }
  }finally{ctx.restore();}
}
