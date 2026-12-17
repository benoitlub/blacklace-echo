import { readRotasReceipt, ROTAS_VISIT } from "@/metaverse/rotas-delivery.mjs";
import VisitorDialogue from "./VisitorDialogue";
import RotasShopSignal from "./RotasShopSignal";
import RotasBookshop from "./RotasBookshop";
import EyeAstrolabe from "./EyeAstrolabe";
import SherlockCaption from "./SherlockCaption";
import { useEffect, useRef, useState } from "react";
import "@/styles/blacklace-living-layers.css";
import { useCocktailPerception } from "./cocktail-perception";
import { CocktailMotif } from "./CocktailMotif";
import { cocktailStyle } from "./cocktail-visions";
import { CocktailFlow } from "./CocktailFlow";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import "@/styles/rotas-visit.css";
import { ROTAS_LIGHTS, lanternMask, type RotasSceneId } from "@/data/rotasLighting";
import { installFaceParallax } from "../../port/face-parallax.js";

type RotasResident = { actor: string; name: string; color: string; activity?: string; intention?: string; lastEvent?: string };
type Props = { entering: boolean; onBack: () => void; residents?: RotasResident[] };
type SceneId = RotasSceneId;
type Stop = { id: string; label: string; x: number; y: number; destination?: SceneId; description: string };
type Scene = { title: string; subtitle: string; ratio: number; stops: Stop[] };
const SCENES: Record<SceneId, Scene> = {
  square: { title: "La place de Rotas", subtitle: "Pierre dorée, dômes turquoise et chemins en spirale", ratio: 4 / 3, stops: [
    { id: "eye", label: "Entrer dans la Maison de l’Œil", x: 57, y: 36, destination: "eye-interior", description: "Entrer sous le grand dôme." },
    { id: "tea", label: "Salon de thé", x: 25, y: 43, destination: "tea", description: "Rejoindre les terrasses du salon de thé." },
    { id: "shop", label: "Rue des boutiques", x: 78, y: 53, destination: "shop", description: "Se rapprocher des vitrines et des étals." },
    { id: "bookshop-door", label: "Librairie de Rotas", x: 65, y: 63, destination: "bookshop", description: "Entrer dans la librairie, au bord de la place." },
    { id: "fountain", label: "Fontaine centrale", x: 51, y: 61, description: "L’eau et les mosaïques marquent le cœur de Rotas. Autour du bassin, les spirales relient les chemins et les terrasses." },
    { id: "market", label: "Marché", x: 37, y: 73, destination: "market", description: "Descendre vers les échoppes du marché." },
  ] },
  tea: { title: "Les terrasses du thé", subtitle: "Auvents turquoise et petits passages fleuris", ratio: 9 / 16, stops: [
    { id: "tea-door", label: "Entrer dans le salon de thé", x: 52, y: 48, destination: "tea-interior", description: "Passer des terrasses au salon." },
    { id: "tables", label: "Observer la terrasse", x: 61, y: 45, description: "Des tables se nichent sous les auvents. Les lanternes, les poteries et les plantes prolongent le salon jusque dans la rue." },
    { id: "stairs", label: "Vers les escaliers", x: 30, y: 39, destination: "stairs", description: "Monter entre les terrasses." },
  ] },
  "tea-interior": { title: "Salon de thé", subtitle: "Bois sculpté, céramiques et lanternes en cuivre", ratio: 1672 / 941, stops: [
    { id: "tea-residents", label: "Rencontrer les habitants", x: 44, y: 51, description: "Voir les habitants présents à Rotas." },
    { id: "tea-exit", label: "Retour aux terrasses", x: 54, y: 50, destination: "tea", description: "Retrouver les auvents fleuris." },
  ] },
  "eye-interior": { title: "Maison de l’Œil", subtitle: "Hall circulaire, mosaïques et archives sous le grand dôme", ratio: 1672 / 941, stops: [
    { id: "eye-mosaic", label: "Examiner la mosaïque", x: 49, y: 67, description: "La spirale des pavés de Rotas se poursuit sous le dôme. Observe où ses branches s’interrompent." },
    { id: "eye-archive", label: "Consulter les archives", x: 38, y: 48, description: "Les relevés rassemblent des motifs observés sur la place. Les interprétations restent ouvertes." },
    { id: "eye-artifact", label: "Examiner l’artefact", x: 53, y: 48, description: "Le motif gravé sur l’artefact rappelle celui du bassin. Le rapprochement peut être consigné dans le carnet." },
    { id: "eye-balcony", label: "Vers les balcons", x: 64, y: 32, destination: "stairs", description: "Retrouver les passerelles hautes de Rotas." },
    { id: "eye-exit", label: "Retour à la place", x: 56, y: 83, destination: "square", description: "Revenir à la fontaine centrale." },
  ] },
  market: { title: "La rue du marché", subtitle: "Échoppes, fontaine et lumière de la côte", ratio: 9 / 16, stops: [
    { id: "stalls", label: "Observer les étals", x: 18, y: 56, description: "Bois sculpté, auvents rayés, fruits et céramiques : le marché reprend les couleurs et les matières de la place." },
    { id: "square", label: "Rejoindre la place", x: 53, y: 49, destination: "square", description: "Retrouver la fontaine centrale." },
    { id: "coast", label: "Vers la côte", x: 39, y: 25, destination: "coast", description: "Poursuivre la promenade vers la mer." },
  ] },
  stairs: { title: "Les escaliers fleuris", subtitle: "Rotas se découvre aussi en hauteur", ratio: 9 / 16, stops: [
    { id: "bridge", label: "Observer la passerelle", x: 65, y: 36, description: "Escaliers, arches et passerelles relient les niveaux. Les pavés à spirales accompagnent la montée entre les façades végétales." },
    { id: "tea", label: "Vers le salon de thé", x: 23, y: 51, destination: "tea", description: "Retrouver les terrasses." },
    { id: "coast", label: "Descendre vers la mer", x: 77, y: 48, destination: "coast", description: "Prendre le passage ouvert sur la côte." },
  ] },
  coast: { title: "Le passage de la côte", subtitle: "Sous les arches, la mer apparaît", ratio: 9 / 16, stops: [
    { id: "sea", label: "Observer la mer", x: 57, y: 53, description: "Entre les façades de Rotas, le passage s’ouvre sur l’eau. La pierre chaude et les lanternes répondent au bleu de la côte." },
    { id: "stairs", label: "Remonter les escaliers", x: 28, y: 36, destination: "stairs", description: "Revenir vers les niveaux hauts." },
    { id: "market", label: "Vers le marché", x: 50, y: 74, destination: "market", description: "Retrouver les échoppes." },
  ] },
  shop: { title: "La rue des boutiques", subtitle: "Vitrines, cuivre patiné et portes turquoise", ratio: 9 / 16, stops: [
    { id: "shop-door", label: "Entrer dans la boutique", x: 33.5, y: 51, destination: "shop-interior", description: "Passer sous la grande arche turquoise." },
    { id: "market", label: "Vers le marché", x: 64, y: 62, destination: "market", description: "Suivre les pavés en spirale." },
  ] },
  bookshop: { title: "Librairie de Rotas", subtitle: "Rayonnages de bois et livres éclairés par les lanternes", ratio: 1672 / 941, stops: [] },
  "shop-interior": { title: "Boutique Pro.Hibited", subtitle: "Une boutique de curiosités et de jeux, à Rotas", ratio: 9 / 16, stops: [] },
};
// Coordinates of the open cup on the table in tea-interior.webp.
const FEULINE_CUP = { x: "45.4%", y: "68.8%" };
const SCENE_IDS = Object.keys(SCENES) as SceneId[];
const PATH_LABELS: Record<SceneId, string> = {
  square: "La place", bookshop: "Librairie", tea: "Terrasses du thé", "tea-interior": "Salon de thé",
  "eye-interior": "Maison de l’Œil", market: "Marché", stairs: "Escaliers et balcons", coast: "La côte", shop: "Boutiques", "shop-interior": "Boutique Pro.Hibited",
};
const portraitFor = (actor: string, name: string) => {
  const identity = `${actor} ${name}`.toLowerCase();
  if (identity.includes("natasha")) return "natasha.webp";
  if (identity.includes("marty")) return "marty.webp";
  if (identity.includes("marie-jeanne") || identity.includes("marie jeanne")) return "marie-jeanne.webp";
  return null;
};
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
type Camera = { zoom: number; x: number; y: number };
const initialView = (id: SceneId): Camera => ({ zoom: 1, x: .5, y: id === "shop-interior" ? .39 : .5 });

