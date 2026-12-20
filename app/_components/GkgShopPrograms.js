"use client";

import Link from "next/link";
import {useEffect,useId,useRef,useState} from "react";
import {GkgCloseIcon} from "./GkgIcons";
import {couponOrderLink,MAX_COUPON} from "../_lib/gkgCouponRules.mjs";
import styles from "./GkgShopPrograms.module.css";

const button="rounded-xl border border-[#63ff9b]/35 bg-[#0b1f15] px-3 py-2 text-sm font-bold text-[#aaf7c4] hover:border-[#63ff9b] disabled:opacity-50";
const field="min-w-0 rounded-xl border border-white/25 bg-black/35 px-3 py-2 text-base text-white";
const card="rounded-2xl border border-white/15 bg-[#07140f]/80 p-4";
const lang=(english,es,en)=>english?en:es;
const profileName=p=>p?.ganker_user||p?.display_name||p?.fortnite_user||"";
const amountText=value=>new Intl.NumberFormat("es-MX").format(value);

const errorCopy={
  session:["Inicia sesión en la tienda para usar tu cupón.","Sign in to the shop to use your coupon."],
  manager:["Tu cuenta necesita autorización de Creador para esta sección.","Your account needs Creator authorization for this section."],
  creator_setup:["Falta instalar la actualización de acceso a Cupones en Supabase.","The Coupon access update needs to be installed in Supabase."],
  creator_verify:["Tu perfil sí es Creador. Falta confirmar esta cuenta para administrar los cupones desde Supabase.","Your profile is a Creator. This account must be approved for coupon management in Supabase."],
  coupon:["No encontramos ese código de cupón.","We couldn't find that coupon code."],
  used:["Ese cupón ya fue utilizado.","That coupon has already been used."],
  expired:["Ese cupón ya caducó. Los cupones duran seis meses desde su emisión.","That coupon has expired. Coupons are valid for six months after issue."],
  amount:["Elige una cantidad entera de paVos válida.","Enter a valid whole V-Bucks amount."],
  password:["No se pudo verificar tu contraseña.","Your password could not be verified."],
  attempts:["Demasiados intentos. Espera unos minutos e inténtalo de nuevo.","Too many attempts. Wait a few minutes and try again."],
  legacy:["El registro ya cambió o no se pudo verificar. No se generó otro cupón.","This record changed or could not be verified. No extra coupon was issued."],
  catalog:["Algún objeto ya no está en el catálogo o no se pudo comprobar. Revisa el carrito.","An item is no longer listed or could not be verified. Check your cart."],
  price:["El precio en la tienda cambió; actualiza el carrito. No se gastó el cupón.","The shop price changed. Refresh your cart. Your coupon was not spent."],
  cart:["Revisa los artículos y sus destinatarios. El cupón admite hasta 40 unidades por pedido.","Check the items and recipients. A coupon supports up to 40 units per order."],
  request:["No se pudo confirmar ese envío. Revisa Premios antes de volver a intentarlo.","The order could not be confirmed. Check Rewards before trying again."],
  reference:["El comentario no se puede publicar tal como está. Revisa si contiene datos personales.","The comment cannot be published as written. Check it for personal information."],
  profile:["Agrega un nombre de usuario válido en tu perfil antes de publicarlo.","Add a valid username to your profile before publishing it."],
  reference_setup:["Falta aplicar la actualización de nombres en Supabase.","The username update must be applied in Supabase."],
  permission:["Confirma únicamente si tienes autorización para publicar esta referencia.","Only confirm if you have permission to publish this reference."],
  unavailable:["No pudimos completar la solicitud. Inténtalo de nuevo.","We could not complete the request. Try again shortly."],
};
export const shopError=(english,code)=>{const [es,en]=errorCopy[code]??errorCopy.unavailable;return lang(english,es,en);};

