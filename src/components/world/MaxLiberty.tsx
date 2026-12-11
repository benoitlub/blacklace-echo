import { reviewedLayers } from "./max-liberty/reviewed-layers";
import { maxLibertyFront } from "./max-liberty/front-scene";
import SherlockCaption from "./SherlockCaption";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import "@/styles/max-liberty.css";
import { makeNikolasScreen, type MusicBands } from "./max-liberty/nikolas-screen";
import { installFaceParallax } from "../../port/face-parallax.js";

type Props = { onBack: () => void };
type Cocktail = { name: string; note: string; story: string; vision: string; clue: string };
const drinks: Cocktail[] = [
  { name: "La Violette de Feuch", note: "Gin, fraise, citron, Curaçao bleu et Ginger Beer", story: "Le cocktail de la Fée Belette.", vision: "violette", clue: "Une lueur de la Belette traverse les fleurs." },
  { name: "Le Moscomiul", note: "Vermouth blanc, fruit du dragon, citron vert et kombucha", story: "L'élixir cosmique servi dans une tasse de cuivre.", vision: "cosmique", clue: "Une transmission brouillée de Marty murmure : « Mes petites boules à facettes ! »" },
  { name: "La Fée Belette Kombuchée", note: "Gin fraise, fraise, citron et kombucha citron", story: "Une création pétillante inspirée de la Belette.", vision: "floraison", clue: "Des souvenirs semblent flotter dans les bulles." },
  { name: "Le Strawberry Feuch", note: "Gin fraise, jus de fraise, Monster Fraise et kombucha citron", story: "Une recette historiquement dégustée, aux proportions non documentées.", vision: "feuch", clue: "Les néons composent un rythme qui n'existait pas." },
  { name: "Le Reboot", note: "Recette fictionnelle du Max Liberty", story: "Une préparation mystérieuse du roman, sans dosage réel.", vision: "reboot", clue: "SATOR · AREPO · TENET · OPERA · ROTAS" },
];
const DURATION = 25000;
const BAR_PLANES = maxLibertyFront.layers.map(({file,depth}) => [file,depth] as const);
const asset = (file: string) => `${import.meta.env.BASE_URL}assets/rotas/max-liberty/${file}`;

