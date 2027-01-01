import SceneDialogue, {type SceneResident} from "./SceneDialogue";
import { reviewedLayers } from "./max-liberty/reviewed-layers";
import { maxLibertyFront } from "./max-liberty/front-scene";
import SherlockCaption from "./SherlockCaption";
import { useEventAnnouncement, posterUrl, EventPosterDialog } from "./EventPoster";
import FrequencyFlyer from "./FrequencyFlyer";
import BeachRadio from "./max-liberty/BeachRadio";
import ChristmasGarland from "./max-liberty/ChristmasGarland";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import "@/styles/max-liberty.css";
import "@/styles/blacklace-living-layers.css";
import { setCocktailPerception, useCocktailPerception } from "./cocktail-perception";
import { cocktailStyle, type CocktailVision } from "./cocktail-visions";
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
const residentPhotos: Record<string,string> = {
  max: "encounters/max.jpg", marty: "encounters/marty.jpg", natasha: "encounters/natasha.png",
};
const portraitFor=(actor:string)=>residentPhotos[actor]?asset(residentPhotos[actor]):undefined;
const clips = {
  preparation: { file:"encounters/max-preparation.webm",label:"Max prépare un cocktail" },
  agrumes: { file:"encounters/cocktail-agrumes.webm",label:"Les agrumes sur le comptoir" },
  lueur: { file:"encounters/cocktail-luminescent.webm",label:"Un verre luminescent" },
} as const;
type MaxClip = keyof typeof clips;

