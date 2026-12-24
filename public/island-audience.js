import { MEASUREMENT_ID, ISLAND_PATH, KEY, DISABLE, permitted, choice, saveChoice, clearAnalyticsCookies } from './island-audience-policy.js?v=consent-1';

const doc = document;
const scene = doc.querySelector('#scene');
if (window === window.top && permitted(window) && scene) {
  const panel = doc.createElement('dialog');
  panel.id = 'audience-consent';
  panel.setAttribute('aria-labelledby','audience-title');
  panel.innerHTML = `<h2 id="audience-title">Statistiques de visite</h2>
  <p>Facultatif : Google Analytics mesure les visites et la durée de fréquentation avec des cookies de mesure d’audience. Aucun compte n’est demandé. Aucune publicité ni aucun dialogue n’est transmis par Blacklace.</p>
  <p>Tu peux refuser et visiter l’île normalement. Tu peux modifier ton choix à tout moment dans le sac du voyageur → Confidentialité.</p>
  <p><a href="https://policies.google.com/technologies/partner-sites?hl=fr" target="_blank" rel="noopener noreferrer">Comment Google utilise ces données</a></p>
  <p id="audience-current" role="status"></p>
  <div class="audience-buttons"><button type="button" data-choice="yes">Accepter</button><button type="button" data-choice="no">Refuser</button></div>
  <button type="button" id="audience-close">Fermer sans modifier</button>`;
  const css = doc.createElement('style');
  css.textContent = `#audience-consent{box-sizing:border-box;width:min(460px,calc(100% - 24px));max-height:85dvh;overflow:auto;background:#10282b;color:#ffe9b7;border:1px solid #d5b578;border-radius:18px;padding:18px;font:15px/1.45 system-ui}#audience-consent::backdrop{background:#07131fba}#audience-consent h2{font:24px Georgia;margin:0 0 10px}#audience-consent a{color:#ffe9b7}#audience-consent button,.audience-settings{font:inherit;min-height:44px;padding:8px 13px;background:#1a353b;color:#ffe9b7;border:1px solid #d5b57899;border-radius:10px;cursor:pointer}#audience-consent .audience-buttons{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}#audience-close{width:100%;background:transparent!important}`;
  doc.head.append(css); doc.body.append(panel);
  const current = panel.querySelector('#audience-current');
  let activeFrame = null;
  let previousFocus = null;
  let locallyDenied = false;
  function refresh() {
    current.textContent = choice(window) === 'yes' ? 'Mesure d’audience autorisée.' : 'Mesure Google désactivée.';
  }
  function stop() {
    if (activeFrame) {
      try { activeFrame.contentWindow[DISABLE]=true; } catch {}
      activeFrame.remove(); activeFrame=null;
    }
    clearAnalyticsCookies(doc);
  }
  function sync() {
    if (locallyDenied || !permitted(window) || choice(window) !== 'yes') { stop(); refresh(); return; }
    // A real island entrance, not the presentation or a QA preview.
    if (!doc.documentElement.hasAttribute('data-visitor-entered') || activeFrame) return;
    const frame = doc.createElement('iframe');
    frame.hidden = true; frame.id = 'audience-measurement';
    frame.title = 'Mesure d’audience facultative';
    frame.referrerPolicy = 'no-referrer';
    frame.src = new URL(ISLAND_PATH + 'audience.html', location.origin).href;
    activeFrame = frame; doc.body.append(frame); refresh();
  }
  function open(event) {
    previousFocus=event?.target || null;
    const bag=doc.querySelector('#bag-dialog'); if(bag?.open) bag.close();
    refresh(); if(!panel.open)panel.showModal();
  }
  panel.querySelectorAll('[data-choice]').forEach(button => button.onclick = () => {
    const value=button.dataset.choice;
    const saved=saveChoice(window,value);
    locallyDenied=value==='no'||!saved;
    if(value==='no' || !saved)stop();
    sync();
    if(!saved) { current.textContent='Le navigateur ne permet pas de mémoriser le choix. La mesure reste désactivée.'; return; }
    panel.close();
  });
  panel.querySelector('#audience-close').onclick=()=>panel.close();
  panel.addEventListener('close',()=>{try{previousFocus?.focus()}catch{}});
  // A separate, non-modal invitation outside the greeting copy, never a gate to the island.
  function addPortLink() {
    try {
      const inner=scene.contentDocument, greeting=inner?.querySelector('#arrival-greeting');
      if(!greeting || inner.querySelector('#audience-port-settings'))return;
      const link=inner.createElement('button');
      link.type='button';link.id='audience-port-settings';link.textContent='Statistiques facultatives';
      link.style.cssText='display:block;margin:4px auto 0;min-height:44px;background:transparent;color:#ffe9b7;border:0;text-decoration:underline;font-size:12px;padding:6px;cursor:pointer';
      link.onclick=open;
      greeting.after(link);
      const state=()=>{link.hidden=greeting.hidden||choice(window)!==null;};
      state();
      const observer=new MutationObserver(state);observer.observe(greeting,{attributes:true,attributeFilter:['hidden']});
      panel.addEventListener('close',state,{once:true});
    } catch {}
  }
  scene.addEventListener('load',addPortLink);addPortLink();
  // Keep the withdrawal control in the existing bag, not over the scenery.
  const bag=doc.querySelector('#bag-dialog');
  if(bag){
    const mount=()=>{if(!bag.open || bag.querySelector('#audience-bag-settings'))return;const b=doc.createElement('button');b.type='button';b.id='audience-bag-settings';b.textContent='Confidentialité';b.onclick=open;bag.append(b)};
    new MutationObserver(mount).observe(bag,{childList:true,attributes:true,attributeFilter:['open']});
  }
  new MutationObserver(sync).observe(doc.documentElement,{attributes:true,attributeFilter:['data-visitor-entered']});
  window.addEventListener('storage',e=>{if(e.key===KEY||e.key===null){locallyDenied=choice(window)!=='yes';sync()}});
  window.addEventListener('pageshow',sync);
  doc.addEventListener('visibilitychange',sync);
  sync();
}
