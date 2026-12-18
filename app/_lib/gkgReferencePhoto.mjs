import {MAX_REFERENCE_PHOTO,MAX_REFERENCE_SIDE,PHOTO_DATA_PREFIX} from "./gkgReferencePhotoConfig.mjs";
export const MAX_REFERENCE_JSON=287_000;

export async function readReferenceJson(request){
  if(!request.body||Number(request.headers.get("content-length")??0)>MAX_REFERENCE_JSON)return null;
  const reader=request.body.getReader();
  const chunks=[];let size=0;
  try{
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>MAX_REFERENCE_JSON){await reader.cancel().catch(()=>{});return null;}
      chunks.push(Buffer.from(value));
    }
    return JSON.parse(Buffer.concat(chunks,size).toString("utf8"));
  }catch{return null;}
  finally{reader.releaseLock();}
}

const allowedMarkers=new Set([0xc0,0xc1,0xc2,0xc4,0xdb,0xdd,0xda]);
const metadata=marker=>marker>=0xe0&&marker<=0xef||marker===0xfe;
export function stripReferenceJpeg(raw){
  if(!Buffer.isBuffer(raw)||raw.length<30||raw.length>MAX_REFERENCE_PHOTO||raw[0]!==0xff||raw[1]!==0xd8)return null;
  const pieces=[raw.subarray(0,2)];
  let i=2,frame=false,scans=0;
  while(i<raw.length){
    const start=i;
    if(raw[i++]!==0xff)return null;
    while(raw[i]===0xff)i++;
    const marker=raw[i++];
    if(marker===0xd9){
      if(i!==raw.length||!frame||!scans)return null;
      pieces.push(raw.subarray(start,i));
      return Buffer.concat(pieces);
    }
    if(!metadata(marker)&&!allowedMarkers.has(marker)||i+2>raw.length)return null;
    const length=raw.readUInt16BE(i),end=i+length;
    if(length<2||end>raw.length)return null;
    if(marker>=0xc0&&marker<=0xc2){
      if(frame||length<11||raw[i+2]!==8)return null;
      const height=raw.readUInt16BE(i+3),width=raw.readUInt16BE(i+5),channels=raw[i+7];
      if(height<1||width<1||height>MAX_REFERENCE_SIDE||width>MAX_REFERENCE_SIDE||
        (channels!==1&&channels!==3)||length!==8+3*channels)return null;
      frame=true;
    }
    if(!metadata(marker))pieces.push(raw.subarray(start,end));
    i=end;
    if(marker!==0xda)continue;
    if(!frame||++scans>32||length<8)return null;
    const scanStart=i;
    for(;;){
      const markerStart=raw.indexOf(0xff,i);
      if(markerStart<0)return null;
      i=markerStart+1;
      while(raw[i]===0xff)i++;
      if(raw[i]===0x00||(raw[i]>=0xd0&&raw[i]<=0xd7)){i++;continue;}
      if(markerStart===scanStart)return null;
      pieces.push(raw.subarray(scanStart,markerStart));
      i=markerStart;
      break;
    }
  }
  return null;
}

export function decodeReferencePhoto(value){
  if(typeof value!=="string"||!value.startsWith(PHOTO_DATA_PREFIX))return null;
  const encoded=value.slice(PHOTO_DATA_PREFIX.length);
  if(!encoded||encoded.length>4*Math.ceil(MAX_REFERENCE_PHOTO/3)||encoded.length%4||
    !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))return null;
  const raw=Buffer.from(encoded,"base64");
  if(raw.toString("base64")!==encoded)return null;
  return stripReferenceJpeg(raw);
}
