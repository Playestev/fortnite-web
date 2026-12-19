import { mesh,instance } from "./fiestaMeshes.mjs";
import { DISCORD_SIGN as sign,TIMBER_STAIR as s,TIMBER_STEPS,TICKET_STAND as t,ticketDigits } from "./venuePlans.mjs";

const tones=["#90522f","#ab6838","#9f5d33","#bc7a44","#895032"];
const grain={pattern:"wood",ink:"#673b26"};
const timber=(()=>{
  const m=mesh(),dark="#563523",metal="#352b29",brass="#dcb16f";
  for(const [i,b] of TIMBER_STEPS.entries()){
    const y=(b.y0+b.y1)/2,depth=b.y1-b.y0,z=b.top;
    m.box(s.x,y,z*.50-.012,s.half*2,depth,z,tones[i%tones.length],grain);
    m.box(s.x,y+.008,z-.052,s.half*2+.065,depth+.045,.104,tones[(i+1)%tones.length],grain);
    m.beam([s.x-s.half+.013,b.y1+.021,z-.022],[s.x+s.half-.013,b.y1+.021,z-.022],.033,.028,tones[(i+3)%tones.length],9);
    m.beam([s.x-s.half+.026,b.y1+.048,z-.073],[s.x+s.half-.026,b.y1+.048,z-.073],.012,.011,"#6d3e26",7);
    for(const a of [-1,1]){
      const x=s.x+a*(.70+.109*Math.cos(i*1.6+a));
      for(let k=0;k<4;k++)m.ellipsoid(x+k*.014,y+.012*k,z+.004,.027+k*.027,.014+k*.010,.003,k%2?"#734426":"#8b532e",9,4);
      m.box(s.x+a*(s.half-.140),b.y1+.050,z-.068,.041,.011,.031,metal);
    }
  }
  for(const side of [-1,1]){
    const x=s.x+side*(s.half+.027),y0=s.start+.012,y1=.25;
    for(let i=0;i<=11;i++){
      const u=i/11,y=y0+(y1-y0)*u,z=.132+.924*u;
      const post=i===0||i===11||i===6;
      m.beam([x,y,post?.012:z-.041],[x,y,z+.786],post?.100:.023,post?.097:.023,post?dark:metal,post?8:5);
      if(post){
        m.box(x,y,z+.721,.218,.218,.080,tones[(i+1)%tones.length],grain);
        m.ellipsoid(x,y,z+.781,.090,.090,.060,brass,10,6);
      }
    }
    m.beam([x,y0,.925],[x,y1,1.845],.064,.066,"#442c20",8);
    m.beam([x,y0,.959],[x,y1,1.88],.043,.042,"#b17a4e",8);
    // Little warm lights at the two newel posts, fixed to the staircase.
    m.box(x,s.start+.027,.524,.152,.151,.135,"#a16b3f");
    m.box(x,s.start+.117,.530,.078,.024,.074,"#ffcb78",{glow:true});
  }
  m.box(s.x,.034,2.03,2.54,.072,.14,"#4f3225",grain);
  for(const x of [s.x-1.30,s.x+1.30])m.box(x,.040,1.61,.12,.095,1.16,"#5e3823",grain);
  // An open dark arch and amber sconces signal the landing, with no door leaf.
  m.box(s.x,.032,1.53,2.22,.058,1.10,"#291d1d");
  for(const side of [-1,1])m.box(s.x+side*.934,.080,1.524,.048,.042,.971,"#92694b");
  for(const side of [-1,1])m.box(s.x+side*1.15,.14,1.955,.091,.079,.052,"#ffd789",{glow:true});
  return instance(m.faces,0,0,0);
})();

