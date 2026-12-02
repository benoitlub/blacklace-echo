import SherlockCaption from "./SherlockCaption";
import { useEffect, useRef, useState } from "react";
import "@/styles/max-liberty.css";
import { installFaceParallax } from "../../port/face-parallax.js";

type Props = { onBack: () => void };
type Cocktail = { name: string; note: string; story: string; vision: string; sound: number; clue: string };
const drinks: Cocktail[] = [
  { name: "La Violette de Feuch", note: "Gin, fraise, citron, Curaçao bleu et Ginger Beer", story: "Le cocktail de la Fée Belette.", vision: "violette", sound: 720, clue: "Une lueur de la Belette traverse les fleurs." },
  { name: "Le Moscomiul", note: "Vermouth blanc, fruit du dragon, citron vert et kombucha", story: "L'élixir cosmique servi dans une tasse de cuivre.", vision: "cosmique", sound: 360, clue: "Une transmission brouillée de Marty murmure : « Mes petites boules à facettes ! »" },
  { name: "La Fée Belette Kombuchée", note: "Gin fraise, fraise, citron et kombucha citron", story: "Une création pétillante inspirée de la Belette.", vision: "floraison", sound: 880, clue: "Des souvenirs semblent flotter dans les bulles." },
  { name: "Le Strawberry Feuch", note: "Gin fraise, jus de fraise, Monster Fraise et kombucha citron", story: "Une recette historiquement dégustée, aux proportions non documentées.", vision: "feuch", sound: 520, clue: "Les néons composent un rythme qui n'existait pas." },
  { name: "Le Reboot", note: "Recette fictionnelle du Max Liberty", story: "Une préparation mystérieuse du roman, sans dosage réel.", vision: "reboot", sound: 190, clue: "SATOR · AREPO · TENET · OPERA · ROTAS" },
];
const DURATION = 25000;
const asset = (file: string) => `${import.meta.env.BASE_URL}assets/rotas/max-liberty/${file}`;

