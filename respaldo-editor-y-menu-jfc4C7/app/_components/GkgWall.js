"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Clock, Eye, EyeOff, ImagePlus, Share2, ThumbsUp, ThumbsDown } from "lucide-react";
import { GkgCloseIcon } from "./GkgIcons";

const durations = [[1, "1 hora"], [6, "6 horas"], [24, "1 día"], [48, "2 días"]];
const mimes = ["image/jpeg", "image/png", "image/webp"];
const maxImageBytes = 5 * 1024 * 1024;
const field = "w-full rounded-xl border border-[var(--gkg-wall-edge)] bg-black/40 px-3 py-2 text-white";
const button = "rounded-xl border border-[var(--gkg-wall-edge)] px-4 py-2 font-bold text-[var(--gkg-wall-accent)] hover:bg-white/10 disabled:opacity-50";
const format = new Intl.DateTimeFormat("es-MX", {
  dateStyle: "short", timeStyle: "short", timeZone: "America/Ciudad_Juarez",
});

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => resolve(String(reader.result).split(",")[1]);
    reader.readAsDataURL(file);
  });
}

function Post({ post, supabase }) {
  const [content, setContent] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [counts, setCounts] = useState(post);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [comments, setComments] = useState(null);
  const [comment, setComment] = useState("");
  const card = useRef(null);
  const visible = !post.spoiler || !!content;
  useEffect(() => { setCounts(post); }, [post]);
  useEffect(() => {
    if (post.spoiler || !post.has_image || !card.current) return;
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      watcher.disconnect();
      void reveal();
    });
    watcher.observe(card.current);
    return () => watcher.disconnect();
  }, [post.id, post.spoiler, post.has_image]);

  async function readComments() {
    const { data, error } = await supabase.rpc("gkg_wall_read_comments", { target: post.id });
    if (error) throw error;
    setComments(data ?? []);
  }

  async function interact(action, value) {
    if (pending) return;
    setPending(true);
    setNotice("");
    try {
      if (action === "share") {
        const url = new URL("/muro", location.origin);
        url.searchParams.set("post", post.id);
        if (navigator.share) await navigator.share({ url: url.href });
        else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url.href);
          setNotice("Enlace copiado.");
        } else {
          setNotice(url.href);
          return;
        }
      }
      if (action === "read") { await readComments(); return; }
      const { error } = await supabase.rpc("gkg_wall_action", { target: post.id, action, content: value });
      if (error) throw error;
      if (action === "comment") { setComment(""); await readComments(); }
      const result = await supabase.rpc("gkg_wall_social_feed", {
        before_at: null, before_id: null, player_id: null, only_post: post.id,
      });
      if (result.data?.[0]) setCounts(result.data[0]);
    } catch (error) {
      if (error?.name !== "AbortError") setNotice("No se pudo completar la acción.");
    } finally { setPending(false); }
  }
  async function reveal() {
    setBusy(true);
    setError(false);
    try {
      const { data, error: rpcError } = await supabase.rpc("gkg_wall_open", { post_id: post.id });
      if (rpcError || !data?.[0]) throw new Error();
      setContent(data[0]);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <article ref={card} className="rounded-2xl border border-[var(--gkg-wall-edge)] bg-[var(--gkg-wall-card)] p-4 sm:p-5">
      <div className="mb-3 flex items-center gap-2">
        {post.avatar ? <img src={post.avatar} alt="" loading="lazy" className="h-9 w-9 shrink-0 rounded-full object-cover" /> :
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/15 font-bold" aria-hidden="true">{post.author?.[0]}</span>}
        <div className="min-w-0 break-words">
          <p className="text-sm font-black">{post.author}</p>
          <p className="text-xs text-white/70">
            Hace {Math.max(0, Math.floor((Date.now() - Date.parse(post.created_at)) / 60000))} min · Duración: {Math.round((Date.parse(post.expires_at)-Date.parse(post.created_at))/3600000)} h
          </p>
          <p className="text-xs text-white/70">Vence: {format.format(new Date(post.expires_at))} (Ciudad Juárez)</p>
          {post.spoiler && <p className="text-xs font-bold text-amber-200">⚠ Spoiler</p>}
        </div>
      </div>
      {!visible ? (
        <div className="rounded-xl border border-amber-300/30 bg-amber-300/10 p-4">
          <p className="mb-2 font-bold text-amber-200">⚠ Contiene spoilers</p>
          <button type="button" className={button} disabled={busy} onClick={reveal}>
            {busy ? "Cargando…" : "Mostrar publicación"}
          </button>
        </div>
      ) : (
        <>
          <h3 className="break-words text-xl font-black">{content?.title ?? post.title}</h3>
          {(content?.body ?? post.body) && <p className="mt-2 whitespace-pre-wrap break-words">{content?.body ?? post.body}</p>}
          {content?.image_base64 && mimes.includes(content.image_mime) ? (
            <img className="mt-3 max-h-[34rem] w-full rounded-xl bg-black/30 object-contain" alt="Imagen de la publicación"
              src={"data:" + content.image_mime + ";base64," + content.image_base64} />
          ) : !post.spoiler && post.has_image && (
            <button type="button" className={button + " mt-3"} disabled={busy} onClick={reveal}>
              {busy ? "Cargando…" : "Ver imagen"}
            </button>
          )}
          {post.spoiler && <button type="button" className={button + " mt-3"} onClick={() => setContent(null)}>Volver a ocultar</button>}
        </>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-red-300">No se pudo abrir. Es posible que la publicación haya vencido.</p>}
      <div className="mt-4 flex flex-wrap justify-between gap-2 text-xs text-white/70">
        <button type="button" className="hover:underline" disabled={pending || !visible}
          onClick={() => comments === null ? void interact("read", "") : setComments(null)}>{counts.comments} comentarios</button>
        <span>{counts.shares} compartidas</span>
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-2 border-t border-white/15 pt-2 text-xs">
        {[["up", "Me interesa", ThumbsUp, counts.likes], ["down", "No me interesa", ThumbsDown, counts.dislikes]].map(([value, label, Icon, total]) => (
          <button key={value} type="button" aria-pressed={counts.my_reaction === value} disabled={pending}
            className={`inline-flex items-center gap-1 rounded-lg border px-2 py-2 font-bold ${counts.my_reaction === value ? "border-current bg-white/15" : "border-white/20"}`}
            onClick={() => interact("reaction", counts.my_reaction === value ? "none" : value)}>
            <Icon size={14} />{label} {total}
          </button>
        ))}
        <button type="button" disabled={pending} onClick={() => interact("share", "")}
          className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-2 py-2 font-bold"><Share2 size={14} />Compartir</button>
      </div>
      {notice && <p role="status" className="mt-2 break-all text-xs">{notice}</p>}
      {comments !== null && visible && <div className="mt-3 grid gap-2">
        <form className="flex flex-wrap gap-2" onSubmit={event => { event.preventDefault(); if (comment.trim()) void interact("comment", comment); }}>
          <input aria-label="Comentario" placeholder="Escribe un comentario" className={field + " flex-1"} maxLength={500}
            value={comment} onChange={event => setComment(event.target.value)} />
          <button className={button} disabled={pending || !comment.trim()}>Comentar</button>
        </form>
        {comments.map(item => <p key={item.id} className="break-words text-sm"><strong>{item.author}:</strong> {item.body}</p>)}
      </div>}
    </article>
  );
}

export default function GkgWall({ mode = "wall", authorId, quiet = false, season = "default", embedded = false }) {
  const composerOnly = mode === "composer";
  const playerOnly = mode === "player";
  const profileMode = mode === "profile" || quiet;
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState(undefined);
  const [posts, setPosts] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [feedError, setFeedError] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [hours, setHours] = useState(1);
  const [spoiler, setSpoiler] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const fileInput = useRef(null);
  const editor = useRef(null);
  const durationPicker = useRef(null);
  const confirmation = useRef(null);
  const closeTimer = useRef(null);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  function closeEditor() {
    const node = editor.current;
    if (!node?.open || node.dataset.closing) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { node.close(); return; }
    node.dataset.closing = "true";
    closeTimer.current = setTimeout(() => {
      node.close();
      delete node.dataset.closing;
    }, 260);
  }
  const [customDuration, setCustomDuration] = useState(false);
  const theme = season === "november"
    ? { bg: "#291810", edge: "#914c29", accent: "#ffad72", ink: "#281207" }
    : season === "christmas"
      ? { bg: "#101e35", edge: "#577eae", accent: "#bed8ff", ink: "#101e35" }
      : { bg: "#081b11", edge: "#24643f", accent: "#74ffaa", ink: "#07120c" };
  const panel = { backgroundColor: theme.bg, borderColor: theme.edge };
  const control = { borderColor: theme.edge, color: theme.accent };
  const request = useRef(0);
  const [feedOrder, setFeedOrder] = useState("trending");
  const [sharedPost, setSharedPost] = useState(null);

  async function load(after = null, order = feedOrder) {
    if (playerOnly && !authorId) return;
    const seq = ++request.current;
    setLoading(true);
    setFeedError(false);
    try {
      const rawPost = mode === "wall" ? new URLSearchParams(window.location.search).get("post") : null;
      const onlyPost = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(rawPost ?? "") ? rawPost : null;
      setSharedPost(onlyPost);
      const trending = mode === "wall" && !onlyPost && order === "trending";
      const { data, error } = await supabase.rpc(trending ? "gkg_wall_trending_feed" : "gkg_wall_social_feed", {
        ...(trending
          ? { before_score: after?.rank_score ?? null, ranking_at: after?.rank_at ?? null }
          : { player_id: playerOnly ? authorId : null, only_post: onlyPost }),
        before_at: after?.created_at ?? null, before_id: after?.id ?? null,
      });
      if (error) throw error;
      if (seq !== request.current) return;
      setPosts(current => after ? [...current, ...data.filter(row => !current.some(p => p.id === row.id))] : data);
      setCursor(data.length === 20 ? data[data.length - 1] : null);
    } catch {
      if (seq === request.current) setFeedError(true);
    } finally {
      if (seq === request.current) setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!active) return;
      setUser(data?.user ?? null);
      if (data?.user && !composerOnly) void load();
    }).catch(() => { if (active) setUser(null); });
    const timer = setInterval(() => {
      setPosts(current => {
        const now = Date.now();
        return current.some(post => Date.parse(post.expires_at) <= now)
          ? current.filter(post => Date.parse(post.expires_at) > now) : current;
      });
    }, 1000);
    return () => { active = false; ++request.current; clearInterval(timer); };
  }, [supabase, composerOnly, playerOnly, authorId]);

  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  useEffect(() => {
    if (mode === "wall" && user && window.location.hash === "#publicar") {
      document.getElementById("publicar")?.scrollIntoView({ block: "start" });
    }
  }, [mode, user]);

  async function publish(event, agreed = false) {
    event.preventDefault();
    if (sending || !user || editor.current?.dataset.closing || (agreed && !confirmation.current?.open)) return;
    setNotice("");
    if (!title.trim() || (!body.trim() && !file)) {
      setNotice("Escribe un título y agrega texto o una imagen.");
      return;
    }
    if (file && (!mimes.includes(file.type) || file.size > maxImageBytes)) {
      setNotice("La imagen debe ser JPG, PNG o WebP y pesar hasta 5 MB.");
      return;
    }
    if (!agreed) {
      confirmation.current?.showModal();
      navigator.vibrate?.([75, 45, 95]);
      return;
    }
    confirmation.current?.close();
    setSending(true);
    try {
      const { error } = await supabase.rpc("gkg_wall_publish_ephemeral", {
        post_title: title.trim(), post_body: body.trim(), hours_visible: hours,
        is_spoiler: spoiler, image_base64: file ? await readImage(file) : null, mime: file?.type ?? null,
      });
      if (error) throw error;
      setTitle(""); setBody(""); setFile(null); setSpoiler(false);
      setHours(1); setCustomDuration(false);
      if (fileInput.current) fileInput.current.value = "";
      setNotice("Publicación enviada.");
      closeEditor();
      if (!composerOnly) await load();
    } catch (error) {
      setNotice(error?.message === "GKG_WALL_RATE_LIMIT"
        ? "Llegaste al límite de publicaciones. Inténtalo en unos minutos."
        : "No se pudo publicar. Inténtalo de nuevo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div style={{ "--gkg-wall-edge": theme.edge, "--gkg-wall-accent": theme.accent, "--gkg-wall-card": theme.bg }}
      className={mode === "wall" ? `min-h-screen px-4 py-8 text-white ${embedded ? "pt-10" : "bg-[#07120c]"}` : "min-w-0"}>
      <style jsx global>{`
        @media (prefers-reduced-motion: no-preference) {
          .gkg-post-editor[open] { animation: gkgPostIn 260ms ease-out both; }
          .gkg-post-editor[data-closing] { pointer-events:none; animation:gkgPostOut 260ms ease-in both; }
          .gkg-post-warning[open] { animation:gkgPostAlert 330ms ease-out both; }
        }
        @keyframes gkgPostIn { from { opacity:0; transform:perspective(650px) translateZ(-180px) translateY(22px) scale(.82); } }
        @keyframes gkgPostOut { to { opacity:0; transform:perspective(650px) translateZ(-260px) translateY(24px) rotate(-13deg) scale(.45); filter:blur(3px); } }
        @keyframes gkgPostAlert { 20%,60% { transform:translateX(-5px); } 40%,80% { transform:translateX(5px); } }
      `}</style>
      <div className="mx-auto max-w-3xl">
        {mode === "wall" && <>
        {!embedded && <Link href="/perfil" className="text-sm font-bold text-[var(--gkg-wall-accent)] hover:underline">← Volver a mi perfil</Link>}
        <h1 className="mt-3 text-center text-3xl font-black sm:text-4xl">Muro Ganker Games</h1>
        <p className="mx-auto mt-2 max-w-md text-center text-sm text-white/75">Comparte con la comunidad. Cada publicación desaparece del muro al vencer.</p>
        </>}
        {user === undefined ? (!profileMode && <p className="mt-5" role="status">Cargando…</p>) : !user ? (
          <p className="mt-5"><Link href="/login" className="font-bold text-emerald-300 underline">Inicia sesión</Link> para usar el muro.</p>
        ) : (
          <>
            {!playerOnly && <>
              <div id={mode === "wall" ? "publicar" : undefined} className={mode === "wall" ? "mt-6 scroll-mt-24 text-center" : ""}>
                <h2 className={`mb-2 text-lg font-black ${mode === "wall" ? "text-center" : ""}`}>¡Publica algo creativo!</h2>
                <button type="button" aria-haspopup="dialog" style={control}
                  className={`w-full rounded-xl border bg-black/25 px-4 py-3 text-sm font-bold ${mode === "wall" ? "text-center" : "text-left"}`}
                  onClick={() => { setNotice(""); editor.current?.showModal(); }}>Escribe una publicación…</button>
                {notice === "Publicación enviada." && <p role="status" className="mt-2 text-sm">{notice}</p>}
              </div>
              <dialog ref={editor} aria-label="Nueva publicación" style={panel}
                onCancel={event => { event.preventDefault(); if (!sending) closeEditor(); }}
                className="gkg-post-editor fixed inset-0 m-auto max-h-[88dvh] w-[92vw] max-w-lg overflow-y-auto rounded-2xl border p-4 text-white shadow-2xl backdrop:bg-black/65 sm:p-6">
                <form onSubmit={publish} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-black">Nueva publicación</h2>
                    <button type="button" aria-label="Cerrar editor" disabled={sending} style={control}
                      className="rounded-lg border p-2" onClick={closeEditor}><GkgCloseIcon size={23} /></button>
                  </div>
                  <fieldset disabled={sending} className="space-y-3">
                    <label className="block text-sm font-bold">Título
                      <input placeholder="Pon un título llamativo" style={{ borderColor: theme.edge }} className={field + " mt-1 font-bold"} required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} />
                    </label>
                    <label className="block text-sm font-bold">Texto
                      <textarea placeholder="Escribe algo creativo" style={{ borderColor: theme.edge }} className={field + " mt-1 font-normal"} rows={4} maxLength={2000} value={body} onChange={e => setBody(e.target.value)} />
                    </label>
                    <button type="button" style={control} className="mx-auto flex w-fit items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold"
                      onClick={() => fileInput.current?.click()}><ImagePlus size={16} />Subir Imagen (opcional)</button>
                    <input ref={fileInput} type="file" hidden accept={mimes.join(",")} onChange={e => {
                      const next = e.target.files?.[0];
                      if (!next) return;
                      if (!mimes.includes(next.type) || next.size > maxImageBytes) {
                        e.target.value = "";
                        setNotice("La imagen debe ser JPG, PNG o WebP y pesar hasta 5 MB.");
                        return;
                      }
                      setNotice("");
                      setFile(next);
                    }} />
                    <figure className="overflow-hidden rounded-xl border" style={{ borderColor: theme.edge }}>
                      <div className="relative grid min-h-16 place-items-center bg-black/25 p-2">
                        {spoiler ? <span className="px-12 py-3 text-center text-xs font-black text-red-300">⚠ {file ? "Imagen bloqueada por spoiler" : "Publicación marcada como spoiler"}</span>
                          : file && preview ? <img src={preview} alt="Vista previa de la imagen" className="max-h-52 w-full rounded-lg object-contain" />
                          : <span className="px-10 text-xs text-white/70">Vista previa</span>}
                        <button type="button" aria-label={`Duración: ${durations.find(([value]) => value === hours)?.[1]}. ${customDuration ? "Restablecer" : "Elegir"}`}
                          title={durations.find(([value]) => value === hours)?.[1]} aria-haspopup={customDuration ? undefined : "dialog"}
                          className="absolute left-2 top-2 rounded-lg border border-white/30 bg-black/80 p-2"
                          style={{ color: customDuration ? theme.accent : "white" }}
                          onClick={() => {
                            if (customDuration) { setHours(1); setCustomDuration(false); }
                            else durationPicker.current?.showModal();
                          }}><Clock size={17} /></button>
                        <button type="button" aria-label={spoiler ? "Quitar spoiler" : "Marcar como spoiler"} aria-pressed={spoiler}
                          className={`absolute right-2 top-2 rounded-lg border bg-black/80 p-2 ${spoiler ? "border-red-400 text-red-400" : "border-white/30 text-white"}`}
                          onClick={() => setSpoiler(value => !value)}>{spoiler ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                      </div>
                      {file && <button type="button" className="m-2 px-1 text-xs font-bold underline" style={control}
                        onClick={() => { setFile(null); if (fileInput.current) fileInput.current.value = ""; }}>Quitar imagen</button>}
                    </figure>
                    <p className="text-center text-xs text-white/70">Duración: {durations.find(([value]) => value === hours)?.[1]}</p>
                    <button type="submit" style={{ backgroundColor: theme.accent, color: theme.ink }}
                      className="mx-auto block rounded-xl px-5 py-2 text-sm font-black disabled:opacity-50">{sending ? "Publicando…" : "Publicar"}</button>
                  </fieldset>
                  {notice && <p className="text-sm" role="status">{notice}</p>}
                </form>
              </dialog>
              <dialog ref={confirmation} role="alertdialog" aria-labelledby="gkg-post-warning-title" style={panel}
                className="gkg-post-warning fixed inset-0 m-auto w-[90vw] max-w-sm rounded-2xl border p-5 text-center text-white shadow-2xl backdrop:bg-black/70">
                <h2 id="gkg-post-warning-title" className="text-lg font-black text-amber-200">⚠ Publicación temporal</h2>
                <p className="my-3 text-sm leading-relaxed">Tu publicación estará visible durante <strong>{durations.find(([value]) => value === hours)?.[1]}</strong>. Al vencer, se eliminará de la base de datos activa y no podrás recuperarla desde Ganker Games.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button type="button" style={control} className="rounded-xl border px-3 py-2 text-sm font-bold"
                    onClick={() => confirmation.current?.close()}>Volver</button>
                  <button type="button" style={{ backgroundColor: theme.accent, color: theme.ink }}
                    className="rounded-xl px-3 py-2 text-sm font-black" onClick={event => void publish(event, true)}>Estoy de acuerdo</button>
                </div>
              </dialog>
              <dialog ref={durationPicker} aria-label="Duración de la publicación" style={panel}
                className="fixed inset-0 m-auto w-[85vw] max-w-xs rounded-2xl border p-4 text-white shadow-2xl backdrop:bg-black/65">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h2 className="font-black">Duración</h2>
                  <button type="button" aria-label="Cerrar duración" style={control} className="rounded-lg border p-2"
                    onClick={() => durationPicker.current?.close()}><GkgCloseIcon size={21} /></button>
                </div>
                <div className="grid gap-2">
                  {durations.map(([value, label]) => (
                    <button key={value} type="button" style={control} aria-pressed={hours === value}
                      className={`rounded-lg border px-3 py-2 text-left text-sm font-bold ${hours === value ? "bg-white/10" : ""}`}
                      onClick={() => { setHours(value); setCustomDuration(true); durationPicker.current?.close(); }}>{label}</button>
                  ))}
                </div>
              </dialog>
            </>}
            {composerOnly ? <Link href="/muro" className="mt-3 inline-block text-sm font-bold underline">Ver Muro GKG</Link> :
            <section className={playerOnly ? "space-y-3" : "mt-6 space-y-3"} aria-label="Publicaciones recientes">
              {mode === "wall" && !sharedPost && <div role="group" aria-label="Orden de publicaciones" className="flex flex-wrap justify-center gap-2">
                {[["trending", "Tendencias"], ["recent", "Recientes"]].map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={feedOrder === id}
                    className={button + (feedOrder === id ? " bg-white/15" : "")}
                    onClick={() => {
                      if (feedOrder === id && !feedError) return;
                      setFeedOrder(id); setPosts([]); setCursor(null); void load(null, id);
                    }}>{label}</button>
                ))}
              </div>}
              <div className={`flex items-center gap-2 ${mode === "wall" ? "justify-center text-center" : "justify-between"}`}>
                <h2 className="text-lg font-black">{playerOnly ? "Publicaciones del jugador" : sharedPost ? "Publicación compartida" : mode === "wall" && feedOrder === "trending" ? "En tendencia" : "Publicaciones recientes"}</h2>
                {mode !== "wall" && <button type="button" className={button} disabled={loading || sending} onClick={() => load()}>Actualizar</button>}
              </div>
              {loading && !profileMode && <p role="status">Cargando publicaciones…</p>}
              {feedError && <div className="space-y-2 text-center">
                <p role="alert" className="text-red-300">No se pudo cargar el muro.</p>
                {mode === "wall" && <button type="button" className={button} disabled={loading || sending} onClick={() => void load()}>Reintentar</button>}
              </div>}
              {!loading && !feedError && !posts.length && <p className="text-white/70">Todavía no hay publicaciones activas.</p>}
              {posts.map(post => <Post key={post.id} post={post} supabase={supabase} />)}
              {cursor && <button type="button" className={button} disabled={loading || sending} onClick={() => load(cursor)}>Ver más</button>}
            </section>}
          </>
        )}
      </div>
    </div>
  );
}
