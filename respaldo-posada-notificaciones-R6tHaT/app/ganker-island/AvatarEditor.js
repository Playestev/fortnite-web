import { memo, useEffect, useId, useRef, useState } from "react";
import KnightAvatar from "./KnightAvatar";
import CharacterOrbit from "./CharacterOrbit";
import SavedOutfits from "./SavedOutfits";
import WardrobeColor from "./WardrobeColor";
import { makeupStyles, lipStyles, lashStyles } from "./faceStyles.mjs";
import { earringStyles, earringSides } from "./earrings.mjs";
import { accessoryDefaultColor, accessoryGroups, hairTiePositions } from "./accessories.mjs";
import { fashionCatalog, fashionColorFields, fashionFields, fashionItem, footwearGroup, mensLooks, shoeGroups, womensLooks } from "./fashionCatalog.mjs";
import { equipOutfit } from "./savedOutfits.mjs";
import { applyHolidayLook,holidayColorFields,holidayLook,holidayLooks } from "./holidayWardrobe.mjs";
import { createGalleryBudget } from "./galleryBudget.mjs";
import { islandText } from "./islandSettings.mjs";
import { wardrobeLabel } from "./wardrobeLanguage.mjs";
import { cleanWardrobe, defaultWardrobe, faceOptions, haircutOptions, hairTones, wardrobeOptions } from "./wardrobe.mjs";
import styles from "./island.module.css";

const enqueueThumbnail=createGalleryBudget(task=>requestAnimationFrame(task));
const watchList=new WeakMap();
let thumbnailObserver;
const GalleryAvatar=memo(function GalleryAvatar({look,yaw,detail}){
  const holder=useRef(null);
  const [visible,setVisible]=useState(false);
  useEffect(()=>{
    const element=holder.current;
    if(!element)return;
    let cancel;
    const request=()=>{cancel=enqueueThumbnail(()=>setVisible(true));};
    if(typeof IntersectionObserver==="undefined")request();
    else{
      thumbnailObserver??=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(!entry.isIntersecting)continue;
          const start=watchList.get(entry.target);
          thumbnailObserver.unobserve(entry.target);watchList.delete(entry.target);start?.();
        }
      },{rootMargin:"84px"});
      watchList.set(element,request);thumbnailObserver.observe(element);
    }
    return ()=>{cancel?.();thumbnailObserver?.unobserve(element);watchList.delete(element);};
  },[]);
  return <span ref={holder} className={styles.galleryPreviewSlot} aria-hidden="true">
    {visible?<KnightAvatar look={look} yaw={yaw} detail={detail} preview thumbnail centerPreview/>:null}
  </span>;
},(prev,next)=>{
  const keys=Object.keys(prev.look);
  return prev.yaw===next.yaw&&prev.detail===next.detail&&keys.length===Object.keys(next.look).length&&
    keys.every(key=>prev.look[key]===next.look[key]);
});

