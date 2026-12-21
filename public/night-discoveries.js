import { BAG_KEY, readBag } from './collection-session.js';

// Light positions are coordinates in the actual nocturnal masters, not the viewport.
const night = {
  'lantern-path': {
    id:'veilleuse-de-rotas', name:'Veilleuse de Rotas',
    description:'Une braise de la lanterne se fige entre tes doigts.',
    find:[.55,.592,40,'255 171 79'],
    lights:[[.173,.184,94,'255 170 63'],[.257,.244,70,'255 153 68'],[.838,.637,95,'255 157 50']],
  },
  'volcanic-descent': {
    id:'eclat-de-basalte', name:'Éclat de basalte',
    description:'Une veine orange bat encore dans le verre noir.',
    find:[.405,.565,39,'255 118 53'],
    lights:[[.167,.334,118,'255 106 29'],[.246,.155,111,'255 137 51'],[.669,.562,82,'255 101 40']],
  },
  'celestial-plateau': {
    id:'etoile-de-bambou', name:'Étoile de bambou',
    description:'Un éclat tombé de la suspension luit sur la première marche.',
    find:[.55,.605,40,'255 201 104'],
    lights:[[.37,.757,60,'74 202 255'],[.441,.489,93,'255 175 72'],[.845,.482,82,'74 202 255']],
  },
};

export function rememberNightFind(storage, scene) {
  const prop = night[scene];
  if (!prop) return 'unavailable';
  const bag = readBag(storage);
  if (Object.hasOwn(bag, prop.id)) return 'found';
  try {
    bag[prop.id] = { name: prop.name, kind:'crystal', scene };
    storage.setItem(BAG_KEY, JSON.stringify(bag));
    return 'added';
  } catch {
    return 'unavailable';
  }
}

export function mountNightDiscoveries(stage, world, master, storage) {
  const doc = stage.ownerDocument;
  const layer = doc.createElement('div');
  layer.className = 'night-discoveries';
  layer.hidden = true;
  const status = doc.createElement('output');
  status.className = 'night-found';
  status.setAttribute('role','status');
  status.hidden = true;
  stage.append(layer,status);
  let live = null, parts = [], timer, projection = null;
  let geometry;
  function fit() {
    const rect = world.getBoundingClientRect();
    const origin = stage.getBoundingClientRect();
    geometry = {x:rect.left-origin.left,y:rect.top-origin.top,w:rect.width,h:rect.height};
    position();
  }
  function position() {
    if (!live || !geometry) return;
    if (projection) { for(const part of parts) put(part,projection(...part.coords.slice(0,2))); return; }
    const {w,h,x,y}=geometry;
    const ar=(master.naturalWidth&&master.naturalHeight) ? master.naturalWidth/master.naturalHeight : 16/9;
    const iw=Math.max(w*1.1,h*1.1*ar),ih=iw/ar;
    // The light and the far master share the stage motion coefficient.
    const style=getComputedStyle(master);
    const mt=style.transform==='none'?null:new DOMMatrixReadOnly(style.transform);
    for(const part of parts) {
      const [u,v]=part.coords;
      put(part,[x+w/2+(u-.5)*iw+(mt?.m41||0),y+h/2+(v-.5)*ih+(mt?.m42||0)]);
    }
  }
  function put(part, point) {
    const {w,h,x,y}=geometry;
    const [px,py]=point||[-100,-100];
    const visible=px>x+(part.control?24:0)&&px<x+w-(part.control?24:0)&&py>y+(part.control?24:0)&&py<y+h-(part.control?24:0);
    part.el.hidden=!visible;
    if(visible) part.el.style.transform=`translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) translate(-50%,-50%)`;
  }
  function create(coords, label) {
    const el=doc.createElement(label?'button':'span');
    el.className=label?'night-find':'night-light';
    if(label){el.type='button';el.setAttribute('aria-label',label);el.dataset.nightFind=live;}
    else el.setAttribute('aria-hidden','true');
    el.style.setProperty('--diameter',coords[2]+'px');
    el.style.setProperty('--light',coords[3]);
    layer.append(el);
    const part={el,coords,control:!!label};
    parts.push(part);
    return part;
  }
  function select(scene, phase) {
    const next=phase==='night'&&night[scene]?scene:null;
    if(next===live)return;
    live=next;projection=null;parts=[];
    layer.replaceChildren();layer.hidden=!next;
    clearTimeout(timer);status.textContent='';status.hidden=true;
    if(!next)return;
    const item=night[next];
    const part=create(item.find,'Examiner : '+item.name);
    for (const coords of item.lights) create(coords);
    const already=()=>Object.hasOwn(readBag(storage),item.id);
    part.el.classList.toggle('found',already());
    part.el.addEventListener('click',()=>{
      const result=rememberNightFind(storage,scene);
      part.el.classList.toggle('found',result!=='unavailable');
      status.hidden=false;
      status.textContent=result==='added'?item.description+' Dans ta poche.':result==='found'?'Tu as déjà emporté cet artefact.':'Impossible de ranger cet artefact.';
      clearTimeout(timer);timer=setTimeout(()=>{status.hidden=true;},3900);
    });
    fit();
  }
  const obs = new ResizeObserver(fit);obs.observe(world);
  const motion = new MutationObserver(()=>{if(!projection&&live)position();});
  motion.observe(stage,{attributes:true,attributeFilter:['style']});
  const loaded=()=>{if(!projection&&live)fit();};
  master.addEventListener('load',loaded);
  return {select, project(fn){if(!live)return;projection=fn;position();}, destroy(){obs.disconnect();motion.disconnect();master.removeEventListener('load',loaded);clearTimeout(timer);layer.remove();status.remove();}};
}
