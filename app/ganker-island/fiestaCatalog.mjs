import { banquetItem,stageStations } from "./banquetCatalog.mjs";
import { DISCORD_POINT } from "./venuePlans.mjs";

// These coordinates also define server-side reach in the Fiesta migration.
export const PINATA=[12.22,2.34],STICKS=[12.92,3.40],GIFT_PILE=[12.58,6.43],GIFT_CORNER=[12.32,7.90];
export const TREE=[7,4.5],HOST=[2.82,5.82];
export const HEARTH_PICK=[.96,4.55];
export const TREE_FOOT_RADIUS=1.36;
export const PINATA_RADIUS=.43,PINATA_SCALE=.57,PINATA_BASE=.32,PINATA_TOP=1.73,PINATA_BODY_MS=1000;
export const HOST_LOOK=Object.freeze({wardrobe:2,body:1,h:108,hs:6,b:4,bc:"#e5dfd2",sk:"#c68a61",fs:3,holiday:"msa",hd:10,yc:"#a91c34"});
export const STICK={kind:"stick",style:0};
export const STICK_COLORS=["#322447","#a53883","#ee5a72","#efa54b","#f1d15d","#389dbc","#327ba4","#417553"];
export const MAX_ITEMS=24,PINATA_HITS=9,RESET_SECONDS=20;
export const ITEM_KINDS=new Set(["stick","gift","ornament","sweet","cane","food","ice","mic","sparkler"]);
export const DROP_POINTS=Object.freeze([
  [11.03,2.16],[11.30,1.54],[11.79,1.22],[12.42,1.07],[12.88,1.41],[13.45,1.80],
  [13.40,2.43],[12.95,2.76],[12.43,3.00],[11.86,3.31],[11.28,3.26],[10.83,2.79],
]);
export const PAINTINGS=Object.freeze([
  {es:"Moño escocés",en:"Tartan ribbon",x:2.55,y:.075,z:1.49,yaw:Math.PI},
  {es:"Pino de Navidad",en:"Christmas pine",x:4.39,y:.075,z:1.49,yaw:Math.PI},
  {es:"Una esfera nevada",en:"An ornament in the snow",x:10.04,y:.075,z:1.49,yaw:Math.PI},
  {es:"Regalos de la posada",en:"Posada gifts",x:3.40,y:8.925,z:1.49,yaw:0},
  {es:"Corona de invierno",en:"Winter wreath",x:5.03,y:8.925,z:1.49,yaw:0},
  {es:"El trineo de Navidad",en:"The Christmas sleigh",x:10.08,y:8.925,z:1.49,yaw:0},
]);
export const ATLAS="/ganker-island/fiesta/cuadros-posada.webp";
export const STAGE_SCREEN="/ganker-island/fiesta/pantalla-invierno.webp";

