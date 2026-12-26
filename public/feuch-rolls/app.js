import {init,decide,catchUp,why,traits,clear,modes} from './agent.js'
import {character,silence,play} from './art.js'
import {counter} from './comptoir.js'
import {mountRollOffer} from './roll-offer.js?v=pepin-roll-2'
const $=id=>document.getElementById(id)
const riddimButton=$('riddim')
let shopMusic=null,wantsRiddim=false,riddimEpoch=0,releaseAmbience;
let sharedAudio;try{if(parent!==window)sharedAudio=parent.blacklaceSharedAudio}catch{}
function holdRiddimAmbience(){if(!releaseAmbience&&sharedAudio?.holdAmbience)releaseAmbience=sharedAudio.holdAmbience()}
function releaseRiddimAmbience(){releaseAmbience?.();releaseAmbience=undefined}
function reflectRiddim(on,label=on?'Couper le riddim':'Écouter le riddim'){
 riddimButton.setAttribute('aria-pressed',String(on))
 riddimButton.textContent=label
}
function stopRiddim(){
 wantsRiddim=false
 riddimEpoch++
 shopMusic?.pause()
 releaseRiddimAmbience()
 reflectRiddim(false)
}
riddimButton.onclick=async()=>{
 if(wantsRiddim){stopRiddim();return}
 wantsRiddim=true
 holdRiddimAmbience()
 const request=++riddimEpoch
 reflectRiddim(true,'Chargement du riddim…')
 if(!shopMusic){
  shopMusic=new Audio()
  shopMusic.preload='none'
  shopMusic.loop=true
  // Only requested after the visitor enables the shop's separate music.
  const opus=shopMusic.canPlayType('audio/ogg; codecs=opus')
  shopMusic.src=new URL(opus?'./audio/pepin-roots-78.ogg':'./audio/pepin-roots-78.mp3',import.meta.url)
 }
 try{
  await shopMusic.play()
  if(request!==riddimEpoch){if(!wantsRiddim)shopMusic.pause();return}
  reflectRiddim(true)
 }catch{
  if(request===riddimEpoch){stopRiddim();reflectRiddim(false,'Réessayer le riddim')}
 }
}
$('speak').addEventListener('click',stopRiddim,true)
addEventListener('pagehide',stopRiddim)
try{const shellMute=parent!==window?parent.document.querySelector('#sound'):null;const stopWhenMuted=()=>queueMicrotask(()=>{if(wantsRiddim&&sharedAudio?.enabled===false)stopRiddim()});shellMute?.addEventListener('click',stopWhenMuted);addEventListener('pagehide',()=>shellMute?.removeEventListener('click',stopWhenMuted),{once:true})}catch{}

