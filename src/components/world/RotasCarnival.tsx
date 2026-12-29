import { useEffect, useRef, useState } from "react";
import type { RotasSceneId } from "@/data/rotasLighting";
import "./rotas-carnival.css";

type ScenicEvent = { id: string; startMs: number; endMs: number; timeLabel: string; label: string };
type ScenicClock = (now?: number) => ScenicEvent | null;

function useCalendarDecorEvent(selector: string) {
  const [event, setEvent] = useState<ScenicEvent | null>(null);
  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const url = new URL("blacklace-events.mjs", new URL(import.meta.env.BASE_URL, location.origin));
    // The local calendar is the only authority; missing/invalid data means no parade.
    void import(/* @vite-ignore */ url.href).then((manifest) => {
      if (disposed || typeof manifest[selector] !== "function") return;
      const active: ScenicClock = manifest[selector];
      const sync = () => {
        if (disposed) return;
        try {
          const now = Date.now();
          const item = active(now);
          setEvent(item?.id && Number.isFinite(item.startMs) && Number.isFinite(item.endMs) &&
            now >= item.startMs && now < item.endMs ? item : null);
        } catch { setEvent(null); }
      };
      sync();
      timer = setInterval(sync, 500);
      document.addEventListener("visibilitychange", sync);
      removeSync = () => document.removeEventListener("visibilitychange", sync);
    }).catch(() => { if (!disposed) setEvent(null); });
    let removeSync: (() => void) | undefined;
    return () => { disposed = true; if (timer !== undefined) clearInterval(timer); removeSync?.(); };
  }, [selector]);
  return event;
}

type LanternTone = "warm" | "cool" | "violet";
function Lantern({tone}: {tone: LanternTone}) {
  const [outer, paper, rim] = tone === "warm" ? ["#b84c21", "#ffe4a0", "#f7b347"] : tone === "cool" ? ["#196b83", "#b7ffdf", "#66d9c9"] : ["#644982", "#ffd6ef", "#df8de3"];
  return <g>
    <path d="M0 -31V-23M0 22V32" stroke="#ad995f" strokeWidth="2"/>
    <path d="M0 -24C-30 -17 -24 13 0 23C24 13 30 -17 0 -24Z" fill={outer} stroke={rim} strokeWidth="1.7"/>
    <path d="M0 -24C-13 -14 -12 12 0 23C12 12 13 -14 0 -24Z" fill={paper} stroke={rim} strokeWidth="1.4"/>
    <path d="M-22 -8Q0 3 22 -8M-18 10Q0 19 18 10" fill="none" stroke={rim} strokeWidth="1.4"/>
    <path d="M0 0L-5 8H5Z" fill={outer}/>
    <path d="M-4 29L-8 39M0 30V42M4 29L8 39" stroke={rim} strokeWidth="1.6"/>
  </g>;
}

function MaskFloat() {
  return <g>
    <ellipse cx="0" cy="5" rx="66" ry="12" fill="#141e26" opacity=".34"/>
    <path d="M-58 -11Q0 -25 58 -11L46 4H-46Z" fill="#503c43" stroke="#d1a569" strokeWidth="2"/>
    <path d="M-46 -7Q0 9 46 -7" fill="none" stroke="#63b6b5" strokeWidth="2"/>
    <circle cx="-38" cy="0" r="8" fill="#352b37" stroke="#d1a569"/><circle cx="38" cy="0" r="8" fill="#352b37" stroke="#d1a569"/>
    <path d="M0 -95C-14 -119 -36 -117 -40 -88C-70 -83 -63 -51 -39 -43C-27 -12 -8 -34 0 -29C8 -34 27 -12 39 -43C63 -51 70 -83 40 -88C36 -117 14 -119 0 -95Z" fill="#d58a45" stroke="#f8d499" strokeWidth="2.4"/>
    <path d="M-43 -72Q0 -111 43 -72Q0 -43 -43 -72Z" fill="#543a57" stroke="#ffd394" strokeWidth="3"/>
    <circle cy="-72" r="13" fill="#65c7bb" stroke="#e0fff3" strokeWidth="2"/>
    <circle cy="-72" r="6" fill="#16353f"/><circle cx="-2" cy="-76" r="2.7" fill="#fff9d6"/>
    <path d="M-27 -48L0 -38L27 -48M-39 -87L-32 -98M39 -87L32 -98M0 -117V-97" fill="none" stroke="#725575" strokeWidth="3"/>
    <path d="M-17 -41Q0 -17 17 -41" fill="none" stroke="#ffe0a2" strokeWidth="2"/>
    <path d="M-45 -13L-31 -32M45 -13L31 -32" stroke="#ac8d61" strokeWidth="2.5"/>
  </g>;
}

