import VisitorDialogue from "./VisitorDialogue";
import { reviewedLayers } from "./max-liberty/reviewed-layers";
import { maxLibertyFront } from "./max-liberty/front-scene";
import SherlockCaption from "./SherlockCaption";
import BeachRadio from "./max-liberty/BeachRadio";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import "@/styles/max-liberty.css";
import "@/styles/blacklace-living-layers.css";
import { setCocktailPerception, useCocktailPerception } from "./cocktail-perception";
import { CocktailMotif } from "./CocktailMotif";
import { cocktailStyle, type CocktailVision } from "./cocktail-visions";
import { CocktailFlow } from "./CocktailFlow";
import { makeNikolasScreen, type MusicBands } from "./max-liberty/nikolas-screen";
import { installFaceParallax } from "../../port/face-parallax.js";

type Props = { onBack: () => void };
type Cocktail = { name: string; note: string; story: string; vision: CocktailVision; clue: string };
const drinks: Cocktail[] = [
  { name: "La Violette de Feuch", note: "Gin, fraise, citron, Curaçao bleu et Ginger Beer", story: "Le cocktail de la Fée Belette.", vision: "violette", clue: "Une lueur de la Belette traverse les fleurs." },
  { name: "Le Moscomiul", note: "Vermouth blanc, fruit du dragon, citron vert et kombucha", story: "L'élixir cosmique servi dans une tasse de cuivre.", vision: "cosmique", clue: "Une transmission brouillée de Marty murmure : « Mes petites boules à facettes ! »" },
  { name: "La Fée Belette Kombuchée", note: "Gin fraise, fraise, citron et kombucha citron", story: "Une création pétillante inspirée de la Belette.", vision: "floraison", clue: "Des souvenirs semblent flotter dans les bulles." },
  { name: "Le Strawberry Feuch", note: "Gin fraise, jus de fraise, Monster Fraise et kombucha citron", story: "Une recette historiquement dégustée, aux proportions non documentées.", vision: "feuch", clue: "Les néons composent un rythme qui n'existait pas." },
  { name: "Le Reboot", note: "Recette fictionnelle du Max Liberty", story: "Une préparation mystérieuse du roman, sans dosage réel.", vision: "reboot", clue: "SATOR · AREPO · TENET · OPERA · ROTAS" },
];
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
  const [selected, setSelected] = useState(1);
  const effect = useCocktailPerception();
  const activeDrink = drinks.find(drink => drink.vision === effect?.vision);
  const [scene, setScene] = useState<"bar" | "plage">("bar");
  const [radioOpen, setRadioOpen] = useState(false);
  const [radioPower, setRadioPower] = useState(false);
  const [audioStage, setAudioStage] = useState<{ holdAmbience(): () => void } | null>(null);
  useEffect(() => radioPower ? audioStage?.holdAmbience() : undefined, [radioPower, audioStage]);
  const [missing, setMissing] = useState(false);
  const [intensity, setIntensity] = useState<"normal" | "soft" | "off">(effect?.intensity ?? "normal");
  const faceButton = useRef<HTMLButtonElement>(null);
  const world = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLCanvasElement>(null);
  const lastMusicWrite = useRef(-Infinity);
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
  useEffect(()=>{let alive=true;let stage:{destroy():void;holdAmbience():()=>void}|undefined;const url=import.meta.env.BASE_URL+"aloisia-stage.js";void import(/* @vite-ignore */ url).then(m=>{if(alive&&world.current){stage=m.mountAloisiaStage(world.current,"max",{gestureRoot:world.current.parentElement||world.current,onMusicFrame:(sample:MusicBands|undefined,timestamp:number,reduced:boolean)=>{
    paintScreen.current?.(sample,timestamp,reduced);
    if (timestamp-lastMusicWrite.current < 80) return;
    lastMusicWrite.current = timestamp;
    const bass = !reduced && Number.isFinite(sample?.bass) ? Math.min(1, Math.max(0, sample!.bass)) : 0;
    world.current?.style.setProperty("--bl-bass", String(Math.sqrt(bass)));
  }});if(stage)setAudioStage(stage);}}).catch(console.warn);return()=>{alive=false;stage?.destroy();};},[]);
  useEffect(()=>{
    if(!faceButton.current)return;
    const controller=installFaceParallax({button:faceButton.current,vendorBase:new URL(import.meta.env.BASE_URL+"vendor/mediapipe/",location.origin).href,onMove:move});
    detectedFace.current = controller;
    return ()=>{detectedFace.current=undefined;controller.destroy();};
  },[]);
  const stopEffect = () => setCocktailPerception("off");

  function sip(index: number) {
    setSelected(index);
    setCocktailPerception(intensity, undefined, drinks[index].vision);
    setDialogueLine(2);
    setTablet(false);
  }
  const dialogue = [
    "Bienvenue au Max Liberty ! Installe-toi, la mer est à toi.",
    "Touche la tablette. Les verres vont apparaître sur le comptoir.",
    activeDrink?.clue ?? "Choisis ton verre. Certaines recettes sont plus anciennes que les souvenirs.",
  ];
  useEffect(() => {
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = old; };
  }, []);

  const perception = effect?.intensity ?? "off";
  const layer = (file: string) => `${import.meta.env.BASE_URL}assets/living-layers/${file}.svg?v=glow-2`;
  return <section ref={visit} className={`max-visit max-clean ${tablet || talk ? "max-panel-open" : ""}`} role="dialog" aria-modal="true" aria-label="Visite du Max Liberty"
    onPointerDown={(event) => {
      if (event.pointerType === "mouse" || drag.current || (event.target as Element).closest("a, button, select, [data-interacting]")) return;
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
    <div ref={world} className={`max-world max-world--${scene}`} data-cocktail-flow={perception} data-cocktail-vision={effect?.vision}
      style={cocktailStyle(effect?.vision, perception)} aria-hidden="true">
      <CocktailFlow id="max-cocktail-flow" normal={perception === "normal"} vision={effect?.vision}/>
      <div className="max-backdrop" />
      {!missing && <div className="max-set">
        <img key={scene} className="max-master" src={asset(scene === "bar" ? maxLibertyFront.master : "bar-plage.webp")}
          alt="" onError={() => setMissing(true)} />
        {scene === "plage" && intensity !== "off" && <img className="bl-beach-life" src={layer("beach-life")} data-perception={perception} alt="" draggable={false}/>}
        {scene === "bar" && planes.flatMap(([file, depth]) => {
          const motion = { "--max-plane-depth": `${depth}px` } as CSSProperties;
          const name = file === "01_plage_horizon.webp" ? "bar-horizon" :
            file === "04_table_premier_plan.webp" ? "bar-wood" : null;
          return [
            <img key={file} className="max-plane" src={asset(file)} alt="" onError={()=>setPlanes(BAR_PLANES)} style={motion}/>,
            ...(name && intensity !== "off" ? [<img key={name} className={`bl-overlay-plane ${name === "bar-horizon" ? "bl-sea-life" : "bl-wood-life"}`}
              src={layer(name)} data-perception={perception} alt="" draggable={false} style={motion}/>] : []),
          ];
        })}
        {scene === "bar" && <div className="max-screen-registration">
          <div className="max-screen-frame"><canvas ref={screen} className="max-nikolas-screen" width={176} height={108} /></div>
        </div>}
      </div>}
      <div className="max-vignette" />
      {!missing && <CocktailMotif vision={effect?.vision} />}
      <div className="max-floating-title">MAX LIBERTY</div>
    </div>
    <header className="max-header" hidden>
      <button onClick={onBack}>← HoloMap</button><a href={`${import.meta.env.BASE_URL}port/`}>← Port</a>
      <div><small>BLACKLACE ISLAND · BAR DE PLAGE</small><h2>MAX LIBERTY</h2></div>
    </header>
    <button ref={faceButton} className="max-face-local" type="button" aria-pressed="false" title="Activer le suivi du visage">◎ Visage</button>
    <button className="max-full-icon" aria-label={full?"Quitter le plein écran":"Plein écran"} onClick={()=>{if(document.fullscreenElement){sessionStorage.setItem("blacklace-fullscreen","off");void document.exitFullscreen().catch(()=>{});}else{sessionStorage.setItem("blacklace-fullscreen","on");void document.documentElement.requestFullscreen?.().catch(()=>{});}}}>⛶</button>
    <a className="max-map-marker" href={`${import.meta.env.BASE_URL}rotas/`}>Rotas ↖</a>
    <a href={`${import.meta.env.BASE_URL}port/`} style={{position:"absolute",left:"5%",bottom:"18%",zIndex:12,color:"#ffe9b7",font:"700 18px Georgia",textShadow:"0 2px 6px #000",padding:"12px"}}>↙ Port de Porsa Rotas</a>
    <a className="max-coast-marker" href={`${import.meta.env.BASE_URL}coastal-walk/`}>Sentier côtier ↗</a>
    <button type="button" className="max-scene-switch max-beach-marker" hidden={tablet || talk}
      onClick={() => { setRadioOpen(false); setRadioPower(false); setScene(value => value === "bar" ? "plage" : "bar"); setMissing(false); }}>
      {scene === "bar" ? "Bar côté plage →" : "← Retour au comptoir"}
    </button>
    {scene === "plage" && <BeachRadio open={radioOpen} powered={radioPower} controlsHidden={tablet || talk}
      onOpen={() => { setRadioPower(true); setRadioOpen(true); }} onHide={() => setRadioOpen(false)}
      onPower={() => { setRadioPower(!radioPower); setRadioOpen(!radioPower); }} />}
    {scene === "bar" && !tablet && !talk && <a className="max-nikolas-marker" href="https://open.spotify.com/playlist/2zNtREkDcJEpTsWNHvkmfG" target="_blank" rel="noopener noreferrer" aria-label="Nikolas — écouter la playlist Blacklace sur Spotify">♫ Nikolas · DJ set ↗</a>}
    <button className="max-talk-marker" onClick={()=>{setTalk(v=>!v);setTablet(false);}}>Max</button>
    <div className="max-counter-stage">
      <button className="max-tablet-hotspot" aria-expanded={tablet} onClick={() => { setTablet(value => !value); setTalk(false); setDialogueLine(1); }}>
        <span aria-hidden="true">▤</span> {tablet ? "Fermer ✕" : "Cocktails"}
      </button>
      {effect && !tablet && <button type="button" className="bl-stop-cocktail" onClick={stopEffect}>Stop effet</button>}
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
    <div className="max-bottom max-bottom--immersive" hidden={!talk}>
      <div className="max-host max-dialogue bl-dialogue-dock" aria-live="polite">
        <button onClick={()=>setTalk(false)} aria-label="Fermer le dialogue">✕</button>
        <strong className="bl-dialogue-heading">MAX · Barman du Max Liberty</strong>
        <div className="bl-dialogue-body">
          <p>{dialogue[dialogueLine]}</p>
          <div className="max-dialogue-actions">
            {dialogueLine < 2 && <button onClick={() => setDialogueLine(value => value + 1)}>Continuer →</button>}
            <button onClick={() => { setTablet(true); setTalk(false); setDialogueLine(1); }}>Voir les cocktails</button>
          </div>
        </div>
        {talk&&<VisitorDialogue character="max" place="max"/>}
      </div>
      <div className="max-compact-tools" hidden>
        <a href={`${import.meta.env.BASE_URL}coastal-walk/`}>Sentier côtier →</a>
        <label>Effets <select value={intensity} onChange={e => { const next = e.target.value as typeof intensity; setIntensity(next); if (effect) setCocktailPerception(next, effect.until, effect.vision); }}>
          <option value="normal">Normaux</option><option value="soft">Doux</option><option value="off">Sans effets</option>
        </select></label>
      </div>
    </div>
  </section>;
}

