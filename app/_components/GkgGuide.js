"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePathname } from "next/navigation";
import { GkgCloseIcon } from "./GkgIcons";

const topics = [
  { label: "Crear una publicación", href: "/muro#publicar", words: "publicar publica publico publicacion post escribir compartir spoiler", answer: "En el muro, toca «Escribe una publicación…» para abrir el editor." },
  { label: "Explorar el muro", href: "/muro", words: "muro tendencia tendencias recientes publicaciones", answer: "En el muro puedes explorar Tendencias o ver las publicaciones más recientes." },
  { label: "Ver la tienda", href: "/tienda", words: "tienda comprar precio precios pavos vbucks skin skins lote lotes", answer: "En la tienda puedes ver los artículos de Fortnite y sus precios de referencia." },
  { label: "Buscar jugadores", href: "/perfil?tab=Comunidad", words: "comunidad jugador jugadores seguir seguidores amigos personas", answer: "En Comunidad puedes encontrar jugadores y abrir sus perfiles públicos." },
  { label: "Ver sorteos", href: "/perfil?tab=Sorteos", words: "sorteo sorteos participar participacion boleto boletos", answer: "En Sorteos puedes consultar los disponibles y cómo participar." },
  { label: "Ver mis premios", href: "/perfil?tab=Premios", words: "premio premios reclamar recompensa recompensas", answer: "En Premios puedes revisar lo que has ganado." },
  { label: "Ver noticias", href: "/noticias", words: "noticia noticias novedades actualizacion actualizaciones", answer: "En Noticias puedes consultar las novedades de Fortnite." },
  { label: "Abrir mi perfil", href: "/perfil", words: "perfil cuenta avatar editar", answer: "En tu perfil puedes revisar tu actividad y personalizar tu cuenta." },
  { label: "Abrir configuración", href: "/perfil?tab=Configuraci%C3%B3n", words: "configuracion privacidad ajustes contraseña contrasena", answer: "En Configuración puedes revisar los ajustes de tu cuenta." },
  { label: "Iniciar sesión", href: "/login", words: "login iniciar sesion entrar ingresar", answer: "Puedes entrar a tu cuenta desde la página de inicio de sesión." },
  { label: "Abrir inicio", href: "/", words: "inicio portada principal", answer: "En Inicio encuentras los accesos principales de Ganker Games." },
  { label: "Ver PaVos", href: "/vbucks", words: "vbucks pavos", answer: "Aquí puedes consultar la sección dedicada a los PaVos." },
  { label: "Abrir Salvar el Mundo", href: "/stw", words: "stw salvar salva mundo", answer: "Aquí está la sección de Salvar el Mundo." },
  { label: "Ver Espíritus", href: "/espiritus", words: "espiritus espiritu", answer: "Explora la sección de Espíritus GKG." },
  { label: "Aviso de privacidad", href: "/aviso-de-privacidad", words: "aviso privacidad datos personales", answer: "Aquí puedes revisar el aviso de privacidad." },
  { label: "Términos de uso", href: "/terminos-de-uso", words: "terminos condiciones uso", answer: "Aquí puedes consultar los términos de uso de la página." },
  { label: "Aviso legal", href: "/aviso-legal", words: "aviso legal", answer: "Aquí está el aviso legal de Ganker Games." },
  { label: "Política de cookies", href: "/politica-de-cookies", words: "politica cookies", answer: "Aquí puedes consultar cómo se usan las cookies." },
  { label: "Recuperar acceso", href: "/olvide-contrasena", words: "olvide olvido recuperar restablecer contrasena", answer: "En esta sección puedes iniciar la recuperación de tu contraseña." },
];

const missionsTopic = { label: "Ver misiones", href: "/perfil?tab=Misiones", words: "mision misiones xp tareas diaria diarias", answer: "Revisa tus misiones. Una de ellas es hacerle una pregunta a Ganki cada día." };
topics.push(missionsTopic);
const thoughts = [
  "¡Hola! Soy Ganki 💚 ¿Cómo estás?",
  "¿Ya viste qué está en tendencia en el muro? 👀",
  "¡Qué gusto verte! Date una vuelta por la tienda 🎮",
  "¿Buscas con quién jugar? Pásate por Comunidad 🤝",
  "¡Suerte, gamer! Checa los sorteos disponibles 🍀",
];
const filler = new Set("hola ganki oye disculpa por favor gracias como donde en a al de del el la los las un una mi mis me se para que cual cuales puedo podria puedes quiero quisiera veo ver busco buscar abrir consultar encontrar hacer saber hay hoy esta estan son tengo y ganker games gkg fortnite checar revisar mostrar muestras ensenas ayudas llegar ir cambiar".split(" "));
const greetings = new Set(["hola", "hola ganki", "como estas", "hola como estas", "buenos dias", "buenas tardes", "buenas noches", "que tal"]);
const fallback = "Solo puedo ayudarte con Ganker Games. Te dejo algunas ideas para explorar 💚";
const size = 56;
const storageKey = "gkg-ganki-position";
const nicknameKey = "gkg-ganki-apodo";
const nicknames = ["Explorador", "Nube", "Cometa", "Pixel", "Estrella", "Rayo", "Guardián", "Gamer"];
const cartTopic = { href: "/tienda", label: "Ir a la tienda", answer: "Abre el artículo que quieras y toca «Agregar al carrito». Antes de continuar, abre el carrito y revisa los artículos y las cantidades. Yo no hago compras." };
const wallTopic = topics[1];
const normalize = (value) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const skinKey = (value) => normalize(value).replace(/[^a-z0-9]+/g, " ").trim();