function MothFloat() {
  return <g>
    <ellipse cx="0" cy="4" rx="70" ry="11" fill="#141e26" opacity=".32"/>
    <path d="M-42 -12H42L34 3H-34Z" fill="#325a66" stroke="#d8b178" strokeWidth="2"/>
    <path d="M0 -98V-12" stroke="#d7a364" strokeWidth="3"/>
    <path d="M-4 -74C-34 -135 -69 -116 -67 -83C-63 -56 -28 -55 -8 -61C-44 -52 -47 -20 -21 -33L0 -53C21 -26 45 -22 45 -45C42 -58 23 -61 8 -61C28 -55 63 -56 67 -83C69 -116 34 -135 4 -74Z" fill="#6a5a86" stroke="#e1a3e6" strokeWidth="2.5"/>
    <path d="M-6 -76Q-37 -111 -55 -92Q-31 -89 -13 -64M6 -76Q37 -111 55 -92Q31 -89 13 -64M-5 -58L-26 -40M5 -58L26 -40" fill="none" stroke="#9cf9df" strokeWidth="2.3"/>
    <circle cx="-48" cy="-84" r="6" fill="#ffa1cd"/><circle cx="48" cy="-84" r="6" fill="#ffa1cd"/>
    <ellipse cy="-65" ry="23" rx="6" fill="#d7a16d" stroke="#f4dc99" strokeWidth="1.4"/>
    <path d="M-2 -86Q-7 -101 -16 -101M2 -86Q7 -101 16 -101" fill="none" stroke="#f1ca97" strokeWidth="1.6"/>
    <circle cy="-88" r="4" fill="#f3d9a8"/>
    <path d="M-25 -5H25" stroke="#74c6b7" strokeWidth="2"/>
  </g>;
}

function LanternFloat() {
  return <g>
    <ellipse cx="0" cy="5" rx="58" ry="9" fill="#141e26" opacity=".32"/>
    <path d="M-52 -12H52L44 4H-44Z" fill="#92653c" stroke="#eac083" strokeWidth="2"/>
    <path d="M0 -14V-104M0 -105Q-28 -99 -43 -77M0 -105Q28 -99 43 -77" fill="none" stroke="#a77c49" strokeWidth="3"/>
    <g transform="translate(-39 -57) scale(.8)"><Lantern tone="cool"/></g>
    <g transform="translate(39 -57) scale(.8)"><Lantern tone="violet"/></g>
    <g transform="translate(0 -79)"><Lantern tone="warm"/></g>
    <path d="M-45 -9L-17 -25L0 -15L17 -25L45 -9" fill="none" stroke="#deaa67" strokeWidth="2"/>
  </g>;
}

type FloatArt = "lantern" | "mask" | "moth";
type SceneLayout = {
  height: number;
  floats: readonly (readonly [x: number, y: number, scale: number, art: FloatArt])[];
  lights: readonly (readonly [x: number, y: number, tone: LanternTone])[];
  motes: readonly (readonly [x: number, y: number])[];
  lampScale: number;
  moteScale: number;
};
type CarnivalOptions = {
  calendarSelector: string;
  layouts: Partial<Record<RotasSceneId, SceneLayout>>;
};

/**
 * Reuse the parade without another timed renderer:
 * - calendarSelector names a function exported by the shared public calendar.
 *   Only that calendar controls visibility, event ID, date and duration.
 * - layouts is the scene mask, with authored SVG master coordinates (width=1000,
 *   height follows image ratio), float artwork/scale, lamp tone, and moth anchors.
 * - select original art using "lantern", "mask", "moth"; expand FloatArt and
 *   FLOAT_ARTWORK for additional hand-drawn props. No runtime overlays or routes.
 * All overlays retain the existing view's camera and reduced-motion behavior.
 */