export async function shopHttp(supabase,url,body,signal){
  let headers=body?{"Content-Type":"application/json"}:{};
  if(supabase){
    const {data}=await supabase.auth.getSession();
    if(!data?.session?.access_token)throw new Error("session");
    headers={...headers,Authorization:`Bearer ${data.session.access_token}`};
  }
  const request=await fetch(url,{method:body?"POST":"GET",cache:"no-store",headers,body:body?JSON.stringify(body):undefined,signal});
  const reply=await request.json().catch(()=>null);
  if(!request.ok||!reply)throw new Error(reply?.error??"unavailable");
  return reply;
}

function Modal({title,children,onClose,busy,english}){
  const modal=useRef(null),id=useId();
  useEffect(()=>{const node=modal.current;node?.showModal();return()=>node?.close();},[]);
  return <dialog ref={modal} className="fixed inset-0 m-auto max-h-[86dvh] w-[min(94vw,480px)] overflow-auto rounded-2xl border border-[#63ff9b]/45 bg-[#07140f] p-4 text-white shadow-2xl backdrop:bg-black/60" aria-labelledby={id}
    onCancel={e=>{e.preventDefault();if(!busy)onClose();}} onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose();}}>
    <div className="grid gap-3 p-1" onClick={e=>e.stopPropagation()}>
      <header className="flex items-center justify-between gap-3"><h3 id={id} className="text-lg font-black">{title}</h3><button type="button" disabled={busy} aria-label={lang(english,"Cerrar","Close")} onClick={onClose}><GkgCloseIcon size={31}/></button></header>
      {children}
    </div>
  </dialog>;
}

function Pager({page,more,setPage,english}){
  if(!page&&!more)return null;
  return <div className="mt-4 flex justify-center gap-2">
    <button className={button} type="button" onClick={()=>setPage(page-1)} disabled={page===0}>{lang(english,"Anterior","Previous")}</button>
    <button className={button} type="button" onClick={()=>setPage(page+1)} disabled={!more}>{lang(english,"Siguiente","Next")}</button>
  </div>;
}

function CouponReceipt({order,english}){
  return <div className={styles.couponReceipt}>
    <p className="text-sm">{order.fulfilled_at?lang(english,"Entregado","Fulfilled"):lang(english,"Pedido pendiente de entrega","Order awaiting delivery")}</p>
    <p className="text-xs">{lang(english,"Folio","Order reference")}: <code className="break-all select-all">{order.id}</code></p>
    {!order.fulfilled_at&&<a className={`${button} inline-block`} href={couponOrderLink(order)} target="_blank" rel="noopener noreferrer">{lang(english,"Enviar folio por WhatsApp","Send order reference on WhatsApp")}</a>}
  </div>;
}

