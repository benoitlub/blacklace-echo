// Present the existing dialogue without changing its source, choices, or network activity.
const mounted=new WeakMap();
export function readingTime(text){return Math.max(4000,Math.min(16000,2200+String(text).trim().split(/\s+/).length*300));}
function loadStyle(doc){
 if(doc.querySelector('link[data-bl-dialogue-bubbles]'))return;
 const link=doc.createElement('link');link.rel='stylesheet';link.href=new URL('./dialogue-bubbles.css?v=1',import.meta.url).href;link.dataset.blDialogueBubbles='';doc.head.append(link);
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
