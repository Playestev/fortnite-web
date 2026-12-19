import { itemInstance } from "./fiestaMeshes.mjs";
import { sparkMotes } from "./sparkMotes.mjs";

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
      p:material?.pattern,tile:material?.tile,glow:material?.glow,blink:material?.blink,screen:material?.screen,credits:material?.credits,notice:material?.notice,alpha:material?.alpha,uv,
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
  if(pattern==="stone"||pattern==="crumb"){
    const grain=fract(Math.sin(Math.floor(u*111)*14.17+Math.floor(v*95)*71.098)*29483.12);
    return grain<.090?.47:grain>.82?.21:grain>.57?.095:0;
  }
  if(pattern==="wood"){
    const grain=fract(u*19+v*.74+Math.sin(v*10+u*28)*.19);
    return grain<.052?.66:grain<.134?.27:grain>.92?.17:0;
  }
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
export function paintFiesta(pixels,depth,width,height,camera,angle,frame,instances,atlas=null,time=0){
  const fx=Math.cos(angle),fy=Math.sin(angle),f=frame.focal,eye=frame.eye+1,xScale=width/(2*frame.plane),horizon=frame.horizon;
  const paintings=atlas?.paintings??(atlas?.data?atlas:null),screenArt=atlas?.screen,creditsArt=atlas?.credits,voiceArt=atlas?.notice,translucent=[];
  const project=p=>[width*.5+xScale*p[0]/p[2],horizon-f*p[1]/p[2],1/p[2]];
  function triangle(a,b,c,face,coords){
    const area=edge(a,b,c[0],c[1]);if(Math.abs(area)<.055)return;
    const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
    const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
    if(x0>x1||y0>y1)return;
    const uv=face.p||face.tile!==undefined||face.screen||face.credits||face.notice,tone=face.tone,ink=face.ink,alpha=face.alpha;
    const shade=face.shade*(face.blink==null?1:.72+.54*(.5+.5*Math.cos(time*3.9+face.blink))**2);
    const tile=paintings&&Number.isInteger(face.tile)?face.tile:null;
    const au=coords[0][0]*a[2],bu=coords[1][0]*b[2],cu=coords[2][0]*c[2];
    const av=coords[0][1]*a[2],bv=coords[1][1]*b[2],cv=coords[2][1]*c[2];
    const ax=(b[1]-c[1])/area,bx=(c[1]-a[1])/area;
    for(let y=y0;y<=y1;y++){
      let aa=edge(b,c,x0+.5,y+.5)/area,bb=edge(c,a,x0+.5,y+.5)/area;
      for(let x=x0;x<=x1;x++,aa+=ax,bb+=bx){
      const cc=1-aa-bb;
      if(aa<-.00001||bb<-.00001||cc<-.00001)continue;
      const z=1/(a[2]*aa+b[2]*bb+c[2]*cc),point=y*width+x;
      if(z>=depth[point])continue;
      if(alpha==null)depth[point]=z;
      let r=tone[0],g=tone[1],bl=tone[2];
      if(uv){
        const u=(au*aa+bu*bb+cu*cc)*z,v=(av*aa+bv*bb+cv*cc)*z;
        const artwork=face.notice?voiceArt:face.credits?creditsArt:null;
        if(artwork){
          const sx=Math.min(artwork.width-1,Math.floor(ccRange(u)*artwork.width)),sy=Math.min(artwork.height-1,Math.floor(ccRange(v)*artwork.height));
          const src=(sy*artwork.width+sx)*4;r=artwork.data[src];g=artwork.data[src+1];bl=artwork.data[src+2];
        }else if(face.screen){
          if(screenArt){
            const sx=Math.min(screenArt.width-1,Math.floor(ccRange(u)*screenArt.width)),sy=Math.min(screenArt.height-1,Math.floor(ccRange(v)*screenArt.height));
            const src=(sy*screenArt.width+sx)*4;r=screenArt.data[src];g=screenArt.data[src+1];bl=screenArt.data[src+2];
          }else{
            const a=1-Math.min(1,Math.hypot((u-.5)*1.21,(v-.62)*1.28));
            const tree=Math.floor(u*25+.6)%3===0&&v>.50+Math.sin(u*14)*.15+fract(u*25)*.25;
            r=tree?53:65+159*a;g=tree?45:24+117*a;bl=tree?44:31+60*a;
          }
        }else if(tile!==null){
          const tx=Math.floor((tile%3+Math.min(.997,Math.max(.003,1-u)))*paintings.width/3);
          const ty=Math.floor((Math.floor(tile/3)+Math.min(.997,Math.max(.003,v)))*paintings.height/2);
          const i=(ty*paintings.width+tx)*4;r=paintings.data[i];g=paintings.data[i+1];bl=paintings.data[i+2];
        }else if(face.p){const k=print(face.p,u,v);
          if(ink){r+=(ink[0]-r)*k;g+=(ink[1]-g)*k;bl+=(ink[2]-bl)*k;}
          else{r+=(248-r)*k*.56;g+=(225-g)*k*.56;bl+=(158-bl)*k*.56;}
        }
      }
      const shadow=shade*Math.max(.65,1-z*.024),i=point*4;
      if(alpha==null){pixels[i]=r*shadow;pixels[i+1]=g*shadow;pixels[i+2]=bl*shadow;}
      else if(face.glow){pixels[i]+=r*alpha*shadow;pixels[i+1]+=g*alpha*shadow;pixels[i+2]+=bl*alpha*shadow;}
      else{const keep=1-alpha;pixels[i]=pixels[i]*keep+r*alpha*shadow;pixels[i+1]=pixels[i+1]*keep+g*alpha*shadow;pixels[i+2]=pixels[i+2]*keep+bl*alpha*shadow;}
      pixels[i+3]=255;
      }
    }
  }
  for(const object of instances){
    const {faces,bound,top,points}=prep(object.faces),wx=object.x-camera[0],wy=object.y-camera[1],d=wx*fx+wy*fy,u=-wx*fy+wy*fx;
    const roll=object.roll??0;
    const radius=(bound+(Math.abs(Math.sin(object.tip))+Math.abs(Math.sin(roll)))*(top+object.about))*object.scale+.08;
    if(d+radius<minDepth||Math.abs(u)>(d+radius)*frame.plane+radius)continue;
    const c=Math.cos(object.yaw),s=Math.sin(object.yaw),t=Math.cos(object.tip),b=Math.sin(object.tip),k=object.scale;
    const h=object.z-eye,hinge=object.about,rc=Math.cos(roll),rs=Math.sin(roll);
    const px=points.map(([x,y,z])=>{
      const raw=z-hinge,part=raw*rc-y*rs,across=y*rc+raw*rs;
      const side=x*t+part*b,up=hinge+part*t-x*b;
      const a=side*c-across*s,v=side*s+across*c;
      return [u+k*(-a*fy+v*fx),h+k*up*object.stretch,d+k*(a*fx+v*fy)];
    });
    const screen=px.map(p=>p[2]>=minDepth?project(p):null);
    const render=(a,b,c,face,coords)=>{if(face.alpha!=null)translucent.push([a,b,c,face,coords]);else triangle(a,b,c,face,coords);};
    for(const face of faces){
      const [ia,ib,ic]=face.ids,a=screen[ia],b=screen[ib],c=screen[ic],coords=face.uv??defaultUV;
      if(a&&b&&c){render(a,b,c,face,coords);continue;}
      if(!a&&!b&&!c)continue;
      const inView=clipped([[...px[ia],...coords[0]],[...px[ib],...coords[1]],[...px[ic],...coords[2]]]);
      const p=inView.map(project),q=inView.map(v=>[v[3],v[4]]);
      for(let i=1;i+1<p.length;i++)render(p[0],p[i],p[i+1],face,[q[0],q[i],q[i+1]]);
    }
  }
  for(const p of translucent)triangle(...p);
}
const ccRange=value=>Math.max(0,Math.min(1,value));

