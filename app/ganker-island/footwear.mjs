import { mixColor } from "./styleGeometry.mjs";

const newShoe=(id,label,group,shape,base,secondary,trim,cut=2)=>({
  id:"sh-"+id,label,group,shape,base,secondary,trim,cut,pattern:"solid",
});
export const shoeGroups=["Tenis","Casual","Formal y flats","Tacones","Botas","Sandalias"];
const bootShapes=new Set(["ankle","chelsea","combat","bootplatform","knee","western","winter"]);
export function shoeShaftTop(shape,ankle,knee){
  if(!bootShapes.has(shape))return 0;
  if(shape==="knee")return knee+.35;
  return ankle+({winter:4,western:4.6,combat:3.35}[shape]??2.4);
}
export const newShoes=[
  newShoe("canvas","Tenis de lona","Tenis","canvas","#ebe4dc","#b4a69c","#fdf7ee",1),
  newShoe("running","Tenis de running","Tenis","running","#373b4c","#8b95ac","#ebe9e6",1),
  newShoe("chunky","Tenis chunky marfil","Tenis","chunky","#e1d4c6","#ad9f9a","#faf4ee",1),
  newShoe("platform","Tenis de plataforma","Tenis","platform","#e3b6c8","#bb829d","#f9eee8",1),
  newShoe("skate","Tenis altos de skate","Tenis","skate","#292632","#6d6677","#f0e5d7",1),
  newShoe("mesh","Tenis deportivos rosa","Tenis","running","#c88fa6","#e5b5c4","#f6ebea",1),
  newShoe("slip","Slip-on de cuadros","Casual","check","#332c39","#e1d0cc","#f8eee4"),
  newShoe("boat","Zapatos náuticos","Casual","boat","#805640","#4e352b","#e6cead"),
  newShoe("esp","Alpargatas de yute","Casual","esp","#bfa186","#725449","#e2bc8f"),
  newShoe("mule","Mules con hebilla","Casual","mule","#292634","#d4ad65","#5a4a47"),
  newShoe("loafer","Mocasines con cadena","Formal y flats","loafer","#644034","#e0b879","#9e7256"),
  newShoe("oxford","Oxford de piel","Formal y flats","oxford","#292734","#555163","#423c47"),
  newShoe("brogue","Brogues de contraste","Formal y flats","brogue","#dcc8b0","#8f6f60","#cba88e"),
  newShoe("monk","Zapatos con doble hebilla","Formal y flats","monk","#322e3a","#bd9a78","#685158"),
  newShoe("ballet","Balerinas con moño","Formal y flats","ballet","#d5a2a8","#9e647a","#eacfbd"),
  newShoe("mary","Mary Jane","Formal y flats","mary","#2e2734","#e4bf87","#846879"),
  newShoe("point","Flats de punta","Formal y flats","point","#9f3e53","#691f39","#bf7e86"),
  newShoe("stiletto","Zapatillas de tacón fino","Tacones","stiletto","#312730","#a56d79","#68434d",3),
  newShoe("block","Sandalias de tacón ancho","Tacones","block","#c49884","#a46f67","#e6c3a9",3),
  newShoe("pump","Zapatillas clásicas","Tacones","pump","#782d4a","#c17182","#af7380",3),
  newShoe("sling","Zapatillas slingback","Tacones","sling","#e1c4b0","#463441","#ad837f",3),
  newShoe("ankle","Botines de tacón","Botas","ankle","#794626","#a46942","#b7845b",3),
  newShoe("chelsea","Botas Chelsea","Botas","chelsea","#48342d","#251e23","#9b7055"),
  newShoe("combat","Botas militares","Botas","combat","#26252d","#645962","#554854"),
  newShoe("platform-boot","Botas de plataforma","Botas","bootplatform","#d5c6cc","#a98caa","#eee5dd"),
  newShoe("knee","Botas hasta la rodilla","Botas","knee","#e9ded1","#a38c80","#d3b797"),
  newShoe("western","Botas vaqueras","Botas","western","#855437","#b88057","#b68b64"),
  newShoe("winter","Botas de invierno","Botas","winter","#836a59","#e2cdbc","#705744"),
  newShoe("flat","Sandalias de tiras","Sandalias","flat","#ad7b5a","#dab79c","#ccaa85"),
  newShoe("slide","Sandalias acolchadas","Sandalias","slide","#d48ba5","#efbdd0","#e8adbf"),
  newShoe("gladiator","Sandalias gladiadoras","Sandalias","gladiator","#8c5d46","#e4b98d","#b78b61"),
  newShoe("wedge","Sandalias de cuña","Sandalias","wedge","#e0bc9a","#f0d1c0","#ac7d50",3),
  newShoe("flip","Sandalias de dedo","Sandalias","flip","#789f91","#acccc0","#c1dad1"),
  newShoe("jelly","Sandalias tipo jelly","Sandalias","jelly","#ab90bc","#d6c2dc","#ba9fc8"),
];

