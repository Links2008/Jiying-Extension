/* 只读取页面已返回的 JSON，不执行站点脚本。忽略字符串里的大括号与转义引号。 */
export function readObject(text,start) {
  let i=start, depth=0, quoted=false;
  while (/\s/.test(text[i]||"")) i++;
  if (text[i]!=="{" && text[i]!=="[") return null;
  for (let j=i;j<text.length;j++) {
    const c=text[j];
    if (quoted && c==="\\") {j++;continue;}
    if (c==='"') {quoted=!quoted;continue;}
    if (quoted) continue;
    if (c==="{" || c==="[") depth++;
    else if ((c==="}" || c==="]") && --depth===0) {
      const raw=text.slice(i,j+1);
      // 西瓜视频的作品编号可能超过 JavaScript 的安全整数范围。
      const safe=raw.replace(/("(?:groupId|group_id|itemId|item_id|photoId|id)"\s*:\s*)(\d{16,})(?=\s*[,}])/g,'$1"$2"');
      try {return JSON.parse(safe.replace(/"(?:[^"\\]|\\.)*"|:\s*undefined(?=\s*[,}])/g,part=>part[0]===":"?":null":part));}
      catch {return null;}
    }
  }
  return null;
}
export async function publicText(url,options={}) {
  const response=await fetch(url,{...options,credentials:"omit",referrerPolicy:"no-referrer",
    cache:"no-store",signal:AbortSignal.timeout(12000)});
  if (!response.ok) {
    await response.body?.cancel().catch(()=>{});
    throw Error("公开页面请求失败（HTTP "+response.status+"）。");
  }
  const reader=response.body.getReader();
  const decoder=new TextDecoder();
  let total=0,html="";
  for (;;) {
    const {done,value}=await reader.read();
    if (done) break;
    total+=value.byteLength;
    if (total>12*1024*1024) {await reader.cancel();throw Error("网页数据过大，已停止读取。");}
    html+=decoder.decode(value,{stream:true});
  }
  return {html:html+decoder.decode(),url:response.url||url};
}
