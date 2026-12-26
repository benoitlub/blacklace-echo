import { residentProjection, RESIDENT_NAMES } from './resident-policy.js';

const places = Object.freeze({port:'Porsa Rotas', rotas:'Rotas', max:'Max Liberty', ludmila:'le club de Ludmila',
  sator:'la clairière SATOR', institute:'l’Institut du Feuch', fournaise:'la Fournaise',
  reboot:'la cascade du Reboot', observatoire:'l’Observatoire'});
const name = id => Object.hasOwn(RESIDENT_NAMES,id) ? RESIDENT_NAMES[id] : null;
const place = id => Object.hasOwn(places,id) ? places[id] : null;
const at = label => label.startsWith("le ") ? "au "+label.slice(3) : label.startsWith("la ") || label.startsWith("l’") ? "à "+label : label==="Max Liberty" ? "au Max Liberty" : "à "+label;
const unverified = () => ({status:'unknown', place:null, story:null});

export function readNatashaLoft(payload) {
  // A legacy 'presence' event or a general Rotas position cannot locate a room.
  const cycle=payload?.world?.cycle;
  if (!Array.isArray(payload?.residents) || !Number.isSafeInteger(cycle) || cycle < 1) return unverified();
  const who = residentProjection(payload).residents.find(row=>row.id==='natasha');
  if (!who) return unverified();
  if (who.place!=='rotas') return {status:'away',place:place(who.place),story:null};
  if (who.scene!=='natasha-loft' || who.occupation!=='studio-session') return {status:'around',place:'Rotas',story:null};
  if (!who.available) return {status:'busy',place:null,story:null};

  // Only short, structured public events. Don't ingest dialogue, intentions,
  // visitors or hidden signals, and never turn a rumour into a verified event.
  const candidates = Array.isArray(payload.entries) ? payload.entries.slice(-25) : [];
  const recent=candidates.filter(e=>e && Number.isSafeInteger(e.cycle) && e.cycle > 0 &&
    e.cycle>=cycle-4 && e.cycle<=cycle && typeof e.id==='string' && e.id.startsWith(e.cycle+':') &&
    /^[1-9][0-9]*$/.test(e.id.split(':').slice(1).join(':')))
    .sort((a,b)=>b.cycle-a.cycle || Number(b.id.split(':')[1])-Number(a.id.split(':')[1]));
  for (const e of recent) {
    if (e.kind==='met' && Array.isArray(e.actors) && e.actors.length===2 && e.actors[0]!==e.actors[1]) {
      const [a,b]=e.actors.map(name),p=place(e.place);
      if (a&&b&&p) return {status:'here',place:null,story:`Sherlock a noté une rencontre ${at(p)} : ${a} et ${b}. Il ne dit pas de quoi ils parlaient.`};
    }
    if (e.kind==='moved' && e.actor!=='natasha' && e.to!==e.from) {
      const a=name(e.actor),p=place(e.to),from=place(e.from);
      if (a&&p&&from) return {status:'here',place:null,story:`${a} vient d’arriver ${at(p)}, d’après Sherlock. Pour le reste, j’enquête.`};
    }
  }
  return {status:'here',place:null,story:null};
}

export function readLoftLetters(payload) {
  if(!Number.isSafeInteger(payload?.world?.cycle)||payload.world.cycle<1||!Array.isArray(payload.sceneProps))return [];
  const allowed=['natasha','marty'];
  return allowed.filter(recipient=>payload.sceneProps.some(p=>p?.scene==='natasha-loft'&&p.kind==='frunch-letter'&&p.recipient===recipient));
}
export function mountNatashaLoft(root, {endpoint, read, interval=15000, onPose, onLetters} = {}) {
  const presence=root.querySelector('[data-loft-presence]');
  const choices=root.querySelector('[data-loft-choices]');
  const line=root.querySelector('[data-loft-line]');
  const labels={unknown:'Le signal de Sherlock ne permet pas de localiser Natasha.',
    around:'Sherlock situe Natasha à Rotas, mais ne la confirme pas au loft.',
    away:'Natasha n’est pas au loft.',
    busy:'Natasha est au loft, mais elle n’est pas disponible.',
    here:'Natasha est au studio.'};
  let status='unknown', pose='notes', current=unverified(), generation=0, controller, timeout, timer, destroyed=false;
  function show(next,letters=[]) {
    if (destroyed) return;
    if(next.status!==status || next.story!==current.story){line.textContent='';pose='notes';}
    current=next;status=next.status;root.dataset.presence=status;
    presence.textContent=status==='away'&&next.place?`${labels.away} Sherlock la situe ${at(next.place)}.`:labels[status];
    choices.hidden=status!=='here'; onPose?.(status,status==='busy'?'notes':pose); onLetters?.(letters);
    if(status==='here'&&!line.textContent)line.textContent='J’allais enregistrer. Tu veux les nouvelles ou on parle micro ?';
  }
  const reply=event=>{
    const action=event.target.closest('button[data-loft-topic]')?.dataset.loftTopic;
    if(status!=='here'||!action)return;
    pose=action==='news'?'accueil':'micro'; onPose?.(status,pose);
    line.textContent=action==='news'?
      current.story||'Sherlock n’a rien de récent à confirmer. Je ne vais pas fabriquer un scoop.' :
      'Le micro est presque prêt. J’hésite entre un reportage sérieux et une chronique sur les mouettes.';
  };
  async function refresh() {
    if(destroyed||document.hidden||controller)return;
    if(!read&&!endpoint){show(unverified());return;}
    const g=++generation;controller=new AbortController();
    timeout=setTimeout(()=>{if(g===generation){generation++;controller?.abort();controller=null;show(unverified());}},6000);
    try {
      const data=read?await read(controller.signal):
        await fetch(endpoint,{method:'GET', cache:'no-store', credentials:'omit',signal:controller.signal})
          .then(r=>{if(!r.ok)throw Error('Feed unavailable');return r.json();});
      if(g===generation)show(readNatashaLoft(data),readLoftLetters(data));
    } catch { if(g===generation)show(unverified()); }
    finally { if(g===generation){clearTimeout(timeout);controller=null;} }
  }
  root.addEventListener('click',reply);
  const wake=()=>{if(document.hidden){generation++;controller?.abort();controller=null;clearTimeout(timeout);show(unverified());}else void refresh();};
  document.addEventListener('visibilitychange',wake);
  show(current);void refresh();timer=setInterval(refresh,interval);
  return {refresh,destroy(){destroyed=true;generation++;clearInterval(timer);clearTimeout(timeout);controller?.abort();
    document.removeEventListener('visibilitychange',wake);root.removeEventListener('click',reply);onLetters?.([]);}};
}
