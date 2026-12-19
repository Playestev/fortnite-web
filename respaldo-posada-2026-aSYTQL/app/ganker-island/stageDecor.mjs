import { instance,itemMesh,mesh,treeModel } from "./fiestaMeshes.mjs";
import { STAGE_DRUMS,STAGE_PIANO,STAGE_TREES } from "./stage.mjs";

const tau=Math.PI*2, gold="#be813c", brass="#dfa958", darkGold="#6a4029", verdant=["#294032","#334930","#3b5736","#475b32","#243c2b"];
const seq=n=>Array.from({length:n},(_,i)=>i);
const ring=(n,x,y=x)=>seq(n).map(i=>[x*Math.cos(i*tau/n),y*Math.sin(i*tau/n)]);
const noise=i=>{const f=Math.sin(i*683.773+8.321)*31929.882;return f-Math.floor(f);};

function garland(m,points,seed=0){
  const light=["#ffca61","#ffdf92","#ffd178","#f4ac5a"];
  points.slice(0,-1).forEach((a,i)=>{
    const b=points[i+1],delta=b.map((v,j)=>v-a[j]);
    m.beam(a,b,.064,.065,"#22382b",4);
    for(let j=0;j<5;j++){
      const h=noise(seed+i*18+j),t=(j+.5)/5;
      const [x,y,z]=a.map((v,k)=>v+delta[k]*t);
      const q=(i+j)%2?1:-1,dz=.073+h*.10;
      m.tri([x-.059,y-.04,z+.035],[x+q*.118,y+Math.sin(j*2.4)*.115,z+dz],[x+.065,y+.032,z-.052],verdant[(i+j)%verdant.length]);
      m.tri([x+q*.038,y-.06,z+.032],[x-q*.117,y-.11,z-dz*.87],[x,y+.04,z-.051],verdant[(i+2*j+1)%verdant.length]);
      if(j>1&&j%2===1){const c=light[(i+j)%light.length];m.ellipsoid(x,y-.072,z-.042,.021,.021,.029,c,4,3,{glow:true,blink:seed*.7+i*.91+j*.4});}
    }
    if(i%2===0){
      const [x,y,z]=a;const c=i%4?"#b72c3c":"#dba348";
      m.ellipsoid(x,y-.11,z-.065,.065,.057,.073,c,6,4,{pattern:i%4?"dot":"star",ink:"#fbd68b"});
      m.box(x,y-.11,z+.006,.031,.035,.021,brass);
    }
  });
}

function bow(m,x,y,z,s=1){
  const p=(a,b,c)=>[x+a*s,y+b*s,z+c*s];
  for(const d of [-1,1]){
    const q=k=>k*d;
    m.quad(p(0,-.042,0),p(q(.24),-.066,.157),p(q(.24),-.066,-.02),p(0,-.059,-.06),"#ad2438");
    m.tri(p(0,-.068,0),p(q(.24),-.070,.157),p(q(.29),-.025,.10),"#ef5453");
    m.quad(p(q(.023),-.035,-.013),p(q(.081),-.036,-.018),p(q(.157),-.126,-.29),p(q(.075),-.105,-.258),"#8f2132");
    m.beam(p(q(.095),-.120,-.268),p(q(.153),-.126,-.284),.009*s,.009*s,"#e2a454",4);
  }
  m.ellipsoid(x,y-.066*s,z,.056*s,.041*s,.054*s,"#cc4145",5,4);
}

function lantern(m,x,y,z,s=1){
  const foot=(h,d,c)=>m.prism(ring(8,d*s),x,y,z+h*s,.036*s,c,null,.008);
  foot(.010,.124,darkGold);foot(.048,.104,gold);foot(.264,.101,gold);foot(.303,.115,brass);
  m.prism(ring(8,.100*s),x,y,z+.34*s,.034*s,darkGold,null,.021);
  m.beam([x-.032*s,y,z+.368*s],[x,y,z+.413*s],.010*s,.008*s,brass,4);
  m.beam([x,y,z+.413*s],[x+.032*s,y,z+.368*s],.008*s,.010*s,brass,4);
  for(const dx of [-.066,.066])for(const dy of [-.066,.066])m.beam([x+dx*s,y+dy*s,z+.06*s],[x+dx*s,y+dy*s,z+.30*s],.009*s,.011*s,brass,4);
  m.beam([x,y,z+.07*s],[x,y,z+.163*s],.030*s,.031*s,"#ffcf81",6);
  m.ellipsoid(x,y,z+.188*s,.016*s,.016*s,.037*s,"#ffe694",5,3,{glow:true,blink:(x+y)*2.1});
  m.ellipsoid(x,y,z+.184*s,.086*s,.086*s,.087*s,"#f6a84a",5,3,{glow:true,alpha:.11});
}

