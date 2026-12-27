import { mountConversationBubbles } from './conversation-bubbles.mjs?v=overlay-3';
import { RESIDENT_NAMES, residentProjection } from './resident-policy.js';
import { RESIDENT_CONVERSATIONS, residentAction, localResidentTurn } from './resident-dialogues.js?v=two-replies-1';

let instance = 0;
const activities = {broadcast:'Transmission',dj:'DJ set',meditate:'Méditation',deliver:'Livraison',cocktails:'Cocktails',gateway:'Gateway Experience',chat:'Discussion',work:'Travail',welcome:'Accueil des voyageurs','harbor-watch':'Observation du port','tea-break':'Pause au salon de thé','exchange-news':'Échange de nouvelles'};
function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}
export function mountResidentEncounters(root, {place,url,base,read,onResidents,showMarkers=true,returnFocus,listOnly=false,inlineHost} = {}) {
  if (!url && !read) return {destroy(){},refresh:async()=>{},open(){return false;}};
  base = new URL(base || './', location.href);
  if(!document.querySelector('link[data-conversation-bubbles]')){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('conversation-bubbles.css?v=overlay-3',base).href;link.dataset.conversationBubbles='';document.head.append(link);}
  if (!document.querySelector('link[data-resident-styles]')) {
    const link = document.createElement('link');link.rel='stylesheet';link.href=new URL('resident-encounters.css',base).href;link.dataset.residentStyles='';document.head.append(link);
  }
  if (!Array.from(document.querySelectorAll('link[rel=stylesheet]')).some(link=>new URL(link.href).pathname.endsWith('/sherlock-caption.css'))) {
    const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('sherlock-caption.css?v=overlay-3',base).href;document.head.append(link);
  }
  // Some scene canvases are intentionally aria-hidden. Interactive encounters
  // belong next to those canvases, not inside their inaccessible subtree.
  const host = root.closest('[aria-hidden="true"]')?.parentElement || root;
  const box = element('div','bl-resident-encounters');box.dataset.residentEncounters='';if(!listOnly&&!inlineHost)host.append(box);
  const markers = element('div','bl-resident-markers');markers.hidden=!showMarkers;
  const panel = element('section','bl-resident-panel bl-dialogue-dock');panel.id=`resident-panel-${++instance}`;panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');
  const titlebar=element('div','bl-resident-title bl-dialogue-heading'),title=element('strong','');
  const close=element('button','bl-resident-close','×');close.type='button';close.setAttribute('aria-label','Fermer la rencontre');
  titlebar.append(title,close);
  const greeting=element('p','bl-resident-greeting'),topics=element('div','bl-resident-topics'),reply=element('p','bl-resident-reply');reply.setAttribute('aria-live','polite');
  const actionBox=element('div','bl-resident-action');
  const caption=element('p','bl-resident-caption','Dialogue local scénarisé. La présence provient du signal de l’île.');
  const body=element('div','bl-dialogue-body'), composer=element('div','bl-dialogue-composer');
  const bubbleHost=element('div','bl-scene-bubbles');
  let bubbleControl=null, bubbleActor=null, bubblePlace=null, activeTurn=null, activeId='', turnRevision=0;
  function clearBubbles(){bubbleControl?.destroy();bubbleControl=null;bubbleActor=null;bubblePlace=null;}
  body.append(bubbleHost,actionBox,caption);panel.append(titlebar,body,composer);
  const inlineSelect=inlineHost?element('select','bl-inline-resident'):null;
  
  if(inlineHost){
    panel.className='bl-inline-conversation bl-inline-static bl-two-replies';panel.removeAttribute('role');panel.removeAttribute('aria-modal');panel.setAttribute('aria-label','Dialogue du lieu');
    const controls=element('div','bl-inline-controls');composer.className='bl-two-options';
    inlineSelect.setAttribute('aria-label','Avec qui parler');
    controls.append(inlineSelect,composer);
    reply.className='bl-inline-line';actionBox.className='bl-inline-actions';
    panel.replaceChildren(controls,bubbleHost,actionBox);inlineHost.append(panel);
  }
  const notice=element('p','bl-resident-notice');notice.setAttribute('role','status');
  if(!inlineHost)box.append(markers,panel,notice);
  let alive=true,busy=false,dirty=false,last=null,selected=null,opener=null,request=null;
  const answers=new Map();
  function replyTurn(row){
    const place=currentPlace();
    activeTurn=localResidentTurn(row.id,answers.get(row.id)??-1,last?.context);
    activeId=row.id+':'+(++turnRevision);
    if(!bubbleControl||bubbleActor!==row.id||bubblePlace!==place){
      clearBubbles();bubbleActor=row.id;bubblePlace=place;
      bubbleControl=mountConversationBubbles(bubbleHost,{place,onReply:({text,invitationId})=>{
        if(invitationId!==activeId||selected!==row.id)return;
        const choice=activeTurn.choices.find(c=>c.label===text);
        if(choice){answers.set(row.id,choice.next);replyTurn(row);}
      }});
    }
    bubbleControl.update([{id:activeId,place,speaker:RESIDENT_NAMES[row.id],text:activeTurn.line}]);
    bubbleControl.invite({id:activeId,choices:activeTurn.choices.map(c=>c.label)});
  }
  function initialFor(id){const node=element('span','bl-resident-initial',RESIDENT_NAMES[id][0]);node.setAttribute('aria-hidden','true');return node;}
  function currentPlace(){return typeof place==='function'?place():place;}
  function here(){return last?.residents.filter(row=>row.available&&(row.id==='natasha'&&row.place==='rotas'&&row.scene==='natasha-loft'&&row.occupation==='studio-session'?row.scene:row.place)===currentPlace())||[];}
  function closePanel(restore=true){
    clearBubbles();selected=null;panel.hidden=true;delete box.dataset.interacting;markers.querySelectorAll('[aria-expanded]').forEach(node=>node.setAttribute('aria-expanded','false'));
    if(restore){render();const button=[...markers.children].find(node=>node.dataset.resident===opener?.dataset.resident);(showMarkers ? button : returnFocus?.())?.focus();}
  }
  close.onclick=()=>closePanel();
  panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();closePanel();}});
  function show(row,button){
    if(listOnly)return false;
    selected=row.id;opener=button;notice.textContent='';
    markers.querySelectorAll('[aria-expanded]').forEach(node=>node.setAttribute('aria-expanded',String(node===button)));
    const profile=RESIDENT_CONVERSATIONS[row.id];
    title.textContent=RESIDENT_NAMES[row.id];panel.querySelector('.bl-panel-portrait')?.remove();if(profile.portrait){const img=element('img','bl-panel-portrait');img.src=new URL('assets/rotas/Characters/'+profile.portrait,base).href;img.alt='';img.onerror=()=>img.remove();titlebar.prepend(img);}panel.setAttribute('aria-label',`Rencontre avec ${title.textContent}`);
    replyTurn(row);
    renderAction(row);
    panel.hidden=false;box.dataset.interacting='true';close.focus();
  }
  function renderAction(row){
    actionBox.replaceChildren();const action=residentAction(row.id,row);if(!action)return;
    const link=element('a','',action.label);link.href=action.url||new URL(action.path,base).href;
    if(action.url){link.target='_blank';link.rel='noopener noreferrer';}
    actionBox.append(link);
  }
  function updateOptions(control,options){
    const signature=JSON.stringify(options);
    if(control.dataset.options===signature)return;
    control.dataset.options=signature;
    control.replaceChildren(...options.map(([value,label])=>{const option=element('option','',label);option.value=value;return option;}));
  }
  let inlinePlace='';
  function renderInline(present){
    const place=currentPlace();
    if(inlinePlace!==place){inlinePlace=place;selected=null;answers.clear();}
    const row=present.find(m=>m.id===selected)||present[0];
    panel.hidden=!row;
    if(!row){clearBubbles();selected=null;return;}
    updateOptions(inlineSelect,present.map(m=>[m.id,RESIDENT_NAMES[m.id]]));
    const previous=selected;
    inlineSelect.value=row.id;inlineSelect.hidden=present.length<2;
    if(previous!==row.id||!bubbleControl){selected=row.id;replyTurn(row);}
    renderAction(row);
  }
  if(inlineHost){
    inlineSelect.onchange=()=>{
      const next=here().find(row=>row.id===inlineSelect.value);
      if(!next)return;
      selected=null;renderInline([next,...here().filter(row=>row.id!==next.id)]);
    };

  }
  function render(){
    const present=here();
    onResidents?.(present.map(row=>({...row,name:RESIDENT_NAMES[row.id],activityLabel:activities[row.encounter.activity]||''})),last?.context);
    if(listOnly)return;
    if(inlineHost){renderInline(present);return;}
    let lostSelection=false;
    if(selected&&!present.some(row=>row.id===selected)){
      const name=RESIDENT_NAMES[selected];lostSelection=true;closePanel(false);notice.textContent=`La rencontre avec ${name} n’est plus disponible.`;
    }
    const focused=document.activeElement?.closest?.('[data-resident]')?.dataset.resident;
    const previous=new Map([...markers.children].map(node=>[node.dataset.resident,node]));
    const retained=new Set();
    for(const row of (selected ? present.filter(row=>row.id===selected) : present.slice(0,3))){
      const profile=RESIDENT_CONVERSATIONS[row.id];
      const button=previous.get(row.id)||element(profile?'button':'span','bl-resident-marker');button.dataset.resident=row.id;retained.add(row.id);
      if(!button.hasChildNodes()){
        if(profile?.portrait){const img=element('img','bl-resident-avatar');img.src=new URL('assets/rotas/Characters/'+profile.portrait,base).href;img.alt='';img.onerror=()=>img.remove();button.append(img);}
        button.append(element('span','bl-resident-name',RESIDENT_NAMES[row.id]));
        button.append(element('small','bl-resident-activity'));
      }
      button.querySelector('.bl-resident-activity').textContent=activities[row.encounter.activity]||'';
      button.dataset.activity=row.encounter.activity;
      if(profile){
        button.type='button';button.setAttribute('aria-label',`Rencontrer ${RESIDENT_NAMES[row.id]}`);button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded',String(row.id===selected));
        button.onclick=()=>show(row,button);
      }
      if(!button.isConnected)markers.append(button);
      if(row.id===selected){opener=button;renderAction(row);}
      if(row.id===focused)button.focus();
    }
    for(const [id,node] of previous)if(!retained.has(id))node.remove();
    if(lostSelection){notice.tabIndex=-1;notice.focus({preventScroll:true});}
  }
  async function refresh(){
    if(!alive||document.hidden)return;
    if(busy){dirty=true;render();return;}
    busy=true;request=new AbortController();const timeout=setTimeout(()=>request?.abort(),8000);
    try{
      let payload;
      if(read)payload=await read();
      else {const response=await fetch(url,{cache:'no-store',credentials:'omit',signal:request.signal});if(!response.ok)throw Error('offline');payload=await response.json();}
      if(!alive)return;
      last=residentProjection(payload);notice.textContent='';box.dataset.state='ready';render();
    }catch{
      if(alive){last=null;box.dataset.state='unavailable';render();}
    }finally{
      clearTimeout(timeout);request=null;busy=false;
      if(dirty&&alive){dirty=false;void refresh();}
    }
  }
  function changed(){render();void refresh();}
  void refresh();const timer=setInterval(refresh,15000);
  window.addEventListener('hashchange',changed);document.addEventListener('visibilitychange',refresh);
  function open(id){const row=here().find(row=>row.id===id);const button=[...markers.children].find(node=>node.dataset.resident===id);if(!row||!button||!RESIDENT_CONVERSATIONS[id])return false;show(row,button);return true;}
  return {refresh,open,destroy(){alive=false;clearBubbles();request?.abort();clearInterval(timer);window.removeEventListener('hashchange',changed);document.removeEventListener('visibilitychange',refresh);box.remove();if(inlineHost)panel.remove();}};
}
