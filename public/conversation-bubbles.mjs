/** Reusable, text-only conversation overlay. Host owns transport and authorization. */
export function validTurns(turns, place) {
  if (!Array.isArray(turns)) return [];
  const seen = new Set();
  return turns.filter(t => {
    if (!t || typeof t.id !== 'string' || !t.id || seen.has(t.id) ||
        typeof t.place !== 'string' || t.place !== place ||
        typeof t.speaker !== 'string' || !t.speaker.trim() ||
        typeof t.text !== 'string' || !t.text.trim() || t.text.length > 2000) return false;
    seen.add(t.id);
    return true;
  });
}

export function mountConversationBubbles(root, {place, onReply = () => {}, duration = 8000} = {}) {
  if (!root || typeof place !== 'string') throw new TypeError('root and place required');
  const doc = root.ownerDocument;
  const make = (tag, cls, text) => {
    const el = doc.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  const host = make('section', 'bl-bubbles');
  host.setAttribute('aria-label', 'Conversation du lieu');
  const bubble = make('div', 'bl-bubble');
  bubble.setAttribute('role', 'status');
  const speaker = make('strong', 'bl-speaker');
  const line = make('p', 'bl-line bl-inline-line');
  bubble.append(speaker, line);
  bubble.hidden = true;
  const historyButton = make('button', 'bl-history-toggle', '⋯');
  historyButton.type = 'button';
  historyButton.setAttribute('aria-label', 'Échanges'); historyButton.title = 'Relire les échanges';
  historyButton.hidden = true;
  historyButton.setAttribute('aria-expanded', 'false');
  const history = make('div', 'bl-history');
  history.hidden = true;
  const controls = make('div', 'bl-replies');
  host.append(bubble, historyButton, history, controls);
  root.append(host);
  const seen = new Set(), queue = [], log = [];
  let timer, destroyed = false, busy = false, currentPlace = place;
  function showNext() {
    if (destroyed || busy || !queue.length) return;
    const t = queue.shift();
    busy = true;
    speaker.textContent = t.speaker;
    line.textContent = t.text;
    bubble.hidden = false;
    timer = setTimeout(() => { bubble.hidden = true; busy = false; showNext(); }, Math.max(1000, duration));
  }
  function update(turns) {
    if (destroyed) return;
    for (const t of validTurns(turns, currentPlace)) {
      if (seen.has(t.id)) continue;
      seen.add(t.id); queue.push(t); log.push(t);
      historyButton.hidden = false;
      if (!history.hidden) history.append(make('p', 'bl-history-line', t.speaker + ' · ' + t.text));
    }
    showNext();
  }
  historyButton.addEventListener('click', () => {
    history.hidden = !history.hidden;
    history.replaceChildren();
    if (!history.hidden) for (const t of log) history.append(make('p', 'bl-history-line', t.speaker + ' · ' + t.text));
    historyButton.setAttribute('aria-expanded', String(!history.hidden));
  });
  function invite({id, choices = [], freeText = false} = {}) {
    if (destroyed || typeof id !== 'string' || !id) return;
    controls.replaceChildren();
    controls.classList.toggle('bl-two-options', choices.length === 2 && !freeText);
    const submit = value => {
      clearTimeout(timer); busy = false; bubble.hidden = true; queue.length = 0;
      controls.replaceChildren();
      onReply({ invitationId: id, place: currentPlace, text: value });
    };
    for (const choice of choices.filter(c => typeof c === 'string' && c.trim()).slice(0, 6)) {
      const button = make('button', 'bl-choice', choice);
      button.type = 'button';
      button.addEventListener('click', () => submit(choice), {once:true});
      controls.append(button);
    }
    if (freeText) {
      const form = make('form', 'bl-form');
      const input = make('input', 'bl-input');
      input.placeholder = 'Votre réponse…'; input.maxLength = 1000;
      input.setAttribute('aria-label', 'Votre réponse');
      const send = make('button', 'bl-send', 'Envoyer'); send.type = 'submit';
      const write = make('button', 'bl-choice bl-write-toggle', 'Écrire'); write.type = 'button';
      const cancel = make('button', 'bl-write-cancel', 'Fermer'); cancel.type = 'button';
      form.hidden = true;
      write.setAttribute('aria-expanded', 'false');
      write.addEventListener('click', () => { form.hidden = false; write.hidden = true; write.setAttribute('aria-expanded', 'true'); input.focus({preventScroll:true}); });
      cancel.addEventListener('click', () => { form.hidden = true; write.hidden = false; write.setAttribute('aria-expanded', 'false'); write.focus({preventScroll:true}); });
      form.append(input, send, cancel);
      form.addEventListener('submit', e => {
        e.preventDefault();
        if (input.value.trim()) submit(input.value.trim());
      });
      controls.append(write,form);
    }
  }
  function clearScene() {
    clearTimeout(timer); busy = false; queue.length = 0; log.length = 0; seen.clear();
    bubble.hidden = true; history.hidden = true; historyButton.hidden = true; history.replaceChildren();
    historyButton.setAttribute('aria-expanded', 'false'); controls.replaceChildren();
  }
  return {
    update, invite,
    setPlace(next) { if (typeof next !== 'string' || destroyed) return; clearScene(); currentPlace = next; },
    destroy() { destroyed = true; clearScene(); host.remove(); }
  };
}


// Adapter for existing scene-owned text, preserving authored choices, transport and actions.
const mounted=new WeakMap();
export function readingTime(text){return Math.max(4000,Math.min(16000,2200+String(text).trim().split(/\s+/).length*300));}
function loadStyle(doc){
 if(doc.querySelector('link[data-bl-dialogue-bubbles]'))return;
 const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('./conversation-bubbles.css?v=overlay-3',import.meta.url).href;link.dataset.blDialogueBubbles='';doc.head.append(link);
}
export function mountDialogueBubbles(panel,{line,choices, speechBox, duration=readingTime}={}){
 if(!panel||!line||!choices)return {destroy(){}};
 if(mounted.has(panel))return mounted.get(panel);
 const doc=panel.ownerDocument,win=doc.defaultView;
 loadStyle(doc);panel.classList.add('bl-bubble-panel');
 const bubble=speechBox||line;bubble.classList.add('bl-speech-bubble');choices.classList.add('bl-choice-bubbles');
 const toolbar=doc.createElement('div');toolbar.className='bl-bubble-tools';
 const make=(label)=>{const b=doc.createElement('button');b.type='button';b.className='bl-bubble-toggle';b.textContent=label;return b;};
 const replay=make('Relire'),respond=make('Répondre');toolbar.append(replay,respond);panel.append(toolbar);
 let timer=0,clickTimer=0,last='',speaking=false,alive=true,wasHidden=panel.hidden;
 const fold=(node,value)=>{node.dataset.blFolded=String(value);node.inert=value;};
 const closeSpeech=()=>{if(speaking)return;const focused=bubble.contains(doc.activeElement);fold(bubble,true);replay.setAttribute('aria-expanded','false');refreshTools();if(focused)replay.focus({preventScroll:true});};
 function schedule(){win.clearTimeout(timer);if(!speaking&&line.textContent.trim())timer=win.setTimeout(closeSpeech,duration(line.textContent));}
 function showSpeech(){fold(bubble,false);replay.setAttribute('aria-expanded','true');refreshTools();schedule();}
 function showChoices(open){fold(choices,!open);respond.setAttribute('aria-expanded',String(open));refreshTools();}
 function refreshTools(){replay.hidden=!line.textContent.trim()||bubble.dataset.blFolded!=='true';respond.hidden=choices.hidden||!choices.querySelector('button,a')||choices.dataset.blFolded!=='true';toolbar.hidden=replay.hidden&&respond.hidden;}
 function refresh(){
  if(!alive)return;
  const text=line.textContent.trim();refreshTools();
  if(text!==last){last=text;if(text)showSpeech();else {win.clearTimeout(timer);fold(bubble,true);}}
 }
 function change(e){if(e.target.matches('select[aria-label="Avec qui parler"]')){showChoices(true);showSpeech();}}
 function selected(e){
  if(!e.target.closest('button,a')||!choices.contains(e.target))return;
  win.clearTimeout(clickTimer);clickTimer=win.setTimeout(()=>{if(!alive)return;showChoices(false);refresh();if(!doc.activeElement||doc.activeElement===doc.body||choices.contains(doc.activeElement))respond.focus({preventScroll:true});},0);
 }
 replay.onclick=()=>{showSpeech();line.tabIndex=0;line.focus({preventScroll:true});};
 respond.onclick=()=>{showChoices(true);choices.querySelector('button:not([disabled]),a')?.focus({preventScroll:true});};
 const lineObserver=new MutationObserver(refresh);lineObserver.observe(line,{childList:true,subtree:true,characterData:true});
 const choiceObserver=new MutationObserver(refresh);choiceObserver.observe(choices,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
 const visibilityObserver=new MutationObserver(()=>{if(panel.hidden===wasHidden)return;wasHidden=panel.hidden;if(panel.hidden){win.clearTimeout(timer);speaking=false;}else {showChoices(true);refresh();showSpeech();}});visibilityObserver.observe(panel,{attributes:true,attributeFilter:['hidden']});
 const start=()=>{speaking=true;showSpeech();win.clearTimeout(timer);},end=()=>{const wasSpeaking=speaking;speaking=false;if(wasSpeaking){win.clearTimeout(timer);timer=win.setTimeout(closeSpeech,650);}else schedule();};
 panel.addEventListener('bl-speech-start',start);panel.addEventListener('bl-speech-end',end);
 panel.addEventListener('change',change);choices.addEventListener('click',selected,true);
 showChoices(true);refresh();
 const result={destroy(){alive=false;win.clearTimeout(timer);win.clearTimeout(clickTimer);lineObserver.disconnect();choiceObserver.disconnect();visibilityObserver.disconnect();panel.removeEventListener('change',change);panel.removeEventListener('bl-speech-start',start);panel.removeEventListener('bl-speech-end',end);choices.removeEventListener('click',selected,true);toolbar.remove();for(const n of [bubble,choices]){delete n.dataset.blFolded;n.inert=false;}bubble.classList.remove('bl-speech-bubble');choices.classList.remove('bl-choice-bubbles');panel.classList.remove('bl-bubble-panel');mounted.delete(panel);}};
 mounted.set(panel,result);return result;
}
