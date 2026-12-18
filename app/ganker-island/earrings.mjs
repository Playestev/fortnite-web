export const earringStyles=["Sin aretes","Punto de luz","Diamante","Argolla","Argolla doble","Gota",
  "Perla ovalada","Argolla con perla","Corazón","Moño","Flor de cristal","Argolla trenzada",
  "Argolla rectangular","Cadenita con brillo","Piedra esmeralda","Argolla pavé","Doble gota"];
export const earringSides=["Ambas orejas","Oreja izquierda","Oreja derecha"];
const hex=(a)=>"#"+a.map(v=>Math.min(255,Math.max(0,Math.round(v))).toString(16).padStart(2,"0")).join("");
const mix=(a,b,t)=>hex([1,3,5].map(i=>parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t));
export function earringMesh(style,side,color,head,put,plate){
  if(!style)return;
  const light=mix(color,"#ffffff",.52),dark=mix(color,"#1d1824",.40);
  for(const s of side===1?[1]:side===2?[-1]:[-1,1]){
    const x=s*6.88,y=head-1.64,z=2.35;
    put(x,y,z,.85,.83,.62,dark);
    put(x+s*.09,y+.14,z+.35,.57,.58,.25,color);
    put(x-s*.10,y+.34,z+.50,.31,.28,.14,light);
    if(style===2){
      plate([[x,y+.72],[x+.77,y+.05],[x,y-.73],[x-.77,y+.05]],z+.52,.62,color);
      plate([[x,y+.65],[x+.39,y+.13],[x,y-.03],[x-.38,y+.13]],z+.61,.10,light);
    }
    if(style===3||style===4){
      const loop=(cx,cy,cz,r,weight)=>{
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;
          const u=Math.cos(a)*r,v=Math.sin(a)*r;
          put(cx+u*.85,cy+v*1.11,cz-u*s*.53,weight,weight*1.1,weight,i<4?light:i>6?dark:color);
        }
      };
      loop(x+s*.14,y-.96,z-.05,1.03,.55);
      if(style===4)loop(x+s*.76,y-.52,z-.71,.73,.42);
    }
    if(style===5){
      put(x,y-.64,z+.12,.39,1.17,.39,color);
      plate([[x,y-1.04],[x+.67,y-2.10],[x+.40,y-2.57],[x-.40,y-2.57],[x-.67,y-2.10]],
        z+.43,.59,dark);
      put(x-s*.12,y-2.02,z+.48,.63,.65,.30,color);
      put(x-s*.21,y-1.81,z+.66,.28,.28,.15,light);
    }
    if(style>=6){
      const pearl="#fff1df", crystal="#e1f5ff";
      const p=(dx,dy,dz,w,h,d,c)=>put(x+s*dx,y+dy,z+dz,w,h,d,c);
      const gem=(dx,dy,rx,ry,c)=>{
        p(dx,dy,.27,rx,ry,.56,c);
        p(dx-.19,dy+.20,.60,rx*.37,ry*.34,.19,"#fff7ef");
      };
      if(style===6)gem(0,-.18,1.13,1.40,pearl);
      if(style===7||style===11||style===15){
        const radius=style===7?.75:1.22;
        for(let j=0;j<12;j++){
          const a=j*Math.PI/6,offset=style===11?Math.sin(j*2.5)*.12:0;
          p(.17+Math.cos(a)*(radius+offset),-1.04+Math.sin(a)*(radius+offset)*1.15,
            -.05+Math.cos(a)*-.28,.51,.49,.50,j%3===1?(style===15?crystal:light):j%3===2?color:dark);
        }
        if(style===7)gem(.20,-2.13,1.02,1.05,pearl);
      }
      if(style===8){
        plate([[x-.76,y+.12],[x-.52,y+.61],[x-.12,y+.47],[x+.45,y+.60],
          [x+.74,y+.14],[x,y-.78]],z+.53,.57,color);
        p(-.32,.23,.60,.34,.29,.22,light);
      }
      if(style===9){
        for(const a of [-1,1]){
          p(a*.72,.12,.43,.88,.55,.45,color);
          p(a*.78,.26,.64,.39,.28,.21,light);
          p(a*.43,-.55,.43,.36,.70,.34,color);
        }
        gem(0,.02,.46,.47,light);
      }
      if(style===10){
        for(const [dx,dy] of [[-.65,.02],[.65,.02],[0,.65],[0,-.65]])p(dx,dy,.40,.63,.62,.56,crystal);
        gem(0,0,.53,.51,light);
      }
      if(style===12){
        for(const a of [-1,1])p(a*.55,-.95,.13,.37,2.15,.51,a===1?light:color);
        p(0,-2.01,.17,1.20,.40,.52,dark);
        p(0,.12,.18,1.23,.37,.54,color);
      }
      if(style===13){
        for(let j=0;j<5;j++)p(j%2===0?.18:.05,-.48-j*.48,j%2*.16,.31,.46,.35,j%2===0?light:color);
        gem(.19,-3.02,.69,.79,crystal);
      }
      if(style===14){
        p(0,-.08,.39,1.07,1.30,.66,color);
        gem(0,-.08,.71,1.00,mix(color,"#81d2b9",.58));
      }
      if(style===16){
        gem(0,.05,.80,.81,crystal);
        p(.08,-.81,.30,.35,.71,.36,color);
        plate([[x,y-.93],[x+.54,y-1.69],[x+.40,y-2.25],[x-.42,y-2.25],[x-.60,y-1.69]],z+.57,.59,crystal);
        p(-.17,-1.84,.64,.32,.40,.20,light);
      }
    }
  }
}
