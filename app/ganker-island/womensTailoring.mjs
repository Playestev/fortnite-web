import { linkedLine,mixColor,torsoContour,torsoFront } from "./styleGeometry.mjs";

function neckDrop(neck,u,back){
  const a=Math.abs(u-.5)*2;
  if(neck==="off")return 2.4+.35*(1-a);
  if(neck==="asym")return 1.1+u*2.24;
  if(neck==="halter")return .35+a**1.80*2.82;
  if(neck==="square")return 2.65-(a>.74?(a-.74)*4.75:0);
  if(neck==="heart")return back?2.30+a*.41:1.35+Math.abs(a-.35)*2.66;
  if(neck==="v")return back?.60+(1-a)*.45:.38+(1-a)*3.18;
  if(neck==="collar")return .42+(1-a)*.94;
  return .34+(1-a)**2*1.29; // round
}
const col=[0,.12,.25,.375,.50,.625,.75,.88,1],rows=[0,.10,.20,.30,.41,.52,.66,.82,1];
const smoothBand=(t,mid,spread)=>Math.max(0,1-Math.abs(t-mid)/spread)**1.15;

export function tailorWomensTop(item,bounds,{mesh,put,texture}){
  const {base,secondary,trim,neck,finish,crop}=item;
  const {sw,waist,hip,shoulder,amount}=bounds;
  const dark=mixColor(base,"#1e1822",.34),light=mixColor(base,"#fff1ea",.27);
  const knit=finish==="cuff"||finish==="buttons";
  const jacket=["jacket","bowJacket","zip"].includes(finish)&&item.sleeve==="jacket";
  const points=[],texUV=[],surfaces=[];
  function location(u,v,back,extra=0){
    // Match both shoulder seams to the piece's back; neck openings vary centrally.
    const edge=Math.abs(u-.5)*2;
    const d=neckDrop(neck,u,back)*(1-edge**7)+neckDrop(neck,u,false)*edge**7;
    const y0=shoulder-d;
    const hem=hip+crop-((finish==="lace"||finish==="hooks")?.75*(1-edge):0);
    const y=y0+(hem-y0)*v;
    // A small cloth ease surrounds the base body, including the side seams.
    const t=(shoulder-y)/(shoulder-hip),w=sw+(waist-sw)*t+.24;
    const depth=torsoContour(u,t,amount,0);
    return [(u-.5)*w,y,back?-3.87-extra:3.94+depth+extra];
  }
  for(const back of [false,true])for(const v of rows)for(const u of col){
    points.push(location(u,v,back));
    texUV.push([back?1-u:u,v]);
  }
  const N=col.length*rows.length;
  for(const back of [false,true])for(let i=0;i<rows.length-1;i++)for(let j=0;j<col.length-1;j++){
    const a=(back?N:0)+i*col.length+j,b=a+col.length;
    const u=(col[j]+col[j+1])/2,rounded=Math.sin(Math.PI*u)**.92;
    for(const ids of [[a,a+1,b],[a+1,b+1,b]]){
      const y=ids.reduce((sum,k)=>sum+points[k][1],0)/3;
      const v=(shoulder-y)/(shoulder-hip);
      const depth=Math.min(1,amount/2.65);
      const shadow=smoothBand(v,.49-.036*Math.abs(u-.5)*2,.155)*rounded*(.16+depth*.15);
      const above=smoothBand(v,.265,.16)*rounded;
      surfaces.push({ids:back?ids.toReversed():ids,color:base,light:back?.83:1-shadow,
        shine:back?0:above*(3.2+depth*7.0),tex:texture});
    }
  }
  for(let i=0;i<rows.length-1;i++)for(const edge of [0,col.length-1]){
    const a=i*col.length+edge,b=a+col.length;
    const ids=edge?[a,a+N,b+N,b]:[a,b,b+N,a+N];
    const v=(rows[i]+rows[i+1])*.5;
    for(const tri of [[ids[0],ids[1],ids[2]],[ids[0],ids[2],ids[3]]])
      surfaces.push({ids:tri,color:base,light:.83-smoothBand(v,.45,.22)*.12,shine:i===1?2:0});
  }
  // Sew the top panels into the sleeves, leaving the intended neckline open.
  if(["short","long","roll","jacket","puff"].includes(item.sleeve)&&neck!=="halter"){
    for(const j of [0,1,col.length-3,col.length-2]){
      if(neck==="asym"&&j<2)continue;
      surfaces.push({ids:[j,N+j,N+j+1,j+1],color:base,light:1.07});
    }
  }
  // Close the hem against the continuous inner lining. This prevents a
  // floating edge on cropped tops when the character is viewed from below.
  const firstInner=points.length,hemOffset=(rows.length-1)*col.length;
  for(const back of [false,true])for(const u of col){
    const [x,y,z]=location(u,1,back);
    points.push([x*.984,y+.12,z*.925]);
    texUV.push([u,1]);
  }
  for(const back of [false,true])for(let j=0;j<col.length-1;j++){
    const a=(back?N:0)+hemOffset+j,b=firstInner+(back?col.length:0)+j;
    surfaces.push({ids:back?[a,b,b+1,a+1]:[a,a+1,b+1,b],light:.77,color:base});
  }
  mesh(points,surfaces,texture?texUV:null);
  const trimLight=mixColor(trim,"#fff2ed",.19);
  const line=(pts,c=trim,weight=.33,shine=c)=>linkedLine(put,pts,c,weight,weight*.88,shine);
  const loc=(u,v,z=.16)=>location(u,v,false,z);
  const path=(entries,z)=>entries.map(([u,v])=>loc(u,v,z));
  if(neck==="halter"){
    line(path([[.22,.37],[.44,.19],[.56,.09],[.65,.02]],.17),trim,.48,trimLight);
    line(path([[.78,.39],[.57,.23],[.43,.13],[.34,.02]],.28),secondary,.49,trimLight);
  }else if(neck==="collar"){
    for(const s of [-1,1])line(path([[.50,0],[.50+s*.15,.16],[.50+s*.25,.025]],.2),
      finish==="tie"?light:trim,.47,trimLight);
  }else{
    line(col.slice(1,-1).map(u=>loc(u,.018,.14)),neck==="off"?secondary:trim,neck==="off"?.44:.32,trimLight);
  }
  if(item.sleeve==="straps"){
    for(const u of [.187,.813]){
      const [x,v,z]=loc(u,.029,.16);
      const [bx,by,bz]=location(u,.016,true,.10);
      line([[x,v,z],[x,shoulder-.28,3.46],[x,shoulder+.32,1.95],[x,shoulder+.34,.05],
        [bx,shoulder+.17,-2.35],[bx,by,bz]],base,.66,light);
    }
  }
  if(finish==="seams"||finish==="lace"||finish==="hooks"||finish==="ruching"){
    for(const u of [.25,.75]){
      const lean=.5+(u-.5)*.74;
      line(path([[u,.19],[lean,.47],[lean,.64],[u,.96]],.16),dark,.23,light);
    }
  }
  if(finish==="ruching"||finish==="lace"||finish==="hooks"){
    for(let j=0;j<4;j++){
      const v=.24+j*.141;
      const dx=finish==="ruching"?.13-j*.014:.052;
      line(path([[.50-dx,v-.030],[.50,v],[.50+dx,v-.038]],.22),finish==="hooks"?trim:dark,.28,trimLight);
      if(finish==="lace"||finish==="hooks"){
        const [x,y,z]=loc(.5,v,.28);
        put(x,y,z,.40,.38,.35,trimLight);
      }
    }
  }
  if(finish==="wrap"){
    line(path([[.18,.81],[.47,.69],[.75,.52],[.91,.36]],.23),trim,.37,light);
  }
  if(jacket){
    const opening=[.40,.60];
    const panel=rows.flatMap((v,i)=>opening.map((u,j)=>loc(u+(j?1:-1)*i*.006,v,.15)));
    // Layer beneath the two jacket edges.
    const inside=[];
    for(let i=0;i<rows.length-1;i++)inside.push({ids:[i*2,i*2+1,i*2+3,i*2+2],light:.95,color:secondary});
    mesh(panel,inside);
    for(const s of [-1,1])line(path([[.5+s*.17,.045],[.5+s*.11,.33],[.5+s*.13,.69],[.5+s*.16,.99]],.28),
      dark,.34,light);
  }
  if(finish==="buttons"||jacket||finish==="zip"){
    const isZipper=finish==="zip",u=jacket?.64:.5;
    line(path([[u,.17],[u,.95]],.28),dark,isZipper?.47:.29);
    for(let j=0;j<(isZipper?7:4);j++){
      const [x,y,z]=loc(u,.25+j*(isZipper?.09:.21),.37);
      put(x,y,z,isZipper?.42:.52,isZipper?.19:.52,.30,trimLight);
    }
  }
  if(finish==="tie"){
    const c=secondary,center=loc(.50,.39,.33);
    for(let i=0;i<6;i++){
      const [x,y,z]=loc(.50,.20+i*.088,.35);
      put(x,y,z,i===0?.83:.59+i*.11,.70,.27,i===0?dark:c);
    }
    put(center[0],center[1]+.58,center[2]+.17,.5,.37,.18,mixColor(c,"#ffffff",.20));
  }
  if(finish==="bow"||finish==="bowJacket"||finish==="ruching"||finish==="lace"){
    const v=finish==="ruching"?.71:finish==="bowJacket"?.29:finish==="lace"?.43:.14;
    const [x,y,z]=loc(.5,v,.31);
    put(x,y,z,.51,.54,.35,trimLight);
    for(const s of [-1,1]){
      put(x+s*.60,y+.13,z,.74,.51,.35,trim);
      line([[x+s*.10,y-.17,z],[x+s*.43,y-.92,z-.03]],trim,.29,trimLight);
    }
  }
  if(knit||finish==="cuff"||finish==="piping"||finish==="wrap"){
    line(col.slice(1,-1).map(u=>loc(u,.977,.14)),dark,.28,light);
  }
}