const shopKinds = {
  skin: /outfit|atuendo|skin|traje|character/,
  emote: /emote|gesto|baile|dance/,
  carro: /vehicle|vehiculo|carro|coche|car body|carroceria|automovil|sports car/,
  lote: /bundle|lote|pack|paquete/,
  pico: /pickaxe|pico|harvesting tool/,
  mochila: /back bling|backpack|mochila|accesorio mochilero/,
};
const shopAliases = { skins:"skin", atuendo:"skin", atuendos:"skin", emotes:"emote", gesto:"emote", gestos:"emote", baile:"emote", bailes:"emote", carros:"carro", coche:"carro", coches:"carro", vehiculo:"carro", vehiculos:"carro", lotes:"lote", pack:"lote", picos:"pico", mochilas:"mochila" };
const skipShopWords = new Set(["de", "del", "la", "el", "los", "las", "the", "of", "and", "y"]);

function nearWord(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length >= b.length) i++;
    if (b.length >= a.length) j++;
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

function findShopItems(payload, query, kind) {
  const key = skinKey(query);
  const terms = key.split(" ").filter((word) => word.length > 1 && !skipShopWords.has(word));
  const entries = [payload?.items, payload?.shop, payload?.data?.items, payload?.data?.shop, payload].find(Array.isArray) || [];
  const matches = new Map();
  for (const entry of entries) {
    const namesOf = (item) => [item?.nameLocalized, item?.nameEnglish, item?.name?.es, item?.name?.en, item?.name, item?.displayName]
      .filter((name) => typeof name === "string" && name.trim() && name.length <= 120);
    const names = namesOf(entry);
    if (!names.length) continue;
    const included = [entry.includedItems, entry.grants].find(Array.isArray) || [];
    const typesOf = (item) => [item?.typeEnglish, item?.typeLocalized, item?.type?.id, item?.type?.name, item?.type, item?.backendType].filter((type) => typeof type === "string").map(skinKey);
    const category = shopKinds[kind];
    const eligible = !category || typesOf(entry).some((type) => category.test(type)) || (kind === "lote" && entry.isBundle === true);
    const searchNames = [...(eligible ? names : []), ...included.filter((item) => !category || eligible || typesOf(item).some((type) => category.test(type))).flatMap(namesOf)];
    if (!searchNames.length) continue;
    let score = key ? 0 : 1;
    for (const label of searchNames) {
      const name = skinKey(label);
      const words = name.split(" ");
      const overlap = terms.filter((term) => words.includes(term)).length;
      const similar = terms.filter((term) => words.some((word) => nearWord(term, word))).length;
      score = Math.max(score, key && key === name ? 120 : key && ` ${name} `.includes(` ${key} `) ? 100 :
        overlap || similar ? 10 + overlap * 8 + similar : 0);
    }
    if (!score) continue;
    const name = names[0];
    const candidate = { score, label: name, href: `/tienda#ganki-skin=${encodeURIComponent(name)}`, answer: "Oferta del catálogo actual." };
    if (!matches.has(name) || matches.get(name).score < score) matches.set(name, candidate);
  }
  const ranked = [...matches.values()].sort((a, b) => b.score - a.score);
  const exact = ranked.filter((item) => item.score >= 100);
  return { similar: Boolean(key && !exact.length), picks: (exact.length ? exact : ranked).slice(0, 4) };
}

function guideCommand(question) {
  const phrase = normalize(question).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^(?:(?:hola |oye )?ganki )/, "").replace(/ por favor$/, "");
  if (/^(?:olvida|borra|quita) mi apodo$/.test(phrase)) return { kind: "forget" };
  const skin = /^(?:buscame|busca|buscar|encuentra|muestrame) (?:(?:esta|la|una) )?(?:skin|atuendo)(?: (.+))?$/.exec(phrase);
  if (skin) return { kind: "skin", value: skin[1] };
  if (/^(?:que me (?:puedes )?mostrar|que puedes mostrarme|que me recomiendas|que puedes hacer)$/.test(phrase)) return { kind: "suggest" };
  if (/^(?:apodo|mi apodo|(?:quiero )?cambiar mi apodo|(?:ponme|elige) un apodo)$/.test(phrase)) return { kind: "nickname" };
  const nickname = /^(?:llamame|mi apodo es) (.+)$/.exec(phrase);
  if (nickname) return { kind: "nickname", value: nicknames.find((name) => normalize(name) === nickname[1]) };
  if (/^(?:chisme|chismes|tendencias|lo mas popular|que hay en el muro|que me recomiendas del muro|(?:cuentame|dime|muestrame|ensename) (?:(?:un|el|los) )?(?:chismes?|lo mas popular|(?:las )?publicaciones populares)(?: del muro)?)$/.test(phrase)) return { kind: "trends" };
  if (/^(?:carrito|(?:(?:me )?ayudas a |ayudame a |quiero |como )?(?:armar|arm[oae]|hacer|hago|preparar|revisar|reviso|ver|veo|abrir) (?:(?:mi|el|un) )?carrito(?: de (?:la tienda|compras))?)$/.test(phrase)) return { kind: "cart" };
  const destination = /^(?:llevame|mandame|abre|abreme|vamos|quiero ir)(?: a| al)? (.+)$/.exec(phrase);
  if (destination) return { kind: "navigate", destination: destination[1] };
  const search = /^(?:(?:me puedes|puedes) )?(?:buscame|busca|buscar|encuentra|muestrame|ensename|quiero ver)(?: (.+))?$/.exec(phrase);
  if (search) {
    const terms = (search[1] || "").replace(/^(?:(?:esta|este|la|el|las|los|un|una|unos|unas) )/, "").split(" ");
    const kind = shopAliases[terms[0]] || terms[0];
    return { kind: "catalog", category: Object.hasOwn(shopKinds, kind) ? kind : null,
      value: (Object.hasOwn(shopKinds, kind) || /^(?:objeto|objetos|articulo|articulos|producto|productos)$/.test(terms[0]) ? terms.slice(1).join(" ") : terms.join(" ")).replace(/^de /, "") };
  }
  return null;
}

