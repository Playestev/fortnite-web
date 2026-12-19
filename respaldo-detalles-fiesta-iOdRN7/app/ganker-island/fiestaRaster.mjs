import { itemInstance } from "./fiestaMeshes.mjs";

const minDepth=.085;
const palette=new Map(),geometry=new WeakMap();
const defaultUV=[[0,0],[1,0],[0,1]];
const fract=x=>x-Math.floor(x),cc=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
function rgb(hex){
  if(!palette.has(hex))palette.set(hex,hex.slice(1).match(/../g).map(x=>parseInt(x,16)));
  return palette.get(hex);
}
function prep(faces){
  let found=geometry.get(faces);if(found)return found;
  let bound=0,top=0;
  const ids=new Map(),points=[];
  const point=v=>{
    if(!ids.has(v)){ids.set(v,points.length);points.push(v);bound=Math.max(bound,Math.hypot(v[0],v[1]));top=Math.max(top,Math.abs(v[2]));}
    return ids.get(v);
  };
  const material=faces.map(({v,color,material,uv})=>{
    const [a,b,c]=v,ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,d=Math.hypot(nx,ny,nz)||1;
    return {ids:v.map(point),tone:rgb(color),ink:material?.ink?rgb(material.ink):null,
      p:material?.pattern,tile:material?.tile,glow:material?.glow,uv,
      shade:material?.glow?1.20:.85+.20*Math.abs(nz/d)-.13*Math.abs(nx/d)+.05*Math.abs(ny/d)};
  });
  found={faces:material,bound,top,points};geometry.set(faces,found);return found;
}
function clipped(tri){
  const out=[];
  for(let i=0;i<3;i++){
    const a=tri[i],b=tri[(i+1)%3],inside=a[2]>=minDepth,next=b[2]>=minDepth;
    if(inside)out.push(a);
    if(inside!==next){const t=(minDepth-a[2])/(b[2]-a[2]);out.push(a.map((v,k)=>v+(b[k]-v)*t));}
  }
  return out;
}
const edge=(a,b,x,y)=>(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);
function print(pattern,u,v){
  if(pattern==="grid"){
    const a=fract(u*5.1),b=fract(v*5.7);return a<.075||b<.072?.67:a<.22&&b<.22?.47:a<.23||b<.23?.22:0;
  }
  if(pattern==="line")return fract(u*4+v*5)<.22?.56:0;
  const x=Math.abs(fract(u*6)-.5),y=Math.abs(fract(v*6)-.5);
  if(pattern==="dot")return x*x+y*y<.029?.57:0;
  if(pattern==="snow")return x+y<.13||x<.032&&y<.33||x<.33&&y<.036||Math.abs(x-y)<.032&&x<.27&&y<.27?.63:0;
  return x+y<.20||x<.036&&y<.33||x<.33&&y<.036?.61:0;
}

