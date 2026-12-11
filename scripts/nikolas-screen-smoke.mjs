import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const base=process.env.ISLAND_URL||"http://127.0.0.1:8080/blacklace-echo/";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
try{
 for(const reduced of [false,true]){
  const context=await browser.newContext({viewport:{width:393,height:851},hasTouch:true,reducedMotion:reduced?"reduce":"no-preference"});
  await context.route("**/api/aloisia/ambience",r=>r.fulfill({json:{phase:"phase-feuch",night:false}}));
  await context.route("**/api/sherlock/public-feed",r=>r.fulfill({json:{entries:[],residents:[]}}));
  await context.addInitScript(()=>{
   window.audioContexts=[];
   const Original=window.AudioContext;
   window.AudioContext=class extends Original{constructor(...x){super(...x);window.audioContexts.push(this);}};
  });
  const page=await context.newPage();
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.goto(base+"island/");
  const host=page.frameLocator("#scene");
  await host.locator("#arrival-intro").click();
  await host.locator("#enter-without-camera").click();
  await page.waitForFunction(()=>window.audioContexts.length===2&&window.audioContexts.every(c=>c.state==="running"));
  const unwanted=[];
  page.on("request",r=>{if(r.url().includes("/assets/audio/liquid-flame.ogg"))unwanted.push(r.url());});
  await page.evaluate(()=>window.blacklaceImmersion.navigate("map?place=max"));
  const screen=host.locator(".max-nikolas-screen");
  await screen.waitFor();
  const frame=page.frames().find(f=>f.url().includes("place=max"));
  if(!reduced){
   await frame.waitForFunction(()=>document.querySelector(".max-nikolas-screen")?.dataset.audioActive==="true");
   const before=await screen.evaluate(canvas=>canvas.toDataURL());
   await frame.waitForFunction(image=>document.querySelector(".max-nikolas-screen").toDataURL()!==image,before);
   await page.locator("#sound").press("Enter");
   await frame.waitForFunction(()=>document.querySelector(".max-nikolas-screen")?.dataset.audioActive==="false");
   const still=await screen.evaluate(canvas=>canvas.toDataURL());
   await page.waitForTimeout(200);
   assert.equal(await screen.evaluate(canvas=>canvas.toDataURL()),still);
  }else{
   assert.equal(await screen.getAttribute("data-audio-active"),"false");
   const still=await screen.evaluate(canvas=>canvas.toDataURL());
   await page.waitForTimeout(250);
   assert.equal(await screen.evaluate(canvas=>canvas.toDataURL()),still);
  }
  assert.equal(await page.evaluate(()=>window.audioContexts.length),2,"no new audio context");
  await host.locator(".max-beach-marker").press("Enter");
  await screen.waitFor({state:"detached"});
  await host.locator(".max-beach-marker").press("Enter");
  await screen.waitFor();
  assert.deepEqual(unwanted,[],"no rejected recording plays at Max Liberty");
  assert.deepEqual(errors,[]);
  console.log(`PASS Nikolas: ${reduced?"reduced-motion still image":"audio-reactive pixels and silence on mute"}, no extra audio context, screen removed on beach`);
  await context.close();
 }
} finally {await browser.close();}
