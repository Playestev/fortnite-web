"use client";

import {useEffect,useId,useRef,useState} from "react";
import {CREATOR_BATCH_LIMIT,CREATOR_COUPONS_PER_PERSON,REDACTED} from "../_lib/gkgCreatorCouponBatch.mjs";
import {MAX_COUPON} from "../_lib/gkgCouponRules.mjs";
import styles from "./GkgCreatorPrograms.module.css";

const endpoint="/api/shop-creator-programs";
const lang=(en,es,eg)=>en?eg:es;
const errors={
  session:["Vuelve a iniciar sesión para abrir Creador.","Sign in again to open Creator."],
  manager:["Tu cuenta no tiene autorización para administrar esta sección.","Your account is not authorized to manage this section."],
  creator_setup:["Falta instalar el acceso a Cupones en Supabase.","Coupon access must be enabled in Supabase."],
  creator_verify:["Falta confirmar tu cuenta para administrar cupones en Supabase.","Approve your account for coupon management in Supabase."],
  creator_programs_setup:["Falta aplicar el SQL nuevo de Creador en Supabase.","Apply the new Creator SQL migration in Supabase."],
  password:["No se pudo verificar tu contraseña de Creador.","Your Creator password could not be verified."],
  attempts:["Demasiados intentos. Espera unos minutos.","Too many attempts. Wait a few minutes."],
  amount:["Escribe una cantidad entera de paVos dentro del límite.","Enter a whole V-Bucks amount within the allowed range."],
  coupon_count:["Agrega de 1 a 5 cupones por destinatario.","Add 1 to 5 coupons per recipient."],
  request:["No se pudo confirmar esta operación. Revisa el historial antes de volver a asignar.","This request could not be confirmed. Check the history before assigning again."],
  recipients_changed:["Alguna cuenta dejó de estar disponible. No se asignó ningún cupón del lote.","A recipient is no longer available. No coupon was issued for this batch."],
  legacy:["El registro cambió o no se puede actualizar. Vuelve a cargar la lista.","This record changed or cannot be updated. Reload the list."],
  permission:["Confirma que la persona autorizó publicar su referencia en anónimo.","Confirm that the author gave permission to publish anonymously."],
  reference:["La referencia no se puede publicar en este estado. Revisa el texto y sus datos.","This review cannot be published as submitted. Check the text and its details."],
  reference_redaction:["Oculta los datos que identifican a alguien sin cambiar la opinión.","Hide identifying information without changing the review."],
  reference_changed:["La referencia original cambió. Actualiza la lista antes de publicar.","The source review changed. Refresh the list before publishing."],
  invalid:["Revisa los datos de la solicitud.","Check the request details."],
  unavailable:["No se pudo completar la solicitud. Intenta de nuevo.","We couldn't complete the request. Try again."],
};
const showError=(en,code)=>lang(en,...(errors[code]??errors.unavailable));
const name=u=>u?.display_name||u?.ganker_user||u?.fortnite_user||"";
const amount=(n,en)=>new Intl.NumberFormat(en?"en-US":"es-MX").format(n);
const date=(value,en)=> {
  const d=new Date(value);
  return !value||!Number.isFinite(d.valueOf())?"—":new Intl.DateTimeFormat(en?"en-US":"es-MX",{dateStyle:"medium",timeZone:"America/Ciudad_Juarez"}).format(d);
};

async function send(supabase,url,body,signal){
  const {data}=await supabase.auth.getSession();
  if(!data?.session?.access_token)throw new Error("session");
  const response=await fetch(url,{method:body?"POST":"GET",cache:"no-store",signal,
    headers:{Authorization:`Bearer ${data.session.access_token}`,...body?{"Content-Type":"application/json"}:null},
    body:body?JSON.stringify(body):undefined});
  const received=await response.json().catch(()=>null);
  if(!response.ok||!received)throw new Error(received?.error??"unavailable");
  return received;
}

