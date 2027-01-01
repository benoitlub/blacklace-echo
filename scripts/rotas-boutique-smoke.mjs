import { chromium, devices } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const base = process.env.ISLAND_URL || 'http://127.0.0.1:8080/blacklace-echo/';
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ['--no-sandbox', '--disable-dev-shm-usage'] });
mkdirSync('artifacts', { recursive: true });
// A Playwright keyboard press alone can activate an offscreen terminal. Check the
// rendered silhouette and the actual hit target before any touch/click.
async function assertShopFraming(terminal, expectedViewport) {
  const read = () => terminal.evaluate(button => {
    const rect = element => { const r=element.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}; };
    const t=rect(button), art=rect(document.querySelector('img.rv-scene')), screen=rect(document.querySelector('.rv-shop-broadcast'));
    const hit=document.elementFromPoint(t.x+t.w/2,t.y+t.h/2);
    const view=document.querySelector('.rv-viewport');
    return {t,art,screen,w:innerWidth,h:innerHeight,hit:hit?.closest('button')===button,scroll:[view.scrollLeft,view.scrollTop],extent:[view.scrollWidth,view.scrollHeight],client:[view.clientWidth,view.clientHeight]};
  });
  const framed = ({t,art,screen,w,h,hit,scroll}) => {
    const inside = r => r.x>=-1&&r.y>=-1&&r.x+r.w<=w+1&&r.y+r.h<=h+1;
    const clear=t.x+t.w<=screen.x||screen.x+screen.w<=t.x||t.y+t.h<=screen.y||screen.y+screen.h<=t.y;
    return inside(t)&&t.w>=44&&t.h>=44&&inside(screen)&&hit&&scroll.every(n=>n===0)
      && Math.abs(art.w/art.h-941/1672)<.002 && (w>h||inside(art)) && clear;
  };
  let layout=await read();
  if(expectedViewport){
    // Native fullscreen exit plus iframe ResizeObserver/camera transitions can
    // settle asynchronously on CI runners; await the actual new frame, not a
    // timer pretending the old portrait canvas has already rotated.
    const deadline=Date.now()+6000;
    while((layout.w!==expectedViewport.width||layout.h!==expectedViewport.height||!framed(layout))&&Date.now()<deadline){
      await new Promise(resolve=>setTimeout(resolve,150));layout=await read();
    }
    assert.deepEqual([layout.w,layout.h],[expectedViewport.width,expectedViewport.height]);
  }
  const {t,art,screen,w,h,hit,scroll}=layout;
  assert.deepEqual(scroll,[0,0],'native scroll must not offset the scene camera');
  const inside = r => r.x >= -1 && r.y >= -1 && r.x+r.w <= w+1 && r.y+r.h <= h+1;
  assert.ok(inside(t) && t.w>=44 && t.h>=44 && inside(screen) && hit, JSON.stringify(layout));
  assert.ok(Math.abs(art.w/art.h-941/1672)<.002, 'master artwork must not be stretched');
  if(w<=h)assert.ok(inside(art), 'portrait should show the whole master rather than cut both sides: '+JSON.stringify(layout));
  assert.ok(t.x+t.w<=screen.x || screen.x+screen.w<=t.x || t.y+t.h<=screen.y || screen.y+screen.h<=t.y, 'terminal must not hide Natasha’s display');
  return layout;
}
async function assertReturnedFocus(terminal){
  const read=()=>terminal.evaluate(button=>({expanded:button.getAttribute('aria-expanded'),focused:document.activeElement===button}));
  const deadline=Date.now()+2000;
  let state=await read();
  while((state.expanded!=='false'||!state.focused)&&Date.now()<deadline){
    await new Promise(resolve=>setTimeout(resolve,80));state=await read();
  }
  assert.deepEqual(state,{expanded:'false',focused:true});
}
async function assertGameLinks(dialog){
  const links=await dialog.getByRole('link').all();
  assert.deepEqual(await Promise.all(links.map(a=>a.getAttribute('href'))),[
    'https://benoitlub.github.io/prohibited-online/',
    'https://benoitlub.github.io/420-dice-game-reboot/',
    'https://benoitlub.github.io/blacklace-dice/',
    'https://benoitlub.github.io/feuchlab/?protocol=dice',
  ]);
  for(const a of links)assert.equal(await a.getAttribute('target'),'_blank');
}
async function offlineQA(context){
  await context.route('**/*',route=>{
    const target=new URL(route.request().url());
    // QA never posts presence/telemetry, fetches external music, or opens a game remotely.
    if(target.origin!==new URL(base).origin || route.request().method()!=='GET' || /\.(?:mp3|ogg|wav)$/i.test(target.pathname))return route.abort();
    return route.continue();
  });
}
try {
  for (const [name, profile] of [
    ['portrait', { ...devices['Pixel 7'], viewport: { width: 393, height: 851 } }],
    ['compact', { ...devices['Pixel 7'], viewport: { width: 320, height: 650 } }],
    ['landscape', { ...devices['Pixel 7'], viewport: { width: 851, height: 393 } }],
    ['desktop', { viewport: { width: 1440, height: 900 } }],
  ]) {
    const context = await browser.newContext({ ...profile, reducedMotion: name === 'compact' ? 'reduce' : 'no-preference', serviceWorkers: 'block' });
    await offlineQA(context);
    await context.route('**/api/aloisia/ambience', route => route.fulfill({ json: { phase: 'phase-feuch', night: true } }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.clock.install();
    await page.goto(base + 'map?place=rotas');
    const visit = page.locator('.rotas-visit');
    await visit.and(page.locator('[data-lighting="night"]')).waitFor();
    await visit.and(page.locator('[data-quiet="false"]')).waitFor();
    await page.clock.runFor(9500);
    assert.equal(await visit.getAttribute('data-quiet'), 'true');
    const tap = async item => profile.hasTouch ? item.tap() : item.click();
    await tap(page.getByRole('button', { name: 'Librairie de Rotas', exact: true }));
    const bookshop = page.getByRole('region', {name:'La librairie'});
    await bookshop.waitFor();
    await page.locator('img.rv-scene').first().evaluate(img => img.decode());
    for (const [title, asin] of [['Chroniques du Feuch', 'B0HVQ38HNN'], ['La Grammaire du réel', 'B0HVQ7Z5BB']]) {
      const book = bookshop.getByRole('link', {name:new RegExp(title)});
      assert.equal(await book.getAttribute('href'), 'https://www.amazon.fr/dp/'+asin);
      assert.equal(await book.getAttribute('target'), '_blank');
    }
    assert.equal(new URL(page.url()).searchParams.get('room'),'librairie');
    await tap(bookshop.getByRole('button', {name:'← La place'}));
    await visit.and(page.locator('[data-scene="square"]')).waitFor();
    assert.equal(new URL(page.url()).searchParams.has('room'),false);
    await page.clock.runFor(9500);
    await tap(page.getByRole('button', { name: /Rue des boutiques/, exact: false }));
    await visit.and(page.locator('[data-scene="shop"]')).waitFor();
    const exterior = page.locator('img.rv-scene').first();
    await exterior.evaluate(img => img.decode());
    assert.match(await exterior.evaluate(img => getComputedStyle(img).filter), /brightness\(0\.72\).*saturate\(1\.16\)/);
    if (name === 'portrait') await page.screenshot({path:'artifacts/rotas-boutique-rue.png'});
    await page.clock.runFor(9500);
    assert.equal(await visit.getAttribute('data-quiet'), 'true');
    const door = page.locator('.rv-shop-door');
    assert.ok(await door.isVisible(), 'the real door remains available after inactivity');
    await tap(door);
    await visit.and(page.locator('[data-scene="shop-interior"]')).waitFor();
    await page.locator('img.rv-scene').first().evaluate(img => img.decode());
    const terminal=page.getByRole('button',{name:'Ouvrir la borne de jeux',exact:true});
    await terminal.waitFor();
    await terminal.locator('svg image').evaluate(async image=>{const loaded=new Image();loaded.src=image.getAttribute('href');await loaded.decode();if(loaded.naturalWidth!==1024)throw Error('wrong source');});
    await page.clock.runFor(1000);
    await page.waitForTimeout(700);
    // Same exact framing predicate as after rotation: measured readiness, not
    // a fixed delay that can sample the old camera on busy runners.
    await assertShopFraming(terminal,profile.viewport);
    if(['portrait','compact','landscape'].includes(name)){
      // Regression: the old overflow:hidden camera can be scrolled 22px/57px
      // by browser focus/touch navigation, clipping Natasha off the screen.
      await page.locator('.rv-viewport').evaluate(view=>{view.scrollLeft=22;view.scrollTop=57;});
      await page.waitForTimeout(150);
      await assertShopFraming(terminal);
      // Simulate older Safari falling back from unsupported overflow:clip.
      // The scroll-event fallback must also restore the camera without moving objects.
      const fallback=await page.addStyleTag({content:'.rotas-visit[data-scene="shop-interior"] .rv-viewport{overflow:hidden!important}'});
      await page.locator('.rv-viewport').evaluate(view=>{view.scrollLeft=22;view.scrollTop=57;});
      await page.waitForTimeout(150);
      const clipped=await assertShopFraming(terminal);
      // The corrected camera has no native scroll range at all, even if a
      // browser delays the scroll event. Do not rely on the event reset.
      assert.deepEqual(clipped.extent,clipped.client,'overflow:hidden fallback must have no scrollable extent');
      await fallback.evaluate(style=>style.remove());
    }
    await tap(terminal);
    const games=page.getByRole('dialog',{name:'Borne de jeux Blacklace'});
    await games.waitFor();
    await assertGameLinks(games);
    await games.getByRole('button',{name:'Retour au décor'}).click();await games.waitFor({state:'hidden'});
    if(name==='desktop'){await terminal.press('Enter');await games.waitFor();await games.getByRole('button',{name:'Retour au décor'}).press('Enter');await games.waitFor({state:'hidden'});await assertReturnedFocus(terminal);}
    const video = page.getByLabel('Vidéo de Natasha');
    assert.equal(await video.evaluate(v => v.autoplay&&v.muted&&v.loop&&v.playsInline&&!v.controls), true);
    assert.equal(await terminal.evaluate(el=>el.parentElement.style.getPropertyValue("--terminal-height")),"36%");
    await page.waitForFunction(() => {
      const v = document.querySelector('.rv-shop-broadcast video');
      return v?.readyState >= 1 && v.videoWidth === 1280 && v.duration > 10;
    });
    const signal = page.locator('.rv-shop-signal');
    await page.locator('.rv-shop-signal[data-playing="true"]').waitFor();
    assert.equal(await page.locator('.rv-shop-circuit').evaluate(el => getComputedStyle(el).pointerEvents), 'none');
    assert.equal(await page.locator('.rv-shop-nodes').evaluate(el => getComputedStyle(el).animationName),
      name === 'compact' ? 'none' : 'rv-shop-current');
    await page.screenshot({path:`artifacts/rotas-boutique-interieur-${name}.png`});
    await video.evaluate(element => element.pause());
    await page.locator('.rv-shop-signal[data-playing="false"]').waitFor();
    await tap(page.getByRole('button', { name: '← Rue des boutiques', exact: true }));
    await visit.and(page.locator('[data-scene="shop"]')).waitFor();
    assert.equal(await video.count(), 0, 'leaving the boutique unmounts the screen');
    await page.clock.runFor(9500);
    const sign = page.getByRole('link', {name:'Feuch Rolls chez Pépin',exact:true});
    await sign.waitFor();
    let freeRequests=0;await context.route('**/api/sherlock/visitor-dialogue',route=>{freeRequests++;return route.abort()});
    await tap(sign);
    await page.locator('#options button').first().waitFor();
    assert.match(page.url(), /feuch-rolls\//);
    await page.locator('#counter').evaluate(img=>img.decode());
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.equal(await page.getByRole('textbox',{name:'Votre message'}).count(),0);
    const assertLandscapeLayout=async portrait=>{
      if(profile.viewport.width<=profile.viewport.height||profile.viewport.height>520)return;
      const art=await page.locator(portrait).boundingBox(),dialogue=await page.locator('.script').boundingBox();
      assert.ok(art&&dialogue&&art.x+art.width<=dialogue.x+1&&art.y>=0&&art.y+art.height<=profile.viewport.height+1&&dialogue.y+dialogue.height<=profile.viewport.height+1,JSON.stringify({portrait,art,dialogue,viewport:profile.viewport}));
    };
    await assertLandscapeLayout('#counter');
    await tap(page.getByRole('button',{name:'Tu l’as testée ?',exact:true}));
    await page.getByText('Monsieur, je suis le groupe témoin.',{exact:true}).waitFor();
    const options=page.locator('#options button');assert.equal(await options.count(),2);
    const reply=page.getByRole('button',{name:'Répondre',exact:true});await reply.waitFor();
    assert.equal(await page.locator('#options').isVisible(),false,'the old choice must retract');
    await tap(reply);await options.first().waitFor();
    await tap(options.first());assert.notEqual(await page.locator('#talk').innerText(),'Monsieur, je suis le groupe témoin.');
    assert.equal(freeRequests,0);
    // Pépin changes artwork when answering; verify the visible alternate, not the hidden opening portrait.
    await page.locator('#shrug').waitFor({state:'visible'});
    await page.locator('#shrug').evaluate(img=>img.decode());
    assert.equal(await page.locator('#counter').isVisible(),false);
    await assertLandscapeLayout('#shrug');
    await tap(page.getByRole('link',{name:'Retour à la rue des boutiques'}));
    await visit.and(page.locator('[data-scene="shop"]')).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('room'),'boutiques');
    assert.deepEqual(errors, []);
    console.log(`PASS ${name}: bookshop, direct Amazon links, quiet mode, original shop, Pépin and return`);
    await context.close();
  }
  // The actual island host puts its own controls above the frame. Verify touch and
  // the camera's live response to rotation, not just the standalone map page.
  {
    const context=await browser.newContext({viewport:{width:393,height:851},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
    await offlineQA(context);
    await context.route('**/api/aloisia/ambience',route=>route.fulfill({json:{phase:'phase-feuch',night:true}}));
    const page=await context.newPage();
    await page.goto(base+'island/?qa=1#'+encodeURIComponent('map?place=rotas&room=boutiques'));
    await page.locator('#enter').tap();
    const scene=page.frameLocator('#scene');
    await scene.locator('.rotas-visit[data-scene="shop"]').waitFor();
    await scene.locator('img.rv-scene').first().evaluate(img=>img.decode());
    await scene.getByRole('button',{name:'Entrer dans la boutique',exact:true}).tap();
    await scene.locator('.rotas-visit[data-scene="shop-interior"]').waitFor();
    await scene.locator('img.rv-scene').first().evaluate(img=>img.decode());
    const terminal=scene.getByRole('button',{name:'Ouvrir la borne de jeux',exact:true});
    await terminal.waitFor();
    await terminal.locator('svg image').evaluate(async image=>{const loaded=new Image();loaded.src=image.getAttribute('href');await loaded.decode();});
    for (const [orientation,viewport] of [['portrait',{width:393,height:851}],['landscape',{width:851,height:393}]]) {
      if(orientation==='landscape'){
        // Playwright's browser window cannot resize while native fullscreen is active.
        // Return to the regular browser window, rotate, and keep the same live scene.
        await page.evaluate(async()=>{if(document.fullscreenElement)await document.exitFullscreen()});
        await page.waitForTimeout(350);
        await page.setViewportSize(viewport);
      }
      await assertShopFraming(terminal,viewport);
      await page.screenshot({path:`artifacts/rotas-boutique-island-${orientation}.png`});
      await terminal.tap();
      const games=scene.getByRole('dialog',{name:'Borne de jeux Blacklace'});
      await games.waitFor();await assertGameLinks(games);
      await games.getByRole('button',{name:'Retour au décor'}).tap();await games.waitFor({state:'hidden'});
      await assertReturnedFocus(terminal);
      if(orientation==='portrait'){
        await terminal.press('Enter');await games.waitFor();
        await games.getByRole('button',{name:'Retour au décor'}).press('Enter');await games.waitFor({state:'hidden'});
        await assertReturnedFocus(terminal);
      }
    }
    await scene.getByRole('button',{name:'← Rue des boutiques',exact:true}).tap();
    await scene.locator('.rotas-visit[data-scene="shop"]').waitFor();
    await context.close();
    console.log('PASS boutique: real island host, direct touch, portrait and landscape rotation');
  }
  // Test the actual Pépin scene in the island shell (including the alternate portrait),
  // not a detached overlay. Both date boundaries and reduced-motion are covered.
  for (const [label, viewport, month, day, visible, reducedMotion] of [
    ['Noël portrait', {width:393,height:851}, 11,21,true,'no-preference'],
    ['Épiphanie paysage', {width:851,height:393}, 0,6,true,'reduce'],
    ['Avant Noël', {width:393,height:851},11,20,false,'no-preference'],
    ['Après Noël', {width:393,height:851},0,7,false,'no-preference'],
  ]) {
    const context=await browser.newContext({viewport,isMobile:true,hasTouch:true,deviceScaleFactor:2,reducedMotion});
    await offlineQA(context);
    await context.addInitScript(({month,day})=>{
      Date.prototype.getMonth=()=>month;Date.prototype.getDate=()=>day;
    },{month,day});
    const page=await context.newPage();
    await page.goto(base+'island/?qa=1#feuch-rolls%2F');
    const scene=page.frameLocator('#scene');
    const garland=scene.locator('#pepin-noel');
    await garland.waitFor({state:'attached'});
    await page.locator('#enter').tap();
    const master=scene.locator('#counter');
    await master.evaluate(img=>img.decode());
    assert.equal(await garland.isVisible(),visible);
    if(visible){
      const align=await garland.evaluate(el=>{
        const a=el.getBoundingClientRect(),b=document.querySelector('#counter').getBoundingClientRect();
        return {same:Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.width-b.width)+Math.abs(a.height-b.height)<1,pointer:getComputedStyle(el).pointerEvents,width:a.width};
      });
      assert.equal(align.same,true);
      assert.equal(align.pointer,'none');
      assert.ok(align.width>0);
      assert.equal(await garland.locator('.pepin-noel-bulb').first().evaluate(el=>getComputedStyle(el).animationName),reducedMotion==='reduce'?'none':'pepin-noel-glimmer');
      const act=async item=>viewport.width>viewport.height?item.press('Enter'):item.tap();
      // In a narrow landscape viewport the parent island HUD can intercept a touch after scroll;
      // preserve portrait touch verification and also verify accessible keyboard operation in landscape.
      await act(scene.getByRole('button',{name:'Tu l’as testée ?',exact:true}));
      const shrug=scene.locator('#shrug');
      await shrug.waitFor({state:'visible'});
      await shrug.evaluate(img=>img.decode());
      assert.equal(await garland.isVisible(),true);
      assert.equal(await garland.evaluate(el=>{const a=el.getBoundingClientRect(),b=document.querySelector('#shrug').getBoundingClientRect();return Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.width-b.width)+Math.abs(a.height-b.height)<1;}),true);
      await act(scene.getByRole('button',{name:'Son labo'}));
      assert.equal(await garland.isVisible(),false);
      await act(scene.getByRole('button',{name:'Comptoir'}));
      await garland.waitFor();
      await page.screenshot({path:'artifacts/pepin-noel-'+(viewport.width>viewport.height?'landscape':'portrait')+'.png'});
    }
    await context.close();
    console.log('PASS Pépin guirlandes : '+label);
  }
} finally { await browser.close(); }