export function tailorWomensArm(item,side,{x,shoulder,elbow,skin,warm,put}){
  const {base,secondary,trim,sleeve,neck}=item;
  const outer=sleeve==="jacket"?5.11:sleeve==="puff"?5.42:4.59;
  const bare=sleeve==="bare"||sleeve==="straps"||(neck==="asym"&&side<0);
  const full=["long","off","jacket","puff","roll"].includes(sleeve)&&!bare;
  const high=shoulder-(sleeve==="off"?2.40:0),end=full?elbow-.17:shoulder-(shoulder-elbow)*.50;
  put(x,(elbow+shoulder)/2,0,4.11,shoulder-elbow,4.56,skin);
  if(!bare&&high>end+.18){
    put(x,(high+end)/2,0,outer,high-end+.12,sleeve==="puff"?5.55:5.06,base);
    put(x,end+.18,.03,outer+.10,.51,5.12,trim);
    if(sleeve==="puff")put(x,high-1.64,0,outer+.64,2.72,5.66,base);
    if(item.pattern==="tweed"||item.pattern==="horizontal"||item.pattern==="checks"){
      for(let i=0;i<2;i++)put(x,high-1.45-i*1.73,2.57,outer*.87,.42,.18,secondary);
    }
  }
  const lowY=elbow-5.73,covered=full&&sleeve!=="roll";
  put(x-side*.30,elbow-2.96,0,covered?3.93:3.76,5.93,covered?4.54:4.24,covered?base:skin);
  if(covered)put(x-side*.30,lowY+.22,.04,4.02,.65,4.64,trim);
  put(x-side*.55,elbow-6.3,.35,3.88,2.3,4.45,warm);
  return covered?4.02:3.84;
}

