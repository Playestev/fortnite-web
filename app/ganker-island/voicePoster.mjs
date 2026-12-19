export const discordPath="M19.73 4.87a18 18 0 0 0-4.46-1.38c-.19.34-.4.8-.55 1.17a16.9 16.9 0 0 0-5.44 0c-.15-.37-.37-.83-.56-1.17a18.4 18.4 0 0 0-4.47 1.39C1.42 9.03.65 13.08 1.04 17.07c1.9 1.39 3.74 2.24 5.55 2.8.45-.61.85-1.25 1.19-1.93-.66-.25-1.29-.56-1.89-.92.16-.12.31-.24.46-.37 3.65 1.69 7.61 1.69 11.21 0l.47.37c-.61.36-1.24.67-1.9.92.34.68.74 1.32 1.19 1.93 1.82-.56 3.66-1.41 5.55-2.8.46-4.63-.79-8.64-3.14-12.2ZM8.29 14.68c-1.09 0-1.98-1-1.98-2.23 0-1.22.87-2.23 1.98-2.23s2 .99 1.99 2.23c0 1.23-.88 2.23-1.99 2.23Zm7.36 0c-1.09 0-1.98-1-1.98-2.23 0-1.22.87-2.23 1.98-2.23s2 .99 1.99 2.23c0 1.23-.87 2.23-1.99 2.23Z";
export function makeVoicePoster(doc,logo,t){
  const canvas=doc.createElement("canvas");canvas.width=384;canvas.height=388;
  const c=canvas.getContext("2d",{willReadFrequently:true});if(!c)return null;
  const gradient=c.createLinearGradient(0,0,384,388);
  gradient.addColorStop(0,"#14372e");gradient.addColorStop(.54,"#172d28");gradient.addColorStop(1,"#322749");
  c.fillStyle=gradient;c.fillRect(0,0,384,388);
  for(let i=0;i<38;i++){
    const x=24+(i*157)%352,y=20+(i*89)%348;
    c.fillStyle=i%4?"#ebc87786":"#fff2ccbf";c.fillRect(x,y,2+(i%3),2+(i%3));
  }
  c.strokeStyle="#e6b96b";c.lineWidth=5;c.strokeRect(10,10,364,368);
  c.lineWidth=1.5;c.strokeRect(19,19,346,350);
  c.fillStyle="#af354f";c.fillRect(33,125,318,34);
  c.textAlign="center";c.textBaseline="middle";c.fillStyle="#ffe8b1";
  if(logo?.naturalWidth){const h=88,w=h*logo.naturalWidth/logo.naturalHeight;c.drawImage(logo,(384-w)/2,26,w,h);}
  else{c.font="900 47px sans-serif";c.fillText("GKG",192,73);}
  c.font="800 18px sans-serif";c.fillText(t("POSADA NAVIDEÑA 2026","CHRISTMAS POSADA 2026"),192,142,299);
  c.font="900 36px sans-serif";c.fillText(t("VOZ Y MÚSICA","VOICE & MUSIC"),192,195,300);
  c.fillStyle="#5865f2";c.fillRect(67,230,250,79);c.fillStyle="#ffffff";
  if(typeof Path2D==="function"){c.save();c.translate(85,247);c.scale(1.70,1.70);c.fill(new Path2D(discordPath));c.restore();}
  c.font="900 31px sans-serif";c.fillText("Discord",220,271,142);
  c.font="700 18px sans-serif";c.fillStyle="#fae2a9";c.fillText(t("INTERACTÚA PARA ENTRAR","INTERACT TO JOIN"),192,334,280);
  return c.getImageData(0,0,384,388);
}