function usePage(supabase,url,refresh,delay=0){
  const [state,setState]=useState(null),key=`${url}:${refresh}`;
  useEffect(()=>{
    const controller=new AbortController();
    const timer=setTimeout(()=>send(supabase,url,null,controller.signal).then(data=>{
      if(!controller.signal.aborted)setState({key,data});
    }).catch(e=>{if(!controller.signal.aborted)setState({key,error:e.message});}),delay);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[supabase,url,key,delay]);
  return state?.key===key?state:{loading:true};
}

function UserIdentity({user,english}){
  const [broken,setBroken]=useState(false);
  const label=name(user)||lang(english,"Perfil sin nombre","Unnamed profile");
  const handle=user?.ganker_user||user?.fortnite_user;
  const initials=label.trim().split(/\s+/u).slice(0,2).map(value=>Array.from(value)[0]??"").join("").toUpperCase();
  return <span className={styles.user}>
    {user?.avatar_url&&!broken?
      <img className={styles.avatar} src={user.avatar_url} width="39" height="39" alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setBroken(true)}/>:
      <span className={styles.avatar} aria-hidden="true">{initials}</span>}
    <span className={styles.userText}><span className={styles.name}>{label}</span>
      <span className={styles.handle}>{handle?`@${handle.replace(/^@/,"")}`:lang(english,"Sin usuario registrado","No username on file")}</span>
      <span className={styles.email}>{user?.email||lang(english,"Sin correo disponible","No email available")}</span></span>
  </span>;
}

function Feedback({state,english,refresh}){
  if(state.loading)return <p className={styles.soft} role="status">{lang(english,"Cargando…","Loading…")}</p>;
  if(state.error)return <div className={styles.bar}><p className={styles.notice} role="alert">{showError(english,state.error)}</p>
    <button type="button" className={styles.button} onClick={refresh}>{lang(english,"Reintentar","Retry")}</button></div>;
  return null;
}

function Pager({page,more,setPage,english}){
  if(!more&&!page)return null;
  return <nav className={styles.actions} aria-label={lang(english,"Páginas de resultados","Result pages")}>
    <button className={styles.button} type="button" disabled={!page} onClick={()=>setPage(page-1)}>{lang(english,"Anterior","Previous")}</button>
    <span className={styles.soft}>{lang(english,"Página","Page")} {page+1}</span>
    <button className={styles.button} type="button" disabled={!more} onClick={()=>setPage(page+1)}>{lang(english,"Siguiente","Next")}</button>
  </nav>;
}

function Dialog({title,children,onClose,busy,english}){
  const ref=useRef(null),id=useId();
  useEffect(()=>{const node=ref.current;if(node&&!node.open)node.showModal();return()=>node?.close();},[]);
  return <dialog className={styles.dialog} ref={ref} aria-labelledby={id} onCancel={e=>{e.preventDefault();if(!busy)onClose();}}>
    <div className={styles.grid}>
      <header className={styles.dialogHeader}><h4 id={id}>{title}</h4><button className={styles.button} type="button" onClick={onClose} disabled={busy}>{lang(english,"Cerrar","Close")}</button></header>
      {children}
    </div>
  </dialog>;
}

function Password({english}){
  return <label className={styles.field}>{lang(english,"Tu contraseña de Creador","Your Creator password")}
    <input name="creatorPassword" className={styles.input} type="password" required autoComplete="current-password" maxLength={1024}/></label>;
}

const labelStatus=(status,en)=>({ok:lang(en,"Vigente","Active"),used:lang(en,"Canjeado","Redeemed"),expired:lang(en,"Vencido","Expired"),archived:lang(en,"Archivado","Archived")}[status]??lang(en,"Sin confirmar","Unconfirmed"));