export function CouponRewards({supabase,english=false}){
  const [state,setState]=useState(null),[err,setErr]=useState(""),[page,setPage]=useState(0),[copied,setCopied]=useState(""),[view,setView]=useState("mine");
  const showCoupons=view==="mine",dateLocale=english?"en-US":"es-MX";
  const dateText=date=>new Intl.DateTimeFormat(dateLocale,{dateStyle:"medium",timeZone:"America/Ciudad_Juarez"}).format(new Date(date));
  useEffect(()=>{
    const abort=new AbortController();setState(null);setErr("");setCopied("");
    shopHttp(supabase,`/api/shop-coupons?view=${view}&page=${page}`,null,abort.signal).then(data=>{if(!abort.signal.aborted)setState(data);}).catch(e=>{if(!abort.signal.aborted)setErr(e.message);});
    return ()=>abort.abort();
  },[supabase,page,view]);
  return <section className="mx-auto grid w-full max-w-6xl gap-4 px-4 py-7">
    <header className={`${card} text-center`}><h2 className="text-2xl font-black">{lang(english,"Premios","Rewards")}</h2>
      <p className="mt-2 text-sm text-white/75">{lang(english,"Cada cupón caduca a los seis meses de su emisión y sirve para un solo pedido. El sobrante no se guarda.","Coupons expire six months after issue and can be used for one order. Unused value does not roll over.")}</p></header>
    <div className={styles.rewardTabs} role="group" aria-label={lang(english,"Secciones de premios","Rewards sections")}>
      {[["mine",lang(english,"Mis cupones","My coupons")],["receipts",lang(english,"Mis canjes","My redemptions")]].map(([key,title])=><button key={key} className={button} type="button" aria-pressed={view===key} onClick={()=>{if(key!==view){setState(null);setView(key);setPage(0);}}}>{title}</button>)}
    </div>
    {err?<p role="alert">{shopError(english,err)}</p>:!state?<p role="status" className="text-center">{lang(english,"Cargando premios…","Loading rewards…")}</p>:!showCoupons?
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{state.orders?.length?state.orders.map(order=><article className={card} key={order.id}><CouponReceipt order={order} english={english}/></article>):<p>{lang(english,"Aún no has canjeado cupones.","You have not redeemed a coupon yet.")}</p>}</div>:
      !state.coupons?.length?<p>{lang(english,"Todavía no tienes cupones.","You don't have any coupons yet.")}</p>:
      <div className="grid items-start gap-3 sm:grid-cols-2 lg:grid-cols-3">{state.coupons.map(c=>{
        const order=state.orders.find(o=>o.coupon_id===c.id);
        return <details key={c.id} className={`${card} ${styles.rewardCoupon}`}>
          <summary>
            <span className="text-lg font-black text-[#63ff9b]">{lang(english,`Cupón de ${amountText(c.amount)} paVos`,`${amountText(c.amount)} V-Bucks coupon`)}</span>
            {Number.isFinite(Date.parse(c.expires_at))&&<time className="text-xs text-white/80" dateTime={c.expires_at}>{lang(english,"Caduca el","Expires")} {dateText(c.expires_at)}</time>}
            <span className={styles.couponReveal}>{c.status==="used"?lang(english,"Canjeado","Redeemed"):c.status==="expired"?lang(english,"Caducado","Expired"):lang(english,"Abrir cupón","Open coupon")}</span>
          </summary>
          {order?<CouponReceipt order={order} english={english}/>:
            c.status!=="ok"||!c.code?<p className="mt-2 text-sm">{shopError(english,c.status)}</p>:
            <><p className="mt-2 rounded-lg bg-amber-400/10 px-2 py-2 text-xs text-amber-100">{lang(english,"No compartas el código. Quien lo tenga podrá usarlo una sola vez, incluso desde otra cuenta.","Do not share this code. Anyone who has it can redeem it once, even from another account.")}</p>
              <code className="mt-2 block break-all select-all rounded-lg bg-black/40 p-2">{c.code}</code>
              <div className="mt-3 flex flex-wrap justify-center gap-2"><button type="button" className={button} onClick={async()=>{
                try{await navigator.clipboard.writeText(c.code);setCopied(c.id);}catch{setCopied("");}
              }}>{copied===c.id?lang(english,"Copiado","Copied"):lang(english,"Copiar","Copy")}</button><Link href="/tienda" className={button}>{lang(english,"Ir a la tienda","Go to shop")}</Link></div></>}
        </details>;
      })}</div>}
    {state&&<Pager page={page} more={state.more} setPage={setPage} english={english}/>}
  </section>;
}

