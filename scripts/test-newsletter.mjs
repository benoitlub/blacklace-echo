import assert from "node:assert/strict";
import {createServer} from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {chromium} from "@playwright/test";
import {gazetteConfig} from "../public/newsletter/config.mjs";
assert.equal(gazetteConfig.emailEnabled,true);assert.equal(gazetteConfig.tokenActionsEnabled,true);
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"../public");
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,"http://127.0.0.1"),prefix="/blacklace-echo/";
 if(!url.pathname.startsWith(prefix)){res.writeHead(404);res.end();return;}
 let file=url.pathname.slice(prefix.length);
 if(file.endsWith("/"))file+="index.html";
 if(!/^newsletter\/(index\.html|gazette\.css|gazette\.mjs|config\.mjs|feed\.xml|invitations\.mjs|images\/(?:reboot|plateau|birdy)\.jpg)$/.test(file)){res.writeHead(404);res.end();return;}
 const body=await fs.readFile(path.join(root,file));
 const mime={".mjs":"text/javascript",".css":"text/css",".html":"text/html; charset=utf-8",".xml":"application/rss+xml; charset=utf-8",".jpg":"image/jpeg"}[path.extname(file)];
 res.writeHead(200,{"Content-Type":mime,"Cache-Control":"no-store"});res.end(body);
});
await new Promise(r=>server.listen(0,"127.0.0.1",r));
const origin="http://127.0.0.1:"+server.address().port,url=origin+"/blacklace-echo/newsletter/";
const token="a".repeat(64);
let browser;
try{
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 const bnn24=await fs.readFile(path.join(root,"bnn24-studios/index.html"),"utf8");
 assert.match(bnn24,/id="newsletter"[^>]+href="\.\.\/newsletter\/\?from=bnn24"/);
 for(const [w,h] of [[390,844],[844,390],[1280,720]]){
  const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w===390,hasTouch:w===390});
  const external=[],errors=[];await c.route("**/*",route=>{if(new URL(route.request().url()).origin!==origin){external.push(route.request().url());return route.abort();}return route.continue();});
  // Exercise the disabled client flags explicitly, preserving the previous zero-request test.
  await c.route("**/newsletter/config.mjs",route=>route.fulfill({contentType:"text/javascript",body:"export const gazetteConfig="+JSON.stringify({...gazetteConfig,emailEnabled:false,tokenActionsEnabled:false})}));
  const p=await c.newPage();p.on("pageerror",e=>errors.push(String(e)));
  await p.goto(url+"?from=mj");
  assert.equal(await p.locator("#signup").isVisible(),false);
  assert.match(await p.locator("#email-status").innerText(),/pas encore ouverte/);
  assert.equal(await p.locator("#rss").getAttribute("href"),"./feed.xml");
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  const feed=await p.evaluate(async()=>{const r=await fetch("./feed.xml");const doc=new DOMParser().parseFromString(await r.text(),"application/xml");return {status:r.status,error:!!doc.querySelector("parsererror"),items:doc.querySelectorAll("item").length,description:doc.querySelector("item description")?.textContent,archive:doc.querySelectorAll("item description")[1]?.textContent,guids:[...doc.querySelectorAll("item guid")].map(e=>e.textContent)}});
  assert.equal(feed.status,200);assert.equal(feed.error,false);assert.equal(feed.items,2);assert.deepEqual(feed.guids,["blacklace-gazette-2027-01-01","blacklace-gazette-2026-12-30"]);assert.match(feed.description,/17h30 à 18h00, heure de Paris/);assert.match(feed.archive,/20h30/);assert.match(feed.archive,/pas des rendez-vous à venir/);assert.match(await p.locator("#edition-01").innerText(),/Édition archivée/);
  await p.evaluate(()=>Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:()=>Promise.reject(Error("denied"))}}));
  await p.locator("#copy-rss").click();await p.locator("#rss-fallback").waitFor();
  assert.equal(await p.locator("#rss-fallback").inputValue(),url+"feed.xml");assert.equal(await p.locator("#rss-fallback").evaluate(e=>e.selectionStart===0&&e.selectionEnd===e.value.length),true);
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth===innerWidth),true);
  const invitation=await p.evaluate(async()=>{const {createNewsletterInvitation}=await import("./invitations.mjs");const a=createNewsletterInvitation("quai");return {href:a.href,text:a.textContent}});
  assert.match(invitation.href,/newsletter\/\?from=quai$/);assert.match(invitation.text,/Gazette/);
  for(const [i,fragment] of ["confirm="+token,"unsubscribe="+token,"confirm=bad","confirm="+token+"&unsubscribe="+token,"confirm="+token+"&confirm="+token].entries()){
   await p.goto(url+"?closed="+i+"#"+fragment);
   await p.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("Aucune demande"));
   assert.equal(new URL(p.url()).hash,"");assert.equal(await p.locator("#token-panel").isVisible(),false);assert.equal(await p.locator("#signup").isVisible(),false);
   // Even a programmatic click on hidden controls cannot emit any request.
   await p.locator("#token-action").evaluate(e=>e.click());await p.locator("#signup").evaluate(e=>{e.hidden=false;e.dispatchEvent(new Event("submit",{cancelable:true}));});
  }
  assert.deepEqual(external,[]);assert.deepEqual(errors,[]);await c.close();
 }
 // Exercise the real enabled config on both orientations. Exact API requests are intercepted in-browser; nothing reaches production.
 for(const [w,h] of [[390,844],[844,390]]){
 const c=await browser.newContext({viewport:{width:w,height:h},isMobile:true,hasTouch:true});
 const calls=[],errors=[],external=[];
 let unavailable=false, malformed=false, wrongConsent=false, emailEnabled=true, tokenActionsEnabled=true;
 await c.route("**/*",async route=>{
  const u=new URL(route.request().url()),api=new URL(gazetteConfig.endpoint);
  if(u.origin===api.origin&&u.pathname.startsWith(api.pathname+"/")){
   const request=route.request(),p=u.pathname.slice(api.pathname.length),headers={"access-control-allow-origin":origin,"access-control-allow-methods":"GET, POST, OPTIONS","access-control-allow-headers":"content-type"};
   if(request.method()==="OPTIONS")return route.fulfill({status:204,headers});
   calls.push({p,method:request.method(),body:request.postDataJSON()});
   if(p==="/status"){assert.equal(request.method(),"GET");return route.fulfill({headers,status:unavailable?503:200,json:unavailable?{status:"closed"}:{status:"accepting",consentVersion:wrongConsent?"wrong-version":"blacklace-gazette-consent-v1"}});}
   assert.equal(request.method(),"POST");assert.ok(["/request","/confirm","/unsubscribe"].includes(p),p);
   if(malformed)return route.fulfill({headers,status:503,json:{status:"failed"}});
   return route.fulfill({headers,status:p==="/request"?202:200,json:{status:({"/request":"request-accepted","/confirm":"confirmed","/unsubscribe":"unsubscribed"})[p]}});
  }
  if(u.origin!==origin){external.push(u.href);return route.abort();}
  if(u.pathname.endsWith("/config.mjs")&&(!emailEnabled||!tokenActionsEnabled))return route.fulfill({contentType:"text/javascript",body:"export const gazetteConfig="+JSON.stringify({...gazetteConfig,emailEnabled,tokenActionsEnabled})});
  return route.continue();
 });
 const p=await c.newPage();p.on("pageerror",e=>errors.push(String(e)));
 await p.goto(url+"?from=bnn24");await p.locator("#signup").waitFor();
 await p.locator("#email").fill("fixture@example.invalid");await p.locator('#signup button[type=submit]').click();
 assert.equal(calls.filter(x=>x.p==="/request").length,0,"unchecked consent must not submit");
 await p.locator('input[name=consent]').check();await p.locator('#signup button[type=submit]').click();
 await p.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("pas encore abonné"));
 assert.deepEqual(calls.find(x=>x.p==="/request").body,{email:"fixture@example.invalid",consent:true,consentVersion:"blacklace-gazette-consent-v1"});
 // A place is sent only after optional separate consent.
 await p.goto(url+"?from=birdy");await p.locator("#signup").waitFor();await p.locator("#email").fill("second-fixture@example.invalid");await p.locator("input[name=consent]").check();await p.locator("input[name=sourcePermission]").check();await p.locator('#signup button[type=submit]').click();await p.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("pas encore abonné"));
 assert.deepEqual(calls.filter(x=>x.p==="/request").at(-1).body,{email:"second-fixture@example.invalid",consent:true,consentVersion:"blacklace-gazette-consent-v1",source:"birdy"});
 await p.goto(url+"#confirm="+token);await p.locator("#token-panel").waitFor();
 assert.equal(calls.filter(x=>x.p==="/confirm").length,0,"email scanner must not confirm automatically");
 assert.equal(new URL(p.url()).hash,"");
 await p.locator("#token-action").click();await p.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("abonnement à la Gazette est confirmé"));
 assert.equal(calls.filter(x=>x.p==="/confirm").length,1);
 await p.goto(url+"?u=1#unsubscribe="+token);await p.locator("#token-panel").waitFor();assert.equal(calls.filter(x=>x.p==="/unsubscribe").length,0);
 await p.locator("#token-action").click();await p.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("désinscription est prise en compte"));
 assert.equal(calls.filter(x=>x.p==="/unsubscribe").length,1);
 // Existing subscriber actions remain possible independently when new opt-in is closed.
 emailEnabled=false;
 const beforeOptOut=calls.length;
 await p.goto(url+"?registration-closed=1#unsubscribe="+token);
 await p.locator("#token-panel").waitFor();
 assert.equal(calls.length,beforeOptOut);
 await p.locator("#token-action").click();
 await p.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("désinscription est prise en compte"));
 assert.equal(calls.at(-1).p,"/unsubscribe");
 assert.equal(calls.at(-1).method,"POST");
 // Never accept new subscriptions without confirmation service.
 emailEnabled=true;tokenActionsEnabled=false;
 const beforeNoConfirm=calls.length;
 await p.goto(url+"?confirmation-closed=1");
 assert.equal(await p.locator("#signup").isVisible(),false);assert.equal(calls.length,beforeNoConfirm);
 tokenActionsEnabled=true;unavailable=true;
 await p.goto(url+"?disabled=1");await p.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("momentanément indisponible"));
 assert.equal(await p.locator("#signup").isVisible(),false);
 unavailable=false;wrongConsent=true;await p.goto(url+"?wrong-consent=1");await p.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("momentanément indisponible"));assert.equal(await p.locator("#signup").isVisible(),false);
 wrongConsent=false;malformed=true;await p.goto(url+"?failed=1");await p.locator("#signup").waitFor();await p.locator("#email").fill("fixture@example.invalid");await p.locator("input[name=consent]").check();await p.locator('#signup button[type=submit]').click();
 await p.waitForFunction(()=>document.querySelector("#email-status").textContent.includes("pas pu vérifier"));
 assert.equal(await p.locator("#signup").isVisible(),true);assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
 await c.close();
 }
 console.log("PASS Gazette: portrait, paysage, desktop / RSS XML / BNN24 et quai / opt-in et confirmation explicite / désinscription / échec fail-closed / aucune requête externe");
}finally{await browser?.close();await new Promise(r=>server.close(r));}