export function CouponCreator({supabase,english=false}){
  const [tab,setTab]=useState("users"),[page,setPage]=useState(0),[q,setQ]=useState(""),[status,setStatus]=useState("all"),[rev,reload]=useState(0);
  const [selected,setSelected]=useState(()=>new Map()),[modal,setModal]=useState(null),[value,setValue]=useState(""),[busy,setBusy]=useState(false),[err,setErr]=useState(""),[success,setSuccess]=useState("");
  const [couponValues,setCouponValues]=useState([""]);
  const flight=useRef(false),retries=useRef(new Map());
  const current=tab==="users"||tab==="issued";
  const params=new URLSearchParams({view:tab,page:String(page),q:current?q:"",...(tab==="issued"?{status}:null)});
  const state=usePage(supabase,`${current?endpoint:"/api/shop-coupons"}?${params}`,rev,current?160:0);
  const currentUsers=state.data?.users??[],allChecked=currentUsers.length>0&&currentUsers.every(u=>selected.has(u.id));
  const rows=state.data?.[tab==="issued"?"coupons":tab]??[];
  const t=(a,b)=>lang(english,a,b),reloadNow=()=>reload(x=>x+1);
  const numericCoupons=couponValues.map(Number);
  const validAmount=n=>Number.isSafeInteger(n)&&n>=1&&n<=MAX_COUPON;
  const sumPerPerson=numericCoupons.every(validAmount)?numericCoupons.reduce((sum,n)=>sum+n,0):null;
  const open=(data)=>{setValue("");setCouponValues([""]);setErr("");setModal(data);};
  const choose=(user)=>setSelected(prev=>{
    const next=new Map(prev);
    if(next.has(user.id))next.delete(user.id);else if(next.size<CREATOR_BATCH_LIMIT)next.set(user.id,user);
    return next;
  });
  const pageSelect=()=>setSelected(prev=>{
    const next=new Map(prev),remove=currentUsers.every(user=>next.has(user.id));
    for(const user of currentUsers){if(remove)next.delete(user.id);else if(next.size<CREATOR_BATCH_LIMIT)next.set(user.id,user);}
    return next;
  });
  const switchTo=(key)=>{setTab(key);setPage(0);setQ("");setStatus("all");setErr("");};
  async function submit(event){
    event.preventDefault();if(flight.current||!modal)return;
    const form=event.currentTarget,secret=form.elements.namedItem("creatorPassword"),password=secret?.value??"";
    if(secret)secret.value="";
    const total=Number(value);
    if(modal.action==="legacy-convert"&&!validAmount(total)){setErr("amount");return;}
    let url="/api/shop-coupons",body;
    let requestKey;
    if(modal.action==="grant-batch"){
      if(!numericCoupons.length||numericCoupons.length>CREATOR_COUPONS_PER_PERSON){setErr("coupon_count");return;}
      if(sumPerPerson===null){setErr("amount");return;}
      const ids=modal.people.map(u=>u.id).sort();
      requestKey=JSON.stringify([ids,numericCoupons]);
      if(!retries.current.has(requestKey)){
        if(typeof globalThis.crypto?.randomUUID!=="function"){setErr("unavailable");return;}
        retries.current.set(requestKey,crypto.randomUUID());
      }
      url=endpoint;body={action:"grant-batch",owner_ids:ids,amounts:numericCoupons,request_id:retries.current.get(requestKey),password};
    }else if(modal.action==="legacy-convert")body={action:modal.action,reward:modal.id,amount:total,password,confirmed:form.elements.namedItem("undelivered")?.checked===true};
    else if(modal.action==="archive-legacy")body={action:modal.action,reward:modal.id};
    else body={action:modal.action,id:modal.id};
    flight.current=true;setBusy(true);setErr("");setSuccess("");
    try{
      const response=await send(supabase,url,body);
      if(modal.action==="grant-batch"){
        setSuccess(t(`${response.count} ${response.count===1?"cupón asignado":"cupones asignados"} · ${response.recipients} ${response.recipients===1?"destinatario":"destinatarios"}. Consulta el detalle en Historial.`,
          `${response.count} ${response.count===1?"coupon assigned":"coupons assigned"} · ${response.recipients} ${response.recipients===1?"recipient":"recipients"}. See details in History.`));
        retries.current.delete(requestKey);setSelected(new Map());switchTo("issued");
      }else setSuccess(response.converted?t("Cupón asignado. Ya aparece en Premios.","Coupon assigned. It is now listed in Rewards."):
        t("Registro actualizado.","Record updated."));
      setModal(null);reloadNow();
    }catch(e){setErr(e.message);}finally{flight.current=false;setBusy(false);}
  }

  return <section className={styles.panel}>
    <header className={styles.grid}><h3 className={styles.title}>{t("Cupones de la tienda","Shop coupons")}</h3>
      <p className={styles.soft}>{t("Asigna hasta 5 cupones por persona en cada envío y revisa quién los recibió.","Issue up to 5 coupons per person in one batch and see who received them.")}</p></header>
    <div className={styles.tabs} role="group" aria-label={t("Secciones de cupones","Coupon sections")}>
      {[["users",t("Asignar cupones","Assign coupons")],["issued",t("Historial de asignaciones","Assignment history")],["orders",t("Pedidos","Orders")],["legacy",t("Premios anteriores","Past prizes")]].map(([key,label])=>
        <button key={key} type="button" className={styles.button} aria-pressed={tab===key} onClick={()=>{if(tab!==key)switchTo(key);}}>{label}</button>)}
    </div>
    {success&&<p className={styles.good} role="status">{success}</p>}
    {current&&<div className={styles.bar}>
      <label className={styles.field}>{tab==="users"?t("Buscar por usuario, correo o nombre","Search by username, email or name"):t("Buscar destinatario o folio","Search by recipient or reference")}
        <input className={styles.input} type="search" maxLength={96} value={q} onChange={event=>{setPage(0);setQ(event.target.value);}}/>
      </label>
      {tab==="issued"&&<label className={styles.field}>{t("Estado","Status")}<select className={styles.input} value={status} onChange={event=>{setPage(0);setStatus(event.target.value);}}>
        {["all","ok","used","expired","archived"].map(k=><option key={k} value={k}>{k==="all"?t("Todos","All"):labelStatus(k,english)}</option>)}
      </select></label>}
    </div>}
    <Feedback state={state} english={english} refresh={reloadNow}/>
    {tab==="users"&&state.data&&<div className={styles.grid}>
      <div className={styles.resultLine}><p className={styles.soft} aria-live="polite">{selected.size} / {CREATOR_BATCH_LIMIT} {t("seleccionados","selected")}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.button} disabled={!currentUsers.length||!allChecked&&selected.size>=CREATOR_BATCH_LIMIT} onClick={pageSelect}>{allChecked?t("Desmarcar página","Uncheck page"):t("Marcar página","Check page")}</button>
          <button type="button" className={styles.button} disabled={!selected.size} onClick={()=>setSelected(new Map())}>{t("Limpiar selección","Clear selection")}</button>
          <button type="button" className={styles.primary} disabled={!selected.size} onClick={()=>open({action:"grant-batch",title:t("Confirmar asignación","Confirm assignment"),people:[...selected.values()]})}>{t("Asignar a seleccionados","Assign to selected")}</button>
        </div>
      </div>
      <ul className={`${styles.list} ${styles.peopleGrid}`}>{currentUsers.map(user=><li key={user.id}><label className={styles.person} data-selected={selected.has(user.id)}>
        <input type="checkbox" checked={selected.has(user.id)} disabled={!selected.has(user.id)&&selected.size>=CREATOR_BATCH_LIMIT} onChange={()=>choose(user)}/>
        <UserIdentity user={user} english={english}/>
      </label></li>)}</ul>
    </div>}
    {tab==="issued"&&!!rows.length&&<ul className={`${styles.list} ${styles.peopleGrid}`}>{rows.map(c=><li key={c.id} className={`${styles.record} ${styles.resultLine}`}>
      <UserIdentity user={c.assignee} english={english}/><div className={styles.meta}>
        <strong className={styles.amount}>{amount(c.amount,english)} {t("paVos","V-Bucks")}</strong>
        <span className={styles.badge}>{labelStatus(c.status,english)}</span>
        <span>{t("Asignado:","Assigned:")} {date(c.created_at,english)}</span>
        <span>{t("Vence:","Expires:")} {date(c.expires_at,english)}</span>
        <span>{t("Folio:","Reference:")} <code title={c.id}>{c.id.slice(0,8)}</code>{c.source_kind==="legacy"?` · ${t("Premio anterior","Past prize")}`:""}</span>
      </div>
    </li>)}</ul>}
    {tab==="legacy"&&state.data&&<p className={styles.soft}>{t("Convierte solo premios que confirmes que siguen sin entregar. Archivar conserva el historial.","Only convert prizes you verify were not delivered. Archiving keeps the record.")}</p>}
    {tab==="legacy"&&!!rows.length&&<ul className={styles.list}>{rows.map(r=><li className={styles.record} key={r.id}>
      <p><strong>{name(r.profile)||t("Perfil sin nombre","Unnamed profile")}</strong> · {r.reward_name}</p>
      <p className={styles.soft}>{date(r.created_at,english)} · {r.status==="claimed"?t("Cobrado","Claimed"):r.status==="processing"?t("En trámite","In progress"):t("Disponible","Available")}</p>
      {r.status==="claimed"?<button className={styles.button} type="button" onClick={()=>open({action:"archive-legacy",id:String(r.id),title:t("Archivar premio cobrado","Archive claimed prize")})}>{t("Archivar","Archive")}</button>:
        ["available","processing"].includes(r.status)&&r.profile_id&&<button className={styles.button} type="button" onClick={()=>open({action:"legacy-convert",id:String(r.id),title:t("Convertir premio a cupón","Convert prize to coupon")})}>{t("Convertir a cupón","Convert to coupon")}</button>}
    </li>)}</ul>}
    {tab==="orders"&&!!rows.length&&<ul className={styles.list}>{rows.map(o=><li className={styles.record} key={o.id}>
      <p><strong>{t("Folio","Reference")}</strong> <code>{o.id}</code></p>
      <p className={styles.soft}>{(o.items??[]).map(i=>`${i.qty}× ${i.name} → ${i.recipient}`).join(" · ")}</p>
      <p className={styles.soft}>{t("Descuento:","Discount:")} {amount(o.discount,english)} · {t("Pendiente:","Outstanding:")} {amount(o.remaining,english)} {t("paVos","V-Bucks")}</p>
      <button className={styles.button} type="button" onClick={()=>open({action:o.fulfilled_at?"archive-order":"fulfill",id:o.id,title:o.fulfilled_at?t("Archivar pedido entregado","Archive fulfilled order"):t("Marcar pedido entregado","Mark order fulfilled")})}>{o.fulfilled_at?t("Archivar","Archive"):t("Marcar entregado","Mark fulfilled")}</button>
    </li>)}</ul>}
    {state.data&&!rows.length&&<p className={styles.soft}>{t("No se encontraron registros en esta página.","No records found on this page.")}</p>}
    {state.data&&<Pager page={page} more={state.data.more} setPage={setPage} english={english}/>}
    {modal&&<Dialog english={english} title={modal.title} busy={busy} onClose={()=>{setModal(null);setErr("");}}><form className={styles.grid} onSubmit={submit}>
      {modal.people&&<>
        <p className={styles.soft}>{modal.people.length} {modal.people.length===1?t("destinatario.","recipient."):t("destinatarios.","recipients.")} {t("Cada persona recibe en Premios los cupones de abajo, con sus importes y códigos separados.","Every selected person gets the coupons below in Rewards, each with its own amount and code.")}</p>
        <ul className={`${styles.list} ${styles.shortList}`}>{modal.people.map(u=><li className={styles.record} key={u.id}><UserIdentity user={u} english={english}/></li>)}</ul>
        <fieldset className={styles.couponFields} disabled={busy}>
          <legend>{t("Cupones por persona","Coupons per person")} · {couponValues.length}/{CREATOR_COUPONS_PER_PERSON}</legend>
          {couponValues.map((coupon,index)=><div className={styles.couponRow} key={index}>
            <label className={styles.field}>{t(`Cupón ${index+1} · paVos`,`Coupon ${index+1} · V-Bucks`)}
              <input className={styles.input} type="number" inputMode="numeric" required min={1} max={MAX_COUPON} step={1} value={coupon}
                onChange={event=>setCouponValues(items=>items.map((item,i)=>i===index?event.target.value:item))}/>
            </label>
            {couponValues.length>1&&<button className={styles.button} type="button" aria-label={t(`Quitar cupón ${index+1}`,`Remove coupon ${index+1}`)}
              onClick={()=>setCouponValues(items=>items.filter((_,i)=>i!==index))}>{t("Quitar","Remove")}</button>}
          </div>)}
          <button className={styles.button} type="button" disabled={couponValues.length>=CREATOR_COUPONS_PER_PERSON} onClick={()=>setCouponValues(items=>items.length<CREATOR_COUPONS_PER_PERSON?[...items,""]:items)}>{t("+ Agregar cupón","+ Add coupon")}</button>
        </fieldset>
        <p className={styles.soft} aria-live="polite">{modal.people.length*couponValues.length} {modal.people.length*couponValues.length===1?t("cupón en total","total coupon"):t("cupones en total","total coupons")}{sumPerPerson!==null?` · ${amount(sumPerPerson,english)} ${t("paVos por persona","V-Bucks per person")} · ${amount(sumPerPerson*modal.people.length,english)} ${t("paVos en todo el lote","V-Bucks in this batch")}`:""}</p>
      </>}
      {["grant-batch","legacy-convert"].includes(modal.action)&&<>
        {modal.action==="legacy-convert"&&<label className={styles.field}>{t("Cantidad de paVos por cupón","V-Bucks amount per coupon")}<input name="amount" className={styles.input} type="number" inputMode="numeric" required min={1} max={MAX_COUPON} step={1} value={value} disabled={busy} onChange={event=>setValue(event.target.value)}/></label>}
        {modal.action==="legacy-convert"&&<label className={styles.consent}><input type="checkbox" name="undelivered" required/>{t("Verifiqué que el premio no se entregó ni se pagó.","I verified the prize was not delivered or paid.")}</label>}
        <Password english={english}/>
      </>}
      {err&&<p className={styles.notice} role="alert">{showError(english,err)}</p>}
      <button className={styles.primary} type="submit" disabled={busy}>{busy?t("Confirmando…","Confirming…"):modal.people?t("Confirmar asignación","Confirm assignment"):t("Confirmar","Confirm")}</button>
    </form></Dialog>}
  </section>;
}

