/* 取自即影桌面版的切页、结果、折叠和进度节奏。动画由浏览器合成，不逐帧改写组件状态。 */
(()=>{
  const smooth="cubic-bezier(.22,1,.36,1)",quick=150,fast=250;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const animations=new WeakMap(),running=new Set();
  function enabled(){
    return !reduced.matches && document.visibilityState==="visible" &&
      document.documentElement.dataset.input!=="keyboard" && !!Element.prototype.animate;
  }
  // 按桌面版 NavigationEase 的步长规则在 60 Hz 采样，浏览器在相邻采样点间连续插值。
  function navCurve(frames,step){
    if (!CSS.supports("animation-timing-function","linear(0,1)")) return smooth;
    const points=[0];
    for(let n=1;n<frames;n++){
      const t=n/frames;
      let lo=0,hi=1;
      for(let i=0;i<16;i++){
        const u=(lo+hi)/2;
        if (3*u*(1-u)*(.22*(1-u)+.36*u)+u**3<t) lo=u;
        else hi=u;
      }
      const cap=Math.max((t-.4)/.6,points[n-1]+step);
      points.push(+Math.min(1-(1-(lo+hi)/2)**3,cap).toFixed(5));
    }
    return "linear("+[...points,1].join(",")+")";
  }
  const incoming=navCurve(15,.12),outgoing=navCurve(9,.16);
  document.documentElement.style.setProperty("--jy-nav-curve",incoming);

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
    let from={y:8,alpha:0},leaving=null;
    for(const node of stage.children){
      if(node.hidden)continue;
      const point=position(node);
      if(node.dataset.view===next)from=point;
      else if(point.alpha>(leaving?.alpha??.01))leaving={...point,key:node.dataset.view};
    }
    return {from,leaving};
  }
  function play(stage,plan,done){
    const key=stage.dataset.pane;
    for(const node of stage.children){
      const active=node.dataset.view===key;
      node.inert=!active;
      if(!plan || node.hidden){cancel(node);continue;}
      if(active){
        move(node,"jy-page-in",[frame(plan.from),frame({y:0,alpha:1})],fast,incoming);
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
        move(node,"jy-page-out",[frame(plan.leaving),frame({y:-4,alpha:0})],quick,outgoing,done,true);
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
      const frames=[frame({y:8,alpha:.52}),frame({y:0,alpha:1})];
      move(card,"jy-result-in",frames);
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
  globalThis.JiyingMotion={capture,play,useParse,useProgress,Fold,enabled};
})();