export function CouponCreatorAnterior({supabase,english=false}){
  const [tab,setTab]=useState("users"),[page,setPage]=useState(0),[q,setQ]=useState(""),[loaded,setLoaded]=useState(null),[refresh,reload]=useState(0);
  const [modal,setModal]=useState(null),[amount,setAmount]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[err,setErr]=useState("");
  useEffect(()=>{
    const abort=new AbortController();setLoaded(null);setErr("");
    const timer=setTimeout(()=>{shopHttp(supabase,`/api/shop-coupons?view=${tab}&page=${page}&q=${encodeURIComponent(q)}`,null,abort.signal)
      .then(data=>{if(!abort.signal.aborted)setLoaded(data);}).catch(e=>{if(!abort.signal.aborted)setErr(e.message);});},tab==="users"?180:0);
    return ()=>{clearTimeout(timer);abort.abort();};
  },[supabase,tab,page,q,refresh]);
  const open=target=>{setAmount("");setErr("");setModal({...target,request:crypto.randomUUID()});};
  const done=async(e)=>{
    e.preventDefault();if(busy||!modal)return;
    const form=e.currentTarget,secret=form.elements.namedItem("creatorPassword"),password=secret?.value??"";
    if(secret)secret.value="";
    const {action,id,request}=modal;
    const body=action==="grant"?{action,owner_id:id,request_id:request,amount:Number(amount),password}:
      action==="legacy-convert"?{action,reward:id,amount:Number(amount),password,confirmed:form.elements.namedItem("undelivered")?.checked===true}:
      action==="archive-legacy"?{action,reward:id}:{action,id};
    setBusy(true);setErr("");setMessage("");
    try{
      const response=await shopHttp(supabase,"/api/shop-coupons",body);
      setMessage(response.coupon||response.converted?lang(english,"Cupón asignado. Ya aparece en Premios.","Coupon assigned. It is now listed in Rewards."):
        lang(english,"Registro actualizado.","Record updated."));
      setModal(null);reload(n=>n+1);
    }catch(e){setErr(e.message);}finally{setBusy(false);}
  };
  const name=u=>profileName(u)||lang(english,"Perfil sin nombre","Unnamed profile");
  const blocked=["manager","creator_setup","creator_verify","session"].includes(err);
  return <section className={`${card} ${styles.creatorCard}`}>
    <h3 className="text-2xl font-black">{lang(english,"Cupones de la tienda","Shop coupons")}</h3>
    <div className={styles.creatorTabs} role="group" aria-label={lang(english,"Secciones de cupones","Coupon sections")}>{[["users",lang(english,"Asignar cupón","Assign coupon")],["orders",lang(english,"Pedidos","Orders")],["legacy",lang(english,"Premios anteriores","Past prizes")]].map(([key,label])=>
      <button key={key} type="button" className={button} aria-pressed={tab===key} onClick={()=>{setTab(key);setPage(0);setQ("");}}>{label}</button>)}</div>
    {message&&<p className="my-2 text-[#aaf7c4]" role="status">{message}</p>}
    {err&&!modal&&<p role="alert" className="rounded-xl border border-amber-200/25 bg-black/20 px-3 py-2 text-sm">{shopError(english,err)}</p>}
    {tab==="users"&&!blocked&&<label className="mb-3 grid w-full min-w-0 max-w-md gap-1 text-sm">{lang(english,"Buscar por usuario o nombre","Search by username or name")}
      <input className={`${field} w-full`} type="search" maxLength={60} value={q} onChange={e=>{setPage(0);setQ(e.target.value);}}/></label>}
    {tab==="legacy"&&!blocked&&<p className="my-3 text-sm text-white/75">{lang(english,"Convierte solo premios que confirmes que siguen sin entregar. Archivar quita los cobrados de esta lista sin borrar el historial.","Only convert prizes you verify were not delivered. Archiving hides claimed prizes here while preserving the audit record.")}</p>}
    {!loaded&&!err?<p role="status">{lang(english,"Cargando…","Loading…")}</p>:null}
    {loaded?.users&&<div className={styles.creatorUsers}>{loaded.users.map(u=><button key={u.id} type="button" className={`${button} break-words text-center`} onClick={()=>open({action:"grant",id:u.id,title:name(u)})}>{name(u)}
      {u.fortnite_user&&u.fortnite_user!==name(u)&&<small className="block text-white/75">{u.fortnite_user}</small>}</button>)}</div>}
    {loaded?.legacy&&<ul className="grid gap-2">{loaded.legacy.map(r=><li className={card} key={r.id}>
      <p><strong>{name(r.profile)}</strong> · {r.reward_name}</p><small>{new Date(r.created_at).toLocaleDateString(english?"en-US":"es-MX")} · {r.status==="claimed"?lang(english,"Cobrado","Claimed"):r.status==="processing"?lang(english,"En trámite","In progress"):lang(english,"Disponible","Available")}</small>
      {r.status==="claimed"?<button className={`${button} ml-2`} type="button" onClick={()=>open({action:"archive-legacy",id:String(r.id),title:lang(english,"Archivar premio cobrado","Archive claimed prize")})}>{lang(english,"Archivar","Archive")}</button>:
        ["available","processing"].includes(r.status)&&r.profile_id&&<button className={`${button} ml-2`} type="button" onClick={()=>open({action:"legacy-convert",id:String(r.id),title:`${name(r.profile)} · ${r.reward_name}`})}>{lang(english,"Convertir a cupón","Convert to coupon")}</button>}
    </li>)}</ul>}
    {loaded?.orders&&<ul className="grid gap-2">{loaded.orders.filter(o=>!o.gkg_shop_coupons?.archived_at).map(o=><li className={card} key={o.id}>
      <p><strong>{lang(english,"Folio","Order reference")}</strong> <code className="break-all select-all">{o.id}</code></p>
      <p className="text-sm">{o.items.map(i=>`${i.qty}× ${i.name} → ${i.recipient}`).join(" · ")}</p>
      <p className="mt-1 text-sm">{lang(english,"Descuento","Discount")}: {amountText(o.discount)} · {lang(english,"Pendiente de pago","Outstanding")}: {amountText(o.remaining)} paVos</p>
      <button className={`${button} mt-2`} type="button" onClick={()=>open({action:o.fulfilled_at?"archive-order":"fulfill",id:o.id,title:o.fulfilled_at?lang(english,"Archivar pedido entregado","Archive fulfilled order"):lang(english,"Marcar pedido entregado","Mark order fulfilled")})}>
        {o.fulfilled_at?lang(english,"Archivar","Archive"):lang(english,"Marcar entregado","Mark fulfilled")}</button>
    </li>)}</ul>}
    {loaded&&!(loaded.users??loaded.orders??loaded.legacy)?.length&&<p className="text-sm text-white/65">{lang(english,"No hay registros en esta página.","There are no records on this page.")}</p>}
    {loaded&&<Pager page={page} more={loaded.more} setPage={setPage} english={english}/>}
    {modal&&<Modal english={english} title={modal.title} busy={busy} onClose={()=>{setErr("");setModal(null);}}>
      <form className="grid gap-3" onSubmit={done}>
        {["grant","legacy-convert"].includes(modal.action)&&<>
          <label className="grid gap-1">{lang(english,"Cantidad en paVos","Amount in V-Bucks")}
            <input required min={1} max={MAX_COUPON} step={1} type="number" className={field} value={amount} onChange={e=>setAmount(e.target.value)}/></label>
          {modal.action==="legacy-convert"&&<label className="flex items-start gap-2 text-sm"><input type="checkbox" name="undelivered" required/>{lang(english,"Verifiqué que el premio no se entregó ni se pagó.","I verified that the prize has not been delivered or paid.")}</label>}
          <label className="grid gap-1">{lang(english,"Tu contraseña de Creador","Your Creator password")}<input className={field} required name="creatorPassword" autoComplete="current-password" type="password" maxLength={1024}/></label>
        </>}
        {err&&<p role="alert">{shopError(english,err)}</p>}
        <button className={button} type="submit" disabled={busy}>{busy?lang(english,"Guardando…","Saving…"):lang(english,"Confirmar","Confirm")}</button>
      </form>
    </Modal>}
  </section>;
}

