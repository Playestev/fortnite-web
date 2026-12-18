export const referenceHairLabels=[
  "Shag con fleco ligero","Capas largas con ondas","Bob ondulado lateral","Corte mariposa",
  "Pixie con fleco abierto","Lacio largo en capas","Shag de rizos","Lob con mechones bicolor",
  "Bob redondo con fleco","Rizos largos definidos","Capas medias con puntas hacia afuera",
  "Bob con microfleco","Wolf cut corto","Coleta alta ondulada","Dos coletas onduladas",
  "Coleta baja cruzada","Coleta alta trenzada","Bob de rizos pequeños",
];
export const referenceHairStart=8;
const shade=(hex,f,add=0)=>"#"+hex.slice(1).match(/../g).map(c=>Math.min(255,Math.round(parseInt(c,16)*f+add)).toString(16).padStart(2,"0")).join("");
const blend=(a,b,t)=>"#"+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,"0")).join("");
// length, crown height, volume, fringe, wave, shape
const shapes=[
  [9,7.5,1,"wispy",1.05,"shag"],[17,7.5,1.1,"curtain",1.43,"layers"],
  [7,7.6,.9,"side",1.36,"lob"],[15,8,1,"curtain",1.4,"butterfly"],
  [0,7.9,.25,"pixie",.28,"pixie"],[18,7,.25,"part",.20,"sleek"],
  [10,8.3,1.55,"curl",1.06,"curl"],[9,7,.22,"part",.05,"frame"],
  [6.5,7.2,.35,"full",.18,"round"],[17,8.4,1.65,"curl",1.23,"curl"],
  [10.5,7.7,.88,"full",1.45,"flick"],[5.5,7,.25,"micro",.08,"blunt"],
  [6.2,8.1,1.05,"wispy",1.1,"wolf"],[0,7.1,.36,"part",.9,"high"],
  [0,7.1,.35,"part",.95,"twins"],[0,7.1,.26,"part",1.05,"low"],
  [0,7.25,.24,"part",.36,"braid"],
  [7.8,8.64,1.62,"curl",.69,"coil"],
];

