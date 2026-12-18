import { linkedLine,mixColor } from "./styleGeometry.mjs";

const cat=[[-1.39,-.23],[1.27,-.13],[1.69,1.92],[1.46,3.62],[.24,2.80],[-.81,1.70]];
const dog=[[-1.38,-.29],[-.79,1.24],[.55,1.59],[1.64,1.00],[2.11,-.38],
  [2.26,-2.49],[1.62,-3.89],[.45,-4.05],[-.48,-3.19],[-.74,-1.59]];
const hamster=Array.from({length:12},(_,i)=>{
  const t=i*Math.PI/6;
  return [.30+Math.cos(t)*1.85,1.04+Math.sin(t)*1.75];
});

export function animalEarMesh(style,color,{head,crown,temple,put,plate,mesh,band}){
  const floppy=style===8,round=style===9,outline=floppy?dog:round?hamster:cat;
  const radius=temple+(floppy?.38:-.16),y0=floppy?2.35:2.14,z=floppy?2.80:1.74;
  const u=floppy?.90:round?.63:.58,weight=floppy?.67:.58;
  const anchor=head+y0+(Math.max(2.8,crown+.35-(head+y0))+weight*.24)*Math.sqrt(1-u*u);
  const seam=mixColor(color,"#302329",.46),highlight=mixColor(color,"#fff0df",.37);
  const inside=floppy?mixColor(color,"#f5bd94",.70):round?"#db9b8f":"#e3a1ba";
  const innerLight=mixColor(inside,"#fff1de",.51);
  band({head,crown,radius,y0,z,depth:1.22,weight},mixColor(color,seam,.21),mesh);

  for(const s of [-1,1]){
    const x=radius*u+(floppy?.53:0),center=floppy?-1.02:1.04;
    const shape=(scale,offset=0)=>outline.map(([a,b])=>[s*(x+a*scale),anchor+center+(b-center)*scale+offset]);
    const front=z+(floppy?1.10:.69);
    const thickness=floppy?1.95:round?1.32:1.07;
    plate(shape(1),front,thickness,seam);
    plate(shape(.89,.03),front+.12,.28,color);
    plate(shape(.62,.11),front+.24,.19,inside);
    plate(shape(.78,.04),front-thickness+.04,.22,mixColor(color,highlight,.28));
    put(s*(x-(floppy?.32:0)),anchor-.23,z,floppy?1.39:.97,.86,1.55,seam);

    if(floppy){
      const tip=[[.11,-3.49],[1.08,-3.58],[1.81,-2.75],[1.74,-1.91],[.74,-2.15]];
      plate(tip.map(([a,b])=>[s*(x+a),anchor+b]),front+.29,.18,mixColor(color,seam,.67));
      put(s*(x+.21),anchor+.74,front+.25,.52,.30,.23,highlight);
      put(s*(x+.72),anchor+.43,front+.31,.41,.22,.22,innerLight);
    }else if(round){
      const cushion=hamster.map(([a,b])=>[s*(x+.32+a*.33),anchor+.58+b*.51]);
      plate(cushion,front+.32,.20,highlight);
      put(s*(x-.28),anchor+1.93,front+.31,.48,.31,.20,innerLight);
    }else{
      const edge=[[.65,2.68],[1.06,2.88],[1.14,2.38],[.57,1.94]];
      plate(edge.map(([a,b])=>[s*(x+a),anchor+b]),front+.31,.17,innerLight);
      put(s*(x-.76),anchor+.26,front+.26,.45,.37,.18,highlight);
    }
  }
}

const shellTop=[[-.06,.60],[-.37,.41],[-.64,.61],[-.47,.79],[-.19,.89]];
const shellSide=[[-.45,.23],[-.68,.51],[-.84,.38],[-.92,.15],[-.87,-.18],[-.46,-.24]];
const shellLow=[[-.41,-.29],[-.78,-.26],[-.71,-.52],[-.48,-.76],[-.22,-.89],[-.06,-.55]];
const mirror=(p)=>p.map(([x,y])=>[-x,y]);
const scutes=[
  [[0,.55],[-.40,.25],[-.39,-.22],[0,-.50],[.39,-.22],[.40,.25]],
  shellTop,mirror(shellTop),shellSide,mirror(shellSide),shellLow,mirror(shellLow),
  [[0,-.58],[-.17,-.88],[0,-.96],[.17,-.88]],
];

