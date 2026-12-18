export function mixColor(a,b,t){
  return "#"+[1,3,5].map(i=>{
    const c=Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t);
    return Math.max(0,Math.min(255,c)).toString(16).padStart(2,"0");
  }).join("");
}
export function torsoContour(u,v,amount,belly=0){
  const center=Math.max(0,Math.sin(Math.PI*Math.max(0,Math.min(1,u))))**1.30;
  const bust=amount*Math.max(0,1-((v-.30)/.29)**2)**1.55;
  const gut=belly*Math.max(0,1-((v-.64)/.35)**2)**1.24;
  return (bust+gut)*center;
}
export function torsoFront(x,y,{shoulder,hip,sw,waist,amount,belly},offset=0){
  const v=Math.max(0,Math.min(1,(shoulder-y)/(shoulder-hip)));
  const u=.5+x/(sw+(waist-sw)*v);
  return 3.7+torsoContour(u,v,amount,belly)+offset;
}
// Quantized links over a true 3D path, used for seam hems, closures and jewelry.
export function linkedLine(put,points,color,weight=.38,spacing=weight*.90,highlight=color){
  let k=0;
  for(let i=1;i<points.length;i++){
    const [x,y,z]=points[i-1], [a,b,c]=points[i], length=Math.hypot(a-x,b-y,c-z);
    const n=Math.max(1,Math.ceil(length/spacing));
    for(let j=0;j<n+(i===points.length-1?1:0);j++){
      const t=j/n;
      put(x+(a-x)*t,y+(b-y)*t,z+(c-z)*t,weight,weight*.93,weight*.91,(k++%4===1?highlight:color));
    }
  }
}
