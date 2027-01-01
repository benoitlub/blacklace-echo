import { withExistingSteps } from "@/blacklace/eddy-existing-steps";
import { BENOIT_PLAN_3 } from "@/blacklace/eddy-benoit-plan-3";
import EddyRotasPlan, { INITIAL_ROTAS } from "@/components/world/EddyRotasPlan";
import { assembleWithMetaverse, type Assembly } from "@/blacklace/eddy-client";
import { metaverseCandidate } from "@/blacklace/eddy-metaverse";
import { EDITOR_LOCATIONS } from "@/blacklace/eddy-locations";
import EddyRelief from "@/components/world/EddyRelief";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { clamp, onIsland, routeBetween, validPlan, type Plan, type Point } from "@/blacklace/eddy-geometry";
import "./eddy-office.css";

function initialPlan(): Plan {
  return withExistingSteps(structuredClone(BENOIT_PLAN_3));
}
const storageKey = "blacklace-eddy-plan-v1";
function loadPlan(): Plan {
  try { const p: unknown = JSON.parse(localStorage.getItem(storageKey) || "null"); if (validPlan(p)) return withExistingSteps({...p,rotas:p.rotas ?? structuredClone(INITIAL_ROTAS)}); } catch { /* use initial plan */ }
  return initialPlan();
}
const flat = (p: Point) => ({x: p.x*7.2, y: p.y*4.8});
const pair = (p: Point) => p.x + "," + p.y;

