import { fabricFor, hairTones, shade, wardrobeForRender } from "./wardrobe.mjs";
import { santaHatStyle } from "./holidayWardrobe.mjs";
import { maleHairMesh } from "./maleHair.mjs";
import { layeredHair } from "./layeredHair.mjs";
import { rearHairFinish,referenceHairStart,womensReferenceMesh } from "./womensHair.mjs";
import { facePixels, lashPixels } from "./faceStyles.mjs";
import { facialHairMesh } from "./facialHair.mjs";
import { outfitTexture } from "./outfitPixels.mjs";
import { fashionItem,fashionPalette,fashionTexture } from "./fashionCatalog.mjs";
import { tailorTop } from "./tailoring.mjs";
import { earringMesh } from "./earrings.mjs";
import { LEFT_GRIP,RIGHT_GRIP,makePose,welcomeArm } from "./islandMotion.mjs";
import { cleanTicket } from "./venuePlans.mjs";
import { fitShoeAnkle,renderShoe,shoeShaftTop } from "./footwear.mjs";
import { skirtLeg,tailorSkirt,tailorWomensArm,tailorWomensPants,tailorWomensTop,tailorWomensWaist } from "./womensTailoring.mjs";
import { accessoryDefaultColor,bagMesh,hairTiePositions,hairUnderCap,hairUnderSantaHat,headFitAt,headwearMesh,necklaceMesh,wristMesh,wristTieMesh } from "./accessories.mjs";
import { torsoContour } from "./styleGeometry.mjs";
import { itemMesh } from "./fiestaMeshes.mjs";
import { drinkable } from "./fiestaCatalog.mjs";
const faces=[
  {ids:[0,3,2,1],light:1}, {ids:[4,5,6,7],light:.59},
  {ids:[0,4,7,3],light:.78}, {ids:[1,2,6,5],light:.72},
  {ids:[3,7,6,2],light:1.14}, {ids:[0,1,5,4],light:.52},
];
const blend=(a,b,t)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
const fabricLight=(hex,light,shine)=>shine?"#"+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*light+shine)).toString(16).padStart(2,"0")).join(""):shade(hex,light);
const partY=part=>{
  if(Number.isFinite(part.y))return part.y;
  const points=part.rim??part.points;
  return points?points.reduce((s,p)=>s+p[1],0)/points.length:0;
};
const shoulderWidth=(f,strength,loose,width)=>((f?12.4:14.2+strength*3.15)+(loose?.8:0))*width;
const armPivot=(sw,strength)=>sw/2+1.1+strength*.62;
const limbCache=new WeakMap();
export function knightArmBounds(source,side){
  let metric=source&&typeof source==="object"?limbCache.get(source):null;
  if(!metric){
    const a=wardrobeForRender(source),height=(a.h-100)/100,strength=(a.mu??0)/5;
    const hip=22+23*height,shoulder=35+37*height,elbow=hip+(shoulder-hip)*.49;
    const sw=shoulderWidth(a.body===2,strength,fashionItem("tx",a.ct,a.body)?.fit==="wide",1+height*.23);
    metric={pivot:armPivot(sw,strength),y:shoulder,reach:shoulder-elbow+Math.hypot(.55,6.3,.35),height};
    if(source&&typeof source==="object")limbCache.set(source,metric);
  }
  return {...metric,x:side*metric.pivot};
}

function torsoSurface(shoulder,hip,sw,waist,amount,color,tex,belly=0,blouse=false){
  const rows=belly?[0,.09,.20,.31,.40,.50,.62,.70,.81,.91,1]:[0,.09,.20,.31,.40,.50,.62,.81,1];
  const cols=[0,.14,.29,.43,.57,.71,.86,1],points=[],surfaces=[],uv=[];
  for(const v of rows)for(const u of cols){
    const width=sw+(waist-sw)*v,x=(u-.5)*width;
    points.push([x,shoulder+(hip-shoulder)*v,3.7+torsoContour(u,v,amount,belly)+.012]);
    if(tex)uv.push([tex.u0+(tex.u1-tex.u0)*u,tex.v0+(tex.v1-tex.v0)*v]);
  }
  for(let r=0;r<rows.length-1;r++)for(let c=0;c<cols.length-1;c++){
    const i=r*cols.length+c,j=i+cols.length;
    const u=(cols[c]+cols[c+1])/2;
    const band=Math.sin(Math.PI*u)**1.3, strength=Math.min(.28,.13+amount*.062);
    const v=(rows[r]+rows[r+1])/2;
    const bellyShade=Math.max(0,1-Math.abs(v-.81)/.18)*Math.min(.33,belly*.092);
    const shadow=((amount>0?(r===3?.54:r===4?1:r===5?.45:0)*strength*(blouse?1.27:1):0)+bellyShade)*band;
    const bellyShine=Math.max(0,1-Math.abs(v-.52)/.17)*belly*2.2;
    const shine=((amount>0?(r===1?5.6:r===2?2.7:0)*(.64+amount*.28)*(blouse?1.24:1):0)+bellyShine)*band;
    for(const ids of [[i,i+1,j],[i+1,j+1,j]])surfaces.push({
      ids,light:1-shadow,shine,color,tex,
    });
  }
  return {points,surfaces,uv:tex?uv:null};
}