export default function MaxLiberty({ onBack }: Props) {
  const [planes,setPlanes]=useState<readonly (readonly [string,number])[]>(BAR_PLANES);
  useEffect(()=>{const controller=new AbortController();void fetch(import.meta.env.BASE_URL+"metaverse/hybrid-review.json",{signal:controller.signal}).then(r=>r.ok?r.json():null).then(value=>{const next=reviewedLayers(value);if(next&&!controller.signal.aborted)setPlanes(next);}).catch(()=>{});return()=>controller.abort();},[]);
  const [tablet, setTablet] = useState(false);
  const announcement=useEventAnnouncement();
  const [posterOpen,setPosterOpen]=useState(false);
  useEffect(()=>{if(!announcement)setPosterOpen(false);},[announcement]);
  const [sceneSize,setSceneSize]=useState({width:0,height:0});
  const sceneNode=useRef<HTMLDivElement>(null);
  useEffect(()=>{const node=sceneNode.current;if(!node)return;const update=()=>setSceneSize({width:node.clientWidth,height:node.clientHeight});update();const observer=new ResizeObserver(update);observer.observe(node);return()=>observer.disconnect();},[]);
  const [present,setPresent]=useState<SceneResident[]>([]);
  const [dialogueContext,setDialogueContext]=useState<{hour:number;feuch:number}>();
  // Only the authoritative, available residents at this place may speak.
  const maxHere = present.some(row=>row.actor==="max");
  const [clip,setClip]=useState<MaxClip|null>(null);
  const clipClose=useRef<HTMLButtonElement>(null);
  const clipOpener=useRef<HTMLElement|null>(null);
  function openClip(id:MaxClip, opener?:HTMLElement) {
    if(id==="preparation"&&!maxHere)return;
    clipOpener.current=opener??null;
    setTablet(false);setClip(id);
  }
  function closeClip(restore=true) {
    setClip(null);
    if(restore)requestAnimationFrame(()=>{
      if(clipOpener.current?.isConnected)clipOpener.current.focus();
      else visit.current?.querySelector<HTMLButtonElement>(".max-tablet-hotspot")?.focus();
    });
  }
  useEffect(()=>{
    // A lost feed or a move must remove Max's clip immediately, not just his label.
    if(!maxHere)setClip(value=>value==="preparation"?null:value);
  },[maxHere]);
  const [full, setFull] = useState(false);
  const visit = useRef<HTMLElement>(null);
  useEffect(()=>{const sync=()=>setFull(Boolean(document.fullscreenElement));const restore=()=>{if(window.parent===window&&sessionStorage.getItem('blacklace-fullscreen')==='on'&&!document.fullscreenElement)void document.documentElement.requestFullscreen?.().catch(()=>{});};document.addEventListener('pointerdown',restore,{once:true});document.addEventListener("fullscreenchange",sync);sync();return ()=>{document.removeEventListener("fullscreenchange",sync);document.removeEventListener("pointerdown",restore);};},[]);
  const [dialogueLine, setDialogueLine] = useState(0);
  const [selected, setSelected] = useState(1);
  const effect = useCocktailPerception();
  const activeDrink = drinks.find(drink => drink.vision === effect?.vision);
  const [scene, setScene] = useState<"bar" | "plage" | "comptoir">("bar");
  const [encounterActor,setEncounterActor] = useState<string>();
  useEffect(()=>{if(encounterActor&&!present.some(row=>row.actor===encounterActor))setEncounterActor(undefined);},[present,encounterActor]);
  const meetingResidents = scene==="comptoir" ? present.filter(row=>row.actor===encounterActor) : scene==="bar" ? present : [];
  const shownClip = scene!=="plage"&&clip&&(clip!=="preparation"||maxHere)?clip:null;
  useEffect(()=>{if(shownClip)clipClose.current?.focus();},[shownClip]);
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
  useEffect(()=>{let alive=true;let encounters:{destroy():void}|undefined;const base=new URL(import.meta.env.BASE_URL,location.origin);const url=new URL("resident-encounters.js?v=inline-npc-1",base).href;void import(/* @vite-ignore */ url).then(m=>{if(alive&&world.current)encounters=m.mountResidentEncounters(world.current,{place:"max",showMarkers:false,listOnly:true,url:import.meta.env.VITE_SHERLOCK_PUBLIC_FEED_URL,base,onResidents:(rows,context)=>{setDialogueContext(context);setPresent(rows.map(row=>({actor:row.id,name:row.name,activity:row.activityLabel,occupation:row.occupation,encounter:row.encounter})));}});}).catch(console.warn);return()=>{alive=false;encounters?.destroy();};},[]);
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
  const {width:sw,height:sh}=sceneSize;
  const scale=sw>0&&sh>0?(sw<sh||scene==="plage"?Math.max(sw/1672,sh/941):Math.min(sw/1672,sh/941)):0;
  const tabletX=(sw-1672*scale)/2+1672*scale*(scene==="bar"?.864:.80);
  const tabletY=(sh-941*scale)/2+941*scale*(scene==="bar"?.728:.74);
  const tabletStyle={"--tablet-x":sw?`${Math.max(58,Math.min(sw-58,tabletX))}px`:"85%","--tablet-y":sh?`${Math.max(74,Math.min(sh-52,tabletY))}px`:"72%","--tablet-preview":`url(${asset(maxLibertyFront.master)})`} as CSSProperties;
  const layer = (file: string) => `${import.meta.env.BASE_URL}assets/living-layers/${file}.svg?v=glow-2`;
  return <section ref={visit} className={`max-visit max-clean bl-inline-layout ${tablet ? "max-panel-open" : ""}`} role="dialog" aria-modal="true" aria-label="Visite du Max Liberty" data-island-embedded={window.parent!==window?"true":undefined}>
    <div ref={sceneNode} className="bl-inline-scene" data-max-scene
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
      <div className="max-backdrop" />
      {!missing && <div className="max-set">
        <img key={scene} className="max-master" src={asset(scene === "bar" ? maxLibertyFront.master : scene==="comptoir" ? "bar-comptoir-ancien.webp":"bar-plage.webp")}
          alt="" onError={() => setMissing(true)} />
        {scene === "plage" && intensity !== "off" && <img className="bl-beach-life bl-owner-glow" src={asset("bar-plage-owner-glow.webp")} data-vision-motif={effect?.vision} data-perception={perception} alt="" draggable={false}/>}
        {scene === "bar" && planes.flatMap(([file, depth], index) => {
          const motion = { "--max-plane-depth": `${depth}px` } as CSSProperties;
          const name = file === "01_plage_horizon.webp" ? "bar-horizon" :
            file === "04_table_premier_plan.webp" ? "bar-wood" : null;
          const ownerGlow = ["02_structure_bar.webp","03_comptoir_tabourets.webp","04_table_premier_plan.webp","05_vegetation_avant.webp"].includes(file);
          return [
            <img key={file} className="max-plane" src={asset(file)} alt="" onError={()=>setPlanes(BAR_PLANES)} style={motion}/>,
            ...(index===1 ? [<ChristmasGarland key="max-christmas-garland" motion={motion}/>] : []),
            ...(name === "bar-horizon" && intensity !== "off" ? [<img key={name} className="bl-overlay-plane bl-sea-life" src={layer(name)} data-perception={perception} alt="" draggable={false} style={motion}/>] : []),
            ...(ownerGlow && intensity !== "off" ? [<img key={`glow-${file}`} className={`bl-overlay-plane bl-owner-glow ${name === "bar-wood" ? "bl-wood-life" : "bl-fresco-life"}`} src={asset(`owner-glow-${file}`)} data-vision-motif={name === "bar-wood" ? effect?.vision : undefined} data-perception={perception} alt="" draggable={false} style={motion}/>] : []),
          ];
        })}
        {scene === "bar" && <div className="max-screen-registration">
          <div className="max-screen-frame"><canvas ref={screen} className="max-nikolas-screen" width={176} height={108} />{announcement&&posterOpen&&<img className="bl-event-max-screen-art" src={posterUrl(announcement)} alt="" />}</div>
        </div>}
      </div>}
      <div className="max-vignette" />
      <div className="max-floating-title">MAX LIBERTY</div>
    </div>
    <header className="max-header" hidden>
      <button onClick={onBack}>← HoloMap</button><a href={`${import.meta.env.BASE_URL}port/`}>← Port</a>
      <div><small>BLACKLACE ISLAND · BAR DE PLAGE</small><h2>MAX LIBERTY</h2></div>
    </header>
    <button ref={faceButton} className="max-face-local" type="button" aria-pressed="false" title="Activer le suivi du visage">◎ Visage</button>
    <button className="max-full-icon" aria-label={full?"Quitter le plein écran":"Plein écran"} onClick={()=>{if(document.fullscreenElement){sessionStorage.setItem("blacklace-fullscreen","off");void document.exitFullscreen().catch(()=>{});}else{sessionStorage.setItem("blacklace-fullscreen","on");void document.documentElement.requestFullscreen?.().catch(()=>{});}}}>⛶</button>
    <a className="max-map-marker" href={`${import.meta.env.BASE_URL}rotas/`}>Rotas ↖</a>
    <a className="max-port-marker" href={`${import.meta.env.BASE_URL}${new URLSearchParams(location.search).get("from")==="porsa-rotas"?"porsa-rotas/#plage":"port/"}`} >{new URLSearchParams(location.search).get("from")==="porsa-rotas"?"↙ Plage de Porsa":"↙ Port de Porsa Rotas"}</a>
    <a className="max-coast-marker" href={`${import.meta.env.BASE_URL}max-liberty-sortie/`}>Sortir du Max ↗</a>
    <button type="button" className="max-scene-switch max-beach-marker" hidden={tablet}
      onClick={() => { setRadioOpen(false); setRadioPower(false); setClip(null); setScene(value => value === "bar" ? "plage" : "bar"); setEncounterActor(undefined); setMissing(false); }}>
      {scene === "bar" ? "Bar côté plage →" : scene==="comptoir"?"← Retour au bar":"← Retour au comptoir"}
    </button>
    {scene==="bar"&&!tablet&&<button type="button" className="max-scene-switch max-meeting-marker" onClick={()=>{setScene("comptoir");setMissing(false);setEncounterActor(undefined);setClip(null);}}>S’installer au comptoir</button>}
    {scene==="comptoir"&&!tablet&&present.length>0&&<div className="max-meeting-choices" aria-label="Rencontres au comptoir">
      {present.map(row=><button type="button" key={row.actor} onClick={()=>setEncounterActor(row.actor)} aria-pressed={encounterActor===row.actor}>S’asseoir avec {row.name}</button>)}
    </div>}
    {scene === "plage" && <BeachRadio open={radioOpen} powered={radioPower} controlsHidden={tablet}
      onOpen={() => { setRadioPower(true); setRadioOpen(true); }} onHide={() => setRadioOpen(false)}
      onPower={() => { setRadioPower(!radioPower); setRadioOpen(!radioPower); }} />}
    {scene === "bar" && !tablet && <a className="max-nikolas-marker" href="https://open.spotify.com/playlist/2zNtREkDcJEpTsWNHvkmfG" target="_blank" rel="noopener noreferrer" aria-label="Mix enregistré de Nikolas — écouter la playlist Blacklace sur Spotify">♫ Mix de Nikolas ↗</a>}
    {scene==="bar"&&!tablet&&!shownClip&&announcement&&<button type="button" className="bl-event-max-toggle" style={{left:sw?Math.max(68,Math.min(sw-68,(sw-1672*scale)/2+1672*scale*.59)):"59%",top:sh?Math.min(sh-50,(sh-941*scale)/2+941*scale*.425):"43%"}} onClick={()=>setPosterOpen(true)} aria-label={"Voir l’affiche : "+announcement.title} title={announcement.title}>✦ {announcement.title}</button>}
    {scene==="bar"&&!tablet&&!shownClip&&announcement&&posterOpen&&<EventPosterDialog announcement={announcement} onClose={()=>setPosterOpen(false)}/>}
    {scene==="bar"&&!tablet&&!shownClip&&<FrequencyFlyer/>}
    <div className="max-counter-stage" style={tabletStyle}>
      <button className="max-tablet-hotspot" data-tablet-scene={scene} aria-expanded={tablet} onClick={() => { setTablet(value => !value); setDialogueLine(1); }}>
        <span aria-hidden="true">▤</span> {tablet ? "Fermer ✕" : "Cocktails"}
      </button>
      {effect && !tablet && <button type="button" className="bl-stop-cocktail" onClick={stopEffect}>Stop effet</button>}
      {tablet && <div className="max-hologram" aria-label="Cocktails holographiques">
        <div className="max-holo-track">
          {drinks.map((drink,i) => <button key={drink.name} className={selected === i ? "max-holo-glass chosen" : "max-holo-glass"} aria-pressed={selected === i} onClick={() => setSelected(i)}>
            {drink.vision==="cosmique"?<img className="max-real-glass" src={asset("encounters/cocktail-tasse-cuivre.webp")} alt="" draggable={false}/>:<span className={`max-glass max-glass--${drink.vision}`} aria-hidden="true"><span className="max-glass-liquid" /></span>}
            <span className="max-glass-name">{drink.name}</span>
          </button>)}
        </div>
        <div className="max-holo-selection">
          <strong>{drinks[selected].name}</strong><span>{drinks[selected].note}</span>
          <button onClick={() => sip(selected)}>🍸 Boire</button>
        </div>
        <details className="max-original-menu"><summary>Créations du Max Liberty</summary><div><figure><img src={asset("encounters/breuvage-de-feuch-affiche.webp")} alt="Breuvage de Feuch"/></figure><figure><img src={asset("encounters/cocktail-crane.webp")} alt="Cocktail du Max Liberty dans un verre crâne"/></figure></div></details>
        {scene==="bar"&&<div className="max-clip-options" aria-label="Observer le comptoir">
          <button onClick={event=>openClip("agrumes",event.currentTarget)}>Observer les agrumes</button>
          <button onClick={event=>openClip("lueur",event.currentTarget)}>Observer le verre lumineux</button>
        </div>}
      </div>}
    </div>
    {shownClip&&<div className="max-clip-stage" role="region" aria-label={clips[shownClip].label}
      onKeyDown={event=>{if(event.key==="Escape"){event.stopPropagation();closeClip();}}}>
      <video key={shownClip} className="max-encounter-clip" src={asset(clips[shownClip].file)}
        aria-label={clips[shownClip].label} autoPlay muted playsInline preload="none"
        onEnded={()=>closeClip()} onError={()=>closeClip()}/>
      <button ref={clipClose} type="button" className="max-clip-close" onClick={()=>closeClip()} aria-label="Retour au décor">×</button>
    </div>}
    </div>
    {meetingResidents.length>0&&<SceneDialogue key={scene+":"+(encounterActor??"")} place="max" residents={meetingResidents} context={dialogueContext} preferred={encounterActor??"max"} portraitFor={portraitFor}
      greeting={dialogue[dialogueLine]} alwaysActions={<>
      {maxHere&&(scene==="bar"||scene==="comptoir"&&encounterActor==="max")&&<button type="button" onClick={event=>openClip("preparation",event.currentTarget)}>Voir la préparation</button>}
    </>}/>}
  </section>;
}
