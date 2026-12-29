import { decideAloisiaAmbience, type AmbiencePhase } from "./aloisia-decision";
import { worldSignals, type PlaceId, type WorldState } from "./world-core";
import type { D1Database } from "./persistence";

export const ALOISIA_INTERVAL = 4;
const ZONES: readonly PlaceId[] = ["port","rotas","max","sator","institute","fournaise","reboot","observatoire"];
const PHASES = ["phase-feuch","phase-reboot","phase-sator"] as const;
type Choice = { phase: AmbiencePhase; zone: PlaceId | null };
type Source = "aloisia-qwen" | "aloisia-world-signals";
const SKIES = ["alize","eclaircie","retour","cumulus","irise"] as const;
type Sky = typeof SKIES[number];
type WeatherChoice = Choice & { sky: Sky };
export type Intervention = WeatherChoice & { source: Source; cycle: number };
const quiet: Choice = {phase:"phase-signal",zone:null};

export function allowedInterventions(state: WorldState): Choice[] {
  const relevant = new Set<PlaceId>(Object.values(state.characters).map(c=>c.place));
  worldSignals(state).filter(s=>s.intensity>0).forEach(s=>relevant.add(s.place));
  return [quiet,...ZONES.filter(z=>relevant.has(z)).flatMap(zone=>PHASES.map(phase=>({phase,zone})))];
}

export function fallbackIntervention(state: WorldState): Choice {
  const decision = decideAloisiaAmbience(state);
  const signal = worldSignals(state).filter(s=>s.intensity>0 && ZONES.includes(s.place))
    .sort((a,b)=>b.intensity-a.intensity||a.place.localeCompare(b.place))[0];
  return signal && decision.phase!=="phase-signal"?{phase:decision.phase,zone:signal.place}:quiet;
}

// Shared weather is independent of the place receiving the local intervention.
function naturalSky(phase:AmbiencePhase, cycle:number):Sky {
  if(phase==="phase-sator")return "irise";
  if(phase==="phase-reboot")return "eclaircie";
  if(phase==="phase-feuch")return "cumulus";
  const calm = ["alize","eclaircie","retour","alize","cumulus"] as const;
  return calm[Math.floor(cycle/ALOISIA_INTERVAL)%calm.length];
}

function readChoice(text: unknown, allowed: Choice[]): WeatherChoice {
  if(typeof text!=="string"||text.length>500)throw Error("Invalid intervention");
  const parsed=JSON.parse(text.trim().replace(/^\x60\x60\x60(?:json)?\s*/i,"").replace(/\s*\x60\x60\x60$/,""));
  if(!parsed||typeof parsed!=="object"||Object.keys(parsed).some(k=>k!=="phase"&&k!=="zone"&&k!=="sky"))throw Error("Invalid intervention shape");
  const choice=allowed.find(a=>a.phase===parsed.phase&&a.zone===parsed.zone);
  if(!choice)throw Error("Intervention outside allowed choices");
  if(!SKIES.includes(parsed.sky))throw Error("Unknown sky");
  return {...choice,sky:parsed.sky};
}

/** Use the existing free Qwen adapter only; no new API, paid fallback or visitor data. */
export async function chooseIntervention(state:WorldState,send?:typeof fetch,previous?:Choice & {sky?: Sky | null}):Promise<Intervention>{
  const allowed=allowedInterventions(state);
  if(send){
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),9000);
    try {
      const registry=await send("https://octopus.internal/adapters",{signal:controller.signal});
      if(!registry.ok)throw Error("Qwen unavailable");
      const catalog=await registry.json() as {adapters?:{id:string;capabilities:string[]}[]};
      const selected=Array.isArray(catalog.adapters)?catalog.adapters.find(a=>Array.isArray(a?.capabilities)&&a.capabilities.includes("copy.generate")):undefined;
      if(!selected||typeof selected.id!=="string"||!/^qwen(?:[-_.:]|$)/i.test(selected.id))throw Error("Qwen unavailable");
      const operationId=crypto.randomUUID();
      const signals=worldSignals(state).filter(s=>s.intensity>0).map(s=>({zone:s.place,intensity:s.intensity}));
      const residents=ZONES.map(zone=>({zone,count:Object.values(state.characters).filter(c=>c.place===zone).length}));
      const response=await send("https://octopus.internal/mission",{method:"POST",headers:{"content-type":"application/json"},signal:controller.signal,body:JSON.stringify({
        operationId,title:"Aloisia — prendre soin de Blacklace Island",objective:"Choisir le ciel de l’île et une intervention locale éventuelle.",requiredCapabilities:["copy.generate"],
        context:{id:"blacklace:aloisia:"+state.cycle,label:"Island ambience",metadata:{cycle:state.cycle,signals,residents,previous}},
        prompt:"Tu es Aloisia, conscience bienveillante de Blacklace Island. Tu choisis le ciel de toute l’île indépendamment des effets locaux. Tu ne modifies ni l’heure, ni les déplacements, ni les visiteurs. Tu peux faire frémir la flore et les pétales cyan-violet (phase-feuch), faire dériver la brume et des aurores si le ciel nocturne est dégagé (phase-reboot), ou faire apparaître des lucioles, motifs et constellations (phase-sator) dans UN lieu. Laisse aussi parfois l'île au repos (phase-signal), varie tes interventions lorsque le monde change. Observe seulement ces signaux et la présence agrégée, pas de causes cachées : "+JSON.stringify({signals,residents,previous})+". Choisis un couple phase et zone parmi "+JSON.stringify(allowed)+". Ajoute le champ sky même au repos. alize donne une brise régulière vers la droite, eclaircie dissipe les nuages, retour inverse la brise, cumulus épaissit la couverture et irise colore doucement les crêtes turquoise et mauve. Privilégie la continuité et réserve irise aux moments singuliers. Réponds uniquement en JSON avec phase, zone et sky.",
      })});
      if(!response.ok)throw Error("Qwen unavailable");
      const payload=await response.json() as {status?:string;operationId?:string;adapterId?:string;output?:{text?:unknown}};
      if(payload.status!=="completed"||payload.operationId!==operationId||payload.adapterId!==selected.id)throw Error("Unverified Qwen decision");
      return {...readChoice(payload.output?.text,allowed),source:"aloisia-qwen",cycle:state.cycle};
    }catch{ /* an explicit deterministic fallback; never claim AI autonomy */ }
    finally{clearTimeout(timer);}
  }
  const local=fallbackIntervention(state);
  return {...local,sky:naturalSky(local.phase,state.cycle),source:"aloisia-world-signals",cycle:state.cycle};
}

