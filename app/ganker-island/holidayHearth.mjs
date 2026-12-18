import {cabinRug} from "./cabin.mjs";

// World-space masonry, ornaments and flame, sampled at the cabin's pixel resolution.
export const hearthCenter=room=>room==="stage"?6.20:4.55;
const half=1.48, front=.64, ceiling=2.86;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const fract=(n)=>n-Math.floor(n);
const noise=(a,b)=>fract(Math.sin(a*17.29+b*91.77)*39178.61);
const coal=[20,15,18], bark=[86,43,27], gold=[226,167,78], cream=[239,220,174];
const mortar=[63,48,38], stones=[[121,104,87],[155,137,114],[116,109,103],[179,157,124],[141,118,98],[101,89,79],[149,135,116]];
const flamePalette=[[112,33,22],[197,49,19],[241,103,22],[255,172,44],[255,219,87],[255,244,173]];
const leaf=[[16,50,41],[22,77,50],[33,103,64],[58,130,71]];
const cloth=[[95,26,39],[151,32,50],[193,48,62],[225,75,86]];
const fur=[[140,126,111],[200,187,161],[237,227,202],[255,246,222]];
const stoneShade=(rgb,n)=>rgb.map((v)=>clamp((v+n)|0,0,255));

export function hearthBlocked(x,y,radius,room){
  const local=y-hearthCenter(room);
  return Math.hypot(Math.max(0,x-front),Math.max(0,Math.abs(local)-half))<radius;
}

const slab=(o,d,min,max)=>{
  if(!d)return o>=min&&o<=max?[-Infinity,Infinity]:[Infinity,-Infinity];
  const n=(min-o)/d,m=(max-o)/d;
  return [Math.min(n,m),Math.max(n,m)];
};

export function hearthColumn(x,y,dx,dy,room,limit){
  const center=hearthCenter(room);
  const [a,b]=slab(x,dx,0,front),[c,d]=slab(y,dy,center-half,center+half);
  const t=Math.max(.03,a,c);
  if(t>=Math.min(limit,b,d))return null;
  return {depth:t,u:y+t*dy-center,x:x+t*dx,dx,dy,side:c>a};
}

export function hearthSolid(hit,h){
  if(!hit||h<0||h>ceiling)return false;
  return h<=1.57||Math.abs(hit.u)<.94;
}

function masonry(u,h){
  const band=Math.floor(h*7.14), f=fract(h*7.14);
  const along=u*4.76+(band%2)*.48,f2=fract(along),col=Math.floor(along);
  const grit=noise(Math.floor(u*67),Math.floor(h*72));
  if(f<.10||f2<.075+.028*Math.sin(h*38+col)||f>.97)return stoneShade(mortar,grit*19);
  const base=stones[Math.floor(noise(col,band)*stones.length)];
  const chip=(f>.84||f2<.15?21:f<.23||f2>.88?-24:0)+grit*15-7;
  const flake=fract(u*11+h*7+band*.41)<.075?12:0;
  return stoneShade(base,chip+flake);
}

function flame(u,h,t){
  let out=-1;
  for(let i=0;i<5;i++){
    const point=(i-2)*.215, total=.41+(.63-Math.abs(point))*.45+.14*Math.sin(t*3.6+i*4.7);
    const v=(h-.27)/total;
    if(v<0||v>1)continue;
    const sway=.14*v*Math.sin(t*6+v*5.5+i*2.1)+(i-2)*.025*v;
    const bound=.18*(1-v)**.81*(.83+.22*Math.sin(t*5+i));
    const side=Math.abs(u-point-sway);
    if(side<bound)out=Math.max(out,Math.floor(clamp((1-side/bound)*.66+(1-v)*.34)*5.99));
  }
  return out<0?null:flamePalette[out];
}

function stocking(a,h){
  if(h<.726||h>1.307||a<.905||a>1.39)return null;
  // A white turned-over cuff, knitted leg, and a curved foot pointing inwards.
  const t=1.29-h,x=a-(1.153+.197*t), fold=fract(a*58+h*4);
  const cuffBottom=1.177+(.011*Math.sin(a*119)+.009*Math.cos(a*74));
  if(h>cuffBottom){
    const rim=Math.abs(x+.012), top=1.293+.008*Math.cos(a*105);
    if(rim>.139||h>top)return null;
    const step=noise(Math.floor(a*101),Math.floor(h*100));
    return fur[rim>.121||h<cuffBottom+.018?0:fold<.27?1:step>.42?3:2];
  }
  const cuff= h> .901&&Math.abs(x)<(h>.99?.101:.115);
  const foot=Math.hypot((a-1.153)/.192,(h-.869-(a-1.153)*.085)/.134);
  if(!cuff&&foot>=1)return null;
  if(foot>.89&&!cuff||cuff&&Math.abs(x)>.096)return cloth[0];
  const seam=Math.abs(h-(.94+(a-1.32)*.62))<.012&&a>1.23;
  const toe=foot<.93&&a<1.049&&h<.932;
  if(seam||toe)return cloth[seam?0:1];
  const knit=fract(a*50+(Math.floor(h*38)%2)*.49), light=x<-.027&&x>-.078;
  if(h>.99&&h<1.115&&Math.abs(x+.017)<.066&&Math.abs(Math.abs(x+.017)*.91+Math.abs(h-1.053)-.059)<.010)return fur[2];
  return cloth[light&&knit>.34?3:x>.044||knit<.18?1:2];
}

