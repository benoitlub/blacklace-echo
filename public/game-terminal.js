// Shared approved 2.5D asset. No external requests until a game is selected.
const asset=new URL('./assets/props/game-terminal-original.png',import.meta.url).href;
const games=[
 ['Pro.Hibited Online','Jeu de cartes','https://benoitlub.github.io/prohibited-online/'],
 ['420 Dice Game','Jeu de dés','https://benoitlub.github.io/420-dice-game-reboot/'],
 ['Blacklace Dice','Dé anti-procrastination','https://benoitlub.github.io/blacklace-dice/'],
 ['Feuch Dice','Duel local du Feuch Lab','https://benoitlub.github.io/feuchlab/?protocol=dice'],
];
let serial=0;
function installStyle(){
 if(document.getElementById('bl-game-terminal-style'))return;
 const s=document.createElement('style');s.id='bl-game-terminal-style';
 s.textContent=`
 .bl-game-terminal{position:absolute;z-index:5;transform:translate(-50%,-100%);height:var(--terminal-height,30%);aspect-ratio:405/930;min-width:44px;min-height:44px}
 .bl-game-terminal-button{position:absolute;inset:0;display:block;width:100%;height:100%;padding:0!important;border:0!important;background:none!important;cursor:pointer;touch-action:manipulation;filter:drop-shadow(3px 6px 5px #150d09aa)}
 .bl-game-terminal-button svg{display:block;width:100%;height:100%;pointer-events:none;overflow:visible}
 .bl-game-terminal-button:focus-visible{outline:2px solid #ffe4a0;outline-offset:3px}
 .bl-game-terminal-button .screen{fill:#9eece5;font-family:Georgia,serif;text-anchor:middle;paint-order:stroke;stroke:#0b3c3b;stroke-width:1.2}
 .bl-game-terminal-dialog{box-sizing:border-box;position:fixed;inset:0;margin:auto;max-height:min(90dvh,740px);width:min(440px,calc(100vw - 28px));overflow:auto;color:#f8e6c6;background:linear-gradient(150deg,#1d3835,#081e23);border:1px solid #cfa86d;border-radius:20px;padding:18px;font:16px system-ui;box-shadow:0 12px 50px #000b}
 .bl-game-terminal-dialog::backdrop{background:#031512aa}
 .bl-game-terminal-dialog h2{margin:0 0 10px;font:600 24px Georgia;color:#ffe5a0}
 .bl-game-terminal-dialog nav{display:grid;grid-template-columns:1fr;gap:7px}
 .bl-game-terminal-dialog a{display:flex;flex-direction:column;justify-content:center;min-height:50px;padding:7px 12px;border:1px solid #b1dbd088;color:#d9fff3;background:#0d252bc9;text-decoration:none;border-radius:10px}
 .bl-game-terminal-dialog a small{font-size:12px;color:#d8caa5}
 .bl-game-terminal-dialog button{min-height:44px;padding:7px 13px;margin-top:8px;color:#ffe5b6;background:#10292e;border:1px solid #dfbf8a;border-radius:10px;font:inherit;cursor:pointer}
 .bl-game-terminal-dialog :focus-visible{outline:2px solid #c6ffff;outline-offset:2px}
 .bl-game-terminal[data-cover=true]{translate:calc(var(--x,0)*var(--depth,.82)*1.05cqw) calc(var(--y,0)*var(--depth,.82)*.55cqw)}
 @media(prefers-reduced-motion:reduce){.bl-game-terminal{translate:none!important}}
 `;document.head.append(s);
}
export function mountGameTerminal(host,{x=.28,y=.76,height=.34,cover=false}={}){
 installStyle();host.classList.add('bl-game-terminal');host.setAttribute('data-interacting','');host.style.left=(x*100)+'%';host.style.top=(y*100)+'%';host.style.setProperty('--terminal-height',(height*100)+'%');
 const id='game-terminal-silhouette-'+(++serial);
 const button=document.createElement('button');button.type='button';button.className='bl-game-terminal-button';button.setAttribute('aria-label','Ouvrir la borne de jeux');button.setAttribute('aria-expanded','false');
 button.innerHTML=`<svg viewBox="315 25 410 930" aria-hidden="true"><defs><clipPath id="${id}"><path d="M323 142 L344 140 Q338 127 344 113 Q348 99 359 103 Q368 104 366 113 Q362 119 357 112 Q350 118 360 133 Q365 141 373 139 Q370 126 377 119 Q385 107 392 111 Q404 119 398 126 Q392 133 387 124 Q380 134 393 137 Q409 137 420 103 Q435 77 459 78 Q490 80 500 108 L495 83 Q490 68 471 65 Q480 53 498 58 Q508 43 518 26 L528 44 Q545 40 548 49 Q548 57 541 56 Q554 56 568 64 Q546 69 541 87 L536 108 Q552 77 581 78 Q607 78 620 108 Q637 142 650 137 Q663 135 654 126 Q648 130 644 121 Q644 110 654 108 Q668 108 669 125 Q667 139 681 138 Q696 132 687 116 Q681 120 678 111 Q679 102 689 104 Q701 110 696 130 L691 141 L716 142 L716 159 L701 180 L700 207 Q683 302 690 542 L698 657 L706 676 L706 695 L692 698 L693 870 Q699 891 714 914 L714 953 L653 953 L649 948 L621 948 L617 953 L422 953 L419 948 L389 948 L385 953 L324 953 L324 919 L346 865 L346 697 L332 694 L332 676 L341 662 L348 538 L345 206 L339 174 L323 155 Z"/></clipPath></defs><image href="${asset}" width="1024" height="1024" clip-path="url(#${id})"/><text class="screen" x="516" y="376" font-size="35">JEUX</text><text class="screen" x="516" y="426" font-size="20">BLACKLACE</text><text class="screen" x="516" y="482" font-size="34">♠ ◇ ⚄</text></svg>`;
 const dialog=document.createElement('dialog');dialog.className='bl-game-terminal-dialog';dialog.setAttribute('aria-label','Borne de jeux Blacklace');
 const title=document.createElement('h2');title.textContent='Borne de jeux';
 const nav=document.createElement('nav');nav.setAttribute('aria-label','Choisir un jeu');
 for(const [name,note,href] of games){const a=document.createElement('a');a.href=href;a.target='_blank';a.rel='noopener noreferrer';const strong=document.createElement('strong');strong.textContent=name;const small=document.createElement('small');small.textContent=note;a.append(strong,small);nav.append(a);}
 const close=document.createElement('button');close.type='button';close.textContent='Retour au décor';close.addEventListener('click',()=>dialog.close());
 dialog.append(title,nav,close);document.body.append(dialog);host.append(button);
 button.addEventListener('pointerdown',e=>e.stopPropagation());button.addEventListener('click',e=>{e.stopPropagation();if(!dialog.open){dialog.showModal();button.setAttribute('aria-expanded','true');close.focus()}});
 dialog.addEventListener('close',()=>{button.setAttribute('aria-expanded','false');if(button.isConnected)button.focus()});
 let observer;
 if(cover){host.dataset.cover='true';const scene=host.parentElement;const update=()=>{const {clientWidth:w,clientHeight:h}=scene;if(!w||!h)return;const scale=Math.max(w/1672,h/941)*1.11;host.style.left=((w-1672*scale)/2+1672*scale*x)+'px';host.style.top=((h-941*scale)/2+941*scale*y)+'px';host.style.setProperty('--terminal-height',(941*scale*height)+'px')};observer=new ResizeObserver(update);observer.observe(scene);update()}
 return {open:()=>button.click(),destroy:()=>{observer?.disconnect();dialog.remove();button.remove();}};
}
