import {mountDialogueBubbles} from './conversation-bubbles.mjs?v=shared-2';
import { localResidentTurn } from './resident-dialogues.js?v=two-replies-1';
const LENGTH = 25000;
const REST = 20000; // Fictional scene pacing, not a real-world dosing interval.
export const GUIDANCE = Object.freeze({
 active: ['Le Feuch ne compte pas les coupes, il écoute les silences. Laisse cette vision finir sa phrase.', 'Le mycélium ne tire pas sur ses propres racines pour les faire pousser. Observe ce qui se transforme.', 'Tu veux déjà une autre porte ? Regarde d’abord le paysage derrière celle-ci.'],
 rest: ['La vision est partie, mais son écho est encore là. Qu’est-ce que tu en gardes ?', 'Le Feuch aime la fête, pas la précipitation. Même le tambour a besoin de silence.', 'Ce n’est pas la quantité de visions qui fait la profondeur du voyage.'],
 farewell: ['Va, voyageur. La forêt a encore mille choses à te raconter, même sans mes mixtures.', 'Garde les pieds sur le sentier et laisse ton imagination prendre le vent.', 'Que le Feuch accompagne ta curiosité, et la Belette ton calme.']
});
export const MIXTURES = Object.freeze([
  { id: 'roots', name: 'Sève des racines', note: 'Des lumières sous les pas.', reply: 'Ne regarde pas les arbres. Regarde ce qui les relie.' },
  { id: 'echo', name: 'Brume à rebours', note: 'Le refuge prend du retard sur toi.', reply: 'Bouge un peu. Puis attends que le refuge te rattrape.' },
  { id: 'photism', name: 'La spéciale Slobodane', note: 'La cabane se liquéfie au rythme de sa musique.', reply: 'Écoute les murs. Ils ont trouvé leur propre rythme.' },
  { id: 'mirror', name: 'L’Œil de la flaque', note: 'Un reflet qui n’obéit plus.', reply: 'La flaque te regarde aussi. Essaie de ne pas cligner le premier.' },
]);

export function createTasting(now = Date.now) {
  let active = null, availableAt = 0;
  return {
    phase() { if (active && now() < active.until) return 'active'; return now() < availableAt ? 'rest' : 'ready'; },
    active() { if (active && now() >= active.until) active = null; return active; },
    taste(id) {
      const item = MIXTURES.find(m => m.id === id);
      if (!item || now() < availableAt) return null;
      active = { item, until: now() + LENGTH };
      availableAt = active.until + REST;
      return active;
    },
    stop() { active = null; },
  };
}

const VISIONS = {
  roots: '<svg viewBox="0 0 1000 650" preserveAspectRatio="xMidYMax slice"><g fill="none" stroke="currentColor" stroke-linecap="round"><path d="M518 287Q500 352 460 385T360 439Q291 472 245 526T46 635M511 307Q547 376 588 410T716 462Q827 494 957 591M465 382Q436 426 432 470T470 562L480 650M357 443Q312 440 252 462T107 477M246 524Q193 542 159 585M587 411Q595 445 566 473T558 551L620 643M716 461Q727 519 711 555L717 649M812 508Q878 516 905 502" stroke-width="3"/><path d="M425 451L367 496L346 559M564 485L513 503L497 551M709 552L656 590M830 531L831 576L892 627M200 560L94 580" stroke-width="1.25"/></g></svg>',
  echo: '',
  photism: '',
  mirror: '<svg viewBox="0 0 1000 650" preserveAspectRatio="xMidYMax slice"><defs><radialGradient id="sl-iris"><stop stop-color="#f8ffe3"/><stop offset=".46" stop-color="#85d8d1"/><stop offset=".72" stop-color="#785597"/><stop offset="1" stop-color="#1b153b"/></radialGradient></defs><g transform="translate(507 490)"><ellipse rx="199" ry="76" fill="#141b36" fill-opacity=".72" stroke="#9bdde0" stroke-width="2"/><ellipse rx="174" ry="58" fill="none" stroke="#9bdde0" stroke-opacity=".6"/><path d="M-131 2Q0-89 131 2Q0 77-131 2Z" fill="url(#sl-iris)"/><g class="sl-gaze"><ellipse cy="0" rx="31" ry="32" fill="#12122a"/><circle cx="-10" cy="-12" r="8" fill="#f3fff2"/></g><path d="M-184 16Q0 42 184 16M-149 37Q0 52 149 37" fill="none" stroke="#c4f9ef" stroke-opacity=".55"/></g></svg>',
};

