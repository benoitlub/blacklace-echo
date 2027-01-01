import {gazetteConfig} from './config.mjs';
import {newsletterInvitations,createNewsletterInvitation} from './invitations.mjs';
// Shared opt-in display preference only. No identifier, analytics or API call.
const HIDE_KEY='blacklace.gazette.hide-invitations.v1';
const doc=document;
const root=doc.documentElement;
const preference=()=>{try{return localStorage.getItem(HIDE_KEY)==='1';}catch{return false;}};
function syncPreference(){root.toggleAttribute('data-gazette-invitations-hidden',preference());}
syncPreference();
window.addEventListener('storage',e=>{if(e.key===HIDE_KEY||e.key===null)syncPreference();});
const css=doc.createElement('link');css.rel='stylesheet';css.href=new URL('./invite-overlay.css',import.meta.url).href;doc.head.append(css);
let dialog,trigger;
function makePanel(){
 const d=doc.createElement('dialog');d.className='bl-gazette-dialog';d.setAttribute('aria-labelledby','bl-gazette-title');
 d.innerHTML=`<div class="bl-gazette-paper"><button class="bl-gazette-close" type="button" aria-label="Fermer la Gazette">×</button><p class="bl-gazette-eyebrow">B N N 2 4 · La Gazette</p><h2 id="bl-gazette-title">Un peu de l’île avec vous.</h2><p data-gazette-copy></p><p data-gazette-mode role="status"></p><a class="bl-gazette-continue" target="_blank" rel="noopener noreferrer">Lire ou suivre la Gazette</a><button type="button" class="bl-gazette-hide">Ne plus afficher ces invitations</button></div>`;
 d.querySelector('.bl-gazette-close').addEventListener('click',()=>d.close());
 d.querySelector('.bl-gazette-hide').addEventListener('click',()=>{
  try{localStorage.setItem(HIDE_KEY,'1');}catch{/* Session-only dismissal when storage is denied. */}
  root.setAttribute('data-gazette-invitations-hidden','');d.close();
  // Focus the existing visible route/control rather than the now-hidden trigger.
  const controls=[...doc.querySelectorAll('a[href],button,summary')].filter(el=>!d.contains(el)&&!el.closest('[data-gazette-invite]')&&!el.disabled&&el.getBoundingClientRect().width>=44&&el.getBoundingClientRect().height>=44&&getComputedStyle(el).visibility!=='hidden');
  controls.find(el=>{const r=el.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;})?.focus({preventScroll:true});
 });
 d.addEventListener('click',e=>{if(e.target===d)d.close();});
 d.addEventListener('close',()=>{if(trigger?.isConnected&&!root.hasAttribute('data-gazette-invitations-hidden')&&trigger.getClientRects().length)trigger.focus({preventScroll:true});trigger=undefined;});
 doc.body.append(d);return d;
}
function show(source,anchor){
 if(!Object.hasOwn(newsletterInvitations,source)||root.hasAttribute('data-gazette-invitations-hidden'))return false;
 if(typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function')return false;
 dialog??=makePanel();trigger=anchor;
 const sourceLink=createNewsletterInvitation(source);
 const href=new URL(sourceLink.href);href.hash='subscribe';
 dialog.querySelector('[data-gazette-copy]').textContent=newsletterInvitations[source];
 const eligible=gazetteConfig.emailEnabled===true&&gazetteConfig.tokenActionsEnabled===true;
 dialog.querySelector('[data-gazette-mode]').textContent=eligible?'L’inscription se fait sur la page de la Gazette après vérification de sa disponibilité et confirmation de votre adresse.':'Le flux RSS est disponible. L’inscription par courriel est encore fermée ; aucune adresse n’est recueillie ici.';
 const link=dialog.querySelector('.bl-gazette-continue');link.href=href.href;link.textContent=eligible?'Lire ou demander un abonnement':'Lire / suivre en RSS';link.setAttribute('aria-label',link.textContent+' (nouvel onglet)');
 link.onclick=()=>dialog.close();
 if(!dialog.open)dialog.showModal();return true;
}
doc.addEventListener('click',e=>{
 const anchor=e.target instanceof Element?e.target.closest('a[data-gazette-invite]'):null;
 if(!anchor||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 if(show(anchor.dataset.gazetteInvite,anchor))e.preventDefault();
});
window.addEventListener('hashchange',()=>{if(dialog?.open)dialog.close();});
window.addEventListener('popstate',()=>{if(dialog?.open)dialog.close();});