export default function MaxLiberty({ onBack }: Props) {
  const [planes,setPlanes]=useState<readonly (readonly [string,number])[]>(BAR_PLANES);
  useEffect(()=>{const controller=new AbortController();void fetch(import.meta.env.BASE_URL+"metaverse/hybrid-review.json",{signal:controller.signal}).then(r=>r.ok?r.json():null).then(value=>{const next=reviewedLayers(value);if(next&&!controller.signal.aborted)setPlanes(next);}).catch(()=>{});return()=>controller.abort();},[]);
  const [tablet, setTablet] = useState(false);
  const [talk, setTalk] = useState(false);
  const [full, setFull] = useState(false);
  const visit = useRef<HTMLElement>(null);
  useEffect(()=>{const sync=()=>setFull(Boolean(document.fullscreenElement));const restore=()=>{if(window.parent===window&&sessionStorage.getItem('blacklace-fullscreen')==='on'&&!document.fullscreenElement)void document.documentElement.requestFullscreen?.().catch(()=>{});};document.addEventListener('pointerdown',restore,{once:true});document.addEventListener("fullscreenchange",sync);sync();return ()=>{document.removeEventListener("fullscreenchange",sync);document.removeEventListener("pointerdown",restore);};},[]);
  const [dialogueLine, setDialogueLine] = useState(0);
  const [message,setMessage]=useState("");
  const [chat,setChat]=useState<{speaker:string;text:string}[]>([]);
  const chatLog=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(chatLog.current)chatLog.current.scrollTop=chatLog.current.scrollHeight;},[chat,talk]);
  const [selected, setSelected] = useState(1);
  const [lastVision, setLastVision] = useState(drinks[1].vision);
  const [active, setActive] = useState<number | null>(null);
  const [scene, setScene] = useState<"bar" | "plage">("bar");
  const [missing, setMissing] = useState(false);
  const [intensity, setIntensity] = useState<"normal" | "soft" | "off">("normal");
  const faceButton = useRef<HTMLButtonElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);
  const paintScreen = useRef<ReturnType<typeof makeNikolasScreen>>(null);
  useEffect(()=>{
    paintScreen.current=screen.current ? makeNikolasScreen(screen.current) : null;
    return()=>{paintScreen.current=null;};
  },[scene,missing]);
  const detectedFace = useRef<ReturnType<typeof installFaceParallax>>();
  const drag = useRef<{ id: number; x: number; y: number }>();
  function move(x: number, y: number) {
    world.current?.style.setProperty("--max-look-x", String(Math.max(-1, Math.min(1, x))));
    world.current?.style.setProperty("--max-look-y", String(Math.max(-1, Math.min(1, y))));
  }
  function pointerMove(event: PointerEvent<HTMLElement>) {
    if (detectedFace.current?.active) return;
    if (event.pointerType === "mouse") {
      const bounds = event.currentTarget.getBoundingClientRect();
      move((event.clientX - bounds.left) / bounds.width * 2 - 1, (event.clientY - bounds.top) / bounds.height * 2 - 1);
    } else if (drag.current?.id === event.pointerId) {
      move((event.clientX - drag.current.x) / 140, (event.clientY - drag.current.y) / 140);
    }
  }
  useEffect(()=>{let alive=true;let encounters:{destroy():void}|undefined;const base=new URL(import.meta.env.BASE_URL,location.origin);const url=new URL("resident-encounters.js",base).href;void import(/* @vite-ignore */ url).then(m=>{if(alive&&world.current)encounters=m.mountResidentEncounters(world.current,{place:"max",url:import.meta.env.VITE_SHERLOCK_PUBLIC_FEED_URL,base});}).catch(console.warn);return()=>{alive=false;encounters?.destroy();};},[]);
  useEffect(()=>{let alive=true;let stage:{destroy():void}|undefined;const url=import.meta.env.BASE_URL+"aloisia-stage.js";void import(/* @vite-ignore */ url).then(m=>{if(alive&&world.current)stage=m.mountAloisiaStage(world.current,"max",{gestureRoot:world.current.parentElement||world.current,onMusicFrame:(sample:MusicBands|undefined,timestamp:number,reduced:boolean)=>paintScreen.current?.(sample,timestamp,reduced)});}).catch(console.warn);return()=>{alive=false;stage?.destroy();};},[]);
  useEffect(()=>{
    if(!faceButton.current)return;
    const controller=installFaceParallax({button:faceButton.current,vendorBase:new URL(import.meta.env.BASE_URL+"vendor/mediapipe/",location.origin).href,onMove:move});
    detectedFace.current = controller;
    return ()=>{detectedFace.current=undefined;controller.destroy();};
  },[]);
  const stopEffect = () => setActive(null);

  useEffect(() => {
    if (active === null) return;
    const timer = window.setTimeout(stopEffect, DURATION);
    return () => window.clearTimeout(timer);
  }, [active]);

  function sip(index: number) {
    setSelected(index);
    setLastVision(drinks[index].vision);
    setActive(index);
    setDialogueLine(2);
    setTablet(false);
  }
  const dialogue = [
    "Bienvenue au Max Liberty ! Installe-toi, la mer est à toi.",
    "Touche la tablette. Les verres vont apparaître sur le comptoir.",
    active === null ? "Choisis ton verre. Certaines recettes sont plus anciennes que les souvenirs." : drinks[active].clue,
  ];
  useEffect(() => {
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = old; };
  }, []);

  const showVision = active !== null && intensity !== "off";
  return <section ref={visit} className={`max-visit max-clean ${tablet || talk ? "max-panel-open" : ""}`} role="dialog" aria-modal="true" aria-label="Visite du Max Liberty"
    onPointerDown={(event) => {
      if (event.pointerType === "mouse" || drag.current || (event.target as Element).closest("a, button, select, input, textarea, [data-interacting]")) return;
      drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={pointerMove}
    onLostPointerCapture={(event) => {
      if (drag.current?.id !== event.pointerId) return;
      drag.current = undefined;
      if (!detectedFace.current?.active) move(0, 0);
    }}
    onPointerLeave={() => { if (!detectedFace.current?.active && !drag.current) move(0, 0); }}>
    <SherlockCaption place="max" />
    <div ref={world} className={`max-world max-world--${scene}`} aria-hidden="true">
      <div className="max-backdrop" />
      {!missing && <div className="max-set">
        <img key={scene} className="max-master" src={asset(scene === "bar" ? maxLibertyFront.master : "bar-plage.webp")}
          alt="" onError={() => setMissing(true)} />
        {scene === "bar" && planes.map(([file, depth]) => (
          <img key={file} className="max-plane" src={asset(file)} alt="" onError={()=>setPlanes(BAR_PLANES)}
            style={{ "--max-plane-depth": `${depth}px` } as CSSProperties} />
        ))}
        {scene === "bar" && <div className="max-screen-registration">
          <div className="max-screen-frame"><canvas ref={screen} className="max-nikolas-screen" width={176} height={108} /></div>
        </div>}
      </div>}
      <div className={`max-vision max-vision--${lastVision}`} data-active={showVision} data-intensity={intensity} />
      <div className="max-vignette" />
      <div className="max-floating-title">MAX LIBERTY</div>
    </div>
    <header className="max-header" hidden>
      <button onClick={onBack}>← HoloMap</button><a href={`${import.meta.env.BASE_URL}port/`}>← Port</a>
      <div><small>BLACKLACE ISLAND · BAR DE PLAGE</small><h2>MAX LIBERTY</h2></div>
      <button ref={faceButton} type="button" aria-pressed="false">◎ Visage</button>
    </header>
    <button className="max-full-icon" aria-label={full?"Quitter le plein écran":"Plein écran"} onClick={()=>{if(document.fullscreenElement){sessionStorage.setItem("blacklace-fullscreen","off");void document.exitFullscreen().catch(()=>{});}else{sessionStorage.setItem("blacklace-fullscreen","on");void document.documentElement.requestFullscreen?.().catch(()=>{});}}}>⛶</button>
    <a className="max-map-marker" href={`${import.meta.env.BASE_URL}rotas/`}>Rotas ↖</a>
    <a href={`${import.meta.env.BASE_URL}port/`} style={{position:"absolute",left:"5%",bottom:"18%",zIndex:12,color:"#ffe9b7",font:"700 18px Georgia",textShadow:"0 2px 6px #000",padding:"12px"}}>↙ Port de Porsa Rotas</a>
    <a className="max-coast-marker" href={`${import.meta.env.BASE_URL}coastal-walk/`}>Sentier côtier ↗</a>
    <button className="max-beach-marker" onClick={()=>{setScene(v=>v==="bar"?"plage":"bar");setMissing(false);}}>{scene==="bar"?"Plage":"Comptoir"} ↔</button>
    {!tablet && !talk && <a className="max-nikolas-marker" href="https://open.spotify.com/playlist/2zNtREkDcJEpTsWNHvkmfG" target="_blank" rel="noopener noreferrer" aria-label="Nikolas — écouter la playlist Blacklace sur Spotify">♫ Nikolas · DJ set ↗</a>}
    <button className="max-talk-marker" onClick={()=>{setTalk(v=>!v);setTablet(false);}}>Max</button>
    <div className="max-counter-stage">
      <button className="max-tablet-hotspot" aria-expanded={tablet} onClick={() => { setTablet(value => !value); setTalk(false); setDialogueLine(1); }}>
        <span aria-hidden="true">▤</span> {tablet ? "Fermer ✕" : "Cocktails"}
      </button>
      {tablet && <div className="max-hologram" aria-label="Cocktails holographiques">
        <div className="max-holo-track">
          {drinks.map((drink,i) => <button key={drink.name} className={selected === i ? "max-holo-glass chosen" : "max-holo-glass"} aria-pressed={selected === i} onClick={() => setSelected(i)}>
            <span className={`max-glass max-glass--${drink.vision}`} aria-hidden="true"><span className="max-glass-liquid" /></span>
            <span className="max-glass-name">{drink.name}</span>
          </button>)}
        </div>
        <div className="max-holo-selection">
          <strong>{drinks[selected].name}</strong><span>{drinks[selected].note}</span>
          <button onClick={() => sip(selected)}>🍸 Boire</button>
        </div>
      </div>}
    </div>
    <div className="max-chat-strip" data-vision={showVision?lastVision:"off"} data-intensity={intensity} data-interacting hidden={!talk}>
      <div className="max-chat-log" ref={chatLog} role="log" aria-live="polite" aria-label="Conversation avec Max">
        <p><b>Max · PNJ</b> {dialogue[dialogueLine]}</p>
        {chat.map((line,i)=><p key={i}><b>{line.speaker}</b> {line.text}</p>)}
      </div>
      <form className="max-chat-form" onSubmit={event=>{event.preventDefault();const value=message.trim();if(!value)return;setChat(previous=>[...previous,{speaker:"Vous · local",text:value},{speaker:"Système",text:"Dialogue libre non connecté. Ce message reste sur cet appareil."}].slice(-20));setMessage("");}}>
        <input aria-label="Votre message" placeholder="Écrire un message…" maxLength={400} value={message} onChange={event=>setMessage(event.target.value)} />
        <button type="submit" disabled={!message.trim()} aria-label="Envoyer localement">➤</button><button type="button" onClick={()=>setTalk(false)} aria-label="Fermer la conversation">×</button>
      </form>
      <div className="max-chat-actions"><span>Dialogue local · IA non connectée</span>{dialogueLine<2&&<button onClick={()=>setDialogueLine(v=>v+1)}>Continuer</button>}<button onClick={()=>{setTablet(true);setTalk(false);setDialogueLine(1);}}>Cocktails</button></div>
    </div>
    <div className="max-bottom max-bottom--immersive" hidden>
      <div className="max-host max-dialogue" aria-live="polite">
        <div className="max-dialogue-portrait" aria-hidden="true">🍹</div>
        <div><button onClick={()=>setTalk(false)} aria-label="Fermer le dialogue">✕</button><strong>MAX · Barman du Max Liberty</strong><p>{dialogue[dialogueLine]}</p>
          <div className="max-dialogue-actions">
            {dialogueLine < 2 && <button onClick={() => setDialogueLine(value => value + 1)}>Continuer →</button>}
            <button onClick={() => { setTablet(true); setTalk(false); setDialogueLine(1); }}>Voir les cocktails</button>
          </div>
        </div>
      </div>
      <div className="max-compact-tools" hidden>
        <a href={`${import.meta.env.BASE_URL}coastal-walk/`}>Sentier côtier →</a>
        <button onClick={() => { setScene(value => value === "bar" ? "plage" : "bar"); setMissing(false); }}>↔ {scene === "bar" ? "Plage" : "Comptoir"}</button>
        {active !== null && <button onClick={stopEffect}>✕ Stop effet</button>}
        <label>Effets <select value={intensity} onChange={e => setIntensity(e.target.value as "normal" | "soft" | "off")}>
          <option value="normal">Normaux</option><option value="soft">Doux</option><option value="off">Sans effets</option>
        </select></label>
      </div>
    </div>
  </section>;
}