const gift=(es,en,shape,w,d,h,base,ribbon,pattern)=>({es,en,shape,w,d,h,base,ribbon,pattern});
export const GIFTS=Object.freeze([
  gift("Cubo de terciopelo","Velvet cube","box",.64,.61,.58,"#981e30","#e5bd69","star"),
  gift("Caja alta de pino","Tall pine box","box",.48,.47,.86,"#195d42","#d9b576","dot"),
  gift("Libro perlado","Pearl book","book",.73,.52,.22,"#d9c9ac","#aa2636","line"),
  gift("Sombrerera rubí","Ruby hatbox","round",.64,.62,.44,"#ad243b","#e3b869","snow"),
  gift("Estrella dorada","Golden star","star",.69,.65,.30,"#bd8435","#8b1e32","star"),
  gift("Corazón de cereza","Cherry heart","heart",.66,.66,.29,"#ac3255","#f2c9a4","dot"),
  gift("Bolsa de lino","Linen pouch","bag",.55,.43,.68,"#c6a379","#287359","line"),
  gift("Paquete escocés","Tartan parcel","box",.83,.56,.37,"#a62a32","#f1ca81","grid"),
  gift("Pirámide de menta","Mint pyramid","pyramid",.64,.61,.69,"#378c65","#e2d998","snow"),
  gift("Cofre de Nochebuena","Christmas Eve chest","chest",.74,.52,.50,"#882e3c","#ddb679","line"),
  gift("Hexágono nevado","Snowy hexagon","hex",.59,.62,.43,"#e3d8c5","#316853","snow"),
  gift("Tubo de bastón","Candy stripe tube","tube",.40,.40,.79,"#edc8bc","#aa3545","line"),
  gift("Sobre de los Reyes","Three Kings envelope","book",.71,.46,.18,"#406b70","#f2c883","star"),
  gift("Caja octagonal","Octagonal box","oct",.70,.67,.56,"#2d7866","#b7374d","dot"),
  gift("Campana de bronce","Bronze bell","bell",.59,.58,.59,"#b27d4a","#e9b2b1","line"),
  gift("Caramelo envuelto","Wrapped candy box","cracker",.81,.40,.43,"#8e395e","#f0d396","grid"),
  gift("Balón de invierno","Winter ball","orb",.63,.57,.61,"#386493","#e4c88b","star"),
  gift("Caja de moños","Ribbon box","box",.45,.64,.47,"#e8b8a0","#b52740","dot"),
  gift("Torre de ámbar","Amber tower","tower",.56,.50,.86,"#8c593d","#efbd62","grid"),
  gift("Latita bajo el muérdago","Mistletoe tin","round",.73,.69,.25,"#457159","#d7a9aa","snow"),
]);

const trinket=(es,en,kind,base,highlight,pattern)=>({es,en,kind,base,highlight,pattern});
export const TREATS=Object.freeze([
  trinket("Esfera granate","Garnet bauble","ornament","#ad2148","#f5bd76","snow"),
  trinket("Esfera de pino","Pine bauble","ornament","#268868","#ffda8d","star"),
  trinket("Esfera glacial","Ice bauble","ornament","#4a91ba","#d9f8f8","line"),
  trinket("Esfera de cobre","Copper bauble","ornament","#be663b","#ffd2a1","dot"),
  trinket("Esfera de perla","Pearl bauble","ornament","#d4c9a9","#be4759","grid"),
  trinket("Esfera de ciruela","Plum bauble","ornament","#87548b","#e9a2b6","star"),
  trinket("Bastón clásico","Classic candy cane","cane","#b92742","#fff0d9","line"),
  trinket("Bastón de menta","Mint candy cane","cane","#2c9a66","#f3f7d7","line"),
  trinket("Bastón de frambuesa","Raspberry candy cane","cane","#ac376d","#ffd6eb","line"),
  trinket("Bastón de arándano","Blueberry candy cane","cane","#2d92bb","#e4f8fa","line"),
  trinket("Bastón de canela","Cinnamon candy cane","cane","#b05932","#ffe0a0","line"),
  trinket("Bastón de uva","Grape candy cane","cane","#7a4eac","#f4cee6","line"),
  trinket("Caramelo de anís","Anise candy","sweet","#4ab8a0","#eaf7ce","star"),
  trinket("Caramelo de tamarindo","Tamarind candy","sweet","#ad5539","#ffd29d","line"),
  trinket("Bombón de vainilla","Vanilla candy","sweet","#f4d6b6","#e56c92","dot"),
  trinket("Dulce de naranja","Orange candy","sweet","#e5943d","#f6da76","grid"),
  trinket("Caramelo de mora","Berry candy","sweet","#7749a0","#c3a5f6","dot"),
  trinket("Dulce de fresa","Strawberry candy","sweet","#d9415c","#fca6b2","snow"),
  trinket("Chocolate con listón","Ribbon chocolate","sweet","#895234","#db9860","line"),
  trinket("Gomita de limón","Lime gummy","sweet","#62ae4e","#e1dc76","star"),
]);
export const DROPPABLE_STYLES=[6,7,8,9,10,11,12,13,14,15,16,17,18,19];
export const dropStyle=(round,n)=>DROPPABLE_STYLES[(round+3*n)%DROPPABLE_STYLES.length];
export const itemStyle=(item)=>banquetItem(item)??(item?.kind==="sparkler"?{es:"Luz de bengala",en:"Sparkler"}:item?.kind==="mic"?{es:"Micrófono",en:"Microphone"}:item?.kind==="gift"?GIFTS[item.style]:item?.kind==="stick"
  ?{es:"Palo de piñata",en:"Piñata stick",base:"#384a79",highlight:"#efae49"}:TREATS[item?.style]);