// A faceted sole with a narrow heel and tapered toe. The front is positive Z.
function shoeLoft(mesh,x,lift,z,layers,color){
  const points=[],faces=[],n=8;
  for(const {y,w,heelW,front,back,rise=0} of layers){
    const rim=[[-heelW*.39,back],[heelW*.39,back],[w*.50,back+.85],[w*.51,front-1.15],
      [w*.31,front],[-w*.31,front],[-w*.51,front-1.15],[-w*.50,back+.85]];
    for(const [u,v] of rim)points.push([x+u,y+lift+Math.max(0,(front-v)/(front-back))*rise,z+v]);
  }
  faces.push({ids:Array.from({length:n},(_,i)=>n-1-i),color,light:.68});
  for(let row=0;row<layers.length-1;row++)for(let j=0;j<n;j++){
    const k=(j+1)%n;
    faces.push({ids:[(row+1)*n+j,row*n+j,row*n+k,(row+1)*n+k],color,light:j%3===0?.91:j%3===1?.77:1});
  }
  faces.push({ids:Array.from({length:n},(_,i)=>points.length-n+i),color,light:1.13});
  mesh(points,faces);
}

function ankleSeat(shape,cut){
  if(bootShapes.has(shape)||shape==="skate")return 6;
  if(shape==="chunky")return 3.45;
  if(shape==="platform")return 3.81;
  if(shape==="canvas"||shape==="running")return 3.01;
  if(shape==="stiletto"||shape==="sling"||shape==="wedge")return 3.26;
  if(shape==="pump"||shape==="block")return 2.94;
  if(["flat","slide","gladiator","flip","jelly"].includes(shape))return 1.77;
  if(["mary","ballet","point","mule"].includes(shape))return 1.87;
  return shape?2.80:cut===3?2.75:4;
}

// The shin starts at the height slider's ankle joint, while each shoe ends at
// its own collar. Give the exposed ankle a real taper into the heel seat.
export function fitShoeAnkle(shape,cut,{x,z,lift,ankle,width,skin,mesh}){
  const seat=ankleSeat(shape,cut);
  if(seat>=ankle+.16)return;
  const openLow=["flat","slide","flip","jelly","gladiator","wedge","block","mule","ballet","point","mary","sling"].includes(shape);
  const top=ankle+.34,bottom=seat-.25,shift=openLow?-.45:-.22;
  const layers=[[bottom,3.58,3.45,shift],[Math.min(top-.08,bottom+(top-bottom)*.58),4.01,3.75,shift*.52],
    [top,4.48,4.43,0]];
  const outline=[[-.32,-.50],[.32,-.50],[.50,-.28],[.50,.33],[.30,.50],[-.30,.50],[-.50,.33],[-.50,-.28]];
  const points=layers.flatMap(([y,w,d,a])=>outline.map(([u,v])=>[x+u*w*width,y+lift,z+a+v*d]));
  const n=outline.length,ids=outline.map((_,i)=>i);
  const faces=[{ids:[...ids].reverse(),color:skin,light:.72}];
  for(let row=0;row<layers.length-1;row++)for(let j=0;j<n;j++){
    const a=row*n+j,b=row*n+(j+1)%n;
    faces.push({ids:[a+n,a,b,b+n],color:skin,light:j<2?.77:j<5?1.06:.90});
  }
  faces.push({ids:ids.map(i=>i+n*2),color:skin,light:1.06});
  mesh(points,faces);
}

