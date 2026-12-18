import {MAX_REFERENCE_PHOTO,MAX_REFERENCE_SIDE,PHOTO_DATA_PREFIX} from "./gkgReferencePhotoConfig.mjs";

export async function prepareReferencePhoto(file){
  if(!file||file.size>12*1024*1024||!(/^image\/(jpeg|png|webp)$/i.test(file.type)||
    (!file.type&&/\.(jpe?g|png|webp)$/i.test(file.name))))throw Error("photo");
  const src=URL.createObjectURL(file);
  try{
    const image=new Image();
    image.src=src;
    await image.decode();
    if(!image.naturalWidth||!image.naturalHeight)throw Error("photo");
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
    if(!ctx)throw Error("photo");
    let scale=Math.min(1,MAX_REFERENCE_SIDE/Math.max(image.naturalWidth,image.naturalHeight));
    for(const [quality,shrink] of [[.84,1],[.73,1],[.68,.77],[.60,.80]]){
      scale*=shrink;
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      ctx.fillStyle="#ffffff";
      ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL("image/jpeg",quality);
      if(data.startsWith(PHOTO_DATA_PREFIX)&&data.length<=PHOTO_DATA_PREFIX.length+MAX_REFERENCE_PHOTO*4/3)return data;
    }
    throw Error("photo");
  }finally{URL.revokeObjectURL(src);}
}
