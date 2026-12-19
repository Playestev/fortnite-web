import { DROP_POINTS, GIFT_PILE, GIFTS, PAINTINGS, PINATA, STICKS, STICK_COLORS, TREE, TREATS, dropStyle, hasDrop, pinataAt } from "./fiestaCatalog.mjs";

const TAU=Math.PI*2,clamp=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const tint=(hex,n)=>"#"+hex.slice(1).match(/../g).map(v=>clamp(Math.round(parseInt(v,16)+n),0,255).toString(16).padStart(2,"0")).join("");
const mix=(a,b,t)=>a+(b-a)*t;
const seq=n=>Array.from({length:n},(_,i)=>i);
const rand=(a,b=4)=>{const v=Math.sin(a*13.697+b*73.929)*48593.27;return v-Math.floor(v);};
const unit=a=>{const d=Math.hypot(...a)||1;return a.map(v=>v/d);};
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const ring=(n,rx,ry,phase=0)=>seq(n).map(i=>[Math.cos(phase+i*TAU/n)*rx,Math.sin(phase+i*TAU/n)*ry]);

function mesh(){
  const faces=[];
  const tri=(a,b,c,color,material=null,uv=null)=>faces.push({v:[a,b,c],color,material,uv});
  const quad=(a,b,c,d,color,material=null)=>{
    tri(a,b,c,color,material,[[0,1],[1,1],[1,0]]);
    tri(a,c,d,color,material,[[0,1],[1,0],[0,0]]);
  };
  function box(x,y,z,w,d,h,c,m=null){
    const X=x+w/2,Y=y+d/2,Z=z+h/2;x-=w/2;y-=d/2;z-=h/2;
    const a=[x,y,z],b=[X,y,z],e=[x,Y,z],f=[X,Y,z],A=[x,y,Z],B=[X,y,Z],E=[x,Y,Z],F=[X,Y,Z];
    quad(a,b,B,A,c,m);quad(b,f,F,B,tint(c,-7),m);quad(f,e,E,F,tint(c,-13),m);quad(e,a,A,E,tint(c,-4),m);
    quad(A,B,F,E,tint(c,15),m);quad(e,f,b,a,tint(c,-18),m);
  }
  function prism(outline,x,y,z,h,c,m=null,bevel=0){
    const rows=outline.map(([a,b])=>[[x+a,y+b,z],[x+a,y+b,z+Math.max(h*.45,h-bevel)],[x+a*(bevel?.94:1),y+b*(bevel?.94:1),z+h]]);
    for(const [i,[a,b,d]] of rows.entries()){
      const [A,B,D]=rows[(i+1)%rows.length];
      quad(a,A,B,b,c,m);if(bevel)quad(b,B,D,d,tint(c,12),m);
      tri([x,y,z+h],d,D,tint(c,13),m,[[.5,.5],[.02,i/rows.length],[.98,(i+1)/rows.length]]);
      tri([x,y,z],A,a,tint(c,-22));
    }
  }
  function medallion(x,y,z,rx,rz,depth,color,n=20){
    const l=ring(n,rx,rz);
    for(const [i,[a,b]] of l.entries()){
      const [c,d]=l[(i+1)%n],p=[x+a,y-depth/2,z+b],q=[x+c,y-depth/2,z+d],P=[x+a,y+depth/2,z+b],Q=[x+c,y+depth/2,z+d];
      tri([x,y-depth/2,z],p,q,color);quad(q,p,P,Q,tint(color,-15));tri([x,y+depth/2,z],Q,P,tint(color,-9));
    }
  }
  function ellipsoid(x,y,z,rx,ry,rz,c,n=9,steps=6,m=null){
    const row=i=>{const p=-Math.PI/2+Math.PI*i/steps;return seq(n).map(j=>{
      const a=TAU*j/n;return [x+rx*Math.cos(p)*Math.cos(a),y+ry*Math.cos(p)*Math.sin(a),z+rz*Math.sin(p)];
    });};
    let low=row(0);
    for(let i=1;i<=steps;i++){
      const high=row(i);
      for(let j=0;j<n;j++){const k=(j+1)%n;quad(low[j],low[k],high[k],high[j],tint(c,(i/steps-.35)*12),m);}
      low=high;
    }
  }
  function beam(a,b,r1,r2,c,n=7){
    const axis=unit(b.map((v,i)=>v-a[i])),u=unit(cross(axis,Math.abs(axis[2])<.93?[0,0,1]:[0,1,0])),v=cross(axis,u);
    const row=(p,r)=>seq(n).map(i=>{const t=i*TAU/n;return p.map((k,j)=>k+r*(u[j]*Math.cos(t)+v[j]*Math.sin(t)));});
    const from=row(a,r1),to=row(b,r2);
    for(let i=0;i<n;i++){
      const next=(i+1)%n;quad(from[i],from[next],to[next],to[i],c);
      if(r1>0)tri(a,from[next],from[i],tint(c,-9));if(r2>0)tri(b,to[i],to[next],tint(c,12));
    }
  }
  return {faces,tri,quad,box,prism,medallion,ellipsoid,beam};
}

