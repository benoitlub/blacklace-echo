import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base=process.env.QA_BASE||'http://127.0.0.1:8080/blacklace-echo/';
const path=process.env.CHROMIUM_EXECUTABLE;
const browser=await chromium.launch({headless:true,...(path?{executablePath:path}:{}),args:['--no-sandbox']});
async function checkScene(page,id){
  const wanted=id==='index'?'/visite-legere/':'/visite-legere/'+id+'.html';
  assert.ok(page.url().includes(wanted),page.url());
  await page.locator('figure img').waitFor({state:'visible'});
  const metrics=await page.locator('figure img').evaluate(e=>({width:e.naturalWidth,height:e.naturalHeight,render:e.getBoundingClientRect().width,scroll:document.documentElement.scrollWidth,view:innerWidth,nav:[...document.querySelectorAll('nav a')].every(a=>a.getBoundingClientRect().height>=44)}));
  assert.ok(metrics.width>0&&metrics.height>0&&metrics.render>200,JSON.stringify(metrics));
  assert.ok(metrics.scroll<=metrics.view+1,JSON.stringify(metrics));assert.ok(metrics.nav);
}
try{
 // Modern browser: hold the real boot module, and prove that the static
 // rescue panel cannot be painted while normal pages initialize.
 {
  const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const p=await c.newPage();let release,arrived;
  const held=new Promise(resolve=>{release=resolve});
  const hit=new Promise(resolve=>{arrived=resolve});
  await c.route('**/island-shell.js*',async route=>{arrived();await held;await route.continue()});
  try{
   await p.goto(base+'island/',{waitUntil:'commit'});
   await hit;
   await p.locator('#legacy-entry').waitFor({state:'attached'});
   assert.equal(await p.locator('html').getAttribute('data-modern-capable'),'');
   assert.equal(await p.locator('#legacy-entry').isVisible(),false,'fallback flashed while the modern module was loading');
  }finally{release()}
  await p.locator('html[data-modern-ready]').waitFor();
  assert.equal(await p.locator('#legacy-entry').isVisible(),false);
  await c.close();
  console.log('PASS modern loader: no static rescue panel before or after boot');
 }
 for(const [width,height] of [[768,1024],[1024,768],[390,844]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,isMobile:true,javaScriptEnabled:false,deviceScaleFactor:1});
   const page=await context.newPage();
   await page.goto(base+'island/',{waitUntil:'load'});
   assert.equal(await page.locator('#legacy-entry').isVisible(),true);assert.equal(await page.locator('#scene').isVisible(),false);
   await page.getByRole('link',{name:/Entrer sur Blacklace Island/}).click();await checkScene(page,'index');
   for(const [label,id] of [[/Accoster/,'guerite'],[/Longer le quai/,'quai'],[/Suivre le quai/,'rond'],[/↑ Rotas/,'rotas'],[/Longer les dernières maisons/,'maisons'],[/Découvrir la baie/,'baie'],[/Revenir vers Rotas/,'maisons-retour'],[/Rejoindre Rotas/,'rotas']]){
    await page.getByRole('link',{name:label}).click();await checkScene(page,id);
   }
   await page.getByRole('link',{name:'Retour au rond-point'}).click();await checkScene(page,'rond');
   for(const [label,id] of [[/Plage de Max Liberty/,'plage-porsa'],[/Longer le sable/,'max'],[/Sortir du Max/,'jonction-max'],[/Sentier côtier/,'coast'],[/Entrée de la forêt/,'coast-forest'],[/Clairière SATOR/,'sator'],[/Forêt suspendue/,'forest'],[/Seuil du refuge/,'refuge-seuil'],[/Vers le Gateway/,'gateway-seuil'],[/Vers la cascade/,'waterfall'],[/Vue de la mangrove/,'mangrove'],[/Vue de la descente/,'volcanic-descent'],[/Vue du Plateau/,'celestial-plateau'],[/Vue de la Fournaise/,'furnace']]){
    await page.getByRole('link',{name:label}).click();await checkScene(page,id);
   }
   console.log('PASS JS désactivé '+width+'×'+height+' : entrée, Rotas, baie, Max, forêt et volcan');
   await context.close();
 }
}finally{await browser.close()}