const skirtShapes={
  pleat:[.31,1.63,.9],tier:[.34,1.68,.76],pencil:[.21,1.06,.09],tweed:[.29,1.32,.18],maxi:[.97,1.76,.46],
};
function skirtLength(item,hip,knee,ankle){
  const [len]=skirtShapes[item.fit]??skirtShapes.pleat;
  return item.fit==="maxi"?(hip-ankle)*len:(hip-knee)*(len+.45);
}
function exposedShin(x,top,bottom,width,skin,skinHi,put){
  const length=top-bottom;if(length<=0)return;
  put(x,(top+bottom)/2,0,4.75*width,length+.46,4.85,skin);
  put(x,(top+bottom)/2,2.46,3.22,length*.52,.22,skinHi);
}

export function skirtLeg(item,{x,hip,knee,ankle,bootTop=0,width,skin,skinHi,put}){
  const visibleTo=hip-skirtLength(item,hip,knee,ankle)+.99;
  // Don't model the portion hidden inside the skirt. This prevents the
  // thighs from clipping through close-fitting hems when the legs bend.
  const shinBottom=Math.max(ankle,bootTop-.28);
  exposedShin(x,Math.min(knee+.14,visibleTo),shinBottom,width,skin,skinHi,put);
  const thighBottom=Math.max(knee,shinBottom);
  if(visibleTo>thighBottom+.14){
    const length=visibleTo-thighBottom;
    put(x,(visibleTo+thighBottom)/2,0,4.92*width,length+.34,4.93,skin);
  }
}
export function tailorSkirt(item,{hip,knee,ankle,waist,hipSize,mesh,put,texture}){
  const [,flare,pleats]=skirtShapes[item.fit]??skirtShapes.pleat;
  // Short hems stay above the knee; the maxi sits just above the shoes.
  const h=skirtLength(item,hip,knee,ankle),steps=20, levels=[0,.11,.32,.50,.68,.84,1],points=[],uv=[],surfaces=[];
  const {base,secondary,trim}=item,low=mixColor(base,"#211b26",.32),high=mixColor(base,"#fff0e8",.22);
  const frontRadius=(v)=>3.58+(item.fit==="pencil"?v*.11:v*.66)+hipSize*.084;
  const widths=(v)=>waist*.5*(1+(flare-1)*v**.83)+Math.max(0,Math.sin(Math.PI*v))*hipSize*.22;
  function p(v,j,r=0){
    const a=2*Math.PI*j/steps,c=Math.cos(a),s=Math.sin(a);
    const fold=(j%2===1?-.53:1)*pleats*v;
    const wav=item.fit==="tier"&&v>.38?Math.cos(j*Math.PI)*.25*v:0;
    return [(widths(v)+fold+r)*c,hip+.15-h*v+wav,(frontRadius(v)+fold*.49+r)*s];
  }
  for(const v of levels)for(let j=0;j<steps;j++){
    points.push(p(v,j));
    uv.push([.5+Math.cos(2*Math.PI*j/steps)*.5,v]);
  }
  for(let i=0;i<levels.length-1;i++)for(let j=0;j<steps;j++){
    const q=(j+1)%steps,a=i*steps+j,b=i*steps+q;
    const light=(Math.sin((j+.5)*2*Math.PI/steps)<0?.78:.99)*(1-(j%2===1?pleats*.16:0));
    for(const ids of [[a,a+steps,b],[a+steps,b+steps,b]])surfaces.push({ids,color:base,light,tex:texture});
  }
  mesh(points,surfaces,texture?uv:null);
  const edge=(v,color,rad=.09,weight=.30)=>{
    const pts=[],faces=[];
    for(let j=0;j<steps;j++){
      const [x,y,z]=p(v,j,rad);
      pts.push([x,y+weight/2,z],[x,y-weight/2,z]);
      const k=(j+1)%steps;
      faces.push({ids:[2*j,2*j+1,2*k+1,2*k],color,light:j%3===2?.83:1.07});
    }
    mesh(pts,faces);
  };
  if(item.fit==="tier"||item.fit==="maxi"){
    for(const [i,v] of [.38,.66,.96].entries())edge(v,i===2?trim:secondary,.16,i===2?.34:.44);
  }else edge(.972,item.fit==="pleat"?high:low,.06,.26);
  edge(.063,item.detail==="belt"||item.detail==="clips"?low:trim,.12,.48);
  if(item.detail==="belt"||item.detail==="clips"){
    const z=frontRadius(.08)+.23;
    put(0,hip-.44,z,.96,.66,.34,trim);
    put(0,hip-.44,z+.20,.40,.28,.15,low);
    if(item.detail==="clips")for(const s of [-1,1]){
      linkedLine(put,[[s*3.55,hip-.47,z-.78],[s*3.35,hip-1.34,z-.37],[s*2.47,hip-1.79,z-.12],[s*1.36,hip-.91,z]],trim,.37,.34);
    }
  }
}

