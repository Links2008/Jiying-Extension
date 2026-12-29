// 用户在预览与导出看到相同的处理区域。原帧仅作为采样源，不改动本地文件。
export function normalizeBox(a,b,w,h) {
  const limit=(n,m)=>Math.max(0,Math.min(m,Math.round(n)));
  if(![a.x,a.y,b.x,b.y,w,h].every(Number.isFinite)||w<1||h<1)throw Error("无效的视频范围。");
  const x=limit(Math.min(a.x,b.x),w-1),y=limit(Math.min(a.y,b.y),h-1);
  return {x,y,w:Math.max(1,limit(Math.max(a.x,b.x),w)-x),h:Math.max(1,limit(Math.max(a.y,b.y),h)-y)};
}

export function suggestedBox(width,height) {
  return normalizeBox({x:width*.77,y:height*.045},{x:width*.965,y:height*.155},width,height);
}

// 同时估算左右和上下边缘的颜色。靠近边缘的像素多保留临近纹理，远处以平滑填充为主。
export function interpolateRegion(pixels,width,height,box) {
  const {x,y,w,h}=box;
  if (x<0 || y<0 || w<1 || h<1 || x+w>width || y+h>height ||
    (w===width && h===height))throw Error("请在框选区域外保留一部分背景。");
  const left=x>0,right=x+w<width,top=y>0,bottom=y+h<height;
  const sx=new Float32Array(w*2);
  for(let i=0;i<w;i++){
    sx[2*i]=left?1/(1+i):0;
    sx[2*i+1]=right?1/(w-i):0;
  }
  for(let v=0;v<h;v++){
    const row=(v+y)*width,li=(row+x-1)*4,ri=(row+x+w)*4;
    const a=top?1/(1+v):0,b=bottom?1/(h-v):0;
    for(let u=0;u<w;u++) {
      const ti=((y-1)*width+x+u)*4,bi=((y+h)*width+x+u)*4,di=(row+x+u)*4;
      const c=sx[2*u],d=sx[2*u+1],sum=a+b+c+d;
      for(let k=0;k<3;k++) {
        const vertical=(top?pixels[ti+k]*a:0)+(bottom?pixels[bi+k]*b:0);
        const lateral=(left?pixels[li+k]*c:0)+(right?pixels[ri+k]*d:0);
        pixels[di+k]=(vertical+lateral)/sum;
      }
    }
  }
  return pixels;
}
export function applyRegion(context,box,method) {
  const canvas=context.canvas;
  const {x,y,w,h}=box;
  if(method==="repair"){
    const l=Math.max(0,x-1),t=Math.max(0,y-1);
    const cut=context.getImageData(l,t,Math.min(canvas.width,x+w+1)-l,Math.min(canvas.height,y+h+1)-t);
    interpolateRegion(cut.data,cut.width,cut.height,{x:x-l,y:y-t,w,h});
    context.putImageData(cut,l,t);
  } else if(method==="mosaic") {
    const cell=Math.max(5,Math.round(Math.min(canvas.width,canvas.height)/56));
    const patch=new OffscreenCanvas(Math.max(1,Math.round(w/cell)),Math.max(1,Math.round(h/cell)));
    patch.getContext("2d").drawImage(canvas,x,y,w,h,0,0,patch.width,patch.height);
    context.save();
    context.imageSmoothingEnabled=false;
    context.drawImage(patch,x,y,w,h);
    context.restore();
  } else if(method==="blur") {
    context.save();
    context.beginPath();
    context.rect(x,y,w,h);
    context.clip();
    const radius=Math.max(4,Math.round(Math.min(canvas.width,canvas.height)/80));
    const pad=radius*3;
    context.filter="blur("+radius+"px)";
    context.drawImage(canvas,x-pad,y-pad,w+2*pad,h+2*pad,x-pad,y-pad,w+2*pad,h+2*pad);
    context.restore();
  }
}
export function makeFilter(width,height,box,method,overlay) {
  if (!overlay && !["repair","mosaic","blur"].includes(method))return;
  const output=new OffscreenCanvas(width,height);
  const ctx=output.getContext("2d",{alpha:false,willReadFrequently:method==="repair"});
  if(!ctx)throw Error("当前浏览器无法处理画面。");
  return sample=>{
    sample.draw(ctx,0,0,width,height);
    applyRegion(ctx,box,method);
    if(overlay)overlay(ctx,sample.timestamp);
    return output;
  };
}
