import { instance,itemMesh,mesh,treeModel } from "./fiestaMeshes.mjs";
import { STAGE_TREES } from "./stage.mjs";
import { MIC_POINT,SPEAKERS } from "./banquetCatalog.mjs";

const tau=Math.PI*2, gold="#be813c", brass="#dfa958", darkGold="#6a4029", verdant=["#294032","#334930","#3b5736","#475b32","#243c2b"];
const seq=n=>Array.from({length:n},(_,i)=>i);
const ring=(n,x,y=x)=>seq(n).map(i=>[x*Math.cos(i*tau/n),y*Math.sin(i*tau/n)]);
const noise=i=>{const f=Math.sin(i*683.773+8.321)*31929.882;return f-Math.floor(f);};

function garland(m,points,seed=0){
  const light=["#ffca61","#ffdf92","#ffd178","#f4ac5a"];
  points.slice(0,-1).forEach((a,i)=>{
    const b=points[i+1],delta=b.map((v,j)=>v-a[j]);
    m.beam(a,b,.064,.065,"#22382b",4);
    for(let j=0;j<5;j++){
      const h=noise(seed+i*18+j),t=(j+.5)/5;
      const [x,y,z]=a.map((v,k)=>v+delta[k]*t);
      const q=(i+j)%2?1:-1,dz=.073+h*.10;
      m.tri([x-.059,y-.04,z+.035],[x+q*.118,y+Math.sin(j*2.4)*.115,z+dz],[x+.065,y+.032,z-.052],verdant[(i+j)%verdant.length]);
      m.tri([x+q*.038,y-.06,z+.032],[x-q*.117,y-.11,z-dz*.87],[x,y+.04,z-.051],verdant[(i+2*j+1)%verdant.length]);
      if(j>1&&j%2===1){const c=light[(i+j)%light.length];m.ellipsoid(x,y-.072,z-.042,.021,.021,.029,c,4,3,{glow:true,blink:seed*.7+i*.91+j*.4});}
    }
    if(i%2===0){
      const [x,y,z]=a;const c=i%4?"#b72c3c":"#dba348";
      m.ellipsoid(x,y-.11,z-.065,.065,.057,.073,c,6,4,{pattern:i%4?"dot":"star",ink:"#fbd68b"});
      m.box(x,y-.11,z+.006,.031,.035,.021,brass);
    }
  });
}

function bow(m,x,y,z,s=1){
  const p=(a,b,c)=>[x+a*s,y+b*s,z+c*s];
  for(const d of [-1,1]){
    const q=k=>k*d;
    m.quad(p(0,-.042,0),p(q(.24),-.066,.157),p(q(.24),-.066,-.02),p(0,-.059,-.06),"#ad2438");
    m.tri(p(0,-.068,0),p(q(.24),-.070,.157),p(q(.29),-.025,.10),"#ef5453");
    m.quad(p(q(.023),-.035,-.013),p(q(.081),-.036,-.018),p(q(.157),-.126,-.29),p(q(.075),-.105,-.258),"#8f2132");
    m.beam(p(q(.095),-.120,-.268),p(q(.153),-.126,-.284),.009*s,.009*s,"#e2a454",4);
  }
  m.ellipsoid(x,y-.066*s,z,.056*s,.041*s,.054*s,"#cc4145",5,4);
}

function lantern(m,x,y,z,s=1){
  const foot=(h,d,c)=>m.prism(ring(8,d*s),x,y,z+h*s,.036*s,c,null,.008);
  foot(.010,.124,darkGold);foot(.048,.104,gold);foot(.264,.101,gold);foot(.303,.115,brass);
  m.prism(ring(8,.100*s),x,y,z+.34*s,.034*s,darkGold,null,.021);
  m.beam([x-.032*s,y,z+.368*s],[x,y,z+.413*s],.010*s,.008*s,brass,4);
  m.beam([x,y,z+.413*s],[x+.032*s,y,z+.368*s],.008*s,.010*s,brass,4);
  for(const dx of [-.066,.066])for(const dy of [-.066,.066])m.beam([x+dx*s,y+dy*s,z+.06*s],[x+dx*s,y+dy*s,z+.30*s],.009*s,.011*s,brass,4);
  m.beam([x,y,z+.07*s],[x,y,z+.163*s],.030*s,.031*s,"#ffcf81",6);
  m.ellipsoid(x,y,z+.188*s,.016*s,.016*s,.037*s,"#ffe694",5,3,{glow:true,blink:(x+y)*2.1});
  m.ellipsoid(x,y,z+.184*s,.086*s,.086*s,.087*s,"#f6a84a",5,3,{glow:true,alpha:.11});
}