export function tailorWomensWaist(item,{hip,hipSize,put,plate,texture}){
  const d=3.13+hipSize*.082+.02;
  const low=mixColor(item.base,"#211724",.38);
  // Join the two trousers legs above the rise so the waist never splits.
  plate([[-1.12,hip+.42],[-.68,hip-3.64],[.68,hip-3.64],[1.12,hip+.42]],
    d,d*2,item.base,texture);
  put(0,hip-.35,d+.08,2.27,.66,.33,low);
  if(["belt","denim","cargo","rips","zip"].includes(item.detail)){
    put(0,hip-.36,d+.27,.59,.55,.25,item.trim);
    put(.24,hip-1.81,d+.10,.21,1.70,.15,low);
  }
}

export function tailorWomensPants(item,{side,x,hip,knee,ankle,bootTop,hipSize,width,skin,skinHi,put,plate,uv}){
  const {base,secondary,trim,detail,fit}=item;
  const high=mixColor(base,"#fff0ea",.28),low=mixColor(base,"#211724",.38);
  const start=x+side*hipSize*.23,topW=(6.30+hipSize*.39)*width;
  const kneeW=(fit==="flare"?4.89:fit==="slim"?4.95:fit==="jogger"?5.77:6.3)*width;
  const hemW=(fit==="flare"?6.78:fit==="wide"?6.68:fit==="slim"?4.28:fit==="jogger"?4.7:6.30)*width;
  const short=fit==="short",end=short?hip-(hip-knee)*.56:knee-.22;
  const upperD=3.13+hipSize*.082,lowerD=fit==="wide"||fit==="flare"?2.81:2.58;
  const cuffY=Math.min(knee-.15,Math.max(ankle-.28,bootTop-.52));
  const band=(a,b,top,bottom,xt,xb,d,c,t)=>plate([[xt-a*.5,top],[xb-b*.5,bottom],[xb+b*.5,bottom],[xt+a*.5,top]],d,d*2,c,t);
  band(topW,kneeW,hip+.44,end,start,x,upperD,base,uv(0,short?1:.56));
  if(short){
    put(x,(end+knee)/2,0,4.93*width,end-knee+.12,5.10,skin);
    exposedShin(x,knee,Math.max(ankle,bootTop-.28),width,skin,skinHi,put);
    for(let j=0;j<6;j++)put(x+(j-2.5)*.78,end+(j%2)*.15,upperD+.10,.47,.36,.21,trim);
  }else{
    band(kneeW,bootTop?Math.min(hemW,5.57):hemW,knee+.22,cuffY,x,x,lowerD,base,uv(.56,1));
    if(!bootTop)put(x,ankle+.05,0,hemW+.11,.67,lowerD*2+.16,fit==="jogger"?low:secondary);
  }
  if(["denim","cargo","belt","rips","fray","stripe","zip"].includes(detail)){
    const outer=[start+side*(topW*.5+.024),hip+.14,.66],joint=[x+side*(kneeW*.5+.025),end+.25,.66];
    const stitch=(a,b)=>{
      const count=Math.max(1,Math.round((a[1]-b[1])/1.13));
      for(let i=0;i<count;i++){
        const v=(i+.5)/count;
        put(a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v,.66,.28,.79,.38,i%3===1?secondary:low);
      }
    };
    stitch(outer,joint);
    if(!short&&knee-cuffY>1.3){
      const w=bootTop?Math.min(hemW,5.57):hemW;
      stitch([joint[0],knee+.20,.66],[x+side*(w*.5+.024),cuffY+.17,.66]);
    }
  }
  if(detail==="cargo"){
    const pocket=x+side*1.29;
    put(pocket,knee+2.86,upperD+.09,2.61,2.81,.64,secondary);
    put(pocket,knee+4.02,upperD+.52,2.93,.58,.23,low);
    put(pocket,knee+3.69,upperD+.65,.40,.41,.20,trim);
  }
  if(detail==="rips"){
    put(x-side*.18,knee+1.34,upperD+.14,2.52,.57,.33,trim);
    put(x+side*.43,knee-.86,lowerD+.18,1.59,.49,.22,high);
  }
  if(["belt","denim","fray","zip","drawstring"].includes(detail)){
    put(start,hip-.35,upperD+.09,topW-.25,.66,.36,low);
    for(const s of [-1,1])put(start+s*topW*.29,hip-.40,upperD+.31,.33,.89,.20,high);
    if(detail==="drawstring"){
      const px=start-side*topW*.32;
      put(px,hip-1.12,upperD+.26,.33,1.44,.38,trim);
      put(px-side*.25,hip-1.82,upperD+.28,.40,.43,.35,trim);
    }else{
      put(start-side*topW*.30,hip-.28,upperD+.35,.45,.47,.24,trim);
      put(start+side*topW*.29,hip-1.12,upperD+.10,1.55,.46,.37,secondary);
    }
  }
  if(detail==="stripe"||fit==="flare"){
    const pt=detail==="stripe"?trim:high;
    put(x+side*kneeW*.32,(hip+knee)*.50,upperD+.13,.39,hip-knee-1,.19,pt);
    if(knee-cuffY>1.3)put(x+side*kneeW*.32,(knee+cuffY)*.50,lowerD+.09,.39,knee-cuffY-.7,.16,pt);
  }
}
