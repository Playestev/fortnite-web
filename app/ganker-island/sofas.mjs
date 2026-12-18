const DEPTH_SCALE=.76,WIDTH_SCALE=.79,HEIGHT_SCALE=.73;
const models=Array.from({length:4},(_,i)=>{
  const left=i<2, y=i%2===0?2.68:6.26;
  return {id:i+1,left,y, x0:left ? .32 : 12.52,x1:left?1.48:13.68,y0:y-1.06,y1:y+1.06};
});
const fitX=(s,x)=>{const back=s.left?s.x0:s.x1;return back+(x-back)*DEPTH_SCALE;};
const fitY=(s,y)=>s.y+(y-s.y)*WIDTH_SCALE;
const SOFAS=models.filter(s=>!s.left).map(s=>({...s,x0:fitX(s,s.x0),x1:fitX(s,s.x1),y0:fitY(s,s.y0),y1:fitY(s,s.y1)}));

export function sofaBlocked(x,y,radius){
  return SOFAS.some((s)=>{
    const dx=x-Math.max(s.x0,Math.min(x,s.x1)), dy=y-Math.max(s.y0,Math.min(y,s.y1));
    return dx*dx+dy*dy<radius*radius;
  });
}
export function nearbySofa(x,y){
  return SOFAS.find((s)=>y>s.y0-.24&&y<s.y1+.24 && (s.left?x>=s.x1&&x<s.x1+1.12:x<=s.x0&&x>s.x0-1.12))?.id??null;
}
export function seatAnchor(id, standing=false){
  if(!Number.isInteger(id)||id<1||id>12)return null;
  const sofa=models[Math.floor((id-1)/3)];
  if(sofa.left)return null;
  const x=standing?(sofa.left?2.04:11.96):(sofa.left?1.05:12.95);
  return { point:[fitX(sofa,x),fitY(sofa,sofa.y+(((id-1)%3)-1)*.65)], heading:sofa.left?0:Math.PI };
}
export function seatNeedsSideClip(chair,camera){
  const dx=camera[0]-chair.point[0],dy=camera[1]-chair.point[1];
  const front=(dx*Math.cos(chair.heading)+dy*Math.sin(chair.heading))/Math.max(.001,Math.hypot(dx,dy));
  return front<.77;
}
export function seatedFloorProjection(chair,camera,angle,horizon,focal,eye,hipDepth) {
  const forward=Math.cos(chair.heading-angle);
  const centerDepth=(chair.point[0]-camera[0])*Math.cos(angle)+(chair.point[1]-camera[1])*Math.sin(angle);
  const kneeDepth=Math.max(.32,centerDepth+.43*DEPTH_SCALE*forward);
  const footDepth=Math.max(.32,centerDepth+.51*DEPTH_SCALE*forward);
  const scale=focal/hipDepth;
  const hip=horizon+(eye-.44*HEIGHT_SCALE)*scale;
  const upper=.93*scale;
  const floor=horizon+eye*focal/footDepth;
  const knee=horizon+(eye-.44*HEIGHT_SCALE)*focal/kneeDepth;
  const thigh=Math.max(.025*scale,knee-hip);
  const shin=Math.max(.10*scale,floor-hip-thigh);
  const height=upper+thigh+shin;
  return {
    kneeDepth,footDepth,feet:hip+thigh+shin,height,
    hipFraction:upper/height,kneeFraction:(upper+thigh)/height,
    thighScale:thigh/upper*(942/98),shinScale:shin/upper*(942/282),
  };
}

