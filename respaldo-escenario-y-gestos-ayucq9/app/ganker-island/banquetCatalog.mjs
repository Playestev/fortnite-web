// The stage service points are also checked by the Supabase RPCs.
export const TABLE={x:.96,y:6.36,width:1.34,length:4.18,height:.82,scale:.76};
export const ICE={x:.58,y:3.57,width:.71,length:.81,height:1.56,scale:.71};
export const PHOTO={x:13.20,y:6.91,width:1.58,length:1.91,height:2.23,scale:.76};
export const PHOTO_ENTRY=[12.50,6.91],PHOTO_INSIDE=[13.13,6.91];
export const ICE_ENTRY=[1.05,3.57],MIC_POINT=[7.0,1.83];
export const TABLE_POINTS=[[1.52,5.20],[1.52,6.36],[1.52,7.52]];
export const SPEAKERS=[[1.93,2.34],[12.07,2.34]];

const menu=(es,en,base,highlight,drink=false,hot=false)=>({es,en,base,highlight,drink,hot});
export const MENU=Object.freeze([
  menu("Pan de la posada","Holiday bread","#b16a2d","#f0c17a"),
  menu("Ponche navideño","Christmas punch","#a74b38","#f5a45a",true,true),
  menu("Cerveza","Beer","#ca961e","#fff1c3",true),
  menu("Café","Coffee","#563027","#e7ccb2",true,true),
  menu("Pierna de pavo","Turkey leg","#9a4f30","#e7ae63",false,true),
  menu("Pierna de cerdo con puré y verduras","Roast pork with mashed potatoes and vegetables","#ab6649","#f4d6ab",false,true),
]);
const iceColors=[
  ["Vainilla","Vanilla","#fff0bc","#e4bf7a"],["Fresa","Strawberry","#ef99b1","#cd577b"],
  ["Menta","Mint","#b7e3aa","#63af83"],["Mora","Berry","#c8a2e6","#8857c9"],
  ["Chocolate","Chocolate","#a97655","#6f493a"],["Arándano","Blueberry","#8dcee9","#559ac7"],
  ["Mango","Mango","#ffd66d","#e9a546"],["Frambuesa","Raspberry","#f47888","#b34163"],
  ["Pistache","Pistachio","#d0e998","#90a953"],["Nube","Cloud","#d1ebee","#a6b0de"],
];
export const ICE_FLAVORS=Object.freeze(Array.from({length:20},(_,i)=>{
  const [es,en,base,highlight]=iceColors[i%10];
  return {es:`Helado de ${es.toLowerCase()}`,en:`${en} ice cream`,base,highlight,twist:i>=10};
}));
export const banquetItem=item=>item?.kind==="food"?MENU[item.style]:item?.kind==="ice"?ICE_FLAVORS[item.style]:null;
export const stageStations=Object.freeze([
  ...TABLE_POINTS.map(p=>({id:"banquet",p,range:1.29,z:.83})),
  {id:"ice",p:ICE_ENTRY,range:1.20,z:.93},
  {id:"photo",p:PHOTO_ENTRY,range:1.36,z:1.39},
  {id:"photo",p:PHOTO_INSIDE,range:1.03,z:1.33},
  {id:"mic",p:MIC_POINT,range:.98,z:1.65},
]);

const f=PHOTO.scale,px=PHOTO.x,py=PHOTO.y,ph=PHOTO.height*f;
export const stageFurniture=Object.freeze([
  {x0:TABLE.x-TABLE.width*TABLE.scale/2,x1:TABLE.x+TABLE.width*TABLE.scale/2,
    y0:TABLE.y-TABLE.length*TABLE.scale/2,y1:TABLE.y+TABLE.length*TABLE.scale/2,z0:.47,z1:TABLE.height*TABLE.scale+.02,solid:true},
  {x0:ICE.x-ICE.width*ICE.scale/2,x1:ICE.x+ICE.width*ICE.scale/2,y0:ICE.y-ICE.length*ICE.scale/2,
    y1:ICE.y+ICE.length*ICE.scale/2,z0:0,z1:ICE.height*ICE.scale,solid:true},
  // Keep the entrance clear, with solid side walls, ceiling and back.
  {x0:px-.78*f,x1:px+.78*f,y0:py-.96*f,y1:py-.80*f,z0:0,z1:ph,solid:true},
  {x0:px-.78*f,x1:px+.78*f,y0:py+.80*f,y1:py+.96*f,z0:0,z1:ph,solid:true},
  {x0:px+.66*f,x1:px+.80*f,y0:py-.96*f,y1:py+.96*f,z0:0,z1:ph,solid:true},
  {x0:px-.78*f,x1:px+.80*f,y0:py-.96*f,y1:py+.96*f,z0:2.03*f,z1:ph},
  ...SPEAKERS.map(([x,y])=>({x0:x-.25,x1:x+.25,y0:y-.19,y1:y+.19,z0:.66,z1:1.92,solid:true})),
]);
export function stageExtraBlocks(x,y,r){
  return stageFurniture.some(o=>o.solid&&Math.hypot(x-Math.max(o.x0,Math.min(o.x1,x)),y-Math.max(o.y0,Math.min(o.y1,y)))<r);
}