function ribbon(m,x,y,z,r,c){
  // Thick knots and two hollow loops, laid against the wrapping.
  m.ellipsoid(x,y,z+r*.18,r*.37,r*.29,r*.24,tint(c,8),7,4);
  for(const side of [-1,1]){
    const points=[[x,y,z],[x+r*.51*side,y-r*.23,z+r*.44],[x+r*side,y-r*.035,z+r*.35],
      [x+r*.69*side,y+r*.27,z+r*.12],[x,y,z]];
    for(let i=0;i<4;i++){
      const a=points[i],b=points[i+1],w=r*.22;
      m.quad([a[0],a[1]-w,a[2]],[a[0],a[1]+w,a[2]],[b[0],b[1]+w,b[2]],[b[0],b[1]-w,b[2]],i===1?tint(c,20):c);
    }
    m.quad([x,y,z],[x+.15*r*side,y,z],[x+.63*r*side,y-r*.72,z-.032],[x+.37*r*side,y-r*.77,z-.03],tint(c,-11));
  }
}

function giftModel(i,mini=false){
  const {w,d,h,base,ribbon:band,shape,pattern}=GIFTS[i],m=mesh(),material={pattern};
  const r=Math.min(w,d),b=r*.115;
  const squares=new Set(["box","book","chest","tower"]);
  if(squares.has(shape)){
    m.box(0,0,h*.49,w,d,h*.98,base,material);
    m.box(0,0,h*.91,w*1.04,d*1.04,Math.min(.09,h*.24),tint(base,12),material);
    if(shape==="book")m.box(w*.17,0,h*.48,w*.69,d*1.006,h*.60,tint(base,28),{pattern:"line"});
    if(shape==="chest")m.ellipsoid(0,0,h*.94,w*.51,d*.51,h*.21,tint(base,15),10,4,material);
    if(shape==="tower")m.box(0,0,h*.63,w*1.065,d*1.065,.054,tint(band,-7));
  }else if(shape==="orb"||shape==="bag"||shape==="bell"){
    m.ellipsoid(0,0,h*.46,w/2,d/2,h*.48,base,12,7,material);
    if(shape==="bag")m.prism(ring(9,w*.25,d*.26),0,0,h*.79,h*.26,tint(base,12),material,.025);
    if(shape==="bell")m.prism(ring(10,w*.51,d*.52),0,0,0,h*.19,tint(base,10),material,.018);
  }else if(shape==="pyramid"){
    const o=ring(4,w*.66,d*.66,Math.PI/4);
    for(const [j,[x,y]] of o.entries()){
      const [X,Y]=o[(j+1)%4];m.tri([x,y,0],[X,Y,0],[0,0,h],base,material,[[0,1],[1,1],[.5,0]]);
    }
  }else if(shape==="cracker"){
    m.beam([-w*.50,0,h*.47],[w*.50,0,h*.47],d*.48,d*.48,base,10);
    for(const s of [-1,1]){
      m.beam([s*w*.26,0,h*.47],[s*w*.41,0,h*.47],d*.25,d*.48,band,8);
      m.beam([s*w*.25,0,h*.47],[s*w*.29,0,h*.47],d*.41,d*.41,tint(base,18),8);
    }
  }else{
    const shapeRing=shape==="star"?seq(10).map(j=>{const a=j*TAU/10-Math.PI/2,r=j%2?.52:1;return [Math.cos(a)*w*.54*r,Math.sin(a)*d*.55*r];}):
      shape==="heart"?seq(18).map(j=>{const a=TAU*j/18;return [Math.sin(a)**3*w*.52,(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))*d*.029];}):
      ring(shape==="hex"?6:shape==="oct"?8:14,w*.50,d*.50);
    m.prism(shapeRing,0,0,0,h,base,material,Math.min(.055,h*.14));
  }
  const isSoft=["orb","bag","bell","pyramid","heart","star","cracker"].includes(shape);
  const top=h*(shape==="chest"?1.15:shape==="bag"?1.04:.98);
  if(!isSoft){
    m.box(0,0,top+.018,b,d*1.03,.032,band);
    m.box(0,0,top+.015,w*1.04,b,.029,tint(band,-2));
    for(const s of [-1,1]){
      m.box(0,s*d*.503,h*.46,b,.021,h*.92,band);
      if(squares.has(shape))m.box(s*w*.503,0,h*.46,.022,b,h*.92,band);
    }
  }
  ribbon(m,0,0,top,mini?r*.31:r*.36,band);
  if(!mini)m.box(w*.17,-d*.16,top+.012,w*.11,d*.14,.013,"#f1dcc2");
  return m.faces;
}