// The copper strands follow the actual shelter in both reference masters.
const REFUGE_NOEL_STRANDS = Object.freeze([
  [[481,205],[564,178],[646,213]],   // beam below the hanging lanterns
  [[767,80],[819,147],[801,214]],    // vine on the central trunk
  [[801,214],[790,245],[806,279]],
  [[852,184],[913,89],[1014,82]],   // rim of the wooden window
  [[853,261],[865,343],[924,387]],  // lower rim, also visible on short screens
]);
export function refugeNoelSeason(date = new Date()) {
  const month=date.getMonth(),day=date.getDate();
  return (month===11&&day>=21)||(month===0&&day<=6);
}
export function mountRefugeNoel(world, { now = () => new Date() } = {}) {
  const doc=world.ownerDocument,win=doc.defaultView;
  const middle=world.querySelector('img[data-layer="middle"]');
  const master=world.querySelector('img[data-layer="far"]');
  if(!middle||!master)return {destroy(){}};
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','sl-refuge-noel');
  svg.setAttribute('viewBox','0 0 1536 870');
  svg.setAttribute('preserveAspectRatio','xMidYMid slice');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('focusable','false');
  svg.innerHTML=REFUGE_NOEL_STRANDS.map(([a,b,c],i)=>{
    const wire='<path d="M'+a.join(' ')+' Q'+b.join(' ')+' '+c.join(' ')+'" fill="none" stroke="#9d8053" stroke-opacity=".58" stroke-width="1.25"/>';
    const bulbs=Array.from({length:i===2?4:8},(_,j)=>{
      const count=i===2?4:8,t=(j+(i===2 ? .8 : .25))/count,s=1-t;
      const x=s*s*a[0]+2*s*t*b[0]+t*t*c[0],y=s*s*a[1]+2*s*t*b[1]+t*t*c[1];
      return '<g class="sl-noel-bulb" transform="translate('+x.toFixed(2)+' '+y.toFixed(2)+')" style="animation-delay:-'+((i*3+j)*.53).toFixed(2)+'s"><path d="M0 -1V2" stroke="#b48b48" stroke-width="1.2"/><circle class="sl-noel-halo" cy="3" r="7" fill="#ffb951"/><circle cy="3" r="2.7" fill="#ffe2a0"/><circle cx="-.3" cy="2.5" r="1.05" fill="#fffdf0"/></g>';
    }).join('');
    return wire+bulbs;
  }).join('');
  function sync(){
    if(world.dataset.scene!=='refuge'||!refugeNoelSeason(now())){svg.remove();return;}
    const stack=world.querySelector('.semantic-interior-stack:not([hidden])');
    const architecture=world.dataset.semanticInterior==='refuge'?stack?.querySelector('img[data-semantic-plane="1"]'):null;
    const legacyMatch=middle.getAttribute('src')?.match(/\/refuge\/(day|night)\/middle\.webp(?:\?.*)?$/);
    const masterMatch=master.getAttribute('src')?.match(/\/refuge\/(day|night)\/master\.webp(?:\?.*)?$/);
    let anchor,phase,kind;
    if(architecture&&architecture.naturalWidth===1536&&architecture.naturalHeight===870){
      anchor=architecture;phase=world.dataset.semanticPhase;kind='architecture';
    }else if(!middle.hidden&&middle.naturalWidth===1536&&middle.naturalHeight===870&&legacyMatch){
      anchor=middle;phase=legacyMatch[1];kind='legacy';
    }else if(!master.hidden&&master.naturalWidth===1536&&master.naturalHeight===870&&masterMatch){
      anchor=master;phase=masterMatch[1];kind='master';
    }
    if(!anchor||!['day','night'].includes(phase)){svg.remove();return;}
    svg.dataset.phase=phase;svg.dataset.semanticAnchor=kind;
    // Attach to actual supporting structure. Semantic planes 3–5 can occlude the lights.
    // The undivided master is the safe fallback if any of the five layers fails.
    if(svg.previousElementSibling!==anchor)anchor.after(svg);
  }
  const observer=new win.MutationObserver(sync);
  observer.observe(world,{attributes:true,attributeFilter:['data-scene','data-semantic-interior','data-semantic-phase']});
  observer.observe(middle,{attributes:true,attributeFilter:['src','hidden']});
  observer.observe(master,{attributes:true,attributeFilter:['src','hidden']});
  middle.addEventListener('load',sync);master.addEventListener('load',sync);
  doc.addEventListener('visibilitychange',sync);
  const interval=win.setInterval(sync,30000);
  sync();
  return {destroy(){observer.disconnect();middle.removeEventListener('load',sync);master.removeEventListener('load',sync);doc.removeEventListener('visibilitychange',sync);win.clearInterval(interval);svg.remove();}};
}

