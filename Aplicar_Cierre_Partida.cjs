#!/usr/bin/env node
"use strict";

const fs=require("node:fs");
const path=require("node:path");
const {gunzipSync}=require("node:zlib");

// Contiene los cambios de texto y las rutas permitidas. No requiere internet
// ni modifica variables de entorno, dependencias o archivos de Supabase.
const PAYLOAD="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";
const allowed=new Set(["app/ganker-island/GankerIsland.js","app/ganker-island/IslandStart.js","app/ganker-island/islandSession.mjs"]);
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
  if(existing===null)throw Error(`No encontré ${relative}. Instala primero la entrega de Partida Única.`);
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
  if(!plans.length){console.log("El cierre de partida ya está actualizado. No hace falta ejecutar SQL.");return;}
  const backup=fs.mkdtempSync(path.join(root,"respaldo-cierre-isla-"));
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
  console.log("Listo. No necesitas ejecutar SQL. Ahora puedes iniciar con npm.cmd run dev.");
}

try{main();}
catch(error){console.error(error.message);process.exitCode=1;}