// This shell hugs the rear half of the skull. It is independent from the
// decorative locks so a part, a braid or the gap between pigtails cannot
// reveal a rectangular patch of scalp.
export function rearHairFinish(id,h,top,bottom,mesh){
  const spec=shapes[id-referenceHairStart];
  const form=spec?.[5]??(id<4?"pixie":"layers");
  const tied=["high","twins","low","braid"].includes(form);
  const curly=form==="curl"||form==="coil",pixie=form==="pixie",long=(spec?.[0]??(id>3?8:0))>=9;
  const boost=curly?.87:pixie?.25:tied?.46:long?.85:.55;
  const line=pixie?-4.12:tied?-4.75:long?-7.10:-5.55;
  const rows=[
    [spec?6.71:7.04,spec?3.6:4.12,3.46,1.77],[5.55,5.63+boost,5.64+boost*.32,2.12],
    [3.0,6.70+boost,6.28+boost*.49,2.44],[.10,6.66+boost,6.34+boost*.62,2.48],
    [line*.63,(pixie?5.80:6.20)+boost,6.00+boost*.51,2.33],
    [line,(pixie?4.39:5.34)+boost*.37,5.47+boost*.35,2.10],
  ];
  const n=13,points=[],surfaces=[];
  const shading=[.83,.91,.84,1.00,1.11,.91,1.05,.94,1.11,.93,1.01,.86];
  rows.forEach(([y,w,depth,edge],i)=>{
    for(let j=0;j<n;j++){
      const a=-Math.PI/2+Math.PI*j/(n-1),c=Math.cos(a),s=Math.sin(a);
      const bump=(j%3===1?.10:-.05)*(i>0&&i<5?1:0);
      const tip=i===5?Math.sin(j*1.52)*(.28+boost*.41)+(pixie||tied?Math.abs(s)*.72:0):0;
      points.push([s*(w+bump),h+y+tip,-edge-(depth-edge+bump)*c]);
    }
  });
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){
    const v=i*n+j;
    const tone=blend(top,bottom,long?Math.max(0,(i-1)/4):i===4?.42:.11);
    const f=shading[j]*(i===3?1.035:i===4?.90:1);
    surfaces.push({ids:[v,v+n,v+1+n,v+1],color:shade(tone,f,f>1?6:0),light:1});
  }
  mesh(points,surfaces);
  // Narrow, curved highlights follow the shape of the head and the direction
  // of the hairstyle instead of making a single flat panel on the back.
  const arc=(u,index)=>{
    const [y,w,depth,edge]=rows[index];
    const a=u*Math.PI*.5;
    return [Math.sin(a)*w,h+y-.04,-edge-(depth-edge)*Math.cos(a)-.13];
  };
  for(let j=0;j<9;j++){
    const start=(j-4)*.188;
    const ribbon=[],faces=[];
    for(let i=1;i<rows.length;i++){
      const u=start+(tied?-start*.32*(i-1)/4:Math.sin(i*.89+j*.5)*.029);
      const half=(j%3===0?.061:.038)*(i===5?.50:1);
      ribbon.push(arc(u-half,i),arc(u+half,i));
    }
    for(let i=0;i<4;i++){
      const tone=blend(top,bottom,long?i*.16:i*.076);
      faces.push({ids:[2*i,2*i+2,2*i+3,2*i+1],
        color:shade(tone,j%3===1?.68:i===3?1.11:1.27,j%3===1?0:i===3?6:13),light:1});
    }
    mesh(ribbon,faces);
  }
  // Front and side lining: shorter at the center of the forehead, lower on
  // the temples. Connects to the rear shell without painting over the eyes.
  const front=[],panels=[];
  const outline=[
    [6.43,4.41,5.45,1.34],[5.47,5.75,5.95,1.44],[4.13,6.47+boost*.22,6.04,1.60],[3.26,6.41+boost*.22,5.91,1.59],
  ];
  outline.forEach(([y,w,z,rz],i)=>{
    for(let j=0;j<n;j++){
      const a=-Math.PI/2+Math.PI*j/(n-1),s=Math.sin(a),c=Math.cos(a);
      const temple=Math.abs(s)**3;
      const swept=form==="pixie"?s*.29:(spec?.[3]==="side"?s*.58:0);
      const hem=i===3?temple*(tied?2.20:2.77)+swept:i===2?temple*.72:0;
      front.push([s*w,h+y-hem,rz+(z-rz)*c]);
    }
  });
  for(let i=0;i<outline.length-1;i++)for(let j=0;j<n-1;j++){
    const v=i*n+j,gleam=j%4===1?1.13:j%3===1?.90:1.02;
    panels.push({ids:[v,v+1,v+1+n,v+n],color:shade(top,gleam,gleam>1.1?7:0),light:1});
  }
  mesh(front,panels);
  for(const side of [-1,1]){
    const x=6.22+boost*.38,lower=tied?1.58:pixie?1.2:.28;
    const pts=[[side*(x-.73),h+5.18,-2.8],[side*(x-.52),h+4.86,1.9],
      [side*x,h+2.62,2.36],[side*(x+.31),h+2.84,-2.91],
      [side*(x+.16),h+lower,1.43],[side*(x+.23),h+lower-.29,-2.56]];
    const panels=[[0,1,2,3],[3,2,4,5]].map((ids,i)=>({
      ids:side===1?ids.toReversed():ids,color:shade(top,i===0?1.03:.83,i===0?5:0),light:1,
    }));
    mesh(pts,panels);
  }
}