export default function RotasPlaza({ entering, onBack, residents = [] }: Props) {
  const [hasRotas3d, setHasRotas3d] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    void readRotasReceipt(import.meta.env.BASE_URL, request.signal).then(() => setHasRotas3d(true), () => {});
    return () => request.abort();
  }, []);
  const [sceneId, setSceneId] = useState<SceneId>(() => new URLSearchParams(location.search).get("room") === "librairie" ? "bookshop" : "square");
  const effect = useCocktailPerception();
  const perception = effect?.intensity ?? "off";
  const scene = SCENES[sceneId];
  const sceneArt = `${import.meta.env.BASE_URL}${sceneId === "bookshop" ? "feuch-institute/assets/livres.webp" : `assets/rotas/${sceneId}.webp`}`;
  const [encounterResidents, setEncounterResidents] = useState<RotasResident[] | null>(null);
  const visibleResidents = encounterResidents ?? residents;
  const [dragging, setDragging] = useState(false);
  const [camera, setCamera] = useState<Camera>({ zoom: 1, x: .5, y: .5 });
  const [size, setSize] = useState({ width: 1, height: 1 });
  const [selected, setSelected] = useState<Stop | null>(null);
  const [selectedActor, setSelectedActor] = useState<string | null>(null);
  const [showResidents, setShowResidents] = useState(false);
  const [night, setNight] = useState(()=>{const h=new Date().getHours();return h<7||h>=19;});
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const [depth, setDepth] = useState(true);
  const [depthReady, setDepthReady] = useState(false);
  const [foundMosaic, setFoundMosaic] = useState(false);
  const [journalClue, setJournalClue] = useState(false);
  const [marketInspected, setMarketInspected] = useState(false);
  const [dialogueLine, setDialogueLine] = useState(0);
  const [servedTea, setServedTea] = useState(false);
  const [portraitError, setPortraitError] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  const encounterController = useRef<{ destroy(): void; open(id: string): boolean } | null>(null);
  useEffect(() => {
    let alive = true;
    let encounters: { destroy(): void; open(id: string): boolean } | undefined;
    const base = new URL(import.meta.env.BASE_URL, location.origin);
    void import(/* @vite-ignore */ new URL("resident-encounters.js", base).href).then(module => {
      if (alive && viewport.current) encounters = module.mountResidentEncounters(viewport.current, {
        place: "rotas", showMarkers: false, returnFocus: () => peopleButton.current, url: import.meta.env.VITE_SHERLOCK_PUBLIC_FEED_URL, base,
        onResidents: (rows) => setEncounterResidents(rows.map(row => ({actor:row.id,name:row.name,color:"#ffe5ae",activity:row.activityLabel}))),
      });
      encounterController.current = encounters ?? null;
    }).catch(console.warn);
    return () => { alive = false; encounters?.destroy(); encounterController.current = null; };
  }, []);
  const ambience = useRef<{ destroy(): void; setSoundScene(id: string): void }>();
  const soundScene = sceneId === "eye-interior" || sceneId === "tea-interior" ? sceneId : "rotas";
  const currentSoundScene = useRef(soundScene);
  currentSoundScene.current = soundScene;
  useEffect(() => {
    let alive = true;
    const element = viewport.current;
    const syncLight = (event: Event) => setNight((event as CustomEvent<{ night: boolean }>).detail.night);
    element?.addEventListener("blacklace:ambience", syncLight);
    const url = import.meta.env.BASE_URL + "aloisia-stage.js";
    void import(/* @vite-ignore */ url).then(module => {
      if (!alive || !element) return;
      ambience.current = module.mountAloisiaStage(element, "rotas", { gestureRoot: element.parentElement || element });
      ambience.current?.setSoundScene(currentSoundScene.current);
    }).catch(console.warn);
    return () => {
      alive = false;
      element?.removeEventListener("blacklace:ambience", syncLight);
      ambience.current?.destroy();
      ambience.current = undefined;
    };
  }, []);
  useEffect(() => ambience.current?.setSoundScene(soundScene), [soundScene]);
  const peopleButton = useRef<HTMLButtonElement>(null);
  const faceButton = useRef<HTMLButtonElement>(null);
  const face = useRef<ReturnType<typeof installFaceParallax> | null>(null);
  useEffect(() => {
    if (!faceButton.current) return;
    const controller = installFaceParallax({button:faceButton.current,vendorBase:new URL(import.meta.env.BASE_URL+"vendor/mediapipe/",location.origin).href,onMove:(x:number,y:number)=>{
      viewport.current?.style.setProperty("--rv-look-x",String(x));
      viewport.current?.style.setProperty("--rv-look-y",String(y));
      viewport.current?.style.setProperty("--rv-face-x",String(x));
      viewport.current?.style.setProperty("--rv-face-y",String(y));
    }});
    face.current=controller;
    return ()=>{controller.destroy();face.current=null};
  },[]);
  const root = useRef<HTMLElement>(null);
  const back = useRef<HTMLAnchorElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ camera: Camera; x: number; y: number; distance: number } | null>(null);
  const cameraRef = useRef(camera);
  cameraRef.current = camera;
  const resident = visibleResidents.find(item => item.actor === selectedActor);
  const baseHeight = Math.max(size.height, size.width / scene.ratio);
  const baseWidth = baseHeight * scene.ratio;
  const width = baseWidth * camera.zoom;
  const height = baseHeight * camera.zoom;
  const offsetX = clamp(size.width / 2 - camera.x * width, size.width - width, 0);
  const offsetY = clamp(size.height / 2 - camera.y * height, size.height - height, 0);
  const xOnScreen = (x: number) => x / 100 * width + offsetX;
  const shopDoorOnScreen = xOnScreen(33.5) >= 30 && xOnScreen(33.5) <= size.width - 30;
  const shopSignOnScreen = xOnScreen(78) >= 55 && xOnScreen(78) <= size.width - 55;
  const bookshopSignOnScreen = xOnScreen(65) >= 55 && xOnScreen(65) <= size.width - 55;
  const perspective = sceneId === "square" && depth && depthReady && !imageError;

  useEffect(() => {
    const target = viewport.current;
    if (!target) return;
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      setSize({ width, height });
    });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const map = document.querySelector<HTMLElement>("main.map-page");
    const previousInert = map?.inert ?? false;
    if (map) map.inert = true;
    document.body.style.overflow = "hidden";
    const hadVisitClass = document.body.classList.contains("rotas-visiting");
    document.body.classList.add("rotas-visiting");
    back.current?.focus();
    return () => {
      if (map) map.inert = previousInert;
      document.body.style.overflow = previousOverflow;
      if (!hadVisitClass) document.body.classList.remove("rotas-visiting");
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  function go(id: SceneId) {
    if (id === sceneId) { reset(); return; }
    if (id === "bookshop" || sceneId === "bookshop") {
      const address = new URL(location.href);
      if (id === "bookshop") address.searchParams.set("room", "librairie");
      else address.searchParams.delete("room");
      history.replaceState(history.state, "", address);
    }
    setSceneId(id); setServedTea(false); setSelected(null); setSelectedActor(null); setShowResidents(false); setDialogueLine(0); setPortraitError(false);
    setCamera(initialView(id)); setImageError(false); setImageLoading(true);
    setDepthReady(false);
    resetLook();
    pointers.current.clear(); gesture.current = null; setDragging(false);
    requestAnimationFrame(() => viewport.current?.focus());
  }
  function observe(stop: Stop) {
    if (stop.destination) { go(stop.destination); return; }
    if (stop.id === "tea-residents") { setSelected(null); setSelectedActor(null); setShowResidents(true); return; }
    setSelected(stop); setSelectedActor(null); setShowResidents(false);
    setCamera({ zoom: 1.65, x: stop.x / 100, y: stop.y / 100 });
  }
  function zoom(delta: number) { setCamera(value => ({ ...value, zoom: clamp(value.zoom + delta, 1, 2.5) })); }
  function reset() { setCamera(initialView(sceneId)); setSelected(null); setSelectedActor(null); setShowResidents(false); resetLook(); }
  function resetLook() {
    face.current?.recenter();
    viewport.current?.style.removeProperty("--rv-look-x");
    viewport.current?.style.removeProperty("--rv-look-y");
  }
  function pointerMetrics() {
    const points = [...pointers.current.values()];
    if (!points.length) return null;
    return { x: points.reduce((n,p) => n + p.x, 0) / points.length, y: points.reduce((n,p) => n + p.y, 0) / points.length,
      distance: points.length > 1 ? Math.hypot(points[1].x - points[0].x, points[1].y - points[0].y) : 0 };
  }
  function startGesture() { const metrics = pointerMetrics(); gesture.current = metrics ? { ...metrics, camera: cameraRef.current } : null; }
  function pointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button,video") || event.button > 0) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId); setDragging(true); startGesture();
  }
  function pointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!face.current?.active && perspective && pointers.current.size < 2 && !(event.target as HTMLElement).closest("button")) {
      const rect = event.currentTarget.getBoundingClientRect();
      const x = clamp(2 * (event.clientX - rect.left) / rect.width - 1, -1, 1);
      const y = clamp(2 * (event.clientY - rect.top) / rect.height - 1, -1, 1);
      event.currentTarget.style.setProperty("--rv-look-x", String(x));
      event.currentTarget.style.setProperty("--rv-look-y", String(y));
    }
    if (!pointers.current.has(event.pointerId) || !gesture.current) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const metrics = pointerMetrics()!; const initial = gesture.current;
    const nextZoom = initial.distance && metrics.distance ? clamp(initial.camera.zoom * metrics.distance / initial.distance, 1, 2.5) : initial.camera.zoom;
    const w = baseWidth * nextZoom, h = baseHeight * nextZoom;
    const startX = clamp(size.width / 2 - initial.camera.x * baseWidth * initial.camera.zoom, size.width - baseWidth * initial.camera.zoom, 0);
    const startY = clamp(size.height / 2 - initial.camera.y * baseHeight * initial.camera.zoom, size.height - baseHeight * initial.camera.zoom, 0);
    const rect = event.currentTarget.getBoundingClientRect();
    const px = initial.x - rect.left, py = initial.y - rect.top;
    const nextX = px - (px - startX) * nextZoom / initial.camera.zoom + metrics.x - initial.x;
    const nextY = py - (py - startY) * nextZoom / initial.camera.zoom + metrics.y - initial.y;
    setCamera({ zoom: nextZoom, x: (size.width / 2 - clamp(nextX, size.width - w, 0)) / w, y: (size.height / 2 - clamp(nextY, size.height - h, 0)) / h });
  }
  function pointerEnd(event: ReactPointerEvent<HTMLDivElement>) { pointers.current.delete(event.pointerId); setDragging(pointers.current.size > 0); if (!pointers.current.size && !face.current?.active) resetLook(); startGesture(); }

  return (
    <section ref={root} role="dialog" aria-modal="true" aria-labelledby="rotas-visit-title"
      data-lighting={night ? "night" : "day"} data-scene={sceneId} data-cocktail-flow={perception} data-cocktail-vision={effect?.vision}
      style={cocktailStyle(effect?.vision, perception)}
      className={`rotas-visit ${dragging ? "rv-is-dragging" : ""} ${night ? "rotas-visit--night" : ""} ${entering ? "rotas-visit--entering" : ""}`}
      onKeyDown={event => {
        if (event.key === "Escape") { event.stopPropagation(); if (selected || selectedActor || showResidents) reset(); else if (sceneId !== "square") go(sceneId === "tea-interior" ? "tea" : sceneId === "shop-interior" ? "shop" : "square"); else onBack(); }
        if (event.key === "Tab") {
          const items = Array.from(root.current?.querySelectorAll<HTMLElement>('button:not([disabled]), summary, [href], [tabindex="0"]') ?? []).filter(el => el.getClientRects().length > 0);
          const first = items[0], last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
      }}>
      <SherlockCaption place="rotas" />
      <CocktailFlow id="rotas-cocktail-flow" normal={perception === "normal"} vision={effect?.vision}/>
      <div ref={viewport} className="rv-viewport" tabIndex={0} aria-label="Décor de Rotas. Flèches pour déplacer la vue, plus et moins pour zoomer, touche Origine pour recentrer."
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
        onPointerLeave={() => { if (!pointers.current.size && !face.current?.active) resetLook(); }}
        onKeyDown={event => {
          if (event.target !== event.currentTarget) return;
          const moves: Record<string, [number, number]> = { ArrowLeft: [-.06, 0], ArrowRight: [.06, 0], ArrowUp: [0, -.06], ArrowDown: [0, .06] };
          if (moves[event.key]) { event.preventDefault(); const [x,y] = moves[event.key]; setCamera(c => ({ ...c, x: clamp(c.x + x, 0, 1), y: clamp(c.y + y, 0, 1) })); }
          if (["+", "=", "-", "Home"].includes(event.key)) { event.preventDefault(); if (event.key === "Home") reset(); else zoom(event.key === "-" ? -.25 : .25); }
        }}>
        <div key={sceneId} className="rv-floating-title" aria-hidden="true">{scene.title}</div>
        {!imageError && !imageLoading && (sceneId === "square" || sceneId === "market" || sceneId === "coast") &&
          <CocktailMotif vision={effect?.vision}/>}
        {size.width > 1 && size.height > 1 && <div className={`rv-canvas ${perspective ? "rv-canvas--perspective" : "rv-canvas--face-flat"}`}
          style={{ width, height, "--rv-camera-x": `${offsetX}px`, "--rv-camera-y": `${offsetY}px` } as CSSProperties}>
          <img key={sceneId} src={sceneArt} alt={scene.subtitle} className="rv-scene" draggable={false}
            onLoad={() => setImageLoading(false)} onError={() => { setImageError(true); setImageLoading(false); }} />
          {sceneId === "square" && <>
            <img src={`${import.meta.env.BASE_URL}assets/rotas/square-depth.webp`} alt="" draggable={false}
              className="rv-scene rv-depth-plate" hidden={!perspective} onLoad={() => setDepthReady(true)} onError={() => setDepthReady(false)} />
            {perspective && <img src={`${import.meta.env.BASE_URL}assets/rotas/square.webp`} alt="" draggable={false} className="rv-scene rv-near" />}
          </>}
          {!imageError && !imageLoading && (sceneId === "square" || sceneId === "market" || sceneId === "coast") &&
            <img className="rv-scene bl-rotas-life" src={`${import.meta.env.BASE_URL}assets/living-layers/rotas-${sceneId}.svg`}
              data-perception={perception} alt="" aria-hidden="true" draggable={false}/>}
          <div className="rv-sunlight" aria-hidden="true" />
          {(sceneId === "square" || sceneId === "market") && <img className="rv-decor rv-decor-banner" src={`${import.meta.env.BASE_URL}assets/rotas/Props/banniere-oeil.svg`} alt="" aria-hidden="true" draggable={false} />}
          <div className="rv-scene rv-lantern-detail" aria-hidden="true" style={{
            backgroundImage: `url("${sceneArt}")`,
            maskImage: lanternMask(sceneId), WebkitMaskImage: lanternMask(sceneId),
          }} />
          {ROTAS_LIGHTS[sceneId].map(({x,y,rx,ry}, index) => <span key={`${sceneId}-${index}`} className="rv-lantern-bloom" aria-hidden="true"
            style={{ left: `${x}%`, top: `${y}%`, width: `${rx * 2}%`, height: `${ry * 2}%` }} />)}
          {sceneId === "square" && <div className="rv-water" style={{ left: "51%", top: "61%" }} aria-hidden="true"><i /><i /><i /></div>}
          {sceneId === "eye-interior" && !imageLoading && !imageError && <EyeAstrolabe />}
          {sceneId === "tea-interior" && !imageLoading && !imageError && (
            <button type="button" className="rv-feuline-cup" style={{ left: FEULINE_CUP.x, top: FEULINE_CUP.y }}
              aria-label="Tasse : infusion de feuline marbré" aria-pressed={servedTea}
              onClick={() => setServedTea(true)}>
              {servedTea && <svg className="rv-feuline-brew" viewBox="0 0 42 48" aria-hidden="true">
                <path className="rv-feuline-pour" d="M22 6c-4 9 2 15-2 26" fill="none" stroke="#ffce7e" strokeWidth="1.8" />
                <ellipse cx="20" cy="33" rx="12" ry="3.1" fill="#61374d" />
                <path className="rv-feuline-marble" d="M10 33c3-2 5 1 9 0s6-2 11 0m-15 1.1c4-.5 7 .9 11-.1" fill="none" stroke="#ffdb9c" strokeWidth="1.15" />
                <path className="rv-feuline-steam" d="M17 29c4-5-3-7 1-13m6 13c4-6-2-8 3-13" fill="none" stroke="#fff3d4" strokeWidth=".8" strokeLinecap="round" />
              </svg>}
            </button>
          )}
          {sceneId === "shop-interior" && !imageLoading && !imageError && <RotasShopSignal />}
          {scene.stops.filter(stop => stop.id === "shop-door" ? shopDoorOnScreen : stop.id === "shop" ? shopSignOnScreen : stop.id === "bookshop-door" ? bookshopSignOnScreen : true).map((stop) => <button key={stop.id} type="button" data-route={stop.destination} className={`rv-hotspot ${stop.id === "tea-exit" ? "rv-tea-door" : ""} ${selected?.id === stop.id ? "is-selected" : ""} ${stop.destination ? "rv-waypoint" : "rv-observation"} ${stop.id === "shop-door" ? "rv-shop-door" : stop.id === "bookshop-door" ? "rv-bookshop-door" : ""}`}
            style={{ left: stop.id === "shop-door" || stop.id === "shop" ? stop.x / 100 * width : clamp(stop.x / 100 * width, -offsetX + 54, -offsetX + size.width - 54), top: stop.id === "shop-door" || stop.id === "shop" ? stop.y / 100 * height : clamp(stop.y / 100 * height, -offsetY + 82, -offsetY + size.height - 95) }} onClick={() => observe(stop)} aria-label={stop.label} title={stop.label}>
            <span aria-hidden="true">{stop.destination ? "→" : "·"}</span><strong>{stop.label}</strong>
          </button>)}

        </div>}
      </div>
      <div className="rv-vignette" aria-hidden="true" />
      {sceneId === "bookshop" && <RotasBookshop onExit={() => go("square")}/> }
      {sceneId === "tea-interior" && !imageLoading && !imageError && <p className="rv-tea-dialogue bl-dialogue-dock bl-dialogue-caption" role="status">
        <span>La serveuse</span>
        {!servedTea
          ? "« Une infusion de feuline marbré ? Les rayures remontent quand on ment. C’est pour ça que le maire prend toujours un café. »"
          : "« Voilà. Regarde, les marbrures remontent déjà. Et tu n’as encore rien dit. »"}
      </p>}
      <header className="rv-header"><button className="rv-full" aria-label="Plein écran" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});else void viewport.current?.parentElement?.requestFullscreen?.().catch(()=>{});}}>⛶</button>
        <a ref={back} href={`${import.meta.env.BASE_URL}port/`} className="rv-back" aria-label="← Port de Porsa Rotas">← Port de Porsa Rotas</a>
        <div><span className="rv-eyebrow">BLACKLACE · PROMENADE</span><h1 id="rotas-visit-title">{scene.title}</h1></div>
        <details className="rv-tools"><summary aria-label="Réglages de la promenade">☷</summary><div className="rv-atmosphere">
          <button ref={faceButton} type="button" aria-pressed="false">◎ Visage</button>
          {sceneId === "square" && depthReady && <button type="button" aria-pressed={depth} onClick={() => { resetLook(); setDepth(!depth); }}>Profondeur</button>}
        </div></details>
      </header>
      {(imageLoading || imageError) && <p className="rv-image-status" role="status">{imageError ? "Le décor n’a pas pu être chargé. Les étapes restent accessibles dans « Chemins »." : "Ouverture du passage…"}</p>}
      <div className="rv-camera" style={{display:"none"}} aria-label="Commandes de la vue"><button type="button" aria-label="Zoom avant" disabled={camera.zoom >= 2.5} onClick={() => zoom(.25)}>+</button><output aria-label="Niveau de zoom">{Math.round(camera.zoom * 100)} %</output><button type="button" aria-label="Zoom arrière" disabled={camera.zoom <= 1} onClick={() => zoom(-.25)}>−</button><button type="button" aria-label="Recentrer la vue" onClick={reset}>⌖</button></div>
      {(selected || showResidents) && <aside className={selected ? "rv-note" : "rv-note bl-dialogue-dock"} aria-label={selected ? "Détail du lieu" : "Habitants de Rotas"}>
        <button className="rv-note-close" type="button" aria-label="Fermer le détail" onClick={() => { setSelected(null); setSelectedActor(null); setShowResidents(false); }}>×</button>
        {selected ? <><span className="rv-eyebrow">PRENDRE LE TEMPS D’OBSERVER</span><h2>{selected.label}</h2><p>{selected.description}</p>{selected.id === "eye-archive" && <button type="button" onClick={() => setSelected(SCENES["eye-interior"].stops[2])}>Comparer avec l’artefact</button>}{selected.id === "eye-artifact" && <div className="rv-interaction"><img className="rv-artifact" src={`${import.meta.env.BASE_URL}assets/rotas/Props/fragment-mosaique.svg`} alt="Relevé de la spirale" /><button type="button" disabled={journalClue} onClick={() => setJournalClue(true)}>{journalClue ? "Indice consigné ✓" : "Consigner l’indice"}</button></div>}{sceneId === "square" && selected.id === "fountain" && <div className="rv-interaction"><img className="rv-artifact" src={`${import.meta.env.BASE_URL}assets/rotas/Props/fragment-mosaique.svg`} alt="Fragment de mosaïque à spirale" /><p>{foundMosaic ? "Votre carnet conserve le relevé d’une mosaïque en spirale. Aucun objet n’a été retiré de la place." : "Un motif en spirale attire votre attention au bord du bassin."}</p><button type="button" onClick={() => setFoundMosaic(true)} disabled={foundMosaic}>{foundMosaic ? "Motif relevé ✓" : "Relever le motif dans le carnet"}</button></div>}{sceneId === "market" && selected.id === "stalls" && <div className="rv-interaction"><img className="rv-artifact" src={`${import.meta.env.BASE_URL}assets/rotas/Props/carnet.svg`} alt="Carnet de terrain" /><p>{marketInspected ? "Le carnet contient un croquis des étals et de leurs auvents turquoise." : "Un carnet de terrain permet de conserver un souvenir du marché."}</p><button type="button" disabled={marketInspected} onClick={() => setMarketInspected(true)}>{marketInspected ? "Croquis consigné ✓" : "Dessiner les étals"}</button></div>}</> : <>
          <div className="rv-character-heading bl-dialogue-heading">{resident && (portraitFor(resident.actor, resident.name) && !portraitError ? <img className="rv-character-portrait" src={`${import.meta.env.BASE_URL}${portraitFor(resident.actor, resident.name) === "marie-jeanne.webp" ? "port/marie-jeanne.webp" : `assets/rotas/Characters/${portraitFor(resident.actor, resident.name)}`}`} alt={`Portrait de ${resident.name}`} onError={() => setPortraitError(true)} /> : <div className="rv-character-portrait rv-character-placeholder" role="img" aria-label={`Portrait de ${resident.name} non disponible`}>{resident.name.slice(0, 1).toUpperCase()}</div>)}<div><h2>{resident?.name ?? "Les habitants"}</h2></div></div>
          <div className="bl-dialogue-body">
          {resident ? <><div className="bl-dialogue-line"><p className="rv-dialogue">{dialogueLine === 0 ? `Vous approchez de ${resident.name}. ${resident.activity ? `Cette personne semble occupée : ${resident.activity}.` : "Elle observe les alentours."}` : dialogueLine === 1 ? `« Bonjour. Je suis ${resident.name}. »` : resident.intention ? `« Pour le moment, je pense à ceci : ${resident.intention}. »` : "« Rotas change selon les gens qui la traversent. »"}</p><div className="rv-interaction"><button type="button" onClick={() => setDialogueLine(value => (value + 1) % 3)}>{dialogueLine === 0 ? "Saluer" : dialogueLine === 1 ? "Demander des nouvelles" : "Recommencer la conversation"}</button></div></div><p className="rv-dialogue-disclaimer">Dialogue local scénarisé ; les activités et intentions proviennent du signal Sherlock lorsqu’il est disponible.</p>{resident.lastEvent && <p>{resident.lastEvent}</p>}</> : <p>{visibleResidents.length ? "Choisissez un habitant pour lire son activité reçue de Sherlock." : "Aucune présence reçue pour Rotas actuellement."}</p>}
          <div className="rv-resident-list">{visibleResidents.map(person => <button key={person.actor} type="button" aria-pressed={person.actor === selectedActor} onClick={() => { if (encounterController.current?.open(person.actor)) { setShowResidents(false); setSelectedActor(null); } else { setSelectedActor(person.actor); setDialogueLine(0); } }}>{person.name}</button>)}</div>
          </div>
          {resident&&<VisitorDialogue character={resident.actor} place="rotas"/>}
        </>}
      </aside>}
      <footer className="rv-footer" hidden={sceneId === "bookshop"}>
        {sceneId === "square" && !bookshopSignOnScreen && <button className="rv-shop-route rv-bookshop-route" type="button" onClick={() => go("bookshop")}>Librairie de Rotas</button>}
        {sceneId === "square" && !shopSignOnScreen && <button className="rv-shop-route" type="button" aria-label="Rue des boutiques" onClick={() => go("shop")}>Boutiques →</button>}
        {sceneId === "shop" && !shopDoorOnScreen && <button className="rv-shop-route" type="button" aria-label="Entrer dans la boutique" onClick={() => go("shop-interior")}>Entrer →</button>}
        {sceneId === "shop-interior" && <button className="rv-shop-route" type="button" aria-label="← Rue des boutiques" onClick={() => go("shop")}>← Rue</button>}
        {(foundMosaic || marketInspected || journalClue) && <span className="rv-journal" role="status">Carnet · {foundMosaic ? "1 motif relevé" : "0 motif relevé"} · {marketInspected ? "1 croquis" : "0 croquis"}{journalClue && " · 1 indice de la Maison de l’Œil"}</span>}
        <details className="rv-paths">
          <summary>⌁ Chemins</summary>
          <nav className="rv-stops" aria-label="Étapes de la promenade">{sceneId === "square" && hasRotas3d && <a className="rv-shop-route" style={{minHeight:44,display:"inline-flex",alignItems:"center"}} href={`${import.meta.env.BASE_URL}${ROTAS_VISIT}`}>Rotas en 3D →</a>}{SCENE_IDS.map(id => <button key={id} type="button" aria-current={sceneId === id ? "location" : undefined} onClick={event => { go(id); event.currentTarget.closest("details")?.removeAttribute("open"); }}>{PATH_LABELS[id]}</button>)}</nav>
        </details>
        <button ref={peopleButton} className="rv-people" type="button" aria-label={`Habitants · ${visibleResidents.length}`} onClick={() => { setShowResidents(!showResidents); setSelected(null); setSelectedActor(null); }}>Habitants<span> · {visibleResidents.length}</span></button>
      </footer>
    </section>
  );
}