export const edible=item=>item?.kind==="sweet"||item?.kind==="cane"||item?.kind==="food"||item?.kind==="ice";
export const drinkable=item=>Boolean(banquetItem(item)?.drink);
export const shareable=item=>item&&item.kind!=="stick"&&item.kind!=="mic"&&ITEM_KINDS.has(item.kind);
export const hasDrop=(remaining,i)=>(remaining&(1<<i))!==0;
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);

export const initialPinata=Object.freeze({round:1,hits:0,remaining:0,impact:0,broken:0});
export function pinataAt(state,now){
  if(state.broken&&now>=state.broken+RESET_SECONDS*1000)return {...initialPinata,round:state.round+1};
  return state;
}
export function pinataMotion(p,now,reduced=false,pass=null){
  const unit=k=>Math.max(0,Math.min(1,k)),ease=t=>t*t*(3-2*t);
  const impact=p.impact?(now-p.impact)/1350:2,walk=pass?(now-pass.at)/1430:2;
  const strike=impact>=0&&impact<1;
  const t=strike?impact:walk,turn=(strike?p.hits%2===0?-1:1:pass?.side??1);
  const falling=p.broken?unit((now-p.broken)/720):0;
  if(reduced||t<0||t>=1)return {yaw:0,tip:falling*1.43,roll:-falling*.41,falling};
  const wave=Math.sin(t*Math.PI)**.75,force=strike?1:.63;
  return {yaw:turn*Math.PI*2*ease(unit(t)),tip:Math.sin(t*Math.PI*3)*.32*wave*force+falling*1.40,
    roll:Math.sin(t*Math.PI*4.5)*.24*wave*force-falling*.35,falling};
}
export function nearbyFiesta({point,angle,held,items,pinata,room,now,hosts=[{id:"nico",point:HOST}]}){
  const choices=[];
  const near=(id,p,range,priority=0,extra={})=>{
    const d=distance(point,p);if(d>range)return;
    const direction=d?(Math.cos(angle)*(p[0]-point[0])+Math.sin(angle)*(p[1]-point[1]))/d:1;
    if(direction<-.30&&d>.63)return;
    choices.push({id,d,p,score:d+(1-direction)*.52-priority,...extra});
  };
  if(room==="stage"){
    for(const {id,p,range,z} of stageStations)if(id!=="photo"||point[0]<12.56)near(id==="mic"&&items.some(i=>i.kind==="mic")?"returnMic":id,p,range,.18,{z});
    return choices.sort((a,b)=>a.score-b.score)[0]??null;
  }
  if(room!=="cabin")return null;
  const {remaining,broken,round}=pinataAt(pinata,now);
  if(broken&&now-broken>=650)DROP_POINTS.forEach((p,i)=>{if(hasDrop(remaining,i))near("candy",p,.86,.52,{drop:i,round,z:.25});});
  if(!broken){
    const stick=held?.kind==="stick"?held:null;
    near(stick?"hit":"needsStick",PINATA,1.43,.28,{item:stick?.id,equip:!stick&&items.some(i=>i.kind==="stick"),z:1.24});
  }
  near("stick",STICKS,1.35,.06,{z:.65});
  near("gift",GIFT_PILE,2.18,.17,{z:1.05});
  near("gift",GIFT_CORNER,2.18,.17,{z:1.35});
  near("tree",TREE,2.22,.15,{z:1.24});
  near("sparkler",HEARTH_PICK,1.27,.15,{z:.82});
  near("discord",DISCORD_POINT,1.27,.23,{z:1.70});
  hosts.forEach(host=>near("host",host.point,1.50,.14,{host,z:1.02}));
  return choices.sort((a,b)=>a.score-b.score)[0]??null;
}