function buildWallPicks(rows) {
  return (Array.isArray(rows) ? rows : [])
    .filter((post) => post?.spoiler === false && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(post.id)
      && Date.parse(post.expires_at) > Date.now())
    .slice(0, 3).map((post, index) => ({
      href: `/muro?post=${post.id}`,
      label: `Ver publicación ${index + 1}`,
      answer: `En tendencias: ${Number(post.likes) || 0} Me interesa · ${Number(post.comments) || 0} comentarios · ${Number(post.shares) || 0} compartidas.`,
    }));
}

const followUps = /^(?:y )?(?:donde (?:esta|entro|voy|lo veo)|como (?:le hago|funciona|empiezo|llego|entro)|(?:llevame|mandame|abrelo|vamos)(?: (?:ahi|alla|a esa seccion))?|(?:pasame|dame|manda)(?:me)? (?:el )?(?:enlace|link))$/;

function interpret(question, previous) {
  const words = question.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").match(/[a-z0-9]+/g) || [];
  const phrase = words.join(" ");
  if (greetings.has(phrase)) {
    return { message: "¡Hola! Todo bien por acá 🎮 ¿Te ayudo a encontrar algo en Ganker Games?", topics: [] };
  }
  if (/^(?:muchas )?gracias(?: ganki)?$/.test(phrase)) return { message: "¡De nada! Aquí ando si necesitas otra cosa 💚", topics: [], keepContext: true };
  if (/^(?:y )?(?:que (?:sabes hacer|puedes hacer|puedo hacer(?: aqui)?)|quien eres)$/.test(phrase)) {
    return { message: "Soy Ganki, tu guía de Ganker Games. Puedo ayudarte a publicar, encontrar jugadores, explorar la tienda y revisar los sorteos.", topics: [] };
  }
  if (previous && followUps.test(phrase.replace(/ por favor$/, ""))) {
    return { message: "¡Claro! Aquí tienes el acceso directo. 👇", topics: [previous] };
  }
  const terms = words.filter((word) => !filler.has(word));
  const results = terms.length ? topics.filter((topic) => {
    const known = new Set(topic.words.split(" "));
    const context = {
      "/muro#publicar": ["muro", "foto", "imagen", "contenido", "subir", "subo", "ocultar", "marcar", "nuevo", "nueva"],
      "/perfil?tab=Comunidad": ["perfil", "gente", "jugar", "equipo", "conocer", "encontrar"],
      "/perfil?tab=Sorteos": ["participo", "entro", "disponibles", "activos", "inscribo"],
      "/tienda": ["cuanto", "cuesta", "cuestan", "articulos", "catalogo", "v", "bucks", "cuantos"],
      "/perfil?tab=Configuraci%C3%B3n": ["opciones"],
    }[topic.href] || [];
    return terms.some((term) => known.has(term)) && terms.every((term) => known.has(term) || context.includes(term));
  }) : [];
  return { message: results.length > 1 ? "Encontré estas opciones. Elige la que buscas 👇" : results.length ? "" : fallback, topics: results };
}

function clampPosition(x, y, width, height) {
  return {
    x: Math.max(8, Math.min(x, width - size - 8)),
    y: Math.max(Math.min(120, Math.max(8, height - size - 8)), Math.min(y, height - size - 8)),
  };
}

export default function GkgGuide() {
  const pathname = usePathname();
  if(pathname==="/ganker-island"||pathname?.startsWith("/ganker-island/"))return null;
  return <ActiveGkgGuide pathname={pathname}/>;
}