export function makeKnight(source,{walking=false,frame=0,talking=false,crouch=0,running=false,airborne=false,wave=null,emote=null,held=null,ticket=null}={}){
  const a=wardrobeForRender(source), parts=[];
  const put=(x,y,z,w,h,d,color,tex)=>parts.push({x,y,z,w,h,d,color,tex});
  const plate=(rim,z,d,color,tex)=>parts.push({rim,z,d,color,tex});
  const mesh=(points,surfaces,uv)=>parts.push({points,surfaces,uv});
  const decal=(x,y,w,h,color,layer=0)=>parts.push({rim:[[x-w/2,y-h/2],[x-w/2,y+h/2],[x+w/2,y+h/2],[x+w/2,y-h/2]],z:5.46+layer*.004,d:0,color,decal:true});
  const [hairTop,hairBottom]=hairTones(a);
  const f=a.body===2, tall=(a.h-100)/100;
  const strength=(a.mu??0)/5,belly=(a.pb??0)/5;
  const hipSize=f?(a.hp??0):0;
  // Change limb lengths and joint locations, not the rendered image.
  const ankle=4+3*tall, knee=12+12*tall, hip=22+23*tall;
  const shoulder=35+37*tall, neck=38+42*tall;
  const item=emote?.id==="pinata"?{kind:"stick",style:0}:held,paper=cleanTicket(ticket);
  const pose=makePose({walking,frame,crouch,running,airborne,emote,holding:Boolean(item),ticket:Boolean(paper)},hip,knee,shoulder,ankle);
  const attach=(part,transform)=>{
    const old=part.transform;
    part.transform=old?(x,y,z)=>transform(...old(x,y,z)):transform;
  };
  const tag=(start,transform,active=pose.active)=>{
    if(!active)return;
    for(let i=start;i<parts.length;i++)attach(parts[i],transform);
  };
  const head=neck+6, width=1+tall*.23;
  const topStyle=fashionItem("tx",a.ct,a.body),pantStyle=fashionItem("px",a.cp,a.body),shoeStyle=fashionItem("fx",a.cf,a.body);
  const shirtColor=a.cm&1?a.tc:null,pantsColor=a.cm&2?a.pc:null,shoeColor=a.cm&4?a.fc:null;
  const topPalette=fashionPalette(topStyle,shirtColor),pantPalette=fashionPalette(pantStyle,pantsColor),shoePalette=fashionPalette(shoeStyle,shoeColor);
  const texS=outfitTexture("tx",fashionTexture("tx",topStyle,shirtColor)??a.tx),
    texP=outfitTexture("px",fashionTexture("px",pantStyle,pantsColor)??a.px),
    texF=outfitTexture("fx",fashionTexture("fx",shoeStyle,shoeColor)??a.fx);
  const uv=(map,u0=0,v0=0,u1=1,v1=1)=>map?{map,u0,v0,u1,v1}:undefined;
  const [,shirt,shirtHi,shirtMid]=fabricFor(texS?{...a,tc:texS.base}:a,"shirt");
  const [,bottom,bottomHi,bottomMid]=fabricFor(texP?{...a,pc:texP.base}:a,"pants");
  const [,shoe,shoeHi,shoeMid]=fabricFor(texF?{...a,fc:texF.base}:a,"shoe");
  const skin=a.sk, warm=shade(skin,.72), skinHi=shade(skin,1.16);
  const dress=f&&a.p===1;
  const bootTop=shoeShaftTop(shoePalette?.shape,ankle,knee);
  const tiePoints=a.hd===6?hairTiePositions(a.body,a.hs):[];
  const styledTop=f&&Boolean(topStyle?.tailored),styledBottom=f&&Boolean(pantStyle?.tailored);
  const wide=pantStyle?.fit==="wide",cargo=pantStyle?.fit==="cargo",short=pantStyle?.fit==="short",slim=pantStyle?.fit==="slim";
  const chunky=shoeStyle?.fit==="chunky",hiShoe=shoeStyle?.fit==="high";
  const loose=topStyle?.fit==="wide";
  const long=loose&&topStyle?.detail==="hood"||topStyle?.fit==="long";
  for(const side of [-1,1]){
    const start=parts.length,x=side*3.5*width,z=0,lift=0;
    const cloth=dress?skin:bottom, shadeCloth=dress?warm:bottomMid;
    const u=side<0?0:.5;
    const thigh=(wide?6.9:6.3)*width;
    if(styledBottom&&dress)skirtLeg(pantPalette,{x,hip,knee,ankle,bootTop,width,skin,skinHi,put});
    else if(styledBottom)tailorWomensPants(pantPalette,{
      side,x,hip,knee,ankle,bootTop,hipSize,width,skin,skinHi,put,plate,uv:(v0,v1)=>uv(texP,u,v0,u+.5,v1),
    });
    else{
    if(f&&hipSize!==0&&!dress){
      // Changes stay at the hip and taper back to the original knee position.
      const hx=x+side*hipSize*.29*width, hw=thigh+hipSize*.47*width;
      plate([[hx-hw/2,hip+.50],[x-thigh/2,knee-.50],
        [x+thigh/2,knee-.50],[hx+hw/2,hip+.50]],z+3.0+hipSize*.11,6.0+hipSize*.22,cloth,uv(texP,u,0,u+.5,.54));
    }else put(x,(hip+knee)/2,z,thigh,hip-knee+1,6.0,cloth,uv(!dress&&texP,u,0,u+.5,.54));
    const cuff=bootTop?Math.min(knee-.20,Math.max(ankle,bootTop-.54)):ankle;
    put(x,(knee+cuff)/2+lift,z,(wide?6.65:slim?4.85:5.5)*width,knee-cuff+1,5.2,short?skin:shadeCloth,uv(!dress&&!short&&texP,u,.54,u+.5,1));
    if(cargo){
      put(x+side*1.18,knee+3.1,z+3.05,2.25,2.7,.64,bottomMid);
      put(x+side*1.18,knee+4.28,z+3.39,2.5,.55,.26,bottomHi);
    }
    if(!texP||dress||short)put(x,(knee+cuff)/2+lift,z+2.7,3.7,(knee-cuff)*.74,.24,dress||short?skinHi:bottomHi);
    if(short)put(x,knee+.55,z,6.35,1.07,6.15,bottomMid);
    if(["stripe","goth","crease","jog"].includes(pantStyle?.detail)){
      const line=pantStyle.detail==="stripe"||pantStyle.detail==="goth",sx=x+(line?side*2.04:0);
      const tone=line?pantPalette.trim:bottomHi;
      put(sx,(hip+knee)/2,z+3.08,.40,hip-knee,.22,tone);
      put(sx,(knee+cuff)/2+lift,z+2.66,.38,knee-cuff,.19,tone);
      if(pantStyle.detail==="goth")for(let i=0;i<3;i++)put(sx-side*.59,knee+i*2.3+1,z+3.07,.66,.72,.25,tone);
      if(pantStyle.detail==="jog"&&!bootTop)put(x,ankle+.43+lift,z,5.1,1.1,5.38,bottomMid);
    }
    if(pantStyle?.detail==="rips"){
      put(x+side*.28,knee+1.35,z+3.08,2.25,.54,.21,pantPalette.trim);
      put(x-side*.55,knee-.93+lift,z+2.68,1.31,.47,.25,pantPalette.trim);
    }
    }
    const shoeStart=parts.length;
    if(shoePalette?.shape)renderShoe(shoePalette,{x,z,lift,knee,ankle,side,skin,put,mesh,plate});
    else if(a.f===0){
      put(x,2+lift,z+1.4,5.5,4,7,skin);
      put(x,1.0+lift,z+5,5.0,1.5,.34,skinHi);
    }else{
      const heel=a.f===3;
      put(x,heel?1.5+lift:2+lift,z+1.4,5.9,heel?2.5:4,7.7,shoe,texF?{...uv(texF),shoeSide:side<0?2:3}:undefined);
      put(x,(chunky?.82:.53)+lift,z+1.4,chunky?6.5:6,chunky?1.64:1.05,chunky?8.15:7.85,shoeMid);
      if(hiShoe)put(x,3.77+lift,z-.09,5.85,3.68,4.85,shoe);
      if(shoeStyle?.detail==="skate")put(x+side*2.96,1.89+lift,z+1.03,.27,.58,4.73,shoePalette.trim);
      if(!texF)put(x,heel?3+lift:3.3+lift,z+4.9,4.4,.65,.55,shoeHi);
      if(heel)put(x,1.25+lift,z-1.8,2.1,2.5,1.4,shoeMid);
    }
    fitShoeAnkle(shoePalette?.shape,a.f,{x,z,lift,ankle,width,skin,mesh});
    if(pose.seat){
      const seat=pose.seatLeg(side,x);
      for(let i=start;i<parts.length;i++){
        const part=parts[i],y=partY(part);
        const transform=i<shoeStart?y>knee?seat.thigh:seat.calf:bootTop>ankle+2?seat.foot:seat.flatFoot;
        attach(part,transform);
      }
    }else tag(start,pose.leg(side));
  }
  if(styledBottom&&!dress){
    const start=parts.length;
    tailorWomensWaist(pantPalette,{hip,hipSize,put,plate,texture:uv(texP,.395,0,.605,.18)});
    tag(start,pose.seat?pose.upper:pose.leg(0));
  }
  const torsoStart=parts.length;
  const sw=shoulderWidth(f,strength,loose,width);
  const waist=((f?10.4+hipSize*.47:12.7+belly*3.1)+(loose?1.3:0))*width;
  const amount=f?.86+(a.bt??0)*((a.bt??0)>0?.52:.25):strength*1.34;
  const bounds={sw,waist,hip,shoulder,amount,belly:belly*3.6};
  if(pose.seat>.18&&!dress){
    // The garment at the hips rests on the floor, underneath the raised knees.
    put(0,hip-.84,-.12,waist*.93,4.90,6.90,bottomMid);
    put(0,hip-2.12,-.04,waist*.80,2.32,7.09,bottom);
  }
  if(styledTop){
    const w=sw-.30,fit=waist-.20;
    plate([[-w/2,shoulder],[-fit/2,hip],[fit/2,hip],[w/2,shoulder]],3.65,7.23,skin);
    parts.push(torsoSurface(shoulder,hip,w,fit,amount*.80,skin,null));
    tailorWomensTop(topPalette,bounds,{mesh,put,texture:uv(texS)});
  }else{
  plate([[-sw/2,shoulder],[-waist/2,hip],[waist/2,hip],[sw/2,shoulder]],3.7,7.4,shirt,uv(texS));
  if(f||belly||strength)parts.push(torsoSurface(shoulder,hip,sw,waist,amount,shirt,uv(texS),belly*3.6,f&&a.t===1));
  if(!texS){
    put(0,hip+1,0,waist,1.9,7.3,shirtMid);
    if(!f&&!belly&&!strength)plate([[-sw*.39,shoulder-.8],[-waist*.33,hip+2],[waist*.22,hip+2],[waist*.32,shoulder-3]],3.86,.3,shirtHi);
  }
  if(f&&a.t===1){
    put(0,shoulder-1.25,3.95,4.1,1.35,.42,skin);
    put(0,shoulder-2.2,4,5.0,.72,.37,shirtMid);
  }else put(0,shoulder-.65,3.9,4.7,1.15,.52,shirtMid);
  }
  tag(torsoStart,pose.upper);
  const skirtStart=parts.length;
  if(dress&&styledBottom)tailorSkirt(pantPalette,{hip,knee,ankle,waist,hipSize,mesh,put,texture:uv(texP)});
  else if(dress){
    const hem=knee-1.0, flare=(9.6+hipSize*.22)*width;
    if(hipSize){
      const join=hip-(hip-hem)*.31, outer=(6.6+hipSize*.61)*width;
      plate([[-waist/2,hip],[-outer,join],[outer,join],[waist/2,hip]],4.3,8.6,bottom,uv(texP,0,0,1,.31));
      plate([[-outer,join],[-flare,hem],[flare,hem],[outer,join]],4.3,8.6,bottom,uv(texP,0,.31,1,1));
    }else plate([[-waist/2,hip],[-flare,hem],[flare,hem],[waist/2,hip]],4.3,8.6,bottom,uv(texP));
    plate([[-flare+1,hem+.1],[-flare+2,hem+1.15],[flare-2,hem+1.15],[flare-1,hem+.1]],4.47,.4,bottomMid);
    if(!texP)put(-3,(hem+hip)/2,4.45,1.5,(hip-hem)*.68,.40,bottomHi);
  }
  if(pose.seat)for(let i=skirtStart;i<parts.length;i++)parts[i].drapedCloth=true;
  tag(skirtStart,pose.seat?pose.seatSkirt:pose.upper);
  const accessoryStart=parts.length;
  if(a.bg)bagMesh(a.bg,a.ac??accessoryDefaultColor("bg",a.bg),{bounds,top:topStyle,put,plate,mesh});
  if(a.nk)necklaceMesh(a.nk,a.jc??accessoryDefaultColor("nk",a.nk),{
    bounds,neck,top:topStyle,put,plate,
  });
  tag(accessoryStart,pose.upper);
  for(const side of [-1,1]){
    const start=parts.length,x=side*armPivot(sw,strength),z=0;
    const elbow=hip+(shoulder-hip)*.49;
    const cuff=styledTop?tailorWomensArm(topPalette,side,{x,elbow,shoulder,skin,warm,put}):4.1+strength*.76;
    if(!styledTop){
    const sleeve=topStyle?.detail==="varsity"?topPalette.secondary:shirt;
    put(x,(elbow+shoulder)/2,z,(loose?5.3:f&&a.t===1?4.2:4.6)+strength*2.08,shoulder-elbow+(loose?1:0),5+strength*1.25,sleeve);
    put(x,elbow+.4,z,4.65+strength*1.68,1.25,5.05+strength*.88,long?sleeve:shirtMid);
    put(x-side*.3,elbow-3,z,(long?4.15:3.8)+strength*1.40,5.9,(long?4.6:4.2)+strength*.94,long?sleeve:skin);
    if(strength)put(x+side*.24,elbow-1.26,z+.42,3.45+strength*2.07,2.56,3.62+strength*1.40,long?sleeve:skinHi);
    if(long||topStyle?.detail==="polo")put(x-side*.30,elbow-(long?5.86:.3),z,4.35+strength*1.25,.77,4.77+strength*.81,topPalette.trim);
    put(x-side*.55,elbow-6.3,z+.35,3.9+strength*.42,2.3,4.45+strength*.36,warm);
    if(topStyle?.sleeveAccent==="fur"){
      const x0=x-side*.30,y=elbow-5.23;
      put(x0,y,z,4.57+strength*1.27,1.28,4.97+strength*.97,"#f1e4d4");
      for(let i=-2;i<=2;i++)put(x0+i*.76,y-.60+(i&1)*.21,2.51+strength*.48,.68,.49,.29,i&1?"#d7c3b8":"#fff5e4");
    }else if(topStyle?.sleeveAccent==="cane"||topStyle?.sleeveAccent==="knit"){
      for(let i=0;i<3;i++){
        const y=elbow-1.20-i*1.61;
        put(x-side*.30,y,z,4.23+strength*1.41,.62,4.66+strength*.97,i===1?topPalette.secondary:topPalette.trim);
      }
    }
    }
    if(side===RIGHT_GRIP&&(a.wr||a.rg))wristMesh(a.wr,a.rg,a.jc??accessoryDefaultColor("wr",a.wr),{
      x:x-side*.37,y:elbow-5.78,width:cuff,depth:4.60+strength*.60,put,plate,
    });
    if(side===LEFT_GRIP&&a.hd===6&&!tiePoints.length)
      wristTieMesh(a.yc??accessoryDefaultColor("hd",6),x-side*.37,elbow-5.78,cuff,4.60+strength*.60,put);
    {
      const previewWave=side===1&&Number.isFinite(wave)?welcomeArm(x,shoulder,elbow,wave):null;
      const rig=previewWave?{upper:(...v)=>pose.upper(...previewWave.upper(...v)),lower:(...v)=>pose.upper(...previewWave.lower(...v)),
        joint:pose.upper(...previewWave.joint),shoulder:true}:pose.posedArm(side,x,elbow);
      if(!rig)tag(start,pose.arm(side,x,elbow));
      else{
        for(let i=start;i<parts.length;i++)attach(parts[i],partY(parts[i])>=elbow?rig.upper:rig.lower);
        const [jx,jy,jz]=rig.joint;
        const cover=styledTop&&!['bare','straps','short','roll'].includes(topPalette.sleeve)&&!(topPalette.neck==='asym'&&side<0);
        const clothed=styledTop?cover:long;
        const tone=clothed?(styledTop?topPalette.base:shirt):skin;
        put(jx,jy,jz,3.56+strength,2.44+strength*.28,3.66+strength,tone);
        put(jx,jy+.78,jz,3.06+strength,1.17,3.24+strength,tone);
        if(rig.shoulder){
          const topTone=styledTop?(cover?topPalette.base:skin):topStyle?.detail==="varsity"?topPalette.secondary:shirt;
          const anchor=parts.length;
          put(x-side*.76,shoulder-.34,.02,3.12+strength*1.08,2.75,4.54+strength*.77,topTone);
          tag(anchor,pose.upper,true);
        }
      }
      const carried=side===RIGHT_GRIP?item:paper?{kind:"ticket",style:paper}:null;
      if(carried){
        const item=carried;
        const stake=item.kind==="stick",gift=item.kind==="gift",meal=item.kind==="food",ice=item.kind==="ice",sparkler=item.kind==="sparkler",eating=emote?.id==="eat",drink=drinkable(item);
        const sweet=item.kind==="sweet"||item.kind==="cane",plate=meal&&item.style>=4;
        const tag=item.kind==="ticket",mic=item.kind==="mic";
        const scale=stake?19:gift?20:mic?25.6:sparkler?22:tag?26.6:(plate?28:meal?24.3:ice?30:sweet?26.8:17)*(drink?1:.79+.070*(item.bites??3));
        const wrist=(rig?.lower??pose.arm(side,x,elbow))(x-side*.55,elbow-6.30,stake?.66:gift?2.96:plate?1.93:1.04);
        if(!eating&&(!emote||emote.id.startsWith("dance")))wrist[0]+=side*(plate?1.53:tag?.74:1.19);
        const travel=emote?.id==="pinata"?Math.sin(Math.PI*(emote.progress??0)):0;
        const tilt=stake?side*(.20-1.70*travel):item.kind==="cane"?side*.19:sparkler?side*(.31+(emote?.id==="sparkWave"?Math.sin(emote.progress*Math.PI*2)*.54:0)):mic&&emote?.id==="sing"?.19:drink&&eating?.42:eating?.16:side*.065;
        const grip=stake?.135:gift?.062:tag?.051:item.kind==="cane"?.125:item.kind==="ornament"?.15:ice?.118:meal?(item.style>=4?.027:.081):.09;
        const ids=new Map(),pts=[],s=Math.sin(tilt),c=Math.cos(tilt);
        const point=v=>{
          if(!ids.has(v)){
            ids.set(v,pts.length);
            const [u,d,h]=v,fromGrip=h-grip,a=u-(item.kind==="cane"?.073:0);
            const z=plate?fromGrip*.74+d*.67:fromGrip,depth=plate?d*.74-fromGrip*.67:d;
            pts.push([wrist[0]+(a*c+z*s)*scale,wrist[1]+(z*c-a*s)*scale,wrist[2]+(-depth+z*(stake?.16+.18*travel:.04))*scale]);
          }
          return ids.get(v);
        };
        const surfaces=itemMesh(item).map(({v,color},i)=>({ids:v.map(point),color,light:i%5===0?.88:1,held:item.kind,hand:side}));
        parts.push({points:pts,surfaces,drapedCloth:true});
      }
    }
  }
  const upperStart=parts.length;
  tailorTop(topPalette,sw,shoulder,hip,put,plate);
  const headStart=parts.length;
  put(0,neck-2,0,5.4,5,5.6,skin);
  const rim=[[-6.25,head+3],[-3.9,head+6],[3.9,head+6],[6.25,head+3],[6.25,head-2],[4.7,head-5],[-4.7,head-5],[-6.25,head-2]];
  plate(rim,5.35,10,skin);
  plate([[-5.6,head+2.8],[-3.45,head+5.1],[3.4,head+5.1],[5.5,head+2.7],[4.5,head-2.8],[-4.45,head-2.8]],5.44,.2,skinHi);
  for(const side of [-1,1]){
    put(side*6.3,head-.5,1.0,1.7,3.2,3.0,skin);
    put(side*6.65,head-.3,2.63,.68,1.8,.28,warm);
  }
  if(a.er)earringMesh(a.er,a.es??0,a.ec??"#e6c477",head,put,plate);
  const facePalette={"#":"#30232a",w:"#fff7e5",p:"#ee939d",r:"#ed5775",b:"#75c8ee"};
  const dot=.68*a.sz/100;
  const pixels=facePixels(a.fs,talking),mouth=pixels.filter(([,y])=>y>=5);
  const mouthBottom=Math.max(...mouth.map(([,y])=>y));
  const makeup=a.mc??(a.mk===3?"#a980b7":"#d5798c"),lip=a.lc??"#bd4966";
  const drawFace=(x,y,w,h,color,layer)=>decal((x-7)*dot,head+(2.9-y)*dot,w*dot,h*dot,color,layer);
  if(emote?.id==="photoTongue"){
    drawFace(7.17,6.12,4.10,2.16,"#3c2330",6);
    drawFace(7.41,7.49,2.73,2.67,"#ae4868",7);
    drawFace(7.37,7.59,2.12,2.03,"#ef7796",8);
    drawFace(7.45,7.60,.35,1.04,"#bd537a",9);
  }
  if(f&&a.mk){
    for(const side of [-1,1]){
      const x=7+side*5.9;
      if(a.mk===1||a.mk===4){
        drawFace(x,4.08,2.24,.73,blend(skin,makeup,a.mk===1?.57:.71),1);
        drawFace(x-side*.49,4.53,.89,.30,blend(skin,makeup,.30),1);
      }
      if(a.mk===3||a.mk===4){
        drawFace(7+side*4.02,-.30,2.88,.60,blend(skin,makeup,.66),1);
        drawFace(7+side*4.63,-.70,.87,.30,blend(makeup,"#fff2e7",.46),1);
      }
      if(a.mk===2||a.mk===4){
        drawFace(7+side*5.55,.63,1.00,.53,blend(makeup,"#20131c",.72),1);
        drawFace(7+side*6.13,.24,.58,.42,blend(makeup,"#20131c",.72),1);
      }
    }
  }
  for(const [x,y,mark] of pixels){
    const clearance=a.m?(y<4?.62:y>=5?-.48:0):0;
    let tone=facePalette[mark];
    if(f&&a.mk&&mark==="p")tone=blend(skin,makeup,a.mk===1||a.mk===4?.67:.24);
    if(f&&a.lp&&y>=5&&mark==="#"){
      const outer=x===5||x===9;
      if(!outer||mouth.length<7)tone=a.lp===3&&y===mouthBottom?blend(lip,"#ffc5bc",.41):lip;
    }
    decal((x-7)*dot,head+(2.9-y+clearance)*dot,dot+.015,dot+.015,tone,2);
    if(f&&a.lp===2&&y===mouthBottom&&x===7&&mark==="#")
      drawFace(x-.18,y-.21,.55,.30,blend(lip,"#fff1ea",.64),3);
  }
  if(f&&a.ls){
    const ink=blend("#231820",skin,a.ls===1?.14:.06);
    for(const [x,y,w,h] of lashPixels(a.ls,pixels))drawFace(x,y,w,h,ink,1.8);
  }
  if(a.body===1&&(a.b||a.m))facialHairMesh(head,a.b,a.m,a.bc??hairTop,skin,dot,put,plate);
  const hairStart=parts.length;
  if(a.hs&&a.body===2)rearHairFinish(a.hs,head,hairTop,hairBottom,mesh);
  if(a.hs&&a.body===1){
    maleHairMesh(a.hs,head,hairTop,put,plate,hairBottom);
  }else if(a.body===2&&a.hs>=referenceHairStart){
    womensReferenceMesh(a.hs,head,hairTop,hairBottom,mesh);
  }else if(a.body===2&&a.hs>=5){
    layeredHair(a.hs,head,hairTop,hairBottom,put,plate);
  }else if(a.hs){
    put(0,head+4.45,-.6,13.1,3.5,11.3,hairTop);
    put(0,head+1.65,-4.42,12.5,6.8,2.45,shade(hairBottom,.7));
    for(let i=0;i<(a.hs===1?4:7);i++){
      const x=-5+i*(a.hs===1?3.1:1.65), y=head+5+(a.hs===2?(3-Math.abs(i-3))*.42:a.hs===3?i%2*.8:0);
      put(x,y,1.1,2.8,a.hs===1?1.8:2.9,8.4,i%3? hairTop:shade(hairTop,1.23));
      if(a.hs>=2)plate([[x-1.5,y+.8],[x-.2,y-2.7],[x+1.4,y-.4],[x+1.5,y+1]],5.93+i*.013,1.2,shade(hairTop,.82+i*.046));
      put(x+.40,y+1.14,-1.8-(i%2)*1.2,.39,.49,2.4,shade(hairTop,i%2?1.23:.86));
      put(x,head+2.3+(i%2)*.57,-5.59,.49,2.5,.31,shade(hairBottom,i%2?.84:1.13));
    }
    if(a.hs===4)for(const side of [-1,1])put(side*5.65,head-2.0,-2,2.45,11.2,6.3,hairBottom);
  }
  if(a.hd){
    const fit=headFitAt(parts.slice(headStart),head);
    if(a.hd===1||a.hd===santaHatStyle){
      const tuck=a.hd===santaHatStyle?hairUnderSantaHat(head,fit):hairUnderCap(head,fit);
      for(let i=hairStart;i<parts.length;i++)parts[i].transform=tuck;
      if(a.hs)for(const side of [-1,1]){
        const buzz=a.body===1&&a.hs===7,long=a.body===2||[1,5,11,12,13,18,19].includes(a.hs);
        const end=buzz?0:long?1.29:.56,temple=buzz?.61:long?1.23:.98;
        put(side*6.18,head+2.34-end*.39,-1.04,temple,1.35+end,5.37,buzz?shade(hairBottom,.82):hairBottom);
        put(side*6.32,head+2.27-end*.61,1.64,.55+temple*.25,.72+end*.84,2.12,shade(hairBottom,.80));
        if(!buzz)put(side*6.67,head+1.95-end*.73,.36,.18,.58+end*.51,2.76,shade(hairTop,1.16));
      }
    }
    headwearMesh(a.hd,a.yc??accessoryDefaultColor("hd",a.hd),{head,fit,put,plate,mesh,tiePoints});
  }
  tag(upperStart,pose.upper);
  return parts;
}