export function drawFiestaItem(ctx,item,angle=0){
  const {width,height}=ctx.canvas,d=ctx.createImageData(width,height),z=new Float32Array(width*height);
  const focal=height*2.21,focus=item?.kind==="stick"?.57:item?.kind==="gift"?.41:item?.kind==="ice"?.42:item?.kind==="food"?(item.style<=3?.38:.23):.38;
  z.fill(Infinity);
  paintFiesta(d.data,z,width,height,[1.75,-2.93],2.11,
    {eye:.04,horizon:height*.50-focal*(1.04-focus)/3.41,focal,plane:width/(2*focal)},[itemInstance(item,angle)]);
  ctx.putImageData(d,0,0);
}

export function drawFiestaHeld(ctx,item,angle=0,at=0,burst=0){
  const {width,height}=ctx.canvas,d=ctx.createImageData(width,height),z=new Float32Array(width*height);
  const stick=item.kind==="stick",gift=item.kind==="gift",cane=item.kind==="cane",food=item.kind==="food",ice=item.kind==="ice";
  const spark=item.kind==="sparkler",mic=item.kind==="mic",ticket=item.kind==="ticket";
  const focal=height*1.92,face=1.15+angle,camera=[-3.12*Math.cos(face),-3.12*Math.sin(face)];
  const grip=stick?.141:gift?.23:cane?.112:ice?.12:spark?.081:ticket?.042:food?(item.style>3?.048:.086):item.kind==="ornament"?.15:.09;
  const fraction=food&&[1,2,3].includes(item.style)?1:.72+.09*(item.bites??3);
  const s=stick?1.02:gift?1.43:food?3.75*fraction:spark?2.30:mic?3.72:ice?3.23*fraction:ticket?4.58:3.36*fraction;
  const tilt=stick?.025:spark?.13:cane?.09:ticket?.055:food&&item.style>=4?.25:-.06;
  const display={...itemInstance(item),yaw:-.11,z:-s*grip,about:grip,scale:s,tip:tilt,roll:food&&item.style>=4?.20:0};
  if(cane)display.x=-.073*s;
  z.fill(Infinity);
  paintFiesta(d.data,z,width,height,camera,face,
    {eye:-1,horizon:height*(stick?.79:gift?.58:spark?.79:mic?.73:ice?.64:ticket?.66:.55),focal,plane:width/(2*focal)},[display]);
  if(spark&&at>=0){
    let xx=0,yy=0,n=0;
    for(let y=0;y<height*.56;y++)for(let x=0;x<width;x++){
      const p=(y*width+x)*4;if(d.data[p+3]&&d.data[p]>200&&d.data[p+1]>119&&d.data[p+2]<211){xx+=x;yy+=y;n++;}
    }
    if(n)sparkMotes(d.data,width,height,xx/n,yy/n,at,width/106,burst);
  }
  ctx.putImageData(d,0,0);
}
