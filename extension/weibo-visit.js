/* 仅用于微博详情接口首次重定向。让原站完成正常的公开访客跳转，
   不读写登录信息，不注入脚本，也不修改站点的嵌入限制。 */
let visiting;
let lastVisit=0;

function visit({type,id,uid}={}) {
  let path;
  if(type==="post" && /^[A-Za-z0-9]{5,22}$/.test(id)) {
    // /2/detail 是摘要页，首次访问不会初始化桌面详情所需的访客状态。
    path=/^\d{4,20}$/.test(uid) ? uid+"/"+id : "detail/"+id;
  } else if(type==="tv" && /^\d{3,8}:[A-Za-z0-9_-]{5,40}$/.test(id)) {
    path="tv/show/"+id;
  } else return Promise.resolve(false);
  if(visiting)return visiting;
  if(Date.now()-lastVisit<30000)return Promise.resolve(false);
  lastVisit=Date.now();
  visiting=new Promise(resolve=>{
    const frame=document.createElement("iframe");
    frame.hidden=true;
    frame.sandbox="allow-scripts allow-same-origin";
    frame.referrerPolicy="no-referrer";
    let timer,seen=false;
    const finish=()=>{
      clearTimeout(limit);clearTimeout(timer);
      frame.onload=null;
      frame.remove();
      resolve(true);
    };
    const limit=setTimeout(finish,5500);
    frame.onload=()=>{
      if(seen)return finish();
      seen=true;
      timer=setTimeout(finish,2200);
    };
    frame.src="https://weibo.com/"+path;
    document.body.appendChild(frame);
  }).finally(()=>{visiting=null;});
  return visiting;
}

chrome.runtime.onMessage.addListener((message,sender,send)=>{
  if(message?.target!=="weibo-visitor"||message.action!=="weibo-visit"||sender.id!==chrome.runtime.id)return false;
  visit(message.data).then(data=>send({ok:true,data}),()=>send({ok:true,data:false}));
  return true;
});
