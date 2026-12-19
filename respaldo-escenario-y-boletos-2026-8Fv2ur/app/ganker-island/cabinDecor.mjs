import { CABIN_DOOR } from "./cabin.mjs";
import { hearthCenter } from "./holidayHearth.mjs";
import { instance,mesh } from "./fiestaMeshes.mjs";

const tau=Math.PI*2,cream="#ffebce",gold="#d8a958",red="#ad303d";
const green=["#214638","#305d40","#3e7146","#4a8150"],stone=["#7c6e5c","#978570","#7c7567","#9d8d76","#6a6056","#a49379"];
const each=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const oval=(n,a,b=a)=>each(n,i=>[Math.cos(i*tau/n)*a,Math.sin(i*tau/n)*b]);
const noise=n=>{const v=Math.sin(n*73.195+.71)*34191.6;return v-Math.floor(v);};
const glow={glow:true};

function twig(m,x,y,z,dx,dz,s,i){
  m.beam([x,y,z],[x+dx*s,y-.016,z+dz*s],.015,.007,green[i%4],4);
  for(let k=1;k<=5;k++){
    const r=k*.19,a=x+dx*s*r,b=z+dz*s*r,w=s*(.57-r*.35);
    m.tri([a,y-.012,b],[a+dx*w+dz*w*.54,y-.026,b+dz*w-dx*w*.54],[a+dx*w*.35,y+.016,b+dz*w*.35],green[(i+k)%4]);
    m.tri([a,y-.022,b],[a+dx*w-dz*w*.54,y-.032,b+dz*w+dx*w*.54],[a+dx*w*.36,y+.012,b+dz*w*.36],green[(i+k+1)%4]);
  }
}
function wreath(m,x,y,z,r){
  each(36,i=>{
    const t=i*tau/36,dx=Math.cos(t),dz=Math.sin(t),a=x+r*dx,b=z+r*dz;
    twig(m,a,y,b,-dz*.86+dx*.35,dx*.86+dz*.35,r*.40,i);
    twig(m,a,y+.027,b,dx*.78,dz*.78,r*.62,i+1);
    if(i%3===0)m.ellipsoid(a,y-.045,b,.027,.021,.029,i%6?"#e65556":"#e8c171",6,4);
  });
}
function bow(m,x,y,z,s,striped=false){
  for(const d of [-1,1]){
    const q=(a,b,c)=>[x+d*a*s,y+b*s,z+c*s];
    m.quad(q(.00,-.02,0),q(.185,-.067,.13),q(.28,-.029,-.018),q(.05,-.05,-.046),red);
    m.quad(q(.00,-.023,.01),q(.185,-.071,.13),q(.29,-.041,.039),q(.061,-.068,.027),striped?cream:"#df5055");
    m.quad(q(.024,-.005,-.02),q(.084,-.015,-.03),q(.19,-.055,-.288),q(.093,-.040,-.258),red);
    if(striped)m.beam(q(.061,-.028,-.036),q(.149,-.060,-.258),.022*s,.019*s,cream,5);
  }
  m.ellipsoid(x,y-.063*s,z,.053*s,.037*s,.047*s,"#d8444d",7,4);
}
function bell(m,x,y,z,s){
  m.beam([x,y,z+.08*s],[x,y,z-.037*s],.028*s,.062*s,gold,10);
  m.beam([x,y,z-.032*s],[x,y,z-.048*s],.064*s,.065*s,"#efbf6f",10);
  m.ellipsoid(x,y,z-.052*s,.020*s,.020*s,.023*s,"#8b5d38",6,4);
}
function candy(m,x,y,z,r,phase=0){
  m.medallion(x,y,z,r,r,.042,cream,18);
  for(let i=0;i<6;i++){
    const a=phase+i*tau/6,p=(f,t)=>[x+Math.cos(a+t)*r*f,y-.023,z+Math.sin(a+t)*r*f];
    m.tri(p(.06,.1),p(.51,.32),p(.95,.81),"#c63646");m.tri(p(.06,.1),p(.95,.81),p(.96,.33),"#df5359");
  }
}
function trimDoor(m,w,h,c){
  m.box(0,.0,h*.49,w,.168,h*.98,"#593f37");m.box(0,-.080,h*.50,w-.07,.083,h*.963,c);
  for(const side of [-1,1]){
    m.box(side*w*.489,-.103,h*.50,.111,.081,h,cream);m.box(side*w*.434,-.144,h*.49,.025,.023,h*.92,"#e8cda6");
  }
  m.box(0,-.104,h-.024,w+.068,.091,.081,cream);
  m.box(0,-.132,.032,w+.11,.239,.065,"#a27c5c");
  m.box(-w*.31,-.143,h*.408,.046,.037,.140,gold);
  m.ellipsoid(-w*.31,-.172,h*.431,.035,.026,.033,"#ffdf8f",7,4);
}
function candyColumn(m,x,y,h){
  const n=12,rows=39;
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const p=(k,l)=>[x+.068*Math.cos(k*tau/n),y+.068*Math.sin(k*tau/n),.082+h*l/rows];
    m.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),((i+Math.floor(j*1.64))%12)<5?"#c33641":cream);
  }
}
const cookieDoor=(()=>{
  const m=mesh();trimDoor(m,1.54,2.29,"#a36542");
  m.box(0,-.124,1.104,1.20,.018,2.013,"#a66843",{pattern:"crumb",ink:"#d29567"});
  for(const s of [-1,1]){
    candyColumn(m,s*.649,-.192,2.032);
    m.box(s*.939,-.062,1.22,.268,.115,1.88,"#d9bb96");
    m.box(s*.939,-.127,1.22,.183,.027,1.702,"#5b4e3d");
    for(let i=0;i<4;i++)m.box(s*.939,-.148,.59+i*.422,.149,.018,.365,i%2?"#ba8b60":"#c39868",{pattern:"line",ink:"#e6b989"});
  }
  m.box(0,-.176,1.895,1.235,.107,.255,"#f7e6d4");
  for(let i=0;i<11;i++){
    const x=(i-5)*.101,z=2.022+.155*Math.cos(x*2.5);
    m.ellipsoid(x,-.205,z,.058,.036,.089,i%2?"#e15455":"#ffeed3",7,4);
  }
  candy(m,-.401,-.257,1.895,.116,.27);candy(m,.392,-.257,1.895,.116,.97);candy(m,.004,-.260,1.862,.099,.51);
  for(const [x,z,c] of [[-.252,1.972,"#e5474b"],[.001,2.001,"#4a9cbc"],[.234,1.985,"#eab64e"],[-.186,1.835,"#4c8954"],[.211,1.835,"#628d52"]])
    m.ellipsoid(x,-.271,z,.049,.028,.053,c,8,5);
  wreath(m,0,-.189,1.248,.263);bow(m,0,-.263,1.493,.91);bell(m,0,-.277,1.254,1.01);
  const nodes=[[-.432,.69],[.432,.69],[.432,.222],[-.432,.222]];
  const cross=(a,b)=>m.beam([a[0],-.177,a[1]],[b[0],-.177,b[1]],.025,.025,cream,7);
  nodes.forEach((p,i)=>{cross(p,nodes[(i+1)%4]);m.medallion(p[0],-.208,p[1],.040,.040,.033,["#4c9bc8","#d54c58","#6a9a50","#dbb049"][i],10);});
  cross(nodes[0],nodes[2]);cross(nodes[1],nodes[3]);
  return m.faces;
})();

