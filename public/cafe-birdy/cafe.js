import {mountTerraceReading} from './terrace-reading.js';
import {mountDialogueBubbles} from '../conversation-bubbles.mjs?v=shared-2';
import {evening,eveningBrain} from './birdy-night.js?v=birdy-rythme-14'
import {dayChoices} from './birdy-choices.mjs'
import {dialogueBeats} from './birdy-beats.mjs'
import {installCreatureConsole} from './creature-console.js?v=1'
import {syncBirdyChristmas} from './christmas.js?v=1'
import {tableScene,phaseAt,refreshIslandClock} from './island-time.mjs'
import {week,weekday,greeting} from './manche.js'
import {mountVisitorDialogue} from './visitor-dialogue.js'
import {brain,lines,pages} from './birdy.js?v=birdy-rythme-14'
import {flying,noise,whistle,birdcall} from './nature.js?v=studio-spatial-1'
const $=id=>document.getElementById(id)
let day=weekday(),today=day
const bayView=installBayView(()=>'manche'+day+'.webp')
function dress(i){
 day=i
 $('terrasse').style.setProperty('--birdy-table-photo','url(manche'+i+'.webp)')
 bayView.sync()
 $('tablePhoto').setAttribute('aria-label','Birdy et Biscotte, '+week[i][0]+'. '+week[i][2])
}
dress(day)
const birdy=brain(()=>day),recall=[['Birdy',lines.welcome[0]]]
const icon=name=>'<svg aria-hidden="true"><use href="#'+name+'"/></svg>'
import {walk} from './walk.js?v=studio-spatial-1'
import {installBayView} from './bay-view.js?v=studio-spatial-1'
const turns=['raccord','lisiere','soiree','balade','terrasse','baie','comptoir','sentier']
const names=['Sol','La','Si'],song=[0,2,1]
let current,answer=[],timers=[],mode=false,lastPage=1,seen=false
function button(label,act,symbol){
 const b=document.createElement('button')
 if(symbol)b.innerHTML=icon(symbol)
 b.append(label);b.onclick=act;return b
}
function showBook(page=lastPage){
 const isChat=page===-1
 const el=$('content'),tabs=$('tabs')
 $('label').textContent=isChat?'À la table de Birdy':'Carnet de Birdy'
 el.replaceChildren();tabs.replaceChildren()
 const heading=document.createElement('h2')
 heading.textContent=isChat?'Notre conversation':pages[page][0];el.append(heading)
 if(isChat){
   for(const [who,text] of recall){
     const n=document.createElement('strong');n.textContent=who
     const p=document.createElement('p');p.textContent=text;el.append(n,p)
   }
   tabs.append(button('Reprendre',()=>$('book').close()))
 }else{
   lastPage=page
   for(const text of pages[page].slice(1)){
    const p=document.createElement('p');p.textContent=text;el.append(p)
   }
   const end=document.createElement('em');end.textContent='Birdy';el.append(end)
   ;['Colibri','Biscotte','Feulette'].forEach((label,i)=>{
     let b=button(label,()=>showBook(i))
     b.classList.toggle('active',i===page);b.setAttribute('aria-pressed',String(i===page));tabs.append(b)
   })
 }
 if(!$('book').open)$('book').showModal()
 $('book').scrollTop=isChat?$('book').scrollHeight:0
}
$('shut').onclick=()=>$('book').close()
$('book').onclick=e=>{if(e.target===$('book')){
 let r=e.target.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()
}}
$('journal').onclick=()=>showBook()
$('sketch').onclick=()=>showBook(1)
$('paper').onclick=()=>showBook(0)
$('past').onclick=()=>showBook(-1)
const go=key=>{location.hash=key}
function drawOptions(box,choices,choose){
 box.replaceChildren(...choices.map(([label,target])=>button(label,()=>choose(target,label))))
}
function drawDay(line){
 drawOptions($('choices'),dayChoices(line),(target,label)=>{
  $('day-write').open=false
  if(target==='@book'){showBook();return}
  if(target==='@lesson'){if(mode)demo();else startLesson(label);return}
  if(target.startsWith('@')){go(target.slice(1));return}
  if(mode)stopLesson(null)
  const line=target==='outfit'?birdy.reply(label):birdy.go(target)
  say(line,label);$('speech').focus({preventScroll:true})
 })
}
function showBeats(id,text){
 const pages=dialogueBeats(text)
 const message=$(id),next=$(id+'-next')
 let i=0
 const draw=()=>{
   message.textContent=pages[i];message.scrollTop=0
   next.hidden=i>=pages.length-1
   next.setAttribute('aria-label','Lire la suite, '+(i+2)+' sur '+pages.length)
 }
 next.onclick=()=>{if(i<pages.length-1){i++;draw();if(next.hidden)message.focus({preventScroll:true})}}
 draw()
}
function say(line,user=''){
 if(user)recall.push(['Toi',user])
 recall.push(['Birdy',line[0]]);while(recall.length>80)recall.shift()
 $('past').hidden=false
 showBeats('speech',line[0]);drawDay(line)
 if(birdy.topic==='tea')birdcall()
}
let pending
const chat=mountVisitorDialogue($('chat'),{
  character:()=> 'birdy',place:()=> 'cafe-birdy',
  endpoint:'local:birdy',
  // Keep the exact Pépin form and its scripted-reply checks. The draft stays offline.
  fetcher:async(_url,{body})=>{
    const {character,place,message}=JSON.parse(body)
    if(character!=='birdy'||place!=='cafe-birdy')throw Error('Contexte incorrect')
    pending={message,pair:birdy.reply(message)}
    return {ok:true,json:async()=>({reply:pending.pair[0],source:'scripted'})}
  },
  onReply:txt=>{
    if(!pending||pending.pair[0]!==txt)return
    if(birdy.topic==='lesson')startLesson(pending.message)
    else say(pending.pair,pending.message)
    pending=null
    if(matchMedia('(pointer:coarse)').matches)input.blur()
  }
})
function prepareReply(id){
 const box=$(id), field=box.querySelector('input'), send=box.querySelector('button')
 field.placeholder='Écris à Birdy…'
 field.setAttribute('aria-label','Ton message à Birdy')
 field.setAttribute('enterkeyhint','send')
 send.textContent='Répondre'
 send.setAttribute('aria-label','Répondre à Birdy')
 send.title='Répondre à Birdy'
 send.addEventListener('click',event=>{if(!field.value.trim()){event.preventDefault();field.focus()}})
 return field
}
const input=prepareReply('chat')
const status=$('chat').querySelector('small')
new MutationObserver(()=>{if(status.textContent.startsWith('Réplique écrite'))status.textContent='Dialogue scénarisé · sur cet appareil'}).observe(status,{childList:true})
function cancel(){
 timers.forEach(clearTimeout);timers=[];answer=[]
 document.querySelectorAll('[data-note]').forEach(key=>key.classList.remove('lit'))
}
function after(fn,ms){timers.push(setTimeout(fn,ms))}
function blink(n){
 const key=document.querySelector('[data-note="'+n+'"]')
 key.classList.add('lit');after(()=>key.classList.remove('lit'),250)
}
function active(value){
 mode=value;$('lesson').hidden=!value;$('day-write').hidden=value
}
function demo(){
 cancel();noise(true);birdcall()
 $('tune').textContent='À toi de jouer · Sol, si, la'
 song.forEach((n,i)=>after(()=>blink(n),365*i))
}
function startLesson(text='Son chant'){
 active(true);say(birdy.go('lesson'),text);demo()
}
function stopLesson(next='again',user=''){
 cancel();active(false);chat.reset()
 if(next)say(birdy.go(next),user)
}
document.querySelectorAll('[data-note]').forEach(el=>el.onclick=()=>{
 const n=Number(el.dataset.note)
 if(!mode||answer.length>=song.length)return
 whistle(n);blink(n);answer.push(n)
 $('tune').textContent=answer.map(v=>names[v]).join('   ·   ')+'   ·   –'.repeat(3-answer.length)
 if(answer.length===song.length){
   if(answer.every((n,i)=>n===song[i])){
    after(()=>{stopLesson('success','♪ Sol, si, la');birdcall([1,2,0,1,2],true)},375)
   }else{
    $('tune').textContent='Presque ! Essaie sol, si, la.'
    answer=[]
   }
 }
})
$('done').onclick=()=>stopLesson()
$('replay').onclick=demo
$('pico').onclick=()=>{
 if(mode)return demo()
 chat.reset();noise(true);birdcall();say(birdy.go('pico'),'J’écoute l’oiseau perché.')
}
$('hello').onclick=()=>{if(mode)stopLesson();$('choices').querySelector('button').focus()}
$('bloom').onclick=$('observe').onclick=()=>showBook(0)
const creatureConsole=installCreatureConsole(phaseAt);
const terraceReading=mountTerraceReading();
let currentBayPhase;
function updateBay(restart=false){
 const phase=phaseAt();
 if(!restart&&currentBayPhase===phase)return;
 currentBayPhase=phase;
 $('baie').dataset.bayPhase=phase;
 const night=phase==='night';
 for(const id of ['flight','freeze','observe','bloom'])$(id).hidden=night;
 flying(!night,true);
}
function route(){
 syncBirdyChristmas()
 const requested=turns.includes(location.hash.slice(1))?location.hash.slice(1):'raccord'
 const next=tableScene(requested)
 if(next!==requested){location.replace('#'+next);return}
 if(next===current){if(next==='baie')updateBay();if(next==='comptoir')creatureConsole.sync();return}
 creatureConsole.close();
 terraceReading.close(false);
 if($('book').open)$('book').close()
 if(mode)stopLesson()
 for(const id of turns)if(id!=='raccord')$(id).hidden=id!==(next==='raccord'?'balade':next)
 walk(next,current)
 creatureConsole.sync();
 bayView.sync()
 const home=['balade','raccord','sentier','lisiere'].includes(next)
 $('nav').href=home?'#comptoir':'#balade'
 $('nav').querySelector('span').textContent=home?'Comptoir':'Terrasse'
 $('nav').querySelector('use').setAttribute('href',home?'#coffee':'#path')
 if(next==='baie')updateBay(true);else flying(false);
 if(current==='baie'&&next==='terrasse'&&!seen){
   seen=true;say(birdy.go('colibri'),'Je viens de regarder la baie.')
 }
 
 if(current)window.scrollTo(0,0)
 current=next
}
showBeats('speech',greeting(day)[0]);drawDay(greeting(day))
function selectDay(i){
 dress(i);chat.reset();if(mode)stopLesson()
 birdy.go('welcome');say(greeting(i))
}
function refreshDay(){
 route()
 if(today===weekday())return
 today=weekday();selectDay(today)
}
document.addEventListener('visibilitychange',refreshDay)
setInterval(refreshDay,60000)
window.addEventListener('hashchange',route)
window.addEventListener('birdy-island-phase',route)
document.addEventListener('visibilitychange',refreshIslandClock)
setInterval(refreshIslandClock,30000)
route()
void refreshIslandClock()

