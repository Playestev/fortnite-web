import { MENU,ICE_FLAVORS } from "./banquetCatalog.mjs";

const gold="#c5964d",cream="#fae4bd",ta=Math.PI*2;
export const circle=(n,x,y=x)=>Array.from({length:n},(_,i)=>[x*Math.cos(i*ta/n),y*Math.sin(i*ta/n)]);
const jitter=i=>{const a=Math.sin(i*41.778+1.781)*27836.9;return a-Math.floor(a);};

function crockery(m,x,y,z,rx,ry){
  m.prism(circle(14,rx,ry),x,y,z,.030,"#dad7c5",null,.014);
  const a=circle(16,rx*.96,ry*.96),b=circle(16,rx*.76,ry*.76);
  for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length,p=(q,t,h)=>[x+q[t][0],y+q[t][1],z+h];
    m.quad(p(a,i,.045),p(a,j,.045),p(b,j,.028),p(b,i,.028),i%2?"#f5edda":"#fff2d9");
    m.beam(p(a,i,.043),p(a,j,.043),.004,.004,gold,4);
  }
}

function bread(m){
  m.ellipsoid(0,0,.076,.193,.105,.080,"#b56427",11,6,{pattern:"dot",ink:"#db9e55"});
  m.ellipsoid(-.025,-.015,.092,.166,.081,.058,"#d5964b",10,5);
  for(const x of [-.090,-.025,.040,.102]){
    m.beam([x-.019,-.047,.142],[x+.025,.046,.147],.016,.009,"#f2bf79",6);
    m.beam([x-.023,-.032,.150],[x+.013,.040,.155],.006,.004,"#f9d6a1",5);
  }
  for(let i=0;i<12;i++){
    const x=(jitter(i)-.5)*.24,y=(jitter(i+20)-.5)*.099;
    m.ellipsoid(x,y,.147-Math.abs(x)*.13,.008,.003,.003,cream,4,3);
  }
}

function cup(m,i){
  const coffee=i===3,beer=i===2,base=coffee?"#f1e7d3":beer?"#c08f2a":"#a22d37";
  const radius=beer?.092:coffee?.079:.087,h=beer?.272:coffee?.175:.224;
  m.prism(circle(12,radius*.93),0,0,0,.033,coffee?"#b96847":beer?"#d19c4f":"#833343",null,.007);
  const outer=circle(12,radius),inner=circle(12,radius*.85),foot=circle(12,radius*.82);
  for(let j=0;j<outer.length;j++){
    const k=(j+1)%outer.length,p=(r,n,z)=>[r[n][0],r[n][1],z];
    const c=coffee?j%3?base:"#ead9be":beer?j===2||j===5?"#edd596":MENU[i].base:j%3?base:"#c65754";
    m.quad(p(foot,j,.026),p(foot,k,.026),p(outer,k,h),p(outer,j,h),c,beer?null:{pattern:coffee?"snow":"dot",ink:coffee?"#b96351":"#e7ad8c"});
    m.quad(p(outer,j,h),p(outer,k,h),p(inner,k,h-.008),p(inner,j,h-.008),beer?"#fff0c2":coffee?"#fbefda":gold);
    m.quad(p(inner,j,h-.008),p(inner,k,h-.008),p(inner,k,h-.038),p(inner,j,h-.038),MENU[i].base);
    m.tri([0,0,h-.031],p(inner,j,h-.031),p(inner,k,h-.031),coffee?"#563226":beer?"#eee2a9":"#993b34");
  }
  let a=[radius*.93,.008,h*.80];
  for(let j=0;j<=9;j++){
    const t=j*Math.PI/9,b=[radius*(.93+.62*Math.sin(t)),.008,h*(.46+.32*Math.cos(t))];
    if(j)m.beam(a,b,.014,.014,coffee?"#e1c4a1":beer?"#dab65d":"#bd5260",6);a=b;
  }
  if(beer){
    for(let j=0;j<8;j++){
      const t=j*ta/8;m.ellipsoid(Math.cos(t)*radius*.70,Math.sin(t)*radius*.72,h-.012,.026,.025,.018+jitter(j)*.018,"#fff0cb",6,3);
    }
  }else if(coffee){
    m.ellipsoid(.009,-.005,h-.027,.039,.018,.005,"#c19064",7,3);
    m.ellipsoid(.022,.005,h-.024,.016,.013,.004,"#dcb383",6,3);
  }else{
    for(let j=0;j<5;j++)m.ellipsoid((jitter(j)-.5)*.10,(jitter(j+8)-.5)*.09,h-.026,.012,.012,.009,j%2?"#e5a83d":"#d67847",5,3);
    m.beam([.036,.034,h-.028],[.057,.061,h+.031],.009,.006,"#956044",5);
    m.beam([.048,.029,h-.025],[.067,.047,h+.024],.008,.006,"#b2774f",5);
  }
}

