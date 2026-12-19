// These coordinates also define server-side reach in the Fiesta migration.
export const PINATA=[12.22,2.34],STICKS=[12.92,3.40],GIFT_PILE=[12.58,6.43],GIFT_CORNER=[12.32,7.90];
export const TREE=[7,4.5],HOST=[2.82,5.82];
export const TREE_FOOT_RADIUS=1.36;
export const HOST_LOOK=Object.freeze({wardrobe:2,body:1,h:108,hs:6,b:4,bc:"#e5dfd2",sk:"#c68a61",fs:3,holiday:"msa",hd:10,yc:"#a91c34"});
export const STICK={kind:"stick",style:0};
export const STICK_COLORS=["#322447","#a53883","#ee5a72","#efa54b","#f1d15d","#389dbc","#327ba4","#417553"];
export const MAX_ITEMS=24,PINATA_HITS=9,RESET_SECONDS=20;
export const ITEM_KINDS=new Set(["stick","gift","ornament","sweet","cane"]);
export const DROP_POINTS=Object.freeze([
  [11.03,2.16],[11.30,1.54],[11.79,1.22],[12.42,1.07],[12.88,1.41],[13.45,1.80],
  [13.40,2.43],[12.95,2.76],[12.43,3.00],[11.86,3.31],[11.28,3.26],[10.83,2.79],
]);
export const PAINTINGS=Object.freeze([
  {es:"Moño escocés",en:"Tartan ribbon",x:2.18,y:.075,z:1.73,yaw:Math.PI},
  {es:"Pino de Navidad",en:"Christmas pine",x:4.12,y:.075,z:1.79,yaw:Math.PI},
  {es:"Una esfera nevada",en:"An ornament in the snow",x:9.80,y:.075,z:1.75,yaw:Math.PI},
  {es:"Regalos de la posada",en:"Posada gifts",x:3.35,y:8.925,z:1.70,yaw:0},
  {es:"Corona de invierno",en:"Winter wreath",x:5.28,y:8.925,z:1.76,yaw:0},
  {es:"El trineo de Navidad",en:"The Christmas sleigh",x:10.40,y:8.925,z:1.72,yaw:0},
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
export const itemStyle=(item)=>item?.kind==="gift"?GIFTS[item.style]:item?.kind==="stick"
  ?{es:"Palo de piñata",en:"Piñata stick",base:"#384a79",highlight:"#efae49"}:TREATS[item?.style];
export const edible=item=>item?.kind==="sweet"||item?.kind==="cane";
export const shareable=item=>item&&item.kind!=="stick"&&ITEM_KINDS.has(item.kind);
export const hasDrop=(remaining,i)=>(remaining&(1<<i))!==0;
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);

export const initialPinata=Object.freeze({round:1,hits:0,remaining:0,impact:0,broken:0});
export function pinataAt(state,now){
  if(state.broken&&now>=state.broken+RESET_SECONDS*1000)return {...initialPinata,round:state.round+1};
  return state;
}
export function nearbyFiesta({point,angle,held,items,pinata,room,now,hosts=[{id:"nico",point:HOST}]}){
  if(room!=="cabin")return null;
  const {remaining,broken,round}=pinataAt(pinata,now);
  const choices=[];
  const near=(id,p,range,priority=0,extra={})=>{
    const d=distance(point,p);if(d>range)return;
    const direction=d?(Math.cos(angle)*(p[0]-point[0])+Math.sin(angle)*(p[1]-point[1]))/d:1;
    if(direction<-.30&&d>.63)return;
    choices.push({id,d,p,score:d+(1-direction)*.52-priority,...extra});
  };
  if(broken&&now-broken>=650)DROP_POINTS.forEach((p,i)=>{if(hasDrop(remaining,i))near("candy",p,.86,.52,{drop:i,round,z:.25});});
  if(!broken){
    const stick=held?.kind==="stick"?held:items.find(i=>i.kind==="stick");
    near(stick?"hit":"needsStick",PINATA,1.43,.28,{item:stick?.id,z:1.68});
  }
  near("stick",STICKS,1.35,.06,{z:.65});
  near("gift",GIFT_PILE,2.18,.17,{z:1.05});
  near("gift",GIFT_CORNER,2.18,.17,{z:1.35});
  near("tree",TREE,2.22,.15,{z:1.24});
  hosts.forEach(host=>near("host",host.point,1.50,.14,{host,z:1.28}));
  return choices.sort((a,b)=>a.score-b.score)[0]??null;
}

const circleBlock=(x,y,r,p,rad)=>Math.hypot(x-p[0],y-p[1])<r+rad;
const giftSolid={x0:11.43,x1:13.92,y0:5.38,y1:8.91,z0:0,z1:1.68};
export function fiestaBlocks(x,y,r){
  const o=giftSolid;
  return circleBlock(x,y,r,TREE,TREE_FOOT_RADIUS)||circleBlock(x,y,r,STICKS,.31)||
    Math.hypot(x-Math.max(o.x0,Math.min(o.x1,x)),y-Math.max(o.y0,Math.min(o.y1,y)))<r;
}
const slabs=(o,d,min,max)=>d?[(min-o)/d,(max-o)/d].sort((a,b)=>a-b):o<min||o>max?[Infinity,-Infinity]:[-Infinity,Infinity];
const treeTiers=[[.35,1.06,1.32],[1.06,1.61,1.11],[1.61,2.22,.86],[2.22,2.81,.59],[2.81,3.52,.31]];
export function occluderBetween(camera,point){
  const dx=point[0]-camera[0],dy=point[1]-camera[1],len=dx*dx+dy*dy;
  if(len<.20)return false;
  return [[TREE,1.7],[GIFT_PILE,2.22],[GIFT_CORNER,1.81]].some(([p,r])=>{
    const x=p[0]-camera[0],y=p[1]-camera[1],t=(x*dx+y*dy)/len;
    return t>0&&t<1.1&&Math.hypot(x-dx*t,y-dy*t)<r;
  });
}
export function fiestaOccluders(x,y,dx,dy,limit){
  const tx=x-TREE[0],ty=y-TREE[1],term=dx*dx+dy*dy,b=(dx*tx+dy*ty)/term,perp2=Math.max(0,tx*tx+ty*ty-b*b*term);
  const tree=treeTiers.flatMap(([z0,z1,r])=>{
    if(perp2>=r*r)return [];
    const delta=Math.sqrt((r*r-perp2)/term),start=Math.max(.02,-b-delta),end=Math.min(limit,-b+delta);
    return end>start?[{start,end,z0,z1}]:[];
  });
  const [a,c]=slabs(x,dx,11.74,13.83),[d,e]=slabs(y,dy,5.57,8.78),start=Math.max(.02,a,d),end=Math.min(c,e,limit);
  if(end>start)tree.push({start,end,z0:0,z1:1.09});
  return tree;
}
export function fiestaOccludes(columns,eye,slope){
  return columns.some(b=>{const [a,c]=slabs(eye,slope,b.z0,b.z1);return Math.max(b.start,a)<Math.min(c,b.end);});
}
