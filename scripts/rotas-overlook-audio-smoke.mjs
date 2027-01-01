import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
async function wait(p, predicate, label){for(let i=0;i<220;i++){if(await p.evaluate(predicate))return;await p.waitForTimeout(100);}throw Error('timeout '+label)}
try {
 for(const [width,height] of [[393,851],[851,393]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true});
  await c.addInitScript(()=>{Date.prototype.getHours=()=>12;sessionStorage.setItem('blacklace-audio','on');window.audioContexts=0;const Native=window.AudioContext;window.AudioContext=class extends Native{constructor(...a){super(...a);window.audioContexts++}}});
  await c.route('**/api/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:false,entries:0}}));
  const p=await c.newPage(), requests={ocean:0,wind:0,steps:0};
  p.on('request',r=>{if(r.url().endsWith('/assets/audio/ocean.ogg'))requests.ocean++;if(r.url().endsWith('/balade/son/vent.mp3'))requests.wind++;if(/\/balade\/son\/pas[0-3]\.mp3$/.test(r.url()))requests.steps++});
  await p.goto(base+'island/?qa=1#'+encodeURIComponent('rotas-cote/'));
  await p.locator('#enter').click();
  const snapshot=()=>p.evaluate(()=>blacklaceSharedAudio.nature.soundscapeSnapshot());
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.scene==='bay-houses'&&s.voices?.wind?.gain>.03&&s.voices.ocean.cutoff<980},'houses');
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.bayProgress<.35&&s.voices.courtyard?.gain>.045&&s.voices.water?.gain>.025&&s.voices.ocean?.gain>.05&&s.voices.ocean.pan>.3&&s.voices.courtyard.pan<-.3},'near the houses');
  const start=await snapshot();console.log(width,height,'houses start',start);
  assert.ok(start.voices.ocean.gain<.15);assert.ok(start.voices.ocean.pan>.3&&start.voices.courtyard.pan<-.3);
  assert.equal(start.voices.water.cutoff,1800);assert.equal(start.voices.courtyard.cutoff,1350);
  const f=p.frameLocator('#scene');
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.bayProgress>=.48&&s.footstepCount>=2},'walking with paved steps');
  const mid=await snapshot();assert.ok(mid.voices.ocean.gain>start.voices.ocean.gain);assert.ok(mid.voices.courtyard.gain<start.voices.courtyard.gain);
  await f.locator('#pause').click();const paused=await snapshot();await p.waitForTimeout(800);
  const stopped=await snapshot();assert.equal(stopped.bayProgress,paused.bayProgress);assert.equal(stopped.footstepCount,paused.footstepCount);
  await f.locator('#pause').click();await p.locator('#sound').click();
  await wait(p,()=>blacklaceSharedAudio.nature.soundscapeSnapshot().state==='suspended','walking muted');
  const muted=await snapshot();await p.waitForTimeout(850);assert.equal((await snapshot()).footstepCount,muted.footstepCount);
  await p.locator('#sound').click();await wait(p,()=>blacklaceSharedAudio.nature.soundscapeSnapshot().state==='running','walking unmuted');
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.bayProgress===1&&s.voices.courtyard.gain<.003&&s.voices.water.gain<.003&&s.voices.ocean.gain>.17&&s.voices.gulls.gain>.07},'approach to overlook');
  const end=await snapshot();console.log(width,height,'houses end',end);
  assert.ok(end.footstepCount>=8);assert.ok(end.voices.gulls.gain>start.voices.gulls.gain);
  // A real finger look changes the stereo position without leaving a scene.
  const cdp=await c.newCDPSession(p),oldUrl=p.url();
  // Drag the photographed world left to look right (the shared free-look mapping).
  const x=width*.23,y=height*.40;
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:width*.82,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  assert.ok(+(await f.locator('#promenade').getAttribute('data-look-x'))>0,'rightward gaze, not a navigation');
  await wait(p,()=>blacklaceSharedAudio.nature.soundscapeSnapshot().voices.ocean.pan<.15,'look changes pan');
  assert.equal(p.url(),oldUrl);await cdp.detach();
  await f.locator('#sortie[href="overlook.html"]').click();
  await f.locator('#overlook').waitFor({timeout:30000});
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.scene==='bay-overlook'&&s.voices.ocean.cutoff<550&&s.voices.ocean.gain<.19&&s.voices.gulls.gain>.07&&s.voices.birds.gain<.003},'overlook');
  const s=await snapshot();console.log(width,height,'overlook',s);
  assert.equal(s.state,'running');assert.ok(s.voices.wind.gain>.043);
  assert.equal(await p.evaluate(()=>audioContexts),2);
  assert.equal(await p.frames().find(f=>f.parentFrame()).evaluate(()=>audioContexts),0);
  assert.equal(requests.ocean,1);assert.equal(requests.wind,1);assert.equal(requests.steps,4);
  // Pause/mute belongs to the existing host button, not a local audio context.
  await p.locator('#sound').click();
  await wait(p,()=>blacklaceSharedAudio.nature.soundscapeSnapshot().state==='suspended','host muted');
  await p.locator('#sound').click();
  await wait(p,()=>blacklaceSharedAudio.nature.soundscapeSnapshot().state==='running','host resumed');
  await f.locator('#back-link').click();
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.scene==='bay-return'&&s.bayProgress>.30&&s.voices.ocean.cutoff>750&&s.voices.ocean.pan<-.34},'return');
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.bayProgress===1&&s.voices.courtyard.gain>.08&&s.voices.water.gain>.04&&s.voices.ocean.gain<.12&&s.voices.courtyard.pan>.3&&s.footstepCount>=8},'village approaches on return');
  console.log(width,height,'return end',await snapshot());
  assert.equal(requests.steps,4,'four existing paved samples loaded exactly once across both houses directions');
  // Real route out of bay: revisit the overlook in reverse and follow sentier.
  await f.locator('#vue-baie').click();await f.locator('#overlook').waitFor({timeout:30000});await wait(p,()=>blacklaceSharedAudio.nature.soundscapeSnapshot().scene==='bay-overlook','reverse overlook');
  await f.locator('#back-link').click();
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.scene==='coast'&&s.voices.ocean.cutoff>20000&&s.voices.ocean.gain>.28&&s.voices.wind.gain<.003&&s.voices.gulls.gain<.003&&s.voices.water.gain<.003&&s.voices.courtyard.gain<.003&&(s.night?s.voices.birds.gain<.003:s.voices.birds.gain>.07)},'ordinary coast restored');
  console.log(width,height,'ordinary coast',await snapshot());
  // The coastal walking module may load its own samples; ocean/wind must remain shared.
  assert.equal(requests.ocean,1);assert.equal(requests.wind,1);
  await p.goto(base+'rotas-cote/overlook.html');
  await p.locator('#bay-sound').click();
  await p.locator('#bay-sound[aria-pressed=true]').waitFor();
  await p.waitForTimeout(1200);
  assert.equal(await p.evaluate(()=>audioContexts),1);
  await p.locator('#bay-sound').click();
  await p.locator('#bay-sound[aria-pressed=false]').waitFor();
  await c.close();
 }
 const reduced=await b.newContext({viewport:{width:393,height:851},reducedMotion:'reduce'});
 await reduced.addInitScript(()=>{Date.prototype.getHours=()=>12;});
 const rp=await reduced.newPage();await rp.goto(base+'island/?qa=1#'+encodeURIComponent('rotas-cote/'));await rp.locator('#enter').click();
 await wait(rp,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.scene==='bay-houses'&&s.voices.courtyard?.gain>.07},'static ambient');
 await rp.waitForTimeout(1000);const calm=await rp.evaluate(()=>blacklaceSharedAudio.nature.soundscapeSnapshot());assert.equal(calm.bayProgress,0);assert.equal(calm.footstepCount,0);await reduced.close();
 // Real browser signal: verify low-pass with an offline render of a sine
 // sweep source at the documented distances; no hidden fake WAV or music.
 const p=await b.newPage();
 await p.goto(base+'rotas-cote/overlook.html');
 const signal=await p.evaluate(async()=>{
  const {makeDistantGulls,baySoundscape,makeCourtyard,makeCourtyardWater,bayWalkMix}=await import('../rotas-cote/bay-soundscape.js');
  const c=new OfflineAudioContext(1,44100,44100);
  const gull=makeDistantGulls(c).getChannelData(0);
  let max=0,nonzero=0;for(const x of gull){if(x)nonzero++;max=Math.max(max,Math.abs(x));}
  const rms=async(cutoff,hz)=>{const a=new OfflineAudioContext(1,44100,44100),osc=a.createOscillator(),filter=a.createBiquadFilter();filter.type='lowpass';filter.Q.value=-3;filter.frequency.value=cutoff;osc.frequency.value=hz;osc.connect(filter).connect(a.destination);osc.start();const data=(await a.startRendering()).getChannelData(0);let sum=0;for(let i=10000;i<data.length;i++)sum+=data[i]**2;return Math.sqrt(sum/(data.length-10000))};
  const measure=buffer=>{const a=buffer.getChannelData(0);let peak=0,sum=0,n=0;for(const x of a){peak=Math.max(peak,Math.abs(x));sum+=x*x;if(Math.abs(x)>.001)n++;}return {peak,rms:Math.sqrt(sum/a.length),activity:n/a.length}};
  return {max,nonzero:nonzero/gull.length,courtyard:measure(makeCourtyard(c)),water:measure(makeCourtyardWater(c)),mixStart:bayWalkMix('bay-houses',0),mixEnd:bayWalkMix('bay-houses',1),low:await rms(baySoundscape['bay-overlook'].cutoff,130),high:await rms(baySoundscape['bay-overlook'].cutoff,4000)};
 });
 console.log('Offline sea-filter / original gull signal',signal);
 assert.ok(signal.max>.1&&signal.max<1);assert.ok(signal.nonzero>.04&&signal.nonzero<.20);assert.ok(signal.high<signal.low*.10);
 assert.ok(signal.courtyard.peak>.1&&signal.courtyard.peak<1&&signal.courtyard.activity<.08);assert.ok(signal.water.rms>.01&&signal.water.peak<1);
 assert.ok(signal.mixEnd.ocean>signal.mixStart.ocean&&signal.mixEnd.courtyard===0);
}finally{await b.close()}
