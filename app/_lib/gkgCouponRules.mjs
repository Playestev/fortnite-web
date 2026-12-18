export const MAX_COUPON=100000;
export const VB_RATE=.10;
export const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
export const couponCode=value=>typeof value==="string"?value.trim().toUpperCase():"";
export const validCode=value=>/^GANA-[A-F0-9]{20}$/.test(value);
export const moneyVB=(subtotal,amount)=>({discount:Math.min(subtotal,amount),remaining:Math.max(0,subtotal-amount),forfeited:Math.max(0,amount-subtotal)});

export function couponAvailability(coupon,now=Date.now()){
  if(!coupon)return "coupon";
  if(coupon.redeemed_at||coupon.archived_at)return "used";
  const expiry=Date.parse(coupon.expires_at);
  return !Number.isFinite(expiry)?"unavailable":expiry<=now?"expired":"ok";
}

export function couponOrderLink(order){
  const summary=(order.items??[]).map(item=>`${item.qty}× ${item.name} → ${item.recipient}`).join("\n");
  const pesos=new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}).format(order.remaining*VB_RATE);
  const text=`Hola, confirmo mi pedido GKG con cupón.\nFolio: ${order.id}\n${summary}\nTotal por pagar: ${order.remaining} paVos · ${pesos} MXN`;
  return `https://wa.me/5215666494110?text=${encodeURIComponent(text)}`;
}

export function canonicalCart(lines){
  if(!Array.isArray(lines)||!lines.length||lines.length>40)return null;
  const groups=new Map();let units=0;
  for(const line of lines){
    const {id,qty,recipient}=line??{};
    if(typeof id!=="string"||!id.trim()||id.length>240||!Number.isInteger(qty)||qty<1||qty>20||
      typeof recipient!=="string"||!recipient.trim()||recipient.trim().length>80||/[\x00-\x1f\x7f]/.test(recipient))return null;
    units+=qty;if(units>40)return null;
    const key=JSON.stringify([id,recipient.trim()]),count=(groups.get(key)?.qty??0)+qty;
    if(count>20)return null;
    groups.set(key,{id,qty:count,recipient:recipient.trim()});
  }
  return [...groups].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([,v])=>v);
}

export function priceCart(lines,payload){
  const catalogue=[payload?.items,payload?.shop,payload?.data?.items,payload?.data?.shop].find(Array.isArray);
  if(!catalogue?.length||!lines?.length)return null;
  const items=new Map();
  for(const product of catalogue){
    const id=String(product?.id??product?.mainId??product?.offerId??""),
      price=Number(product?.price?.finalPrice??product?.price??product?.finalPrice);
    if(!id||!Number.isInteger(price)||price<1||price>100000)continue;
    const end=Date.parse(product?.outDate);
    if(Number.isFinite(end)&&end<=Date.now())continue;
    if(items.has(id)&&items.get(id)?.price!==price){items.set(id,null);continue;}
    items.set(id,{price,name:String(product.nameLocalized||product.nameEnglish||product.name||id).replace(/[\x00-\x1f\x7f]/g," ").slice(0,180)});
  }
  if(lines.some(line=>!items.get(line.id)))return null;
  return lines.map(line=>({...line,...items.get(line.id)}));
}

export function isSensitiveReference(value){
  return /https?:\/\/|www\.|\S+@\S+\.[a-z]{2,}|(?:\+?\d[\s.()\-]*){8,}|\b(?:calle|avenida|domicilio|colonia)\b[^.!?]{0,40}\d{2,}/iu.test(value);
}