const reviewMonth=(value,english)=>new Intl.DateTimeFormat(english?"en-US":"es-MX",{year:"numeric",month:"long",timeZone:"UTC"}).format(new Date(`${value.slice(0,7)}-01T00:00:00Z`));

export function ShopReferences({open,onClose,english=false}){
  const [page,setPage]=useState(0),[data,setData]=useState(null),[err,setErr]=useState("");
  useEffect(()=>{
    if(!open)return;
    const abort=new AbortController();setErr("");setData(null);
    shopHttp(null,`/api/shop-references?page=${page}`,null,abort.signal).then(d=>{if(!abort.signal.aborted)setData(d);}).catch(e=>{if(!abort.signal.aborted)setErr(e.message);});
    return ()=>abort.abort();
  },[page,open]);
  if(!open)return null;
  const groups=Object.entries((data?.rows??[]).reduce((out,row)=>{
    const month=reviewMonth(row.review_date,english);(out[month]??=[]).push(row);return out;
  },{}));
  return <Modal english={english} title={lang(english,"Referencias de la tienda","Shop reviews")} onClose={onClose}>
    <p className="text-center text-sm text-white/75">{lang(english,"Referencias de los sorteos: calificación, comentario, nombre de usuario y foto si se adjuntó.","Giveaway reviews: rating, comment, username, and a photo if attached.")}</p>
    {data&&<p className="rounded-xl border border-yellow-200/35 bg-yellow-400/10 px-3 py-2 text-sm font-bold text-yellow-100">{amountText(data.total)} {lang(english,"referencias publicadas","published reviews")}</p>}
    {err?<p role="alert">{shopError(english,err)}</p>:!data?<p role="status">{lang(english,"Cargando referencias…","Loading reviews…")}</p>:!data.total?<p>{lang(english,"Aún no hay referencias publicadas.","No reviews have been published yet.")}</p>:
      groups.map(([month,items])=><section key={month} className="grid gap-2"><h4 className="mt-2 font-bold capitalize">{month}</h4>
        {items.map(r=><article key={r.id} className={card}><div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="min-w-0 break-all text-sm">{r.public_name||lang(english,"Referencia anónima","Anonymous review")}</strong><span className="tracking-wide text-yellow-200" aria-label={`${r.stars}/5`}>{"★".repeat(r.stars)}{"☆".repeat(5-r.stars)}</span>
          </div><p className="mt-1 whitespace-pre-wrap break-words text-sm text-white/85">{r.comment}</p>
          {r.photo&&<a className="mt-3 block w-fit rounded-xl outline-offset-2 focus-visible:outline" href={r.photo} target="_blank" rel="noopener noreferrer"
            aria-label={lang(english,"Abrir foto de la referencia","Open review photo")}>
            <img src={r.photo} alt={lang(english,"Foto adjunta a la referencia","Photo attached to the review")} loading="lazy" decoding="async"
              className="max-h-56 max-w-full rounded-xl border border-white/20 object-contain"/>
          </a>}
        </article>)}
      </section>)}
    {data&&<Pager page={page} more={data.more} setPage={setPage} english={english}/>}
  </Modal>;
}