const kiosk=(()=>{
  const m=mesh(),green="#234c40",leaf="#367459",red="#a03248",cream="#fff0d0",metal="#d4a865";
  m.box(0,0,.14,.79,.96,.27,"#402c2d",{pattern:"wood"});
  m.box(0,0,.68,.74,.89,1.01,green);
  m.box(0,0,1.217,.87,.103+1.0,.111,metal);
  m.box(0,0,1.299,.86,.99,.067,red);
  m.box(-.382,0,.98,.039,.71,.29,leaf);
  m.box(-.407,0,.976,.040,.48,.170,"#262d31");
  m.box(-.432,0,.965,.028,.345,.021,"#171820");
  m.box(-.456,0,.945,.016,.223,.028,cream);
  m.box(-.40,0,.771,.039,.59,.077,metal);
  m.box(-.441,0,.776,.046,.37,.050,red);
  m.box(-.391,-.29,1.092,.038,.11,.043,"#91f5b9",{glow:true});
  m.box(-.392,.29,1.087,.051,.072,.054,"#fbcd75",{glow:true});
  m.box(-.442,0,1.194,.074,.605,.208,metal);
  m.box(-.485,0,1.194,.024,.563,.179,"#252f31");
  const faceX=-.501,d=.031;
  for(const [k,n] of [1,0,0].entries())for(let i=0;i<15;i++)if(ticketDigits[n][i]==="1"){
    const y=(k-1)*.159+(i%3-1)*d,z=1.194+(2-Math.floor(i/3))*d;
    m.box(faceX,y,z,.008,.030,.029,cream,{glow:true});
  }
  for(const side of [-1,1]){
    m.box(-.390,side*.39,.629,.041,.073,.773,red);
    for(let i=0;i<7;i++)m.box(-.415,side*.389,.310+i*.098,.023,.074,.027,cream);
  }
  return instance(m.faces,t.x,t.y,0);
})();
const discordSign=(()=>{
  const m=mesh(),black="#2a3235",gold="#cc9e61",pine="#2f684b";
  const ring=Array.from({length:13},(_,i)=>[Math.cos(i*Math.PI*2/13)*.28,Math.sin(i*Math.PI*2/13)*.23]);
  m.prism(ring,0,0,.012,.066,black,null,.022);
  m.beam([0,-.019,.056],[0,-.043,1.37],.057,.036,"#39424a",10);
  m.beam([0,-.02,.093],[0,-.022,.213],.074,.068,gold,10);
  const v=(x,z,off=0)=>[x,.093-(z-1.18)*.33+off,z];
  m.quad(v(.315,1.15),v(-.315,1.15),v(-.315,1.76),v(.315,1.76),black);
  m.quad(v(-.315,1.15,-.037),v(.315,1.15,-.037),v(.315,1.76,-.037),v(-.315,1.76,-.037),black);
  for(const x of [-.315,.315])m.quad(v(x,1.15),v(x,1.15,-.037),v(x,1.76,-.037),v(x,1.76),"#293139");
  for(const z of [1.15,1.76])m.quad(v(-.315,z),v(.315,z),v(.315,z,-.037),v(-.315,z,-.037),"#3c454b");
  m.quad(v(.287,1.18,.010),v(-.287,1.18,.010),v(-.287,1.729,.010),v(.287,1.729,.010),gold);
  const pt=(x,z)=>v(x,z,.021);
  m.quad(pt(-.260,1.202),pt(.260,1.202),pt(.260,1.705),pt(-.260,1.705),"#284658",{notice:true});
  for(const side of [-1,1]){
    const x=side*.267;
    m.beam([x,.119,1.173],[x-side*.11,.165,1.132],.031,.016,pine,6);
    for(let i=0;i<4;i++){
      m.ellipsoid(x-side*.029*i,.148,1.160-i*.010,.024,.012,.013,i%2?"#44906c":"#35624f",6,4);
      if(i%2===0)m.ellipsoid(x-side*.029*i,.166,1.171-i*.010,.013,.013,.014,"#b34056",6,4);
    }
  }
  return instance(m.faces,sign.x,sign.y,0);
})();
const cabinObjects=[timber,discordSign],stageObjects=[kiosk];
export const venueObjects=room=>room==="stage"?stageObjects:cabinObjects;