export default function AvatarEditor({look,accountId,language="es",save,close}){
  const t=islandText(language),labelOf=(value)=>wardrobeLabel(language,value);
  const [draft,setDraft]=useState(()=>cleanWardrobe(look));
  const [galleryDraft,setGalleryDraft]=useState(draft);
  const [opened,setOpened]=useState(null);
  useEffect(()=>{
    if(!opened)return;
    const id=setTimeout(()=>setGalleryDraft(draft),180);
    return ()=>clearTimeout(id);
  },[draft,opened]);
  // Update the avatar immediately; keep the galleries off the color-drag path.
  const galleryLook=galleryDraft.body===draft.body?galleryDraft:draft;
  const [hairTop,hairBottom,twoTone]=hairTones(draft);
  const id=useId();
  const [editorTab,setEditorTab]=useState("wardrobe");
  const [hairView,setHairView]=useState(.43);
  const [beardView,setBeardView]=useState(0);
  const [neckView,setNeckView]=useState(.08);
  const [outfitTab,setOutfitTab]=useState("looks");
  const [womenFilter,setWomenFilter]=useState("Romántico");
  const [shoeFilter,setShoeFilter]=useState(()=>{
    const picked=fashionItem("fx",draft.cf,draft.body);
    return picked?footwearGroup(picked):shoeGroups[0];
  });
  const [accessoryKey,setAccessoryKey]=useState("nk");
  const [activeColor,setActiveColor]=useState(null);
  const [resetting,setResetting]=useState(false);
  const [beforeReset,setBeforeReset]=useState(null);
  const pickerTrigger=useRef(null),pickerClose=useRef(null),lastCategory=useRef(null);
  const paletteScroll=useRef(null);
  useEffect(()=>{if(paletteScroll.current)paletteScroll.current.scrollTop=0;},[editorTab]);
  useEffect(()=>{
    if(!opened)return;
    const frame=requestAnimationFrame(()=>pickerClose.current?.focus({preventScroll:true}));
    return ()=>cancelAnimationFrame(frame);
  },[opened]);
  const update=(key,value)=>setDraft((prev)=>prev[key]===value?prev:cleanWardrobe({
    ...prev,...(key==="body"?{hs:0,holiday:undefined}:{}),[key]:value,
  }));
  const basicFields={t:"tx",p:"px",f:"fx"};
  const withBasic=(look,key,value)=>{
    const slot=basicFields[key];
    return {...look,[key]:value,...(slot?{[slot]:undefined,[fashionFields[slot]]:undefined}:{})};
  };
  const paletteControl=(key,props)=><WardrobeColor key={key} {...props} language={language} label={labelOf(props.label)} expanded={activeColor===key}
    onToggle={()=>setActiveColor(prev=>prev===key?null:key)}/>;
  const color=(key,label,fallback)=>paletteControl(key,{
    label,value:draft[key]??fallback,onChange:value=>update(key,value),
    onReset:fallback&&draft[key]?()=>update(key,undefined):undefined,
    palette:key==="sk"?"skin":key==="mc"||key==="lc"?"face":key==="jc"||key==="ec"?"metal":"fabric",
  });
  const hairColor=(part,value)=>setDraft(prev=>{
    const [top,bottom,split]=hairTones(prev);
    return cleanWardrobe({...prev,hc:part==="top"?(split?value+"/"+bottom:value):top+"/"+value});
  });
  const cards=(key,items,detail,group="Estilos disponibles",previewAngle)=>{
    const facial=key==="b"||key==="m";
    const isAccessory=accessoryGroups.some(g=>g.key===key);
    return <div className={styles.optionGrid} role="group" aria-label={labelOf(group)}>
      {items.map((label,i)=>{
        const value=key==="body"?i+1:i;
        const slot=basicFields[key],picked=(draft[key]??0)===value&&(!slot||(!draft[slot]&&!draft[fashionFields[slot]]));
        const wristTie=key==="hd"&&value===6&&!hairTiePositions(draft.body,draft.hs).length;
        return <button key={value} type="button" className={styles.optionCard} aria-pressed={picked} title={labelOf(label)}
          onClick={()=>{if(slot)setDraft(prev=>cleanWardrobe(withBasic(prev,key,value)));else update(key,value);if(key==="body"&&!draft.body)setOpened("height");}}>
          <div className={`${styles.optionThumbnail} ${key==="hs"||key==="ls"||key==="er"||facial||isAccessory?styles.hairThumbnail:""}`}>
            <GalleryAvatar look={{...withBasic(galleryLook,key,value),...(key==="body"&&value!==draft.body?{hs:0}:{}),
              ...(key==="er"?{es:draft.es}:{})}}
              yaw={wristTie?-.28:key==="bg"&&value>=5?2.78:key==="hd"&&value===6?2.69:
                previewAngle??(facial?beardView:key==="hs"?hairView:key==="ls"?0:key==="er"?(draft.es===1?.62:-.62):.12)}
              detail={wristTie?"wristLeft":detail} preview/>
          </div>
          <span className={styles.optionLabel}>{labelOf(label)}</span>
        </button>;
      })}
    </div>;
  };
  const collection=(slot,detail,label,filter=()=>true)=><div className={styles.optionGrid} role="group" aria-label={label}>
    {fashionCatalog[slot].filter(item=>filter(item)&&fashionItem(slot,item.id,draft.body)).map(item=>{
      const field=fashionFields[slot];
      return <button key={item.id} type="button" className={styles.optionCard} aria-pressed={draft[field]===item.id} title={labelOf(item.label)}
        onClick={()=>update(field,item.id)}>
        <div className={`${styles.optionThumbnail} ${styles.hairThumbnail}`}>
          <GalleryAvatar look={{...galleryLook,[field]:item.id}} yaw={slot==="fx"?.76:.16} detail={detail} preview/>
        </div>
        <span className={styles.optionLabel}>{labelOf(item.label)}</span>
      </button>;
    })}
  </div>;
  const selection=(slot,key)=>fashionItem(slot,draft[fashionFields[slot]],draft.body)?.label??
    (draft[slot]?"Diseño anterior":wardrobeOptions[key][draft[key]]);
  const winter=holidayLook(draft.body,draft.holiday);
  const winterLooks=holidayLooks(draft.body);
  const winterLabel=item=>language==="en"?item.english:item.label;
  const activeWinterName=winter?winterLabel(winter):t(`${winterLooks.length} conjuntos`,`${winterLooks.length} outfits`);
  const outfitColors=(slot,label)=>{
    if(winter){
      const field=holidayColorFields[slot],key=winter.garments[slot];
      return paletteControl(field,{label,value:draft[field]??key.base,
        onChange:value=>update(field,value),onReset:draft[field]?()=>update(field,undefined):undefined});
    }
    const [key,bit]=fashionColorFields[slot],item=fashionItem(slot,draft[fashionFields[slot]],draft.body);
    if(!item)return !draft[slot]&&color(key,label);
    return paletteControl(key,{label,value:draft.cm&bit?draft[key]:item.base,
      onChange:value=>setDraft(prev=>cleanWardrobe({...prev,[key]:value,cm:(prev.cm??0)|bit})),
      onReset:draft.cm&bit?()=>setDraft(prev=>cleanWardrobe({...prev,cm:(prev.cm??0)&~bit})):undefined,
    });
  };
  const completeLook=(look,ct,cp,cf)=>({...look,ct,cp,cf,tx:undefined,px:undefined,fx:undefined,cm:0});
  const categories=(label,choices,current,set)=><div className={styles.hairView} role="group" aria-label={label}>
    {choices.map(([id,title])=><button type="button" key={id} aria-pressed={current===id} onClick={()=>set(id)}>{labelOf(title)}</button>)}
  </div>;
  const outfits=draft.body===2?womensLooks.filter(([, , , , group])=>group===womenFilter):mensLooks;
  const activeAccessory=accessoryGroups.find(g=>g.key===accessoryKey)??accessoryGroups[0];
  const activeCount=accessoryGroups.filter(g=>draft[g.key]).length;
  const paletteGroups=[
    ["cabello","Piel y cabello",<>
      {color("sk","Piel")}
      {paletteControl("hc",{label:"Cabello",value:hairTop,palette:"hair",onChange:value=>hairColor("top",value)})}
      {twoTone&&paletteControl("hairBottom",{label:"Puntas",value:hairBottom,palette:"hair",onChange:value=>hairColor("bottom",value)})}
      <label className={styles.paletteCheck}>
        <input type="checkbox" checked={twoTone} onChange={e=>update("hc",e.target.checked?hairTop+"/"+hairTop:hairTop)}/>
        {t("Dos tonos de cabello","Two-tone hair")}
      </label>
    </>],
    ["ropa","Ropa",<>
      {outfitColors("tx","Prenda superior")}
      {outfitColors("px","Prenda inferior")}
      {(draft.f!==0||winter)&&outfitColors("fx","Calzado")}
    </>],
  ];
  if(draft.mk||draft.lp||draft.bc)paletteGroups.push(["rostro","Rostro",<>
    {draft.mk&&color("mc","Maquillaje",draft.mk===3?"#a980b7":"#d5798c")}
    {draft.lp&&color("lc","Labial","#bd4966")}
    {draft.bc&&paletteControl("bc",{label:"Barba y bigote",value:draft.bc,palette:"hair",onChange:value=>update("bc",value)})}
  </>]);
  if(activeCount||draft.er)paletteGroups.push(["accesorios","Accesorios",<>
    {draft.er&&color("ec","Aretes","#e6c477")}
    {(draft.nk||draft.wr||draft.rg)&&color("jc","Joyería","#e6c477")}
    {draft.bg&&color("ac","Bolso",accessoryDefaultColor("bg",draft.bg))}
    {draft.hd&&color("yc","Cabeza",accessoryDefaultColor("hd",draft.hd))}
  </>]);
  const recent=lastCategory.current;
  const priority=recent==="outfit"||recent==="f"||recent==="holiday"?"ropa":recent==="makeup"||recent==="facial"?"rostro":
    recent==="earrings"||recent==="accessories"?"accesorios":"cabello";
  const visibleColors=[...paletteGroups.filter(([id])=>id===priority),...paletteGroups.filter(([id])=>id!==priority)];
  const section=(key,label,picked,render,allowed=Boolean(draft.body))=>({key,label,picked,render,allowed});
  const closePicker=()=>{
    setOpened(null);
    requestAnimationFrame(()=>pickerTrigger.current?.focus({preventScroll:true}));
  };
  const openPicker=(key,trigger)=>{
    pickerTrigger.current=trigger;
    lastCategory.current=key;
    setGalleryDraft(draft);
    setActiveColor(null);
    setOpened(key);
  };
  const showDraft=(next)=>{
    setDraft(next);
    setActiveColor(null);
    setOpened(null);
    const shoe=fashionItem("fx",next.cf,next.body);
    setShoeFilter(shoe?footwearGroup(shoe):shoeGroups[0]);
  };
  const reset=()=>{
    setBeforeReset(draft);
    setResetting(false);
    showDraft({...defaultWardrobe});
  };
  const outfitStep=draft.body?6:5;
  const choices=[
    section("body","1. Personaje",["Sin elegir","Hombre","Mujer"][draft.body],()=>cards("body",["Hombre","Mujer"]),true),
    section("height","2. Silueta",draft.h+"%",()=> <>
      <label>{t("Altura","Height")} · {draft.h}%<input type="range" min="85" max="115" value={draft.h} onChange={(e)=>update("h",Number(e.target.value))}/></label>
      {draft.body===1&&<>
        <label>{draft.pb===5?labelOf("Panza de borracho"):`${t("Panza","Belly")} · ${labelOf(["Natural","Leve","Redonda","Con volumen","Amplia"][draft.pb??0])}`}
          <input type="range" min="0" max="5" step="1" value={draft.pb??0} onChange={e=>update("pb",Number(e.target.value))}/>
        </label>
        <label>{t("Musculatura","Build")} · {labelOf(["Natural","Ligera","Atlética","Fuerte","Muy fuerte","Musculoso"][(draft.mu??0)])}
          <input type="range" min="0" max="5" step="1" value={draft.mu??0} onChange={e=>update("mu",Number(e.target.value))}/>
        </label>
      </>}
      {draft.body===2&&<>
        <label>{t("Busto","Bust")} · {labelOf(["Muy pequeño","Pequeño","Natural","Con volumen","Amplio","Más amplio","Máximo"][(draft.bt??0)+2])}
          <input type="range" min="-2" max="4" step="1" value={draft.bt??0} onChange={(e)=>update("bt",Number(e.target.value))}/>
        </label>
        <label>{t("Caderas","Hips")} · {labelOf(["Muy angostas","Angostas","Ligeramente angostas","Natural","Ligeramente amplias","Amplias","Muy amplias"][(draft.hp??0)+3])}
          <input type="range" min="-3" max="3" step="1" value={draft.hp??0} onChange={(e)=>update("hp",Number(e.target.value))}/>
        </label>
      </>}
    </>),
    section("hs","3. Cabello",haircutOptions(draft.body)[draft.hs],()=> <>
      <div className={styles.hairView} role="group" aria-label={t("Ángulo de las miniaturas de cabello","Hair preview angle")}>
        {[[.43,"Frente"],[Math.PI/2,"Perfil"],[Math.PI,"Espalda"]].map(([r,label])=>
          <button key={label} type="button" aria-pressed={hairView===r} onClick={()=>setHairView(r)}>{labelOf(label)}</button>)}
      </div>
      {cards("hs",haircutOptions(draft.body),"hair")}
    </>),
    section("fs","4. Rostro",faceOptions(draft.body)[draft.fs],()=> <>
      <label>{t("Tamaño de los rasgos","Feature size")} · {draft.sz}%<input type="range" min="75" max="118" value={draft.sz} onChange={(e)=>update("sz",Number(e.target.value))}/></label>
      {cards("fs",faceOptions(draft.body),"face")}
    </>),
    draft.body===2&& section("makeup","5. Maquillaje",`${makeupStyles[draft.mk??0]} · ${lipStyles[draft.lp??0]}`,()=> <>
      <strong>{t("Maquillaje","Makeup")}</strong>
      {cards("mk",makeupStyles,"face",t("Estilos de maquillaje","Makeup styles"))}
      <strong>{t("Pestañas","Lashes")}</strong>
      {cards("ls",lashStyles,"face",t("Estilos de pestañas","Lash styles"))}
      <strong>{t("Labial","Lip color")}</strong>
      {cards("lp",lipStyles,"face",t("Estilos de labial","Lip styles"))}
    </>),
    draft.body===1&& section("facial","5. Barba y bigote",`${wardrobeOptions.b[draft.b]} · ${wardrobeOptions.m[draft.m]}`,()=> <>
      <div className={styles.hairView} role="group" aria-label={t("Ángulo de las miniaturas de barba y bigote","Facial hair preview angle")}>
        {[[0,"Frente"],[.62,"Tres cuartos"],[Math.PI/2,"Perfil"]].map(([r,label])=>
          <button key={label} type="button" aria-pressed={beardView===r} onClick={()=>setBeardView(r)}>{labelOf(label)}</button>)}
      </div>
      <strong>{t("Barba","Beard")}</strong>
      {cards("b",wardrobeOptions.b,"beard",t("Estilos de barba","Beard styles"))}
      <strong>{t("Bigote","Mustache")}</strong>
      {cards("m",wardrobeOptions.m,"beard",t("Estilos de bigote","Mustache styles"))}
      <div className={styles.wardrobeColors}>
        <label><span><input type="checkbox" checked={!draft.bc} onChange={(e)=>update("bc",e.target.checked?undefined:hairTop)}/> {t("Usar el color de arriba del cabello","Match the main hair color")}</span></label>
      </div>
    </>),
    section("outfit",`${outfitStep}. Outfit`,`${selection("tx","t")} · ${selection("px","p")}`,()=> <>
      {categories(t("Partes del outfit","Outfit parts"),[["looks","Conjuntos"],["top","Prenda superior"],["bottom","Prenda inferior"]],outfitTab,setOutfitTab)}
      {outfitTab==="looks"&&<>
        <strong>{draft.body===2?t("Conjuntos de Mujer","Women's outfits"):t("Conjuntos de Hombre","Men's outfits")}</strong>
        {draft.body===2&&categories(t("Estilos de outfit","Outfit styles"),["Romántico","Preppy","Casual","Elegante","Urbano"].map(v=>[v,v]),womenFilter,setWomenFilter)}
        <small>{t("Aplica las tres piezas del conjunto. Tus accesorios se quedan puestos.","Wear all three pieces of the outfit. Your accessories stay on.")}</small>
        <div className={styles.optionGrid} role="group" aria-label={t("Conjuntos completos","Full outfits")}>
          {outfits.map(([label,ct,cp,cf])=><button key={label} type="button" className={styles.optionCard}
            aria-pressed={draft.ct===ct&&draft.cp===cp&&draft.cf===cf}
            onClick={()=>{
              setDraft(prev=>cleanWardrobe(completeLook(prev,ct,cp,cf)));
              const shoe=fashionItem("fx",cf,draft.body);
              if(shoe)setShoeFilter(footwearGroup(shoe));
            }}>
            <div className={`${styles.optionThumbnail} ${styles.fullOutfitThumbnail}`}>
              <GalleryAvatar look={completeLook(galleryLook,ct,cp,cf)} yaw={.26} preview/>
            </div><span>{labelOf(label)}</span>
          </button>)}
        </div>
      </>}
      {outfitTab==="top"&&<>
        {collection("tx","shirt",t("Catálogo de prendas superiores","Tops catalog"))}
        <small>{t("Básicos · color personalizable","Basics · customizable colors")}</small>
        {cards("t",wardrobeOptions.t.slice(0,draft.body===2?2:1),"shirt")}
      </>}
      {outfitTab==="bottom"&&<>
        {collection("px","pants",draft.body===2?t("Pantalones, faldas y vestidos","Pants, skirts and dresses"):t("Pantalones","Pants"))}
        <small>{t("Básicos · color personalizable","Basics · customizable colors")}</small>
        {cards("p",wardrobeOptions.p.slice(0,draft.body===2?2:1),"pants")}
      </>}
    </>,Boolean(draft.body)&&!winter),
    section("f",`${outfitStep+1}. Calzado`,selection("fx","f"),()=> <>
      {categories(t("Tipos de calzado","Footwear types"),shoeGroups.map(v=>[v,v]),shoeFilter,setShoeFilter)}
      {collection("fx","feet",t("Catálogo de calzado","Footwear catalog"),item=>footwearGroup(item)===shoeFilter)}
      <small>{t("Básicos · color personalizable","Basics · customizable colors")}</small>
      {cards("f",wardrobeOptions.f,"feet")}
    </>,Boolean(draft.body)&&!winter),
    section("holiday",t("Navidad","Christmas"),activeWinterName,()=> <>
      <strong>{draft.body===2?t("Colección navideña · Mujer","Christmas collection · Women"):t("Colección navideña · Hombre","Christmas collection · Men")}</strong>
      <small>{t("Se ponen como conjunto completo. Puedes ajustar los colores en Colores; el gorrito se elige aparte en Accesorios → Cabello y cabeza.",
        "Wear them as a complete set. Edit their colors under Colors; find the separate Santa hat under Accessories → Hair and head.")}</small>
      <div className={styles.optionGrid} role="group" aria-label={t("Conjuntos navideños","Christmas outfits")}>
        {winterLooks.map(item=><button type="button" key={item.id} className={styles.optionCard}
          aria-pressed={draft.holiday===item.id} title={winterLabel(item)}
          onClick={()=>setDraft(prev=>cleanWardrobe(applyHolidayLook(prev,item.id)))}>
          <div className={`${styles.optionThumbnail} ${styles.fullOutfitThumbnail}`}>
            <GalleryAvatar look={applyHolidayLook(galleryLook,item.id)} yaw={.20}/>
          </div><span className={styles.optionLabel}>{winterLabel(item)}</span>
        </button>)}
      </div>
      {winter&&<button type="button" onClick={()=>setDraft(prev=>cleanWardrobe(applyHolidayLook(prev,null)))}>
        {t("Quitar conjunto navideño","Remove Christmas outfit")}
      </button>}
    </>),
    section("earrings",`${outfitStep+2}. Aretes`,earringStyles[draft.er??0],()=> <>
      <label>{t("Colocación","Placement")}
        <select value={draft.es??0} onChange={e=>update("es",Number(e.target.value))}>
          {earringSides.map((label,i)=><option key={label} value={i}>{labelOf(label)}</option>)}
        </select>
      </label>
      {cards("er",earringStyles,"ear",t("Estilos de aretes","Earring styles"))}
      <small>{t("Algunos peinados largos pueden cubrir parte de los aretes.","Long hairstyles may cover part of the earrings.")}</small>
    </>),
    section("accessories",`${outfitStep+3}. Accesorios`,activeCount?`${activeCount} ${t("en uso","worn")}`:t("Sin accesorios","No accessories"),()=> <>
      {categories(t("Tipos de accesorios","Accessory types"),accessoryGroups.map(g=>[g.key,g.label]),activeAccessory.key,setAccessoryKey)}
      {activeAccessory.key==="nk"&&categories(t("Vista de las cadenitas","Necklace view"),[[.08,"Frente"],[Math.PI/2,"Perfil"],[Math.PI,"Espalda"]],neckView,setNeckView)}
      {activeAccessory.key==="nk"&&neckView===Math.PI&&<small>{t("El cabello largo puede cubrir el broche.","Long hair can cover the clasp.")}</small>}
      {activeAccessory.key==="hd"&&<small>{t("La liga se ajusta al cabello recogido. Con los demás peinados, se usa en la muñeca.","The scrunchie goes around tied hair. With other hairstyles, it is worn on the wrist.")}</small>}
      {cards(activeAccessory.key,activeAccessory.names,activeAccessory.crop,activeAccessory.label,
        activeAccessory.key==="nk"?neckView:activeAccessory.angle)}
    </>),
  ].filter(Boolean);
  const picker=editorTab==="wardrobe"?choices.find(choice=>choice.key===opened&&choice.allowed):null;
  const pickerId=id+"-options";
  return <section className={styles.islandEditor} aria-labelledby={id+"-title"} onKeyDown={event=>{
    if(event.key==="Escape"&&picker){event.preventDefault();event.stopPropagation();closePicker();}
  }}>
    <header className={styles.editorHeader}>
      <h1 id={id+"-title"}>{t("Editar personaje","Edit character")}</h1>
      <button type="button" onClick={close}><span aria-hidden="true">‹</span> {t("Volver","Back")}</button>
    </header>
    <div className={styles.editorColumns}>
      <CharacterOrbit look={draft} language={language}/>
      <div className={styles.editorTools}>
        <div className={styles.mobileWardrobeTabs} role="group" aria-label={t("Secciones del editor","Editor sections")}>
          {[["wardrobe",t("Personalizar","Customize")],["colors",t("Colores","Colors")],["saved",t("Outfits Favoritos","Favorite Outfits")]].map(([tab,title])=><button
            key={tab} type="button" aria-pressed={editorTab===tab} aria-controls={id+"-"+tab} onClick={()=>{
              if(editorTab!==tab){setOpened(null);setEditorTab(tab);}
            }}>{title}</button>)}
        </div>
        <div className={styles.editorWorkspace}>
          <div id={id+"-wardrobe"} className={styles.editorFields} hidden={editorTab!=="wardrobe"||Boolean(picker)}>
            {choices.map(choice=><button key={choice.key} type="button" className={styles.wardrobeToggle}
              aria-haspopup="dialog" disabled={!choice.allowed}
              title={labelOf(choice.allowed?choice.picked:winter?t("Conjunto navideño activo","Christmas outfit active"):"Elige personaje")}
              onClick={event=>openPicker(choice.key,event.currentTarget)}>
              <span className={styles.wardrobeTitle}>{labelOf(choice.label)}</span>
              <small>{labelOf(choice.allowed?choice.picked:winter?t("Conjunto navideño activo","Christmas outfit active"):"Elige personaje")}</small>
              <span className={styles.wardrobeToggleMark} aria-hidden="true">+</span>
            </button>)}
          </div>
          <aside id={id+"-colors"} className={styles.paletteRail} hidden={editorTab!=="colors"} aria-label={t("Colores del personaje","Character colors")}>
            <h2>{t("Colores","Colors")}</h2>
            {draft.body!==0&&<small>{t("Cambios al instante","Instant changes")}</small>}
            {draft.body?<div ref={paletteScroll} className={styles.paletteScroll}>
              {visibleColors.map(([key,label,palette])=><div key={key} className={styles.paletteGroup}>
                <strong>{labelOf(label)}</strong>{palette}
              </div>)}
            </div>:<p>{t("Elige un personaje.","Choose a character.")}</p>}
          </aside>
          <div id={id+"-saved"} className={styles.editorFavorites} hidden={editorTab!=="saved"}>
            {editorTab==="saved"&&<SavedOutfits draft={draft} accountId={accountId} language={language} onUse={saved=>{
              setResetting(false);
              showDraft(equipOutfit(draft,saved));
            }}/>}
          </div>
          {picker&&<section id={pickerId} key={picker.key} className={styles.wardrobePanel} role="dialog" aria-labelledby={pickerId+"-title"}>
            <header className={styles.pickerHeader}>
              <h2 id={pickerId+"-title"}>{labelOf(picker.label.replace(/^\d+\.\s*/, ""))}</h2>
              <button type="button" ref={pickerClose} onClick={closePicker} aria-label={t("Cerrar opciones","Close options")} title={t("Cerrar opciones","Close options")}>×</button>
            </header>
            <div className={styles.pickerScroll}>{picker.render()}</div>
            <footer className={styles.pickerFooter}>
              <span aria-live="polite" title={labelOf(picker.picked)}>{labelOf(picker.picked)}</span>
              <button type="button" onClick={closePicker}>{t("Listo","Done")}</button>
            </footer>
          </section>}
        </div>
      </div>
    </div>
    <div className={styles.editorReset} id={id+"-reset"} role="group" aria-label={t("Confirmar restablecimiento","Confirm reset")} hidden={!resetting}>
      <p>{t("¿Restablecer este personaje? Tus outfits guardados se quedan intactos.","Reset this character? Your saved outfits won't change.")}</p>
      <button type="button" onClick={()=>setResetting(false)}>{t("Cancelar","Cancel")}</button>
      <button type="button" onClick={reset}>{t("Sí, restablecer","Yes, reset")}</button>
    </div>
    <footer>
      <div className={styles.editorFooterActions}>
        <button type="button" aria-expanded={resetting} aria-controls={id+"-reset"}
          disabled={!draft.body} onClick={()=>setResetting(true)}>{t("Restablecer","Reset")}</button>
        {beforeReset&&<button className={styles.undoReset} type="button" onClick={()=>{
          showDraft(beforeReset);
          setBeforeReset(null);
          setResetting(false);
        }}>{t("Deshacer restablecimiento","Undo reset")}</button>}
      </div>
      <button type="button" disabled={!draft.body} onClick={()=>save(draft)}>{t("Guardar personaje","Save character")}</button>
    </footer>
  </section>;
}