function candyModel(i){
  const c=TREATS[i],m=mesh();
  if(c.kind==="ornament"){
    m.ellipsoid(0,0,.149,.133,.13,.136,c.base,14,8,{pattern:c.pattern,ink:c.highlight});
    m.prism(ring(8,.053,.051),0,0,.271,.033,"#c49d60");
    m.beam([-.028,0,.30],[-.021,0,.337],.008,.008,"#e8c280",5);
    m.beam([-.021,0,.337],[.022,0,.337],.008,.008,"#e8c280",5);
    m.beam([.022,0,.337],[.029,0,.298],.008,.008,"#e8c280",5);
    m.ellipsoid(-.047,-.106,.217,.021,.009,.040,tint(c.highlight,20),7,4);
  }else if(c.kind==="cane"){
    const nodes=seq(11).map(j=>[.075,0,.024+j*.022]);
    for(let j=1;j<=12;j++){const a=Math.PI*j/13;nodes.push([.075*Math.cos(a),0,.236+.075*Math.sin(a)]);}
    for(let j=1;j<nodes.length;j++)m.beam(nodes[j-1],nodes[j],.030,.030,j%4<2?c.base:c.highlight,8);
    m.ellipsoid(...nodes.at(-1),.03,.03,.03,c.highlight,7,4);
    ribbon(m,.073,-.016,.159,.071,i%2?"#27804e":"#3c9b60");
  }else{
    m.ellipsoid(0,0,.091,.099,.061,.064,c.base,9,6,{pattern:c.pattern,ink:c.highlight});
    for(const s of [-1,1]){
      m.beam([s*.072,0,.09],[s*.148,0,.09],.023,.047,c.highlight,5);
      m.beam([s*.088,0,.09],[s*.098,0,.09],.032,.032,tint(c.base,-10),7);
    }
    m.ellipsoid(0,-.049,.120,.035,.013,.018,tint(c.highlight,12),7,4);
  }
  return m.faces;
}

function stickModel(){
  const m=mesh();
  m.beam([0,0,0],[0,0,1.30],.029,.025,STICK_COLORS[0],9);
  for(let i=0;i<7;i++){
    const y=.21+i*.143,c=STICK_COLORS[1+i];
    m.beam([0,0,y],[0,0,y+.148],.037,.042,c,10);
    for(let j=0;j<10;j++){
      const a=j*TAU/10+i*.6,b=a+.36;
      m.quad([Math.cos(a)*.036,Math.sin(a)*.036,y+.13],[Math.cos(b)*.038,Math.sin(b)*.038,y+.13],
        [Math.cos(b+.39)*.061,Math.sin(b+.39)*.061,y+.023],[Math.cos(a+.22)*.056,Math.sin(a+.22)*.056,y-.011],tint(c,j%2?16:-17));
    }
  }
  for(let i=0;i<6;i++)m.beam([0,0,.028+i*.029],[0,0,.038+i*.029],.034,.034,tint(STICK_COLORS[0],19),8);
  return m.faces;
}