const blocks=models.filter(s=>!s.left).flatMap((s)=>{
  const box=(x0,x1,y0,y1,z0,z1,kind)=>({x0:fitX(s,x0),x1:fitX(s,x1),y0:fitY(s,y0),y1:fitY(s,y1),z0:z0*HEIGHT_SCALE,z1:z1*HEIGHT_SCALE,kind});
  const back=s.left?[s.x0,s.x0+.28]:[s.x1-.28,s.x1];
  const sections=[];
  for(let j=0;j<3;j++){
    const mid=s.y+(j-1)*.65, min=mid-.31,max=mid+.31;
    sections.push(box(s.x0+.17,s.x1-.13,min,max,.29,.44,"linen"));
    sections.push(box(s.left?s.x0+.24:s.x1-.48,s.left?s.x0+.48:s.x1-.24,min,max,.41,.77,"linen"));
    const pillow=s.left?[s.x0+.48,s.x0+.63]:[s.x1-.63,s.x1-.48];
    sections.push(box(...pillow,mid-.20,mid+.20,.46,.68,"pillow"));
    sections.push(box(pillow[0]-.012,pillow[1]+.012,mid-.15,mid+.15,.68,.715,"pillow"));
  }
  return [
    box(s.x0,s.x1,s.y0,s.y1,.06,.29,"wood"),
    box(...back,s.y0,s.y1,.29,.86,"wood"),
    box(s.x0,s.x1,s.y0,s.y0+.17,.28,.63,"wood"),
    box(s.x0,s.x1,s.y1-.17,s.y1,.28,.63,"wood"),
    ...sections,
  ];
});
function slab(o,d,a,b) {
  if(!d)return o>=a&&o<=b?[-Infinity,Infinity]:[Infinity,-Infinity];
  const u=(a-o)/d,v=(b-o)/d;return [Math.min(u,v),Math.max(u,v)];
}
export function sofaOccludes(column,eye,slope,depth){
  return column.some((b)=>{
    const [a,c]=slab(eye,slope,b.z0,b.z1);
    const start=Math.max(b.start,a);
    return start<Math.min(depth,b.end,c);
  });
}
// Sample the nearer sofa surfaces into an object-box clip for the sprite.
export function seatVisibility({camera,angle,eye,horizon,width,height,plane,focal,left,top,w,h,hipDepth,kneeDepth,footDepth,hipFraction,kneeFraction}){
  const cols=30, rows=44, fx=Math.cos(angle), fy=Math.sin(angle), runs=[];
  for(let i=0;i<cols;i++){
    const sx=left+(i+.5)*w/cols;
    const lateral=(2*sx/width-1)*plane;
    const ray=sofaColumn(...camera,fx-fy*lateral,fy+fx*lateral,Math.max(hipDepth,kneeDepth,footDepth)+.08);
    let start=0;
    for(let j=0;j<=rows;j++){
      let visible=false;
      if(j<rows){
        const p=(j+.5)/rows, y=top+p*h;
        const depth=p<hipFraction?hipDepth:p<kneeFraction
          ?hipDepth+(kneeDepth-hipDepth)*(p-hipFraction)/(kneeFraction-hipFraction)
          :kneeDepth+(footDepth-kneeDepth)*(p-kneeFraction)/(1-kneeFraction);
        visible=!sofaOccludes(ray,eye,(horizon-y)/focal,Math.max(.02,depth-.035));
      }
      if(!visible&&start!==null){
        if(j>start)runs.push([i/cols,start/rows,1/cols,(j-start)/rows]);
        start=null;
      } else if(visible&&start===null)start=j;
    }
  }
  return runs;
}
export function sofaColumn(x,y,dx,dy,limit){
  const out=[];
  for(const b of blocks){
    const [a,c]=slab(x,dx,b.x0,b.x1),[d,e]=slab(y,dy,b.y0,b.y1);
    const start=Math.max(.035,a,d),end=Math.min(limit,c,e);
    if(start<end) out.push({start,end,...b,side:a>d,x,y,dx,dy});
  }
  return out;
}
const brown=[[65,35,29],[100,54,36],[132,76,47],[174,107,63],[201,132,79]];
const linen=[[117,99,96],[164,144,138],[205,188,172],[234,219,194],[253,243,219]];
const red=[[78,20,37],[116,25,47],[159,36,56],[200,52,70],[237,87,92]];
const glint=[229,170,94];
const clamp=(x)=>Math.min(1,Math.max(0,x));
export function sofaPixel(column,eye,slope,limit){
  let nearest=limit, color=null;
  for(const b of column){
    const [a,c]=slab(eye,slope,b.z0,b.z1);
    const t=Math.max(b.start,a);
    if(t>=nearest||t>=Math.min(b.end,c))continue;
    nearest=t;
    const z=eye+t*slope, top=a>=b.start&&slope<0;
    const worldX=b.x+b.dx*t,worldY=b.y+b.dy*t;
    const u=clamp((worldY-b.y0)/(b.y1-b.y0));
    const v=top?clamp((worldX-b.x0)/(b.x1-b.x0)):clamp((z-b.z0)/(b.z1-b.z0));
    const seam=Math.min(u,1-u,v,1-v);
    const grain=(Math.floor(u*71)+(Math.floor(v*25)*3))&7;
    if(b.kind==="wood"){
      const knot=Math.hypot((u-.66)*5,(v-.49)*3);
      const grainLine=(Math.floor(v*21)+Math.floor(u*4)+((Math.floor(knot*12)&1)&&knot<.7?1:0))&3;
      color=brown[seam<.027?0:seam<.061?4:grainLine===0?1:top?3:b.side?2:3];
    } else if(b.kind==="pillow") {
      const stitch=seam>.07&&seam<.13&&grain<3;
      const diamond=Math.abs(u-.5)+Math.abs(v-.5);
      color=stitch?glint:red[seam<.037?0:seam<.083?4:diamond<.22?(diamond<.13?3:1):v>.78?3:v<.2?1:2];
    } else {
      const crease=Math.abs(u-.50)<.025&&v<.24 || Math.abs(u-.28)<.022&&v>.7;
      color=seam<.031?red[1]:linen[seam<.070?1:seam<.103?4:crease?2:top?(grain===0?3:4):v>.66?3:2];
    }
  }
  return color;
}