export function mountSlobodane(stage, { scene, witnessedTrance = () => false, clock = Date.now, inlineHost = stage.parentElement, onVision = () => {} } = {}) {
  const doc = stage.ownerDocument, win = doc.defaultView, world = stage.querySelector('#world');
  const festive = mountRefugeNoel(world);
  const tasting = createTasting(clock);
  let expiry = 0, selection = MIXTURES[0], served = false, lines = 0;
  const say = kind => GUIDANCE[kind][lines++ % GUIDANCE[kind].length];
  const make = (tag, cls, label) => {
    const node = doc.createElement(tag); node.className = cls;
    if (tag === 'button') node.type = 'button';
    if (label) node.textContent = label;
    return node;
  };
  const stop = make('button', 'sl-stop', 'Arrêter la vision');
  stop.hidden = true;
  const aside = make('div', 'sl-vision');
  aside.setAttribute('aria-hidden', 'true');
  stage.append(stop);world.append(aside);
  const panel = make('section','bl-inline-conversation bl-inline-refuge bl-two-replies');
  panel.setAttribute('aria-label','Dialogue du lieu');panel.hidden=true;
  const dialogue=make('p','bl-inline-line');dialogue.setAttribute('aria-live','polite');dialogue.tabIndex=0;
  const controls=make('div','bl-inline-controls');
  const title=make('strong','bl-inline-speaker','Slobodane');
  const composer=make('div','bl-two-options');controls.append(title,composer);
  const actions=make('div','bl-inline-actions');
  const menu=make('select','sl-mixtures');menu.setAttribute('aria-label','Les mixtures de Slobodane');
  for(const item of MIXTURES){const option=make('option','',item.name);option.value=item.id;menu.append(option);}
  const drink=make('button','sl-taste','Goûter');
  actions.append(menu,drink);panel.append(dialogue,controls,actions);inlineHost.append(panel);
  const bubbles=mountDialogueBubbles(panel,{line:dialogue,choices:composer});
  function localReplies(step=-1,replaceLine=true){ const turn=localResidentTurn('slobodane',step,{hour:new Date().getHours(),feuch:0});if(replaceLine)dialogue.textContent=turn.line;composer.replaceChildren(...turn.choices.map(c=>{const b=make('button','',c.label);b.type='button';b.onclick=()=>localReplies(c.next);return b;})); }
  function select(){
    drink.setAttribute('aria-label','Goûter : '+selection.name);drink.disabled=tasting.phase()!=='ready';
    menu.title=selection.note;
  }
  menu.onchange=()=>{selection=MIXTURES.find(item=>item.id===menu.value)||MIXTURES[0];select();dialogue.textContent=selection.note;};
  let wasHere=false;
  function refresh(){
    const here=scene()==='refuge';panel.hidden=!here;
    if(here&&!wasHere){
      dialogue.textContent=witnessedTrance()?'Tu as déjà vu la forêt changer. Assieds-toi : j’ai plusieurs façons de lui faire perdre ses bonnes manières.'
       :served?'Te revoilà. Qu’as-tu remarqué en chemin ? Tu peux aussi continuer sans rien goûter.'
        :'Assieds-toi. Je peux te servir quelque chose, si tu veux. Ce n’est pas toi que mes mixtures changent : c’est la cabane.';
      localReplies(-1,false);select();
    }else if(!here&&wasHere){composer.replaceChildren();clearVision();win.clearTimeout(readyTimer);dialogue.textContent='';}
    wasHere=here;
  }
  function clearVision() {
    win.clearTimeout(expiry); tasting.stop();
    delete world.dataset.slobodaneVision;
    delete world.dataset.slobodaneStarted;
    onVision(null);
    aside.replaceChildren();
    stop.hidden = true;
  }
  let readyTimer=0;
  function refreshTaste(){
    win.clearTimeout(readyTimer);select();
    if(tasting.phase()!=='ready')readyTimer=win.setTimeout(refreshTaste,500);
  }
  function returnCalm(){clearVision();dialogue.textContent='La cabane reprend sa forme.';refreshTaste();composer.querySelector('button')?.focus();}
  // Mobile Chromium can suppress the synthetic click following a scene drag,
  // even when pointerdown/up both reach the same control. Handle a completed
  // stationary touch exactly once; mouse and keyboard retain native click.
  function touchAction(button, action){
    let press=null, handledAt=-Infinity;
    button.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch'&&e.isPrimary&&!button.disabled)press={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    button.addEventListener('pointercancel',()=>{press=null;});
    button.addEventListener('pointerup',e=>{
      const start=press;press=null;
      if(!start||start.id!==e.pointerId||button.disabled||
          Math.hypot(e.clientX-start.x,e.clientY-start.y)>10||
          !button.contains(doc.elementFromPoint(e.clientX,e.clientY)))return;
      handledAt=win.performance.now();
      e.preventDefault();
      action();
    });
    button.addEventListener('click',e=>{
      if(e.detail>0&&win.performance.now()-handledAt<700)return;
      action();
    });
  }
  touchAction(drink, () => {
    if (scene() !== 'refuge') return;
    if (tasting.phase() !== 'ready') { dialogue.textContent = say(tasting.phase()); select(); return; }
    clearVision();
    const effect = tasting.taste(selection.id);
    if (!effect) return;
    served = true;
    world.dataset.slobodaneVision = effect.item.id;
    world.dataset.slobodaneStarted = String(clock());
    onVision(effect.item.id);
    aside.innerHTML = VISIONS[effect.item.id];
    if (effect.item.id === 'echo') {
      const src = world.querySelector('[data-layer="far"]')?.getAttribute('src');
      if (src) {
        const image = make('img', 'sl-double'); image.src = src; image.alt = '';
        aside.append(image);
      }
    }
    dialogue.textContent=effect.item.reply;
    stop.hidden = false;
    refreshTaste();
    expiry = win.setTimeout(() => { clearVision();dialogue.textContent=say('rest');refreshTaste(); }, effect.until - clock());
  });
  touchAction(stop,returnCalm);
  const watch = new win.MutationObserver(refresh);
  watch.observe(world, { attributes: true, attributeFilter: ['data-scene'] });
  refresh();
  return { stopVision() { clearVision(); refreshTaste(); }, destroy() { bubbles.destroy();festive.destroy(); win.clearTimeout(readyTimer);clearVision(); watch.disconnect();for(const n of [stop,aside,panel])n.remove(); } };
}