const pineDoor=(()=>{
  const m=mesh();trimDoor(m,1.53,2.33,"#6e745c");
  for(const s of [-1,1]){
    m.box(s*.325,-.131,1.21,.053,.020,1.93,"#505748");
    for(const z of [.251,2.127])m.box(s*.163,-.137,z,.312,.023,.041,"#9b9879");
    m.box(s*.344,-.145,1.23,.018,.019,1.90,"#9b9879");
  }
  each(13,i=>{
    const z=.46+i*.117,x=Math.sin(i*1.4)*.065;
    twig(m,x,-.194,z,(i%2?1:-1)*.86,-.46,.219,i);
    twig(m,x,-.178,z,(i%2?-1:1)*.74,-.72,.192,i+1);
    if(i%2===0){m.ellipsoid(x-.107,-.222,z+.014,.026,.022,.024,"#cf424b",6,4);m.ellipsoid(x+.079,-.229,z-.022,.025,.020,.022,"#ab303c",6,4);}
  });
  for(let j=0;j<5;j++)bell(m,-.043+.095*Math.sin(j*1.4),-.270,.54+j*.226,.74+j*.061);
  bow(m,0,-.280,1.835,1.32,true);
  const arch=oval(20,.64,.24).filter(([,v])=>v>=-.002);
  for(let i=0;i<arch.length-1;i++){
    const [x,z]=arch[i],[a,b]=arch[i+1];
    m.tri([0,-.084,2.355],[x,-.090,z+2.355],[a,-.090,b+2.355],i%2?"#926b49":"#a6774c");
    m.beam([x,-.113,z+2.355],[a,-.113,b+2.355],.021,.019,"#674936",5);
  }
  for(const s of [-1,1]){
    m.box(s*.989,-.108,1.68,.104,.080,.302,"#674b3d");
    m.box(s*.989,-.168,1.669,.067,.082,.169,"#f0bf74",glow);
    m.beam([s*.989,-.173,1.80],[s*.989,-.173,1.75],.009,.062,"#8c6c40",8);
  }
  return m.faces;
})();

