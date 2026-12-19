import { sparkMotes } from "./sparkMotes.mjs";

export const pixelWidth=96,pixelHeight=120;
export const knightPixelScale=1.72,knightBaseline=68,fixedFloorOffset=5,roomFloorOffset=6,roomKnightTilt=.055;
export const knightWorldHeight=1.43*.775;
export const knightModelUnit=knightWorldHeight*knightPixelScale/pixelHeight;
export const knightFloorLift=(pixelHeight-knightBaseline-25*knightPixelScale-fixedFloorOffset)/knightPixelScale;

export function footOffset(pixels,width=pixelWidth,height=pixelHeight){
  for(let y=height-1;y>=0;y--){
    for(let x=0;x<width;x++)if(pixels[(y*width+x)*4+3])return height-y-1;
  }
  return 0;
}

export function rasterKnight(faces,density=1,{revealHeld=false,sparkAt=null,sparkBurst=0}={}){
  const zoom=density===2?2:1,w=pixelWidth*zoom,h=pixelHeight*zoom;
  const rgba=new Uint8ClampedArray(w*h*4), zbuf=new Float32Array(w*h);
  const heldFaces=revealHeld||sparkAt!==null?faces.filter(face=>face.held):[];
  const footprint=revealHeld&&heldFaces.length?new Uint8Array(w*h):null;
  const carried=new Map([...new Set(heldFaces.map(f=>f.held))].map((key,i)=>[key,i+1]));
  zbuf.fill(-Infinity);
  const scale=knightPixelScale*zoom, baseline=knightBaseline*zoom;
  const place=([x,y,z])=>[w/2+x*scale,baseline+y*scale,z];
  const cross=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
  function triangle(a,b,c,color,texture,uv,light,shine=0,held=false){
    const area=cross(a,b,c[0],c[1]);
    if(Math.abs(area)<1e-5)return;
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
    const x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
    const y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const u=cross(b,c,x+.5,y+.5)/area;
      const v=cross(c,a,x+.5,y+.5)/area;
      const t=1-u-v;
      if(u<0||v<0||t<0)continue;
      const p=y*w+x, z=a[2]*u+b[2]*v+c[2]*t;
      if(z<zbuf[p])continue;
      zbuf[p]=z;
      if(footprint)footprint[p]=held;
      if(texture){
        const tx=Math.min(texture.w-1,Math.max(0,Math.floor((uv[0][0]*u+uv[1][0]*v+uv[2][0]*t)*texture.w)));
        const ty=Math.min(texture.h-1,Math.max(0,Math.floor((uv[0][1]*u+uv[1][1]*v+uv[2][1]*t)*texture.h)));
        const i=(ty*texture.w+tx)*3;
        for(let k=0;k<3;k++)rgba[p*4+k]=texture.rgb[i+k]*light+shine;
      }else{rgba[p*4]=color[0];rgba[p*4+1]=color[1];rgba[p*4+2]=color[2];}
      rgba[p*4+3]=255;
    }
  }
  function paint(face,lift=0){
    const rgb=face.fill.slice(1).match(/../g).map((v)=>parseInt(v,16));
    const p=face.vertices.map(v=>place([v[0],v[1],v[2]+lift]));
    for(let i=1;i<p.length-1;i++)triangle(p[0],p[i],p[i+1],rgb,face.texture,face.uv&&[face.uv[0],face.uv[i],face.uv[i+1]],face.light,face.shine,carried.get(face.held)??0);
  }
  for(const face of faces)paint(face);
  // Keep the prop readable only at angles where almost the entire model would
  // disappear into the torso. Reuse its real wrist projection and internal depth.
  if(footprint){
    const visible=new Uint32Array(carried.size+1);
    for(const mark of footprint)if(mark)visible[mark]++;
    for(const [kind,id] of carried){
      const minimum=kind==="food"?61:kind==="ice"?44:kind==="ticket"?33:32;
      if(visible[id]<minimum*zoom*zoom)for(const face of heldFaces)if(face.held===kind)paint(face,110);
    }
  }
  // One hard pixel of outline keeps the silhouette readable at game scale.
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
    const p=y*w+x;
    if(zbuf[p]!==-Infinity)continue;
    if(zbuf[p-1]!==-Infinity||zbuf[p+1]!==-Infinity||zbuf[p-w]!==-Infinity||zbuf[p+w]!==-Infinity){
      rgba[p*4]=32;rgba[p*4+1]=21;rgba[p*4+2]=25;rgba[p*4+3]=255;
    }
  }
  if(sparkAt!==null&&carried.has("sparkler")){
    const points=heldFaces.filter(f=>f.held==="sparkler").flatMap(f=>f.vertices).sort((a,b)=>a[1]-b[1]);
    const tip=points.filter(p=>p[1]<points[0][1]+.96),[x,y]=place(tip.reduce((acc,p)=>acc.map((v,i)=>v+p[i]/tip.length),[0,0,0]));
    sparkMotes(rgba,w,h,x,y,sparkAt,1.15*zoom,sparkBurst);
  }
  return rgba;
}
