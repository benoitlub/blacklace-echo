import { mountVisitorDialogue } from './visitor-dialogue.js?v=inline-npc-1';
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

export function mountSlobodane(stage, { scene, witnessedTrance = () => false, clock = Date.now, inlineHost = stage.parentElement } = {}) {
  const doc = stage.ownerDocument, win = doc.defaultView, world = stage.querySelector('#world');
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
  const panel = make('section','bl-inline-conversation bl-inline-refuge');
  panel.setAttribute('aria-label','Dialogue du lieu');panel.hidden=true;
  const dialogue=make('p','bl-inline-line');dialogue.setAttribute('aria-live','polite');dialogue.tabIndex=0;
  const controls=make('div','bl-inline-controls');
  const title=make('strong','bl-inline-speaker','Slobodane');
  const composer=make('div','bl-inline-composer');controls.append(title,composer);
  const actions=make('div','bl-inline-actions');
  const menu=make('select','sl-mixtures');menu.setAttribute('aria-label','Les mixtures de Slobodane');
  for(const item of MIXTURES){const option=make('option','',item.name);option.value=item.id;menu.append(option);}
  const drink=make('button','sl-taste','Goûter');
  const visit=make('button','sl-taste','Discuter avec Slobodane');visit.onclick=()=>{win.location.href=new URL('./dialogue-studio/slobodane.html',import.meta.url).href;};
  actions.append(menu,drink);controls.append(visit);panel.append(dialogue,controls,actions);inlineHost.append(panel);
  const chat=mountVisitorDialogue(composer,{character:()=> 'slobodane',place:()=>scene(),onReply:text=>{dialogue.textContent=text;},endpoint:'https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-dialogue'});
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
      select();
    }else if(!here&&wasHere){chat.reset();clearVision();win.clearTimeout(readyTimer);dialogue.textContent='';}
    wasHere=here;
  }
  function clearVision() {
    win.clearTimeout(expiry); tasting.stop();
    delete world.dataset.slobodaneVision;
    delete world.dataset.slobodaneStarted;
    aside.replaceChildren();
    stop.hidden = true;
  }
  let readyTimer=0;
  function refreshTaste(){
    win.clearTimeout(readyTimer);select();
    if(tasting.phase()!=='ready')readyTimer=win.setTimeout(refreshTaste,500);
  }
  function returnCalm(){clearVision();dialogue.textContent='La cabane reprend sa forme.';refreshTaste();composer.querySelector('input')?.focus();}
  drink.onclick = () => {
    if (scene() !== 'refuge') return;
    if (tasting.phase() !== 'ready') { dialogue.textContent = say(tasting.phase()); select(); return; }
    clearVision();
    const effect = tasting.taste(selection.id);
    if (!effect) return;
    served = true;
    world.dataset.slobodaneVision = effect.item.id;
    world.dataset.slobodaneStarted = String(clock());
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
  };
  stop.onclick = returnCalm;
  const watch = new win.MutationObserver(refresh);
  watch.observe(world, { attributes: true, attributeFilter: ['data-scene'] });
  refresh();
  return { destroy() { chat.destroy(); win.clearTimeout(readyTimer);clearVision(); watch.disconnect();for(const n of [stop,aside,panel])n.remove(); } };
}
