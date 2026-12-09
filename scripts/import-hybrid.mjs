import {readFile,writeFile,realpath,stat,rename} from "node:fs/promises";
import {resolve,relative,isAbsolute} from "node:path";
import {pathToFileURL} from "node:url";

const faces=["north","south","east","west","ceiling","floor"];
const extensions={image:/\.(png|jpe?g|webp|avif)$/i,video:/\.(mp4|webm)$/i,glb:/\.glb$/i,audio:/\.(ogg|mp3|wav|m4a)$/i};
export async function inspectCandidate(candidate,legacy,publicDir){
 if(candidate?.status!=="candidate"||candidate.published!==false||candidate.verifiedAssets!==false)throw Error("Expected unverified export candidate");
 const m=candidate.manifest;
 if(m?.version!==1||m.world!==legacy.world||m.entry!==legacy.entry||m.runtime!=="legacy"||JSON.stringify(m.scenes)!==JSON.stringify(legacy.scenes)||!Array.isArray(m.hybridScenes))throw Error("Legacy inventory mismatch");
 const root=await realpath(publicDir), assets=new Set(), missing=[];
 const known=new Set(legacy.scenes.map(s=>s.id)), seen=new Set();
 async function media(item){
  if(!item||!Object.hasOwn(extensions,item.kind))throw Error("Unsupported media");
  for(const uri of [item.uri,item.nightUri].filter(v=>v!==undefined)){
   if(typeof uri!=="string"||!/^assets\/[a-zA-Z0-9_./-]+$/.test(uri)||uri.split("/").some(p=>p===".."||p==="."||!p)||!extensions[item.kind].test(uri))throw Error("Unsafe asset URI: "+uri);
   const target=await realpath(resolve(root,uri));
   const rel=relative(root,target);
   if(rel.startsWith("..")||isAbsolute(rel)||!(await stat(target)).isFile()||(await stat(target)).size===0)throw Error("Invalid asset: "+uri);
   assets.add(uri);
  }
  if(!item.uri)throw Error("Missing media URI");
 }
 for(const s of m.hybridScenes){
  if(!known.has(s.id)||seen.has(s.id)||!s.faces||!Array.isArray(s.objects)||!Array.isArray(s.portals))throw Error("Invalid scene");
  seen.add(s.id);
  for(const f of Object.keys(s.faces))if(!faces.includes(f))throw Error("Unknown face");
  for(const f of faces){
   const layers=s.faces[f]??[];
   if(!Array.isArray(layers)||layers.length>5)throw Error("Invalid layers");
   if(!layers.length)missing.push(s.id+":"+f);
   let depth=-Infinity;
   for(const l of layers){
    if(!Number.isFinite(l.depth)||l.depth<=depth||!["image","video"].includes(l.media?.kind))throw Error("Invalid layer");
    depth=l.depth;await media(l.media);
   }
  }
  for(const o of s.objects)await media(o.media);
 }
 return {status:"review_only",runtime:"legacy",assetsPresent:[...assets].sort(),missing,manifest:m,limitations:"File presence only; media decoding, geometry, rights and renderer not verified."};
}
async function main(){
 const input=process.argv[2];if(!input)throw Error("Usage: node scripts/import-hybrid.mjs candidate.json");
 const legacy=JSON.parse(await readFile("public/metaverse/world.json","utf8"));
 const result=await inspectCandidate(JSON.parse(await readFile(input,"utf8")),legacy,"public");
 const out="public/metaverse/hybrid-review.json";
 await writeFile(out+".tmp",JSON.stringify(result,null,2)+"\n");await rename(out+".tmp",out);
 console.log(JSON.stringify({status:result.status,assets:result.assetsPresent.length,missing:result.missing}));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)main().catch(e=>{console.error(e.message);process.exitCode=1;});
