import { assembleWithMetaverse, type Assembly } from "@/blacklace/eddy-client";
import { metaverseCandidate } from "@/blacklace/eddy-metaverse";
import { EDITOR_LOCATIONS } from "@/blacklace/eddy-locations";
import EddyRelief from "@/components/world/EddyRelief";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ISLAND_LOCATIONS, ISLAND_ROUTES } from "@/blacklace/island-geography";
import { clamp, onIsland, routeBetween, validPlan, type Plan, type Point } from "@/blacklace/eddy-geometry";
import "./eddy-office.css";

function initialPlan(): Plan {
  return { version: 1, nodes: ISLAND_LOCATIONS.map(({id,label,x,y}) => ({id,label,x,y})),
    edges: ISLAND_ROUTES.map(({from,to}) => ({from,to})) };
}
const storageKey = "blacklace-eddy-plan-v1";
function loadPlan(): Plan {
  try { const p: unknown = JSON.parse(localStorage.getItem(storageKey) || "null"); if (validPlan(p)) return p; } catch { /* use initial plan */ }
  return initialPlan();
}
const flat = (p: Point) => ({x: p.x*7.2, y: p.y*4.8});
const pair = (p: Point) => p.x + "," + p.y;

export default function EddyOffice() {
  const [plan,setPlan] = useState<Plan>(loadPlan);
  const [mode,setMode] = useState<"move"|"connect">("move");
  const [placing,setPlacing] = useState<string|null>(null);
  const [search,setSearch] = useState("");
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
    try { if(f.size>1000000) throw Error(); const p: unknown=JSON.parse(await f.text()); if(!validPlan(p)) throw Error(); update(p); setSelected(null); setPending(null); setNotice("Plan importé."); }
    catch { setNotice("Fichier de plan invalide."); }
  }
  const node=plan.nodes.find(n=>n.id===selected);
  return <main className="eddy-office">
    <header><div><small>BLACKLACE · BUREAU D’ARCHITECTURE</small><h1>La table d’Eddy fils</h1></div>
      <Link to="/map">Retour à HoloMap</Link></header>
    <p>Dispose les lieux, relie-les et observe les chemins proposés sur le relief.</p>
    <div className="eddy-tools">
      <button aria-pressed={mode==="move"} onClick={()=>{setMode("move");setPending(null);}}>Déplacer</button>
      <button aria-pressed={mode==="connect"} onClick={()=>{setMode("connect");setPending(null);}}>Relier</button>
      <button onClick={addNode}>Ajouter un lieu</button>
      <button onClick={()=>exportPlan()}>Exporter JSON</button>
      <button onClick={()=>exportPlan(true)}>Candidat Metaverse</button>
      <button disabled={connection==="loading" || !plan.nodes.length} onClick={()=>void connectMetaverse()}>{connection==="loading"?"Connexion…":"Assembler avec Metaverse"}</button>
      {assembly && <button onClick={downloadAssembly}>Exporter la réponse</button>}
      <button onClick={()=>file.current?.click()}>Importer</button>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={e=>{void importPlan(e.target.files?.[0]);e.target.value="";}}/>
      <button onClick={()=>{if(window.confirm("Restaurer le plan initial ?")){update(initialPlan());setSelected(null);setPending(null);setNotice("Plan restauré.");}}}>Restaurer</button>
    </div>
    <div className="eddy-grid">
      <section><h2>Plan de travail</h2>
        <svg ref={svg} viewBox="0 0 720 480" aria-label="Plan interactif des lieux" onPointerDown={placeExisting} onPointerMove={e=>{
          if (!drag.current) return;
          const p=position(e); if(!onIsland(p.x,p.y)) return;
          update({...plan,nodes:plan.nodes.map(n=>n.id===drag.current?{...n,...p}:n)});
        }} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
          <defs><pattern id="eddy-grid" width="36" height="24" patternUnits="userSpaceOnUse"><path d="M36 0H0V24" fill="none" stroke="#35515b" strokeWidth="1"/></pattern></defs>
          <rect width="720" height="480" fill="#102b37"/><rect width="720" height="480" fill="url(#eddy-grid)"/>
          <ellipse cx="367" cy="230.4" rx="345.6" ry="192" fill="#254f48" stroke="#709f90"/>
          {Array.from({length:6},(_,i)=><ellipse key={i} cx="374" cy="106" rx={15+i*19} ry={10+i*12} fill="none" stroke="#8eb4a3" opacity=".35"/>)}
          {paths.map(e=><polyline key={e.from+":"+e.to} points={e.points.map(p=>pair(flat(p))).join(" ")} fill="none" stroke="#eac77c" strokeWidth="2.5"/>)}
          {plan.nodes.map(n=>{const p=flat(n);return <g key={n.id} role="button" tabIndex={0} aria-label={n.label} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(n.id);}}}
            onPointerDown={e=>{if(placingLocation)return;e.stopPropagation();choose(n.id);if(mode==="move"){drag.current=n.id;svg.current?.setPointerCapture(e.pointerId);}}}
            style={{cursor:mode==="move"?"grab":"pointer"}}>
            <circle cx={p.x} cy={p.y} r="11" fill={selected===n.id||pending===n.id?"#ffd47d":"#71d8c6"} stroke="#10232b" strokeWidth="3"/>
            {available.some(v=>v.parent===n.id) && <text x={p.x-12} y={p.y+23} fontSize="12" fill="#ffdf91">+{available.filter(v=>v.parent===n.id).length}</text>}
            <text x={p.x+14} y={p.y-9} fill="#fff1d2" fontSize="12" paintOrder="stroke" stroke="#10232b" strokeWidth="3">{n.label}</text>
          </g>})}
        </svg>
      </section>
      <section><h2>Maquette du relief</h2>
        <EddyRelief plan={plan} paths={paths} selected={selected}/>
        <p>Fais tourner la maquette et utilise le zoom pour examiner les jonctions.</p>
        <small>Relief illustratif simulé. Les pentes ne sont pas issues d’un relevé de l’île.</small>
      </section>
    </div>
    <section className="eddy-inventory">
      <h2>Les étapes existantes à placer ({available.length})</h2>
      <p>Les lieux et étapes du sentier sont ici en attente de placement : clique sur un nom puis sur la carte. Cela conserve les positions et liaisons déjà enregistrées. Un badge + indique des étapes associées au secteur, sans imposer de passage.</p>
      <label>Rechercher un lieu <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Forêt, petit port, plateau, mangrove…"/></label>
      {placingLocation && <p role="status">Clique sur la carte pour placer {placingLocation.label}. <button onClick={()=>setPlacing(null)}>Annuler</button></p>}
      <div className="eddy-inventory-list">
        {available.filter(n=>n.label.toLocaleLowerCase("fr").includes(search.toLocaleLowerCase("fr"))).map(n=>
          <button key={n.id} aria-pressed={placing===n.id} onClick={()=>{setPlacing(n.id);setMode("move");setPending(null);}}>
            {n.label}{n.parent ? " · "+(plan.nodes.find(p=>p.id===n.parent)?.label ?? n.parent) : " · à situer"}{n.note && <small>{n.note}</small>}
          </button>)}
      </div>
    </section>
    <aside aria-live="polite">
      <p>Metaverse Creator · {connectionMessage || "Connexion à la demande. Le plan sera transmis au service."}</p>
      <p>{mode==="connect"?(pending?"Choisis le second lieu.":"Choisis le premier lieu à relier."):"Glisse un lieu sur le plan pour recalculer les chemins."} {notice}</p>
      {node && <><strong>{node.label}</strong> · {node.x.toFixed(1)} / {node.y.toFixed(1)}
        <p>Position {(["x","y"] as const).map(axis=><label key={axis}> {axis.toUpperCase()} <input type="number" min="0" max="100" step="1" value={Math.round(node[axis])} onChange={e=>{const n={...node,[axis]:Number(e.target.value)}; if(onIsland(n.x,n.y))update({...plan,nodes:plan.nodes.map(v=>v.id===n.id?n:v)});}}/> </label>)}</p>
        {available.filter(v=>v.parent===node.id).map(v=><button key={v.id} onClick={()=>{setPlacing(v.id);setMode("move");setPending(null);}}>Placer {v.label}</button>)}
        {!["port","rotas","max","ludmila","sator","institute","fournaise","reboot","observatoire"].includes(node.id) && <button onClick={()=>{update({...plan,nodes:plan.nodes.filter(v=>v.id!==node.id),edges:plan.edges.filter(e=>e.from!==node.id&&e.to!==node.id)});setSelected(null);}}>Retirer ce lieu du plan</button>}
        <div>{plan.edges.filter(e=>e.from===node.id||e.to===node.id).map(e=><button key={e.from+":"+e.to} onClick={()=>update({...plan,edges:plan.edges.filter(v=>v!==e)})}>Retirer la liaison avec {plan.nodes.find(n=>n.id===(e.from===node.id?e.to:e.from))?.label}</button>)}</div></>}
    </aside>
    <footer>Plan expérimental local · aucun changement automatique des parcours publics.</footer>
  </main>;
}
