import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../public');
const prefix='/blacklace-echo/';
const entry='bnn24-studios/';
const assets={
 'facade-jour.png':'d118b27f889c4cfeaae3baef28b453149cee0fbb67d57faa454d333b14695ff1',
 'facade-nuit.png':'2b2221982be3a0cad132dc38fce588b44d0ce904341aac2438788e6fa56d2de7',
 'plateau.webp':'0b45db69043563cd3fea4d4b83b62154857f14557e2415f8bf6666b3d7883f36'
};
for(const [file,sha] of Object.entries(assets)){
 const data=await fs.readFile(path.join(root,entry,'assets',file));
 assert.equal(createHash('sha256').update(data).digest('hex'),sha,file);
}
await fs.access(path.join(root,'island/index.html'));
const served=new Set([entry,entry+'index.html',...Object.keys(assets).map(x=>entry+'assets/'+x)]);
const mime={'.html':'text/html; charset=utf-8','.png':'image/png','.webp':'image/webp'};
const server=createServer(async(req,res)=>{
 const pathname=new URL(req.url,'http://127.0.0.1').pathname;
 if(!pathname.startsWith(prefix)){res.writeHead(404);res.end();return}
 let pathnameLocal=pathname.slice(prefix.length);
 if(!served.has(pathnameLocal)){res.writeHead(404);res.end();return}
 if(pathnameLocal.endsWith('/'))pathnameLocal+='index.html';
 try{const body=await fs.readFile(path.join(root,pathnameLocal));res.writeHead(200,{'Content-Type':mime[path.extname(pathnameLocal)]});res.end(body)}catch{res.writeHead(404);res.end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
const url=origin+prefix+entry+'?phase=day';
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 await fs.mkdir('bnn24-ci-captures',{recursive:true});
 for(const [label,width,height,mobile] of [['portrait',390,844,true],['landscape',844,390,true],['desktop',1280,720,false]]){
  const ctx=await browser.newContext({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const external=[],errors=[];
  await ctx.route('**/*',route=>{if(new URL(route.request().url()).origin!==origin){external.push(route.request().url());return route.abort()}return route.continue()});
  const page=await ctx.newPage();
  page.on('pageerror',error=>errors.push(String(error)));
  const click=async selector=>mobile?await page.locator(selector).tap():await page.locator(selector).click();
  const ready=async (name,height)=>page.waitForFunction(([filename,h])=>{const im=document.querySelector('#decor');return im.src.endsWith(filename)&&im.naturalWidth===1024&&im.naturalHeight===h&&document.querySelector('#status').hidden},[name,height]);
  await page.goto(url);
  await ready('facade-jour.png',576);
  assert.equal(await page.locator('#title').innerText(),'BNN24 · seuil');
  assert.equal(await page.locator('#exit').isVisible(),true);
  assert.equal(await page.locator('#exit').getAttribute('href'),'../island/');
  assert.equal(await page.locator('#newsletter').isVisible(),true);
  assert.equal(await page.locator('#newsletter').getAttribute('href'),'../newsletter/?from=bnn24');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  assert.ok(await page.evaluate(()=>Math.abs(document.querySelector('#scene').offsetWidth/document.querySelector('#scene').offsetHeight-1024/576)<.02));
  assert.equal(await page.locator('.bn-neon').evaluate(el=>getComputedStyle(el).display),'none');
  await page.screenshot({path:'bnn24-ci-captures/'+label+'-jour.png'});
  await click('#phase');await ready('facade-nuit.png',576);
  await page.waitForFunction(()=>document.querySelector('#stage').dataset.effects==='on');
  assert.equal(await page.locator('.bn-neon').evaluate(el=>getComputedStyle(el).animationName),'breath-neon');
  assert.equal(await page.locator('.window-glow').evaluate(el=>getComputedStyle(el).animationName),'breath-neon');
  await page.emulateMedia({reducedMotion:'reduce'});
  assert.equal(await page.locator('.bn-neon').evaluate(el=>getComputedStyle(el).animationName),'none');
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))});
  assert.equal(await page.locator('#stage').getAttribute('data-effects'),'off');
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))});
  await page.screenshot({path:'bnn24-ci-captures/'+label+'-nuit.png'});
  await click('#nav');await ready('plateau.webp',1024);
  assert.equal(await page.locator('#title').innerText(),'BNN24 · Live From My Brain');
  assert.equal(await page.locator('#exit').isVisible(),false);
  assert.equal(await page.locator('#phase').isVisible(),false);
  assert.ok(await page.evaluate(()=>Math.abs(document.querySelector('#scene').offsetWidth/document.querySelector('#scene').offsetHeight-1)<.02));
  await click('#fit');
  assert.equal(await page.locator('#pin').isVisible(),true);
  assert.equal(await page.locator('#object-pin').isVisible(),true);
  await page.screenshot({path:'bnn24-ci-captures/'+label+'-plateau.png'});
  await click('#pin');
  assert.equal(await page.locator('#panel').isVisible(),true);
  assert.equal(await page.locator('#journal-content').isVisible(),true);
  assert.equal(await page.locator('#stage').getAttribute('data-effects'),'off');
  assert.equal(await page.locator('#observatory').getAttribute('href'),'https://benoitlub.github.io/blacklace-echo/coastal-walk/#observatory');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#panel').isVisible(),false);
  await click('#object-pin');
  assert.equal(await page.locator('#object-content').isVisible(),true);
  assert.equal(await page.locator('#journal-content').isVisible(),false);
  await page.screenshot({path:'bnn24-ci-captures/'+label+'-pupitre.png'});
  await click('#close');
  await click('#object');assert.equal(await page.locator('#panel-title').innerText(),'Pupitre BNN24');await click('#close');
  await click('#nav');await ready('facade-nuit.png',576);
  assert.equal(await page.locator('#exit').isVisible(),true);
  assert.ok(page.url().endsWith('#seuil'));
  await page.goBack();await ready('plateau.webp',1024);
  assert.equal(await page.locator('audio,video').count(),0);
  assert.deepEqual(errors,[]);
  assert.deepEqual(external,[]);
  console.log('PASS BNN24 '+label+' '+width+'×'+height+': actual browser entry/day/night/plateau/objects/effects/reduced motion/local exit, zero external requests');
  await ctx.close();
 }
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve))}
