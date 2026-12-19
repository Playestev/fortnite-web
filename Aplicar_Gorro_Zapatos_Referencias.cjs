#!/usr/bin/env node
"use strict";

const fs=require("node:fs");
const path=require("node:path");
const {gunzipSync}=require("node:zlib");

// Contiene los cambios de texto y las rutas permitidas. No requiere internet
// ni modifica variables de entorno, dependencias o archivos de Supabase.
const PAYLOAD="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";
const allowed=new Set(["supabase/GKG_Referencias_Nombre_Publico.sql","app/ganker-island/accessories.mjs","app/ganker-island/footwear.mjs","app/ganker-island/knightModel.mjs","app/ganker-island/womensTailoring.mjs","app/api/shop-references/route.js","app/perfil/page.js","app/_components/GkgShopPrograms.js"]);
const normalize=text=>text.replace(/\r\n/g,"\n");

function checked(root,relative){
  let target=root;const segments=relative.split("/");
  for(const [i,seg] of segments.entries()){
    if(!seg||seg===".."||seg==="."||/[\\:]/.test(seg))throw Error(`Ruta no válida: ${relative}`);
    target=path.join(target,seg);
    const info=fs.lstatSync(target,{throwIfNoEntry:false});
    if(!info)continue;
    if(info.isSymbolicLink()||(i===segments.length-1?!info.isFile():!info.isDirectory()))throw Error(`No se puede escribir con seguridad en ${relative}.`);
  }
  return target;
}

function optional(file){
  try{return fs.readFileSync(file,"utf8");}
  catch(error){if(error.code==="ENOENT")return null;throw error;}
}

function edit(existing,definition,relative){
  if(typeof definition.add==="string"){
    if(existing===null)return definition.add;
    if(normalize(existing)===definition.add)return existing;
    throw Error(`${relative} ya existe con otro contenido. No se hicieron cambios.`);
  }
  if(existing===null)throw Error(`No encontré ${relative}. Instala primero la entrega de Navidad y Referencias.`);
  let text=normalize(existing);
  for(const hunk of definition.hunks){
    const after=text.indexOf(hunk.after),before=text.indexOf(hunk.before);
    if(after>=0&&text.lastIndexOf(hunk.after)===after&&
      (before<0||before>=after&&before+hunk.before.length<=after+hunk.after.length))continue;
    if(before<0||!hunk.before||text.lastIndexOf(hunk.before)!==before){
      throw Error(`Hay cambios distintos en ${relative}. No se hizo ningún cambio; integra ese archivo manualmente para conservar lo tuyo.`);
    }
    text=text.slice(0,before)+hunk.after+text.slice(before+hunk.before.length);
  }
  return existing.includes("\r\n")?text.replace(/\n/g,"\r\n"):text;
}

function main(){
  const root=fs.realpathSync(process.cwd()),manifest=optional(checked(root,"package.json"));
  const pkg=manifest?JSON.parse(manifest.replace(/^\uFEFF/,"")):null;
  if(!(pkg?.dependencies?.next||pkg?.devDependencies?.next))throw Error("Ejecuta este archivo junto al package.json de tu proyecto Ganker Games.");
  const payload=JSON.parse(gunzipSync(Buffer.from(PAYLOAD,"base64")).toString("utf8"));
  if(Object.keys(payload).length!==allowed.size)throw Error("El contenido del instalador está incompleto.");
  const plans=[];
  for(const [relative,definition] of Object.entries(payload)){
    if(!allowed.has(relative))throw Error(`Ruta no permitida: ${relative}`);
    const destination=checked(root,relative),existing=optional(destination),next=edit(existing,definition,relative);
    if(next!==existing)plans.push({relative,destination,existing,next});
  }
  if(!plans.length){console.log("El gorrito, los zapatos y las referencias ya están actualizados en tus archivos.");return;}
  const backup=fs.mkdtempSync(path.join(root,"respaldo-gorro-zapatos-referencias-"));
  for(const item of plans){
    if(item.existing===null)continue;
    const name=path.join(backup,item.relative);
    fs.mkdirSync(path.dirname(name),{recursive:true});
    fs.writeFileSync(name,item.existing,{encoding:"utf8",flag:"wx"});
  }
  console.log(`Respaldo: ${path.basename(backup)}`);
  for(const item of plans){
    fs.mkdirSync(path.dirname(item.destination),{recursive:true});
    fs.writeFileSync(item.destination,item.next,"utf8");
    if(fs.readFileSync(item.destination,"utf8")!==item.next)throw Error(`No se pudo verificar ${item.relative}. Conserva el respaldo.`);
    console.log(`Actualizado: ${item.relative}`);
  }
  console.log("Listo. Ejecuta supabase/GKG_Referencias_Nombre_Publico.sql en Supabase para actualizar las referencias. Después inicia con npm.cmd run dev.");
}

try{main();}
catch(error){console.error(error.message);process.exitCode=1;}