const brown="#9d5a3a",dark="#5a3426",cream="#f4dbab",hoof="#382a2a";
function sections(m,x,z,rx,rz,front,rows,seed){
  // Individually cut crepe tabs. Seen obliquely these leave an actual lip.
  for(let row=0;row<rows;row++){
    const zz=z-rz+(row+.6)*2*rz/rows,limits=Math.sqrt(Math.max(.06,1-((zz-z)/rz)**2))*rx;
    const count=Math.max(3,Math.floor(limits*33));
    for(let j=0;j<count;j++){
      const a=x-limits+j*limits*2/count,b=a+limits*2/count*.97;
      const depth=rand(j+row*37,seed),c=tint(brown,-14+29*depth+(row%2)*4),height=2*rz/rows;
      m.quad([a,front,zz],[b,front,zz],[b-.004,front-.014-depth*.01,zz-height*.64],[a+.004,front-.015,zz-height*(.59+depth*.18)],c);
    }
  }
}
function pinataMesh(){
  const m=mesh();
  m.medallion(0,0,.61,.43,.60,.52,dark);m.medallion(0,-.015,.63,.407,.563,.544,brown);
  m.medallion(.055,0,1.36,.56,.442,.56,dark);m.medallion(.055,-.01,1.36,.532,.421,.58,brown);
  sections(m,0,.65,.397,.545,-.295,21,2);
  sections(m,.055,1.36,.520,.412,-.312,16,3);
  for(const s of [-1,1]){
    const x=s*.39;
    m.medallion(x,-.03,.28,.195,.199,.48,dark,16);
    m.medallion(x,-.16,.271,.163,.157,.252,hoof,16);
    m.medallion(s*.17,-.045,.126,.165,.117,.47,hoof,15);
    m.medallion(s*.17,-.253,.151,.131,.075,.028,tint(hoof,13),14);
    const p=[s*.34,-.03,1.61],end=[s*.718,-.003,1.86];
    m.beam(p,end,.151,.070,brown,8);
    m.tri([s*.30,-.170,1.65],[s*.72,-.064,1.89],[s*.61,-.103,1.65],dark);
    m.tri([s*.337,-.180,1.665],[s*.672,-.086,1.852],[s*.572,-.121,1.661],cream);
    // Rounded branching antlers, not a front-only shape.
    const foot=[s*.27,.022,1.68],fork=[s*.48,.037,2.06],b=[s*.72,.059,2.18];
    m.beam(foot,fork,.117,.101,brown,9);m.beam(fork,b,.100,.075,tint(brown,6),9);
    m.beam(b,[s*.742,.056,2.39],.078,.053,brown,8);
    m.beam(fork,[s*.46,.017,2.343],.089,.060,tint(brown,7),9);
    m.ellipsoid(s*.46,.017,2.343,.061,.061,.075,tint(brown,8),8,5);
    m.ellipsoid(s*.742,.056,2.39,.053,.055,.061,tint(brown,12),8,5);
    m.beam([s*.562,.051,2.117],[s*.797,.043,2.156],.078,.048,tint(brown,7),8);
  }
  m.medallion(0,-.301,.58,.154,.232,.035,dark);m.medallion(0,-.327,.59,.136,.216,.026,cream);
  m.medallion(.061,-.312,1.25,.416,.246,.041,dark);m.medallion(.067,-.341,1.25,.394,.221,.045,cream);
  m.medallion(-.239,-.374,1.205,.057,.041,.013,"#e9a48b",13);
  m.medallion(.299,-.376,1.252,.064,.046,.019,"#eaa089",15);
  for(const [x,z] of [[-.217,1.482],[.251,1.522]]){
    m.medallion(x,-.334,z,.042,.057,.049,"#281e24",13);
    m.medallion(x+.013,-.367,z+.020,.010,.015,.014,"#f9e6c1",10);
  }
  m.ellipsoid(.102,-.409,1.303,.145,.089,.100,"#bb213d",14,9);
  m.ellipsoid(.075,-.489,1.346,.035,.011,.014,"#ffe5dc",9,5);
  const lip=[[-.242,-.391,1.201],[-.185,-.392,1.170],[-.117,-.395,1.153],[-.064,-.396,1.166]];
  for(let i=1;i<lip.length;i++)m.beam(lip[i-1],lip[i],.009,.009,dark,5);
  m.box(0,-.298,1.012,.439,.097,.104,"#a92b37");
  m.medallion(.206,-.352,.921,.078,.083,.067,"#d09a42",16);
  m.medallion(.206,-.387,.934,.052,.059,.016,"#ffda83",14);
  m.box(.206,-.398,.893,.063,.017,.010,"#593826");
  const line=seq(11).map(i=>{const x=-.69+i*.139;return [x,-.166,1.902+Math.abs(x)*.325+Math.max(0,x)*.16];});
  for(let i=1;i<line.length;i++)m.beam(line[i-1],line[i],.015,.015,"#286748",5);
  for(let i=1;i<10;i++){
    const [x,y,z]=line[i],c=["#82368d","#3b81c8","#eaba4e","#c9414c","#5da68b","#6eafca"][i%6];
    m.box(x,y-.012,z-.017,.052,.052,.044,"#3e5b43");
    m.ellipsoid(x,y-.018,z-.069,.030,.029,.047,c,7,5);
    m.ellipsoid(x-.010,y-.041,z-.056,.009,.006,.014,tint(c,79),5,4);
  }
  return m.faces;
}

