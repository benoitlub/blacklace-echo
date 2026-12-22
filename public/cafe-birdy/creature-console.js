const $=id=>document.getElementById(id);
const beats=[
 "Tu vois cette console ? C’est Creature-Sync. Elle écoute les sons du vivant : les oiseaux, les insectes, les animaux qui nous entourent.",
 "Elle propose une espèce possible et invente une interprétation, souvent très sarcastique. Ce n’est pas une vraie traduction scientifique. Biscotte, lui, prétend qu’elle lui doit des droits d’auteur.",
 "Tu peux l’essayer : ouvre l’application, lance l’écoute et autorise son micro seulement si tu le souhaites. Elle ne s’active pas ici toute seule. Je t’attends au café."
];
export function installCreatureConsole(phaseAt){
 const modal=$('creature-console'),counter=$('comptoir');let step=0;
 function render(){const phase=phaseAt();modal.dataset.consolePhase=phase;modal.dataset.creatureStep=String(step);
  $('creature-art').src=step===0?(phase==='night'?'creature-night.webp':'comptoir.webp'):'creature-device.webp';
  $('creature-count').textContent=(step+1)+' / '+beats.length;
  $('creature-speech').textContent=beats[step];
  $('creature-prev').hidden=step===0;$('creature-next').hidden=step===beats.length-1;$('creature-launch').hidden=step!==beats.length-1;
 }
 function sync(){counter.dataset.consolePhase=phaseAt();if(modal.open)render()}
 function open(){step=0;sync();render();if(!modal.open)modal.showModal();$('creature-next').focus({preventScroll:true})}
 function close(){if(modal.open)modal.close()}
 $('creature-device').addEventListener('click',open);$('creature-open').addEventListener('click',open);
 $('creature-next').addEventListener('click',()=>{step=Math.min(step+1,beats.length-1);render();(step===beats.length-1?$('creature-launch'):$('creature-next')).focus({preventScroll:true})});
 $('creature-prev').addEventListener('click',()=>{step=Math.max(step-1,0);render();$('creature-next').focus({preventScroll:true})});
 $('creature-close').addEventListener('click',close);
 return {sync,close};
}