mountRollOffer(document)
const shapes={
 book:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 info:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M12 11v6M12 7v.25',
 help:'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M9 9a3 3 0 1 1 5 2.2Q12 12 12 14M12 17v.25',
 spark:'M10 3Q10 11 2 12Q10 12 10 21Q10 12 18 12Q10 11 10 3M19 2v6m-3-3h6',
 pause:'M8 5v14M16 5v14',play:'M6 4v16l13-8Z', stop:'M5 5h14v14H5Z',close:'M5 5l14 14m0-14L5 19',
 bell:'M2 19h20M4 16a8 8 0 0 1 16 0ZM12 8V5m-2 0h4',lab:'M9 3h6M10 3v7L4 19q-1 2 2 2h12q3 0 2-2l-6-9V3M8 14h8',
 volume:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m-6 0 6-6',
 waves:'M3 10v4m4-8v12m5-15v18m5-14v10m4-7v4'
}
const icon=k=>'<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(k==='pause'?3:1.75)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(x=>x.innerHTML=icon(x.dataset.icon))
const stage=counter($,icon),storage='pepin.feuch.1'
let data,lab=false,avatar,plain=false,playing=false
const time=e=>new Date(e.t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})
const date=e=>new Date(e.t).toLocaleDateString('fr-FR',{month:'short',day:'numeric'})+' à '+time(e)
const note=e=>e.basic+(e.line?' '+e.line:'')
const fmt=v=>v.toFixed(2).replace('.',',')
function save(){
 try{localStorage.setItem(storage,JSON.stringify(data))}catch{$('alert').hidden=false;$('alert').textContent='Mémoire locale indisponible. Le carnet restera ouvert le temps de cette session.'}
}
try{data=JSON.parse(localStorage.getItem(storage))}catch{}
const first=!data?.log?.length
if(first){
 data=init();decide(data);data.seed=crypto.getRandomValues(new Uint32Array(1))[0]
}else catchUp(data)
save()
function hush(){
 silence();playing=false;$('sound').innerHTML=icon('waves')+'Écouter'
}
function observe(){
 let e=data.log[0];hush()
 if(!lab)return
 $('place').textContent=e.place
 $('quote').textContent='« '+(plain?e.basic:note(e)).replaceAll('« ','“').replaceAll(' »','”')+' »'
 $('actual').setAttribute('aria-pressed',!plain);$('plain').setAttribute('aria-pressed',plain)
 $('compare').hidden=!e.mode;$('noRoll').hidden=!!e.mode
 $('stamp').textContent='Tour '+e.n+' · '+time(e)
 let key=plain?clear:e.key
 $('sig').innerHTML=Array.from(key,x=>'<i class="bar b'+x+'"></i>').join('')
 $('action').textContent=plain?'Version de référence':modes[e.mode]+' · '+key
 $('whykey').textContent=plain?'Voir son choix réel':'Pourquoi ce choix ?'
 avatar(key)
}
function update(){
 $('bookcount').textContent=data.log.length
 $('pause').innerHTML=icon(data.paused?'play':'pause')+(data.paused?'Reprendre':'Pause')
 $('status').textContent=data.paused?'En pause':'En éveil'
 $('status').classList.toggle('still',data.paused)
}
function fresh(){
 save();update();plain=false;observe();tick()
}
function step(){
 decide(data);if(data.paused)data.rem=data.tempo
 fresh()
}
function tick(){
 if(document.hidden)return
 if(!data.paused&&!$('modal').open&&Date.now()>=data.due&&(!playing||Date.now()-data.due>8000)){
  catchUp(data);save();plain=false;observe();update()
 }
 const n=Math.max(0,Math.ceil((data.due-Date.now())/1000))
 $('clock').textContent=data.paused?'Rythme suspendu':'Choix dans '+Math.floor(n/60)+' min '+String(n%60).padStart(2,'0')+' s'
}
function viewLab(flag){

 if(flag)stopRiddim()
 lab=flag;$('shop').hidden=lab;$('lab').hidden=!lab
 document.body.classList.toggle('shop',!lab)
 $('switch').innerHTML=icon(lab?'bell':'lab')+(lab?'Comptoir':'Son labo')
 if(lab){
  stage.quiet()
  if(!avatar)avatar=character($('art'))
  window.dispatchEvent(new Event('resize'));plain=false;observe();update()
 }else{
  hush();if(stage.current()?.n!==data.log[0].n)stage.begin(data.log[0])
 }
 window.scrollTo(0,0)
}
$('switch').onclick=()=>viewLab(!lab)
$('plain').onclick=()=>{plain=true;observe()}
$('actual').onclick=()=>{plain=false;observe()}
$('sound').onclick=async()=>{
 if(playing){hush();return}
 playing=true;$('sound').innerHTML=icon('stop')+'Arrêter'
 const e=data.log[0]
 try{await play(e,plain?clear:e.key,hush)}catch{hush();$('sound').textContent='Audio indisponible'}
}
$('pause').onclick=()=>{
 if(!data.paused)data.rem=Math.max(0,data.due-Date.now())
 else data.due=Date.now()+(data.rem??data.tempo)
 data.paused=!data.paused;update();save();tick()
}
$('next').onclick=step
$('bell').onclick=$('again').onclick=()=>{
stage.ring();if(stage.current().n===data.n)step()
 stage.begin(data.log[0])
}
function modal(title,html){
 hush();stage.quiet();stopRiddim()
 $('modalName').textContent=title;$('content').innerHTML=html
 if(!$('modal').open)$('modal').showModal()
 $('modal').scrollTop=0
}
$('close').onclick=()=>$('modal').close()
$('modal').onclick=e=>{if(e.target===$('modal')&&!(e.clientX>e.target.getBoundingClientRect().left&&e.clientX<e.target.getBoundingClientRect().right&&e.clientY>e.target.getBoundingClientRect().top&&e.clientY<e.target.getBoundingClientRect().bottom))$('modal').close()}
$('about').onclick=()=>modal('Chez Pépin',`
 <p>À Rotas, Pépin essaie ses propres Feuch Rolls avant de faire sa pub. Il est seul en lice pour le titre de vendeur du mois.</p>
 <h3>Au comptoir</h3><p>Choisis une réplique ou écris à Pépin. La sonnette déclenche sa prochaine pub, inspirée de son dernier essai. Si rien n’a changé depuis, Pépin fait un nouveau choix. Le haut-parleur utilise une voix française locale si ton appareil en propose une.</p>
 <h3>Dans le labo</h3><p>Chaque Roll combine neuf réglages fictifs à trois niveaux. Pépin met en concurrence quatorze options, dont l’observation à jeun. Il favorise la découverte, apprend des résultats et se repose quand les essais s’accumulent.</p>
 <p>Les réglages influencent son regard, les notes de musique et son discours. Compare la même scène avec et sans Feuch. « Choix suivant » avance la simulation, même en pause.</p>
 <h3>Ce qui tourne vraiment</h3><p>Un programme local choisit ses essais et ses scènes. Les boutons jouent des répliques écrites. Pour une question libre, Sherlock reçoit le message, la dernière réplique de Pépin et ses réglages du comptoir. Il construit un rôle pour Qwen. La mention « Qwen » signale une réponse vérifiée, « Réplique écrite » un retour au scénario. Les souvenirs, la fatigue et la curiosité sont simulés. Le Feuch Roll gratuit est un objet de jeu réutilisable dans le sac de l’île. Aucune substance réelle ni paiement.</p>
 <p>Le carnet garde les 180 derniers tours dans ce navigateur. Au retour, le programme recalcule jusqu’à 12 tours écoulés. Aucune publication vers Sub Rosa.</p>
 <small>Blacklace Island · Feuch Rolls</small>`)