const frame=(()=>{
  const m=mesh(),w=7.95,l=3.12,r=l+w,y=.34,lower=1.18,upper=4.10,mid=(lower+upper)/2;
  m.box((l+r)/2,y-.060,mid,w+.11,.21,upper-lower+.13,"#321d22");
  m.quad([l,y+.052,lower],[r,y+.052,lower],[r,y+.052,upper],[l,y+.052,upper],"#d4ad82",{screen:true,glow:true});
  for(const side of [-1,1]){
    const x=side===-1?l:r,z=side===-1?lower:upper;
    m.box(x,y+.027,mid,.10,.155,upper-lower+.10,darkGold);
    m.box(x,y+.100,mid,.031,.02,upper-lower+.07,brass,null);
    m.box((l+r)/2,y+.02,z,w+.16,.16,.104,darkGold);
    m.box((l+r)/2,y+.103,z,w+.16,.026,.026,brass);
  }
  const z0=1.63,z1=3.68,w2=4.42,y2=.454;
  m.box(7,y2,(z0+z1)/2,w2+.19,.069,z1-z0+.157,"#211c22");
  m.quad([7-w2/2,y2+.044,z0],[7+w2/2,y2+.044,z0],[7+w2/2,y2+.044,z1],[7-w2/2,y2+.044,z1],"#030403",{credits:true,glow:true});
  for(const s of [-1,1]){
    m.box(7+s*(w2/2+.065),y2+.039,(z0+z1)/2,.028,.019,z1-z0+.082,"#bb8b4c");
    m.box(7,y2+.038,(z0+z1)/2+s*(z1-z0+.081)/2,w2+.145,.024,.024,"#b78348");
  }
  return m.faces;
})();

const truss=(()=>{
  const m=mesh();
  for(const y of [1.73,3.84,6.72]){
    const h=4.27;
    for(const edge of [-1,1]){
      m.beam([.50,y+edge*.104,h],[13.50,y+edge*.104,h],.031,.031,gold,5);
      m.beam([.50,y+edge*.104,h-.22],[13.50,y+edge*.104,h-.22],.023,.023,brass,5);
      for(let x=.50;x<13.40;x+=.53){m.beam([x,y+edge*.104,h],[x+.26,y+edge*.104,h-.22],.014,.014,gold,4);
        m.beam([x+.26,y+edge*.104,h-.22],[x+.52,y+edge*.104,h],.014,.014,darkGold,4);}
    }
  }
  for(const x of [.19,13.81]){
    for(const ya of [1.75,3.84,6.72]){
      m.box(x,ya,.095,.34,.36,.18,"#493241");
      for(const dx of [-.080,.08])for(const dy of [-.091,.091])m.beam([x+dx,ya+dy,.18],[x+dx,ya+dy,4.34],.022,.022,gold,4);
      for(let z=.19;z<4;z+=.43){
        m.beam([x-.08,ya-.092,z],[x+.08,ya-.092,z+.40],.013,.014,brass,4);
        m.beam([x-.08,ya+.092,z+.42],[x+.08,ya+.092,z],.014,.013,darkGold,4);
      }
    }
  }
  return m.faces;
})();

const fixtures=(()=>{
  const m=mesh(),bulbs=["#e85438","#ffbd6d","#ffdd99","#fff2c5","#ffe09c","#dc604c","#d9d7c9"],poses=[];
  [1.04,2.3,3.31,4.56,5.76,7.0,8.24,9.44,10.69,11.70,12.96].forEach((x,i)=>{
    const y=1.96+(i%3)*.055;poses.push([x,y,3.94,7+(x-7)*.90,.88+(i%4)*.44,bulbs[i%bulbs.length],true]);
  });
  for(let i=0;i<8;i++)poses.push([1.83+i*1.48,3.80,4.01,2.49+i*1.32,2.65-(i%2)*.51,bulbs[(i+3)%bulbs.length],true]);
  for(let i=0;i<6;i++)poses.push([2.15+i*1.92,6.67,4.04,2.15+i*1.92,5.12,bulbs[(i+3)%bulbs.length],false]);
  poses.forEach(([x,y,z,tx,ty,c,beam],i)=>{
    const a=[x,y,z],b=[x+(tx-x)*.036,y+(ty-y)*.077,z-.19];
    m.box(x,y,z+.10,.115,.104,.100,"#60392e");
    m.beam(a,b,.077,.104,"#261b22",7);
    m.beam(b,[b[0]+.018*(tx-x),b[1]+.022*(ty-y),b[2]-.038],.085,.075,c,8,{glow:true});
    if(!beam)return;
    const crown=ring(7,.50+(i%3)*.094,.33),base=ring(7,.074,.064),h=i<11?.69:.08;
    for(let j=0;j<crown.length;j++){
      const k=(j+1)%crown.length;
      m.quad([b[0]+base[j][0],b[1]+base[j][1],b[2]-.036],[b[0]+base[k][0],b[1]+base[k][1],b[2]-.036],
        [tx+crown[k][0],ty+crown[k][1],h],[tx+crown[j][0],ty+crown[j][1],h],c,{glow:true,alpha:i%3===0?.09:.052});
    }
    crown.forEach(([dx,dy],j)=>{const [mx,my]=crown[(j+1)%crown.length];m.tri([tx,ty,h+.006],[tx+dx,ty+dy,h+.006],[tx+mx,ty+my,h+.006],c,{glow:true,alpha:.065});});
  });
  return m.faces;
})();