const frame=(()=>{
  const m=mesh(),w=7.95,l=3.12,r=l+w,y=.34,lower=1.18,upper=4.10,mid=(lower+upper)/2;
  m.box((l+r)/2,y-.060,mid,w+.11,.21,upper-lower+.13,"#321d22");
  m.quad([l,y+.052,lower],[r,y+.052,lower],[r,y+.052,upper],[l,y+.052,upper],"#d4ad82",{screen:true,glow:true});
  for(const side of [-1,1]){
    const x=side===-1?l:r,z=side===-1?lower:upper;
    m.box(x,y+.027,mid,.10,.155,upper-lower+.10,darkGold);
    m.box(x,y+.100,mid,.031,.02,upper-lower+.07,brass,null);
    m.box((l+r)/2,y+.02,z,w+.16,.16,.104,darkGold);
    m.box((l+r)/2,y+.103,z,w+.16,.026,.026,brass);
  }
  return m.faces;
})();

const truss=(()=>{
  const m=mesh();
  for(const y of [1.73,3.84,6.72]){
    const h=4.27;
    for(const edge of [-1,1]){
      m.beam([.50,y+edge*.104,h],[13.50,y+edge*.104,h],.031,.031,gold,5);
      m.beam([.50,y+edge*.104,h-.22],[13.50,y+edge*.104,h-.22],.023,.023,brass,5);
      for(let x=.50;x<13.40;x+=.53){m.beam([x,y+edge*.104,h],[x+.26,y+edge*.104,h-.22],.014,.014,gold,4);
        m.beam([x+.26,y+edge*.104,h-.22],[x+.52,y+edge*.104,h],.014,.014,darkGold,4);}
    }
  }
  for(const x of [.52,13.48]){
    for(const ya of [1.75,3.84,6.72]){
      m.box(x,ya,.095,.34,.36,.18,"#493241");
      for(const dx of [-.080,.08])for(const dy of [-.091,.091])m.beam([x+dx,ya+dy,.18],[x+dx,ya+dy,4.34],.022,.022,gold,4);
      for(let z=.19;z<4;z+=.43){
        m.beam([x-.08,ya-.092,z],[x+.08,ya-.092,z+.40],.013,.014,brass,4);
        m.beam([x-.08,ya+.092,z+.42],[x+.08,ya+.092,z],.014,.013,darkGold,4);
      }
    }
  }
  return m.faces;
})();

const fixtures=(()=>{
  const m=mesh(),bulbs=["#e85438","#ffbd6d","#ffdd99","#fff2c5","#ffe09c","#dc604c","#d9d7c9"],poses=[];
  [1.04,2.3,3.31,4.56,5.76,7.0,8.24,9.44,10.69,11.70,12.96].forEach((x,i)=>{
    const y=1.96+(i%3)*.055;poses.push([x,y,3.94,7+(x-7)*.90,.88+(i%4)*.44,bulbs[i%bulbs.length],true]);
  });
  for(let i=0;i<8;i++)poses.push([1.83+i*1.48,3.80,4.01,2.49+i*1.32,2.65-(i%2)*.51,bulbs[(i+3)%bulbs.length],true]);
  for(let i=0;i<6;i++)poses.push([2.15+i*1.92,6.67,4.04,2.15+i*1.92,5.12,bulbs[(i+3)%bulbs.length],false]);
  poses.forEach(([x,y,z,tx,ty,c,beam],i)=>{
    const a=[x,y,z],b=[x+(tx-x)*.036,y+(ty-y)*.077,z-.19];
    m.box(x,y,z+.10,.115,.104,.100,"#60392e");
    m.beam(a,b,.077,.104,"#261b22",7);
    m.beam(b,[b[0]+.018*(tx-x),b[1]+.022*(ty-y),b[2]-.038],.085,.075,c,8,{glow:true});
    if(!beam)return;
    const crown=ring(7,.50+(i%3)*.094,.33),base=ring(7,.074,.064),h=i<11?.69:.08;
    for(let j=0;j<crown.length;j++){
      const k=(j+1)%crown.length;
      m.quad([b[0]+base[j][0],b[1]+base[j][1],b[2]-.036],[b[0]+base[k][0],b[1]+base[k][1],b[2]-.036],
        [tx+crown[k][0],ty+crown[k][1],h],[tx+crown[j][0],ty+crown[j][1],h],c,{glow:true,alpha:i%3===0?.09:.052});
    }
    crown.forEach(([dx,dy],j)=>{const [mx,my]=crown[(j+1)%crown.length];m.tri([tx,ty,h+.006],[tx+dx,ty+dy,h+.006],[tx+mx,ty+my,h+.006],c,{glow:true,alpha:.065});});
  });
  return m.faces;
})();