// Software perspective renderer. It writes the nearest triangle into the
// room's own depth buffer, so the models occupy space instead of being decals.
export function paintFiesta(pixels,depth,width,height,camera,angle,frame,instances,atlas=null){
  const fx=Math.cos(angle),fy=Math.sin(angle),f=frame.focal,eye=frame.eye+1,xScale=width/(2*frame.plane),horizon=frame.horizon;
  const project=p=>[width*.5+xScale*p[0]/p[2],horizon-f*p[1]/p[2],1/p[2]];
  function triangle(a,b,c,face,coords){
    const area=edge(a,b,c[0],c[1]);if(Math.abs(area)<.055)return;
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    if(x0>x1||y0>y1)return;
    const uv=face.p||face.tile!==undefined,shade=face.shade,tone=face.tone,ink=face.ink;
    const tile=atlas&&Number.isInteger(face.tile)?face.tile:null;
    const au=coords[0][0]*a[2],bu=coords[1][0]*b[2],cu=coords[2][0]*c[2];
    const av=coords[0][1]*a[2],bv=coords[1][1]*b[2],cv=coords[2][1]*c[2];
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const aa=edge(b,c,x+.5,y+.5)/area,bb=edge(c,a,x+.5,y+.5)/area,cc=1-aa-bb;
      if(aa<-.00001||bb<-.00001||cc<-.00001)continue;
      const z=1/(a[2]*aa+b[2]*bb+c[2]*cc),point=y*width+x;
      if(z>=depth[point])continue;
      depth[point]=z;
      let r=tone[0],g=tone[1],bl=tone[2];
      if(uv){
        const u=(au*aa+bu*bb+cu*cc)*z,v=(av*aa+bv*bb+cv*cc)*z;
        if(tile!==null){
          const tx=Math.floor((tile%3+Math.min(.997,Math.max(.003,1-u)))*atlas.width/3);
          const ty=Math.floor((Math.floor(tile/3)+Math.min(.997,Math.max(.003,v)))*atlas.height/2);
          const i=(ty*atlas.width+tx)*4;r=atlas.data[i];g=atlas.data[i+1];bl=atlas.data[i+2];
        }else if(face.p){const k=print(face.p,u,v);
          if(ink){r+=(ink[0]-r)*k;g+=(ink[1]-g)*k;bl+=(ink[2]-bl)*k;}
          else{r+=(248-r)*k*.56;g+=(225-g)*k*.56;bl+=(158-bl)*k*.56;}
        }
      }
      const shadow=shade*Math.max(.65,1-z*.024),i=point*4;
      pixels[i]=r*shadow;pixels[i+1]=g*shadow;pixels[i+2]=bl*shadow;pixels[i+3]=255;
    }
  }
  for(const object of instances){
    const {faces,bound,top,points}=prep(object.faces),wx=object.x-camera[0],wy=object.y-camera[1],d=wx*fx+wy*fy,u=-wx*fy+wy*fx;
    const radius=(bound+Math.abs(Math.sin(object.tip))*(top+object.about))*object.scale+.08;
    if(d+radius<minDepth||Math.abs(u)>(d+radius)*frame.plane+radius)continue;
    const c=Math.cos(object.yaw),s=Math.sin(object.yaw),t=Math.cos(object.tip),b=Math.sin(object.tip),k=object.scale;
    const h=object.z-eye,hinge=object.about;
    const px=points.map(([x,y,z])=>{
      const part=z-hinge,side=x*t+part*b,up=hinge+part*t-x*b;
      const a=side*c-y*s,v=side*s+y*c;
      return [u+k*(-a*fy+v*fx),h+k*up*object.stretch,d+k*(a*fx+v*fy)];
    });
    const screen=px.map(p=>p[2]>=minDepth?project(p):null);
    for(const face of faces){
      const [ia,ib,ic]=face.ids,a=screen[ia],b=screen[ib],c=screen[ic],coords=face.uv??defaultUV;
      if(a&&b&&c){triangle(a,b,c,face,coords);continue;}
      if(!a&&!b&&!c)continue;
      const inView=clipped([[...px[ia],...coords[0]],[...px[ib],...coords[1]],[...px[ic],...coords[2]]]);
      const p=inView.map(project),q=inView.map(v=>[v[3],v[4]]);
      for(let i=1;i+1<p.length;i++)triangle(p[0],p[i],p[i+1],face,[q[0],q[i],q[i+1]]);
    }
  }
}

export function drawFiestaItem(ctx,item,angle=0){
  const {width,height}=ctx.canvas,d=ctx.createImageData(width,height),z=new Float32Array(width*height);
  const focal=height*2.21,focus=item?.kind==="stick"?.57:item?.kind==="gift"?.41:.38;
  z.fill(Infinity);
  paintFiesta(d.data,z,width,height,[1.75,-2.93],2.11,
    {eye:.04,horizon:height*.50-focal*(1.04-focus)/3.41,focal,plane:width/(2*focal)},[itemInstance(item,angle)]);
  ctx.putImageData(d,0,0);
}
