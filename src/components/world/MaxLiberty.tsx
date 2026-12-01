import { useEffect, useRef, useState } from "react";
import "@/styles/max-liberty.css";

type Props = { onBack: () => void; backLabel?: string };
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

export default function MaxLiberty({ onBack, backLabel = "HoloMap" }: Props) {
  const [sound, setSound] = useState(false);
  const [tablet, setTablet] = useState(false);
  const [dialogueLine, setDialogueLine] = useState(0);
  const [selected, setSelected] = useState(1);
  const [active, setActive] = useState<number | null>(null);
  const [lastVision, setLastVision] = useState<Cocktail["vision"]>(drinks[1].vision);
  const [scene, setScene] = useState<"bar" | "plage">("bar");
  const [missing, setMissing] = useState(false);
  const [intensity, setIntensity] = useState<"normal" | "soft" | "off">("normal");
  const touchOrigin = useRef<{ id: number; x: number; y: number }>();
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
  function sip(index: number) {
    setSelected(index);
    setLastVision(drinks[index].vision);
    setActive(index);
    setTablet(false);
    setDialogueLine(2);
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
  const photo = asset(scene === "bar" ? "00_fond_complet.webp" : "bar-plage.webp");

  function updateDepth(element: HTMLElement, x: number, y: number) {
    element.style.setProperty("--max-x", String(Math.max(-1, Math.min(1, x))));
    element.style.setProperty("--max-y", String(Math.max(-1, Math.min(1, y))));
  }
  return <section
    className="max-visit"
    role="dialog"
    aria-modal="true"
    aria-label="Visite du Max Liberty"
    onPointerDown={(event) => {
      if (event.pointerType === "mouse" || touchOrigin.current ||
          (event.target as Element).closest("button, select, a, label")) return;
      touchOrigin.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={(event) => {
      const touch = touchOrigin.current;
      if (event.pointerType === "mouse") {
        const bounds = event.currentTarget.getBoundingClientRect();
        updateDepth(event.currentTarget, 2 * (event.clientX - bounds.left) / bounds.width - 1,
          2 * (event.clientY - bounds.top) / bounds.height - 1);
      } else if (touch?.id === event.pointerId) {
        updateDepth(event.currentTarget, (event.clientX - touch.x) / 100, (event.clientY - touch.y) / 100);
      }
    }}
    onPointerLeave={(event) => { if (event.pointerType === "mouse") updateDepth(event.currentTarget, 0, 0); }}
    onLostPointerCapture={(event) => {
      if (touchOrigin.current?.id !== event.pointerId) return;
      touchOrigin.current = undefined;
      updateDepth(event.currentTarget, 0, 0);
    }}
  >
    <div className="max-world" aria-hidden="true">
      <div className="max-backdrop" />
      <div className="max-depth-room">
        {!missing && <img key={scene} className="max-photo" src={photo} alt="" onError={() => setMissing(true)} />}
        <div className={`max-vision-layer max-perception--${lastVision}`}
          data-active={showVision} data-intensity={intensity}>
          {!missing && <img className="max-photo" src={photo} alt="" />}
          <div className="max-visions" />
        </div>
      </div>
      {scene === "bar" && !missing && <>
        <img className="max-depth-cutout max-depth-counter" src={asset("03_comptoir_tabourets.webp")} alt="" />
        <img className="max-depth-cutout max-depth-plants" src={asset("05_vegetation_avant.webp")} alt="" />
      </>}
      <div className="max-depth-glow" />
      <div className="max-vignette" />
    </div>
    <header className="max-header">
      <button onClick={onBack}>← {backLabel}</button>
      <div><small>BLACKLACE ISLAND · BAR DE PLAGE</small><h2>MAX LIBERTY</h2></div>
      <button aria-pressed={sound} onClick={() => void toggleSound()}>{sound ? "🔊 Son activé" : "🔇 Activer le son"}</button>
    </header>
    <div className="max-counter-stage">
      <button className="max-tablet-hotspot" aria-expanded={tablet} onClick={() => { setTablet(value => !value); setDialogueLine(1); }}>
        <span aria-hidden="true">▤</span> {tablet ? "Fermer la tablette" : "✦ Tablette du comptoir"}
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
    <div className="max-bottom max-bottom--immersive">
      <div className="max-host max-dialogue" aria-live="polite">
        <div className="max-dialogue-portrait" aria-hidden="true">🍹</div>
        <div><strong>MAX · Barman du Max Liberty</strong><p>{dialogue[dialogueLine]}</p>
          <div className="max-dialogue-actions">
            {dialogueLine < 2 && <button onClick={() => setDialogueLine(value => value + 1)}>Continuer →</button>}
            <button onClick={() => { setTablet(true); setDialogueLine(1); }}>Voir les cocktails</button>
          </div>
        </div>
      </div>
      <div className="max-compact-tools">
        <button onClick={() => { setScene(value => value === "bar" ? "plage" : "bar"); setMissing(false); }}>↔ {scene === "bar" ? "Plage" : "Comptoir"}</button>
        {active !== null && <button onClick={stopEffect}>✕ Stop effet</button>}
        <label>Effets <select value={intensity} onChange={e => setIntensity(e.target.value as "normal" | "soft" | "off")}>
          <option value="normal">Normaux</option><option value="soft">Doux</option><option value="off">Sans effets</option>
        </select></label>
      </div>
    </div>
  </section>;
}