export function ReferenceCreator({supabase,english=false}){
  const [month,setMonth]=useState(""),[page,setPage]=useState(0),[rev,reload]=useState(0),[err,setErr]=useState(""),[note,setNote]=useState(""),[modal,setModal]=useState(null);
  const [draft,setDraft]=useState(""),[range,setRange]=useState([0,0]),[busy,setBusy]=useState(false),flight=useRef(false);
  const state=usePage(supabase,`${endpoint}?${new URLSearchParams({view:"references",page:String(page),month})}`,rev);
  const t=(a,b)=>lang(english,a,b),refresh=()=>reload(n=>n+1);
  const open=(row,hide=false)=>{setErr("");setDraft(row.preview||"");setRange([0,0]);setModal({row,hide});};
  async function moderate(event){
    event.preventDefault();if(flight.current||!modal)return;
    const form=event.currentTarget,{row,hide}=modal;
    flight.current=true;setBusy(true);setErr("");setNote("");
    try{
      if(hide)await send(supabase,"/api/shop-references",{action:"hide",id:row.id});
      else await send(supabase,endpoint,{action:"publish-anonymous",id:row.id,comment:draft,
        checked:form.elements.namedItem("checked")?.checked===true,permission:form.elements.namedItem("permission")?.checked===true});
      setNote(hide?t("Referencia oculta.","Review hidden."):t("Referencia publicada en anónimo, sin usuario ni foto.","Review published anonymously, without a username or photo."));
      setModal(null);refresh();
    }catch(e){setErr(e.message);}finally{flight.current=false;setBusy(false);}
  }
  return <section className={styles.panel}>
    <header className={styles.grid}><h3 className={styles.title}>{t("Referencias de todos los meses","Reviews from all months")}</h3>
      <p className={styles.soft}>{t("Puedes publicar comentarios antiguos en anónimo. Solo aparecen las estrellas, el mes y el texto revisado, sin usuario ni foto.","Publish older reviews anonymously. Only the rating, month, and reviewed comment will appear, never the username or photo.")}</p></header>
    <div className={styles.bar}>
      <label className={styles.field}>{t("Filtrar por mes de la referencia","Filter by review month")}<input type="month" className={styles.input} min="2000-01" max="2099-12" value={month} onChange={event=>{setMonth(event.target.value);setPage(0);}}/></label>
      {month&&<button className={styles.button} type="button" onClick={()=>{setMonth("");setPage(0);}}>{t("Todos los meses","All months")}</button>}
    </div>
    {note&&<p className={styles.good} role="status">{note}</p>}
    <Feedback state={state} english={english} refresh={refresh}/>
    {state.data&&!state.data.rows.length&&<p className={styles.soft}>{t("No hay referencias para mostrar en esta página.","No reviews to show on this page.")}</p>}
    {(state.data?.rows??[]).map(row=><article className={styles.record} key={row.id}>
      <div className={styles.resultLine}><span className={styles.amount} aria-label={`${row.stars}/5`}>{"★".repeat(row.stars)}{"☆".repeat(5-row.stars)} · {date(row.date?`${row.date}T12:00:00Z`:null,english)}</span>
        <span className={styles.badge}>{row.visible?row.anonymous?t("Publicado en anónimo","Published anonymously"):t("Publicado","Published"):
          row.needs_permission?t("Falta confirmar autorización","Permission needs confirmation"):t("Disponible para revisión","Ready for review")}</span></div>
      <p className={styles.reviewText}>{row.preview||t("No hay una versión publicable todavía.","No publishable version yet.")}</p>
      {row.original!==row.preview&&<details><summary className={styles.soft}>{t("Ver comentario original (solo Creador)","View original review (Creator only)")}</summary><p className={styles.reviewText}>{row.original}</p></details>}
      <div className={styles.actions}>
        {row.can_publish&&(!row.visible||!row.anonymous)&&<button type="button" className={styles.primary} onClick={()=>open(row)}>{row.visible?t("Hacer anónima","Make anonymous"):t("Publicar en anónimo","Publish anonymously")}</button>}
        {row.visible&&<button type="button" className={styles.button} onClick={()=>open(row,true)}>{t("Ocultar de la tienda","Hide from shop")}</button>}
      </div>
      {!row.can_publish&&!row.visible&&<p className={styles.note}>{t("Esta referencia no tiene texto o fecha que se pueda publicar de forma segura.","This review has no text or date suitable for publication.")}</p>}
    </article>)}
    {state.data&&<Pager page={page} more={state.data.more} setPage={setPage} english={english}/>}
    {modal&&<Dialog title={modal.hide?t("Ocultar referencia","Hide review"):t("Publicar referencia en anónimo","Publish an anonymous review")} busy={busy} english={english} onClose={()=>setModal(null)}>
      <form className={styles.grid} onSubmit={moderate}>
      {modal.hide?<p className={styles.soft}>{t("Dejará de aparecer en la tienda. El registro original se conserva.","It will no longer appear in the shop. The original record is kept.")}</p>:<>
        <label className={styles.field}>{t("Texto que se verá en la tienda","Text shown in the shop")}
          <textarea className={styles.input} rows={5} readOnly value={draft} onSelect={e=>setRange([e.currentTarget.selectionStart,e.currentTarget.selectionEnd])}/></label>
        <div className={styles.actions}>
          <button type="button" className={styles.button} disabled={range[0]===range[1]||busy} onMouseDown={e=>e.preventDefault()} onClick={()=>{
            setDraft(draft.slice(0,range[0])+REDACTED+draft.slice(range[1]));setRange([0,0]);setErr("");
          }}>{t("Ocultar texto seleccionado","Redact selected text")}</button>
          <button type="button" className={styles.button} disabled={draft===modal.row.preview||busy} onClick={()=>{setDraft(modal.row.preview);setRange([0,0]);setErr("");}}>{t("Restaurar vista previa","Restore preview")}</button>
        </div>
        <p className={styles.note}>{t("Selecciona datos personales para ocultarlos. No se puede reescribir la opinión ni adjuntar una foto.","Select personal details to redact. You cannot rewrite the review or attach a photo.")}</p>
        {modal.row.visible&&<p className={styles.note}>{t("El usuario y la foto dejarán de aparecer en la tienda. Si había foto, se conserva una copia privada.","The username and photo will no longer appear in the shop. If there was a photo, a private copy is retained.")}</p>}
        {modal.row.needs_permission&&<label className={styles.consent}><input type="checkbox" name="permission" required disabled={busy}/>{t("Cuento con autorización de la persona para publicar esta referencia en anónimo.","I have the author's permission to publish this review anonymously.")}</label>}
        <label className={styles.consent}><input type="checkbox" name="checked" required disabled={busy}/>{t("Revisé que el texto público no incluya nombres, correos, teléfonos ni datos que identifiquen a alguien.","I checked that the public text does not contain names, emails, phone numbers or identifying details.")}</label>
      </>}
      {err&&<p className={styles.notice} role="alert">{showError(english,err)}</p>}
      <button type="submit" className={styles.primary} disabled={busy}>{busy?t("Guardando…","Saving…"):modal.hide?t("Confirmar y ocultar","Confirm and hide"):t("Confirmar y publicar","Confirm and publish")}</button>
      </form>
    </Dialog>}
  </section>;
}