function bricks(m,a,b,z0,z1,y,depth,seed){
  if(b-a<.042||z1-z0<.039)return;
  for(let j=0;j<Math.ceil((b-a)/.212);j++){
    const x=a+j*.212,v=Math.min(b,x+.206);if(v-x<.029)continue;
    const edge=noise(seed+j)*.016;
    m.box((x+v)/2,y+edge,(z0+z1)/2,v-x,depth,z1-z0,stone[Math.floor(noise(seed*13+j*7)*stone.length)],{pattern:"stone",ink:"#c4aa85"});
  }
}
const chimney=(()=>{
  const m=mesh();
  m.box(0,-.346,.091,2.95,.725,.182,"#756552",{pattern:"stone",ink:"#a99a81"});
  m.box(0,-.376,.163,2.81,.689,.065,"#a2937b",{pattern:"stone",ink:"#7c6b5c"});
  m.box(0,-.128,.68,1.64,.145,1.01,"#282021",{pattern:"stone",ink:"#625145"});
  for(const s of [-1,1]){
    m.box(s*1.117,-.370,.751,.708,.688,1.167,"#585044");
    m.box(s*.800,-.367,.508,.072,.505,.734,"#50413a",{pattern:"stone",ink:"#8c6c50"});
  }
  for(let n=0;n<9;n++){
    const z=.181+n*.128,h=z+.116,mid=(z+h)/2;
    const slot=mid<.72?.774:mid>=1.15?0:.774*Math.sqrt(Math.max(0,1-((mid-.72)/.43)**2));
    bricks(m,-1.488,-slot,z,h,-.691,.058,n*91);bricks(m,slot,1.488,z,h,-.691,.058,n*142+172);
    for(const s of [-1,1])for(let j=0;j<4;j++){
      m.box(s*(1.465-noise(j+n*37)*.013),-.10-j*.164,z+.062,.048,.153,.121,stone[(n+j+2)%stone.length],{pattern:"stone",ink:"#b2a18c"});
    }
  }
  const ring=(r,c)=>[.771*Math.cos(c)*r,-.729,.719+.433*Math.sin(c)*r];
  for(let i=0;i<13;i++){
    const a=i*Math.PI/13+.016,b=(i+1)*Math.PI/13-.016;
    m.quad(ring(1.00,a),ring(1.00,b),ring(1.143,b),ring(1.143,a),stone[(i+2)%stone.length]);
  }
  m.box(0,-.375,1.335,2.98,.779,.156,"#825034",{pattern:"wood",ink:"#503321"});
  m.box(0,-.405,1.428,3.01,.756,.079,"#9b6440",{pattern:"wood",ink:"#c69359"});
  m.box(0,-.246,2.137,1.80,.490,1.362,"#675947");
  for(let z=1.479,i=0;z<2.82;i++,z+=.123){
    bricks(m,-.901,.900,z,z+.115,-.496,.046,812+i*81);
    for(const s of [-1,1])for(let j=0;j<3;j++)m.box(s*.898,-.086-j*.141,z+.052,.036,.135,.115,stone[(i+j)%stone.length],{pattern:"stone",ink:"#a9967f"});
  }
  m.box(0,-.252,2.846,1.89,.533,.057,"#8c7963");
  wreath(m,0,-.537,2.115,.405);bow(m,0,-.612,2.374,1.05,true);
  each(32,i=>{
    const x=(i-15.5)*.089,z=1.482+.029*Math.sin(i*.53);
    twig(m,x,-.753,z,.87,-.23,.148,i);
    if(i%3===0)m.ellipsoid(x,-.798,z-.017,.025,.022,.027,i%5?"#ffc778":"#f66b60",6,4,{glow:true,blink:i*.52});
  });
  for(const s of [-1,1]){
    m.box(s*1.140,-.759,1.077,.171,.070,.253,"#a83043",{pattern:"grid",ink:"#d76057"});
    m.ellipsoid(s*1.084,-.773,.944,.146,.057,.086,"#a53042",7,4);
    m.box(s*1.139,-.792,1.221,.208,.065,.061,cream,{pattern:"dot",ink:"#d3aa80"});
  }
  for(const [x,y,z,r] of [[-.43,-.415,.292,.068],[-.183,-.416,.256,.077],[.143,-.418,.268,.075],[.403,-.43,.284,.070]]){
    m.beam([x-.08,y-.171,z],[x+.081,y+.159,z+.012],r,r*.95,"#713b29",8);
    m.medallion(x-.086,y-.173,z,r*.80,r*.76,.007,"#bb7543",10);
  }
  return m.faces;
})();

