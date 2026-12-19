import { TABLE,ICE,PHOTO } from "./banquetCatalog.mjs";
import { instance,itemMesh,mesh } from "./fiestaMeshes.mjs";
import { circle } from "./banquetItems.mjs";

const gold="#d59c50",cream="#f6e3be",red="#a72839",pine="#30533d",tau=Math.PI*2;
const seq=n=>Array.from({length:n},(_,i)=>i);
const blink={glow:true,blink:.6};
const labels={
  A:["01110","10001","10001","11111","10001","10001","10001"], C:["01111","10000","10000","10000","10000","10000","01111"],
  D:["11110","10001","10001","10001","10001","10001","11110"], E:["11111","10000","10000","11110","10000","10000","11111"],
  F:["11111","10000","10000","11110","10000","10000","10000"], G:["01111","10000","10000","10111","10001","10001","01110"],
  H:["10001","10001","10001","11111","10001","10001","10001"], K:["10001","10010","10100","11000","10100","10010","10001"],
  L:["10000","10000","10000","10000","10000","10000","11111"], M:["10001","11011","10101","10101","10001","10001","10001"],
  N:["10001","11001","10101","10011","10001","10001","10001"], O:["01110","10001","10001","10001","10001","10001","01110"],
  P:["11110","10001","10001","11110","10000","10000","10000"], R:["11110","10001","10001","11110","10100","10010","10001"],
  S:["01111","10000","10000","01110","00001","00001","11110"], T:["11111","00100","00100","00100","00100","00100","00100"],
  U:["10001","10001","10001","10001","10001","10001","01110"],
};
function lettering(m,message,cx,y,z,s,color,frontSign=1){
  const start=(message.length*6-1)*s/2;
  Array.from(message).forEach((ch,i)=>labels[ch]?.forEach((row,j)=>{
    for(let k=0;k<5;k++){
      if(row[k]!=="1")continue;
      let end=k+1;while(row[end]==="1")end++;
      const x=cx+frontSign*((i*6+k)*s-start),u=x+frontSign*(end-k)*s*.994,t=z+(3.5-j)*s;
      m.quad([x,y,t],[u,y,t],[u,y,t-s*.94],[x,y,t-s*.94],color,{glow:true});k=end-1;
    }
  }));
}

function greenery(m,x,y,z,s){
  for(let i=0;i<12;i++){
    const a=i*2.39996,dx=Math.cos(a),dy=Math.sin(a),r=s*(.71+(i%4)*.12);
    m.tri([x,y,z],[x+dx*r+dy*.029,y+dy*r-dx*.029,z+.068*s],[x+dx*r*.44-dy*.055,y+dy*r*.44+dx*.055,z+.075*s],i%2?"#486843":"#294b3b");
    m.tri([x,y,z+.015],[x+dx*r,y+dy*r,z+.10*s],[x+dx*r*.58+dy*.063,y+dy*r*.58-dx*.063,z-.018],i%2?"#234438":"#537044");
    if(i%3===1)m.ellipsoid(x+dx*r*.50,y+dy*r*.50,z+.049,.022,.022,.021,i%2?"#a52634":"#d8a14d",5,3);
  }
}
function candle(m,x,y,z,h=.20){
  m.prism(circle(10,.055),x,y,z,.032,gold,null,.010);
  m.beam([x,y,z+.026],[x,y,z+h],.031,.025,cream,8);
  m.ellipsoid(x,y,z+h+.025,.013,.013,.026,"#ffd56e",6,4,blink);
  m.ellipsoid(x,y,z+h+.028,.029,.029,.046,"#fbb962",5,3,{glow:true,alpha:.13});
}