const decorations=(()=>{
  const m=mesh();
  garland(m,seq(25).map(i=>[.58+i*.535,1.61,3.92+.22*Math.cos(i*Math.PI/5.9)]),4);
  for(const x of [1.16,12.84]){
    garland(m,seq(17).map(i=>{const a=i*tau/16;return [x+.46*Math.cos(a),.49,3.20+.46*Math.sin(a)];}),x);
    bow(m,x,.64,3.58,1.07);
  }
  for(const [a,b] of [[1.39,4.84],[9.16,12.61]]){
    garland(m,seq(10).map(i=>[a+(b-a)*i/9,2.853,.51+.103*Math.cos(i*Math.PI/3)]),8+a);
    bow(m,(a+b)/2,3.01,.51,1.22);
  }
  for(const [x,y,z,s] of [[1.45,2.55,.66,.94],[3.48,2.55,.66,1.15],[10.52,2.53,.66,1.12],[12.63,2.57,.66,.99],
    [4.51,3.14,0,1.23],[9.49,3.14,0,1.23],[4.73,4.23,0,1.22],[9.27,4.23,0,1.22],
    [4.70,5.43,0,.88],[9.30,5.43,0,.88],[4.70,7.10,0,.90],[9.30,7.10,0,.90]])lantern(m,x,y,z,s);
  return m.faces;
})();

const audio=(()=>{
  const m=mesh(),deck=.66;
  for(const [x,y] of SPEAKERS){
    const black="#252a2d",steel="#8b9087",metal="#adc1ba",feet=ring(3,.282,.240);
    for(const [dx,dy] of feet){
      m.beam([x,y,deck+.33],[x+dx,y+dy,deck+.025],.022,.021,steel,7);
      m.beam([x,y,deck+.17],[x+dx*.70,y+dy*.70,deck+.12],.011,.011,metal,5);
      m.ellipsoid(x+dx,y+dy,deck+.022,.036,.030,.023,"#231f23",6,4);
    }
    m.beam([x,y,deck+.032],[x,y,deck+.77],.034,.022,"#777f7b",8);
    m.box(x,y,deck+.418,.084,.067,.088,"#454547");
    m.box(x,y,deck+1.003,.399,.334,.520,"#26262c");
    m.box(x,y+.174,deck+1.009,.368,.016,.481,"#37373b",{pattern:"grid",ink:"#54565a"});
    m.medallion(x,y+.192,deck+.952,.137,.136,.029,"#1d2024",16);
    m.medallion(x,y+.212,deck+.952,.102,.102,.033,"#303339",16);
    m.medallion(x,y+.232,deck+.952,.050,.048,.019,"#41424a",12);
    m.box(x,y+.194,deck+1.165,.181,.034,.084,"#181d22");
    m.box(x,y+.213,deck+1.165,.123,.026,.050,"#44474b");
    m.medallion(x+.09,y+.221,deck+1.164,.014,.013,.015,"#77b28a",7);
    for(const s of [-1,1]){
      m.box(x+s*.182,y+.205,deck+1.008,.016,.022,.454,darkGold);
      m.box(x+s*.137,y,deck+1.279,.052,.234,.025,"#432d29");
    }
    m.beam([x,y-.172,deck+.923],[x+.012,y-.224,deck+.734],.009,.008,"#393234",4);
    m.beam([x+.012,y-.224,deck+.734],[x+.091,y-.28,deck+.026],.008,.008,"#393234",4);
  }
  const [x,y]=MIC_POINT;
  m.prism(ring(12,.147),x,y,deck+.008,.035,"#2b2527",null,.012);
  m.beam([x,y,deck+.047],[x,y,deck+.949],.020,.014,"#b19f84",7);
  m.beam([x,y,deck+.939],[x,y,deck+1.020],.038,.030,"#383138",7);
  m.beam([x,y,deck+1.011],[x,y+.042,deck+1.041],.022,.020,"#5d515a",6);
  return m.faces;
})();
export const stageMic=instance(itemMesh({kind:"mic",style:0}),MIC_POINT[0],MIC_POINT[1]+.083,1.648,Math.PI,1,.94,.092);

export const stageGeometry=[frame,truss,decorations,audio,fixtures].map(faces=>instance(faces,0,0,0));
for(const [x,y,s] of STAGE_TREES){
  stageGeometry.push(instance(treeModel,x,y,.66,(x<7?.20:.56),s));
  for(let i=0;i<7;i++){
    const xx=x+(i-3)*.192,yy=y+.60+(i%3)*.148;
    stageGeometry.push(instance(itemMesh({kind:"gift",style:[0,7,10,17,3,5,13][i]}),xx,yy,.665,(i%5)*.24,.43+i*.023));
  }
}