export function turtleShellMesh(color,{width,height,cy,inner,depth,put,mesh}){
  const dark=mixColor(color,"#152821",.55),rim=mixColor(color,"#eee1a0",.58);
  const n=16,rx=width*.5,ry=height*.5;
  // From the flat panel touching the back to the faceted dome outside.
  const rings=[[.83,.03],[1,.18],[.955,.38],[.76,.72],[.47,.93],[.19,.99],[0,1]];
  const middle=n*(rings.length-1);
  const points=rings.slice(0,-1).flatMap(([r,d])=>Array.from({length:n},(_,i)=>{
    const t=(i+.5)*Math.PI*2/n;
    return [rx*r*Math.cos(t),cy+ry*r*Math.sin(t),inner-depth*d];
  }));
  points.push([0,cy,inner-depth]);
  const ids=Array.from({length:n},(_,i)=>i),faces=[{ids:[...ids].reverse(),color:dark,light:.77}];
  for(let r=0;r<rings.length-1;r++)for(let i=0;i<n;i++){
    const a=r*n+i,b=r*n+(i+1)%n;
    faces.push({ids:r===rings.length-2?[a,b,middle]:[a,b,b+n,a+n],
      color:r===1?rim:r===0?dark:color,light:i>8?.84:1.06});
  }
  mesh(points,faces);

  function surface(u,v){
    const t=Math.atan2(v,u),step=Math.PI*2/n;
    const a=Math.abs(t-Math.round(t/step)*step);
    const r=Math.hypot(u,v)*Math.cos(a)/Math.cos(step*.5);
    const j=rings.findIndex(([rr],i)=>i>=2&&rr<=r);
    const hi=rings[(j===-1?rings.length-1:j)-1],lo=rings[j===-1?rings.length-1:j];
    const t0=Math.max(0,Math.min(1,(hi[0]-r)/(hi[0]-lo[0])));
    return inner-depth*(hi[1]+(lo[1]-hi[1])*t0);
  }
  for(let k=0;k<scutes.length;k++){
    const p=[...scutes[k]],length=p.length;
    const area=p.reduce((sum,[x,y],i)=>sum+x*p[(i+1)%length][1]-y*p[(i+1)%length][0],0);
    if(area<0)p.reverse();
    const [u,v]=p.reduce(([a,b],[x,y])=>[a+x/length,b+y/length],[0,0]);
    const spot=k===0?mixColor(color,"#d8db8c",.38):mixColor(color,k%2?"#c8d29a":"#253e28",k%2?.20:.19);
    const pts=[...p.map(([x,y])=>[rx*x,cy+ry*y,surface(x,y)-.070]),
      ...p.map(([x,y])=>{
        const a=u+(x-u)*.82,b=v+(y-v)*.82;
        return [rx*a,cy+ry*b,surface(a,b)-.18];
      }),[rx*u,cy+ry*v,surface(u,v)-.215]];
    const panels=[];
    for(let i=0;i<length;i++){
      const j=(i+1)%length;
      panels.push({ids:[i,j,j+length,i+length],color:dark,light:.98},
        {ids:[length*2,i+length,j+length],color:spot,light:i%3===0?1.12:.96});
    }
    mesh(pts,panels);
  }

  // A short zipper follows the outer edge, with a solid pull tab.
  const zip=[[.82,.32],[.90,.10],[.91,-.14],[.86,-.32],[.74,-.50]];
  linkedLine(put,zip.map(([u,v])=>[rx*u,cy+ry*v,surface(u,v)-.17]),dark,.29,.30,rim);
  const [u,v]=zip[2];
  put(rx*u-.05,cy+ry*v-.26,surface(u,v)-.39,.40,.75,.36,"#e9c986");
  put(rx*u-.09,cy+ry*v-.39,surface(u,v)-.59,.17,.25,.14,dark);
}