const banquet=(()=>{
  const m=mesh(),w=TABLE.width,d=TABLE.length,z=TABLE.height;
  m.box(0,0,z-.077,w,d,.155,"#8e4d31",{pattern:"wood",ink:"#5f3430"});
  m.box(0,0,z-.017,w+.055,d+.045,.043,"#ac754a",{pattern:"wood",ink:"#875434"});
  for(const s of [-1,1])for(const yy of [-d*.44,0,d*.44]){
    m.box(s*(w/2-.123),yy,.342,.119,.122,.685,"#713d2d",{pattern:"wood",ink:"#9c6346"});
    m.box(s*(w/2-.123),yy,.075,.148,.153,.042,"#4b2f2a");
    m.box(s*(w/2-.105),yy,.642,.138,.143,.111,"#834b33");
  }
  for(const s of [-1,1]){
    m.box(s*(w*.5-.034),0,z-.144,.045,d-.11,.098,"#643a2d");
    m.box(s*(w*.50+.003),0,z-.119,.011,d-.15,.018,"#bc8454");
  }
  // Tartan runner, velvet borders, piping and visible folds hanging off both ends.
  m.box(0,0,z+.016,.59,d+.12,.024,red,{pattern:"grid",ink:"#f1c386"});
  for(const s of [-1,1]){
    m.box(s*.269,0,z+.030,.037,d+.11,.012,"#e0b775");
    m.box(s*.237,0,z+.030,.017,d+.11,.010,"#583134");
    for(let j=0;j<13;j++){
      const a=-.29+j*.044,b=a+.048,f=.026*Math.cos(j*2.18),g=.026*Math.cos((j+1)*2.18),y=s*d*.50;
      m.quad([a,y+s*.04,z+.028],[b,y+s*.04,z+.028],[b,y+s*(.080+g),z-.314+g],[a,y+s*(.080+f),z-.314+f],
        j%4===2?"#d06058":j%3===0?"#882735":red,{pattern:"line",ink:"#e1a78d"});
      m.beam([a,y+s*(.081+f),z-.309+f],[b,y+s*(.082+g),z-.302+g],.007,.007,gold,4);
    }
  }
  for(let i=0;i<10;i++){
    const s=i%2?-1:1,x=s*.478,y=(Math.floor(i/2)-2)*.752;
    m.prism(circle(12,.145,.149),x,y,z+.016,.019,"#d6aa72",null,.006);
    m.prism(circle(12,.125,.130),x,y,z+.034,.016,cream,null,.009);
    m.prism(circle(12,.100,.107),x,y,z+.044,.009,"#e0d2b8");
    for(const n of [-1,1]){
      const y0=y+n*.169;m.beam([x-.092,y0,z+.034],[x+.088,y0,z+.034],.006,.007,"#ccb481",5);
      if(n<0){
        for(let k=0;k<3;k++)m.beam([x+.050,y0+(k-1)*.008,z+.037],[x+.096,y0+(k-1)*.008,z+.038],.003,.003,"#f1dbc2",4);
      }else m.ellipsoid(x+.062,y0,z+.035,.045,.012,.005,"#eee1c7",5,3);
    }
    m.box(s*.43,y-.23,z+.028,.075,.098,.019,i%3?"#a92c36":"#416346",{pattern:"grid",ink:"#edbf87"});
  }
  for(const y of [-1.70,-.57,.57,1.70]){
    greenery(m,0,y,z+.047,.231);candle(m,-.071,y,z+.045,.182);candle(m,.064,y+.068,z+.043,.132);
  }
  for(const [x,y] of [[0,-1.12],[0,1.09]]){
    m.prism(circle(12,.158),x,y,z+.039,.040,"#cc9a51",null,.008);
    m.beam([x,y,z+.080],[x,y,z+.246],.153,.169,"#9d393a",11);
    m.prism(circle(13,.176),x,y,z+.238,.020,"#c28149",null,.008);
    m.prism(circle(13,.146),x,y,z+.255,.010,"#a85b39");
    for(const s of [-1,1])m.beam([x+s*.138,y,z+.203],[x+s*.214,y,z+.185],.021,.021,gold,6);
  }
  return m.faces;
})();

// Geometry in local +Y at the machine's front, rotated to face the aisle.
const dispenser=(()=>{
  const m=mesh(),w=ICE.length,d=ICE.width;
  m.box(0,0,.181,w,d,.320,"#8f2433");
  m.box(0,-.077,.796,w,d-.14,1.10,"#7c2434");
  m.box(0,0,1.474,w+.052,d+.047,.163,"#af3440",{pattern:"snow",ink:cream});
  m.box(0,d*.52,1.487,w*.80,.025,.110,"#214537");
  m.box(0,d*.527,.787,w*.80,.026,.454,"#c7b59f");
  m.box(0,d*.583,.556,w*.79,.143,.055,"#6d6060");
  for(let i=0;i<11;i++)m.box((i-5)*.042,d*.598,.588,.021,.101,.009,i%2?"#af9f9a":"#837970");
  m.box(0,d*.483,1.070,w*.84,.10,.143,"#302e34");
  m.box(0,d*.545,1.241,w*.76,.024,.075,"#52434a");
  for(let j=0;j<3;j++){
    const x=(j-1)*.182,c=["#f3b0be","#ffdec0","#bbd9a7"][j];
    m.beam([x,d*.577,1.146],[x,d*.626,1.015],.054,.044,"#a7a7a3",8);
    m.beam([x,d*.63,1.035],[x,d*.642,.928],.027,.026,"#48404b",7);
    m.beam([x,d*.64,1.066],[x,d*.666,1.267],.011,.015,cream,6);
    m.ellipsoid(x,d*.678,1.272,.033,.031,.030,c,6,4);
    m.box(x,d*.568,1.236,.065,.016,.026,c,blink);
  }
  for(const s of [-1,1]){
    m.box(s*(w/2+.006),-.093,.802,.036,d*.64,.920,"#a63741",{pattern:"snow",ink:"#d29b72"});
    m.box(s*(w*.46),d*.541,.273,.031,.017,.294,gold);
    for(let j=0;j<6;j++)m.box(0,d*.522,.144+j*.036,w*.59,.012,.012,j%2?"#de9e76":"#632d37");
    m.box(s*(w*.47),d*.52,.93,.031,.029,.59,gold);
    m.box(s*(w*.31),-.19,.032,.09,.092,.064,"#322930");
  }
  m.beam([w*.52,-.125,.803],[w*.52,-.125,1.386],.067,.070,"#ac8058",9);
  m.prism(circle(9,.072),w*.52,-.125,1.371,.032,"#e2c7a2",null,.008);
  for(let i=0;i<5;i++)m.prism(circle(8,.075),w*.52,-.125,.839+i*.091,.023,"#d5a260",null,.007);
  return m.faces;
})();