const night=eveningBrain()
function showNight(turn){
 $('eveningPose').src='pose'+turn.pose+'.webp'
 showBeats('answer',turn.text)
 drawOptions($('nightChoices'),turn.choices,(target)=>{
  const next=night.choose(target);if(!next)return
  $('night-write').open=false;showNight(next);$('answer').focus({preventScroll:true})
 })
}
let nightTurn
mountVisitorDialogue($('nightChat'),{
 character:()=> 'birdy', place:()=> 'cafe-birdy',
 endpoint:'local:birdy',
 fetcher:async(_url,{body})=>{
  const {character,place,message}=JSON.parse(body)
  if(character!=='birdy'||place!=='cafe-birdy')throw Error('Contexte incorrect')
  nightTurn=night.reply(message)
  return {ok:true,json:async()=>({reply:nightTurn.text,source:'scripted'})}
 },
 onReply:text=>{if(nightTurn?.text===text){showNight(nightTurn);if(matchMedia('(pointer:coarse)').matches)nightInput.blur()}}
})
const nightInput=prepareReply('nightChat')
const nightStatus=$('nightChat').querySelector('small')
new MutationObserver(()=>{if(nightStatus.textContent.startsWith('Réplique écrite'))nightStatus.textContent='Dialogue scénarisé · sur cet appareil'}).observe(nightStatus,{childList:true})
showNight(evening.opening)


const dayBubbles=mountDialogueBubbles($('conversation'),{line:$('speech'),speechBox:$('speech').parentElement,choices:$('choices')});
const nightBubbles=mountDialogueBubbles(document.querySelector('.nightTalk'),{line:$('answer'),speechBox:$('answer').parentElement,choices:$('nightChoices')});
addEventListener('pagehide',e=>{if(!e.persisted){dayBubbles.destroy();nightBubbles.destroy();}});
