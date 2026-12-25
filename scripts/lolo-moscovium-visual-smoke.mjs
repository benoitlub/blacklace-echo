// Private optical fixture. No live Sherlock feed, no user visit, no published route.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {resolve,dirname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import {matchesLoloComicEvent,LOLO_COMIC_KIND} from '../public/lolo-moscovium-effect.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const output=resolve(root,'artifacts/lolo-moscovium');await mkdir(output,{recursive:true});
const THREE=resolve(root,'node_modules/three');
const files={
 '/effect.mjs':['public/lolo-moscovium-effect.mjs','text/javascript'],
 '/max-master.webp':['public/assets/rotas/max-liberty/bar-plage-owner-glow.webp','image/webp'],
 '/marty.glb':['public/avatars/martinglb.glb','model/gltf-binary']
};
const fixture=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fixture privée — effet Lolo</title>
<style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#14252a;color:white;font:16px system-ui}
#scene{position:absolute;inset:0;overflow:hidden;isolation:isolate}#max{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
#actor{position:absolute;bottom:14%;left:57%;transform:translateX(-50%);height:min(58dvh,410px);width:auto;aspect-ratio:2/3;z-index:2;pointer-events:none}
#label{position:absolute;top:10px;left:10px;right:10px;padding:8px 10px;background:#10212acc;font:bold 12px/1.3 system-ui;z-index:4;border:1px solid #e6d3aa65;border-radius:8px}
#probe{position:absolute;z-index:5;bottom:8px;right:8px;min-height:44px;background:#132d36;color:#fff4d8;border:1px solid #dfcfac;border-radius:8px;padding:7px 10px}</style>
<script type="importmap">{"imports":{"three":"/vendor/three/build/three.module.js","three/addons/":"/vendor/three/examples/jsm/"}}</script></head><body>
<div id="scene"><img id="max" src="/max-master.webp" alt=""><canvas id="actor" width="300" height="450" data-lolo-actor="marty" data-lolo-place="max"></canvas>
<div id="label">TEST PRIVÉ · MARTY (AVATAR EXISTANT) · MAX LIBERTY<br>Simulation optique uniquement, aucun incident réel ni Sherlock.</div><button id="probe">Contrôle du décor</button></div>
<script type="module">
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mountLoloMoscoviumEffect} from '/effect.mjs';
const actor=document.querySelector('#actor'),host=document.querySelector('#scene');
window.probes=0;document.querySelector('#probe').onclick=()=>window.probes++;
window.light={intensity:.35,hue:0};
try{
 const gltf=await new GLTFLoader().loadAsync('/marty.glb');
 const model=gltf.scene;model.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(model),center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
 let meshes=0;model.traverse(o=>{if(o.isMesh)meshes++});
 if(!meshes||!Number.isFinite(size.y)||size.y<=0)throw Error('Avatar non rendu');
 const renderer=new THREE.WebGLRenderer({canvas:actor,alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setSize(300,450,false);renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
 const scene=new THREE.Scene();scene.add(model,new THREE.HemisphereLight(0xffedce,0x405e87,2.1));
 const key=new THREE.DirectionalLight(0xffcf9a,2.4);key.position.set(1,2,3);scene.add(key);
 const fill=new THREE.DirectionalLight(0x87d9ef,.8);fill.position.set(-2,1,-1);scene.add(fill);
 const camera=new THREE.PerspectiveCamera(35,300/450,.001,Math.max(100,size.length()*20));
 const distance=Math.max(size.y/1.8,size.x/(1.8*camera.aspect))/Math.tan(THREE.MathUtils.degToRad(camera.fov*.5))+size.z*.65;
 camera.position.copy(center).add(new THREE.Vector3(0,size.y*.045,distance));camera.lookAt(center);renderer.render(scene,camera);
 const gl=renderer.getContext(),pixels=new Uint8Array(300*450*4);gl.readPixels(0,0,300,450,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 let filled=0,clear=0;for(let i=3;i<pixels.length;i+=4){if(pixels[i]>24)filled++;if(pixels[i]===0)clear++}
 if(filled<300||clear<300)throw Error('No genuine transparent rendered avatar');
 actor.dataset.loloReady='true';
 window.avatarProof={meshes,filled,clear,source:'/marty.glb'};
 window.fx=mountLoloMoscoviumEffect({host,actor,actorId:'marty',place:'max',readLight:()=>window.light});
}catch(e){window.fixtureError=String(e);console.error(e)}
</script></body></html>`;

const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://127.0.0.1').pathname;
  if(path==='/'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'});res.end(fixture);return;}
  let file,mime;
  if(Object.hasOwn(files,path)){file=resolve(root,files[path][0]);mime=files[path][1];}
  else if(path.startsWith('/vendor/three/')&&path.endsWith('.js')){
   file=resolve(THREE,path.slice('/vendor/three/'.length));
   if(!file.startsWith(THREE+sep))throw Error('Outside fixture');mime='text/javascript';
  }else{res.writeHead(404);res.end();return;}
  const bytes=await readFile(file);res.writeHead(200,{'content-type':mime,'content-length':bytes.length});res.end(bytes);
 }catch{res.writeHead(404);res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';

const valid={kind:LOLO_COMIC_KIND,actorId:'slobodane',place:'max',startedAt:1000,expiresAt:2000};
assert.equal(matchesLoloComicEvent(valid,'slobodane','max',1000),true);
assert.equal(matchesLoloComicEvent(valid,'slobodane','max',1999),true);
assert.equal(matchesLoloComicEvent(valid,'slobodane','max',2000),false);
assert.equal(matchesLoloComicEvent(valid,'slobodane','max',999),false);
assert.equal(matchesLoloComicEvent(valid,'marty','max',1500),false);
assert.equal(matchesLoloComicEvent(valid,'slobodane','ludmila',1500),false);
assert.equal(matchesLoloComicEvent({...valid,startedAt:NaN},'slobodane','max',1500),false);
assert.equal(matchesLoloComicEvent({...valid,expiresAt:1000},'slobodane','max',1500),false);

let browser;
try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const spec of [{name:'portrait',width:390,height:844,reducedMotion:'no-preference'},{name:'paysage',width:844,height:390,reducedMotion:'no-preference'},{name:'reduced',width:390,height:844,reducedMotion:'reduce'}]){
  const context=await browser.newContext({viewport:{width:spec.width,height:spec.height},isMobile:true,hasTouch:true,reducedMotion:spec.reducedMotion});
  const p=await context.newPage();const errors=[];const outside=[];p.on('pageerror',e=>errors.push(e.message));// GLTFLoader decodes embedded GLB textures into same-origin blob URLs.
  p.on('request',r=>{if(new URL(r.url()).origin!==new URL(url).origin)outside.push(r.url())});
  await p.goto(url);await p.waitForFunction(()=>window.fx||window.fixtureError,null,{timeout:45000});
  assert.equal(await p.evaluate(()=>window.fixtureError),undefined);
  await p.locator('#max').evaluate(i=>i.decode());const actor=p.locator('#actor'),cloud=p.locator('[data-lolo-moscovium-clouds]');
  assert.ok(await p.evaluate(()=>window.avatarProof?.meshes>0&&window.avatarProof.filled>300&&window.avatarProof.clear>300));
  const baseline=await actor.boundingBox();const transforms=await actor.evaluate(n=>({inline:n.style.transform,css:getComputedStyle(n).transform}));
  assert.equal(await cloud.count(),0);assert.equal(await actor.evaluate(n=>n.getAnimations().length),0);
  assert.equal(await p.evaluate(()=>{let now=Date.now();return window.fx.setEvent({kind:'lolo-moscovium-surprise',actorId:'slobodane',place:'max',startedAt:now-1000,expiresAt:now+1000});}),false);
  assert.equal(await p.evaluate(()=>{let now=Date.now();return window.fx.setEvent({kind:'lolo-moscovium-surprise',actorId:'marty',place:'ludmila',startedAt:now-1000,expiresAt:now+1000});}),false);
  assert.equal(await p.evaluate(()=>{let now=Date.now();return window.fx.setEvent({kind:'lolo-moscovium-surprise',actorId:'marty',place:'max',startedAt:now+1000,expiresAt:now+2000});}),false);
  assert.equal(await cloud.count(),0);
  await p.screenshot({path:resolve(output,spec.name+'-off.png')});
  assert.equal(await p.evaluate(()=>{let now=Date.now();window.fixtureEvent={kind:'lolo-moscovium-surprise',actorId:'marty',place:'max',startedAt:now-1200,expiresAt:now+4500};return window.fx.setEvent(window.fixtureEvent);}),true);
  await cloud.waitFor();await p.waitForTimeout(600);
  assert.equal(await p.evaluate(()=>window.fx.setEvent(window.fixtureEvent)),true);assert.equal(await cloud.count(),1);
  assert.equal(await cloud.locator('span').count(),3);assert.equal(await cloud.evaluate(n=>getComputedStyle(n).pointerEvents),'none');
  const moved=await actor.boundingBox();const cloudBox=await cloud.boundingBox();
  assert.ok(cloudBox.x>=-1&&cloudBox.y>=-1&&cloudBox.x+cloudBox.width<=spec.width+1&&cloudBox.y+cloudBox.height<=spec.height+1,JSON.stringify(cloudBox));
  assert.ok(await cloud.evaluate(n=>Number(getComputedStyle(n).opacity)<=.451));
  if(spec.reducedMotion==='reduce'){
   assert.ok(Math.abs(moved.y-baseline.y)<.2);assert.equal(await actor.evaluate(n=>n.getAnimations().length),0);
   const still=await cloud.evaluate(n=>[n.style.filter,...[...n.children].map(c=>c.style.transform)]);
   await p.evaluate(()=>window.light={intensity:1,hue:45});await p.waitForTimeout(500);
   assert.deepEqual(await cloud.evaluate(n=>[n.style.filter,...[...n.children].map(c=>c.style.transform)]),still);
  }else{
   assert.ok(moved.y<baseline.y-2,JSON.stringify({baseline,moved}));assert.equal(await actor.evaluate(n=>n.getAnimations().length),1);
   const before=await cloud.evaluate(n=>n.style.filter);
   await p.evaluate(()=>window.light={intensity:1,hue:42});await p.waitForTimeout(600);
   assert.notEqual(await cloud.evaluate(n=>n.style.filter),before);
  }
  await p.screenshot({path:resolve(output,spec.name+'-active.png')});
  await p.locator('#probe').tap();assert.equal(await p.evaluate(()=>window.probes),1);
  // Clock expiry removes everything and preserves the actor's original transform.
  await cloud.waitFor({state:'detached',timeout:7000});
  assert.equal(await actor.evaluate(n=>n.getAnimations().length),0);
  assert.deepEqual(await actor.evaluate(n=>({inline:n.style.transform,css:getComputedStyle(n).transform})),transforms);
  assert.ok(Math.abs((await actor.boundingBox()).y-baseline.y)<.2);
  assert.equal(await p.evaluate(()=>window.fx.setEvent(window.fixtureEvent)),false);
  // A hidden or unmounted real actor cannot sustain or trigger an effect.
  const activate=()=>p.evaluate(()=>{let now=Date.now();return window.fx.setEvent({kind:'lolo-moscovium-surprise',actorId:'marty',place:'max',startedAt:now-1000,expiresAt:now+4000});});
  assert.equal(await activate(),true);
  await p.locator('#scene').evaluate(el=>el.hidden=true);
  await cloud.waitFor({state:'detached',timeout:2000});assert.equal(await activate(),false);
  await p.locator('#scene').evaluate(el=>el.hidden=false);
  assert.equal(await activate(),true);await actor.evaluate(n=>n.remove());await cloud.waitFor({state:'detached',timeout:2000});
  assert.equal(await activate(),false);await p.evaluate(()=>window.fx.destroy());
  assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);
  console.log('PASS private real Max master and real Marty GLB',spec.name,spec.width,spec.height,'projection, light, expiry, no synthetic presence',await p.evaluate(()=>window.avatarProof));
  await context.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
