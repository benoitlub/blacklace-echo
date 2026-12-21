import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const entries=[
 ['volcanic-descent','Éclat de basalte','eclat-de-basalte'],
 ['celestial-plateau','Étoile de bambou','etoile-de-bambou'],
 ['lantern-path','Veilleuse de Rotas','veilleuse-de-rotas'],
];
try {
 for(const [viewport,reducedMotion] of [[{width:360,height:800},'reduce'],[{width:820,height:360},'no-preference']]){
  const c=await b.newContext({viewport,reducedMotion,isMobile:true,hasTouch:true});
  await c.addInitScript(()=>{Date.prototype.getHours=()=>sessionStorage.getItem('jour')==='1'?12:23;sessionStorage.setItem('blacklace-audio','off')});
  await c.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-signal'}}));
  const p=await c.newPage();p.setDefaultTimeout(9000);
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  const href=(id,hold=true)=>base+'coastal-walk/'+(hold?'?halte=1&test-route='+id:'')+'#'+id;
  for(const [id,name,key] of entries){
   await p.goto(href(id));
   await p.locator(`#world>.layer[data-layer=far][src$="/${id}/night/master.webp"]:not([hidden])`).waitFor();
   const target=p.getByRole('button',{name:'Examiner : '+name,exact:true});
   const box=await target.boundingBox();
   assert.ok(box?.width>=44 && box.x>=0 && box.x+box.width<=viewport.width,JSON.stringify({name,box}));
   await target.tap();
   await p.getByRole('status').filter({hasText:'Dans ta poche.'}).waitFor();
   const bag=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('blacklace.finds.v1')));
   assert.deepEqual((await bag())[key],{name,kind:'crystal',scene:id});
   const before=await bag();await target.tap();
   await p.getByRole('status').filter({hasText:'déjà emporté'}).waitFor();
   assert.deepEqual(await bag(),before);
  }
  if(reducedMotion!=='reduce'){
   await p.goto(href('lantern-path',false));
   await p.locator('#walk-surface.visible').waitFor();
   const target=p.getByRole('button',{name:'Examiner : Veilleuse de Rotas',exact:true});
   await target.waitFor();
   const a=await target.boundingBox();await p.waitForTimeout(1400);const d=await target.boundingBox();
   assert.ok(d&&Math.hypot(a.x-d.x,a.y-d.y)>.6,'The collectible stays on the moving camera projection');
   await p.touchscreen.tap(d.x+d.width/2,d.y+d.height/2);
   await p.getByRole('status').filter({hasText:'déjà emporté'}).waitFor();
  }
  await p.evaluate(()=>sessionStorage.setItem('jour','1'));
  await p.goto(href('volcanic-descent'));
  await p.locator('#world>.layer[data-layer=far][src$="/volcanic-descent/day/master.webp"]:not([hidden])').waitFor();
  assert.equal(await p.getByRole('button',{name:/Examiner :/}).count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS trois artefacts de nuit, poche sans doublon et jour intact : '+viewport.width+'×'+viewport.height);
  await c.close();
 }
}finally{await b.close()}
