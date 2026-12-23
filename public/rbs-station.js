// Shared diegetic Fée Belette station. Local art only; no session/sensor until voluntary link.
const phases={rotas:['rotas-jour','rotas-nuit'],institut:['institut-jour','institut-nuit'],cascade:['cascade-jour','cascade-nuit']};
const link='https://fee-belette-sable-sonore.fairy-frog-8671.chatgpt.site/#seances';
const source=(key,night)=>new URL('./assets/props/rbs/'+phases[key][night?1:0]+'.webp',import.meta.url).href;
function style(doc){
 if(doc.getElementById('bl-rbs-style'))return;
 const s=doc.createElement('style');s.id='bl-rbs-style';s.textContent=`
 .bl-rbs-station{position:absolute;z-index:5;transform:translate(-50%,-100%);height:var(--rbs-height,22%);min-height:44px;width:auto;aspect-ratio:var(--rbs-ratio,.9);pointer-events:none}
 .bl-rbs-station[data-site=cascade]{--rbs-ratio:1.13}
 .bl-rbs-station button{display:block;width:100%;height:100%;min-width:44px;min-height:44px;margin:0;padding:0!important;border:0!important;background:none!important;cursor:pointer;pointer-events:auto;touch-action:manipulation;filter:drop-shadow(3px 4px 4px #160c17a8)}
 .bl-rbs-station button img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none}
 .bl-rbs-station button:focus-visible{outline:2px solid #deaaff;outline-offset:3px}
 .bl-rbs-station[data-cover="institut"]{translate:var(--look-x,0px) var(--look-y,0px)}
 .bl-rbs-station[data-cover="cascade"]{translate:calc(var(--x,0)*5px) calc(var(--y,0)*3px)}
 .bl-rbs-dialog{box-sizing:border-box;position:fixed;inset:0;margin:auto;max-height:92dvh;width:min(620px,calc(100vw - 24px));overflow:auto;color:#fcf1ec;background:linear-gradient(150deg,#1d142c,#0b1425);border:1px solid #d6a86f;border-radius:20px;padding:12px;font:16px system-ui;box-shadow:0 12px 50px #000b;text-align:center}
 .bl-rbs-dialog::backdrop{background:#07121cb8}
 .bl-rbs-dialog h2{margin:0 0 6px;font:600 clamp(18px,4vw,25px) Georgia;color:#fce0ff}
 .bl-rbs-dialog img{display:block;margin:auto;max-width:100%;width:auto;height:auto;max-height:min(65dvh,520px);object-fit:contain}
 .bl-rbs-dialog .actions{display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin:7px 0 0}
 .bl-rbs-dialog a,.bl-rbs-dialog button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:8px 14px;border:1px solid #d3a6e2;border-radius:10px;color:#fceaff;background:#302047;text-decoration:none;font:600 15px system-ui;cursor:pointer}
 .bl-rbs-dialog button{background:#14242a;border-color:#aaa2a0}
 .bl-rbs-dialog :focus-visible{outline:2px solid #fff;outline-offset:2px}
 @media(max-height:500px){.bl-rbs-dialog{width:min(650px,calc(100vw - 24px));padding:8px}.bl-rbs-dialog img{max-height:60dvh}}
 @media(prefers-reduced-motion:reduce){.bl-rbs-station{translate:none!important}}
 `;doc.head.append(s);
}
export function mountRbsStation(host,{site,night=false,x=.5,y=.7,height=.23,cover}={}){
 if(!Object.hasOwn(phases,site))throw Error('Unknown RBS station');
 const doc=host.ownerDocument;style(doc);host.classList.add('bl-rbs-station');host.dataset.site=site;host.style.left=x*100+'%';host.style.top=y*100+'%';host.style.setProperty('--rbs-height',height*100+'%');
 let phase=night;
 const button=doc.createElement('button');button.type='button';button.setAttribute('aria-label','Ouvrir la borne Fée Belette');button.setAttribute('aria-expanded','false');
 const picture=doc.createElement('img');picture.alt='';picture.draggable=false;button.append(picture);
 const dialog=doc.createElement('dialog');dialog.className='bl-rbs-dialog';dialog.setAttribute('aria-label','Borne Fée Belette');
 const title=doc.createElement('h2');title.textContent='Fée Belette · Sable sonore';
 const large=doc.createElement('img');large.alt='Borne originale de résonance Fée Belette RBS';large.draggable=false;
 const actions=doc.createElement('div');actions.className='actions';
 const open=doc.createElement('a');open.href=link;open.target='_blank';open.rel='noopener noreferrer';open.textContent='Commencer le Sable sonore ↗';
 const close=doc.createElement('button');close.type='button';close.textContent='Retour au décor';
 function clearInteraction(){host.removeAttribute('data-interacting');button.setAttribute('aria-expanded','false');if(button.isConnected)button.focus()}
 function closeStation(){if(dialog.open)dialog.close();clearInteraction()}
 close.addEventListener('click',closeStation);
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeStation()});
 actions.append(open,close);dialog.append(title,large,actions);doc.body.append(dialog);host.append(button);
 function setPhase(n){phase=Boolean(n);host.dataset.phase=phase?'night':'day';picture.src=source(site,phase);if(dialog.open)large.src=picture.src;}
 setPhase(night);
 button.addEventListener('pointerdown',e=>e.stopPropagation());button.addEventListener('pointerup',e=>e.stopPropagation());
 button.addEventListener('click',e=>{e.stopPropagation();if(dialog.open)return;large.src=picture.src;dialog.showModal();host.setAttribute('data-interacting','');button.setAttribute('aria-expanded','true');close.focus()});
 dialog.addEventListener('close',()=>{if(!dialog.open)clearInteraction()});
 let observer;
 if(cover){host.dataset.cover=site;const scene=host.parentElement;const [iw,ih,overscan]=cover;const update=()=>{const {clientWidth:w,clientHeight:h}=scene;if(!w||!h)return;const scale=Math.max(w/iw,h/ih)*overscan;host.style.left=((w-iw*scale)/2+iw*scale*x)+'px';host.style.top=((h-ih*scale)/2+ih*scale*y)+'px';host.style.setProperty('--rbs-height',ih*scale*height+'px')};observer=new ResizeObserver(update);observer.observe(scene);update()}
 return {setPhase,destroy:()=>{observer?.disconnect();dialog.remove();host.removeAttribute('data-interacting');button.remove();}};
}