$('tempo').onclick=()=>{
 const options=[42000,180000,900000,3600000]
 modal('Rythme de Pépin','<p>Intervalle entre ses choix autonomes. La conversation au comptoir attend ta réponse, même si le labo continue.</p>'+options.map((ms,i)=>'<button data-ms="'+ms+'" class="sub '+(ms===data.tempo?'chosen':'')+'">'+['42 secondes','3 minutes','15 minutes','1 heure'][i]+'</button>').join('')+'<h3>Quand tu reviens</h3><p>Si la simulation est active, Pépin reconstitue au maximum 12 tours manqués. Les tours recalculés sont signalés dans le carnet.</p>')
 document.querySelectorAll('[data-ms]').forEach(b=>b.onclick=()=>{data.tempo=Number(b.dataset.ms);data.due=Date.now()+data.tempo;data.rem=data.tempo;save();$('modal').close();tick()})
}
function detail(e,back=false){
 const bars=Array.from(e.key,(n,i)=>'<div class="trait"><span>'+traits[i]+'</span><span class="track"><i style="width:'+50*n+'%"></i></span>'+n+'</div>').join('')
 modal('Le choix de Pépin',`<small>Tour ${e.n} · ${e.place} · ${date(e)}</small><p class="code">${modes[e.mode]} · ${e.key}</p>
 <p>« ${why(e)} »</p>
 <h3>Les deux premiers sur 14</h3>
 <p>Le programme a donné ${fmt(e.score)} à ${e.key} et ${fmt(e.other)} à ${e.alt}. Il tient compte des résultats précédents, de la nouveauté, de la fatigue et d’une part de hasard.</p>
 <small>Fatigue avant décision · ${Math.round(e.before*100)} %<br>Résultat simulé · ${Math.round(e.reward*100)} / 100<br>Moyenne de cette signature · ${Math.round(e.avg*100)} / 100 sur ${e.count+1} essai${e.count?'s':''}</small>
 <h3>Les neuf réglages</h3>${bars}
 <p></p><small>0 = neutre, 1 = léger, 2 = marqué. Les scores traduisent les règles du jeu, sans mesure biologique.</small>
 ${back?'<button id="back" class="sub">Retour au carnet</button>':''}`)
 if(back)$('back').onclick=book
}
$('signature').onclick=()=>detail(data.log[0])
function download(){
 const md=['# Le carnet de Pépin','Feuch Rolls · Blacklace Island','Simulation de fiction',...data.log.map(e=>'## Tour '+e.n+' • '+e.place+' • '+new Date(e.t).toLocaleString('fr-FR')+(e.replay?' (recalculé)':'')+'\n\n'+modes[e.mode]+' · '+e.key+'\n\n'+note(e)+'\n\n'+why(e))].join('\n\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([md],{type:'text/markdown;charset=utf-8'}))
 a.download='Carnet-de-Pepin.md';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function book(){
 let stats=[0,0,0]
 for(const e of data.log)stats[e.mode]++
 modal('Son carnet',`<p>Inventions · ${stats[1]} &nbsp; Reprises · ${stats[2]} &nbsp; À jeun · ${stats[0]}</p><small>Dans ce navigateur · 180 tours maximum</small><button class="sub" id="export">Exporter le carnet</button>`+data.log.map((e,i)=>`<div class="note"><div class="row"><strong>${e.place}</strong><small>Tour ${e.n}</small></div><small>${date(e)}${e.replay?' · Recalculé':''}</small><p>« ${note(e)} »</p><div class="row"><small>${modes[e.mode]} · ${e.key}</small><button class="edit" data-n="${i}">Son choix</button></div></div>`).join(''))
 $('export').onclick=download
 document.querySelectorAll('[data-n]').forEach(b=>b.onclick=()=>detail(data.log[b.dataset.n],true))
}
$('book').onclick=book
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){hush();stage.quiet();stopRiddim()}
 else{try{const s=JSON.parse(localStorage.getItem(storage));if(s&&s.n>data.n){data=s;update();plain=false;observe()}}catch{}tick()}
})
// The authored binary choices at the counter run entirely locally.
update();stage.begin(data.log[0],first);tick();setInterval(tick,600)

