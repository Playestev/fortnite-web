export const CREDIT_LOGO="/ganker-island/fiesta/gkg-logo-posada.webp";
export const CREDIT_TITLE="Posada Navideña 2026";
export const STAGE_ADMINS=Object.freeze(["SamLopez","Tirex316","VillamarJr","Leomar","Crixbro","Patococa","Elprox","Lawliet","GankerGames"]);
export const CREDIT_TITLE_MS=5400,CREDIT_NAME_MS=4200;
export function creditFrame(time){
  const cycle=CREDIT_TITLE_MS+STAGE_ADMINS.length*CREDIT_NAME_MS,at=(time%cycle+cycle)%cycle;
  return at<CREDIT_TITLE_MS?0:1+Math.floor((at-CREDIT_TITLE_MS)/CREDIT_NAME_MS);
}
export function makeCreditTextures(doc,logo=null,t=(es)=>es){
  const canvas=doc.createElement("canvas");canvas.width=600;canvas.height=310;
  const c=canvas.getContext("2d",{willReadFrequently:true});if(!c)return [];
  return [null,...STAGE_ADMINS].map((name,i)=>{
    const w=canvas.width,h=canvas.height;c.fillStyle="#020303";c.fillRect(0,0,w,h);c.textAlign="center";c.textBaseline="middle";
    c.strokeStyle="#426147";c.lineWidth=2;c.strokeRect(12,12,w-24,h-24);
    if(i===0){
      if(logo?.naturalWidth){const scale=Math.min(300/logo.naturalWidth,188/logo.naturalHeight),x=logo.naturalWidth*scale,y=logo.naturalHeight*scale;
        c.drawImage(logo,(w-x)/2,(212-y)/2+11,x,y);
      }else{
        c.fillStyle="#eaf1dd";c.font="900 72px sans-serif";c.fillText("GKG",w/2,104);
        c.fillStyle="#9bdd9f";c.font="800 29px sans-serif";c.fillText("GANKER GAMES",w/2,155);
      }
      c.fillStyle="#f7e5b6";c.font="700 39px Georgia, serif";c.fillText(t(CREDIT_TITLE,"Christmas Posada 2026"),w/2,250,w-48);
    }else{
      c.fillStyle="#98dd9a";c.font="600 23px sans-serif";c.fillText(t("ADMINISTRADORES","ADMINISTRATORS"),w/2,89);
      c.fillStyle="#7cff89";c.font="italic 700 72px Georgia, serif";c.fillText(name,w/2,160,w-58);
      c.fillStyle="#405e42";c.font="600 18px sans-serif";c.fillText("GANKER GAMES",w/2,233);
    }
    return c.getImageData(0,0,w,h);
  });
}
