import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser=await chromium.launch({args:["--no-sandbox","--enable-unsafe-swiftshader"]});
try {
  for(const [width,height] of [[390,844],[844,390],[1280,800]]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:width<1000,isMobile:width<1000});
    await context.route("**/*",route=>route.request().url().startsWith("http://127.0.0.1:8080/")?route.continue():route.abort());
    const page=await context.newPage();
    await page.goto("http://127.0.0.1:8080/blacklace-echo/?route=%2Fatelier-eddy");
    await page.getByText("Modèle 3D de la place de Rotas",{exact:false}).waitFor({timeout:30000});
    assert.equal(await page.locator(".eddy-rotas canvas").count(),1);
    await page.getByRole("button",{name:"Tourner en 3D"}).click();
    await page.getByRole("button",{name:"Vue en plan"}).click();
    await page.getByRole("button",{name:"Rotas · modèle 3D"}).count();
    await page.getByRole("button",{name:"Île · vue générale"}).click();
    const svg=page.getByLabel("Plan interactif des lieux");
    await svg.waitFor();
    assert.equal(await svg.locator("g[role=button]").count(),15);
    assert.equal(await svg.locator("polyline").count(),19);
    const remaining=page.getByTestId("eddy-remaining");
    const initial=Number((await remaining.innerText()).match(/^\d+/)[0]);
    assert.ok(initial>20);
    assert.equal(initial,await page.locator(".eddy-inventory-list button").count());
    assert.match(await page.locator(".eddy-count-detail").innerText(),/15 lieux · 19 liaisons/);
    await page.getByRole("button",{name:"Agrandir la carte"}).click();
    const box=await page.locator(".eddy-workspace").boundingBox();
    assert.ok(box.width>=width-2&&box.height>=height-2,"Large workspace fills viewport");
    assert.ok(await remaining.isVisible());
    await page.getByRole("button",{name:"Zoom avant"}).click();
    const zoomBox=await svg.getAttribute("viewBox");
    assert.notEqual(zoomBox,"0 0 720 480");
    await page.getByRole("button",{name:"Réinitialiser le zoom"}).click();
    await page.getByRole("button",{name:"Étapes",exact:true}).click();
    await page.getByRole("button",{name:/^Jardin des champignons/}).click();
    assert.equal(await page.locator(".eddy-inventory").isVisible(),false);
    const pt=await svg.evaluate(el=>{const p=el.createSVGPoint();p.x=345;p.y=170;const c=p.matrixTransform(el.getScreenCTM());return {x:c.x,y:c.y};});
    if(width<1000) await page.touchscreen.tap(pt.x,pt.y); else await page.mouse.click(pt.x,pt.y);
    assert.equal(await svg.locator("g[role=button]").count(),16);
    assert.equal(Number((await remaining.innerText()).match(/^\d+/)[0]),initial-1);
    await page.getByRole("button",{name:"Quitter le plein écran"}).click();
    assert.ok(await remaining.isVisible());
    await page.waitForTimeout(500);
    await page.reload();await page.getByRole("button",{name:"Île · vue générale"}).click();await svg.waitFor();
    assert.equal(await svg.locator("g[role=button]").count(),16,"Local placements are retained");
    assert.equal(Number((await remaining.innerText()).match(/^\d+/)[0]),initial-1);
    console.log("PASS Eddy large map / live inventory / placement / retained plan",width,height);
    await context.close();
  }
} finally { await browser.close(); }