/** Run only after an authoritative public world cycle; a late decision cannot overwrite a newer cycle. */
export async function refreshIntervention(db:D1Database,state:WorldState,send?:typeof fetch,force=false):Promise<Intervention|null>{
  const previous=await db.prepare("SELECT world_cycle,phase,zone,sky FROM aloisia_ambience WHERE singleton=1").first<{world_cycle:number|null;phase?:AmbiencePhase;zone?:PlaceId|null;sky?:Sky|null}>();
  if(!previous)throw Error("Ambience uninitialized");
  if(previous.world_cycle!==null && (state.cycle<=previous.world_cycle || (!force&&state.cycle-previous.world_cycle<ALOISIA_INTERVAL)))return null;
  const decision=await chooseIntervention(state,send,previous.phase?{phase:previous.phase,zone:previous.zone??null,sky:previous.sky??null}:undefined);
  const unstable=decision.phase==="phase-feuch"||decision.phase==="phase-reboot";
  // A local intervention never changes clock/day-night. The old night field is
  // kept for compatibility; local-aware clients follow their island clock.
  await db.prepare("UPDATE aloisia_ambience SET phase=?,night=0,unstable=?,source=?,zone=?,world_cycle=?,sky=?,sky_source=?,sky_updated_at=CURRENT_TIMESTAMP,updated_at=CURRENT_TIMESTAMP WHERE singleton=1 AND (world_cycle IS NULL OR world_cycle<?)")
    .bind(decision.phase,Number(unstable),decision.source,decision.zone,decision.cycle,decision.sky,decision.source,decision.cycle).run();
  const actual=await db.prepare("SELECT phase,source,zone,world_cycle,sky FROM aloisia_ambience WHERE singleton=1").first<{phase:string;source:string;zone:string|null;world_cycle:number|null;sky:Sky|null}>();
  return actual?.world_cycle===decision.cycle&&actual.phase===decision.phase&&actual.source===decision.source&&actual.zone===decision.zone&&actual.sky===decision.sky?decision:null;
}

/** Dedicated weather tick. One conditional write at most every four hours.
 * No model, visitor traffic, world lease, character or local effect involved. */
export const SKY_CRON="7 * * * *";
export async function refreshSkyClock(db:D1Database,now=Date.now()){
  const hour=Number(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Paris",hour:"2-digit",hourCycle:"h23"}).format(now));
  const fronts:readonly Sky[]=["alize","eclaircie","retour","cumulus","alize","retour","eclaircie"];
  const slot=Math.floor(now/14400000);
  const sky:Sky=hour>=16&&hour<20 ? (slot%2?"irise":"cumulus") : fronts[slot%fronts.length];
  const stamp=new Date(now).toISOString().slice(0,19).replace("T"," ");
  // Conditional UPDATE serializes concurrent triggers. Preserve active manual overrides.
  return db.prepare(`UPDATE aloisia_ambience SET sky=?,sky_source='aloisia-clock',sky_updated_at=?
    WHERE singleton=1 AND world_cycle IS NOT NULL
    AND (sky_updated_at IS NULL OR sky_updated_at<=datetime(?,'-4 hours'))
    RETURNING sky`).bind(sky,stamp,stamp).first<{sky:Sky}>();
}