export function projectKnight(boxes,yaw,tilt=.20,svg=true){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const project=(x,y,z)=>[x*c-z*s,(x*s+z*c)*tilt-(y-25),x*s+z*c+y*tilt];
  const output=[];
  function push(ids,light,points,b,key,coords,draped=false){
    let p=ids.map((i)=>points[i]);
    const area=(p[1][0]-p[0][0])*(p[2][1]-p[0][1])-(p[1][1]-p[0][1])*(p[2][0]-p[0][0]);
    if(Math.abs(area)<=.002||area<0&&!draped)return;
    if(area<0){ids=[...ids].reverse();p=p.reverse();light*=.82;}
    output.push({key,depth:p.reduce((sum,a)=>sum+a[2],0)/p.length,...(b.held?{held:b.held,hand:b.hand}:{}),
      vertices:p,...(svg?{points:p.map(([u,v])=>`${u.toFixed(2)},${v.toFixed(2)}`).join(" ")}:{ }),fill:fabricLight(b.color,light,b.shine??0),
      ...(coords?{texture:b.tex.map,uv:ids.map(i=>coords[i]),light,shine:b.shine??0}:{})});
  }
  const mapUV=(b,x,y)=>[b.tex.u0+x*(b.tex.u1-b.tex.u0),b.tex.v0+y*(b.tex.v1-b.tex.v0)];
  boxes.forEach((b,index)=>{
    const point=(x,y,z)=>b.transform?project(...b.transform(x,y,z)):project(x,y,z);
    if(b.surfaces){
      const points=b.points.map(([x,y,z])=>point(x,y,z));
      b.surfaces.forEach((face,i)=>push(face.ids,face.light,points,face,index+"-m"+i,face.tex?b.uv:null,b.drapedCloth));
      return;
    }
    if(b.rim){
      const rim=[...b.rim];
      const winding=rim.reduce((sum,[x,y],i)=>sum+x*rim[(i+1)%rim.length][1]-y*rim[(i+1)%rim.length][0],0);
      if(winding>0)rim.reverse();
      const n=rim.length, forward=Array.from({length:n},(_,i)=>i);
      const points=[...rim.map(([x,y])=>point(x,y,b.z)),...rim.map(([x,y])=>point(x,y,b.z-b.d))];
      const xs=rim.map(v=>v[0]),ys=rim.map(v=>v[1]),left=Math.min(...xs),right=Math.max(...xs),top=Math.max(...ys),bottom=Math.min(...ys);
      push(forward,1,points,b,index+"-f",b.tex?rim.map(([x,y])=>mapUV(b,(x-left)/(right-left),(top-y)/(top-bottom))):null);
      if(b.decal)return;
      push(forward.map((i)=>n*2-1-i),.64,points,b,index+"-b");
      forward.forEach((i)=>{const j=(i+1)%n;push([j,i,i+n,j+n],i%2?.78:.89,points,b,index+"-"+i);});
      return;
    }
    const x=b.x-b.w/2,y=b.y-b.h/2,z=b.z+b.d/2,X=x+b.w,Y=y+b.h,Z=z-b.d;
    const points=[
      [x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z],
    ].map((p)=>point(...p));
    faces.forEach(({ids,light},side)=>{
      const uv=b.tex&&(side===0||side===4)?(side===0?
        [[0,1],[1,1],[1,0],[0,0]]:[[0,0],[1,0],[1,1],[0,1]]):null;
      const coords=uv?Array.from({length:8},(_,i)=>mapUV(b,uv[i%4][0],side===4?(i<4?1:0):uv[i%4][1])):
        b.tex?.shoeSide===side?Array.from({length:8},(_,i)=>mapUV(b,i<4?1:0,i%4<2?1:0)):null;
      push(ids,light,points,b,index+"-"+side,coords);
    });
  });
  return output.sort((a,b)=>a.depth-b.depth);
}
