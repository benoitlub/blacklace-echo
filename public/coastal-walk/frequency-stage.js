// Opt-in preview: lightweight scenic overlay, not a replacement for the master.
export function mountFrequencyStage(world,music,{calm=()=>false,progress=()=>1}={}){
 const noop={update(){},destroy(){}};
 if(!world||!music?.setFestivalPreviewFile||new URLSearchParams(location.search).get('festival-preview')!=='1')return noop;
 {
 const stage=document.createElement('div');stage.id='frequency-stage';stage.hidden=true;stage.setAttribute('aria-hidden','true');
 stage.style.cssText='position:absolute;inset:12% 0 8%;z-index:3;pointer-events:none';
 stage.innerHTML=`<svg viewBox="0 0 800 440" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="ffcloth" x2="0" y2="1"><stop stop-color="#75dbd3" stop-opacity=".85"/><stop offset="1" stop-color="#483065" stop-opacity=".65"/></linearGradient><radialGradient id="ffglow"><stop stop-color="#c1ffdd" stop-opacity=".6"/><stop offset="1" stop-color="#8d60da" stop-opacity="0"/></radialGradient></defs><g stroke="#6fc8c0" stroke-width="3" fill="url(#ffcloth)"><path d="M75 310 Q170 115 400 45 Q630 115 725 310 Q550 160 400 180 Q250 160 75 310Z"/><path d="M75 310 Q230 160 400 45 Q305 190 400 180 Q495 190 400 45 Q570 160 725 310" fill="none"/><path d="M75 310V380 M725 310V380 M400 45V180" fill="none"/></g><ellipse cx="400" cy="275" rx="150" ry="115" fill="url(#ffglow)"/><g data-frequency-mandala stroke="#bca3ec" fill="none" stroke-width="2">${Array.from({length:12},(_,i)=>'<ellipse cx="400" cy="245" rx="85" ry="31" transform="rotate('+i*15+' 400 245)"/>').join('')}</g><path d="M270 310H530L575 352H225Z" fill="#24223a" stroke="#85d4cd"/><rect x="355" y="280" width="90" height="32" rx="4" fill="#382e50" stroke="#a9f4d8"/><circle cx="400" cy="264" r="10" fill="#c6a58c"/><path d="M385 280Q400 269 415 280" stroke="#b9a2df" stroke-width="10" fill="none"/><g data-frequency-lasers stroke="#8fe9df" opacity=".23" stroke-width="2"><path d="M300 305L80 90M500 305L720 90M400 305L400 20"/></g><g data-frequency-particles fill="#d0ffe5" opacity=".18">${Array.from({length:36},(_,i)=>`<circle cx="${240+(i*47)%322}" cy="${85+(i*63)%205}" r="${1+(i%3)*.65}"/>`).join("")}</g></svg>`;
 world.append(stage);
 const panel=document.createElement('section'); panel.id='frequency-audio-preview';panel.setAttribute('aria-label','Régie Feuch Frequency');
 panel.style.cssText='position:absolute;z-index:11;left:12px;top:max(12px,env(safe-area-inset-top));width:min(310px,calc(100% - 24px));padding:10px;border:1px solid #6fc8c088;border-radius:12px;background:#10282be8;color:#e9fff0;font:13px system-ui;pointer-events:auto;';
 panel.innerHTML=`<strong>FEUCH FREQUENCY · Aperçu</strong><p style="margin:6px 0">Overdream — Ultramarine · Sun Station Records, Soundprints (2011) · <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener noreferrer" style="padding:0;min-height:0">CC BY 3.0</a> · <a href="https://archive.org/details/SSTAR12" target="_blank" rel="noopener noreferrer" style="padding:0;min-height:0">source</a></p><button type="button" data-frequency-select>Choisir le MP3 local</button><input type="file" accept="audio/mpeg,.mp3" hidden><button type="button" data-frequency-stop disabled>Stop</button><p role="status" style="margin:6px 0">Fichier local uniquement, aucun téléversement.</p>`;
 world.parentElement.append(panel);const input=panel.querySelector('input'),status=panel.querySelector('[role=status]'),stop=panel.querySelector('[data-frequency-stop]');
 panel.addEventListener('pointerdown',e=>e.stopPropagation());
 panel.querySelector('[data-frequency-select]').onclick=()=>input.click();
 input.onchange=async()=>{const file=input.files?.[0];if(!file)return;status.textContent='Vérification du MP3…';try{await music.start();const ok=await music.setFestivalPreviewFile(file);if(ok){status.textContent='Lecture locale · Ultramarine';stop.disabled=false;}}catch(e){status.textContent=e.message||'Lecture impossible';}finally{input.value='';}};
 stop.onclick=()=>{music.clearFestivalPreview();stop.disabled=true;status.textContent='Aperçu arrêté.';};
 const sync=()=>{stage.hidden=world.dataset.scene!=='celestial-plateau';stage.style.display=stage.hidden?'none':'';panel.hidden=stage.hidden;};
 const observer=new MutationObserver(sync);observer.observe(world,{attributes:true,attributeFilter:['data-scene']});sync();
 const laser=stage.querySelector('[data-frequency-lasers]'),mandala=stage.querySelector('[data-frequency-mandala]'),particles=stage.querySelector('[data-frequency-particles]');
 let smooth={bass:0,mid:0,treble:0};
 function update(bands){if(stage.hidden)return;music.setFestivalApproach(progress());const playing=music.playbackSnapshot().track==='festival-ultramarine-local';for(const k of Object.keys(smooth)){const v=playing&&!calm()?Math.min(1,Math.max(0,Number(bands?.[k])||0)):0;smooth[k]=smooth[k]*.90+v*.10;}laser.setAttribute('opacity',String(.18+.45*smooth.mid));mandala.setAttribute('stroke-width',String(2+2*smooth.bass));particles.setAttribute('opacity',String(.15+.45*smooth.treble));}
 function destroy(){observer.disconnect();stage.remove();panel.remove()}
 return {update,destroy};
 }
}