export function ReferenceNamePreference({supabase,english=false}){
  const [busy,setBusy]=useState(false),[status,setStatus]=useState(""),[err,setErr]=useState("");
  async function change(show){
    if(busy)return;
    setBusy(true);setStatus("");setErr("");
    try{
      const response=await shopHttp(supabase,"/api/shop-references",{action:show?"show-own-name":"hide-own-name"});
      setStatus(!response.updated?lang(english,"No había referencias anteriores por actualizar.","There were no older reviews to update."):
        show?lang(english,"Tu usuario ya aparece en tus referencias anteriores publicadas.","Your username now appears on your older public reviews."):
        lang(english,"Tus referencias anteriores vuelven a ser anónimas.","Your older reviews are anonymous again."));
    }catch(e){setErr(e.message);}finally{setBusy(false);}
  }
  return <details className={card}>
    <summary className="cursor-pointer text-sm font-bold text-[#aaf7c4]">{lang(english,"Mi nombre de usuario en referencias anteriores","My username on older reviews")}</summary>
    <p className="my-3 text-sm text-white/75">{lang(english,"Puedes mostrar u ocultar tu usuario en las referencias que ya publicaste de forma anónima. Esto no publica referencias privadas.","You can show or hide your username on reviews you previously published anonymously. This does not publish private reviews.")}</p>
    <div className="flex flex-wrap gap-2">
      <button type="button" className={button} disabled={busy} onClick={()=>change(true)}>{lang(english,"Mostrar mi usuario","Show my username")}</button>
      <button type="button" className={button} disabled={busy} onClick={()=>change(false)}>{lang(english,"Volver a anónimo","Make them anonymous again")}</button>
    </div>
    {err?<p className="mt-2 text-sm text-red-200" role="alert">{shopError(english,err)}</p>:
      <p className="mt-2 text-sm text-white/85" role="status">{busy?lang(english,"Guardando…","Saving…"):status}</p>}
  </details>;
}

