import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const base=process.env.BLACKLACE_TEST_BASE||'http://127.0.0.1:8080/blacklace-echo/';
const entry=new URL('grotte-splat/?qa=1',base).href;
const fixture=new URL('grotte-splat-host-test.html',base).href;
const browser=await chromium.launch({
 executablePath:process.env.CHROMIUM_TEST_BINARY||undefined,timeout:30000,
 args:['--no-sandbox','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
});
try{
 const page=await browser.newPage({viewport:{width:393,height:851},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 const errors=[],external=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/*',route=>{
  if(route.request().url()===fixture)return route.fulfill({contentType:'text/html',body:`<meta name="viewport" content="width=device-width,initial-scale=1"><script>
   window.blacklaceSharedFace={active:true,subscribe(f){this.listener=f;f(0,0);return ()=>{this.listener=null}},recenter(){this.listener?.(0,0)}};
   </script><iframe title="Grotte" style="border:0;width:100%;height:100vh" src="${entry}"></iframe>`});
  if(!route.request().url().startsWith(base)&&!route.request().url().startsWith('blob:')){external.push(route.request().url());return route.abort();}
  return route.continue();
 });
 await page.addInitScript(()=>{
  window.cameraRequests=0;
  if(navigator.mediaDevices)navigator.mediaDevices.getUserMedia=async()=>{window.cameraRequests++;throw new Error('test camera refusal');};
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(type,opts){
   const ctx=get.call(this,type,type==='webgl2'?{...opts,preserveDrawingBuffer:true}:opts);
   if(type==='webgl2'&&ctx)window.testGL=ctx;
   return ctx;
  };
 });
 await page.goto(fixture);
 const view=page.frameLocator('iframe'),child=page.frames()[1];
 await view.locator('#load').click();
 await view.locator('#controls').waitFor({timeout:30000});
 const readAmber=()=>child.evaluate(()=>{
  const g=window.testGL,w=g.drawingBufferWidth,h=g.drawingBufferHeight;
  const copy=document.createElement('canvas');copy.width=w;copy.height=h;
  const ctx=copy.getContext('2d',{willReadFrequently:true});ctx.drawImage(g.canvas,0,0);
  const bytes=ctx.getImageData(0,0,w,h).data;
  let warm=0;
  // Central patch: the distant engraved spiral is blocked at neutral.
  for(let y=Math.floor(h*.25);y<h*.76;y+=2)for(let x=Math.floor(w*.31);x<w*.69;x+=2){
    const i=4*(y*w+x);if(bytes[i]>104&&bytes[i]>bytes[i+1]*1.18&&bytes[i+1]>bytes[i+2]*1.2)warm++;
  }
  return warm;
 });
 await page.waitForTimeout(1200);const neutral=await readAmber();
 await view.getByRole('button',{name:'Activer le suivi de tête',exact:true}).click();
 await page.evaluate(()=>blacklaceSharedFace.listener(-1,0));
 async function waitForReveal(){
  for(let i=0;i<18;i++){await page.waitForTimeout(230);const seen=await readAmber();if(seen>neutral+18)return seen;}
  throw new Error('Gravures non visibles après déplacement : '+neutral+' → '+await readAmber());
 }
 const revealed=await waitForReveal();
 await view.getByRole('button',{name:'Désactiver le suivi de tête',exact:true}).click();
 assert.equal(await page.evaluate(()=>blacklaceSharedFace.listener),null);
 assert.equal(await child.evaluate(()=>window.cameraRequests),0);
 for(let i=0;i<3;i++)await view.getByRole('button',{name:'Décaler à gauche'}).click();
 const tactile=await waitForReveal();
 assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
 console.log({neutral,revealed,tactile});
 await page.close();
 const p=await browser.newPage({viewport:{width:851,height:393},reducedMotion:'reduce'});await p.goto(entry);await p.locator('#load').click();await p.locator('#controls').waitFor();assert.equal(await p.locator('#face').isDisabled(),true);await p.close();
 const f=await browser.newPage();await f.addInitScript(()=>{const orig=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl2')return null;return orig.call(this,type,...args);}});await f.goto(entry);await f.locator('#load').click();await f.getByText('Le rendu Gaussian ne peut pas démarrer',{exact:false}).waitFor();assert.equal(await f.getByText('Retour à la passerelle',{exact:false}).isVisible(),true);await f.getByText('Retour à la passerelle',{exact:false}).click();await f.waitForURL('**/coastal-walk/#gateway-seuil');assert.equal(await f.getByRole('link',{name:'Essai 3D de l’alcôve'}).count(),0);await f.goto(new URL('grotte-splat/',base).href);await f.waitForURL('**/coastal-walk/#gateway-seuil');
 console.log('PASS Gaussian: occultation, caméra partagée, toucher, mouvement réduit, pilote QA, fermeture publique et secours sans WebGL');
}finally{await browser.close();}