export function womensReferenceMesh(id,h,top,bottom,mesh){
  const shape=shapes[id-referenceHairStart];
  if(!shape)return;
  const [length,crown,volume,fringe,wave,form]=shape;
  const t=(v)=>shade(top,v,v>1?10:0),b=(v)=>shade(bottom,v,v>1?10:0);
  // Faceted sections around a strand; colors are assigned to whole surfaces.
  function lock(rows,color,phase=0){
    const n=8,points=[],faces=[];
    rows.forEach(([x,y,z,rx,rz])=>{
      for(let j=0;j<n;j++){
        const a=(j+.5)*2*Math.PI/n;
        points.push([x+Math.cos(a)*rx,h+y,z+Math.sin(a)*rz]);
      }
    });
    faces.push({ids:Array.from({length:n},(_,j)=>j),color,light:1.09});
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){
      const k=(j+1)%n;
      const lights=[.77,.96,1.14,1.30,.89,.71,1.22,1.04];
      const base=Array.isArray(color)?color[Math.min(i,color.length-1)]:color;
      const lit=lights[(j+phase)%8];
      faces.push({ids:[i*n+j,(i+1)*n+j,(i+1)*n+k,i*n+k],color:shade(base,lit,lit>1?6:0),light:1});
    }
    faces[0].color=Array.isArray(color)?color[0]:color;
    faces.push({ids:Array.from({length:n},(_,j)=>points.length-1-j),color:Array.isArray(color)?color.at(-1):color,light:.82});
    mesh(points,faces);
  }
  const crownColor=top,mid=blend(top,bottom,.5);
  lock([[0,crown,-.65,3.70+volume*.30,3.45],[0,crown-1.0,-.61,5.57+volume*.51,5.25],
    [0,3.57,-.65,6.50+volume*.32,5.90]],crownColor,1);
  const tied=["high","twins","low","braid"].includes(form);
  for(let s of [-1,1]){
    lock([[s*1.27,crown-.76,3.25,1.19,2.12],[s*3.55,4.38,4.62,1.60,1.53],
      [s*5.45,2.08+(tied?.70:0),4.20,1.05,1.40],[s*5.96,tied?1.0:.02,2.95,.57,.78]],top,s<0?2:6);
    // Two raised crown streaks follow the part into the sides.
    for(let i=0;i<2;i++){
      lock([[s*(1.16+i*1.45),crown-.20-i*.32,.51-i*.61,.41,.93],
        [s*(2.75+i*1.51),crown-.99-i*.33,2.82,.55,.92],
        [s*(4.34+i*1.07),3.52-i*.31,4.12,.34,.76]],t(1.04+i*.08),s<0?1:2);
    }
  }
  if(["wispy","full","micro","pixie","side","curl"].includes(fringe)){
    for(let i=0;i<6;i++){
      const x=(i-2.5)*1.68,side=fringe==="side"?1.65:fringe==="pixie"?.95:0;
      const end=fringe==="micro"?3.55:fringe==="side"?3.45-i*.15:fringe==="curl"?2.72+(i%2)*.67:
        fringe==="full"?2.11+Math.abs(x)*.07:2.35+(i%3)*.46;
      lock([[x-side*.52,6.44-(i%2)*.23,3.91,1.01,1.11],
        [x+side*.38,4.37,5.26,1.05,1.05],[x+side,end,5.82,fringe==="wispy"?.30:.61,.36]],
        i%3===0?t(.91):top,i%4);
    }
  }
  if(fringe==="curtain")for(const s of [-1,1]){
    lock([[s*.70,6.57,4.51,1.12,1.12],[s*2.73,4.40,5.27,1.55,1.29],
      [s*4.60,2.02,5.45,1.20,1.05],[s*6.80,-.56,4.43,1.01,.95],[s*7.67,-.94,2.83,.34,.45]],
      [top,top,mid,bottom],s<0?2:6);
  }
  if(length>0){
    const rounded=form==="round"||form==="blunt",curly=form==="curl"||form==="coil";
    for(let j=0;j<7;j++){
      const x=(j-3)*1.67,edge=Math.abs(j-3)/3,tip=length-(rounded?edge*.92:edge*(form==="sleek"?2.7:1.25));
      const rows=[[x,3.4,-4.29,1.50,2.56]];
      for(let i=0;i<(curly?6:5);i++){
        const u=i/(curly?5:4),bend=Math.sin(u*(curly?14:7)+j*.75)*wave;
        rows.push([x+bend*.64,.72-u*(tip+.72),-5.57+Math.sin(u*8+j)*wave*.56,
          (1.64+edge*volume*.27)*(1-u*(rounded?.14:.43)),1.72-u*.80]);
      }
      lock(rows,[t(.85),top,mid,b(.91),bottom,b(1.06)],j);
    }
    for(const s of [-1,1])for(let j=0;j<(curly?4:3);j++){
      const x=6.02+volume*.72+j*.38,z=3.17-j*2.55;
      const tip=length-(form==="butterfly"?j*2.15:form==="layers"?j*1.20:form==="lob"&&s===1?1.15:j*.59);
      const rows=[[s*5.04,4.56,z,1.38,1.74]];
      for(let i=0;i<=5;i++){
        const u=i/5,arc=Math.sin(u*(curly?15:6.7)+j*.81+(s<0?.65:0))*wave;
        const flare=(form==="flick"||form==="butterfly"||form==="wolf")&&u>.76?(u-.76)*4.50:0;
        const roundIn=rounded?Math.max(0,u-.70)*3.6:0;
        const xpos=Math.max(5.20,x+arc*.85+flare-roundIn);
        rows.push([s*xpos,1.54-u*(tip+1.54),z+arc*.82,(1.23+volume*.32)*(1-u*(rounded?.19:.58)),1.76-u*.81]);
      }
      const faceColors=form==="frame"&&j===0?[t(1.10),mid,b(1.12),bottom,b(1.08)]:[top,top,mid,b(.87),bottom,b(1.12)];
      lock(rows,faceColors,j+1);
    }
    if(curly)for(const s of [-1,1])for(let j=0;j<(length>12?6:4);j++){
      const y=1.9-j*(length>12?2.77:2.92),x=s*(6.95+Math.sin(j*1.9)*.62+Math.min(j,3)*.27);
      const c=j<2?top:j<4?mid:bottom,z=4.45+(j%2)*.66;
      lock([[x-s*.58,y+1.49,z,.75,.83],[x+s*.64,y+.64,z+.22,1.02,.94],
        [x+s*.53,y-.38,z+.20,.92,.89],[x-s*.40,y-.80,z,.58,.65],
        [x-s*.62,y-.05,z+.04,.31,.44]],c,j%4);
    }
    if(form==="coil"){
      // Stagger the loops across the crown, temples and back rather than
      // repeating the same chain of curls at the front of the head.
      for(let band=0;band<3;band++)for(let j=0;j<13;j++){
        const a=(j+.39*(band%2))*Math.PI*2/13,s=Math.sin(a),c=Math.cos(a);
        const x=c*(band===0?5.85:7.02+band*.23),z=s*(band===0?5.20:4.97)-.61;
        const y=band===0?6.76:band===1?3.62:-.45;
        if(band===2&&s>.60&&Math.abs(c)<.60)continue;
        const tone=band===0?top:band===1?mid:bottom;
        lock([[x-c*.28,y+.80,z-s*.23,.71,.67],[x+c*.73,y+.25,z+s*.53,.99,.89],
          [x+c*.51,y-.63,z+s*.70,.69,.66],[x-c*.21,y-.89,z+s*.40,.43,.43]],
          [tone,shade(tone,1.15,7),shade(tone,.77)],j%8);
      }
    }
  }
  if(tied){
    const start=form==="low"?-.70:form==="twins"?4.16:form==="high"?7.67:6.98;
    const z=form==="twins"?-.89:-5.40;
    const sides=form==="twins"?[-1,1]:[0];
    if(form==="low")for(const s of [-1,1])lock([[s*4.02,3.1,-4.18,1.42,1.36],
      [s*2.35,1.19,-5.32,1.51,1.24],[s*.48,-1.32,-6.15,.82,.81]],top,s===1?2:5);
    for(const s of sides){
      const x=s*5.88+(form==="high"?-.92:0),length=form==="low"?15.7:form==="twins"?14.1:19.8;
      if(form==="high"||form==="braid")lock([[x,start+1.18,z+.47,1.86,1.72],
        [x,start+.19,z+.06,2.09,1.67],[x,start-1.1,z-.76,1.21,1.28]],top,6);
      lock([[x,start+.67,z,1.55,1.47],[x,start-.5,z-.25,1.43,1.38]],t(.60),2);
      for(let j=0;j<(form==="braid"?2:3);j++){
        const rows=[];
        const pieces=form==="braid"?14:8;
        for(let i=0;i<=pieces;i++){
          const u=i/pieces,drift=Math.sin(u*10+j*.6)*wave,spread=Math.sin(u*Math.PI)*1.05;
          const weave=form==="braid"?Math.sin(i*Math.PI/2+j*Math.PI)*.66:0;
          const xx=x+(j-(form==="braid"?.5:1))*(.77+spread)+s*Math.sin(u*Math.PI*.87)*1.72+drift+weave;
          const tailZ=z-(form==="twins"?1.1:2.0)*Math.sin(Math.PI*u*.86)+drift*.48;
          const wide=(form==="braid"?1.02:1.42)*(1-u*.66)*(form==="braid"&&i%2===1?1.3:1);
          rows.push([xx,start-u*length,tailZ,wide,wide*1.32]);
        }
        lock(rows,[top,top,mid,mid,bottom,b(.91),bottom,b(1.14)],j*2);
      }
    }
  }
}