export function ReferenceCreatorAnterior({supabase,english=false}){
  const [page,setPage]=useState(0),[state,setState]=useState(null),[rev,setRev]=useState(0),[err,setErr]=useState(""),[busy,setBusy]=useState("");
  useEffect(()=>{
    const abort=new AbortController();setErr("");setState(null);
    shopHttp(supabase,`/api/shop-references?view=moderate&page=${page}`,null,abort.signal).then(d=>{if(!abort.signal.aborted)setState(d);}).catch(e=>{if(!abort.signal.aborted)setErr(e.message);});
    return ()=>abort.abort();
  },[page,rev,supabase]);
  async function moderate(row){
    if(!row.published&&!row.publish_reference)return;
    setErr("");setBusy(row.id);
    try{await shopHttp(supabase,"/api/shop-references",{id:String(row.id),action:row.published?"hide":"publish"});setRev(n=>n+1);}catch(e){setErr(e.message);}finally{setBusy("");}
  }
  return <section className={`${card} grid gap-3`}>
    <h3 className="text-2xl font-black">{lang(english,"Referencias de todos los meses","Reviews from all months")}</h3>
    <p className="text-sm text-white/75">{lang(english,"Las nuevas referencias muestran el usuario del perfil. Si ocultas una referencia, también ocultas su foto. Los registros históricos privados no se publican.","New reviews show the profile username. Hiding a review also hides its photo. Private historical reviews are not published.")}</p>
    {err&&<p role="alert">{shopError(english,err)}</p>}
    {!err&&!state&&<p role="status">{lang(english,"Cargando referencias…","Loading reviews…")}</p>}
    {state?.rows.length===0&&<p>{lang(english,"No hay más comentarios.","There are no more comments.")}</p>}
    {state?.rows.map(r=><article className={card} key={r.id}>
      <p className="text-yellow-100" title={`${r.service_rating}/5`}>{"★".repeat(r.service_rating)} · {r.entry_date}</p>
      <p className="my-2 whitespace-pre-wrap break-words text-sm">{r.comment}</p>
      {r.privateText&&!r.published?<p className="text-sm text-amber-200">{lang(english,"Posibles datos privados: no se puede publicar.","Possible personal information: cannot publish.")}</p>:
        !r.published&&!r.publish_reference?<p className="text-sm text-white/60">{lang(english,"Referencia histórica privada.","Private historical review.")}</p>:
        <button className={button} type="button" disabled={Boolean(busy)} onClick={()=>moderate(r)}>{r.published?lang(english,"Ocultar de la tienda","Hide from shop"):lang(english,"Publicar referencia","Publish review")}</button>}
    </article>)}
    {state&&<Pager page={page} more={state.more} setPage={setPage} english={english}/>}
  </section>;
}

// El perfil conserva sus imports; solo cambia la implementación de Creador.
export { CouponCreator, ReferenceCreator } from "./GkgCreatorPrograms";
