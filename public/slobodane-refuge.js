import { mountVisitorDialogue } from './visitor-dialogue.js';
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

export function mountSlobodane(stage, { scene, witnessedTrance = () => false, clock = Date.now } = {}) {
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
  const host = make('button', 'sl-host', 'Parler à Slobodane');
  host.hidden = true;
  host.innerHTML = '<svg aria-hidden="true" focusable="false" viewBox="0 0 84 100"><path d="M7 95Q9 73 21 66L30 59Q24 47 27 32Q30 13 43 7Q63 16 65 34Q66 46 58 56L64 64Q78 69 80 95Z" fill="#132521" fill-opacity=".92" stroke="#ccad6c" stroke-opacity=".65"/><path d="M29 36Q30 21 43 14Q54 20 60 36Q51 31 44 31Q35 31 29 36Z" fill="#45604b"/><path d="M31 53Q37 74 43 86Q51 72 56 53M18 86Q30 82 40 84M51 83Q59 78 70 84" fill="none" stroke="#ead59c" stroke-opacity=".62" stroke-width="1.5"/><path d="M38 43L41 42M48 42L51 43" stroke="#f8dfa2" stroke-width="1.5" stroke-linecap="round"/></svg><span>Parler à Slobodane</span>';
  const stop = make('button', 'sl-stop', 'Arrêter la vision');
  stop.hidden = true;
  const aside = make('div', 'sl-vision');
  aside.setAttribute('aria-hidden', 'true');
  const status = make('div', 'sl-status');
  status.setAttribute('role','status');
  stage.append(host, stop, status);
  world.append(aside);
  const dialog = make('dialog', 'sl-menu bl-dialogue-dock');
  dialog.setAttribute('aria-labelledby', 'sl-title');
  const title = make('h2', 'bl-dialogue-heading', 'Slobodane'); title.id = 'sl-title';
  const dialogue = make('p', 'sl-line'); dialogue.setAttribute('aria-live','polite');
  const list = make('div','sl-cards'); list.setAttribute('role','group'); list.setAttribute('aria-label','Mixtures');
  const detail = make('p','sl-note'); detail.setAttribute('aria-live','polite');
  const actions = make('div','sl-actions');
  const drink = make('button','sl-taste','Goûter');
  const close = make('button','sl-close','Poursuivre le voyage');
  actions.append(drink, close);
  const menu=make('details','sl-mixtures');const summary=make('summary','','Les mixtures de Slobodane');menu.append(summary,list,detail,drink);
  const dismiss=make('button','sl-dismiss','×');dismiss.setAttribute('aria-label','Fermer le dialogue');dismiss.onclick=()=>dialog.close();
  const body=make('div','bl-dialogue-body');body.append(dialogue,menu,close);
  const composer=make('div','sl-composer bl-dialogue-composer');
  dialog.append(title,dismiss,body,composer);stage.append(dialog);
  const chat=mountVisitorDialogue(composer,{character:()=> 'slobodane',place:()=>scene(),onReply:text=>{dialogue.textContent=text;},endpoint:'https://blacklace-sherlock.benoitlubert.workers.dev/api/sherlock/visitor-dialogue'});
  dialog.addEventListener('close',()=>{chat.reset();menu.open=false;});
  const choices = MIXTURES.map(item => {
    const button = make('button','sl-choice',item.name);
    button.addEventListener('click', () => { selection = item; select(); });
    list.append(button); return button;
  });
  function select() {
    choices.forEach((b, i) => b.setAttribute('aria-pressed', String(MIXTURES[i] === selection)));
    detail.textContent = selection.note;
    drink.setAttribute('aria-label', 'Goûter : ' + selection.name);
    drink.disabled = tasting.phase() !== 'ready';
  }
  function clearVision() {
    win.clearTimeout(expiry); tasting.stop();
    delete world.dataset.slobodaneVision;
    delete world.dataset.slobodaneStarted;
    aside.replaceChildren();
    stop.hidden = true;
  }
  function returnCalm() { clearVision(); status.textContent = 'La cabane reprend sa forme.'; host.focus(); }
  function refresh() {
    const here = scene() === 'refuge';
    host.hidden = !here;
    if (!here) {
      if (dialog.open) dialog.close();
      clearVision(); status.textContent = '';
    }
  }
  host.onclick = () => {
    if (scene() !== 'refuge') return;
    const phase = tasting.phase();
    dialogue.textContent = phase !== 'ready' ? say(phase) : witnessedTrance()
      ? 'Tu as déjà vu la forêt changer. Assieds-toi : j’ai plusieurs façons de lui faire perdre ses bonnes manières.'
      : served ? 'Te revoilà. Qu’as-tu remarqué en chemin ? Tu peux aussi continuer sans rien goûter.'
      : 'Assieds-toi. Je peux te servir quelque chose, si tu veux. Ce n’est pas toi que mes mixtures changent : c’est la cabane.';
    select(); if(!dialog.open)dialog.show();
  };
  close.onclick = () => { dialog.close(); status.textContent = 'Slobodane : ' + say('farewell'); };
  dialog.addEventListener('keydown', e => e.stopPropagation());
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
    status.textContent = 'Slobodane : ' + effect.item.reply;
    stop.hidden = false;
    dialog.close();
    expiry = win.setTimeout(() => { clearVision(); status.textContent = 'Slobodane : ' + say('rest'); }, effect.until - clock());
  };
  stop.onclick = returnCalm;
  const watch = new win.MutationObserver(refresh);
  watch.observe(world, { attributes: true, attributeFilter: ['data-scene'] });
  refresh();
  return { destroy() { chat.destroy(); clearVision(); watch.disconnect(); for (const n of [host,stop,status,aside,dialog]) n.remove(); } };
}