const flame=(()=>{
  const m=mesh();
  for(const [r,h,c] of [[.104,.65,"#d43d24"],[.080,.49,"#ff8c31"],[.055,.34,"#ffd667"],[.028,.231,"#ffe0a2"]]){
    for(const q of [0,1]){
      const p=(x,y,z)=>q?[y,x,z]:[x,y,z];
      m.tri(p(-r,0,0),p(r,0,.035),p(.047,0,h),c,glow);
      m.tri(p(-r,0,0),p(-r*.90,0,h*.55),p(.047,0,h),c,{glow:true,alpha:.41});
    }
  }
  return m.faces;
})();
const ember=(()=>{const m=mesh();m.ellipsoid(0,0,0,.019,.019,.025,"#ffc362",5,3,glow);return m.faces;})();

export function cabinDecor(at,reduced=false){
  const t=(at%30_000)/1000,cy=hearthCenter("cabin"),c=CABIN_DOOR.center;
  return [instance(cookieDoor,c,8.88,0),instance(pineDoor,c,.118,0,Math.PI),instance(chimney,0,cy,0,Math.PI/2),
    ...each(7,i=>{
      const flicker=reduced?.82:.61+.38*Math.sin(t*5.1+i*2.43)**2;
      return instance(flame,.365+(i%3)*.08,cy+(i-3)*.156,.258,i*.45,.70+.21*noise(i),.14*Math.sin(t*3+i),0,flicker);
    }),
    ...(reduced?[]:each(12,i=>{
      const p=(t*.88+i*.17)%1;
      return instance(ember,.424+i%3*.074,cy+(noise(i+4)-.5)*.84+Math.sin(i+t+p)*.13,.30+p*.75,i*.7,.32+.54*(1-p));
    }))];
}
export const stagePineDoor=instance(pineDoor,CABIN_DOOR.center,8.88,0);