function turkey(m){
  crockery(m,0,0,0,.226,.152);
  m.beam([-.108,0,.115],[.170,0,.110],.062,.022,"#d39252",9);
  m.ellipsoid(-.074,0,.120,.136,.094,.076,"#a95631",11,6,{pattern:"dot",ink:"#d88650"});
  m.ellipsoid(-.071,-.024,.159,.098,.072,.040,"#c97942",9,5);
  m.beam([.072,0,.114],[.181,0,.100],.027,.017,"#f1d7a1",8);
  for(const s of [-1,1])m.ellipsoid(.182,s*.018,.100,.034,.023,.023,"#f1d8aa",7,4);
  for(let j=0;j<6;j++)m.beam([-.128+j*.038,-.07,.153],[ -.106+j*.037,-.023,.174],.004,.003,"#7f432d",4);
  for(let i=0;i<5;i++)m.ellipsoid(-.066+i*.035,.095,.057,.016,.011,.011,i%2?"#9b2731":"#476a39",6,3);
}

function dinner(m){
  crockery(m,0,0,0,.241,.173);
  for(let i=0;i<4;i++){
    m.ellipsoid(-.075+i*.040,-.065,.062+i*.006,.068,.061,.030,"#a75d47",8,4);
    m.ellipsoid(-.079+i*.040,-.064,.083+i*.006,.053,.052,.016,i%2?"#cd8a67":"#c47c58",8,4);
    m.beam([-.11+i*.039,-.086,.087+i*.007],[-.074+i*.04,-.051,.094+i*.007],.007,.005,"#7b4937",4);
  }
  for(let i=0;i<6;i++){
    const t=i*ta/6,x=-.100+Math.cos(t)*.033,y=.065+Math.sin(t)*.033;
    m.ellipsoid(x,y,.079+(i%2)*.016,.047,.044,.044,i%3?"#f4d9a0":"#fff0b9",7,4);
  }
  m.ellipsoid(-.102,.068,.133,.026,.020,.007,"#d59952",6,3);
  for(let i=0;i<15;i++){
    const x=.058+jitter(i)*.101,y=.012+jitter(i+20)*.102,z=.049+jitter(i+10)*.023;
    const c=["#6f982e","#dc8836","#3f752f","#9bac49"][i%4];
    if(i%4===1)m.box(x,y,z,.029,.025,.030,c);else m.ellipsoid(x,y,z,.020,.019,.019,c,5,3);
  }
}

