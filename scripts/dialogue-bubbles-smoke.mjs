import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
try{
 for(const [width,height] of [[393,851],[851,393]]){
  const c=await browser.newContext({viewport:{width,height},reducedMotion:'reduce',isMobile:true,hasTouch:true});
  const page=await c.newPage();await page.route('**/bubble-fixture',r=>r.fulfill({contentType:'text/html',body:`<section id="panel" style="position:absolute;bottom:12px;width:95%"><p id="line" aria-live="polite">Bienvenue sur Blacklace.</p><div id="choices"><button>Bonjour</button><button>Au revoir</button></div><div id="write"></div></section>`}));
  await page.goto(base+'bubble-fixture');
  await page.evaluate(async base=>{
    const {mountDialogueBubbles}=await import(base+'conversation-bubbles.mjs');
    const {mountVisitorDialogue}=await import(base+'visitor-dialogue.js');
    const panel=document.querySelector('#panel'),line=document.querySelector('#line'),choices=document.querySelector('#choices');
    choices.onclick=e=>{if(e.target.tagName==='BUTTON')line.textContent='Une réponse différente et vérifiée.'};
    window.bubbles=mountDialogueBubbles(panel,{line,choices,duration:()=>250});
    window.calls=0;
    window.writer=mountVisitorDialogue(document.querySelector('#write'),{character:()=> 'natasha',place:()=> 'rotas',endpoint:'fixture',fetcher:async()=>{window.calls++;return {ok:true,json:async()=>({source:'scripted',reply:'Une réponse écrite.'})}},onReply:r=>line.textContent=r});
  },base);
  await page.waitForFunction(()=>Boolean(document.querySelector('link[data-bl-dialogue-bubbles]')?.sheet));
  await page.locator('#choices button').first().tap();
  const respond=page.getByRole('button',{name:'Répondre',exact:true});await respond.waitFor();
  assert.equal(await page.locator('#choices').isVisible(),false);
  await respond.tap();await page.locator('#choices button').first().waitFor();
  const replay=page.getByRole('button',{name:'Relire',exact:true});await replay.waitFor();assert.equal(await page.locator('#line').isVisible(),false);
  await replay.tap();assert.equal(await page.locator('#line').textContent(),'Une réponse différente et vérifiée.');
  assert.equal(await page.getByRole('textbox').count(),0);
  await page.getByLabel('Écrire au personnage').tap();const input=page.getByRole('textbox',{name:'Votre message'});await input.fill('Bonjour');
  await page.getByRole('button',{name:'Envoyer le message'}).tap();await input.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>window.calls),1);
  assert.equal(await page.locator('#line').textContent(),'Une réponse écrite.');
  await page.evaluate(()=>{window.bubbles.destroy();window.writer.destroy()});
  await page.evaluate(async base=>{const {mountConversationBubbles}=await import(base+'conversation-bubbles.mjs');const host=document.querySelector('#panel');window.shared=mountConversationBubbles(host,{place:'rotas',duration:1000,onReply:r=>window.sharedReply=r});window.shared.update([{id:'x',place:'rotas',speaker:'Marty',text:'Rencontre locale.'},{id:'y',place:'max',speaker:'Max',text:'Hors lieu.'}]);window.shared.invite({id:'i',choices:['Merci'],freeText:true});},base);
  assert.equal(await page.getByText('Hors lieu.').count(),0);
  const sharedInput=page.getByRole('textbox',{name:'Votre réponse'});assert.equal(await sharedInput.isVisible(),false);
  await page.getByRole('button',{name:'Écrire',exact:true}).tap();await sharedInput.fill('Bonjour Marty');await page.getByRole('button',{name:'Envoyer',exact:true}).tap();
  assert.equal(await page.evaluate(()=>window.sharedReply.text),'Bonjour Marty');assert.equal(await sharedInput.count(),0);assert.equal(await page.getByRole('button',{name:'Merci',exact:true}).count(),0);
  await page.evaluate(()=>window.shared.destroy());
  assert.equal(await page.locator('.bl-bubble-tools').count(),0);
  await c.close();
 }
 console.log('PASS bubbles portrait/paysage: choice retracts, reopens, reading timer, write/send/retract, one request, cleanup');
}finally{await browser.close()}
