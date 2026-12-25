import { useEffect, useState } from "react";
import type { RotasSceneId } from "@/data/rotasLighting";
import "./rotas-carnival.css";

type CarnivalEvent = { id: string; startMs: number; endMs: number; timeLabel: string; label: string };
type CarnivalClock = (now?: number) => CarnivalEvent | null;

function useCarnivalEvent() {
  const [event, setEvent] = useState<CarnivalEvent | null>(null);
  useEffect(() => {
    let disposed = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    const url = new URL("blacklace-events.mjs", new URL(import.meta.env.BASE_URL, location.origin));
    // The local calendar is the only authority; missing/invalid data means no parade.
    void import(/* @vite-ignore */ url.href).then((manifest) => {
      if (disposed || typeof manifest.activeCarnivalEvent !== "function") return;
      const active: CarnivalClock = manifest.activeCarnivalEvent;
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
  }, []);
  return event;
}

function Lantern({tone}: {tone: "warm" | "cool" | "violet"}) {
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

const paths = {
  square: { height: 750, floats: [[382, 563, .64], [505, 599, .78], [627, 552, .55]], lights: [[386, 456],[454, 399],[549, 433],[624, 415]], motes: [[411,520],[470,510],[552,510],[596,490],[515,448],[356,486]] },
  shop: { height: 1778, floats: [[321, 1285, 1.15], [514, 1376, 1.45], [695, 1241, .95]], lights: [[250,797],[407,760],[588,795],[743,751]], motes:[[290,1070],[462,1020],[638,1080],[730,985],[523,915],[353,920]] },
} as const;

export default function RotasCarnival({scene, night}: {scene: RotasSceneId; night: boolean}) {
  const event = useCarnivalEvent();
  if (!event || (scene !== "square" && scene !== "shop")) return null;
  const layout = paths[scene];
  return <svg className="rv-carnival" aria-hidden="true" focusable="false" data-rotas-carnival={event.id} data-night={night}
      viewBox={`0 0 1000 ${layout.height}`} preserveAspectRatio="none">
    <g className="rv-carnival-lamps">
      {layout.lights.map(([x,y],i) => <g key={i} transform={`translate(${x} ${y}) scale(${scene === "square" ? .43 : .65})`}>
        <circle cy="-1" r="36" fill="#ffc978" opacity=".11"/><Lantern tone={i%3===0?"warm":i%3===1?"cool":"violet"}/>
      </g>)}
    </g>
    {layout.floats.map(([x,y,scale],i) => <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="rv-carnival-float" style={{animationDelay:`-${i*5}s`}}>
        {i===0?<LanternFloat/>:i===1?<MaskFloat/>:<MothFloat/>}
      </g>
    </g>)}
    <g className="rv-carnival-motes">
      {layout.motes.map(([x,y],i)=><g key={i} transform={`translate(${x} ${y}) scale(${scene==="shop"?1.25:.75})`}>
        <g className="rv-carnival-mote" style={{animationDelay:`-${i*1.6}s`}}>
          <circle r="13" fill={i%2?"#fbd88c":"#a6f1d8"} opacity=".13"/>
          <path d="M-2 0Q-16 -14 -10 1L0 5L10 1Q16 -14 2 0Z" fill={i%2?"#f5d894":"#92e8db"} opacity=".8"/>
          <ellipse cy="2" rx="3.3" ry="5.6" fill="#fff0b9"/>
        </g>
      </g>)}
    </g>
  </svg>;
}