function tamales(m){
  crockery(m,0,0,0,.249,.162);
  for(let i=0;i<3;i++){
    const y=(i-1)*.058,x=(i%2)*-.018,z=.075+(i%2)*.021;
    const a=[x-.18,y,z],b=[x+.10,y,z+.010];
    m.beam(a,b,.048,.046,i===0?"#a67b41":"#bd9755",7);
    m.beam(b,[x+.153,y,z+.006],.040,.025,"#bd9556",7);
    m.beam([x+.031,y,z+.003],[x+.052,y,z+.003],.049,.048,"#e0bd80",7);
    for(let j=-2;j<=2;j++){
      const offset=j*.012;
      m.beam([x-.169,y+offset,z+.043-Math.abs(j)*.005],[x+.118,y+offset*.68,z+.049-Math.abs(j)*.005],.003,.002,j%2?"#e4bc72":"#967040",4);
    }
    if(i===1)m.ellipsoid(x-.125,y-.010,z+.034,.070,.036,.024,"#f0d389",8,5);
  }
  m.ellipsoid(-.092,-.041,.122,.026,.019,.012,"#b76637",7,4);
}

function cake(m){
  crockery(m,0,0,0,.200,.166);
  const C=[[-.151,.103],[.155,.105],[.128,.012],[.080,-.074],[.023,-.128]];
  for(let i=0;i<4;i++){
    const z=.034+i*.035,c=i%2?"#f5c8c3":i?"#ab4a46":"#a56b43";
    m.prism(C,0,0,z,.034,c,{pattern:i%2?"dot":"crumb",ink:i%2?"#cf827d":"#d68563"});
  }
  m.prism(C,0,0,.167,.023,"#ffebdb",null,.010);
  for(let i=0;i<6;i++)m.ellipsoid(-.112+i*.043,.086,.195,.019,.018,.018,i%2?"#fff2e0":"#eab9b7",6,4);
  for(const [x,y,s] of [[-.031,.033,.022],[.008,.040,.023],[.042,.014,.018]]){
    m.ellipsoid(x,y,.218,s,s,s*1.1,"#c52b42",7,4,{pattern:"dot",ink:"#ee715f"});
    m.beam([x,y,.232],[x+.020,y-.008,.237],.009,.004,"#3b7951",4);
  }
}

function cone(m,i){
  const a=ICE_FLAVORS[i],base=a.base,highlight=a.highlight;
  const low=circle(12,.018),top=circle(12,.093);
  for(let j=0;j<12;j++){
    const k=(j+1)%12,p=(r,n,z)=>[...r[n],z];
    m.quad(p(low,j,0),p(low,k,0),p(top,k,.22),p(top,j,.22),j%3?"#be793b":"#d38f48",{pattern:"grid",ink:"#8f552c"});
  }
  m.beam([0,0,.210],[0,0,.232],.090,.091,"#db9c54",11);
  const levels=[[.248,.090],[.294,.082],[.339,.065],[.380,.038],[.410,.016]];
  for(const [j,[z,r]] of levels.entries())m.ellipsoid(.015*j/5,-.015*j/4,z,r,r,.038,j%2&&a.twist?"#fff0cc":j%2?highlight:base,10,5);
  const sprinkles=["#d83f61","#64b96b","#a164ce","#ffc457","#5dcce8","#fff8d4"];
  for(let n=0;n<25;n++){
    const j=n%levels.length,[z,r]=levels[j],t=n*2.39996+jitter(n+i*4)*.63,z0=z+(jitter(n+41)-.5)*.036;
    const x=.015*j/5+Math.cos(t)*r,y=-.015*j/4+Math.sin(t)*r;
    m.beam([x,y,z0],[x-Math.sin(t)*.009,y+Math.cos(t)*.009,z0+.013],.004,.004,sprinkles[(n+i*3+(a.twist?1:0))%sprinkles.length],4);
  }
}

export function makeBanquetItems(mesh){
  const food=MENU.map((_,i)=>{const m=mesh();if(i===0)bread(m);else if(i<4)cup(m,i);else if(i===4)turkey(m);else if(i===5)dinner(m);else if(i===6)tamales(m);else cake(m);return m.faces;});
  const ice=ICE_FLAVORS.map((_,i)=>{const m=mesh();cone(m,i);return m.faces;});
  return {food,ice};
}
