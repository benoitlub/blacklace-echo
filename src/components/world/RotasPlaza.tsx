import { readRotasReceipt, ROTAS_VISIT } from "@/metaverse/rotas-delivery.mjs";
import { appLinks } from "@/blacklace/data";
import SceneDialogue, {type SceneResident} from "./SceneDialogue";
import RotasShopSignal from "./RotasShopSignal";
import RotasCarnival from "./RotasCarnival";
import GameTerminal from "./GameTerminal";
import RbsStation from "./RbsStation";
import RotasBookshop from "./RotasBookshop";
import EyeAstrolabe from "./EyeAstrolabe";
import { RotasFindVisual, readRotasFind, saveRotasFind } from "./RotasFindVisual";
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
type Stop = { id: string; label: string; x: number; y: number; destination?: SceneId; description: string; inDecor?: "paper" | "fragment" | "instrument" };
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
    { id: "tea-copper", label: "Examiner la théière de cuivre", x: 36.7, y: 62.6, inDecor: "instrument", description: "Le cuivre reflète les lanternes. Mais il y a un reflet de trop." },
    { id: "tea-flyer", label: "Soulever le coin du papier", x: 27.3, y: 70.7, inDecor: "paper", description: "Sous la soucoupe, Pépin a laissé sa carte : « Feuch Rolls, après Pro.Hibited. Si vous arrivez à la mer, c’est que vous avez dépassé la boutique. »" },
    { id: "tea-frequency-flyer", label: "Lire le flyer Feuch Frequency", x: 41.1, y: 76.2, inDecor: "paper", description: "Tous les jours · 17h30–18h00 (heure de Paris) · Plateau Céleste. Depuis le salon : retour aux terrasses, puis le passage de la côte vers le sentier de Birdy. Suivre la forêt, la cascade du Reboot, la mangrove et la descente volcanique." },
    { id: "tea-exit", label: "Retour aux terrasses", x: 54, y: 50, destination: "tea", description: "Retrouver les auvents fleuris." },
  ] },
  "eye-interior": { title: "Maison de l’Œil", subtitle: "Hall circulaire, mosaïques et archives sous le grand dôme", ratio: 1672 / 941, stops: [
    { id: "eye-mosaic", label: "Examiner la mosaïque", x: 49, y: 67, description: "La spirale des pavés de Rotas se poursuit sous le dôme. Observe où ses branches s’interrompent." },
    { id: "eye-archive", label: "Consulter les archives", x: 38.9, y: 63.1, description: "Une note en marge du registre : « Le fragment n’est pas dans l’instrument. Cherchez au pied de la spirale, sous les rouleaux. »" },
    { id: "eye-flyer", label: "Déplier le feuillet des archives", x: 60.8, y: 63.1, inDecor: "paper", description: "Bornes Fée Belette RBS : de petites séances de son et de lumière. Le feuillet renvoie aux séances de Sable sonore." },
    { id: "eye-instrument", label: "Orienter l’astrolabe", x: 49.9, y: 61.2, inDecor: "instrument", description: "Les anneaux n’indiquent pas le nord. Essaie de les aligner." },
    { id: "eye-artifact", label: "Examiner le fragment sous les rouleaux", x: 44.6, y: 71.9, inDecor: "fragment", description: "Un éclat de mosaïque turquoise était coincé sous les rouleaux. Sa spirale s’interrompt au même endroit que celle du bassin." },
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
  "shop-interior": { title: "Boutique Pro.Hibited", subtitle: "Une boutique de curiosités et de jeux, à Rotas", ratio: 941 / 1672, stops: [] },
};
// Coordinates of the open cup on the table in tea-interior.webp.
const FEULINE_CUP = { x: "45.4%", y: "68.8%" };
const SCENE_IDS = Object.keys(SCENES) as SceneId[];
const PATH_LABELS: Record<SceneId, string> = {
  square: "La place", bookshop: "Librairie", tea: "Terrasses du thé", "tea-interior": "Salon de thé",
  "eye-interior": "Maison de l’Œil", market: "Marché", stairs: "Escaliers et balcons", coast: "La côte", shop: "Boutiques", "shop-interior": "Boutique Pro.Hibited",
};
// Short destination labels on the existing, image-anchored walking points.
const WALK_LABELS: Record<SceneId, string> = {
  square: "La place", tea: "Terrasses du thé", "tea-interior": "Salon de thé",
  "eye-interior": "Maison de l’Œil", market: "Marché", stairs: "Escaliers",
  coast: "La côte", shop: "Boutiques", bookshop: "Librairie", "shop-interior": "Pro.Hibited",
};
// The same physical decoration stays on the square throughout the Christmas season.
function christmasInRotas(date: Date) {
  return (date.getMonth() === 11 && date.getDate() >= 21) ||
    (date.getMonth() === 0 && date.getDate() <= 6);
}
// The same original artwork is embedded at build time; a failed standalone image request must not erase the tree.
import CHRISTMAS_TREE from "virtual:rotas-christmas-tree";
const CHRISTMAS_PARCELS = [
  { title:"Le paquet turquoise", from:"Birdy", note:"Une plume bleue, et un billet : « Cette année j’ai appris aux colibris à chanter Noël. Ils ont surtout appris à voler mes brioches. Joyeuse semaine-manche ! »" },
  { title:"Le paquet ambré", from:"Max", note:"Une carte de Max Liberty : « Pour les amis de passage : un jus d’hibiscus, mangue et citron vert, à partager devant le coucher du soleil. »" },
  { title:"Le paquet violet", from:"Marty", note:"Une cassette miniature, étiquetée : « Face A : les vagues. Face B : les vagues, mais en techno. Pour écouter le silence, retourne-la une troisième fois. »" }
] as const;
function RotasFestiveLights({night}:{night:boolean}) {
  const trails = [
    {path:"M 270 433 Q 310 420 340 461 Q 352 510 371 552",bulbs:[[270,433],[289,428],[312,435],[333,450],[341,470],[349,497],[358,525],[371,552]]},
    {path:"M 665 263 Q 679 303 684 343 Q 697 399 690 456",bulbs:[[665,263],[674,284],[679,306],[684,333],[690,361],[695,390],[695,421],[690,456]]},
    {path:"M 904 217 Q 925 263 919 313 Q 931 363 924 412",bulbs:[[904,217],[913,237],[920,263],[921,289],[919,313],[927,339],[930,365],[924,389],[924,412]]},
    {path:"M 673 710 Q 751 754 861 719",bulbs:[[673,710],[692,720],[716,729],[741,736],[768,737],[794,735],[819,730],[841,724],[861,719]]}
  ];
  return <svg className="rv-noel-lights" data-night={night} viewBox="0 0 1536 1152" preserveAspectRatio="none" aria-hidden="true">
    {trails.map((trail,i)=><g key={i}><path d={trail.path} fill="none" stroke="#998052" strokeWidth="1.5" opacity=".8"/>
      {trail.bulbs.map(([x,y],j)=><g key={j} className="rv-noel-bulb" style={{animationDelay:`${-(j+i)*.37}s`}}><circle cx={x} cy={y} r="5.8" fill="#ffb951" opacity=".36"/><circle cx={x} cy={y} r="2.4" fill="#ffe5a7"/><circle cx={x-.4} cy={y-.6} r="1.15" fill="#fffdf0"/></g>)}</g>)}
    {night&&<g className="rv-noel-aloisia" data-holiday-stars="true">
      {[[483,37,4],[525,58,3],[599,19,3],[647,47,5],[719,21,3],[1033,21,4],[1122,32,3]].map(([x,y,r],i)=><g key={i} style={{animationDelay:`${-i*.6}s`}} transform={`translate(${x} ${y})`}><circle r={r*2.7} fill="#b9a2ff" opacity=".13"/><path d={`M0 ${-r*2} L${r*.45} ${-r*.45} L${r*2} 0 L${r*.45} ${r*.45} L0 ${r*2} L${-r*.45} ${r*.45} L${-r*2} 0 L${-r*.45} ${-r*.45}Z`} fill="#fff0d6"/></g>)}
    </g>}
  </svg>;
}
function RotasChristmasTree({onParcels}:{onParcels:()=>void}) {
  return <div className="rv-christmas" aria-label="Sapin de Noël de Blacklace">
    <svg aria-hidden="true" width="0" height="0" style={{position:"absolute"}}><defs><filter id="rv-christmas-star-key" colorInterpolationFilters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  2.2 1.6 -1.8 0 -0.26"/></filter></defs></svg>
    <i className="rv-christmas-shadow" aria-hidden="true"/>
    <div className="rv-christmas-prop">
      <img className="rv-christmas-foliage" src={CHRISTMAS_TREE} alt="Sapin enchanté, yeux lumineux, coquillages et lanternes" draggable={false}/>
      <img className="rv-christmas-star" src={CHRISTMAS_TREE} alt="" aria-hidden="true" draggable={false}/>
      {[[50,7.8],[34,27],[63,31],[51,43],[26,52],[68,59],[35,72],[61,78]].map(([x,y],i) =>
        <i key={i} className="rv-christmas-light" aria-hidden="true" style={{left:x+"%",top:y+"%",animationDelay:`${-i*.67}s`}}/>)}
    </div>
    <button type="button" className="rv-christmas-gifts" aria-label="Ouvrir les cadeaux sous le sapin" title="Cadeaux de Noël" onClick={onParcels}>
      <svg viewBox="0 0 112 58" aria-hidden="true">
        <ellipse cx="55" cy="50" rx="50" ry="6" fill="#102e24" opacity=".38"/>
        <g transform="translate(6 10) rotate(-8 18 20)"><path d="M3 9 31 9 36 15 36 35 3 35Z" fill="#316e68" stroke="#153c37" strokeWidth="1.5"/><path d="M3 9 31 9 36 15 8 15Z" fill="#64a49c"/><path d="M16 9H21V35H16Z" fill="#e1bf76"/><path d="M3 19H36V23H3Z" fill="#d2a95b"/><path d="M18 10Q5 -2 9 5Q15 9 18 10Q28 -2 29 5Q24 10 18 10" fill="none" stroke="#ffe0a2" strokeWidth="1.7"/></g>
        <g transform="translate(39 16)"><path d="M3 9H34L39 16V35H3Z" fill="#9b663d" stroke="#5a3827" strokeWidth="1.5"/><path d="M3 9H34L39 16H8Z" fill="#bf975e"/><path d="M17 9H22V35H17Z" fill="#f2dca6"/><path d="M3 20H39V24H3Z" fill="#e8c67d"/><path d="M20 10Q8 0 8 5Q15 11 20 10Q29 -2 31 6Q26 10 20 10" fill="none" stroke="#f8e2b1" strokeWidth="1.7"/></g>
        <g transform="translate(77 6) rotate(7 15 18)"><path d="M2 9H27L32 16V33H2Z" fill="#635071" stroke="#342942" strokeWidth="1.5"/><path d="M2 9H27L32 16H7Z" fill="#8b76a1"/><path d="M14 9H19V33H14Z" fill="#e8bf83"/><path d="M2 19H32V23H2Z" fill="#dbb473"/><path d="M16 10Q5 -2 6 5Q10 10 16 10Q26 -1 27 5Q22 10 16 10" fill="none" stroke="#ffe7ab" strokeWidth="1.7"/></g>
      </svg>
    </button>
  </div>;
}
const PEPIN_SHOP = `${import.meta.env.BASE_URL}feuch-rolls/`;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
type Camera = { zoom: number; x: number; y: number };
const initialView = (id: SceneId): Camera => ({ zoom: 1, x: .5, y: id === "shop-interior" ? .60 : id==="shop" ? .56 : .5 });
// Contain the actual portrait master where there is room. For a wide screen,
// frame the complete game terminal and the broadcast, rather than cropping the floor away.
const fitArtHeight = (id: SceneId, w: number, h: number, ratio: number) => id === "shop-interior"
  ? Math.min(w / ratio, h * (w > h ? 1.62 : 1))
  : Math.max(h, w / ratio);
const boundArtOffset = (offset: number, viewport: number, art: number) => art <= viewport
  ? (viewport - art) / 2 : clamp(offset, viewport - art, 0);
const cameraOffset = (viewport: number, art: number, center: number) => boundArtOffset(viewport / 2 - center * art, viewport, art);

export default function RotasPlaza({ entering, onBack, residents = [] }: Props) {
  const [hasRotas3d, setHasRotas3d] = useState(false);
  useEffect(() => {
    const request = new AbortController();
    void readRotasReceipt(import.meta.env.BASE_URL, request.signal).then(() => setHasRotas3d(true), () => {});
    return () => request.abort();
  }, []);
  const [sceneId, setSceneId] = useState<SceneId>(() => {
    const room = new URLSearchParams(location.search).get("room");
    return room === "librairie" ? "bookshop" : room === "boutiques" ? "shop" : room === "cote" ? "coast" : room === "hauteurs" ? "stairs" : "square";
  });
  const [hasInstituteWalk, setHasInstituteWalk] = useState(false);
  useEffect(() => {
    if (sceneId !== "stairs") return;
    const request = new AbortController();
    fetch(`${import.meta.env.BASE_URL}route-institut/ready.json`, { cache: "no-store", signal: request.signal })
      .then(reply => reply.ok ? reply.json() : null)
      .then(manifest => { if (!request.signal.aborted) setHasInstituteWalk(manifest?.schema === 1 && manifest.ready === true); })
      .catch(() => { if (!request.signal.aborted) setHasInstituteWalk(false); });
    return () => request.abort();
  }, [sceneId]);
  const effect = useCocktailPerception();
  const perception = effect?.intensity ?? "off";
  const scene = SCENES[sceneId];
  const dayArt = `${import.meta.env.BASE_URL}${sceneId === "bookshop" ? "feuch-institute/assets/livres.webp" : `assets/rotas/${sceneId}.webp`}`;
  const [encounterResidents, setEncounterResidents] = useState<SceneResident[] | null>(null);
  const visibleResidents = encounterResidents ?? residents;
  const [dialogueContext,setDialogueContext]=useState<{hour:number;feuch:number}>();
  const hasConversation = visibleResidents.length>0 && !["bookshop","eye-interior","tea-interior","shop-interior","shop"].includes(sceneId);
  const [dragging, setDragging] = useState(false);
  const [camera, setCamera] = useState<Camera>(()=>initialView(sceneId));
  const [size, setSize] = useState({ width: 1, height: 1 });
  const [selected, setSelected] = useState<Stop | null>(null);
  const [giftIndex,setGiftIndex] = useState<number|null>(null);
  const [christmas] = useState(() => christmasInRotas(new Date()));
  const [night, setNight] = useState(()=>{const h=new Date().getHours();return h<7||h>=19;});
  const interior = sceneId === "eye-interior" || sceneId === "tea-interior";
  const [missingNightArt, setMissingNightArt] = useState<SceneId | null>(null);
  const ownNightArt = night && interior && missingNightArt !== sceneId;
  const sceneArt = ownNightArt ? dayArt.replace(/\.webp$/, "-night.webp") : dayArt;
  const [relicAngle, setRelicAngle] = useState(0);
  useEffect(() => {
    if (window.parent !== window) return;
    let dispose: (() => void) | undefined, cancelled = false;
    const base = new URL(import.meta.env.BASE_URL, location.origin);
    const load = (file: string) => import(/* @vite-ignore */ new URL(file, base).href);
    void Promise.all([load("collection-session.js?v=pepin-roll-2"), load("collection-ui.js?v=poche-cotiere-1"), load("liquid-scenery.js?v=rotas-interiors-1")]).then(([sessions, panels, effects]) => {
      if (cancelled) return;
      const collection = sessions.createCollectionSession({ storage: localStorage });
      const bag = panels.mountCollectionUI(document, collection);
      const scenery = effects.mountLiquidScenery(document, collection);
      dispose = () => { scenery.destroy(); bag.destroy(); };
    }).catch(console.warn);
    return () => { cancelled = true; dispose?.(); };
  }, []);
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const teaCaption = sceneId === "tea-interior" && !imageLoading && !imageError;
  const [depth, setDepth] = useState(true);
  const [depthReady, setDepthReady] = useState(false);
  const [foundMosaic, setFoundMosaic] = useState(()=>readRotasFind("mosaic"));
  const [journalClue, setJournalClue] = useState(()=>readRotasFind("fragment"));
  const [eyeGaze, setEyeGaze] = useState(()=>{try{return localStorage.getItem('blacklace:eye-three-gazes')==='found'}catch{return false}});
  const revealEye=()=>{setEyeGaze(true);try{localStorage.setItem('blacklace:eye-three-gazes','found')}catch{/* private mode */}};
  const [marketInspected, setMarketInspected] = useState(()=>readRotasFind("market"));
  // Same local story as the quay and roundabout, loaded at runtime from the
  // public module used by the static promenade. Existing finds are untouched.
  const [eyeQuest, setEyeQuest] = useState<{version:number;mode:string;clues:string[];haptic:boolean} | null>(null);
  const eyeModule = useRef<any>(null);
  useEffect(()=>{
    let alive=true, sync: (()=>void)|undefined;
    const url=new URL("rotas-eye.mjs",new URL(import.meta.env.BASE_URL,location.origin)).href;
    void import(/* @vite-ignore */ url).then(module=>{
      if(!alive)return;
      eyeModule.current=module;module.installEyeStyle();
      sync=()=>setEyeQuest(module.readEye());sync();
      window.addEventListener(module.EYE_EVENT,sync);window.addEventListener("storage",sync);
    }).catch(()=>{});
    return()=>{alive=false;if(sync){window.removeEventListener(eyeModule.current.EYE_EVENT,sync);window.removeEventListener("storage",sync)}};
  },[]);
  const eyeComplete=eyeQuest?.clues.length===3;
  const eyeStarted=!!eyeQuest&&eyeQuest.mode!=="new";
  const eyeResonant=(id:string)=>eyeQuest?.mode==="active"&&((id==="fountain"&&!eyeQuest.clues.includes("fontaine"))||(id==="eye-mosaic"&&!eyeQuest.clues.includes("maison")));
  const showEye=(id?:string)=>{const module=eyeModule.current;if(!module||!root.current)return;module.openEyeJournal(root.current,{clue:id?module.CLUES.find((c:{id:string})=>c.id===id):null,source:document.activeElement});};
  const collectedFinds = Number(foundMosaic)+Number(journalClue)+Number(marketInspected)+Number(eyeGaze)+Number(eyeComplete);
  const [servedTea, setServedTea] = useState(false);
  const viewport = useRef<HTMLDivElement>(null);
  // Private optical pilot: the ordinary panorama and its navigation remain the default.
  const [waterPreview] = useState(() => new URLSearchParams(location.search).get("livingfx") === "1");
  const waterArt = useRef<HTMLImageElement>(null);
  const waterCanvas = useRef<HTMLCanvasElement>(null);
  const waterMotion = useRef<Record<string, unknown>>({});
  const waterController = useRef<{ setMotion(detail: Record<string, unknown>): void; destroy(): void }>();
  const waterEnabled = waterPreview && (sceneId === "square" || sceneId === "coast") && !imageLoading && !imageError;
  useEffect(() => {
    if (!waterEnabled) return;
    const image = waterArt.current, canvas = waterCanvas.current;
    if (!image || !canvas) return;
    let alive = true;
    const base = new URL(import.meta.env.BASE_URL, location.origin);
    const load = (file: string) => import(/* @vite-ignore */ new URL(file, base).href);
    void Promise.all([load("livingfx-water.mjs"), load("rotas-water-profile.mjs")]).then(([engine, profiles]) => {
      if (!alive || !image.isConnected || !canvas.isConnected) return;
      const layer = engine.createWaterLayer(canvas, { image, profile: profiles.ROTAS_WATER[sceneId],
        motion: profiles.rotasWaterMotion(waterMotion.current), onStatus: (status: string) => { canvas.dataset.waterStatus = status; } });
      if (layer) waterController.current = { setMotion(detail) { layer.setMotion(profiles.rotasWaterMotion(detail)); }, destroy: () => layer.destroy() };
    }).catch(() => { if (alive) canvas.dataset.waterStatus = "unavailable"; });
    return () => { alive = false; waterController.current?.destroy(); waterController.current = undefined; };
  }, [waterEnabled, sceneId, sceneArt]);
  const paths = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    let alive = true;
    let encounters: { destroy(): void; open(id: string): boolean } | undefined;
    const base = new URL(import.meta.env.BASE_URL, location.origin);
    void import(/* @vite-ignore */ new URL("resident-encounters.js?v=inline-npc-1", base).href).then(module => {
      if (alive && viewport.current) encounters = module.mountResidentEncounters(viewport.current, {
        place: "rotas", showMarkers: false, listOnly:true, url: import.meta.env.VITE_SHERLOCK_PUBLIC_FEED_URL, base,
        onResidents: (rows,context) => {setDialogueContext(context);setEncounterResidents(rows.map(row => ({actor:row.id,name:row.name,activity:row.activityLabel,occupation:row.occupation,encounter:row.encounter})));},
      });
    }).catch(console.warn);
    return () => { alive = false; encounters?.destroy(); };
  }, []);
  const ambience = useRef<{ destroy(): void; setSoundScene(id: string): void }>();
  const soundScene = sceneId === "eye-interior" || sceneId === "tea-interior" ? sceneId : "rotas";
  const currentSoundScene = useRef(soundScene);
  currentSoundScene.current = soundScene;
  useEffect(() => {
    let alive = true;
    const element = viewport.current;
    const syncLight = (event: Event) => {
      const detail = (event as CustomEvent<{ night: boolean } & Record<string, unknown>>).detail;
      setNight(detail.night); waterMotion.current = detail; waterController.current?.setMotion(detail);
    };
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
  const baseHeight = fitArtHeight(sceneId, size.width, size.height, scene.ratio);
  const baseWidth = baseHeight * scene.ratio;
  const width = baseWidth * camera.zoom;
  const height = baseHeight * camera.zoom;
  const offsetX = cameraOffset(size.width, width, camera.x);
  const offsetY = cameraOffset(size.height, height, camera.y);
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
    if (paths.current) paths.current.open = false;
    if (id === sceneId) { reset(); return; }
    if (id === "bookshop" || sceneId === "bookshop" || id === "shop" || sceneId === "shop" || id === "coast" || sceneId === "coast" || id === "stairs" || sceneId === "stairs") {
      const address = new URL(location.href);
      if (id === "bookshop") address.searchParams.set("room", "librairie");
      else if (id === "shop") address.searchParams.set("room", "boutiques");
      else if (id === "coast") address.searchParams.set("room", "cote");
      else if (id === "stairs") address.searchParams.set("room", "hauteurs");
      else address.searchParams.delete("room");
      history.replaceState(history.state, "", address);
    }
    setSceneId(id); setServedTea(false); setSelected(null);
    setCamera(initialView(id)); setImageError(false); setImageLoading(true);
    setDepthReady(false);
    resetLook();
    pointers.current.clear(); gesture.current = null; setDragging(false);
    requestAnimationFrame(() => {
      const view = viewport.current;
      if (id === "shop-interior" && view) {
        view.scrollLeft = view.scrollTop = 0;
        view.focus({ preventScroll: true });
      } else view?.focus();
    });
  }
  function openNotebook() {
    setSelected({id:"field-notebook",label:"Carnet de Rotas",x:50,y:50,description:"Tes relevés et indices, conservés sur cet appareil."});
    paths.current?.removeAttribute("open");
    requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>(".rv-note-close")?.focus());
  }
  function observe(stop: Stop) {
    if (stop.destination) { go(stop.destination); return; }
    if (stop.id === "tea-residents" || stop.inDecor) {
      setRelicAngle(0);
      setSelected(stop);
      requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>(".rv-note-close")?.focus());
      return;
    }
    setSelected(stop);
    setCamera({ zoom: 1.65, x: stop.x / 100, y: stop.y / 100 });
  }
  function zoom(delta: number) { setCamera(value => ({ ...value, zoom: clamp(value.zoom + delta, 1, 2.5) })); }
  function reset() { setCamera(initialView(sceneId)); setSelected(null); resetLook(); }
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
    if ((event.target as HTMLElement).closest("button,video,a") || event.button > 0) return;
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
    const startX = cameraOffset(size.width, baseWidth * initial.camera.zoom, initial.camera.x);
    const startY = cameraOffset(size.height, baseHeight * initial.camera.zoom, initial.camera.y);
    const rect = event.currentTarget.getBoundingClientRect();
    const px = initial.x - rect.left, py = initial.y - rect.top;
    const nextX = px - (px - startX) * nextZoom / initial.camera.zoom + metrics.x - initial.x;
    const nextY = py - (py - startY) * nextZoom / initial.camera.zoom + metrics.y - initial.y;
    setCamera({ zoom: nextZoom, x: (size.width / 2 - boundArtOffset(nextX, size.width, w)) / w, y: (size.height / 2 - boundArtOffset(nextY, size.height, h)) / h });
  }
  function pointerEnd(event: ReactPointerEvent<HTMLDivElement>) { pointers.current.delete(event.pointerId); setDragging(pointers.current.size > 0); if (!pointers.current.size && !face.current?.active) resetLook(); startGesture(); }

  return (
    <section ref={root} role="dialog" aria-modal="true" aria-labelledby="rotas-visit-title"
      data-island-embedded={window.parent!==window?"true":undefined} data-lighting={night ? "night" : "day"} data-scene={sceneId} data-rotas-interior={interior || undefined} data-own-night-art={ownNightArt || undefined} data-cocktail-flow={perception} data-cocktail-vision={effect?.vision}
      style={cocktailStyle(effect?.vision, perception)}
      className={`rotas-visit bl-inline-layout ${dragging ? "rv-is-dragging" : ""} ${night ? "rotas-visit--night" : ""} ${entering ? "rotas-visit--entering" : ""}`}
      onPointerDownCapture={event => {
        if (paths.current?.open && !paths.current.contains(event.target as Node)) paths.current.open = false;
      }}
      onKeyDown={event => {
        if (event.key === "Escape") { event.stopPropagation(); if (paths.current?.open) { paths.current.open = false; paths.current.querySelector("summary")?.focus(); return; } if (selected) reset(); else if (sceneId !== "square") go(sceneId === "tea-interior" ? "tea" : sceneId === "shop-interior" ? "shop" : "square"); else onBack(); }
        if (event.key === "Tab") {
          const items = Array.from(root.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [href], [tabindex="0"]') ?? []).filter(el => el.getClientRects().length > 0);
          const first = items[0], last = items[items.length - 1];
          if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
          else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        }
      }}>
      <div className="bl-inline-scene">
      <SherlockCaption place="rotas" />
      <CocktailFlow id="rotas-cocktail-flow" normal={perception === "normal"} vision={effect?.vision}/>
      <div ref={viewport} className="rv-viewport" tabIndex={0} aria-label="Décor de Rotas. Flèches pour déplacer la vue, plus et moins pour zoomer, touche Origine pour recentrer."
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} onLostPointerCapture={pointerEnd}
        onScroll={event => {
          // Panning is controlled by our camera, not native scrolling. On older
          // browsers a focused door/control can scroll an overflow:hidden scene.
          if (sceneId === "shop-interior" && (event.currentTarget.scrollLeft || event.currentTarget.scrollTop)) {
            event.currentTarget.scrollLeft = event.currentTarget.scrollTop = 0;
          }
        }}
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
        {sceneId === "shop-interior" && <div className="rv-shop-room-backdrop" aria-hidden="true" style={{ backgroundImage: `url("${sceneArt}")` }} />}
        {size.width > 1 && size.height > 1 && <div className={`rv-canvas ${perspective ? "rv-canvas--perspective" : "rv-canvas--face-flat"}`}
          style={{ width, height, "--rv-camera-x": `${offsetX}px`, "--rv-camera-y": `${offsetY}px` } as CSSProperties}>
          <img ref={waterArt} key={sceneArt} src={sceneArt} alt={scene.subtitle} className="rv-scene" draggable={false}
            onLoad={() => setImageLoading(false)} onError={() => { if (ownNightArt) setMissingNightArt(sceneId); else { setImageError(true); setImageLoading(false); } }} />
           {waterEnabled && <canvas key={`livingfx-${sceneArt}`} ref={waterCanvas} className="rv-scene rv-livingfx-water" aria-hidden="true" style={{ pointerEvents: "none" }} />}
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
          {!imageLoading && !imageError && <RotasCarnival scene={sceneId} night={night}/>}
          {christmas && sceneId === "square" && !imageLoading && !imageError && <>
            <RotasFestiveLights night={night}/>
            <RotasChristmasTree onParcels={()=>{setGiftIndex(null);setSelected({id:"christmas-parcels",label:"Les cadeaux du sapin",x:64,y:75,description:"Trois paquets ont été déposés cette nuit. Ils portent tous un petit mot, mais aucun destinataire."});requestAnimationFrame(()=>root.current?.querySelector<HTMLButtonElement>(".rv-note-close")?.focus());}}/>
          </>}
          {sceneId === "square" && <div className="rv-water" style={{ left: "51%", top: "61%" }} aria-hidden="true"><i /><i /><i /></div>}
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
          {sceneId === "shop-interior" && !imageLoading && !imageError && <><RotasShopSignal /><GameTerminal /></>}
          {sceneId === "shop" && !imageLoading && !imageError && <RbsStation night={night}/>}
          {sceneId === "shop" && (
            <a href={PEPIN_SHOP} className="rv-pepin-sign" aria-label="Feuch Rolls chez Pépin"
              title="Feuch Rolls · Entrer chez Pépin">
              <strong>Feuch Rolls</strong><small>Chez Pépin</small>
            </a>
          )}
          {scene.stops.filter(stop => stop.inDecor && !imageLoading && !imageError && (stop.id !== "eye-artifact" || !journalClue)).map(stop => (
            <button type="button" className={`rv-decor-find rv-decor-find--${stop.inDecor}${stop.id === "tea-frequency-flyer" ? " rv-decor-find--frequency" : ""}`} key={stop.id}
              style={{ left: `${stop.x}%`, top: `${stop.y}%` }}
              aria-label={stop.label} onClick={() => observe(stop)}><i aria-hidden="true" /></button>
          ))}
          {sceneId==="eye-interior"&&!imageLoading&&!imageError&&eyeResonant("eye-mosaic")&&<button type="button" className="rv-eye-dome-marker" style={{left:"50%",top:"20%"}} aria-label="Observer la résonance sous le dôme" onClick={()=>showEye("maison")}><span className="eye-sigil" aria-hidden="true"/></button>}
          {scene.stops.filter(stop => !stop.inDecor).filter(stop => stop.id === "shop-door" ? shopDoorOnScreen : stop.id === "shop" ? shopSignOnScreen : stop.id === "bookshop-door" ? bookshopSignOnScreen : true).map((stop) => <button key={stop.id} type="button" data-route={stop.destination} className={`rv-hotspot ${eyeResonant(stop.id) && stop.id==="fountain" ? "rv-eye-resonant" : ""} ${stop.id === "tea-exit" ? "rv-tea-door" : ""} ${selected?.id === stop.id ? "is-selected" : ""} ${stop.destination ? "rv-waypoint" : "rv-observation"} ${stop.id === "shop-door" ? "rv-shop-door" : stop.id === "bookshop-door" ? "rv-bookshop-door" : ""}`}
            style={{ left: stop.id === "shop-door" || stop.id === "shop" ? stop.x / 100 * width : clamp(stop.x / 100 * width, -offsetX + 54, -offsetX + size.width - 54), top: stop.id === "shop-door" || stop.id === "shop" ? stop.y / 100 * height : clamp(stop.y / 100 * height, -offsetY + 82, -offsetY + size.height - 95) }} onClick={() => observe(stop)} aria-label={stop.label} title={stop.label}>
            <span aria-hidden="true">{stop.destination ? (stop.id.endsWith("-exit") ? "←" : "→") : "·"}</span><strong>{stop.destination ? (stop.id.endsWith("-exit") ? `Retour · ${WALK_LABELS[stop.destination]}` : WALK_LABELS[stop.destination]) : stop.label}</strong>
          </button>)}

        </div>}
      </div>
      <div className="rv-vignette" aria-hidden="true" />
      {sceneId === "bookshop" && <RotasBookshop onExit={() => go("square")}/> }
      <header className="rv-header"><button className="rv-full" aria-label="Plein écran" onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});else void root.current?.requestFullscreen?.().catch(()=>{});}}>⛶</button>
        <a ref={back} href={`${import.meta.env.BASE_URL}${new URLSearchParams(location.search).get("from")==="porsa-rotas"?"porsa-rotas/#rond":"port/"}`} className="rv-back" aria-label={new URLSearchParams(location.search).get("from")==="porsa-rotas"?"← Rond-point de Porsa Rotas":"← Port de Porsa Rotas"}>{new URLSearchParams(location.search).get("from")==="porsa-rotas"?"← Rond-point de Porsa Rotas":"← Port de Porsa Rotas"}</a>
        <div><span className="rv-eyebrow">BLACKLACE · PROMENADE</span><h1 id="rotas-visit-title">{scene.title}</h1></div>
        <details className="rv-tools"><summary aria-label="Réglages de la promenade">☷</summary><div className="rv-atmosphere">
          <button ref={faceButton} type="button" aria-pressed="false">◎ Visage</button>
          {sceneId === "square" && depthReady && <button data-depth-toggle type="button" aria-pressed={depth} onClick={() => { resetLook(); setDepth(!depth); }}>Profondeur</button>}
        </div></details>
      </header>
      {(imageLoading || imageError) && <p className="rv-image-status" role="status">{imageError ? "Le décor n’a pas pu être chargé. Les étapes restent accessibles dans « Chemins »." : "Ouverture du passage…"}</p>}
      <div className="rv-camera" style={{display:"none"}} aria-label="Commandes de la vue"><button type="button" aria-label="Zoom avant" disabled={camera.zoom >= 2.5} onClick={() => zoom(.25)}>+</button><output aria-label="Niveau de zoom">{Math.round(camera.zoom * 100)} %</output><button type="button" aria-label="Zoom arrière" disabled={camera.zoom <= 1} onClick={() => zoom(-.25)}>−</button><button type="button" aria-label="Recentrer la vue" onClick={reset}>⌖</button></div>
      {selected && <aside className="rv-note" data-find={["stalls","fountain","eye-artifact","tea-copper","tea-flyer","tea-frequency-flyer","eye-flyer","field-notebook"].includes(selected.id)?selected.id:undefined} aria-label={selected.id === "tea-residents" ? "Habitants de Rotas" : "Détail du lieu"}>
        <button className="rv-note-close" type="button" aria-label="Fermer le détail" onClick={()=>setSelected(null)}>×</button>
        {selected.id === "field-notebook" ? <>
          <span className="rv-eyebrow">CARNET DE TERRAIN · ROTAS</span><h2>Mes trouvailles</h2><p>{collectedFinds} {collectedFinds===1?"trace conservée":"traces conservées"} sur cet appareil.</p>
          <div className="rv-find-journal">
            {marketInspected&&<article><RotasFindVisual kind="market" revealed/><div><strong>Le marché</strong><p>Croquis des auvents, des étals et de la fontaine.</p></div></article>}
            {foundMosaic&&<article><RotasFindVisual kind="mosaic" revealed/><div><strong>La spirale du bassin</strong><p>Un motif relevé sur place, sans emporter de fragment.</p></div></article>}
            {journalClue&&<article><RotasFindVisual kind="fragment" revealed/><div><strong>L’éclat de la Maison de l’Œil</strong><p>Au revers, une deuxième spirale tourne à contre-courant.</p></div></article>}
            {eyeGaze&&<article className="rv-find-journal-text"><div><strong>Le secret des trois regards</strong><p>Le secret de l’astrolabe a été découvert.</p></div></article>}
            {eyeStarted&&<section className="eye-field-journal" aria-label="L’Œil égaré de Rotas">
              <img src={eyeModule.current?.coinArt} alt="Pièce de cuivre gravée d’un œil"/>
              <strong>L’Œil égaré de Rotas · {eyeQuest?.clues.length}/3</strong>
              {eyeComplete?<blockquote className="eye-memory">{eyeModule.current?.MEMORY}</blockquote>:<p>{eyeQuest?.mode==="paused"?"Découverte mise de côté.":eyeModule.current?.nextHint(eyeQuest)}</p>}
              <button type="button" onClick={()=>showEye()}>Relire les traces de l’Œil</button>
            </section>}
          </div>
        </> : selected.id === "tea-residents" ? <>
          <span className="rv-eyebrow">RUE DES BOUTIQUES</span>
          <h2>Habitants de Rotas</h2>
          <p>Pour trouver Pépin, suivez la rue vers la mer, juste après Pro.Hibited.</p>
          <div className="rv-interaction">
            <a className="rv-shop-route rv-pepin-path" href={PEPIN_SHOP}>Feuch Rolls · Chez Pépin</a>
          </div>
          <p>{visibleResidents.length
            ? "À retrouver sur la place — " + visibleResidents.map(row => row.name).join(", ")
            : "Aucune autre rencontre annoncée pour le moment."}</p>
          <button type="button" onClick={() => go("square")}>Retrouver la place</button>
        </> : <><span className="rv-eyebrow">{selected.inDecor ? "TROUVAILLE · ROTAS" : "CARNET DE TERRAIN · ROTAS"}</span><h2>{selected.label}</h2><p>{selected.description}</p>{selected.id === "christmas-parcels" && <div className="rv-festive-parcels">
          <div className="rv-interaction">{CHRISTMAS_PARCELS.map((parcel,i)=><button key={parcel.title} type="button" aria-pressed={giftIndex===i} onClick={()=>setGiftIndex(i)}>{parcel.title}</button>)}</div>
          {giftIndex!==null&&<div role="status" className="rv-festive-letter"><strong>De : {CHRISTMAS_PARCELS[giftIndex].from}</strong><p>{CHRISTMAS_PARCELS[giftIndex].note}</p></div>}
        </div>}{selected.id === "tea-flyer" && <><RotasFindVisual kind="flyer"/><a className="rv-shop-route" href={PEPIN_SHOP}>Trouver la boutique de Pépin →</a></>}{selected.id === "tea-frequency-flyer" && <><img className="bl-frequency-detail-art" src={`${import.meta.env.BASE_URL}assets/events/feuch-frequency-flyer.svg`} alt=""/><button type="button" onClick={() => go("tea")}>Revenir aux terrasses ↗</button></>}{selected.id === "eye-flyer" && <><RotasFindVisual kind="archive"/><a className="rv-shop-route" href={appLinks.feebeletteReboot} target="_blank" rel="noopener noreferrer">Découvrir les séances Fée Belette RBS ↗</a></>}{selected.id === "eye-instrument" && <EyeAstrolabe revealed={eyeGaze} onReveal={revealEye} />}{selected.id === "tea-copper" && <div className="rv-find-detail">
          <button type="button" className="rv-find-object" aria-label="Tourner la théière" onClick={()=>setRelicAngle(a=>(a+1)%4)}><RotasFindVisual kind="copper" angle={relicAngle} revealed={relicAngle===2}/></button>
          <p role="status" className="rv-find-caption">{relicAngle===2?"Dans le cuivre, une voile traverse une baie qu’on ne voit depuis aucune fenêtre.":"Effleure la théière : le reflet glisse sur le cuivre."}</p>
          <span className="rv-find-gesture">↻ Toucher pour tourner · {relicAngle+1}/4</span>
        </div>}{selected.id === "eye-artifact" && <div className="rv-find-detail">
          <button type="button" className="rv-find-object" aria-label="Tourner le fragment" onClick={()=>setRelicAngle(a=>Math.min(3,a+1))}><RotasFindVisual kind="fragment" angle={relicAngle} revealed={relicAngle===3}/></button>
          <p className="rv-find-caption" role="status">{relicAngle===3?"Au revers, une deuxième spirale apparaît. Elle tourne à contre-courant.":"Tourne le fragment du bout du doigt. Les cassures cachent peut-être une autre face."}</p>
          {relicAngle<3?<span className="rv-find-gesture">↻ Toucher pour retourner · {relicAngle+1}/4</span>:<button className="rv-find-action" type="button" disabled={journalClue} onClick={()=>{setJournalClue(true);saveRotasFind("fragment");}}>{journalClue?"Indice consigné ✓":"Consigner l’indice"}</button>}
        </div>}{sceneId === "square" && selected.id === "fountain" && <div className="rv-find-detail">
          <RotasFindVisual kind="mosaic" revealed={foundMosaic}/>
          <p className="rv-find-caption">{foundMosaic?"Le relevé garde la trace de la spirale. La mosaïque reste au bord du bassin.":"Sur la pierre, la spirale s’interrompt à deux endroits. Fais-en un relevé avant de poursuivre."}</p>
          <button className="rv-find-action" type="button" onClick={()=>{setFoundMosaic(true);saveRotasFind("mosaic");}} disabled={foundMosaic}>{foundMosaic?"Motif relevé ✓":"Relever le motif dans le carnet"}</button>
        </div>}{eyeResonant(selected.id)&&<div className="rv-interaction"><p>La pièce de cuivre frémit près de ce motif.</p><button type="button" onClick={()=>showEye(selected.id==="fountain"?"fontaine":"maison")}>Écouter la résonance de l’Œil</button></div>}{sceneId === "market" && selected.id === "stalls" && <div className="rv-find-detail">
          <RotasFindVisual kind="market" revealed={marketInspected}/>
          <p className="rv-find-caption" role="status">{marketInspected?"Le croquis est terminé : auvents rayés, étals et fontaine. Même ici, la spirale de Rotas revient.":"Ouvre ton carnet : quelques traits suffisent à retenir les couleurs et les formes de cette place."}</p>
          <button className="rv-find-action" type="button" disabled={marketInspected} onClick={()=>{setMarketInspected(true);saveRotasFind("market");}}>{marketInspected?"Croquis consigné ✓":"Dessiner les étals"}</button>
        </div>}</>}
      </aside>}
      <footer className="rv-footer" hidden={sceneId === "bookshop"}>
        {sceneId === "coast" && <><a className="rv-shop-route" href={`${import.meta.env.BASE_URL}petit-port-rotas/index.html?scene=sortie&phase=${night ? "night" : "day"}`}>Petit port ↗</a><a className="rv-shop-route" href={`${import.meta.env.BASE_URL}rotas-cote/`}>Longer les maisons blanches ↗</a></>}
        {sceneId === "stairs" && hasInstituteWalk && <a className="rv-shop-route" href={`${import.meta.env.BASE_URL}route-institut/`}>Vers l’Institut du Feuch</a>}
        {sceneId === "square" && (!bookshopSignOnScreen || christmas) && <button className={`rv-shop-route rv-bookshop-route ${bookshopSignOnScreen ? "rv-bookshop-seasonal" : ""}`} type="button" aria-label="Librairie de Rotas" onClick={() => go("bookshop")}>Librairie</button>}
        {sceneId === "square" && !shopSignOnScreen && <button className="rv-shop-route" type="button" aria-label="Rue des boutiques" onClick={() => go("shop")}>Boutiques →</button>}
        {sceneId === "shop" && !shopDoorOnScreen && <button className="rv-shop-route" type="button" aria-label="Entrer dans la boutique" onClick={() => go("shop-interior")}>Entrer →</button>}
        {(sceneId === "tea" || sceneId === "shop") && <button className="rv-shop-route rv-return-place" type="button" aria-label="Retour à la place" onClick={() => go("square")}>← Place</button>}
        {sceneId === "shop-interior" && <button className="rv-shop-route" type="button" aria-label="← Rue des boutiques" onClick={() => go("shop")}>← Rue</button>}
        {(foundMosaic || marketInspected || journalClue || eyeGaze) && <span className="rv-journal" role="status">Carnet · {foundMosaic ? "1 motif relevé" : "0 motif relevé"} · {marketInspected ? "1 croquis" : "0 croquis"}{journalClue && " · 1 indice de la Maison de l’Œil"}{eyeGaze && " · Secret des trois regards"}</span>}
        <details className="rv-paths" ref={paths}>
          <summary>⌁ Chemins</summary>
          <nav className="rv-stops" aria-label="Étapes de la promenade">{sceneId === "square" && hasRotas3d && <a className="rv-shop-route" style={{minHeight:44,display:"inline-flex",alignItems:"center"}} href={`${import.meta.env.BASE_URL}${ROTAS_VISIT}`}>Rotas en 3D →</a>}{SCENE_IDS.map(id => <button key={id} type="button" aria-current={sceneId === id ? "location" : undefined} onClick={event => { go(id); event.currentTarget.closest("details")?.removeAttribute("open"); }}>{PATH_LABELS[id]}</button>)}
            {(collectedFinds>0||eyeStarted) && <button type="button" className="rv-find-notebook-link" onClick={openNotebook}>Carnet · {collectedFinds} {collectedFinds===1?"trouvaille":"trouvailles"}</button>}
            <a className="rv-shop-route rv-pepin-path" href={PEPIN_SHOP}>Feuch Rolls · Pépin</a>
          </nav>
        </details>
      </footer>
      </div>
      {hasConversation&&<SceneDialogue place="rotas" residents={visibleResidents} context={dialogueContext}/>}
      {teaCaption&&<p className="rv-tea-dialogue bl-inline-conversation bl-inline-tea" role="status">
        <span>La serveuse</span>
        {!servedTea
          ? "« Une infusion de feuline marbré ? Les rayures remontent quand on ment. C’est pour ça que le maire prend toujours un café. »"
          : "« Les marbrures remontent déjà, et tu n’as rien dit. Au fait, Pépin a laissé un papier sous la soucoupe de gauche. »"}
      </p>}
    </section>
  );
}

