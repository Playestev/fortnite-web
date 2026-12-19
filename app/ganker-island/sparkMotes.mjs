export function sparkMotes(pixels,w,h,x,y,t,scale=1,boost=0){
  if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(t))return;
  const drop=(x0,y0,[r,g,b],a)=>{
    const X=Math.round(x0),Y=Math.round(y0);if(X<0||X>=w||Y<0||Y>=h)return;
    const i=(Y*w+X)*4;
    pixels[i]=Math.max(pixels[i],r);pixels[i+1]=Math.max(pixels[i+1],g);pixels[i+2]=Math.max(pixels[i+2],b);pixels[i+3]=Math.max(pixels[i+3],a);
  };
  drop(x,y,[255,246,179],255);
  boost=Math.max(0,Math.min(1,boost));
  for(let j=0;j<16+Math.round(boost*22);j++){
    const angle=j*2.39996+.39*Math.sin(j*.3+t*3),life=(t*(1.27+j%3*.17+boost*.59)+j*.381)%1;
    const d=(2+life*(8+j%4*2.12+boost*6))*scale,X=x+Math.cos(angle)*d,Y=y+Math.sin(angle)*d+life**2*6*scale;
    if(life>.91)continue;
    const color=j%4?[255,193-life*69,73+105*(1-life)]:[255,239,164];
    drop(X,Y,color,245-110*life);
    if(life<.56)drop(X+Math.cos(angle)*1.1*scale,Y+Math.sin(angle)*1.1*scale,[247,133,46],151);
    if(boost&&life<.45)drop(X-Math.cos(angle)*2.4*scale,Y-Math.sin(angle)*2.4*scale,[255,226,152],178);
  }
}