// Local front is +Y. The booth has an actual entrance, not a flat picture.
const booth=(()=>{
  const m=mesh(),w=PHOTO.length,d=PHOTO.width,h=PHOTO.height;
  m.box(0,0,.042,w+.031,d+.057,.087,"#573830");
  m.box(0,0,.106,w-.051,d-.05,.039,"#572d38",{pattern:"grid",ink:"#815261"});
  // A visible velvet threshold marks where players use the booth from the aisle.
  for(const s of [-1,1]){
    m.prism(circle(9,.082),s*.61,d*.403,.015,.032,"#70513b");
    m.beam([s*.61,d*.403,.044],[s*.61,d*.403,.67],.026,.022,gold,7);
    m.ellipsoid(s*.61,d*.403,.679,.045,.044,.048,gold,8,4);
  }
  for(let i=0;i<8;i++){
    const x=n=>-.61+n*1.22/8,z=n=>.65-.101*Math.sin(n*Math.PI/8);
    m.beam([x(i),d*.403,z(i)],[x(i+1),d*.403,z(i+1)],.038,.037,"#a93546",7);
  }
  m.box(0,-(d-.12)/2,1.083,w,.128,2.14,"#305144",{pattern:"snow",ink:"#52715b"});
  m.box(0,-.66,1.207,1.37,.044,1.71,"#577f69",{pattern:"snow",ink:"#d8e1b2"});
  for(const s of [-1,1]){
    const x=s*(w*.5-.078);
    m.box(x,0,1.093,.147,d,2.14,"#254235",{pattern:"grid",ink:"#3d5542"});
    m.box(x,d*.495,1.069,.163,.051,2.10,"#704238");
    m.box(x,d*.527,1.070,.041,.027,2.035,gold);
    m.box(x+s*.009,-d*.50,1.075,.063,.033,2.09,"#80603b");
    m.box(x+s*.083,-.067,1.37,.028,.70,.94,"#673437");
    for(let j=0;j<4;j++){
      const y=-.214+(j%2)*.31,z=1.56-Math.floor(j/2)*.37;
      m.box(x+s*.103,y,z,.030,.249,.312,cream);
      m.box(x+s*.120,y,z+.041,.020,.204,.216,j%2?"#802a3c":"#426b54");
      m.ellipsoid(x+s*.133,y-.035,z+.068,.018,.033,.052,"#e4ae8e",7,4);
      m.ellipsoid(x+s*.133,y+.046,z+.057,.018,.032,.046,"#bc7955",7,4);
    }
    // Gathered fabric frames the front without closing the entrance.
    for(let i=0;i<7;i++){
      const x1=s*(w*.39-.056*i),y=-.01-.045*i;
      const lower=s*(w*.402-.034*i);
      m.quad([x1,y,2.030],[x1+s*.066,y+.018,2.029],[lower+s*.069,y+.111,.255],[lower,y+.091,.253],
        i%2?"#813142":"#ac3c48");
    }
  }
  m.box(0,0,2.131,w+.080,d+.074,.174,"#345540");
  m.box(0,d*.511,2.122,w+.013,.05,.194,red,{pattern:"snow",ink:"#eac38b"});
  m.box(0,d*.546,2.124,w*.80,.028,.130,"#542d3a");
  for(const z of [2.033,2.211])m.box(0,d*.548,z,w+.063,.027,.024,gold);
  for(let i=0;i<20;i++){
    const x=(i-9.5)*.087,y=d*.55,z=1.98-.073*Math.cos((i-9.5)*Math.PI/10);
    if(i%3===0)greenery(m,x,y,z,.145);
    m.ellipsoid(x,y+.013,z,.024,.017,.025,i%4?"#f5bd65":"#e85764",5,4,{glow:true,blink:i*.95});
  }
  m.box(0,-.40,1.65,.33,.109,.195,"#302932");
  m.medallion(0,-.334,1.655,.061,.056,.046,"#d19b55",12);
  m.medallion(0,-.305,1.655,.037,.038,.018,"#557888",10);
  for(const s of [-1,1])m.box(s*.565,-.611,1.44,.070,.061,.78,"#ffde9d",{glow:true});
  return m.faces;
})();