const circleBlock=(x,y,r,p,rad)=>Math.hypot(x-p[0],y-p[1])<r+rad;
export function fiestaBlocks(x,y,r,feet=0,pinataSolid=true){
  return circleBlock(x,y,r,TREE,TREE_FOOT_RADIUS)||circleBlock(x,y,r,STICKS,.31)||
    pinataSolid&&circleBlock(x,y,r,PINATA,PINATA_RADIUS)||giftGround(x,y,r)>feet+.024;
}
// Varied shapes across tiers; the largest boxes stay on the floor.
const layer=[
  [-.67,-.59,.0,7,1.20],[-.14,-.72,.0,9,1.16],[.56,-.71,.0,10,1.09],[.87,-.30,.0,1,.88],
  [-.78,.04,.0,3,1.00],[-.13,.06,.0,0,1.14],[.55,.11,.0,15,1.10],[-.63,.61,.0,11,.76],
  [0,.65,.0,18,1.01],[.66,.75,.0,19,1.04],[-1.02,-.31,.0,6,.78],[.87,.51,.0,14,.75],
  [-.59,-.64,.49,13,.83],[-.08,-.76,.61,2,.91],[.57,-.68,.49,4,.81],[-.78,.02,.47,12,.87],
  [-.05,.05,.66,16,.77],[.52,.13,.48,8,.77],[.64,.75,.31,5,.83],[.01,.63,.86,17,.75],
  [-.06,-.74,.80,19,.66],[-.04,.09,1.12,4,.62],[-.58,-.63,.92,5,.67],
];
const backCorner=[
  [-.54,-.35,0,0,1.18],[.10,-.23,0,7,1.10],[.82,-.21,0,2,1.16],[1.10,-.52,0,1,.92],[-.90,.08,0,11,.90],
  [-.89,.60,0,9,1.11],[-.31,.65,0,18,1.12],[.30,.63,0,7,1.15],[.97,.61,0,1,1.19],[1.22,.05,0,3,.90],
  [-.57,-.37,.70,2,.87],[.14,-.22,.41,0,.92],[.83,-.24,.25,17,.88],[1.10,-.52,.81,3,.72],[-.89,.58,.64,5,.94],
  [-.34,.66,.95,10,.87],[.29,.65,.43,9,1],[.95,.60,1.00,13,.96],[1.23,.03,.43,0,.63],[.26,.65,.96,17,.78],
  [-.31,.65,1.33,4,.74],[.94,.61,1.55,2,.68],[-.42,-.73,0,12,.88],[-.76,-.62,.0,19,.69],[1.12,-.91,0,15,.83],
];

