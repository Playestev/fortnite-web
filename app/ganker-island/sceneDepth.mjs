// All positions are in the room raster's coordinate space. The very same
// z-buffer draws the objects and hides the matching parts of each avatar.
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const full=null,empty="M0 0Z";
export function spriteDepthMask(frame,sprite){
  const {depth,width:w,height:h}=frame;
  const {center,feet,floor,height,width,depth:z}=sprite;
  const scaleY=h/(frame.logicalHeight??h);
  const left=(center-width/2)*w, span=width*w, top=feet*scaleY-height*h, rise=height*h;
  if(span<.25||rise<.25)return {path:empty,shadow:false,head:false,hidden:true};
  const cols=clamp(Math.ceil(span),3,92),rows=clamp(Math.ceil(rise),6,145);
  const at=(x,y,threshold)=>x<0||x>=w||y<0||y>=h?false:depth[Math.floor(y)*w+Math.floor(x)]>=threshold;
  const feetX=center*w,threshold=z-.048;
  const shadow=at(feetX,floor*scaleY-1,z-.085);
  const head=[-.10,0,.10].some(v=>at(feetX+span*v,top+.26*rise,threshold));
  const result=[],active=new Map();
  const grow=(start,end,row,next)=>{
    const key=`${start}:${end}`,r=active.get(key);
    next.set(key,r?{...r,y1:row+1}:{start,end,y0:row,y1:row+1});
    active.delete(key);
  };
  let hidden=0;
  for(let row=0;row<rows;row++){
    const y=top+(row+.5)*rise/rows;
    const next=new Map();let run=-1;
    for(let col=0;col<=cols;col++){
      const x=left+(col+.5)*span/cols;
      const visible=col<cols&&at(x,y,threshold);
      if(visible&&run<0)run=col;
      if(!visible){
        if(col<cols)hidden++;
        if(run>=0){grow(run,col,row,next);run=-1;}
      }
    }
    result.push(...active.values());active.clear();
    for(const entry of next)active.set(...entry);
  }
  if(hidden===0)return {path:full,shadow,head,hidden:false};
  if(hidden===rows*cols)return {path:empty,shadow:false,head:false,hidden:true};
  result.push(...active.values());
  const f=n=>n.toFixed(4);
  const path=result.map(({start,end,y0,y1})=>`M${f(start/cols)} ${f(y0/rows)}H${f(end/cols)}V${f(y1/rows)}H${f(start/cols)}Z`).join("");
  return {path,shadow,head,hidden:false};
}

export function applySceneDepth(root,frame){
  if(!root||!frame)return;
  for(const node of root.querySelectorAll("[data-scene-depth]")){
    const signature=node.dataset.sceneDepth;
    if(node.sceneMaskFrame===frame&&node.sceneMaskPosition===signature)continue;
    node.sceneMaskFrame=frame;node.sceneMaskPosition=signature;
    const [center,feet,floor,height,width,depth]=signature.split(",").map(Number);
    const visible=spriteDepthMask(frame,{center,feet,floor,height,width,depth});
    const body=node.querySelector("[data-actor-body]"),path=node.querySelector("[data-mask-path]");
    if(path&&visible.path)path.setAttribute("d",visible.path);
    if(body)body.style.clipPath=visible.path?`url(#${path.parentNode.id})`:"";
    node.toggleAttribute("data-head-hidden",!visible.head);
    node.toggleAttribute("data-shadow-hidden",!visible.shadow);
    node.toggleAttribute("data-actor-hidden",visible.hidden);
  }
}

export const byActorDepth=(a,b)=>b.screen.depth-a.screen.depth;
