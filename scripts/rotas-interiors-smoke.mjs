import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH || undefined,
  args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const openBag = async (bagPage) => {
  await bagPage.locator('#island-bag').tap();
  await bagPage.getByRole('button',{name:'Manger · Mycélium test'}).tap();
};
try {
  for (const [phase, width, height, embedded] of [['day',393,851,false],['night',851,393,true]]) {
    const context = await browser.newContext({viewport:{width,height},isMobile:true,hasTouch:true});
    await context.addInitScript(hour => {
      const current = new Date();
      current.setHours(hour,0,0,0);
      Date.prototype.getHours = () => hour;
      Date.prototype.getMonth = () => 11;
      Date.prototype.getDate = () => 24;
      const key = 'blacklace.finds.v1';
      if (!localStorage.getItem(key)) localStorage.setItem(key,JSON.stringify({smoke:{name:'Mycélium test',kind:'mushroom',scene:'test'}}));
    }, phase === 'night' ? 22 : 14);
    // Simulate the real report: the original standalone WebP is unavailable.
    await context.route('**/assets/rotas/rotas-christmas-tree.webp*', r => r.fulfill({status:404,body:'missing'}));
    await context.route('**/api/aloisia/ambience', r => r.fulfill({json:{phase:'phase-feuch',night:phase === 'night'}}));
    await context.route('**/api/sherlock/public-feed', r => r.fulfill({json:{entries:[],residents:[]}}));
    const page = await context.newPage();
    await page.goto(embedded ? base+'island/#map%3Fplace%3Drotas' : base+'map?place=rotas');
    const scene = embedded ? page.frameLocator('#scene') : page;
    if (embedded) { await scene.locator('.rotas-visit').waitFor(); await page.locator('#enter').tap(); }
    const find = name => scene.getByRole('button',{name,exact:true});
    const verify = async name => {
      const view = scene.locator(`.rotas-visit[data-scene="${name}"]`);
      const master = view.locator('img.rv-scene:not([alt=""])');
      await master.evaluate(img => img.decode());
      assert.ok((await master.getAttribute('src')).endsWith(`/${name}${phase === 'night' ? '-night':''}.webp`));
      return master;
    };
    const tree = scene.locator('.rv-christmas');
    await tree.waitFor({state:'visible'});
    const foliage = tree.locator('img.rv-christmas-foliage');
    const treeAsset = await foliage.evaluate(async img => {await img.decode(); return {width:img.naturalWidth,clip:getComputedStyle(img).clipPath,pointer:getComputedStyle(img).pointerEvents,rect:img.getBoundingClientRect().toJSON()};});
    assert.ok(treeAsset.width>0 && treeAsset.clip.startsWith('polygon('));
    assert.match(await foliage.getAttribute('src'), /^data:image\/webp;base64,/);
    await tree.locator('img.rv-christmas-star').evaluate(img=>img.decode());
    assert.equal(treeAsset.pointer,'none');
    assert.ok(treeAsset.rect.right>0 && treeAsset.rect.left<width && treeAsset.rect.top<height);
    const lights=scene.locator('.rv-noel-lights');await lights.waitFor();
    assert.equal(await scene.locator('[data-holiday-stars=true]').count(),phase==='night'?1:0);
    const gift=find('Ouvrir les cadeaux sous le sapin');await gift.tap();
    await find('Le paquet turquoise').tap();await scene.getByText('De : Birdy',{exact:true}).waitFor();
    await find('Le paquet ambré').tap();await scene.getByText('De : Max',{exact:true}).waitFor();
    await find('Le paquet violet').tap();await scene.getByText('De : Marty',{exact:true}).waitFor();
    await find('Fermer le détail').tap();
    assert.equal(await scene.locator('.rv-christmas').count(),1);
    console.log('PASS Noël cadeaux : trois secrets, lumières jour/nuit, retour au sapin');
    // Match the owner's report: no permanent menu, clear local choices with 44px targets.
    const teaWaypoint=scene.locator('.rv-hotspot[data-route="tea"]');
    const marker=await teaWaypoint.evaluate(el=>({target:el.getBoundingClientRect().toJSON(),
      arrow:el.querySelector('span').getBoundingClientRect().toJSON(), unrotated:parseFloat(getComputedStyle(el.querySelector('span')).width), radius:getComputedStyle(el.querySelector('span')).borderRadius,
      label:getComputedStyle(el.querySelector('strong')).opacity,
      text:el.querySelector('strong').textContent}));
    assert.ok(marker.target.width>=44&&marker.target.height>=44&&marker.unrotated===6&&marker.arrow.width<=9&&parseFloat(marker.radius)<=1,'44px accessible floating label, tiny non-circular marker');
    assert.equal(marker.label,'1');assert.equal(marker.text,'Terrasses du thé');
    const paths=scene.locator('.rv-paths');
    assert.equal(await paths.evaluate(e=>e.open),false);
    await paths.locator('summary').tap();
    const menu=await paths.locator('nav').evaluate(e=>e.getBoundingClientRect().toJSON());
    assert.ok(menu.width<=192&&menu.height<=height*.44,'compact optional paths');
    await paths.locator('summary').press('Escape');
    assert.equal(await paths.evaluate(e=>e.open),false);
    assert.equal(await scene.locator('.rotas-visit').getAttribute('data-scene'),'square');
    await find('Entrer dans la Maison de l’Œil').tap();
    assert.equal(await tree.count(),0);
    const eye = await verify('eye-interior');
    // Puzzle and fragment are independent. Tap ring selectors and accessible rotation controls.
    await find('Orienter l’astrolabe').press('Enter');
    assert.equal(await scene.getByText('La vision sans coupole',{exact:true}).count(),0);
    for (const [ring,dir,count] of [[1,'gauche',2],[2,'droite',3],[3,'gauche',4]]) {
      await find('Choisir l’anneau '+ring).tap();for(let i=0;i<count;i++)await find('Tourner à '+dir).tap();
    }
    await scene.getByText('La vision sans coupole',{exact:true}).waitFor();
    await find('Fermer le détail').tap();
    await find('Orienter l’astrolabe').press('Enter');
    await scene.getByText('La vision sans coupole',{exact:true}).waitFor();
    await find('Fermer le détail').tap();
    await openBag(page);
    const getFilter = img => getComputedStyle(img).filter;
    await eye.evaluate(async img => {for(let n=0;n<80&&!getComputedStyle(img).filter.includes('blacklace-liquid-1');n++) await new Promise(r=>setTimeout(r,50));});
    assert.match(await eye.evaluate(getFilter), /blacklace-liquid-1/);
    await find('Examiner le fragment sous les rouleaux').tap();
    await find('Tourner le fragment').tap();
    await find('Tourner le fragment').tap();
    await find('Tourner le fragment').tap();
    await find('Consigner l’indice').tap();
    await find('Fermer le détail').tap();
    await scene.locator('.rv-viewport').press('ArrowRight');
    await scene.locator('.rv-viewport').press('ArrowRight');
    await find('Déplier le feuillet des archives').tap();
    assert.match(await scene.getByRole('link',{name:/Découvrir les séances/}).getAttribute('href'),/#seances$/);
    await find('Fermer le détail').tap();
    await find('Retour à la place').press('Enter');
    await tree.waitFor({state:'visible'});
    await find('Salon de thé').press('Enter');
    await find('Entrer dans le salon de thé').press('Enter');
    const tea = await verify('tea-interior');
    assert.match(await tea.evaluate(getFilter), /blacklace-liquid-1/);
    const viewport = scene.locator('.rv-viewport');
    await viewport.press('Home');
    for(let i=0;i<4;i++) await viewport.press('ArrowLeft');
    await find('Soulever le coin du papier').tap();
    assert.match(await scene.getByRole('link',{name:/Trouver la boutique/}).getAttribute('href'),/\/feuch-rolls\/$/);
    await find('Fermer le détail').tap();
    await find('Examiner la théière de cuivre').tap();
    await find('Tourner la théière').tap();
    await find('Tourner la théière').tap();
    await scene.getByText('une voile traverse une baie', {exact:false}).waitFor();
    await find('Fermer le détail').tap();
    const exit=find('Retour aux terrasses');
    assert.equal(await exit.locator('strong').evaluate(e=>getComputedStyle(e).opacity),'1','visible exit in the tea salon');
    await exit.tap();
    await scene.locator('.rotas-visit[data-scene="tea"]').waitFor();
    await find('Retour à la place').tap();
    await scene.locator('.rotas-visit[data-scene="square"]').waitFor();
    console.log(`PASS ${phase}: décor, fragment, flyers, théière, retour; ${embedded?'effet partagé':'effet direct'}`);
    await context.close();
  }
  // Match Benoît’s Android screenshot: portrait, embedded island, bad standalone asset.
  const portrait = await browser.newContext({viewport:{width:360,height:820},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  await portrait.addInitScript(()=>{Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>23;Date.prototype.getHours=()=>14;});
  await portrait.route('**/assets/rotas/rotas-christmas-tree.webp*',r=>r.abort());
  await portrait.route('**/api/sherlock/public-feed',r=>r.fulfill({json:{entries:[],residents:[]}}));
  const portraitPage=await portrait.newPage();
  await portraitPage.goto(base+'island/?qa=1#map%3Fplace%3Drotas');
  const portraitScene=portraitPage.frameLocator('#scene');
  const portraitTree=portraitScene.locator('.rv-christmas');
  await portraitTree.waitFor();
  await portraitPage.locator('#enter').tap();
  const actualImage=portraitTree.locator('.rv-christmas-foliage');
  const visible=await actualImage.evaluate(async img=>{await img.decode();const box=img.getBoundingClientRect();return {width:img.naturalWidth,left:box.left,right:box.right,top:box.top,bottom:box.bottom};});
  assert.ok(visible.width>0 && visible.right>0 && visible.left<360 && visible.top<820 && visible.bottom>0);
  await portraitScene.getByRole('button',{name:'Ouvrir les cadeaux sous le sapin'}).tap();
  await portraitScene.getByRole('button',{name:'Le paquet turquoise'}).tap();
  await portraitScene.getByText('De : Birdy',{exact:true}).waitFor();
  await portraitScene.getByRole('button',{name:'Fermer le détail'}).tap();
  await actualImage.evaluate(img=>img.decode());
  await portrait.close();
  console.log('PASS sapin Android portrait : œuvre originale décodée malgré la coupure de la source, cadeau et retour');
  // A real decoded music bus and the natural ambience must play together in the public shell.
  const festive = await browser.newContext({viewport:{width:851,height:393},isMobile:true,hasTouch:true});
  await festive.addInitScript(()=>{
    Date.prototype.getMonth=()=>11;Date.prototype.getDate=()=>24;Date.prototype.getHours=()=>14;
    const Original=window.AudioContext; window.__festiveAudioContexts=[];
    window.AudioContext=class extends Original { constructor(...args){super(...args);window.__festiveAudioContexts.push(this);} };
  });
  await festive.route('**/api/aloisia/ambience',r=>r.fulfill({json:{phase:'phase-signal',night:false}}));
  await festive.route('**/api/sherlock/public-feed',r=>r.fulfill({json:{entries:[],residents:[]}}));
  const plaza=await festive.newPage();
  const recording=plaza.waitForResponse(r=>r.url().endsWith('/assets/audio/rotas-noel.ogg')&&r.ok());
  await plaza.goto(base+'island/?qa=1#map%3Fplace%3Drotas');
  await plaza.frameLocator('#scene').locator('.rv-christmas').waitFor();
  await plaza.locator('#enter').tap();
  const track=await recording;
  assert.ok((await track.body()).byteLength>100000);
  await plaza.waitForFunction(()=>window.blacklaceSharedAudio?.music.sample()?.energy>.005 && window.blacklaceSharedAudio?.nature.sample()?.energy>.002);
  await plaza.locator('#sound').tap();
  await plaza.waitForFunction(()=>document.querySelector('#sound').getAttribute('aria-pressed')==='false' &&
    window.blacklaceSharedAudio?.enabled===false && window.blacklaceSharedAudio.music.sample()===undefined &&
    window.blacklaceSharedAudio.nature.sample()===undefined && window.__festiveAudioContexts.length>=2 &&
    window.__festiveAudioContexts.every(ctx=>ctx.state==='suspended'));
  await plaza.locator('#sound').tap();
  await plaza.waitForFunction(()=>document.querySelector('#sound').getAttribute('aria-pressed')==='true' &&
    window.blacklaceSharedAudio?.music.sample()?.energy>.005 && window.blacklaceSharedAudio?.nature.sample()?.energy>.002 &&
    window.__festiveAudioContexts.every(ctx=>ctx.state==='running'));
  await festive.close(); console.log('PASS Noël : real recording decoded, nature simultaneously audible, common mute stops both');
  const off = await browser.newContext({viewport:{width:851,height:393},isMobile:true,hasTouch:true});
  await off.addInitScript(() => {Date.prototype.getMonth=()=>0;Date.prototype.getDate=()=>7;});
  const page=await off.newPage();await page.goto(base+'map?place=rotas');
  await page.locator('.rotas-visit[data-scene="square"] img.rv-scene:not([alt=""])').evaluate(img=>img.decode());
  assert.equal(await page.locator('.rv-christmas,.rv-noel-lights,.rv-christmas-gifts').count(),0);
  await off.close();console.log('PASS sapin de Noël : visible en saison, absent après le 6 janvier, navigation préservée');
} finally { await browser.close(); }