const fissures=[
  [[-.315,-.327,1.66],[-.246,-.332,1.60],[-.275,-.337,1.56],[-.210,-.345,1.50]],
  [[.389,-.330,1.64],[.322,-.338,1.58],[.341,-.343,1.53],[.294,-.36,1.49]],
  [[-.25,-.323,.87],[-.301,-.322,.79],[-.203,-.328,.72],[-.231,-.335,.65]],
  [[.329,-.326,.78],[.262,-.341,.67],[.285,-.349,.50],[.224,-.351,.393]],
];
const cracks=fissures.map(path=>{const m=mesh();for(let i=1;i<path.length;i++)m.beam(path[i-1],path[i],i%2?.017:.011,.011,"#3d221c",5);return m.faces;});

function pineModel(){
  const m=mesh();
  m.beam([0,0,.04],[0,0,3.42],.215,.096,"#78482f",12);
  m.prism(ring(14,.52,.50),0,0,.045,.15,"#903245",{pattern:"grid"},.035);
  const pine=["#204e3c","#255e47","#33775a","#3b8862","#184434","#286c4c"];
  for(let tier=0;tier<8;tier++){
    const z=.49+tier*.385,r=1.58*(1-tier*.108),n=14-tier;
    for(let j=0;j<n;j++){
      const a=TAU*j/n+(tier%2)*.195,w=.23+rand(j,tier)*.14;
      const p=(radius,angle,zv)=>[radius*Math.cos(angle),radius*Math.sin(angle),zv];
      const seed=z+(rand(j,9+tier)-.5)*.14;
      const tip=p(r*(.87+rand(j,2+tier)*.13),a,seed-.095),low=p(r*.18,a,seed+.60);
      const left=p(r*.62,a+w,seed+.18),right=p(r*.61,a-w,seed+.16),ridge=p(r*.66,a,seed+.298);
      const c=pine[(tier+2*j)%pine.length];
      m.tri(low,right,ridge,tint(c,8));m.tri(low,ridge,left,c);m.tri(tip,ridge,right,c);m.tri(tip,left,ridge,tint(c,15));m.tri(low,tip,right,tint(c,-8));
      for(let k=0;k<5;k++){
        const step=.46+k*.097,t=k%2?1:-1;
        m.tri(p(r*step,a,seed+.29-k*.052),p(r*(step+.10),a+t*w*.85,seed+.13-k*.035),p(r*(step+.16),a+t*w*.44,seed+.085-k*.031),tint(c,5+k*3));
      }
    }
  }
  const bulb=["#f4bd58","#eb6371","#6bd0af","#74b3d3","#f4dfa0"];
  for(let j=0;j<56;j++){
    const a=j*.51,z=.61+j*.044,r=1.53-(z-.55)*.415;
    const point=[Math.cos(a)*r,Math.sin(a)*r,z],end=[Math.cos(a+.51)*(r-.018),Math.sin(a+.51)*(r-.018),z+.044];
    m.beam(point,end,.019,.015,j%8<2?"#ae8641":"#dbc37c",4);
    if(j%2===0){const c=bulb[j%5];m.ellipsoid(point[0],point[1],z-.022,.029,.029,.045,c,5,4,{glow:true});}
  }
  for(let i=0;i<36;i++){
    const z=.52+(i%10)*.262+rand(i)*.09,a=i*2.39996,r=1.46-z*.365,colors=["#ba3145","#b87939","#53a29a","#705790"];
    const x=r*Math.cos(a),y=r*Math.sin(a),s=.060+(i%4)*.020;
    m.ellipsoid(x,y,z,s,s,s,colors[i%4],7,5,{pattern:i%3===0?"star":"dot",ink:"#e9c081"});
    m.ellipsoid(x-.023,y-.035,z+.022,.020,.013,.024,"#f1c78d",5,4);
    m.box(x,y,z+s,.043,.041,.040,"#c2974d");
  }
  const outline=seq(10).map(i=>{const q=i*TAU/10+Math.PI/2,r=i%2?.11:.31;return [r*Math.cos(q),3.61+r*Math.sin(q)];});
  for(let i=0;i<10;i++){
    const [x,z]=outline[i],[X,Z]=outline[(i+1)%10];
    for(const cross of [false,true]){
      const p=x=>cross?[x[1],x[0],x[2]]:x;
      m.tri(p([0,-.106,3.61]),p([x,0,z]),p([X,0,Z]),i%2?"#d58a37":"#f9cf6d");
      m.tri(p([0,.106,3.61]),p([X,0,Z]),p([x,0,z]),i%2?"#ce9240":"#f1b950");
    }
  }
  return m.faces;
}