const ROTAS_CARNIVAL_OPTIONS: CarnivalOptions = {
  calendarSelector: "activeCarnivalEvent",
  layouts: {
    square: { height: 750, floats: [[382, 563, .64, "lantern"], [505, 599, .78, "mask"], [627, 552, .55, "moth"]], lights: [[386, 456,"warm"],[454, 399,"cool"],[549, 433,"violet"],[624, 415,"warm"]], motes: [[411,520],[470,510],[552,510],[596,490],[515,448],[356,486]], lampScale:.43, moteScale:.75 },
    shop: { height: 1778, floats: [[321, 1095, 1.15,"lantern"], [514, 1170, 1.45,"mask"], [695, 1061, .95,"moth"]], lights: [[250,797,"warm"],[407,760,"cool"],[588,795,"violet"],[743,751,"warm"]], motes:[[290,980],[462,940],[638,990],[730,915],[523,865],[353,890]], lampScale:.65, moteScale:1.25 },
  },
};
const FLOAT_ARTWORK = { lantern: LanternFloat, mask: MaskFloat, moth: MothFloat } as const;

export default function RotasCarnival({scene, night, options=ROTAS_CARNIVAL_OPTIONS}: {scene: RotasSceneId; night: boolean; options?: CarnivalOptions}) {
  const layout = options.layouts[scene];
  if (!layout) return null;
  return <TimedParade key={options.calendarSelector} layout={layout} night={night} scene={scene} selector={options.calendarSelector}/>;
}

function TimedParade({layout, night, scene, selector}: {layout: SceneLayout; night: boolean; scene: RotasSceneId; selector: string}) {
  const event = useCalendarDecorEvent(selector);
  if (!event) return null;
  return <><svg className="rv-carnival" aria-hidden="true" focusable="false" data-rotas-carnival={event.id} data-night={night}
      viewBox={`0 0 1000 ${layout.height}`} preserveAspectRatio="none">
    <g className="rv-carnival-lamps">
      {layout.lights.map(([x,y,tone],i) => <g key={i} transform={`translate(${x} ${y}) scale(${layout.lampScale})`}>
        <circle cy="-1" r="36" fill="#ffc978" opacity=".11"/><Lantern tone={tone}/>
      </g>)}
    </g>
    {layout.floats.map(([x,y,scale,art],i) => {const Artwork=FLOAT_ARTWORK[art];return <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="rv-carnival-float" style={{animationDelay:`-${i*5}s`}}>
        <Artwork/>
      </g>
    </g>})}
    <g className="rv-carnival-motes">
      {layout.motes.map(([x,y],i)=><g key={i} transform={`translate(${x} ${y}) scale(${layout.moteScale})`}>
        <g className="rv-carnival-mote" style={{animationDelay:`-${i*1.6}s`}}>
          <circle r="13" fill={i%2?"#fbd88c":"#a6f1d8"} opacity=".13"/>
          <path d="M-2 0Q-16 -14 -10 1L0 5L10 1Q16 -14 2 0Z" fill={i%2?"#f5d894":"#92e8db"} opacity=".8"/>
          <ellipse cy="2" rx="3.3" ry="5.6" fill="#fff0b9"/>
        </g>
      </g>)}
    </g>
  </svg><FeteOverlay scene={scene} night={night} height={layout.height}/></>;
}

/** A separate canvas inside the existing image plane. The already-resolved
 * Aloisia phase tunes its palette without another request or decision. */
function FeteOverlay({scene,night,height}:{scene:RotasSceneId;night:boolean;height:number}){
  const ref=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=ref.current,viewport=canvas?.closest(".rv-viewport");
    if(!canvas||!viewport)return;
    let disposed=false,stop:(()=>void)|undefined;
    let phase=(viewport as HTMLElement).dataset.aloisiaPhase||"phase-signal";
    const sync=(e:Event)=>{phase=(e as CustomEvent<{phase:string}>).detail.phase;};
    viewport.addEventListener("blacklace:ambience",sync);
    const url=new URL("blacklace-party.mjs",new URL(import.meta.env.BASE_URL,location.origin));
    void import(/* @vite-ignore */ url.href).then(m=>{
      if(!disposed)stop=m.mountPartyFilter(canvas,()=>({place:"rotas",scene,night,phase}));
    }).catch(()=>{});
    return()=>{disposed=true;stop?.();viewport.removeEventListener("blacklace:ambience",sync);};
  },[scene,night]);
  return <canvas ref={ref} className="rv-carnival rv-party-filter" width={800} height={Math.round(height*.8)} aria-hidden="true" hidden/>;
}
