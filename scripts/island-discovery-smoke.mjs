import {chromium} from '@playwright/test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const server=process.env.ISLAND_URL?null:spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--port','8080','--host','127.0.0.1'],{stdio:'ignore'});
if(server)for(let i=0;i<50;i++){try{if((await fetch(base)).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
try{for(const [device,width,height] of [['mobile',393,851],['desktop',1440,900]]){
 const ctx=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference'});let offline=false;
 await ctx.route('**/api/sherlock/public-feed',r=>offline?r.fulfill({status:503}):r.fulfill({json:{world:{hour:12,feuch:0},residents:[{id:'marty',place:'rotas',available:true,occupation:'chat'},{id:'natasha',place:'institute',available:false,occupation:'rest'}],entries:[],dialogues:[],signals:[]}}));
 await ctx.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-feuch',night:true}}));
 const page=await ctx.newPage();const errors=[];const missing=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/rotas/'))missing.push(r.url())});
 await page.goto(base+'island/');await page.locator('#resident-guide').click();
 await page.getByRole('button',{name:'Rejoindre Marty · Rotas',exact:true}).click();
 const frame=page.frameLocator('#scene');const meeting=frame.getByRole('dialog',{name:'Rencontre avec Marty',exact:true});await meeting.waitFor();
 await meeting.getByRole('button',{name:'Pour commencer : le village de Rotas',exact:true}).click();assert.match(await meeting.locator('.bl-resident-reply').innerText(),/marché/);
 await meeting.getByRole('button',{name:'Fermer la rencontre',exact:true}).click();await page.screenshot({path:`artifacts/rotas-five-planes-${device}.png`});
 await page.locator('#resident-guide').click();assert.equal(await page.getByRole('button',{name:/Rejoindre Natasha/}).count(),0);
 await page.getByText('Marty · Pour commencer : le village de Rotas',{exact:true}).click();assert.match(await page.locator('#resident-guide-dialog').innerText(),/marché/);
 await page.getByRole('button',{name:'Fermer',exact:true}).click();offline=true;await page.locator('#resident-guide').click();await page.getByText(/Le signal des habitants est indisponible/).waitFor();assert.equal(await page.locator('#resident-guide-dialog details').count(),2);await page.getByRole('button',{name:'Fermer',exact:true}).click();offline=false;
 await frame.getByRole('button',{name:'Maison de l’Œil',exact:true}).click();await frame.locator('.rotas-visit[data-scene="eye-inside"]').waitFor();await frame.getByRole('button',{name:'Observer la mosaïque',exact:true}).click();await frame.getByRole('button',{name:'Garder cette observation',exact:true}).click();await frame.getByRole('button',{name:'Fermer le détail',exact:true}).click();await frame.getByRole('button',{name:'Retour sur la place',exact:true}).click();
 await frame.getByRole('button',{name:'Salon de thé',exact:true}).click();await frame.getByRole('button',{name:'Entrer dans le salon',exact:true}).click();await frame.locator('.rotas-visit[data-scene="tea-inside"]').waitFor();await frame.getByRole('button',{name:'Ressortir sur la terrasse',exact:true}).click();await frame.getByRole('button',{name:'Vers les escaliers',exact:true}).click();await frame.getByRole('button',{name:'Monter aux balcons',exact:true}).click();
 await page.screenshot({path:`artifacts/rotas-balcony-${device}.png`});
 await frame.getByRole('button',{name:'Vers l’autre rive de l’île',exact:true}).click();await frame.getByRole('link',{name:'Loft de Natasha',exact:true}).click();await frame.getByRole('heading',{name:'Le loft de Natasha',exact:true}).waitFor();
 await frame.getByRole('link',{name:'Vers Lolo',exact:true}).click();await frame.getByRole('heading',{name:'La maison bulle de Lolo',exact:true}).waitFor();await frame.getByRole('link',{name:'Vers le FeuchLab',exact:true}).click();await frame.getByRole('heading',{name:'Le FeuchLab de Nikolas',exact:true}).waitFor();
 await frame.getByRole('link',{name:'Continuer vers la Fournaise',exact:true}).click();await frame.locator('#world[data-scene="furnace"]').waitFor();await frame.locator('#enter').click();await frame.getByRole('link',{name:'FeuchLab de Nikolas ↗',exact:true}).click();await frame.getByRole('heading',{name:'Le FeuchLab de Nikolas',exact:true}).waitFor();await frame.getByRole('link',{name:'Retour à Rotas',exact:true}).click();
 await frame.locator('[data-parallax-plane="4"]').waitFor();assert.equal(await frame.locator('[data-parallax-plane]').count(),5);
 const token=await page.evaluate(()=>window.discoveryToken='same-shell');await frame.getByRole('link',{name:'← Port de Porsa Rotas',exact:true}).click();await frame.locator('#port').waitFor();assert.equal(await page.evaluate(()=>window.discoveryToken),token);
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);console.log(`PASS ${device}: resident travel, story notebook/offline, real rest, 3 Rotas interiors, 3 island homes, return paths, 5 planes`);await ctx.close();
}}finally{await browser.close();server?.kill()}
