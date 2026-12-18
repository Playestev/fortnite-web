import { shade } from "./wardrobe.mjs";

// Width, drop, tip width, front depth, cheek coverage.
const beards=[
  null, null,[4.4,1.7,2.8,.82,1],[5.0,2.65,3.2,1.44,1],
  [4.75,4.8,.79,1.73,1],[5.55,6.55,3.1,1.95,1],
  [2.15,2.3,1.32,1.13,0],[4.9,2.23,2.73,1.32,1],
];
// Half profiles: x, centerline and thickness. Adjacent segments share an edge.
const mustaches=[
  null,
  [[.04,.10,.48],[.81,.15,.59],[1.78,.04,.54],[2.28,-.09,.14]],
  [[0,.01,.45],[.76,.17,.84],[1.75,.01,.77],[2.48,-.21,.56],[2.91,-.35,.11]],
  [[0,.07,.57],[.81,.18,1.02],[1.91,-.02,.96],[2.70,-.27,.68],[3.12,-.40,.12]],
  [[.03,.09,.55],[.82,.12,.81],[1.78,-.14,.74],[2.77,-.26,.56],[3.30,-.06,.60],[3.62,.36,.50],[3.72,.78,.13]],
  [[.54,-.06,.17],[1.02,.13,.83],[1.89,.03,.70],[2.56,-.22,.50],[2.89,-.38,.12]],
];
const tint=(color,amount)=>"#"+color.slice(1).match(/../g).map(c=>{
  const n=parseInt(c,16);
  return Math.round(n+(255-n)*amount).toString(16).padStart(2,"0");
}).join("");

export function facialHairMesh(head,b,m,color,skin,dot,put,plate){
  const ink=shade(color,.67),mid=shade(color,.84),light=tint(color,.16);
  // Clear the largest open-mouth frame without moving the beard during speech.
  const lipBottom=Math.min(-3.77,-6.20*dot);
  const poly=(points,z,depth,tone)=>plate(points.map(([x,y])=>[x,head+y]),z,depth,tone);
  if(b===1){
    const grain=(i)=>i%3===0?shade(color,1.12):mid;
    for(const s of [-1,1]){
      for(let i=0;i<12;i++){
        const x=2.95+(i%4)*.67+(i%3)*.095,y=-1.27-Math.floor(i/4)*.83-(3-i%4)*.24;
        put(s*x,head+y,5.37,.25+(i%2)*.11,.32,.2,grain(i));
      }
      for(let i=0;i<5;i++)put(s*(.4+i*.76),head+lipBottom-.19-(i%2)*.38,5.38,.28,.32,.24,grain(i+2));
    }
  }else if(beards[b]){
    const [w,drop,tip,depth,cheeks]=beards[b],bottom=lipBottom-drop,z=5.47+depth*.53;
    if(b===5){
      poly([[-w,lipBottom],[w,lipBottom],[w*.96,lipBottom-drop*.53],
        [tip,bottom+.49],[tip*.56,bottom],[-tip*.56,bottom],[-tip,bottom+.49],[-w*.96,lipBottom-drop*.53]],z,depth+2.05,mid);
      poly([[-w*.83,lipBottom-.08],[w*.83,lipBottom-.08],[w*.79,lipBottom-drop*.52],
        [tip*.83,bottom+.76],[tip*.48,bottom+.25],[-tip*.48,bottom+.25],
        [-tip*.83,bottom+.76],[-w*.79,lipBottom-drop*.52]],z+.09,.14,color);
    }else{
      poly([[-w,lipBottom],[w,lipBottom],[tip,bottom+.36],[0,bottom],[-tip,bottom+.36]],z,depth,mid);
      poly([[-w*.77,lipBottom-.17],[w*.77,lipBottom-.17],[tip*.87,bottom+.5],[-tip*.87,bottom+.5]],z+.057,.10,color);
    }
    for(const s of [-1,1]){
      if(cheeks){
        // Sideburns wrap onto the sides of the head rather than floating off the face.
        put(s*5.73,head-1.36,4.32,1.04,2.88,2.39,mid);
        const sx=s*Math.min(w,4.93);
        poly([[s*5.96,-.45],[s*5.77,-3.34],[sx,lipBottom-.55],
          [s*2.65,lipBottom-.32],[s*3.08,-3.18],[s*4.78,-2.02]],z-.085,depth+.79,color);
        poly([[s*5.83,-.78],[s*4.83,-1.99],[s*3.35,-3.08],[s*4.92,-2.36]],z+.071,.09,tint(color,.10));
        if(b===7){
          poly([[s*5.47,-2.44],[s*3.48,-3.07],[s*3.35,-3.36],[s*5.56,-2.79]],z+.09,.08,skin);
        }
      }else{
        put(s*2.02,head+lipBottom+.28,5.70,.50,1.31,.69,mid);
      }
      for(let i=0;i<(b===5?5:4);i++){
        const x=s*(.33+i*w*.135),y=lipBottom-.28-(i%3)*Math.min(.46,drop*.21);
        const length=drop*(.34+(i%3)*.11)*(b===4?1-i*.11:1);
        poly([[x-.20,y],[x+.20,y+.11],[x*.77+.16,y-length],[x*.77-.16,y-length-.17]],z+.16,.06,i%3===1?ink:light);
      }
    }
  }
  const trace=mustaches[m];
  if(!trace)return;
  const size=dot/.68;
  const point=(s,[x,y,h],offset)=>[s*x*size,(y+h*offset)*size-1.16*dot];
  for(const s of [-1,1])for(let i=1;i<trace.length;i++){
    const a=trace[i-1],v=trace[i];
    poly([point(s,a,.5),point(s,v,.5),point(s,v,-.5),point(s,a,-.5)],5.69,.29,color);
    if(i<trace.length-1&&m!==1)poly(
      [point(s,a,.37),point(s,v,.37),point(s,v,.08),point(s,a,.08)],5.715,.03,tint(color,.19));
  }
}