const steam=seq(4).map(i=>{
  const m=mesh(),r=.052+i*.019,c="#e6dac9",mat={alpha:.19-i*.033},inner={alpha:.216-i*.044};
  for(let j=0;j<6;j++){
    const a=tau*j/6,b=tau*(j+1)/6;
    m.tri([0,0,0],[r*Math.cos(a),0,r*.86*Math.sin(a)],[r*Math.cos(b),0,r*.86*Math.sin(b)],c,j%2?mat:inner);
    m.tri([0,0,0],[0,r*Math.cos(a),r*.86*Math.sin(a)],[0,r*Math.cos(b),r*.86*Math.sin(b)],c,mat);
  }
  return m.faces;
});
const served=[
  [-.322,-1.55,0,.89],[.373,-1.43,4,.86],[-.351,-1.05,3,1.06],[.353,-.82,5,.94],
  [-.361,-.37,0,1.05],[.381,-.12,2,1.04],[-.367,.21,1,1.08],[.347,.34,4,.89],
  [-.347,.77,5,.92],[.375,.97,3,1.05],[-.356,1.37,2,1.04],[.361,1.57,1,1.00],
  [.407,-.46,7,.85],[.358,-1.82,6,.96],[.317,.05,6,.85],[-.409,1.15,7,.83],
];
const fixed=[instance(banquet,TABLE.x,TABLE.y,0),instance(dispenser,ICE.x,ICE.y,0,-Math.PI/2),
  instance(booth,PHOTO.x,PHOTO.y,0,Math.PI/2,PHOTO.scale),
  ...served.map(([x,y,style,s],i)=>instance(itemMesh({kind:"food",style}),TABLE.x+x*TABLE.scale,TABLE.y+y*TABLE.scale,(TABLE.height+.039)*TABLE.scale,i*.75,s*TABLE.scale)),
  ...[1,2,6].map((style,i)=>instance(itemMesh({kind:"ice",style}),ICE.x+.26*ICE.scale,ICE.y+(-.224+.218*i)*ICE.scale,.588*ICE.scale,1.50,.64*ICE.scale)),
];
fixed[0].scale=TABLE.scale;fixed[1].scale=ICE.scale;
const signText=(message,y,z,size,x,point,angle,scale)=>{
  const m=mesh();lettering(m,message,0,y,z,size,cream);return instance(m.faces,x,point,0,angle,scale);
};
const localizedSigns=[false,true].map(english=>[
  signText(english?"ICE CREAM":"HELADOS",ICE.width*.543,1.483,english?.012:.016,ICE.x,ICE.y,-Math.PI/2,ICE.scale),
  signText(english?"GANKER PHOTO":"GANKER FOTO",PHOTO.width*.566,2.121,english?.015:.017,PHOTO.x,PHOTO.y,Math.PI/2,PHOTO.scale),
]);
const hot=[...served.flatMap(([x,y,style,s])=>[1,3,4,5,6].includes(style)?[[TABLE.x+x,TABLE.y+y,TABLE.height+.058+(style===1?.232:style===3?.174:.15)*s]]:[]),
  [TABLE.x,TABLE.y-1.12,TABLE.height+.323],[TABLE.x,TABLE.y+1.09,TABLE.height+.323]].map(([x,y,z])=>
    [TABLE.x+(x-TABLE.x)*TABLE.scale,TABLE.y+(y-TABLE.y)*TABLE.scale,z*TABLE.scale]);

export function banquetGeometry(at,reduced=false,english=false){
  const base=[...fixed,...localizedSigns[english?1:0]];
  if(reduced)return base;
  const t=(at%48_000)/1000;
  return [...base,...hot.flatMap(([x,y,z],i)=>steam.map((faces,j)=>{
    const phase=(t*.83+(j+i*.19)*.245)%1;
    return instance(faces,x+Math.sin(phase*5.8+i)*phase*.11,y+Math.cos(phase*6.2+i)*phase*.077,
      z+phase*.42,j*.71+i*.21,.36+phase*.88,.25*Math.sin(t*.7+j));
  }))];
}