export default function EddyOffice() {
  const [plan,setPlan] = useState<Plan>(loadPlan);
  const [scope,setScope] = useState<"rotas"|"island">("rotas");
  const [mode,setMode] = useState<"move"|"connect">("move");
  const [placing,setPlacing] = useState<string|null>(null);
  const [search,setSearch] = useState("");
  const [expanded,setExpanded] = useState(false);
  const [inventoryOpen,setInventoryOpen] = useState(false);
  const [view,setView] = useState({zoom:1,cx:360,cy:240});
  const [mapScale,setMapScale] = useState(1);
  const [allLabels,setAllLabels] = useState(false);
  const [linksOpen,setLinksOpen] = useState(false);
  const pan=useRef<{x:number;y:number;cx:number;cy:number;scale:number}|null>(null);
  const zoomTo=(zoom:number,point?:{x:number;y:number})=>setView(v=>{const z=clamp(zoom,1,12),ratio=v.zoom/z;return {zoom:z,cx:clamp(point?point.x+(v.cx-point.x)*ratio:v.cx,360/z,720-360/z),cy:clamp(point?point.y+(v.cy-point.y)*ratio:v.cy,240/z,480-240/z)};});
  const mapSection=useRef<HTMLElement>(null);
  useEffect(()=>{
    if(!expanded)return;
    const old=document.body.style.overflow;document.body.style.overflow="hidden";
    const dismiss=(e:KeyboardEvent)=>{if(e.key==="Escape"){setExpanded(false);setInventoryOpen(false);}};
    window.addEventListener("keydown",dismiss);
    return ()=>{document.body.style.overflow=old;window.removeEventListener("keydown",dismiss);};
  },[expanded]);
  const [selected,setSelected] = useState<string|null>(null);
  const [pending,setPending] = useState<string|null>(null);
  const [notice,setNotice] = useState("");
  const [assembly,setAssembly] = useState<Assembly|null>(null);
  const [connection,setConnection] = useState<"idle"|"loading"|"error"|"ready">("idle");
  const [connectionMessage,setConnectionMessage] = useState("");
  const request = useRef<AbortController|null>(null);
  const drag = useRef<string|null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(()=>{
    const el=svg.current;if(!el)return;
    const resize=()=>{const r=el.getBoundingClientRect();if(r.width&&r.height)setMapScale(Math.min(r.width/720,r.height/480));};
    const observer=new ResizeObserver(resize);observer.observe(el);resize();
    const wheel=(e:WheelEvent)=>{e.preventDefault();const m=el.getScreenCTM();if(!m)return;const p=el.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const q=p.matrixTransform(m.inverse());setView(v=>{const z=clamp(v.zoom*Math.exp(-Math.sign(e.deltaY)*0.28),1,12),ratio=v.zoom/z;return {zoom:z,cx:clamp(q.x+(v.cx-q.x)*ratio,360/z,720-360/z),cy:clamp(q.y+(v.cy-q.y)*ratio,240/z,480-240/z)};});};
    el.addEventListener("wheel",wheel,{passive:false});return()=>{observer.disconnect();el.removeEventListener("wheel",wheel);};
  },[scope]);
  const markerScale=1/Math.max(.05,mapScale*view.zoom);
  const paths = useMemo(() => plan.edges.map(edge => {
    const a=plan.nodes.find(n=>n.id===edge.from), b=plan.nodes.find(n=>n.id===edge.to);
    return { ...edge, points: a && b ? routeBetween(a,b) : [] };
  }),[plan]);
  useEffect(() => { const timer=window.setTimeout(()=>{ try { localStorage.setItem(storageKey,JSON.stringify(plan)); } catch { setNotice("Stockage local indisponible."); } },300); return ()=>window.clearTimeout(timer); },[plan]);
  useEffect(() => {
    setAssembly(null); setConnection("idle"); setConnectionMessage("");
    return ()=>{request.current?.abort();request.current=null;};
  },[plan]);
  async function connectMetaverse() {
    request.current?.abort();
    const controller=new AbortController();request.current=controller;
    setConnection("loading");setAssembly(null);setConnectionMessage("");
    const timeout=window.setTimeout(()=>controller.abort(),15000);
    try {
      const result=await assembleWithMetaverse(plan,controller.signal);
      if(request.current!==controller || controller.signal.aborted)return;
      setAssembly(result);setConnection("ready");
      setConnectionMessage(result.status==="incomplete"
        ? "Plan reçu. "+result.missing.length+" faces restent à fournir."
        : "Plan assemblé par Metaverse.");
    } catch(error) {
      if(request.current!==controller)return;
      setConnection("error");
      setConnectionMessage(controller.signal.aborted?"Délai de connexion dépassé.":error instanceof Error?error.message:"Connexion impossible.");
    } finally {window.clearTimeout(timeout);}
  }
  function downloadAssembly() {
    if(!assembly)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify(assembly.manifest,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download="blacklace-metaverse-assemble.json";a.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  function update(p: Plan) { setPlan(p); }
  function position(e: React.PointerEvent<SVGSVGElement>): Point {
    const el=svg.current!, pt=el.createSVGPoint(); pt.x=e.clientX; pt.y=e.clientY;
    const q=pt.matrixTransform(el.getScreenCTM()!.inverse());
    return {x:clamp(q.x/7.2,0,100),y:clamp(q.y/4.8,0,100)};
  }
  const available=EDITOR_LOCATIONS.filter(n=>!plan.nodes.some(p=>p.id===n.id));
  const placingLocation=available.find(n=>n.id===placing);
  function selectToPlace(id:string) {
    setPlacing(id);setMode("move");setPending(null);setInventoryOpen(false);
    if(!expanded)mapSection.current?.scrollIntoView({block:"start",behavior:"auto"});
  }
  function placeExisting(e:React.PointerEvent<SVGSVGElement>) {
    if(!placingLocation)return;
    const p=position(e);
    if(!onIsland(p.x,p.y)){setNotice("Choisis un point sur l’île.");return;}
    update({...plan,nodes:[...plan.nodes,{id:placingLocation.id,label:placingLocation.label,...p}]});
    setSelected(placingLocation.id);setPlacing(null);setMode("move");setNotice("Lieu positionné. Relie-le si un passage existe.");
  }
  function choose(id: string) {
    setSelected(id);
    if (mode !== "connect") return;
    if (!pending) { setPending(id); return; }
    if (pending !== id && !plan.edges.some(e=>(e.from===pending&&e.to===id)||(e.from===id&&e.to===pending))) {
      update({...plan,edges:[...plan.edges,{from:pending,to:id}]}); setNotice("Liaison ajoutée.");
    }
    setPending(null);
  }
  function addNode() {
    const label=window.prompt("Nom du nouveau lieu");
    if (!label?.trim() || plan.nodes.length>=100) return;
    const id="lieu-"+Date.now();
    update({...plan,nodes:[...plan.nodes,{id,label:label.trim().slice(0,80),x:51,y:48}]});
    setSelected(id); setMode("move"); setNotice("Déplace le lieu sur la carte.");
  }
  function exportPlan(forMetaverse = false) {
    if (forMetaverse && !plan.nodes.length) { setNotice("Plan vide."); return; }
    const blob=new Blob([JSON.stringify(forMetaverse ? metaverseCandidate(plan) : plan,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob), a=document.createElement("a"); a.href=url; a.download=forMetaverse?"blacklace-metaverse-candidat.json":"blacklace-plan-eddy.json"; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async function importPlan(f?: File) {
    if (!f) return;
    try { if(f.size>1000000) throw Error(); const p: unknown=JSON.parse(await f.text()); if(!validPlan(p)) throw Error(); update(withExistingSteps(p)); setSelected(null); setPending(null); setNotice("Plan importé."); }
    catch { setNotice("Fichier de plan invalide."); }
  }
  const node=plan.nodes.find(n=>n.id===selected);
  const related=plan.edges.filter(e=>e.from===selected||e.to===selected);
  const confirmEdge=(edge:Plan["edges"][number])=>update({...plan,edges:plan.edges.map(e=>e===edge?{...e,suggested:false}:e)});
  return <main className={"eddy-office"+(expanded?" eddy-expanded":"")}>
    <header><div><small>BLACKLACE · BUREAU D’ARCHITECTURE</small><h1>La table d’Eddy fils</h1></div>
      <Link to="/map">Retour à HoloMap</Link></header>
    <p>Dispose les lieux et relie-les sur la table de travail.</p>
    <nav className="eddy-map-header" aria-label="Échelle du plan"><button aria-pressed={scope==="rotas"} onClick={()=>setScope("rotas")}>Rotas · modèle 3D</button><button aria-pressed={scope==="island"} onClick={()=>setScope("island")}>Île · vue générale</button></nav>
    <div className="eddy-tools">
      <button onClick={addNode}>Ajouter un lieu</button>
      <button onClick={()=>{if(window.confirm("Charger ton export 3 dans cette table ? Les modifications locales seront remplacées. Exporte-les avant si tu souhaites les conserver.")){update(withExistingSteps(structuredClone(BENOIT_PLAN_3)));setSelected(null);setPending(null);setPlacing(null);setScope("rotas");setNotice("Export 3 chargé.");}}}>Charger mon export 3</button>
      <button onClick={()=>exportPlan()}>Exporter JSON</button>
      <button onClick={()=>exportPlan(true)}>Candidat Metaverse</button>
      <button disabled={connection==="loading" || !plan.nodes.length} onClick={()=>void connectMetaverse()}>{connection==="loading"?"Connexion…":"Assembler avec Metaverse"}</button>
      {assembly && <button onClick={downloadAssembly}>Exporter la réponse</button>}
      <button onClick={()=>file.current?.click()}>Importer</button>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={e=>{void importPlan(e.target.files?.[0]);e.target.value="";}}/>
      <button onClick={()=>{if(window.confirm("Restaurer le plan initial ?")){update(initialPlan());setSelected(null);setPending(null);setNotice("Plan restauré.");}}}>Restaurer</button>
    </div>
    {scope==="rotas" ? <EddyRotasPlan value={plan.rotas ?? INITIAL_ROTAS} onChange={rotas=>update({...plan,rotas})} expanded={expanded} onExpand={()=>{setExpanded(v=>!v);setInventoryOpen(false);}}/> : <div className="eddy-workspace">
      <div className="eddy-map-header">
        <strong aria-live="polite" data-testid="eddy-remaining">{available.length} étapes à placer</strong>
        <span className="eddy-count-detail">{plan.nodes.length} lieux · {plan.edges.length} liaisons</span>
        <button aria-pressed={mode==="move"} onClick={()=>{setMode("move");setPending(null);}}>Déplacer</button>
        <button aria-pressed={mode==="connect"} onClick={()=>{setMode("connect");setPending(null);}}>Relier</button>
        <button aria-expanded={inventoryOpen} onClick={()=>{if(expanded)setInventoryOpen(v=>!v);else document.getElementById("eddy-inventory")?.scrollIntoView({block:"start"});}}>Étapes</button>
        <button aria-label="Zoom arrière" disabled={view.zoom<=1} onClick={()=>zoomTo(view.zoom/1.5)}>−</button>
        <button aria-label="Zoom avant" disabled={view.zoom>=12} onClick={()=>zoomTo(view.zoom*1.5)}>+</button>
        <button aria-label="Réinitialiser le zoom" disabled={view.zoom===1} onClick={()=>zoomTo(1)}>{Math.round(view.zoom*100)} %</button>
        <button aria-pressed={allLabels} onClick={()=>setAllLabels(v=>!v)}>Noms</button>
        {expanded&&<button aria-expanded={linksOpen} disabled={!node} onClick={()=>setLinksOpen(v=>!v)}>Raccords ({related.filter(e=>e.suggested).length})</button>}
        <button aria-pressed={expanded} onClick={()=>{setExpanded(v=>!v);setInventoryOpen(false);}}>{expanded?"Quitter le plein écran":"Agrandir la carte"}</button>
      </div>
      <div className="eddy-grid">
      <section ref={mapSection} className="eddy-map-section"><h2 className="eddy-map-title">Plan de travail</h2><p className="eddy-map-title">Repères bleus et fils pointillés · étapes existantes préplacées à titre indicatif. Les positions et transitions restent à valider.</p>
        {placingLocation && <div className="eddy-placement" role="status">Placer : {placingLocation.label} <button onClick={()=>setPlacing(null)}>Annuler</button></div>}
        <svg ref={svg} viewBox={`${view.cx-360/view.zoom} ${view.cy-240/view.zoom} ${720/view.zoom} ${480/view.zoom}`} aria-label="Plan interactif des lieux" onPointerDown={e=>{
          if(placingLocation&&e.button===0&&!e.shiftKey){placeExisting(e);return;}
          if(view.zoom>1){const scale=svg.current?.getScreenCTM()?.a;if(scale){pan.current={x:e.clientX,y:e.clientY,cx:view.cx,cy:view.cy,scale};svg.current?.setPointerCapture(e.pointerId);}}
        }} onPointerMove={e=>{
          if(pan.current){const p=pan.current;setView(v=>({...v,cx:clamp(p.cx-(e.clientX-p.x)/p.scale,360/v.zoom,720-360/v.zoom),cy:clamp(p.cy-(e.clientY-p.y)/p.scale,240/v.zoom,480-240/v.zoom)}));return;}
          if (!drag.current) return;
          const p=position(e); if(!onIsland(p.x,p.y)) return;
          update({...plan,nodes:plan.nodes.map(n=>n.id===drag.current?{...n,...p}:n)});
        }} onPointerUp={()=>{drag.current=null;pan.current=null;}} onPointerCancel={()=>{drag.current=null;pan.current=null;}} onContextMenu={e=>e.preventDefault()}>
          <defs><pattern id="eddy-grid" width="36" height="24" patternUnits="userSpaceOnUse"><path d="M36 0H0V24" fill="none" stroke="#35515b" strokeWidth="1"/></pattern></defs>
          <rect width="720" height="480" fill="#102b37"/><rect width="720" height="480" fill="url(#eddy-grid)"/>
          <ellipse cx="367" cy="230.4" rx="345.6" ry="192" fill="#254f48" stroke="#709f90"/>
          {Array.from({length:6},(_,i)=><ellipse key={i} cx="374" cy="106" rx={15+i*19} ry={10+i*12} fill="none" stroke="#8eb4a3" opacity=".35"/>)}
          {paths.map(e=><polyline key={e.from+":"+e.to} points={e.points.map(p=>pair(flat(p))).join(" ")} fill="none" stroke={e.suggested?"#8bc9e5":"#eac77c"} strokeDasharray={e.suggested?"5 5":undefined} strokeWidth="2" vectorEffect="non-scaling-stroke"/>)}
          {plan.nodes.map(n=>{const p=flat(n);return <g key={n.id} role="button" tabIndex={0} aria-label={n.label} className={"eddy-point"+(selected===n.id||pending===n.id?" eddy-point-selected":"")+(allLabels?" eddy-show-name":"")} transform={`translate(${p.x} ${p.y}) scale(${markerScale})`} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(n.id);}}}
            onPointerDown={e=>{if(placingLocation||e.button!==0||e.shiftKey)return;e.stopPropagation();choose(n.id);if(mode==="move"){drag.current=n.id;svg.current?.setPointerCapture(e.pointerId);}}}
            style={{cursor:mode==="move"?"grab":"pointer"}}>
            <title>{n.label}</title><circle r="10" fill="transparent" className="eddy-point-hit"/>
            <circle r={selected===n.id||pending===n.id?6:4.5} className="eddy-point-dot" fill={selected===n.id||pending===n.id?"#ffd47d":n.suggested?"#8bc9e5":"#71d8c6"} stroke="#10232b" strokeWidth="1.5" pointerEvents="none"/>
            {available.some(v=>v.parent===n.id) && <text className="eddy-point-name" x="-7" y="17" fontSize="10" fill="#ffdf91">+{available.filter(v=>v.parent===n.id).length}</text>}
            <text className="eddy-point-name" x="9" y="-7" fill="#fff1d2" fontSize="12" paintOrder="stroke" stroke="#10232b" strokeWidth="3">{n.label}</text>
          </g>})}
        </svg>
        {expanded&&linksOpen&&node&&<section className="eddy-links-panel" aria-label="Raccords du lieu sélectionné"><div><strong>{node.label}</strong><button onClick={()=>setLinksOpen(false)} aria-label="Fermer les raccords">×</button></div>{related.length?related.map(e=><p key={e.from+":"+e.to}>{plan.nodes.find(n=>n.id===(e.from===node.id?e.to:e.from))?.label} {e.suggested?<button onClick={()=>confirmEdge(e)}>Confirmer le raccord</button>:<small>Confirmé</small>}</p>):<p>Aucun raccord.</p>}</section>}
      </section>
      <section className="eddy-relief-section"><h2>Maquette du relief</h2>
        <EddyRelief plan={plan} paths={paths} selected={selected}/>
        <p>Fais tourner la maquette et utilise le zoom pour examiner les jonctions.</p>
        <small>Relief illustratif simulé. Les pentes ne sont pas issues d’un relevé de l’île.</small>
      </section>
    </div>
    <section id="eddy-inventory" className={"eddy-inventory"+(inventoryOpen?" eddy-inventory-open":"")}>
      <h2>Les étapes existantes à placer ({available.length})</h2>
      <p>Les lieux et étapes du sentier sont ici en attente de placement : clique sur un nom puis sur la carte. Cela conserve les positions et liaisons déjà enregistrées. Un badge + indique des étapes associées au secteur, sans imposer de passage.</p>
      <label>Rechercher un lieu <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Forêt, petit port, plateau, mangrove…"/></label>
      <div className="eddy-inventory-list">
        {available.filter(n=>n.label.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr"))).map(n=>
          <button key={n.id} aria-pressed={placing===n.id} onClick={()=>selectToPlace(n.id)}>
            {n.label}{n.parent ? " · "+(plan.nodes.find(p=>p.id===n.parent)?.label ?? n.parent) : " · à situer"}{n.note && <small>{n.note}</small>}
          </button>)}
      </div>
    </section>
    </div>}
    {scope==="island" && <aside aria-live="polite">
      <p>Metaverse Creator · {connectionMessage || "Connexion à la demande. Le plan sera transmis au service."}</p>
      <p>{mode==="connect"?(pending?"Choisis le second lieu.":"Choisis le premier lieu à relier."):"Glisse un lieu sur le plan pour recalculer les chemins."} {notice}</p>
      {node && <><strong>{node.label}</strong> · {node.x.toFixed(1)} / {node.y.toFixed(1)}
        {node.suggested && <button onClick={()=>update({...plan,nodes:plan.nodes.map(n=>n.id===node.id?{...n,suggested:false}:n)})}>Confirmer ce repère</button>}
        <p>Position {(["x","y"] as const).map(axis=><label key={axis}> {axis.toUpperCase()} <input type="number" min="0" max="100" step="1" value={Math.round(node[axis])} onChange={e=>{const n={...node,[axis]:Number(e.target.value)}; if(onIsland(n.x,n.y))update({...plan,nodes:plan.nodes.map(v=>v.id===n.id?n:v)});}}/> </label>)}</p>
        {available.filter(v=>v.parent===node.id).map(v=><button key={v.id} onClick={()=>selectToPlace(v.id)}>Placer {v.label}</button>)}
        {!["port","rotas","max","ludmila","sator","institute","fournaise","reboot","observatoire"].includes(node.id) && <button onClick={()=>{update({...plan,nodes:plan.nodes.filter(v=>v.id!==node.id),edges:plan.edges.filter(e=>e.from!==node.id&&e.to!==node.id)});setSelected(null);}}>Retirer ce lieu du plan</button>}
        <div>{plan.edges.filter(e=>e.from===node.id||e.to===node.id).map(e=><span key={e.from+":"+e.to}>{e.suggested && <button onClick={()=>confirmEdge(e)}>Confirmer le raccord</button>} <button onClick={()=>update({...plan,edges:plan.edges.filter(v=>v!==e)})}>Retirer la liaison avec {plan.nodes.find(n=>n.id===(e.from===node.id?e.to:e.from))?.label}</button></span>)}</div></>}
    </aside>}
    <footer>Plan expérimental local · aucun changement automatique des parcours publics.</footer>
  </main>;
}

