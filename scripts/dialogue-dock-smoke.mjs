import assert from 'node:assert/strict';
import { chromium } from '@playwright/test';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--enable-unsafe-swiftshader']});
const names = ['max', 'marty', 'ludmila', 'marie-jeanne'];
try {
  for (const [width, height] of [[820,360], [393,851]]) {
    const landscape = width > height;
    const context = await browser.newContext({viewport:{width,height}, reducedMotion:'reduce',isMobile:true,hasTouch:true,deviceScaleFactor:2});
    await context.route('**/api/sherlock/public-feed', route=>route.fulfill({
      json:{world:{hour:16,feuch:0},entries:names.map(actor=>({id:'dock:'+actor,cycle:1,actor,kind:'waited',place:'rotas'})),residents:names.map(id=>({id,place:'rotas',available:true,occupation:null})),dialogues:[],signals:[]},
      headers:{'access-control-allow-origin':'*'}
    }));
    const page = await context.newPage();
    const check = async(panel,{dialogue=true}={}) => {
      await panel.waitFor();
      const bounds = await panel.boundingBox();
      assert.ok(bounds.y >= height * (landscape ? .59 : .57), JSON.stringify(bounds));
      assert.ok(bounds.height <= height * (landscape ? .37 : .34), JSON.stringify(bounds));
      assert.ok(height-bounds.y-bounds.height <= (landscape?12:70), JSON.stringify(bounds));
      if(dialogue){
        const input = panel.getByRole('textbox',{name:'Votre message'});
        await input.waitFor();
        const field = await input.boundingBox();
        assert.ok(field.y >= bounds.y && field.y+field.height <= bounds.y+bounds.height, 'composer stays in view');
        await input.fill('Bonjour');
        assert.equal(await input.inputValue(),'Bonjour');
      }
    };
    await page.goto(base+'map?place=rotas');
    await page.getByRole('button',{name:/Habitants · [1-9]/}).click();
    await page.locator('.rv-resident-list').getByRole('button',{name:'Max',exact:true}).click();
    await check(page.locator('.rv-note'));
    await page.locator('.rv-note').getByRole('button',{name:'Saluer',exact:true}).click();
    await page.locator('.rv-note').getByText(/Bonjour. Je suis Max/).waitFor();
    await page.getByRole('button',{name:'Fermer le détail'}).click();
    await page.locator('.rv-note').waitFor({state:'hidden'});
    await page.getByRole('button',{name:/Habitants · [1-9]/}).click();
    await page.locator('.rv-resident-list').getByRole('button',{name:'Marty',exact:true}).click();
    await check(page.getByRole('dialog',{name:'Rencontre avec Marty',exact:true}));
    await page.keyboard.press('Escape');
    await page.getByRole('dialog',{name:'Rencontre avec Marty',exact:true}).waitFor({state:'hidden'});
    await page.goto(base+'map?place=max');
    await page.locator('.max-talk-marker').click();
    await check(page.locator('.max-dialogue'));
    await page.locator('.max-dialogue').getByRole('button',{name:'Voir les cocktails'}).click();
    await page.locator('.max-dialogue').waitFor({state:'hidden'});
    await page.locator('.max-tablet-hotspot[aria-expanded=true]').waitFor();
    await page.goto(base+'coastal-walk/#refuge');
    await page.locator('#enter').click();
    await page.getByRole('button',{name:'Parler à Slobodane',exact:true}).click();
    await check(page.locator('.sl-menu'));
    await page.locator('.sl-menu').getByText('Les mixtures de Slobodane',{exact:true}).click();
    await page.locator('.sl-menu .sl-choice').first().click();
    await page.locator('.sl-menu .sl-taste:enabled').waitFor();
    await page.locator('.sl-menu').getByRole('button',{name:'Fermer le dialogue',exact:true}).click();
    await page.locator('.sl-menu').waitFor({state:'hidden'});
    console.log(`PASS ${width}×${height}: Rotas, rencontres, Max et le refuge, bandeau bas et commandes utilisables`);
    await context.close();
  }
} finally { await browser.close(); }