const decorations=(()=>{
  const m=mesh();
  garland(m,seq(25).map(i=>[.58+i*.535,1.61,3.92+.22*Math.cos(i*Math.PI/5.9)]),4);
  for(const x of [1.16,12.84]){
    garland(m,seq(17).map(i=>{const a=i*tau/16;return [x+.46*Math.cos(a),.49,3.20+.46*Math.sin(a)];}),x);
    bow(m,x,.64,3.58,1.07);
  }
  for(const [a,b] of [[1.39,4.84],[9.16,12.61]]){
    garland(m,seq(10).map(i=>[a+(b-a)*i/9,2.853,.51+.103*Math.cos(i*Math.PI/3)]),8+a);
    bow(m,(a+b)/2,3.01,.51,1.22);
  }
  for(const [x,y,z,s] of [[1.45,2.55,.66,.94],[3.48,2.55,.66,1.15],[10.52,2.53,.66,1.12],[12.63,2.57,.66,.99],
    [4.51,3.14,0,1.23],[9.49,3.14,0,1.23],[4.73,4.23,0,1.22],[9.27,4.23,0,1.22],
    [4.70,5.43,0,.88],[9.30,5.43,0,.88],[4.70,7.10,0,.90],[9.30,7.10,0,.90]])lantern(m,x,y,z,s);
  return m.faces;
})();

const band=(()=>{
  const m=mesh(),deck=.66,black="#241d23",metal="#ac8962",skin="#ddbb92";
  const [x,y]=STAGE_DRUMS,z=deck+.30;
  // Kick, toms, snare, cymbals and stands on the deck.
  m.beam([x,y-.024,z],[x,y+.326,z],.279,.287,"#7d292b",20);
  m.medallion(x,y-.046,z,.272,.266,.039,skin,18);
  m.medallion(x+.075,y-.071,z-.080,.068,.068,.009,black,12);
  for(const s of [-1,1]){
    m.beam([x+s*.25,y+.20,deck+.19],[x+s*.32,y+.29,deck],.018,.016,metal,5);
    const tx=x+s*.237,ty=y+.16;
    m.beam([tx,ty,deck+.41],[tx,ty,deck+.67],.146,.157,s===1?"#9d332e":"#81312d",12);
    m.prism(ring(13,.159),tx,ty,deck+.671,.017,skin);
    const xx=x+s*.65,yy=y+(s===1?.15:.27),top=deck+(s===1?.93:.82);
    m.beam([xx,yy,deck+.02],[xx,yy,top],.014,.012,metal,6);
    m.prism(ring(16,s===1?.24:.19),xx,yy,top,.013,"#c3944d",null,.006);
    for(const [u,v] of ring(3,.12))m.beam([xx,yy,deck+.19],[xx+u,yy+v,deck+.012],.011,.012,metal,4);
  }
  const [a,b]=STAGE_PIANO;
  const keys=[[a-.49,b+.29],[a+.43,b+.29],[a+.55,b+.03],[a+.49,b-.22],[a+.29,b-.59],[a-.31,b-.62],[a-.52,b-.36]].map(([u,v])=>[u-a,v-b]);
  m.prism(keys,a,b,deck+.52,.21,black,null,.027);
  m.quad([a-.49,b-.56,deck+.95],[a+.33,b-.51,deck+.97],[a+.49,b+.23,deck+.75],[a-.48,b+.23,deck+.75],"#2e252a");
  m.beam([a+.39,b-.29,deck+.73],[a+.29,b-.51,deck+.945],.011,.014,metal,4);
  for(const [px,py] of [[-.39,.18],[.39,.18],[-.21,-.45]]){
    m.beam([a+px,b+py,deck+.54],[a+px,b+py,deck+.07],.048,.026,black,6);
    m.prism(ring(7,.034),a+px,b+py,deck+.029,.047,metal);
  }
  m.box(a,b+.279,deck+.635,.89,.097,.055,"#d7c3af");
  for(let n=0;n<16;n++){
    const u=a-.41+n*.054;m.box(u,b+.317,deck+.663,.008,.081,.008,"#6b5a50");
    if(n%7!==2&&n%7!==6)m.box(u+.012,b+.293,deck+.671,.021,.065,.016,black);
  }
  for(const [u,v] of [[5.18,1.78],[8.85,1.78],[4.27,1.56]]){
    m.prism(ring(8,.132),u,v,deck+.007,.022,black);
    m.beam([u,v,deck+.025],[u,v,deck+.92],.011,.011,metal,6);
    m.beam([u,v,deck+.91],[u+.076,v+.045,deck+1.00],.012,.018,black,6);
    m.ellipsoid(u+.088,v+.052,deck+1.005,.034,.023,.026,"#9b8a81",5,3);
  }
  for(const u of [3.27,4.20,9.80,10.69]){
    m.box(u,2.59,deck+.119,.42,.29,.22,"#292222");
    m.box(u,2.715,deck+.119,.38,.049,.17,"#3b3030",{pattern:"grid",ink:"#554549"});
    m.box(u+.12,2.75,deck+.136,.031,.016,.029,"#b3553b");
  }
  return m.faces;
})();

export const stageGeometry=[frame,truss,decorations,band,fixtures].map(faces=>instance(faces,0,0,0));
for(const [x,y,s] of STAGE_TREES){
  stageGeometry.push(instance(treeModel,x,y,.66,(x<7?.20:.56),s));
  for(let i=0;i<7;i++){
    const xx=x+(i-3)*.192,yy=y+.60+(i%3)*.148;
    stageGeometry.push(instance(itemMesh({kind:"gift",style:[0,7,10,17,3,5,13][i]}),xx,yy,.665,(i%5)*.24,.43+i*.023));
  }
}
