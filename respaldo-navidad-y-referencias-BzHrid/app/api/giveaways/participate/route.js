import { createHash } from "node:crypto";
import { shopDatabase, shopActor, ShopProblem, result } from "../../../_lib/gkgCouponServer";

export const runtime="nodejs";
const hash=value=>createHash("sha256").update(value).digest("hex");
const failure={
  fields:"Completa una calificación y un comentario de hasta 2,000 caracteres.",
  invite:"El enlace personalizado no es válido o ya fue utilizado.",
  closed:"La campaña de este enlace ya está cerrada.",
  profile:"Completa tu usuario de Ganker Games en Perfil.",
  duplicate:"Solo se permite una participación al día por persona.",
};

export async function POST(request){
  try{
    const db=shopDatabase(),user=await shopActor(request,db),body=await request.json().catch(()=>null);
    if(!body||typeof body.invite_token!=="string"||!body.invite_token.trim()||body.invite_token.length>256)return result({error:failure.invite},400);
    const rate=Number(body.service_rating),comment=typeof body.comment==="string"?body.comment.trim():"";
    if(!Number.isInteger(rate)||rate<1||rate>5||!comment||comment.length>2000)return result({error:failure.fields},400);
    const ip=(request.headers.get("x-forwarded-for")||request.headers.get("x-real-ip")||"unknown").split(",")[0].trim();
    const ua=(request.headers.get("user-agent")||"unknown").slice(0,480),hint=String(body.device_hint??"").slice(0,160);
    const entry=await db.rpc("gkg_register_coupon_draw_entry",{p_user:user.id,p_token:body.invite_token.trim(),p_rating:rate,p_comment:comment,
      p_publish:body.publish_reference===true,p_ip:hash(ip),p_device:hash(`${ua}|${hint}`)});
    if(entry.error)return result({error:"No pudimos registrar tu participación. Inténtalo de nuevo."},503);
    if(entry.data!=="ok")return result({error:failure[entry.data]??"No pudimos registrar tu participación."},409);
    return result({ok:true,entries_weight:1,message:"Participación registrada correctamente."});
  }catch(error){
    if(error instanceof ShopProblem&&error.status===401)return result({error:"Inicia sesión para participar y recibir un cupón si ganas."},401);
    return result({error:"No pudimos guardar la participación."},503);
  }
}