// The render and physics use the same rotated packages, including the low
// packages at the aisle edge that form the first reachable landing spots.
export const cabinGifts=Object.freeze([
  ...layer.map(([x,y,z,i,s],n)=>[GIFT_PILE[0]+x,GIFT_PILE[1]+y,z,i,s,.20+n*1.19]),
  ...backCorner.map(([x,y,z,i,s],n)=>[GIFT_CORNER[0]+x,GIFT_CORNER[1]+y,z,i,s,n%3===0?.11:.27-(n%5)*.09]),
  [11.20,5.55,0,7,.83,.11],[11.22,6.78,0,19,.87,-.16],[11.14,7.74,0,0,.84,.08],[11.15,8.39,0,2,.90,.19],
].map(([x,y,z,i,s,yaw])=>{
  const {w,d,h,shape}=GIFTS[i],soft=shape==="chest"?1.13:shape==="pyramid"?.83:.98;
  return {x,y,z,i,s,yaw,ux:Math.cos(yaw),uy:Math.sin(yaw),halfW:w*s*.505,halfD:d*s*.505,top:z+h*s*soft};
}));
const nearGifts=(x,y)=>x>10.38&&x<14.50&&y>5.08&&y<9.6;
export function giftGround(x,y,r=.17){
  if(!nearGifts(x,y))return 0;
  let top=0;
  for(const o of cabinGifts){
    const dx=x-o.x,dy=y-o.y;if(Math.abs(dx)>.77||Math.abs(dy)>.77)continue;
    const a=dx*o.ux+dy*o.uy,b=-dx*o.uy+dy*o.ux;
    if(Math.hypot(Math.max(0,Math.abs(a)-o.halfW),Math.max(0,Math.abs(b)-o.halfD))<=r)top=Math.max(top,o.top);
  }
  return top;
}
const slabs=(o,d,min,max)=>d?[(min-o)/d,(max-o)/d].sort((a,b)=>a-b):o<min||o>max?[Infinity,-Infinity]:[-Infinity,Infinity];
const treeTiers=[[.35,1.06,1.32],[1.06,1.61,1.11],[1.61,2.22,.86],[2.22,2.81,.59],[2.81,3.52,.31]];
export function occluderBetween(camera,point){
  const dx=point[0]-camera[0],dy=point[1]-camera[1],len=dx*dx+dy*dy;
  if(len<.20)return false;
  return [[TREE,1.7],[GIFT_PILE,2.43],[GIFT_CORNER,1.98],[PINATA,.77]].some(([p,r])=>{
    const x=p[0]-camera[0],y=p[1]-camera[1],t=(x*dx+y*dy)/len;
    return t>0&&t<1.1&&Math.hypot(x-dx*t,y-dy*t)<r;
  });
}
export function boxColumns(boxes,x,y,dx,dy,limit){
  return boxes.flatMap(o=>{
    const [a,c]=slabs(x,dx,o.x0,o.x1),[d,e]=slabs(y,dy,o.y0,o.y1),start=Math.max(.02,a,d),end=Math.min(c,e,limit);
    return end>start?[{start,end,z0:o.z0,z1:o.z1}]:[];
  });
}
export function fiestaOccluders(x,y,dx,dy,limit,pinataSolid=true){
  const tx=x-TREE[0],ty=y-TREE[1],term=dx*dx+dy*dy,b=(dx*tx+dy*ty)/term,perp2=Math.max(0,tx*tx+ty*ty-b*b*term);
  const tree=treeTiers.flatMap(([z0,z1,r])=>{
    if(perp2>=r*r)return [];
    const delta=Math.sqrt((r*r-perp2)/term),start=Math.max(.02,-b-delta),end=Math.min(limit,-b+delta);
    return end>start?[{start,end,z0,z1}]:[];
  });
  if(pinataSolid){
    const vx=x-PINATA[0],vy=y-PINATA[1],along=(dx*vx+dy*vy)/term,r2=.36*.36;
    const perp=vx*vx+vy*vy-term*along*along;
    if(perp<r2){const delta=Math.sqrt((r2-perp)/term),start=Math.max(.025,-along-delta),end=Math.min(limit,-along+delta);
      if(end>start)tree.push({start,end,z0:PINATA_BASE+.025,z1:PINATA_TOP-.20});}
  }
  if(boxColumns([{x0:10.75,x1:14.12,y0:5.17,y1:9.13,z0:0,z1:2}],x,y,dx,dy,limit).length){
    for(const o of cabinGifts){
      const px=x-o.x,py=y-o.y;
      const [a,c]=slabs(px*o.ux+py*o.uy,dx*o.ux+dy*o.uy,-o.halfW,o.halfW);
      const [d,e]=slabs(-px*o.uy+py*o.ux,-dx*o.uy+dy*o.ux,-o.halfD,o.halfD);
      const start=Math.max(.028,a,d),end=Math.min(limit,c,e);
      if(end>start)tree.push({start,end,z0:o.z,z1:o.top});
    }
  }
  return tree;
}
export function fiestaOccludes(columns,eye,slope){
  return columns.some(b=>{const [a,c]=slabs(eye,slope,b.z0,b.z1);return Math.max(b.start,a)<Math.min(c,b.end);});
}