export default function MaxLiberty({ onBack }: Props) {
  const [sound, setSound] = useState(false);
  const [tablet, setTablet] = useState(false);
  const [talk, setTalk] = useState(false);
  const [full, setFull] = useState(false);
  const visit = useRef<HTMLElement>(null);
  useEffect(()=>{const sync=()=>setFull(Boolean(document.fullscreenElement));const restore=()=>{if(window.parent===window&&sessionStorage.getItem('blacklace-fullscreen')==='on'&&!document.fullscreenElement)void document.documentElement.requestFullscreen?.().catch(()=>{});};document.addEventListener('pointerdown',restore,{once:true});document.addEventListener("fullscreenchange",sync);sync();return ()=>{document.removeEventListener("fullscreenchange",sync);document.removeEventListener("pointerdown",restore);};},[]);
  const [dialogueLine, setDialogueLine] = useState(0);
  const [selected, setSelected] = useState(1);
  const [active, setActive] = useState<number | null>(null);
  const [scene, setScene] = useState<"bar" | "plage">("bar");
  const [missing, setMissing] = useState(false);
  const [intensity, setIntensity] = useState<"normal" | "soft" | "off">("normal");
  const faceButton = useRef<HTMLButtonElement>(null);
  const world = useRef<HTMLDivElement>(null);
  useEffect(()=>{let alive=true;let encounters:{destroy():void}|undefined;const base=new URL(import.meta.env.BASE_URL,location.origin);const url=new URL("resident-encounters.js",base).href;void import(/* @vite-ignore */ url).then(m=>{if(alive&&world.current)encounters=m.mountResidentEncounters(world.current,{place:"max",url:import.meta.env.VITE_SHERLOCK_PUBLIC_FEED_URL,base});}).catch(console.warn);return()=>{alive=false;encounters?.destroy();};},[]);
  useEffect(()=>{let alive=true;let stage:{destroy():void}|undefined;const url=import.meta.env.BASE_URL+"aloisia-stage.js";void import(/* @vite-ignore */ url).then(m=>{if(alive&&world.current)stage=m.mountAloisiaStage(world.current,"max",{gestureRoot:world.current.parentElement||world.current});}).catch(console.warn);return()=>{alive=false;stage?.destroy();};},[]);
  useEffect(()=>{
    if(!faceButton.current)return;
    const controller=installFaceParallax({button:faceButton.current,vendorBase:new URL(import.meta.env.BASE_URL+"vendor/mediapipe/",location.origin).href,onMove:(x:number,y:number)=>{
      world.current?.style.setProperty("--max-look-x",String(x));
      world.current?.style.setProperty("--max-look-y",String(y));
    }});
    return ()=>controller.destroy();
  },[]);
  const audio = useRef<AudioContext | null>(null);
  const effectGain = useRef<GainNode | null>(null);
  const effectOsc = useRef<OscillatorNode | null>(null);
  const stopEffect = () => setActive(null);

  useEffect(() => {
    if (active === null) return;
    const timer = window.setTimeout(stopEffect, DURATION);
    return () => window.clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    if (!sound || !audio.current) return;
    const ctx = audio.current;
    const sources: AudioBufferSourceNode[] = [];
    const nodes: AudioNode[] = [];
    for (const [freq, volume] of [[240, .045], [780, .014], [1450, .008]] as const) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer; source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass"; filter.frequency.value = freq;
      const gain = ctx.createGain(); gain.gain.value = volume;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start(); sources.push(source); nodes.push(filter, gain);
    }
    return () => {
      sources.forEach(source => { source.stop(); source.disconnect(); });
      nodes.forEach(node => node.disconnect());

    };
  }, [sound]);

  useEffect(() => {
    const ctx = audio.current;
    if (!ctx || active === null || intensity === "off") return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = drinks[active].sound;
    gain.gain.value = 0.0001;
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    gain.gain.setTargetAtTime(intensity === "soft" ? 0.006 : 0.012, ctx.currentTime, 0.6);
    effectGain.current = gain; effectOsc.current = oscillator;
    return () => {
      gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
      gain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      oscillator.stop(ctx.currentTime + 0.5);
      effectGain.current = null; effectOsc.current = null;
    };
  }, [active, intensity, sound]);

  useEffect(() => () => { void audio.current?.close(); }, []);
  async function toggleSound() {
    if (sound) { setSound(false); await audio.current?.suspend(); return; }
    try { if (!audio.current) audio.current = new AudioContext(); await audio.current.resume(); setSound(true); }
    catch { setSound(false); }
  }
  function sip(index: number) { setSelected(index); setActive(index); setDialogueLine(2); setTablet(false); }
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

  const effectClass = active === null || intensity === "off" ? "" : `max-perception--${drinks[active].vision} max-perception--${intensity}`;
  return <section ref={visit} className={`max-visit max-clean ${tablet || talk ? "max-panel-open" : ""}`} role="dialog" aria-modal="true" aria-label="Visite du Max Liberty">
    <SherlockCaption place="max" />
      <div ref={world} className={`max-world ${effectClass}`} aria-hidden="true">
      <div className="max-backdrop" />
      {!missing && <img key={scene} className="max-photo" src={asset(scene === "bar" ? "bar-interieur.webp" : "bar-plage.webp")} alt="" onError={() => setMissing(true)} />}
      <div className="max-vignette" />
      <div className="max-floating-title">MAX LIBERTY</div>
      {active !== null && intensity !== "off" && <div className="max-visions" />}
    </div>
    <header className="max-header" hidden>
      <button onClick={onBack}>← HoloMap</button><a href={`${import.meta.env.BASE_URL}port/`}>← Port</a>
      <div><small>BLACKLACE ISLAND · BAR DE PLAGE</small><h2>MAX LIBERTY</h2></div>
      <button ref={faceButton} type="button" aria-pressed="false">◎ Visage</button>
      <button hidden aria-pressed={sound} onClick={() => void toggleSound()}>{sound ? "🔊 Son activé" : "🔇 Activer le son"}</button>
    </header>
    <button className="max-full-icon" aria-label={full?"Quitter le plein écran":"Plein écran"} onClick={()=>{if(document.fullscreenElement){sessionStorage.setItem("blacklace-fullscreen","off");void document.exitFullscreen().catch(()=>{});}else{sessionStorage.setItem("blacklace-fullscreen","on");void document.documentElement.requestFullscreen?.().catch(()=>{});}}}>⛶</button>
    <a className="max-map-marker" href={`${import.meta.env.BASE_URL}rotas/`}>Rotas ↖</a>
    <a href={`${import.meta.env.BASE_URL}port/`} style={{position:"absolute",left:"5%",bottom:"18%",zIndex:12,color:"#ffe9b7",font:"700 18px Georgia",textShadow:"0 2px 6px #000",padding:"12px"}}>↙ Port de Porsa Rotas</a>
    <a className="max-coast-marker" href={`${import.meta.env.BASE_URL}coastal-walk/`}>Sentier côtier ↗</a>
    <button className="max-beach-marker" onClick={()=>{setScene(v=>v==="bar"?"plage":"bar");setMissing(false);}}>{scene==="bar"?"Plage":"Comptoir"} ↔</button>
    {!tablet && !talk && <a className="max-nikolas-marker" href="https://open.spotify.com/playlist/2zNtREkDcJEpTsWNHvkmfG" target="_blank" rel="noopener noreferrer" aria-label="Nikolas — écouter la playlist Blacklace sur Spotify">♫ Nikolas · DJ set ↗</a>}
    <button className="max-talk-marker" onClick={()=>{setTalk(v=>!v);setTablet(false);}}>Max</button>
    <button hidden className="max-audio-icon" aria-label={sound?"Couper le son":"Activer le son"} onClick={()=>void toggleSound()}>{sound?"♫":"♪"}</button>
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
    <div className="max-bottom max-bottom--immersive" hidden={!talk}>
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