const logEnds=[[.20,.31,.074],[.34,.32,.081],[.47,.30,.061],[.26,.441,.063],[.39,.452,.076]];
function sideMasonry(x,h,t){
  if(h>=1.29&&h<1.49){
    const grain=noise(Math.floor(x*38),Math.floor(h*81));
    return stoneShade(bark,(h>1.446?34:h<1.325?-14:6)+grain*15);
  }
  if(h>=1.48&&h<1.56&&x>.16){
    const n=noise(Math.floor(x*65),Math.floor(h*51));
    return n>.89?gold:leaf[Math.floor(n*4)];
  }
  if(h<=.18)return stoneShade(masonry(x,h),h>.125?14:-9);
  // Recessed firewood rack, wood mantel and garland wrapping the side.
  const nook=Math.hypot((x-.31)/.235,Math.max(0,h-.48)/.19);
  if(h<.70&&nook<1.13){
    if(nook>.92||h<.23)return stoneShade(masonry(x,h),h<.26?10:-11);
    for(const [u,v,r] of logEnds){
      const d=Math.hypot(x-u,(h-v)*.97);
      if(d<r){const grain=noise(Math.floor(x*115),Math.floor(h*105));return stoneShade(d>r*.79?bark:[156,105,63],(Math.floor(d*125)%2?7:-10)+grain*18);}
    }
    return stoneShade(coal,2+x*11);
  }
  const reflected=Math.max(0,1-Math.hypot((x-front)*2.3,(h-.52)*1.25))*(10+3*Math.sin(t*6));
  const rock=stoneShade(masonry(x+.09,h),-15);
  return [rock[0]+reflected|0,rock[1]+reflected*.38|0,rock[2]];
}

export function hearthPixel(hit,h,t,slope=0){
  if(!hearthSolid(hit,h))return null;
  const u=hit.u,a=Math.abs(u),x=hit.x;
  if(hit.side)return sideMasonry(x,h,t);
  if(h<.16)return h>.11?stoneShade(masonry(u,h),14):masonry(u,h);
  const arch=Math.hypot(u/.77,Math.max(0,h-.74)/.43);
  if(h<1.18&&arch<1){
    if(arch>.855)return arch>.965?[54,43,39]:stoneShade([100,83,73],fract(h*15+a*13)<.21?15:-6);
    const depth=.29/Math.max(.08,-(hit.dx??-1)),fu=u+depth*(hit.dy??0),fh=h+slope*depth;
    if(h<.26||fh<.26)return noise(Math.floor(fu*43),Math.floor(fh*48))>.86?gold:stoneShade(bark,-32);
    if(Math.hypot(fu/.73,Math.max(0,fh-.73)/.40)>.91)return stoneShade(masonry((u+clamp(fu,-.76,.76))*.54,h),-36);
    if(fh<.37&&Math.abs(fu)<.56&&fract(fh*12-fu*.43)<.50)return noise(Math.floor(fu*34),3)>.5?[160,64,30]:bark;
    const fire=flame(fu,fh,t);
    if(fire)return fire;
    const sparkle=noise(Math.floor(u*26),Math.floor(h*29-t*4));
    if(h<1.04&&a<.56&&sparkle>.982)return [255,179,69];
    return stoneShade(coal,Math.max(0,42-a*38-h*31)+noise(Math.floor(u*40),Math.floor(h*40))*7);
  }
  const sock=stocking(a,h);
  if(sock)return sock;
  if(h>=1.24&&h<1.46){
    const grain=noise(Math.floor(u*17),Math.floor(h*62));
    return stoneShade(bark,grain*24+(h>1.415?23:h<1.276?-22:0));
  }
  // Garland and warm lights sit across the mantel; stockings hang down at each end.
  if(h>1.43&&h<1.59+.044*Math.sin(u*12)&&a<1.37){
    const n=noise(Math.floor(u*38),Math.floor(h*47));
    return n>.945?gold:leaf[Math.floor(n*4)];
  }
  const v=h-2.19,r=Math.hypot(u,v);
  if(r>.32+.026*Math.sin(u*38)&&r<.56+.037*Math.cos(v*24+u*20)){
    const detail=noise(Math.floor(u*35),Math.floor(v*37));
    return detail>.942?gold:detail>.87?cloth[2]:leaf[Math.floor(detail*4)];
  }
  if(Math.abs(v-.125)<.091-Math.abs(a-.14)*.40&&a<.30||a<.066&&v>.015&&v<.21||v<.09&&v>-.19&&Math.abs(a-(-v*.56+.09))<.045){
    return cloth[clamp(Math.floor(fract(u*12+h*3)*4),0,3)];
  }
  // Candles and brass holders on the stone beside the wreath.
  if(Math.abs(a-.75)<.039&&h>1.87&&h<2.10)return h>2.045?flamePalette[3+Math.floor((1+Math.sin(t*6+u))*1.4)]:h<1.91?gold:cream;
  return masonry(u,h);
}

export function hearthRug(x,y,room){
  const u=Math.abs(x-2.15),v=Math.abs(y-hearthCenter(room));
  if(u>1.41||v>1.87||u+v>3.12)return null;
  const edge=Math.min(1.41-u,1.87-v,(3.12-u-v)*.70);
  const {red,dark,light,gold,glint}=cabinRug;
  if(edge<.035)return dark;
  if(edge<.10)return gold;
  if(edge<.15)return dark;
  if(edge<.21)return fract((x+y)*9)<.40?glint:red;
  if(edge<.245)return gold;
  const weave=((Math.floor(x*37)+Math.floor(y*57))&3);
  const diamond=Math.abs(fract(x*2.12)-.5)+Math.abs(fract(y*2.12)-.5);
  if(diamond<.075)return gold;
  if(diamond<.17)return dark;
  return weave<1?light:red;
}
