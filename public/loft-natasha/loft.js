import {mountNatashaLoft} from '../natasha-loft-live.js';
import {mountVisitorDialogue} from '../visitor-dialogue.js?v=inline-npc-1';
const stages=Object.freeze({
  approche:{image:'approche',previous:'../petit-port-rotas/index.html?scene=quai',back:'← Le quai',next:'#seuil',action:'S’approcher →'},
  seuil:{image:'seuil',previous:'#approche',back:'← Le quai',next:'#interieur',action:'Entrer →'},
  interieur:{image:'interieur',previous:'#seuil',back:'← La porte'}
});
const portraits=Object.freeze({micro:'01-Natasha-au-micro.png',notes:'02-Natasha-lit-ses-notes.png',accueil:'03-Natasha-accueille.png'});
const root=document.querySelector('#loft'), decor=document.querySelector('#decor'), figure=document.querySelector('#figure');
const walk=document.querySelector('#walk'), back=document.querySelector('#back'), forward=document.querySelector('#forward');
const convo=document.querySelector('#conversation');
const freeTalk=document.querySelector('#natasha-free-dialogue');
const dialogueEndpoint='https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-dialogue';
let dialogue=null;
function updateFreeTalk(status){
  const available=status==='here';freeTalk.hidden=!available;
  if(available&&!dialogue){
    dialogue=mountVisitorDialogue(freeTalk,{
      character:()=> 'natasha',place:()=> 'rotas',endpoint:dialogueEndpoint,
      onReply:(reply)=>{const line=document.querySelector('[data-loft-line]');line.textContent=reply;
        const figure=document.querySelector('#figure');if(!figure.hidden)figure.src='assets/'+portraits.micro;
      }
    });
  }else if(!available&&dialogue){dialogue.destroy();dialogue=null;}
}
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
 live?.destroy();live=undefined;updateFreeTalk('away');figure.hidden=true;
 if(stage==='interieur'){
   const present=(status,pose)=>{
     figure.hidden=status!=='here'&&status!=='busy';
     if(!figure.hidden)figure.src='assets/'+portraits[pose];
    updateFreeTalk(status);
   };
   live=mountNatashaLoft(root,{endpoint,onPose:present});
 }
}
addEventListener('hashchange',sync);addEventListener('pagehide',event=>{if(!event.persisted)live?.destroy();dialogue?.destroy();});sync();
