import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser=await chromium.launch({args:['--no-sandbox','--disable-webgl']});
const remote='https://benoitlub.github.io/blacklace-echo/';
const local=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const id='G-2YSBX0TC82';
try {
  for(const viewport of [{width:390,height:844},{width:844,height:390}]){
    const context=await browser.newContext({viewport,hasTouch:true});
    const requests=[];
    await context.route('**/*',async route=>{
      const url=route.request().url();
      if(url.startsWith(remote)){
        const res=await route.fetch({url:local+url.slice(remote.length)});
        return route.fulfill({response:res});
      }
      if(url.includes('googletagmanager.com')||url.includes('google-analytics.com')){
        requests.push(url);
        return route.fulfill({contentType:'text/javascript',body:'/* GA stub — no external traffic */'});
      }
      if(url.includes('/api/sherlock/visitor-count'))return route.fulfill({json:{entries:0,sessions:0}});
      if(url.includes('/api/sherlock/public-feed'))return route.fulfill({json:{entries:[],residents:[]}});
      if(url.includes('/api/aloisia/ambience'))return route.fulfill({json:{night:false,phase:'phase-feuch'}});
      return route.abort();
    });
    let page=await context.newPage();
    await page.goto(remote+'island/');
    let scene=page.frameLocator('#scene');
    const link=scene.getByRole('button',{name:'Statistiques facultatives'});
    await link.waitFor();
    assert.equal(requests.length,0);
    const box=await link.boundingBox();
    assert.ok(box&&box.height>=44&&box.y>=0&&box.y+box.height<=viewport.height,JSON.stringify(box));
    await link.tap();
    const modal=page.getByRole('dialog',{name:'Statistiques de visite'});
    await modal.waitFor();assert.equal(requests.length,0);
    await modal.getByRole('button',{name:'Accepter',exact:true}).tap();
    assert.equal(requests.length,0,'no tag before real island entry');
    await scene.getByRole('button',{name:'Aller directement au quai'}).tap();
    await page.waitForFunction(()=>document.querySelector('#audience-measurement')?.contentWindow.dataLayer?.length>=5);
    await page.waitForFunction(()=>document.querySelector('#audience-measurement')?.contentDocument.querySelector('script[src*="googletagmanager.com"]'));
    assert.equal(requests.filter(u=>u.includes('gtag/js?id='+id)).length,1);
    const queue=await page.locator('#audience-measurement').evaluate(el=>el.contentWindow.dataLayer.map(a=>Array.from(a)));
    assert.equal(queue[0][2].analytics_storage,'denied');
    assert.equal(queue[1][2].analytics_storage,'granted');
    for(const key of ['ad_storage','ad_user_data','ad_personalization'])assert.equal(queue[1][2][key],'denied');
    assert.equal(queue[3][1],id);
    assert.equal(queue[3][2].allow_google_signals,false);
    assert.equal(queue[3][2].allow_ad_personalization_signals,false);
    assert.equal(queue[3][2].send_page_view,false);
    assert.deepEqual(queue[4],['event','page_view',{send_to:id,page_location:remote+'island/',page_title:'Blacklace Island',page_referrer:''}]);
    // The test creates a cookie in the isolated scope, to check withdrawal.
    await page.evaluate(()=>document.cookie='blacklaceaudience_ga=test;Path=/blacklace-echo/island/;Secure');
    await page.locator('#island-bag').tap();
    await page.getByRole('button',{name:'Confidentialité',exact:true}).tap();
    await modal.getByRole('button',{name:'Refuser',exact:true}).tap();
    assert.equal(await page.locator('#audience-measurement').count(),0);
    assert.equal(await page.evaluate(()=>document.cookie.includes('blacklaceaudience_ga')),false);
    // New tab shares localStorage but not the port's sessionStorage arrival state.
    // This exercises a new actual visit rather than the resumed dock.
    await page.close();
    page=await context.newPage();
    scene=page.frameLocator('#scene');
    await page.goto(remote+'island/');
    await scene.getByRole('button',{name:'Aller directement au quai'}).tap();
    await page.waitForFunction(()=>document.documentElement.hasAttribute('data-visitor-entered'));
    assert.equal(await page.locator('#audience-measurement').count(),0);
    assert.equal(requests.length,1,'no additional GA request after withdrawal');
    await page.goto(remote+'island/?qa=1');
    assert.equal(await page.locator('#audience-consent').count(),0);
    await page.goto(remote+'island/audience.html');
    assert.equal(requests.length,1,'direct measurement document is disabled');
    await context.close();
    console.log('PASS',viewport,'consent, real arrival, revoke, no external traffic');
  }
} finally { await browser.close(); }