function frameModel(tile){
  const m=mesh(),w=.98,h=1.20,p=.064;
  m.box(0,.00,0,w,.086,h,"#625039");
  m.box(0,-.048,0,w-.045,.030,h-.045,"#b48747");
  m.box(0,-.064,0,w-p*2,.012,h-p*2,"#f1dfb9");
  for(const s of [-1,1]){
    m.box(s*(w/2-p*.36),-.061,0,p*.61,.039,h,"#dbac60");
    m.box(0,-.061,s*(h/2-p*.34),w-.070,.039,p*.61,"#e5b66b");
    m.box(s*(w/2-.048),-.086,0,.011,.008,h-.092,"#fff3ca");
  }
  m.quad([-w/2+.079,-.073,-h/2+.079],[w/2-.079,-.073,-h/2+.079],
    [w/2-.079,-.073,h/2-.079],[-w/2+.079,-.073,h/2-.079],"#eadbba",{tile});
  return m.faces;
}

const gifts=GIFTS.map((_,i)=>giftModel(i));
const treats=TREATS.map((_,i)=>candyModel(i));
const pinata=pinataMesh(),pine=pineModel(),stick=stickModel(),painting=PAINTINGS.map((_,i)=>frameModel(i));
const rack=(()=>{
  const m=mesh();m.prism(ring(12,.31,.29),0,0,.02,.43,"#83592f",{pattern:"line"},.039);
  m.prism(ring(12,.33,.31),0,0,.389,.062,"#af7e43",null,.017);
  m.prism(ring(12,.273,.243),0,0,.448,.008,"#382924");
  m.prism(ring(12,.322,.304),0,0,.087,.034,"#a18753");
  return m.faces;
})();
const shards=seq(6).map(i=>{const m=mesh();m.box(0,0,.03,.16+rand(i)*.17,.10+rand(i,1)*.13,.046,tint(brown,i*6-16),{pattern:"line"});return m.faces;});

