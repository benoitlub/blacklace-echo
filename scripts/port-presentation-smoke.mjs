import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--disable-webgl']});
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
try {
  for (const [viewport,motion] of [[{width:390,height:844},'reduce'],[{width:844,height:390},'no-preference']]) {
    const context=await browser.newContext({viewport,hasTouch:true,reducedMotion:motion});
    let traffic=0;
    await context.route('**/api/sherlock/visitor-count', route=>{if(route.request().method()==='POST')traffic++;return route.fulfill({status:200,json:{entries:0}})});
    const page=await context.newPage();
    await page.goto(base+'island/?qa=1');
    const scene=page.frameLocator('#scene'), port=scene.locator('#port');
    const dialog=scene.getByRole('dialog',{name:'Présentation de Blacklace Island'});
    const open=scene.getByRole('button',{name:'Visite automatique de l’île'});
    await open.tap();
    await dialog.waitFor();
    await dialog.getByText('1 / 14',{exact:true}).waitFor();
    await dialog.locator('[id="port-presentation-art"]').evaluate(image=>image.decode());
    assert.match(await dialog.locator('#port-presentation-title').textContent(),/Porsa Rotas/);
    const locations=new Set([await dialog.locator('#port-presentation-art').getAttribute('src')]);
    assert.equal(await scene.locator('#port-presentation-play').getAttribute('aria-pressed'),String(motion==='no-preference'));
    if(motion==='no-preference'){
      await dialog.getByText('2 / 14',{exact:true}).waitFor({timeout:10000});
      await dialog.getByRole('button',{name:'Pause',exact:true}).tap();
      assert.equal(await scene.locator('#port-presentation-play').getAttribute('aria-pressed'),'false');
    }
    // Return to the first image then inspect every deployed public asset.
    if(motion==='no-preference')await dialog.getByRole('button',{name:'Vue précédente'}).tap();
    await dialog.getByText('1 / 14',{exact:true}).waitFor();
    for(let i=2;i<=14;i++){
      await dialog.getByRole('button',{name:'Vue suivante'}).tap();
      await dialog.getByText(i+' / 14',{exact:true}).waitFor({timeout:15000});
      const image=dialog.locator('#port-presentation-art');
      assert.ok(await image.evaluate(el=>el.complete&&el.naturalWidth>0));
      locations.add(await image.getAttribute('src'));
    }
    assert.equal(locations.size,14);
    for(const ctrl of ['Retour au port','Lecture','Vue suivante','Vue précédente']){
      const box=await dialog.getByRole('button',{name:ctrl,exact:true}).boundingBox();
      assert.ok(box&&box.width>=44&&box.height>=44&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width&&box.y+box.height<=viewport.height,JSON.stringify(box));
    }
    await dialog.getByRole('button',{name:'Retour au port'}).tap();
    assert.equal(await dialog.isVisible(),false);
    assert.equal(await port.getAttribute('data-phase'),'quay');
    assert.equal(await open.isVisible(),true);
    assert.equal(traffic,0,'preview is not a visitor arrival');
    // The usual arrival remains accessible, including the optional gallery on the quay.
    await scene.getByRole('button',{name:'Aller directement au quai'}).tap();
    await scene.locator('#port[data-phase="dock"]').waitFor();
    await scene.getByRole('button',{name:'Visite automatique',exact:true}).tap();
    await dialog.waitFor();
    await dialog.getByRole('button',{name:'Retour au port'}).tap();
    assert.equal(await port.getAttribute('data-phase'),'dock');
    assert.equal(await scene.getByRole('button',{name:'Marcher vers la guérite →'}).isVisible(),true);
    await context.close();
  }
  console.log('Présentation du port : 14 visuels, lecture, arrêt, portrait/paysage, retour sans raccourci');
} finally { await browser.close(); }
