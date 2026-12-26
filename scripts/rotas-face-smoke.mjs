import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const fixture=`
export const FilesetResolver={forVisionTasks:async()=>({})};
export const FaceLandmarker={createFromOptions:async()=>({
 detectForVideo(){
  const p=window.__syntheticPose;
  if(!p)return {faceLandmarks:[]};
  const face=[];face[33]={x:.35,y:.42-p.t};face[263]={x:.65,y:.42+p.t};face[1]={x:p.x,y:p.y};
  return {faceLandmarks:[face]};
 },close(){}
})};`;
try{
 const ctx=await browser.newContext({viewport:{width:393,height:851},hasTouch:true,isMobile:true,reducedMotion:'no-preference'});
 await ctx.route('**/vendor/mediapipe/vision_bundle.mjs',r=>r.fulfill({contentType:'text/javascript',body:fixture}));
 await ctx.addInitScript(()=>{
   window.__cameraRequests=0;window.__syntheticPose={x:.5,y:.52,t:0};window.__denyCamera=false;
   Object.defineProperty(navigator.mediaDevices,'getUserMedia',{value:async constraints=>{
     window.__cameraRequests++;
     if(constraints.audio!==false||constraints.video.facingMode!=='user')throw Error('wrong camera constraints');
     if(window.__denyCamera)throw new DOMException('Denied','NotAllowedError');
     const c=document.createElement('canvas');c.width=320;c.height=240;
     const g=c.getContext('2d');g.fillStyle='black';g.fillRect(0,0,320,240);
     const stream=c.captureStream(12);
     window.__testTrack=stream.getVideoTracks()[0];
     let n=0;const t=setInterval(()=>{if(window.__testTrack.readyState==='ended'){clearInterval(t);return;}g.fillStyle=n++%2?'black':'#111';g.fillRect(0,0,320,240);},80);
     return stream;
   }});
 });
 const page=await ctx.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(new URL('metaverse/rotas-360/',base).href);
 const view=page.locator('#view[data-ready="true"]');
 await view.waitFor({timeout:20000});
 const face=page.locator('#face');await face.waitFor({state:'visible'});
 assert.equal(await page.evaluate(()=>window.__cameraRequests),0,'never requests camera before user gesture');
 await face.click();
 await page.waitForFunction(()=>document.querySelector('#face').getAttribute('aria-pressed')==='true');
 await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Suivi actif.'));
 await page.evaluate(()=>{window.__syntheticPose={x:.43,y:.48,t:.016}});
 await page.waitForFunction(()=>{const v=document.querySelector('#view').dataset;return Number(v.yaw)>195&&Number(v.pitch)>4&&Number(v.roll)<-.3});
 assert.equal(await view.getAttribute('data-anchor-yaw'),'180');
 const mirror=page.locator('#mirror');await mirror.click();
 await page.waitForFunction(()=>{const v=document.querySelector('#view').dataset;return Number(v.yaw)<165&&Number(v.pitch)>4&&Number(v.roll)>.3});
 assert.equal(await mirror.getAttribute('aria-pressed'),'false');
 const canvas=view.locator('canvas');await canvas.press('ArrowRight');
 assert.equal(await view.getAttribute('data-anchor-yaw'),'185','manual heading coexists with face offsets');
 await page.locator('#head-center').click();
 await page.waitForFunction(()=>{const v=document.querySelector('#view').dataset;return Math.abs(Number(v.yaw)-185)<.1&&Math.abs(Number(v.pitch))<.1&&Math.abs(Number(v.roll))<.1});
 // Recenter samples the next detected frame as neutral, so wait for that calibration.
 await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Suivi actif.'));
 await page.evaluate(()=>{window.__syntheticPose={x:.36,y:.45,t:.026}});
 await page.waitForFunction(()=>Number(document.querySelector('#view').dataset.yaw)<170);
 await page.evaluate(()=>{window.__syntheticPose=null});
 await page.waitForFunction(()=>{const v=document.querySelector('#view').dataset;return Math.abs(Number(v.yaw)-185)<.1&&Math.abs(Number(v.pitch))<.1},undefined,{timeout:5000});
 await face.click();
 await page.waitForFunction(()=>document.querySelector('#face').getAttribute('aria-pressed')==='false'&&window.__testTrack.readyState==='ended');
 assert.equal(await view.getAttribute('data-yaw'),'185');
 assert.equal(await page.evaluate(()=>window.__cameraRequests),1);
 await page.evaluate(()=>{window.__denyCamera=true});
 await face.click();
 await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Caméra indisponible'));
 assert.equal(await face.getAttribute('aria-pressed'),'false');
 await canvas.press('ArrowRight');
 assert.equal(await view.getAttribute('data-yaw'),'190','manual works when permission denied');
 assert.deepEqual(errors,[]);
 console.log('PASS Rotas face: explicit opt-in, synthetic frames, mirror, yaw/pitch/roll, anchor, recenter, lost face, camera release, denied permission');
 await ctx.close();
}finally{await browser.close()}
