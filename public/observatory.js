const stage=document.querySelector('#stage');
const root=document.createElement('section');root.id='observatory-console';root.hidden=true;
const toggle=document.createElement('button');toggle.textContent='◉ Écouter l’île';toggle.setAttribute('aria-expanded','false');
const panel=document.createElement('section');panel.id='observatory-panel';panel.hidden=true;
const heading=document.createElement('h2');heading.textContent='Observatoire de la Fournaise';
const status=document.createElement('p');status.setAttribute('role','status');
const nav=document.createElement('nav');nav.setAttribute('aria-label','Instruments de l’observatoire');
const output=document.createElement('div');output.tabIndex=0;
const map=document.createElement('a');map.id='observatory-secondary-map';map.href='../map';map.textContent='◈ Carte secondaire';
const tools=document.createElement('div');tools.className='observatory-tools';tools.append(toggle,map);
panel.append(heading,status,nav,output);root.append(tools,panel);stage.append(root);
const tabs={residents:'Habitants',dialogues:'Conversations',entries:'Événements',signals:'Anomalies',bulletin:'BNN24'};
const names={'marie-jeanne':'Marie-Jeanne',natasha:'Natasha',marty:'Marty',slobodane:'Slobodane',lolo:'Lolo',nikolas:'Nikolas',ludmila:'Ludmila',max:'Max',birdy:'Birdy',pepin:'Pépin','ten-net':'Ten-Net'};
const places={port:'Port de Rotas',rotas:'Rotas',max:'Max Liberty',ludmila:'Le Miracle',sator:'SATOR',institute:'Institut du Feuch',fournaise:'Cratère du Feuch',reboot:'Cascade du Reboot',observatoire:'Observatoire','birdy-cafe':'Café Birdy','feuch-rolls':'Feuch Rolls chez Pépin'};
const occupations={rest:'Repos',chat:'Discussion',work:'Travail',broadcast:'Diffusion',dj:'Musique',meditate:'Méditation',deliver:'Livraison',cocktails:'Cocktails',gateway:'Gateway',welcome:'Accueil','harbor-watch':'Veille du port','tea-break':'Pause thé','exchange-news':'Échange de nouvelles'};
const topics={discovery:'Découverte',party:'Fête',investigation:'Enquête',experiment:'Expérience',disagreement:'Désaccord'};
const name=x=>names[x]??String(x??'');const place=x=>places[x]??String(x??'');const residentPlace=e=>e.available===true&&e.id==='natasha'&&e.scene==='natasha-loft'&&e.place==='rotas'&&e.occupation==='studio-session'?'Loft de Natasha':e.available===true&&e.id==='marie-jeanne'&&e.scene==='marie-jeanne-booth'&&e.place==='port'&&e.occupation==='welcome'?'Guérite de Marie-Jeanne':place(e.place);
let selected='dialogues',data=null,controller=null,timer=null,lastRead=null,stale=false;
function item(title,body,meta){const a=document.createElement('article'),h=document.createElement('strong'),p=document.createElement('p'),s=document.createElement('small');h.textContent=title;p.textContent=body;s.textContent=meta??'';a.append(h,p,s);return a}
function show(){output.replaceChildren();if(!data){output.textContent='Aucune donnée reçue.';return}
let rows=Array.isArray(data[selected])?data[selected]:[];
if(selected==='entries')rows=rows.filter(e=>!String(e.id).startsWith('presence:'));
if(!rows.length){output.textContent=selected==='bulletin'?'Aucun bulletin narratif enregistré. BNN24 attend des événements confirmés.':'Aucune donnée enregistrée dans ce canal.';return}
for(const e of rows.slice(-40).reverse()){
 let a;if(selected==='residents')a=item(name(e.id),residentPlace(e)+' · '+(occupations[e.occupation]??e.occupation??'Occupation non renseignée'),e.available?'Disponible':'Disponibilité non confirmée');
 else if(selected==='dialogues')a=item(name(e.speaker),String(e.text??''),place(e.place)+' · Cycle '+e.cycle);
 else if(selected==='entries'){const body=e.kind==='met'?(e.actors??[]).map(name).join(' rencontre '):e.kind==='moved'?name(e.actor)+' : '+place(e.from)+' → '+place(e.to):name(e.actor)+' · '+place(e.place);a=item('Cycle '+e.cycle,body,e.kind==='met'?'Rencontre':e.kind==='moved'?'Déplacement':'Présence / occupation');}
 else if(selected==='signals')a=item(place(e.place),String(e.trace??'Signal enregistré'),'Intensité : '+(e.intensity??'non renseignée'));
 else a=item(topics[e.topic]??String(e.topic??'Événement'),(e.participants??[]).map(name).join(', ')+' · '+place(e.place),'Cycle '+e.cycle+' · '+(e.status==='resolved'?'Résolu':'En cours'));
 output.append(a);
}}
for(const [key,label] of Object.entries(tabs)){const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-pressed',String(key===selected));b.onclick=()=>{selected=key;for(const x of nav.children)x.setAttribute('aria-pressed',String(x===b));show()};nav.append(b)}
async function refresh(){if(root.hidden||panel.hidden||document.hidden||controller)return;const ac=new AbortController();controller=ac;const timeout=setTimeout(()=>ac.abort(),8000);try{const url=window.BLACKLACE_SHERLOCK_PUBLIC_FEED_URL;if(!url)throw Error('Flux non configuré');const r=await fetch(url,{cache:'no-store',signal:ac.signal});if(!r.ok)throw Error('HTTP '+r.status);const payload=await r.json();if(!payload||!Array.isArray(payload.entries)||!Array.isArray(payload.dialogues))throw Error('Flux invalide');if(ac.signal.aborted)return;data=payload;lastRead=new Date();stale=false;status.textContent='Cycle '+(data.world?.cycle??'inconnu')+' · Reçu à '+lastRead.toLocaleTimeString('fr-FR')+' (instant de consultation, pas de simulation)';show()}catch(e){if(root.hidden||panel.hidden)return;stale=true;status.textContent='Flux indisponible'+(lastRead?' · Dernière réception à '+lastRead.toLocaleTimeString('fr-FR'):'');}finally{clearTimeout(timeout);if(controller===ac)controller=null}}
function close(){panel.hidden=true;toggle.setAttribute('aria-expanded','false');controller?.abort();clearInterval(timer);timer=null}
toggle.onclick=()=>{if(!panel.hidden){close();return}panel.hidden=false;toggle.setAttribute('aria-expanded','true');status.textContent=stale?'Dernière réception non actualisée':'Connexion au flux Sherlock…';show();refresh();timer=setInterval(refresh,30000)};
function sync(){root.hidden=location.hash!=='#observatory';if(root.hidden)close()}
window.addEventListener('hashchange',sync);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});window.addEventListener('pagehide',close);sync();
