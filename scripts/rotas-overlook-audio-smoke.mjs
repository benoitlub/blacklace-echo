import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const base=process.env.ISLAND_URL||'http://127.0.0.1:8080/blacklace-echo/';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
async function wait(p, predicate, label){for(let i=0;i<80;i++){if(await p.evaluate(predicate))return;await p.waitForTimeout(100);}throw Error('timeout '+label)}
try {
 for(const [width,height] of [[393,851],[851,393]]){
  const c=await b.newContext({viewport:{width,height},hasTouch:true,isMobile:true});
  await c.addInitScript(()=>{sessionStorage.setItem('blacklace-audio','on');window.audioContexts=0;const Native=window.AudioContext;window.AudioContext=class extends Native{constructor(...a){super(...a);window.audioContexts++}}});
  await c.route('**/api/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{phase:'phase-signal',night:false,entries:0}}));
  const p=await c.newPage(), requests={ocean:0,wind:0};
  p.on('request',r=>{if(r.url().endsWith('/assets/audio/ocean.ogg'))requests.ocean++;if(r.url().endsWith('/balade/son/vent.mp3'))requests.wind++});
  await p.goto(base+'island/?qa=1#'+encodeURIComponent('rotas-cote/'));
  await p.locator('#enter').click();
  const snapshot=()=>p.evaluate(()=>blacklaceSharedAudio.nature.soundscapeSnapshot());
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.scene==='bay-houses'&&s.voices?.wind?.gain>.03&&s.voices.ocean.cutoff<980},'houses');
  assert.equal((await snapshot()).scene,'bay-houses');
  const f=p.frameLocator('#scene');await f.locator('#sortie[href="overlook.html"]').click();
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.scene==='bay-overlook'&&s.voices.ocean.cutoff<550&&s.voices.ocean.gain<.19&&s.voices.gulls.gain>.07&&s.voices.birds.gain<.003},'overlook');
  const s=await snapshot();console.log(width,height,'overlook',s);
  assert.equal(s.state,'running');assert.ok(s.voices.wind.gain>.043);
  assert.equal(await p.evaluate(()=>audioContexts),2);
  assert.equal(await p.frames().find(f=>f.parentFrame()).evaluate(()=>audioContexts),0);
  assert.equal(requests.ocean,1);assert.equal(requests.wind,1);
  // Pause/mute belongs to the existing host button, not a local audio context.
  await p.locator('#sound').click();
  await wait(p,()=>blacklaceSharedAudio.nature.soundscapeSnapshot().state==='suspended','host muted');
  await p.locator('#sound').click();
  await wait(p,()=>blacklaceSharedAudio.nature.soundscapeSnapshot().state==='running','host resumed');
  await f.locator('#back-link').click();
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.scene==='bay-return'&&s.voices.ocean.cutoff>1000&&s.voices.ocean.pan<-.35},'return');
  // Return to normal coast: extra voices fade to zero and the filter opens.
  await p.evaluate(()=>blacklaceSharedAudio.nature.setScene('coast'));
  await wait(p,()=>{const s=blacklaceSharedAudio.nature.soundscapeSnapshot();return s.voices.ocean.cutoff>20000&&s.voices.ocean.gain>.28&&s.voices.wind.gain<.003&&s.voices.gulls.gain<.003&&s.voices.birds.gain>.07},'ordinary coast restored');
  console.log(width,height,'ordinary coast',await snapshot());
  await p.goto(base+'rotas-cote/overlook.html');
  await p.locator('#bay-sound').click();
  await p.locator('#bay-sound[aria-pressed=true]').waitFor();
  await p.waitForTimeout(1200);
  assert.equal(await p.evaluate(()=>audioContexts),1);
  await p.locator('#bay-sound').click();
  await p.locator('#bay-sound[aria-pressed=false]').waitFor();
  await c.close();
 }
 // Real browser signal: verify low-pass with an offline render of a sine
 // sweep source at the documented distances; no hidden fake WAV or music.
 const p=await b.newPage();
 await p.goto(base+'rotas-cote/overlook.html');
 const signal=await p.evaluate(async()=>{
  const {makeDistantGulls,baySoundscape}=await import('../rotas-cote/bay-soundscape.js');
  const c=new OfflineAudioContext(1,44100,44100);
  const gull=makeDistantGulls(c).getChannelData(0);
  let max=0,nonzero=0;for(const x of gull){if(x)nonzero++;max=Math.max(max,Math.abs(x));}
  const rms=async(cutoff,hz)=>{const a=new OfflineAudioContext(1,44100,44100),osc=a.createOscillator(),filter=a.createBiquadFilter();filter.type='lowpass';filter.Q.value=-3;filter.frequency.value=cutoff;osc.frequency.value=hz;osc.connect(filter).connect(a.destination);osc.start();const data=(await a.startRendering()).getChannelData(0);let sum=0;for(let i=10000;i<data.length;i++)sum+=data[i]**2;return Math.sqrt(sum/(data.length-10000))};
  return {max,nonzero:nonzero/gull.length,low:await rms(baySoundscape['bay-overlook'].cutoff,130),high:await rms(baySoundscape['bay-overlook'].cutoff,4000)};
 });
 console.log('Offline sea-filter / original gull signal',signal);
 assert.ok(signal.max>.1&&signal.max<1);assert.ok(signal.nonzero>.04&&signal.nonzero<.20);assert.ok(signal.high<signal.low*.10);
}finally{await b.close()}
