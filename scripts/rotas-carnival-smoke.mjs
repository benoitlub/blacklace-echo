import { chromium, devices } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";

const base = process.env.ISLAND_URL || "http://127.0.0.1:8080/blacklace-echo/";
const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const start = Date.parse("2026-12-31T19:30:00Z");
const end = Date.parse("2026-12-31T19:35:00Z");
mkdirSync("artifacts", { recursive: true });
try {
  for (const [name, profile, reducedMotion, route, scene] of [
    ["portrait", {...devices["Pixel 7"], viewport:{width:393,height:800}}, "no-preference", "map?place=rotas", "square"],
    ["landscape", {...devices["Pixel 7"], viewport:{width:820,height:390}}, "no-preference", "map?place=rotas&room=boutiques", "shop"],
    ["reduced", {viewport:{width:390,height:844}}, "reduce", "map?place=rotas", "square"],
  ]) {
    const context = await browser.newContext({...profile, reducedMotion, serviceWorkers:"block"});
    await context.route("**/api/aloisia/ambience", r => r.fulfill({json:{phase:"phase-feuch",night:true}}));
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.clock.setFixedTime(new Date(start - 60000));
    await page.goto(base + route, {waitUntil:"domcontentloaded"});
    const visit = page.locator(`.rotas-visit[data-scene="${scene}"]`);
    await visit.waitFor();
    await page.locator("img.rv-scene").first().evaluate(img => img.decode());
    const overlay = visit.locator("[data-rotas-carnival]");
    const party=visit.locator("canvas.rv-party-filter");
    await page.waitForTimeout(2500);
    assert.equal(await overlay.count(),0,"nothing before event");assert.equal(await party.count(),0);
    await page.clock.setFixedTime(new Date(start));
    await page.waitForTimeout(1000);
    await overlay.waitFor();
    assert.equal(await overlay.getAttribute("data-rotas-carnival"),"carnaval-rotas-2026-12-31");
    await page.clock.setFixedTime(new Date(start+5000));await party.waitFor();await page.waitForFunction(()=>{const e=document.querySelector("canvas.rv-party-filter");return e&&e.getContext("2d").getImageData(0,0,e.width,e.height).data.some((x,i)=>i%4===3&&x>0)});
    assert.equal(await party.evaluate(e=>getComputedStyle(e).pointerEvents),"none");const firstParty=await party.evaluate(e=>e.toDataURL());await page.clock.setFixedTime(new Date(start+9000));await page.waitForTimeout(300);assert.equal(firstParty===await party.evaluate(e=>e.toDataURL()),reducedMotion==="reduce");
    assert.equal(await overlay.locator(".rv-carnival-float").count(),3);
    assert.equal(await overlay.locator(".rv-carnival-mote").count(),6);
    assert.equal(await overlay.evaluate(el=>getComputedStyle(el).pointerEvents),"none");
    assert.equal(await overlay.locator(".rv-carnival-float").first().evaluate(el=>getComputedStyle(el).animationName), reducedMotion === "reduce" ? "none" : "rv-carnival-procession");
    assert.equal(await overlay.evaluate(el=>el.parentElement.classList.contains("rv-canvas")),true,"camera-plane anchoring");
    const onscreen = await overlay.locator(".rv-carnival-float").evaluateAll(els=>els.some(el=>{const b=el.getBoundingClientRect();return b.width>0 && b.height>0 && b.left<innerWidth && b.right>0 && b.top<innerHeight && b.bottom>0;}));
    assert.ok(onscreen,"at least one actual float in viewport");
    assert.equal(await overlay.locator("audio,video,button,a").count(),0);
    // Compare actual plane bounds (not viewport fixed) before and after the documented zoom keyboard gesture.
    const before = await overlay.boundingBox();
    assert.ok(before.width>0 && before.height>0);
    await page.locator(".rv-viewport").press("+");
    await page.waitForTimeout(800);
    const after = await overlay.boundingBox();
    const canvas = await page.locator(".rv-canvas").boundingBox();
    assert.ok(after.width>before.width*1.1);
    assert.ok(Math.abs(after.width-canvas.width)<2 && Math.abs(after.x-canvas.x)<2);
    await page.locator(".rv-viewport").press("Home");
    await page.waitForTimeout(800);
    await page.screenshot({path:`artifacts/carnival-${name}.png`});
    await page.clock.setFixedTime(new Date(end-500));
    await page.waitForTimeout(600);
    assert.equal(await overlay.count(),1,"active right before end");
    await page.clock.setFixedTime(new Date(end));
    await page.waitForTimeout(1000);
    await overlay.waitFor({state:"detached"});await party.waitFor({state:"detached"});
    assert.equal(errors.length,0,errors.join("\n"));
    await context.close();
  }
  const interiorContext=await browser.newContext({serviceWorkers:"block"});
  const interior = await interiorContext.newPage();
  await interior.clock.setFixedTime(new Date(start+30000));
  await interior.goto(base+"map?place=rotas&room=librairie",{waitUntil:"domcontentloaded"});
  await interior.locator('.rotas-visit[data-scene="bookshop"]').waitFor();
  await interior.waitForTimeout(1000);
  assert.equal(await interior.locator("[data-rotas-carnival]").count(),0,"unconfigured interior stays untouched");
  await interiorContext.close();
  const context = await browser.newContext({serviceWorkers:"block"});
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(start+30000));
  await page.route("**/blacklace-events.mjs",r=>r.abort());
  await page.goto(base+"map?place=rotas", {waitUntil:"domcontentloaded"});
  await page.locator(".rotas-visit").waitFor();
  await page.locator("img.rv-scene").first().evaluate(img=>img.decode());
  await page.waitForTimeout(1200);
  assert.equal(await page.locator("[data-rotas-carnival]").count(),0,"missing manifest must not enable an event");
  await context.close();
  console.log("Carnival browser smoke: square portrait/reduced; shop landscape; schedule boundary, camera zoom, fail-closed.");
} finally { await browser.close(); }
