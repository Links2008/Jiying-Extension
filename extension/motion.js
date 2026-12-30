/* 取自即影桌面版的切页、结果、折叠和进度节奏。动画由浏览器合成，不逐帧改写组件状态。 */
(()=>{
  const smooth="cubic-bezier(.22,1,.36,1)",quick=150,fast=250;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const animations=new WeakMap(),running=new Set();
  function enabled(){
    return document.documentElement.dataset.motion!=="off" && !reduced.matches && document.visibilityState==="visible" &&
      document.documentElement.dataset.input!=="keyboard" && !!Element.prototype.animate;
  }
  // 与桌面版 NavigationIndicator.Glide、NavigationFadeIn / FadeOut 一致。
  // 把位移和透明度采样到同一条合成动画，换向时两者始终来自同一帧。
  const incoming="cubic-bezier(.32,.02,.18,1)";
  document.documentElement.style.setProperty("--jy-nav-curve",incoming);
  function cubic(t,x1,y1,x2,y2) {
    const bezier=(p,a,b)=>3*p*(1-p)*((1-p)*a+p*b)+p*p*p;
    if(t===0||t===1)return t;
    let lo=0,hi=1;
    for(let n=0;n<16;n++){
      const mid=(lo+hi)/2;
      if(bezier(mid,x1,x2)<t)lo=mid;else hi=mid;
    }
    return bezier((lo+hi)/2,y1,y2);
  }
  const values=[false,true].map(enter=>Array.from({length:41},(_,n)=>{
    const t=n/40;
    return [cubic(t,.32,.02,.18,1),enter?cubic(t,.39,0,.26,1):cubic(t,.27,.52,.42,1)];
  }));
  const pageFrames=(from,to)=>values[to.alpha].map(([translation,fade])=>frame({
    y:from.y+(to.y-from.y)*translation,alpha:from.alpha+(to.alpha-from.alpha)*fade
  }));
  const index={download:0,tasks:1,history:1.5,tools:2,pan:2.5,engine:2.5,settings:3};

  function cancel(node) {
    const a=animations.get(node);
    if(!a)return;
    animations.delete(node);
    running.delete(a);
    a.cancel();
  }
  function move(node,id,frames,duration=fast,easing=smooth,complete,keep=false){
    cancel(node);
    if (!enabled() || !node.getClientRects().length) {complete?.();return;}
    const a=node.animate(frames,{id,duration,easing,fill:"both"});
    animations.set(node,a);
    running.add(a);
    a.onfinish=()=>{
      running.delete(a);
      if(animations.get(node)!==a)return;
      if(!keep) cancel(node);
      complete?.();
    };
    a.oncancel=()=>{
      running.delete(a);
      if(animations.get(node)===a) animations.delete(node);
    };
  }
  function finish(){
    for(const a of running) if(a.playState!=="idle")a.finish();
  }
  reduced.addEventListener("change",()=>{if(reduced.matches)finish();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden)finish();});
  function position(node) {
    const style=getComputedStyle(node);
    return {y:style.transform==="none"?0:new DOMMatrixReadOnly(style.transform).m42,alpha:+style.opacity};
  }
  const frame=({y,alpha})=>({transform:"translateY("+y+"px)",opacity:alpha});

  // 换向时取实时位置和透明度，连续点击第三页时只保留更清晰的一页退出。
  function capture(stage,next) {
    if (!enabled()) return null;
    const direction=(index[next]??0)<(index[stage.dataset.pane]??0)?-1:1;
    let from={y:14*direction,alpha:0},leaving=null;
    for(const node of stage.children){
      if(node.hidden)continue;
      const point=position(node);
      if(node.dataset.view===next)from=point;
      else if(point.alpha>(leaving?.alpha??.01))leaving={...point,key:node.dataset.view};
    }
    return {from,leaving,direction};
  }
  function play(stage,plan,done){
    const key=stage.dataset.pane;
    for(const node of stage.children){
      const active=node.dataset.view===key;
      node.inert=!active;
      if(!plan || node.hidden){cancel(node);continue;}
      if(active){
        move(node,"jy-page-in",pageFrames(plan.from,{y:0,alpha:1}),fast,"linear");
      }else if(plan.leaving?.key===node.dataset.view){
        // 第三个目标到来时，让原本正在退出的那一页走完余下的时间。
        const current=animations.get(node);
        if(current?.id==="jy-page-out" && current.playState==="running"){
          current.onfinish=()=>{
            running.delete(current);
            if(animations.get(node)===current)done();
          };
          continue;
        }
        move(node,"jy-page-out",pageFrames(plan.leaving,{y:-plan.direction*5,alpha:0}),105,"linear",done,true);
      }
    }
  }
  // 记录解析框自然位置。结果切换和反向收起均从上一帧的可见位置继续。
  function useParse(React,input,compact,content) {
    const previous=React.useRef({});
    const footerShown=React.useRef(false);
    React.useLayoutEffect(()=>{
      const form=input.current?.form,box=form?.closest(".parse-content");
      if (!box || !box.getClientRects().length) return;
      const scroll=box.closest(".single-panel-scroll");
      const before=previous.current;
      const measure=()=>{if(form.getClientRects().length) previous.current={compact,top:form.offsetTop};};
      const changed=before.top!=null && before.compact!==compact;
      if(changed){
        const prevScroll=scroll?.scrollTop || 0;
        let diff=before.top-prevScroll-form.offsetTop+position(box).y;
        if(prevScroll>0 && scroll?.clientHeight){
          const limit=scroll.clientHeight;
          diff=Math.max(-limit,Math.min(limit,diff));
        }
        if(scroll) scroll.scrollTop=0;
        if(Math.abs(diff)>.5)move(box,"jy-parse-position",[
          {transform:"translateY("+diff+"px)"},{transform:"translateY(0)"}
        ]);
        else cancel(box);
      }
      measure();
      const observer=new ResizeObserver(measure);
      observer.observe(box);
      observer.observe(form);
      return ()=>observer.disconnect();
    },[compact,input]);
    React.useLayoutEffect(()=>{
      const box=input.current?.closest(".parse-content");
      if (!box)return;
      const footer=box.closest(".panel-page")?.querySelector(".single-panel-footer:not(.quiet)");
      if (!content){
        footerShown.current=false;
        if(footer) cancel(footer);
        return;
      }
      const card=box.querySelector(".media-details,.jy-list");
      if (!card)return;
      const frames=[frame({y:14,alpha:.26}),frame({y:0,alpha:1})];
      move(card,"jy-result-in",frames,fast,smooth);
      if(footer){
        if(!footerShown.current) move(footer,"jy-action-in",frames);
        footerShown.current=true;
      }else{
        footerShown.current=false;
      }
      const clip=box.querySelector(".jy-clip");
      if(clip)move(clip,"jy-clip-in",frames);
    },[content,input]);
  }

  function useProgress(React,id,percent){
    const ref=React.useRef(null),prev=React.useRef({});
    React.useLayoutEffect(()=>{
      const node=ref.current,last=prev.current;
      prev.current={id,percent};
      if(!node)return;
      if(percent==null || id!==last.id || last.percent==null || percent<=last.percent || !enabled()) {
        cancel(node);return;
      }
      const start=animations.has(node)?new DOMMatrixReadOnly(getComputedStyle(node).transform).a:last.percent/100;
      const end=percent/100;
      if(end-start<.002){cancel(node);return;}
      move(node,"jy-progress",[{transform:"scaleX("+start+")"},{transform:"scaleX("+end+")"}],
        quick,"cubic-bezier(.2,.65,.36,1)");
    },[id,percent]);
    return ref;
  }

  // 折叠区域保留内容直至收起完成，反向切换可从中间高度继续。
  function Fold({React,open,children}){
    const node=React.useRef(null),saved=React.useRef(null);
    const [present,setPresent]=React.useState(open);
    React.useLayoutEffect(()=>{
      const el=node.current;
      if(!el || (!open&&!present))return;
      if(open && !present)setPresent(true);
      el.inert=!open;
      const start=el.getBoundingClientRect().height,alpha=+getComputedStyle(el).opacity;
      const end=open?el.firstElementChild.getBoundingClientRect().height:0;
      const to={height:end+"px",opacity:open?1:0};
      el.style.height=open?"auto":"0px";
      el.style.opacity=String(to.opacity);
      const done=()=>{if(!open){saved.current=null;setPresent(false);}};
      if(Math.abs(start-end)<.5){cancel(el);done();return;}
      move(el,"jy-fold",[{height:start+"px",opacity:alpha},to],fast,smooth,done);
    },[open]);
    if(open) saved.current=children;
    return React.createElement("div",{className:"jy-fold",ref:node,"aria-hidden":!open},
      React.createElement("div",null,open||present?saved.current:null));
  }
  // 桌面版 CoverEase。交替抬起两张实体封面，在中央交接层级，拖动释放只走剩余行程。
  function useDeckTurn(React,ref,turn,url) {
    React.useLayoutEffect(()=>{
      const root=ref.current;
      if(!root || !turn.dir || turn.to!==url || !enabled())return;
      const front=root.querySelector(".jy-photo-front"),old=root.querySelector(".jy-photo-outgoing");
      if(!front||!old)return;
      const side=turn.dir,remaining=Math.min(1,Math.max(.02,1-(turn.moved||0)));
      const duration=Math.round(370*Math.sqrt(remaining));
      const distance=root.clientWidth*37/264;
      const inset=pos=>pos==="first"?-5:pos==="last"?5:0;
      const end=inset(root.parentElement.dataset.pos);
      const frames=[],other=[],chip=[],back=[];
      for(let i=0;i<=40;i++){
        const t=remaining*(1-i/40),lift=Math.sin(Math.PI*t);
        function pose(x,shift,angle,scale) {
          const dx=x+(distance*shift-x)*lift;
          return "translate3d("+dx.toFixed(3)+"px,"+(-5*lift).toFixed(3)+"px,0) rotate("+
            (angle+shift*lift*3).toFixed(3)+"deg) scale("+(scale+(.94-scale)*lift).toFixed(4)+")";
        }
        const coming=pose(end*(1-t)+side*15*t,side,side*4*t,1-.07*t);
        const going=pose(inset(turn.pos)*t-side*15*(1-t),-side,-side*4*(1-t),.93+.07*t);
        frames.push({transform:i===0&&turn.reverse?turn.reverse:coming,opacity:1});
        // 底片始终不透明，上层沿着运动方向收边，避免两张图的人物和文字半透明重叠。
        const wipe=Math.min(100,Math.max(0,(.8-t)/.6*100));
        const clip="inset(0 "+(side>0?wipe:0)+"% 0 "+(side<0?wipe:0)+"% round 10px)";
        other.push({transform:i===0&&turn.previous?turn.previous:going,opacity:1,clipPath:clip});
        chip.push({opacity:Math.max(0,1-1.35*lift)});
        back.push({opacity:.86-.68*lift});
      }
      const curve="cubic-bezier(.28,.06,.22,1)";
      move(front,"jy-cover-in",frames,duration,curve);
      move(old,"jy-cover-out",other,duration,curve);
      for(const node of root.querySelectorAll(".jy-photo-back,.jy-photo-mid"))move(node,"jy-cover-stack",back,duration,curve);
      const label=root.querySelector(".jy-deck-chip");
      if(label)move(label,"jy-cover-label",chip,duration,curve);
      const title=root.closest(".jy-list")?.querySelector(".jy-batch-detail");
      if(title)move(title,"jy-cover-detail",[{opacity:.3,transform:"translateY(3px)"},{opacity:1,transform:"translateY(0)"}],225,smooth);
      return ()=>{for(const node of [front,old,label,title,...root.querySelectorAll(".jy-photo-back,.jy-photo-mid")])if(node)cancel(node);};
    },[turn.tick,url]);
  }
  globalThis.JiyingMotion={capture,play,useParse,useProgress,useDeckTurn,Fold,enabled,finish};
})();
