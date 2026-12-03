import { RESIDENT_STORIES, rememberStory, readStoryJournal } from './resident-stories.js';
import { RESIDENT_NAMES, residentProjection } from './resident-policy.js';
import { RESIDENT_CONVERSATIONS, residentAction } from './resident-dialogues.js';

let instance = 0;
const activities = {broadcast:'Transmission',dj:'DJ set',meditate:'Méditation',deliver:'Livraison',cocktails:'Cocktails',gateway:'Gateway Experience',chat:'Discussion',work:'Travail'};
function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}
export function mountResidentEncounters(root, {place,url,base,read,onResidents} = {}) {
  if (!url && !read) return {destroy(){},refresh:async()=>{},open(){return false;}};
  base = new URL(base || './', location.href);
  if (!document.querySelector('link[data-resident-styles]')) {
    const link = document.createElement('link');link.rel='stylesheet';link.href=new URL('resident-encounters.css',base).href;link.dataset.residentStyles='';document.head.append(link);
  }
  // Some scene canvases are intentionally aria-hidden. Interactive encounters
  // belong next to those canvases, not inside their inaccessible subtree.
  const host = root.closest('[aria-hidden="true"]')?.parentElement || root;
  const box = element('div','bl-resident-encounters');box.dataset.residentEncounters='';host.append(box);
  const markers = element('div','bl-resident-markers');
  const panel = element('section','bl-resident-panel');panel.id=`resident-panel-${++instance}`;panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','false');
  const titlebar=element('div','bl-resident-title'),title=element('strong','');
  const close=element('button','bl-resident-close','×');close.type='button';close.setAttribute('aria-label','Fermer la rencontre');
  titlebar.append(title,close);
  const greeting=element('p','bl-resident-greeting'),topics=element('div','bl-resident-topics'),reply=element('p','bl-resident-reply');reply.setAttribute('aria-live','polite');
  const actionBox=element('div','bl-resident-action');
  const caption=element('p','bl-resident-caption','Dialogue local scénarisé. La présence provient du signal de l’île.');
  panel.append(titlebar,greeting,topics,reply,actionBox,caption);
  const notice=element('p','bl-resident-notice');notice.setAttribute('role','status');
  box.append(markers,panel,notice);
  let alive=true,busy=false,dirty=false,last=null,selected=null,opener=null,request=null;
  const answers=new Map();let storyAction=null;
  function initialFor(id){const node=element('span','bl-resident-initial',RESIDENT_NAMES[id][0]);node.setAttribute('aria-hidden','true');return node;}
  function currentPlace(){return typeof place==='function'?place():place;}
  function here(){return last?.residents.filter(row=>row.available&&row.place===currentPlace())||[];}
  function closePanel(restore=true){
    selected=null;storyAction=null;panel.hidden=true;markers.querySelectorAll('[aria-expanded]').forEach(node=>node.setAttribute('aria-expanded','false'));
    if(restore&&opener?.isConnected)opener.focus();
  }
  close.onclick=()=>closePanel();
  panel.addEventListener('keydown',event=>{if(event.key==='Escape'){event.stopPropagation();closePanel();}});
  function show(row,button){
    selected=row.id;storyAction=null;opener=button;notice.textContent='';
    markers.querySelectorAll('[aria-expanded]').forEach(node=>node.setAttribute('aria-expanded',String(node===button)));
    const profile=RESIDENT_CONVERSATIONS[row.id];
    title.textContent=RESIDENT_NAMES[row.id];panel.setAttribute('aria-label',`Rencontre avec ${title.textContent}`);
    greeting.textContent=profile.greeting;reply.textContent=answers.get(row.id)||'';topics.replaceChildren();
    for(const topic of profile.topics){
      const choice=element('button','',topic.label);choice.type='button';
      choice.onclick=()=>{reply.textContent=topic.reply(last.context);answers.set(row.id,reply.textContent);};topics.append(choice);
    }
    const stories=RESIDENT_STORIES[row.id]||[];
    if(stories.length){
      const heading=element('strong','bl-story-heading','L’histoire de l’île');topics.append(heading);
      for(const story of stories){
        const heard=readStoryJournal(localStorage).includes(story.id);
        const choice=element('button','bl-story-choice',story.label+(heard?' ✓':''));choice.type='button';
        choice.onclick=()=>{
          reply.textContent=story.text;answers.set(row.id,story.text);
          const saved=rememberStory(story.id,localStorage);choice.textContent=story.label+(saved?' ✓':'');
          caption.textContent=saved?'Récit ajouté au carnet.':'Récit affiché ; le carnet n’a pas pu être enregistré.';
          storyAction=story;actionBox.replaceChildren();if(story.path){const link=element('a','',story.destination);link.href=new URL(story.path,base).href;actionBox.append(link);}
        };topics.append(choice);
      }
    }
    caption.textContent='Dialogue local scénarisé. La présence provient du signal de l’île.';
    renderAction(row);
    panel.hidden=false;close.focus();
  }
  function renderAction(row){
    actionBox.replaceChildren();const action=storyAction||residentAction(row.id,row);if(!action||(!action.url&&!action.path))return;
    const link=element('a','',action.label||action.destination);link.href=action.url||new URL(action.path,base).href;
    if(action.url){link.target='_blank';link.rel='noopener noreferrer';}
    actionBox.append(link);
  }
  function render(){
    const present=here();
    onResidents?.(present.map(row=>({...row,name:RESIDENT_NAMES[row.id],activityLabel:activities[row.encounter.activity]||''})),last?.context);
    let lostSelection=false;
    if(selected&&!present.some(row=>row.id===selected)){
      const name=RESIDENT_NAMES[selected];lostSelection=true;closePanel(false);notice.textContent=`La rencontre avec ${name} n’est plus disponible.`;
    }
    const focused=document.activeElement?.closest?.('[data-resident]')?.dataset.resident;
    markers.replaceChildren();
    for(const row of present.slice(0,8)){
      const profile=RESIDENT_CONVERSATIONS[row.id];
      const button=element(profile?'button':'span','bl-resident-marker');button.dataset.resident=row.id;
      if(profile){
        button.type='button';button.setAttribute('aria-label',`Rencontrer ${RESIDENT_NAMES[row.id]}`);button.setAttribute('aria-controls',panel.id);button.setAttribute('aria-expanded',String(row.id===selected));
        if(profile.portrait){const img=element('img','');img.src=new URL('assets/rotas/Characters/'+profile.portrait,base).href;img.alt='';img.onerror=()=>img.replaceWith(initialFor(row.id));button.append(img);}
        else button.append(initialFor(row.id));
        button.onclick=()=>show(row,button);
      }
      button.append(element('span','',RESIDENT_NAMES[row.id]),element('small','',activities[row.encounter.activity]||''));markers.append(button);
      if(row.id===selected){opener=button;renderAction(row);}
      if(row.id===focused)button.focus();
    }
    let pending;try{pending=window.parent.blacklaceMeeting}catch{}
    if(pending&&pending.place===currentPlace()&&pending.until>Date.now()){
      const row=present.find(row=>row.id===pending.id);
      const button=[...markers.children].find(node=>node.dataset.resident===pending.id);
      if(row&&button?.getClientRects().length&&RESIDENT_CONVERSATIONS[row.id]){window.parent.blacklaceMeeting=null;show(row,button);}
    }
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
  window.addEventListener('hashchange',changed);window.addEventListener('blacklace:meet',changed);const observer=new MutationObserver(render);observer.observe(host,{attributes:true,attributeFilter:['data-phase']});document.addEventListener('visibilitychange',refresh);
  function open(id){const row=here().find(row=>row.id===id);const button=[...markers.children].find(node=>node.dataset.resident===id);if(!row||!button||!RESIDENT_CONVERSATIONS[id])return false;show(row,button);return true;}
  return {refresh,open,destroy(){alive=false;request?.abort();clearInterval(timer);observer.disconnect();window.removeEventListener('blacklace:meet',changed);window.removeEventListener('hashchange',changed);document.removeEventListener('visibilitychange',refresh);box.remove();}};
}
