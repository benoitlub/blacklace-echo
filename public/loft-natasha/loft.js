import {mountNatashaLoft} from '../natasha-loft-live.js';
const stages=Object.freeze({
  approche:{image:'approche',previous:'../petit-port-rotas/index.html?scene=quai',back:'← Le quai',next:'#seuil',action:'S’approcher →'},
  seuil:{image:'seuil',previous:'#approche',back:'← Le quai',next:'#interieur',action:'Entrer →'},
  interieur:{image:'interieur',previous:'#seuil',back:'← La porte'}
});
const portraits=Object.freeze({micro:'01-Natasha-au-micro.png',notes:'02-Natasha-lit-ses-notes.png',accueil:'03-Natasha-accueille.png'});
const root=document.querySelector('#loft'), decor=document.querySelector('#decor'), figure=document.querySelector('#figure');
const walk=document.querySelector('#walk'), back=document.querySelector('#back'), forward=document.querySelector('#forward');
const convo=document.querySelector('#conversation');
const endpoint=window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL;
let stage, live;
for(const file of ['seuil.webp','interieur.webp',...Object.values(portraits)]){const image=new Image();image.src='assets/'+file;}
function sync(){
 const id=location.hash.slice(1);
 const next=Object.hasOwn(stages,id)?id:'approche';
 if(next===stage)return;
 const step=stages[next];stage=next;
 back.href=step.previous;back.textContent=step.back;
 decor.src='assets/'+step.image+'.webp';decor.classList.remove('arrive');void decor.offsetWidth;decor.classList.add('arrive');
 walk.hidden=stage==='interieur';convo.hidden=stage!=='interieur';
 if(step.next){forward.href=step.next;forward.textContent=step.action;}
 live?.destroy();live=undefined;figure.hidden=true;
 if(stage==='interieur'){
   const present=(status,pose)=>{
     figure.hidden=status!=='here'&&status!=='busy';
     if(!figure.hidden)figure.src='assets/'+portraits[pose];
   };
   live=mountNatashaLoft(root,{endpoint,onPose:present});
 }
}
addEventListener('hashchange',sync);addEventListener('pagehide',event=>{if(!event.persisted)live?.destroy();});sync();