function ActiveGkgGuide({pathname}) {
  const [section, setSection] = useState("");
  const [dailyDone, setDailyDone] = useState(false);
  const [hint, setHint] = useState("");
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [dictating, setDictating] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState("");
  const [reply, setReply] = useState(null);
  const [nickname, setNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [position, setPosition] = useState(null);
  const [viewport, setViewport] = useState({ width: 0, height: 0 });
  const [dragging, setDragging] = useState(false);
  const input = useRef(null);
  const recognitionRef = useRef(null);
  const trigger = useRef(null);
  const drag = useRef(null);
  const suppressClick = useRef(false);
  const muteThoughts = useRef(false);
  const isOpen = useRef(false);
  const lastTopic = useRef(null);
  const interests = useRef(Object.create(null));
  const loadingTrends = useRef(false);
  const awaitingSkin = useRef(false);
  const missionRequest = useRef(false);
  const pendingDestination = useRef(null);

  useEffect(() => {
    function stopWhenHidden() {
      if (!document.hidden) return;
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      try { recognition?.abort(); } catch {}
      setDictating(false);
      setVoiceStatus("");
    }
    document.addEventListener("visibilitychange", stopWhenHidden);
    return () => {
      document.removeEventListener("visibilitychange", stopWhenHidden);
      const recognition = recognitionRef.current;
      recognitionRef.current = null;
      try { recognition?.abort(); } catch {}
    };
  }, []);

  function cancelDictation() {
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    try { recognition?.abort(); } catch {}
    setDictating(false);
    setVoiceStatus("");
  }

  function dictate() {
    const active = recognitionRef.current;
    if (active) {
      try { active.stop(); setVoiceStatus("Procesando el dictado…"); }
      catch { cancelDictation(); }
      return;
    }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (typeof Recognition !== "function") {
      setVoiceStatus("El dictado no está disponible en este navegador. Puedes seguir escribiendo.");
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.lang = "es-MX";
      recognition.continuous = false;
      recognition.interimResults = false;
      let gotText = false;
      let failed = false;
      recognition.onstart = () => {
        if (recognitionRef.current === recognition) setVoiceStatus("Escuchando… Toca el micrófono otra vez para terminar.");
      };
      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition) return;
        const parts = [];
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal && result[0]?.transcript) parts.push(result[0].transcript.trim());
        }
        const transcript = parts.join(" ").trim();
        if (!transcript) return;
        gotText = true;
        setQuestion((draft) => [draft.trim(), transcript].filter(Boolean).join(" ").slice(0, 180));
        setVoiceStatus("Revisa el texto y pulsa Enviar cuando esté listo.");
      };
      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition) return;
        failed = true;
        setVoiceStatus(event.error === "not-allowed" || event.error === "service-not-allowed"
          ? "No se concedió acceso al micrófono. Puedes seguir escribiendo."
          : event.error === "no-speech" ? "No escuché ninguna frase. Inténtalo de nuevo o escribe."
          : "No pude completar el dictado. Inténtalo de nuevo o escribe.");
      };
      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
        recognitionRef.current = null;
        setDictating(false);
        if (!failed && !gotText) setVoiceStatus("No recibí texto. Puedes volver a intentarlo o escribir.");
      };
      recognitionRef.current = recognition;
      setDictating(true);
      setVoiceStatus("Activando el micrófono…");
      recognition.start();
    } catch {
      cancelDictation();
      setVoiceStatus("No pude activar el micrófono. Puedes seguir escribiendo.");
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem(nicknameKey);
      if (nicknames.includes(saved)) setNickname(saved);
    } catch {}
  }, []);

  useEffect(() => {
    if ((!hint && !reply) || dragging || !trigger.current?.animate ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const animation = trigger.current.animate([
      { transform: "translateY(0) rotate(0)" },
      { transform: "translateY(-5px) rotate(-8deg)" },
      { transform: "translateY(-3px) rotate(7deg)" },
      { transform: "translateY(0) rotate(0)" },
    ], { duration: 500, easing: "ease-out" });
    return () => animation.cancel();
  }, [hint, reply, dragging]);

  function chooseNickname(value) {
    if (!nicknames.includes(value)) {
      setReply({ message: "Elige un apodo de esta lista. Así evitamos groserías y no hace falta compartir tu nombre real.", topics: [], chooseNickname: true });
      return;
    }
    setNickname(value);
    try { localStorage.setItem(nicknameKey, value); } catch {}
    setReply({ message: `¡Va, ${value}! Así te llamaré por aquí.`, topics: [] });
  }

  async function loadTrends() {
    if (loadingTrends.current) return;
    loadingTrends.current = true;
    pendingDestination.current = null;
    setBusy(true);
    setReply({ message: "Voy a ver qué está sonando en el muro… 👀", topics: [] });
    interests.current["/muro"] = (interests.current["/muro"] || 0) + 1;
    try {
      const supabase = createClient();
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session) {
        setReply({ message: "Inicia sesión para que pueda mostrarte las tendencias del muro.", topics: [topics.find((topic) => topic.href === "/login")] });
        return;
      }
      const { data, error } = await supabase.rpc("gkg_wall_trending_feed", {
        before_score: null, before_at: null, before_id: null, ranking_at: null,
      });
      if (error) throw error;
      const picks = buildWallPicks(data);
      setReply({ message: picks.length ? "¡Aquí va el chismecito gamer! Esto está generando interacción. No te cuento spoilers ni rumores sobre nadie." : "Por ahora no encontré publicaciones activas sin spoiler para recomendarte.", topics: picks.length ? picks : [wallTopic] });
      lastTopic.current = wallTopic;
    } catch {
      setReply({ message: "No pude consultar las tendencias ahora. Puedes abrir el muro para revisarlas.", topics: [wallTopic] });
    } finally {
      loadingTrends.current = false;
      setBusy(false);
    }
  }

  function propose(topic, message = "¿Quieres que te lleve?") {
    awaitingSkin.current = false;
    pendingDestination.current = topic;
    setReply({ message, topics: [topic], confirm: true });
  }

  async function lookupSkin(value, category = null) {
    const key = skinKey(value || "");
    if ((!category && key.length < 2) || key.length > 70 || value?.includes("@")) {
      awaitingSkin.current = true;
      setReply({ message: "¿Qué artículo buscas? Puedes escribir su nombre o decirme qué tipo de artículo quieres ver.", topics: [] });
      return;
    }
    awaitingSkin.current = false;
    setBusy(true);
    setReply({ message: "Estoy buscando en la tienda actual… 🔎", topics: [] });
    try {
      const response = await fetch("/api/shop?lang=es-419", { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error();
      const catalog = await response.json();
      const result = findShopItems(catalog, key, category);
      const alternatives = !result.picks.length && category ? findShopItems(catalog, "", category).picks : [];
      const picks = result.picks.length ? result.picks : alternatives;
      const lead = alternatives.length ? "No encontré ese nombre. Estas son otras ofertas de la misma categoría. " :
        result.similar && picks.length ? "No encontré una coincidencia exacta, pero hallé nombres parecidos. " : "";
      if (picks.length === 1) {
        lastTopic.current = picks[0];
        propose(picks[0], `${lead}Encontré «${picks[0].label}». ¿Quieres que te lleve a la oferta?`);
      } else {
        setReply({ message: picks.length ? `${lead}¿Cuál de estas ofertas quieres ver?` : "No encontré ese artículo ni nombres similares en la tienda actual. Puede que no esté en rotación. ¿Quieres explorar la tienda?", topics: picks.length ? picks : [topics[2]] });
      }
    } catch {
      setReply({ message: "No pude consultar el catálogo ahora. ¿Quieres que te lleve a la tienda?", topics: [topics[2]] });
    } finally {
      setBusy(false);
    }
  }

  function respond(value) {
    const phrase = skinKey(value);
    if (/^que (?:puedo hacer|hay) aqui$/.test(phrase) && contextTip) {
      pendingDestination.current = null;
      awaitingSkin.current = false;
      return setReply({ message: contextTip, topics: [] });
    }
    if (pendingDestination.current && /^(?:si|si llevame|adelante|vamos)$/.test(phrase)) {
      window.location.assign(pendingDestination.current.href);
      return;
    }
    if (/^(?:no|cancelar|cancela|no gracias)$/.test(phrase) && (pendingDestination.current || awaitingSkin.current)) {
      pendingDestination.current = null;
      awaitingSkin.current = false;
      return setReply({ message: "Está bien, nos quedamos aquí.", topics: [] });
    }
    pendingDestination.current = null;
    const command = guideCommand(value);
    if (command?.kind === "skin") return void lookupSkin(command.value, "skin");
    if (command?.kind === "catalog") return void lookupSkin(command.value, command.category);
    if (!command && awaitingSkin.current) return void lookupSkin(value);
    awaitingSkin.current = false;
    if (command?.kind === "suggest") {
      return setReply({ message: "Te puedo mostrar qué está sonando en el muro, ayudarte con tu carrito o llevarte a una sección. Estas son algunas ideas según lo que hemos platicado:", topics: [] });
    }
    if (command?.kind === "nickname") return chooseNickname(command.value);
    if (command?.kind === "forget") {
      try { localStorage.removeItem(nicknameKey); } catch {}
      setNickname("");
      return setReply({ message: "Listo, quité tu apodo de este navegador.", topics: [] });
    }
    if (command?.kind === "trends") return void loadTrends();
    if (command?.kind === "cart") {
      lastTopic.current = cartTopic;
      interests.current["/tienda"] = (interests.current["/tienda"] || 0) + 1;
      let count = 0;
      try {
        const items = JSON.parse(localStorage.getItem("gkg-cart"));
        if (Array.isArray(items)) count = items.reduce((sum, item) => {
          const qty = Number(item?.qty);
          return sum + (Number.isSafeInteger(qty) && qty > 0 && qty <= 999 ? qty : 0);
        }, 0);
      } catch {}
      return setReply({
        message: count ? `Tu carrito guardado aquí tiene ${count} ${count === 1 ? "unidad" : "unidades"} 🛒. Revísalo en la tienda para confirmar disponibilidad.` : "¡Vamos a armar tu carrito! 🛒 Te guío para que tú decidas qué agregar.",
        topics: [cartTopic],
      });
    }
    const direct = command?.kind === "navigate";
    const destination = command?.destination?.replace(/^(?:la seccion de |la |el |los |las )/, "");
    if (direct && /^(?:ahi|alla|esa seccion)$/.test(destination) && lastTopic.current) {
      return propose(lastTopic.current);
    }
    const next = interpret(direct ? destination : value, lastTopic.current);
    if (!next.keepContext) lastTopic.current = next.topics.length === 1 ? next.topics[0] : null;
    if (lastTopic.current && next.topics.length === 1) {
      const href = lastTopic.current.href;
      interests.current[href] = (interests.current[href] || 0) + 1;
      if (direct) return propose(lastTopic.current, `Encontré el acceso: ${lastTopic.current.label}. ¿Quieres que te lleve?`);
    }
    setReply(next);
  }

  useEffect(() => {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
    const sync = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      setViewport({ width, height });
      setPosition((current) => {
        const point = current ?? saved;
        return Number.isFinite(point?.x) && Number.isFinite(point?.y)
          ? clampPosition(point.x, point.y, width, height) : null;
      });
    };
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, []);

  useEffect(() => {
    const update = () => setSection(document.querySelector("[data-ganki-section]")?.dataset.gankiSection || new URLSearchParams(window.location.search).get("tab") || "");
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-ganki-section"] });
    return () => observer.disconnect();
  }, [pathname]);

  const contextTip = section === "Configuración" ? "Aquí puedes revisar y cambiar los ajustes de tu cuenta." :
    section === "Misiones" ? "Completa tu misión diaria: hazme una pregunta." :
    pathname === "/perfil" && (!section || section === "Perfil") ? "En tu perfil puedes consultar el muro y cambiar tu foto de portada." :
    pathname === "/muro" ? "Checa Tendencias o crea una publicación. También puedes marcarla como spoiler." :
    pathname === "/tienda" ? "Pídeme un emote, una skin, un carro o un lote. Lo busco aquí." :
    pathname === "/noticias" ? "Date una vuelta por las novedades de Fortnite." :
    section === "Comunidad" ? "En Comunidad puedes buscar jugadores y abrir sus perfiles." : "";
  const nextSuggestion = section === "Misiones" ? topics[1] : pathname === "/tienda" ? topics[1] : pathname === "/muro" ? topics[2] : missionsTopic;

  async function recordQuestion(value) {
    if (missionRequest.current || value.trim().length < 3) return;
    const command = guideCommand(value);
    if (!/[?¿]/.test(value) && !/^(?:que|como|donde|cuando|cual|quien|cuanto|por que|puedes)\b/.test(skinKey(value))) return;
    if (command && /^(?:nickname|forget|navigate)$/.test(command.kind)) return;
    missionRequest.current = true;
    try {
      const supabase = createClient();
      const { error, data } = await supabase.rpc("gkg_ganki_daily_question", { mark: true });
      if (!error && data === true) {
        setDailyDone(true);
        window.dispatchEvent(new Event("ganki-question-completed"));
      }
    } catch {} finally { missionRequest.current = false; }
  }

  useEffect(() => {
    let index = 0;
    let hide;
    function show() {
      if (muteThoughts.current || isOpen.current || drag.current?.moved || document.hidden) return;
      const choices = [contextTip, ...(!dailyDone ? ["¿Ya hiciste tu misión diaria? Hazme una pregunta."] : []), ...thoughts].filter(Boolean);
      setHint(choices[index++ % choices.length]);
      hide = window.setTimeout(() => setHint(""), 7000);
    }
    const first = window.setTimeout(show, 1300);
    const cycle = window.setInterval(show, 35000);
    return () => { window.clearTimeout(first); window.clearTimeout(hide); window.clearInterval(cycle); };
  }, [pathname, section, contextTip, dailyDone]);

  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    let active = true;
    async function checkDaily() {
      try {
        const { data, error } = await createClient().rpc("gkg_ganki_daily_question", { mark: false });
        if (active && !error) setDailyDone(data === true);
      } catch {}
    }
    void checkDaily();
    return () => { active = false; };
  }, [open]);

  function savePosition(point) {
    try { localStorage.setItem(storageKey, JSON.stringify(point)); } catch {}
  }

  function toggle() {
    setHint("");
    if (open) cancelDictation();
    if (open) pendingDestination.current = null;
    isOpen.current = !open;
    setOpen(!open);
  }

  function close(returnFocus = false) {
    cancelDictation();
    isOpen.current = false;
    pendingDestination.current = null;
    setOpen(false);
    if (returnFocus) trigger.current?.focus();
  }

  function beginDrag(event) {
    if (!event.isPrimary || event.button !== 0) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    suppressClick.current = false;
    drag.current = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: bounds.left, y: bounds.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const item = drag.current;
    if (!item || item.id !== event.pointerId) return;
    const dx = event.clientX - item.startX;
    const dy = event.clientY - item.startY;
    if (!item.moved && Math.hypot(dx, dy) < 7) return;
    if (!item.moved && recognitionRef.current) cancelDictation();
    item.moved = true;
    item.point = clampPosition(item.x + dx, item.y + dy, window.innerWidth, window.innerHeight);
    setHint("");
    setDragging(true);
    setPosition(item.point);
  }

  function endDrag(event) {
    const item = drag.current;
    if (!item || item.id !== event.pointerId) return;
    drag.current = null;
    if (item.moved) {
      suppressClick.current = true;
      setDragging(false);
      savePosition(item.point);
    }
  }

  function moveWithKeys(event) {
    const offset = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[event.key];
    if (!offset) return;
    event.preventDefault();
    const bounds = event.currentTarget.getBoundingClientRect();
    const point = clampPosition(bounds.left + offset[0], bounds.top + offset[1], window.innerWidth, window.innerHeight);
    setPosition(point);
    savePosition(point);
  }

  const suggestions = [topics[0], topics[2], topics[3], topics[4], wallTopic, ...topics.slice(5)]
    .sort((a, b) => (interests.current[b.href] || 0) - (interests.current[a.href] || 0)).slice(0, 4);
  const below = position && position.y < viewport.height / 2;
  const panelWidth = Math.min(open ? 368 : 288, Math.max(0, viewport.width - 24));
  const panelLeft = position ? Math.min(position.x, Math.max(12, viewport.width - panelWidth - 12)) - position.x : 0;
  const panelStyle = {
    left: panelLeft,
    top: below ? size + 14 : undefined,
    bottom: below ? undefined : size + 14,
    maxHeight: position ? Math.max(0, (below ? viewport.height - position.y - size : position.y) - 24) : undefined,
  };
  const thoughtWidth = 156;
  const bubbleX = position?.x ?? 12;
  const thoughtLeft = Math.max(8, Math.min(bubbleX + size / 2 - thoughtWidth / 2,
    (viewport.width || thoughtWidth + 16) - thoughtWidth - 8)) - bubbleX;
  return (
    <aside aria-label="Ganki, guía de Ganker Games"
      className="ganki-guide pointer-events-none fixed z-[75] h-14 w-14 text-white"
      style={position ? { left: position.x, top: position.y } : { left: 12, bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}>
      <style jsx global>{`
        .ganki-guide { --ganki-panel:#102218; --ganki-edge:#3d986b; --ganki-accent:#a7f3d0; --ganki-fill:#6ee7b7; --ganki-ink:#102218; }
        html[data-gkg-season="november"] .ganki-guide { --ganki-panel:#291810; --ganki-edge:#b36c45; --ganki-accent:#ffd0ad; --ganki-fill:#ffac73; --ganki-ink:#291810; }
        html[data-gkg-season="christmas"] .ganki-guide { --ganki-panel:#101e35; --ganki-edge:#688fbd; --ganki-accent:#d3e6ff; --ganki-fill:#a7d0ff; --ganki-ink:#101e35; }
        html[data-gkg-season="newyear"] .ganki-guide { --ganki-panel:#211707; --ganki-edge:#b58a39; --ganki-accent:#ffe39b; --ganki-fill:#f0c34f; --ganki-ink:#211707; }
        .ganki-guide .ganki-surface { background:var(--ganki-panel); border-color:var(--ganki-edge); }
        .ganki-guide .ganki-text { color:var(--ganki-accent); }
        .ganki-guide .ganki-send { background:var(--ganki-fill); color:var(--ganki-ink); }
        .ganki-guide .ganki-launch { border-color:var(--ganki-fill); box-shadow:0 0 18px var(--ganki-edge); outline-color:var(--ganki-accent); }
        @media (prefers-reduced-motion:no-preference) {
          .ganki-guide .ganki-dialog { animation:ganki-enter .22s ease-out both; }
          .ganki-guide .ganki-thought { animation:ganki-enter .18s ease-out both; }
        }
        @keyframes ganki-enter {
          from { opacity:0; transform:translateY(6px) scale(.96); }
          to { opacity:1; transform:translateY(0) scale(1); }
        }
      `}</style>
      {hint && !open && !dragging && (
        <>
        <span aria-hidden="true" className="ganki-surface absolute -top-2 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full border" />
        <span aria-hidden="true" className="ganki-surface absolute -top-4 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full border" />
        <div style={{ left: thoughtLeft, width: thoughtWidth }} className="ganki-thought ganki-surface ganki-text pointer-events-auto absolute bottom-[76px] rounded-[1.25rem] border text-[11px] leading-tight shadow-xl">
          <button type="button" onClick={toggle} className="block w-full px-5 py-2 text-center font-semibold">{hint}</button>
          <button type="button" aria-label="Dejar de mostrar pensamientos en esta página" className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full hover:bg-white/10" onClick={() => { muteThoughts.current = true; setHint(""); }}><GkgCloseIcon size={17}/></button>
        </div>
        </>
      )}
      {open && !dragging && (
        <section id="gkg-guide-panel" aria-labelledby="gkg-guide-title"
          style={panelStyle}
          onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); close(true); } }}
          className="ganki-dialog pointer-events-auto absolute max-h-[min(28rem,calc(100dvh-6rem))] w-[min(23rem,calc(100vw-1.5rem))] overflow-auto rounded-2xl border ganki-surface p-4 shadow-2xl">
          <header className="flex items-center justify-between gap-2">
            <h2 id="gkg-guide-title" className="font-black ganki-text">Ganki · Guía GKG</h2>
            <button type="button" aria-label="Cerrar guía" onClick={() => close(true)} className="rounded-lg p-1 hover:bg-white/10"><GkgCloseIcon size={28}/></button>
          </header>
          <p className="mt-1 text-sm text-white/80">Prueba con «Llévame a sorteos», «Ayúdame a armar mi carrito» o «Cuéntame el chisme del muro».</p>
          <form className="mt-3 flex gap-2" onSubmit={(event) => {
            event.preventDefault();
            if (question.trim() && !busy && !recognitionRef.current) {
              respond(question);
              void recordQuestion(question);
              setQuestion("");
              setVoiceStatus("");
            }
          }}>
            <input ref={input} aria-label="Pregunta sobre Ganker Games" maxLength={180}
              value={question} onChange={(event) => setQuestion(event.target.value)}
              placeholder="Escribe tu pregunta…"
              className="min-w-0 flex-1 rounded-lg border border-white/25 bg-black/25 px-2 py-2 text-base" />
            <button type="button" onClick={dictate} disabled={busy} aria-pressed={dictating}
              aria-label={dictating ? "Terminar dictado" : "Dictar con micrófono"}
              title={dictating ? "Terminar dictado" : "Dictar con micrófono"}
              className={`rounded-lg border border-[var(--ganki-edge)] px-2.5 text-lg disabled:opacity-60 ${dictating ? "ganki-send" : "ganki-text"}`}>
              <span aria-hidden="true">🎙️</span>
            </button>
            <button type="submit" disabled={busy || dictating} className="rounded-lg ganki-send px-3 text-sm font-black disabled:opacity-60">Enviar</button>
          </form>
          <p className="mt-2 text-xs text-white/70">El navegador puede procesar tu voz en línea. Ganki no guarda el audio ni el dictado.</p>
          {voiceStatus && <p role="status" className="mt-1 text-xs ganki-text">{voiceStatus}</p>}
          <div aria-live="polite" className="mt-3 space-y-2 rounded-xl border border-white/15 bg-black/20 p-3 text-sm">
            <p className="ganki-text text-xs font-black">Ganki</p>
            {reply?.message && <p>{reply.message}</p>}
            {reply?.topics.length ? reply.topics.map((topic) => (
              <div key={topic.href}>
                <p className="text-white/80">{topic.answer}</p>
                {reply.confirm ? <div className="flex flex-wrap gap-3">
                  <a href={topic.href} onClick={() => close()} className="inline-block py-1 font-bold ganki-text underline">Sí, llévame →</a>
                  <button type="button" onClick={() => { pendingDestination.current = null; setReply({ message: "Está bien, nos quedamos aquí.", topics: [] }); }} className="py-1 underline">Ahora no</button>
                </div> : <button type="button" onClick={() => propose(topic, `${topic.label}. ¿Quieres que te lleve?`)} className="py-1 text-left font-bold ganki-text underline">{topic.label} →</button>}
              </div>
            )) : <>
              {!reply && <p>¡Hola{nickname ? `, ${nickname}` : ""}! Cuéntame qué buscas y te ayudo a encontrarlo.</p>}
              {reply?.chooseNickname && <div className="flex flex-wrap gap-2">
                {nicknames.map((name) => <button key={name} type="button" onClick={() => chooseNickname(name)} className="rounded-lg border border-[var(--ganki-edge)] px-2 py-1 ganki-text">{name}</button>)}
              </div>}
              <div className="flex flex-wrap gap-2">
                {suggestions.map((topic) => <button type="button" key={topic.href} onClick={() => propose(topic, `${topic.label}. ¿Quieres que te lleve?`)}
                  className="rounded-lg border border-[var(--ganki-edge)] px-2 py-1 font-bold ganki-text">{topic.label}</button>)}
              </div>
            </>}
          </div>
          {dailyDone && <p role="status" className="mt-2 text-xs ganki-text">✓ Pregunta diaria registrada.</p>}
          <p className="mt-2 text-xs text-white/80">También puedes <button type="button" disabled={busy} className="ganki-text underline" onClick={() => propose(nextSuggestion, `${nextSuggestion.label}. ¿Quieres que te lleve?`)}>{nextSuggestion.label.toLowerCase()}</button>.</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs">
            <button type="button" disabled={busy} onClick={loadTrends} className="ganki-text underline disabled:opacity-60">Chismecito del muro</button>
            <button type="button" disabled={busy} onClick={() => respond("carrito")} className="ganki-text underline">Ayuda con mi carrito</button>
            <button type="button" disabled={busy} onClick={() => chooseNickname()} className="ganki-text underline">Elegir apodo</button>
            {nickname && <button type="button" disabled={busy} onClick={() => respond("olvida mi apodo")} className="ganki-text underline">Olvidar apodo</button>}
          </div>
        </section>
      )}
      <button ref={trigger} type="button" aria-label={open ? "Cerrar Ganki" : "Abrir Ganki"}
        title="Ganki · Arrástrame o usa las flechas para moverme"
        aria-expanded={open} aria-controls={open && !dragging ? "gkg-guide-panel" : undefined}
        onPointerDown={beginDrag} onPointerMove={moveDrag} onPointerUp={endDrag} onPointerCancel={endDrag}
        onLostPointerCapture={endDrag} onKeyDown={moveWithKeys}
        onClick={(event) => { if (event.detail !== 0 && suppressClick.current) { suppressClick.current = false; return; } toggle(); }}
        className="pointer-events-auto grid h-14 w-14 touch-none cursor-grab select-none place-items-center overflow-hidden rounded-full border-2 ganki-surface ganki-launch active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2">
        <img src="/gankergames-header-logo.png" width="42" height="42" alt="" draggable={false} className="pointer-events-none h-10 w-10 object-contain" />
      </button>
    </aside>
  );
}