function instance(faces,x,y,z,yaw=0,scale=1,tip=0,about=0,stretch=1){return {faces,x,y,z,yaw,scale,tip,about,stretch};}
// Varied shapes across tiers; the largest boxes stay on the floor.
const layer=[
  [-.67,-.59,.0,7,1.20],[-.14,-.72,.0,9,1.16],[.56,-.71,.0,10,1.09],[.87,-.30,.0,1,.88],
  [-.78,.04,.0,3,1.00],[-.13,.06,.0,0,1.14],[.55,.11,.0,15,1.10],[-.63,.61,.0,11,.76],
  [0,.65,.0,18,1.01],[.66,.75,.0,19,1.04],[-1.02,-.31,.0,6,.78],[.87,.51,.0,14,.75],
  [-.59,-.64,.49,13,.83],[-.08,-.76,.61,2,.91],[.57,-.68,.49,4,.81],[-.78,.02,.47,12,.87],
  [-.05,.05,.66,16,.77],[.52,.13,.48,8,.77],[.64,.75,.31,5,.83],[.01,.63,.86,17,.75],
  [-.06,-.74,.80,19,.66],[-.04,.09,1.12,4,.62],[-.58,-.63,.92,5,.67],
];

const still=[instance(pine,...TREE,0),instance(rack,...STICKS,0),
  ...seq(6).map(i=>instance(stick,STICKS[0]+Math.sin(i*1.75)*.135,STICKS[1]+Math.cos(i*1.75)*.133,.21,i*1.57,.81+i*.037,.08+i*.05)),
  ...layer.map(([x,y,z,i,s],n)=>instance(gifts[i],GIFT_PILE[0]+x,GIFT_PILE[1]+y,z,.20+n*1.19,s)),
  ...PAINTINGS.map(({x,y,z,yaw},i)=>instance(painting[i],x,y,z,yaw)),
];

export function itemMesh(item){
  if(item?.kind==="stick")return stick;
  if(item?.kind==="gift")return gifts[item.style]??gifts[0];
  return treats[item?.style]??treats[0];
}

export function fiestaGeometry(state,now,reduced=false){
  const objects=[...still],p=pinataAt(state,now);
  const shake=p.impact?Math.max(0,(now-p.impact)/1000):5;
  const falling=p.broken?clamp((now-p.broken)/680):0;
  const wave=reduced?0:Math.sin(shake*26)*Math.exp(-shake*3.9)*(p.hits>.1?.22:0);
  if(!p.broken||now-p.broken<2700){
    const [x,y]=PINATA,z=.55-falling*.22,tip=wave+falling*1.42;
    const draw=(faces)=>objects.push(instance(faces,x+(wave*.94)-falling*.23,y+falling*.15,z,-Math.PI/2+wave*.42+falling*.36,1,tip,falling?.64:1.03,1.035));
    draw(pinata);
    for(let i=0;i<cracks.length;i++)if(p.hits>=(i+1)*2)draw(cracks[i]);
  }
  if(!p.broken){
    const a=[PINATA[0],PINATA[1],3.18],b=[PINATA[0]+wave*.85,PINATA[1]+wave*.28,2.79];
    const m=mesh();m.beam(a,b,.013,.013,"#d6ad73",6);objects.push(instance(m.faces,0,0,0));
  }
  if(p.broken){
    const age=Math.max(0,now-p.broken);
    DROP_POINTS.forEach(([x,y],i)=>{
      if(!hasDrop(p.remaining,i))return;
      const t=clamp((age-i*12)/650),s=1-(1-t)**2;
      objects.push(instance(treats[dropStyle(p.round,i)],mix(PINATA[0],x,s),mix(PINATA[1],y,s),.027+(reduced?0:Math.sin(t*Math.PI)*(.56+rand(i)*.38)),i*2.41,1.06,t*1.44));
    });
    if(age>290&&age<4800)shards.forEach((faces,i)=>{
      const a=i*TAU/shards.length,r=.36+rand(i,3)*.46;
      objects.push(instance(faces,PINATA[0]+Math.cos(a)*r,PINATA[1]+Math.sin(a)*r,.022,a));
    });
  }
  return objects;
}

export function itemInstance(item,angle=0){
  const stick=item?.kind==="stick",gift=item?.kind==="gift";
  const display=instance(itemMesh(item),0,0,0,angle+(stick?.57:.34),stick?.95:gift?1.18:2.4,stick?-.22:0,0);
  return display;
}