export function renderShoe(item,{x,z,lift,knee,ankle,side,skin,put,mesh,plate}){
  const {base,secondary,trim,shape}=item;
  const hi=mixColor(base,"#ffffff",.24), low=mixColor(base,"#15121a",.37);
  const row=(y,w=5.9,front=5.15,back=-2.42,heelW=w,rise=0)=>({y,w,front,back,heelW,rise});
  const draw=(layers,color)=>shoeLoft(mesh,x,lift,z,layers,color);
  const box=(u,v,d,w,h,l,color)=>put(x+u,y(v),z+d,w,h,l,color);
  const y=(v)=>v+lift;
  const sole=(height=.65,w=5.95,f=5.28,b=-2.55)=>draw([row(.02,w-.20,f-.14,b+.12),row(height,w,f,b)],trim);
  const panel=(points,depth,thick,c)=>plate(points.map(([u,v])=>[x+u,y(v)]),z+depth,thick,c);
  const sneaker=["canvas","running","chunky","platform","skate"].includes(shape);
  const boots=bootShapes.has(shape);
  const sandal=["flat","slide","gladiator","wedge","flip","jelly","block"].includes(shape);
  const heels=["stiletto","pump","block","sling","wedge"].includes(shape);
  const lace=(top,count=3,tone=secondary)=>{
    for(let i=0;i<count;i++){
      box(0,top+i*.16,2.14-i*.78,2.68-i*.18,.28,.38,tone);
      if(i%2===0){box(-1.47,top+i*.16,2.14-i*.78,.34,.35,.36,low);box(1.47,top+i*.16,2.14-i*.78,.34,.35,.36,low);}
    }
  };
  if(sneaker){
    const chunky=shape==="chunky"||shape==="platform";
    const w=chunky?6.66:6.06,bot=shape==="platform"?1.58:chunky?1.22:.78;
    sole(bot,w); 
    if(chunky)for(let i=0;i<4;i++)box(side*w*.49,.46,-1.6+i*1.71,.26,.62,.76,mixColor(trim,low,.25));
    draw([row(bot-.03,w-.13),row(bot+1.14,w-.15,5.12),row(bot+2.23,w-.75,3.25,-2.30)],base);
    box(0,bot+1.01,4.83,w*.74,.75,.49,shape==="canvas"||shape==="skate"?trim:hi);
    box(side*(w*.47),bot+1.10,1.01,.24,.55,3.91,secondary);
    lace(bot+2.26,shape==="running"?4:3,shape==="canvas"||shape==="skate"?trim:hi);
    if(shape==="skate"){
      box(0,3.65,-.86,5.75,4.13,3.76,base);
      for(let i=0;i<4;i++)box(0,2.8+i*.60,1.09,2.46,.29,.29,trim);
      box(side*2.98,4.31,-.91,.36,1.31,1.31,trim);
    }else if(shape==="running"){
      for(let i=0;i<3;i++)box(side*w*.49,bot+1.24+i*.18,1.50-i*.64,.31,.34,.51,hi);
    }
    return;
  }
  if(boots){
    const big=shape==="bootplatform"||shape==="combat";
    const kneeHigh=shape==="knee",shaft=shoeShaftTop(shape,ankle,knee);
    const b=shape==="ankle"?1.03:big?1.18:.78;
    if(shape==="ankle"){
      draw([row(.32,5.80,5.16,-2.47,5.4,.73),row(b,6.02,5.24,-2.50,5.54,.73)],trim);
    }else sole(b,big?6.68:6.12);
    draw([row(b-.02,6.01),row(2.33,5.92,5.14,-2.44),row(3.5,5.60,3.32,-2.34)],base);
    const shaftWidth=kneeHigh?6.24:shape==="winter"?6.58:5.89;
    // Carry the upper across the whole shin and overlap the toe box. The
    // front must sit ahead of the leg (including its small highlight strip).
    const face=2.99,back=-2.98,center=(face+back)/2,depth=face-back;
    box(0,(2.9+shaft)/2,center,shaftWidth,shaft-2.75,depth,base);
    box(0,shaft-.19,center,shaftWidth+.27,.65,depth+.18,shape==="winter"?secondary:hi);
    if(shape==="ankle"){box(0,.74,-1.66,3.83,1.41,2.04,low);box(side*2.97,shaft*.73,.94,.23,shaft*.47,.29,secondary);}
    if(shape==="chelsea")box(side*2.96,shaft*.76,-.57,.27,shaft*.37,2.35,secondary);
    if(shape==="combat"||shape==="bootplatform"||shape==="winter"){
      const n=shape==="combat"?6:4;
      for(let i=0;i<n;i++){
        const v=3.44+i*(shaft-3.55)/n;
        box(0,v,face+.06,2.66,.27,.32,secondary);
        if(i%2===1){box(-1.48,v,face+.04,.37,.34,.30,trim);box(1.48,v,face+.04,.37,.34,.30,trim);}
      }
    }
    if(shape==="western")for(const s of [-1,1])for(let i=0;i<3;i++){
      box(s*(.57+i*.49),shaft-1.2-i*.53,face+.03,.39,.56,.29,secondary);
    }
    if(kneeHigh){
      box(side*3.13,shaft-1.66,.8,.29,shaft-4.4,.40,low);
      box(side*3.20,shaft-1.23,.8,.35,.67,.52,secondary);
    }
    return;
  }
  if(heels){
    const thin=shape==="stiletto"||shape==="sling", wide=shape==="block";
    const rise=shape==="wedge"?2.4:thin?2.65:2.02, sw=wide?5.90:5.30;
    if(shape==="wedge")draw([row(.05,5.9,5.15),row(.65,5.98,5.19,-2.49,5.92,rise)],trim);
    else{
      draw([row(.06,sw-.15,5.55,-2.37,4.42,rise),row(.76,sw,5.56,-2.40,4.58,rise)],trim);
      box(0,rise*.52,-1.84,thin?1.03:2.27,rise+.15,thin?1.06:1.95,base);
      box(0,.17,-1.84,thin?1.18:2.39,.34,thin?1.10:2.24,low);
    }
    if(sandal){
      draw([row(.68,5.12,5.08,-2.07,4.2,rise),row(1.34,5.05,4.82,-1.92,4.14,rise)],skin);
      box(0,1.56,3.76,sw-.55,.57,1.1,base);
      box(0,1.90+rise,-1.55,4.66,.49,3.27,base);
      box(side*2.35,1.91+rise,-.89,.35,.62,.74,secondary);
    }else{
      draw([row(.71,sw,5.58,-2.45,4.4,rise),row(1.47,sw-.40,5.24,.41,3.86)],base);
      draw([row(1.20,4.42,3.39,-2.22,4.18,rise),row(1.57,4.40,3.39,-2.0,4.11,rise*.90)],skin);
      box(0,1.61,4.75,shape==="pump"?3.72:2.73,.55,.78,base);
      box(0,2.19+rise,-2.19,4.45,shape==="sling"?.47:.76,.55,shape==="sling"?secondary:base);
      if(shape==="sling")box(0,1.90,3.69,2.32,.33,.53,secondary);
    }
    return;
  }
  if(sandal){
    const tall=shape==="slide"?.90:.46;
    sole(tall);
    draw([row(tall,5.47,5.0,-2.04),row(1.77,5.20,4.85,-1.85)],skin);
    if(shape==="flip"){
      for(const s of [-1,1])for(let j=0;j<4;j++)box(s*j*.63,1.79,3.53-j*.58,.69,.35,.66,base);
    }else if(shape==="slide"){
      box(0,1.79,2.65,5.72,.72,2.31,base);
      for(let j=-2;j<=2;j++)box(j*.91,2.18,2.45+(j%2)*.36,.55,.20,.53,secondary);
    }else{
      for(let i=0;i<(shape==="jelly"?4:3);i++)box(0,1.82+i*.08,3.77-i*1.21,5.57,.37,.56,base);
      if(shape==="gladiator"){
        for(let i=0;i<3;i++){
          box(0,2.50+i*.88,-.54,4.73,.32,3.58,base);
          box(side*2.43,2.50+i*.88,1.12,.37,.43,.58,secondary);
        }
      }else box(side*2.67,1.87,.42,.36,.59,.74,secondary);
    }
    return;
  }
  const pointed=shape==="point", flat=["mary","ballet","point","mule"].includes(shape);
  const f=pointed?5.82:5.15;
  sole(flat?.43:.68,flat?5.49:5.94,f+.11);
  draw([row(flat?.40:.66,flat?5.51:5.89,f),row(flat?1.38:1.95,flat?5.25:5.55,f-.19),
    row(flat?1.87:2.80,flat?4.75:5.0,flat?3.13:3.28,-2.23)],base);
  if(flat||shape==="boat")box(0,flat?1.75:2.77,-.64,3.62,.23,2.74,shape==="mule"?skin:mixColor(secondary,skin,.45));
  if(shape==="mary"||shape==="monk"||shape==="loafer"||shape==="mule"){
    const n=shape==="monk"?2:1;
    for(let i=0;i<n;i++){
      box(0,(flat?2.06:2.91)-i*.08,1.75-i*.91,flat?5.04:5.32,.47,.64,shape==="loafer"?secondary:low);
      box(side*(flat?1.62:1.78),flat?2.31:3.07,1.75-i*.91,.70,.31,.64,secondary);
    }
  }
  if(shape==="oxford"||shape==="brogue"||shape==="boat")lace(2.82,shape==="boat"?2:3,secondary);
  if(shape==="brogue")for(let j=-2;j<=2;j++)box(j*.69,1.93,4.17,.30,.22,.32,low);
  if(shape==="check")for(let i=0;i<3;i++)for(let j=-2;j<=2;j++)if((i+j+8)%2===0)
    box(j*.85,i===0?1.96:2.82,4.31-i*.85,.87,.18,.70,secondary);
  if(shape==="ballet"){
    box(0,1.98,3.69,.59,.46,.59,secondary);
    for(const s of [-1,1])box(s*.83,1.94,3.70,.91,.31,.77,secondary);
  }
  if(shape==="esp")for(let i=0;i<6;i++)box(side*2.96,.43,-1.65+i*1.04,.20,.43,.34,secondary);
  if(shape==="point")box(0,1.49,5.19,1.67,.38,.54,hi);
}
