// 只为本次请求的临时嵌入播放器选择原生 MP4 模式，使用播放器自己提供的地址。
if (['www.youtube.com','www.youtube-nocookie.com'].includes(location.hostname) &&
    /^jy-[\da-f-]{36}$/.test(new URL(location.href).searchParams.get('jiying')||'')) {
 if(new URL(location.href).searchParams.get('jyformat')!=='sabr')Object.defineProperty(window,'MediaSource',{value:undefined,configurable:true});
 if(new URL(location.href).searchParams.get('jyformat')==='hls'){
  Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15',configurable:true});
  const original=HTMLMediaElement.prototype.canPlayType;
  HTMLMediaElement.prototype.canPlayType=function(type){return /mpegurl/i.test(type)?'probably':original.call(this,type);};
 }
}
