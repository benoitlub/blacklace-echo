import { loadMission, offerMission, missionReport } from "./narrative-persistence";
import { loadComicRecord, publicComicIncidents, type ComicIncident } from "./comic-incidents";
import { FRUNCH, publicMissionProps } from "./narrative-missions";
import { createSession, ensureSessionCharacters, loadSession, loadInitial } from "./persistence";
import type { D1Database } from "./persistence";
import { initialWorld, worldSignals } from "./world-core";
import type { CharacterState, PlaceId } from "./world-core";
import { commitOctopusCycle, type CommittedCycle } from "./octopus-cycle";
import { createOctopusHttpExecutor } from "./octopus-http";
import { loadDialogues, appendDialogue, newestPendingEncounter, loadRecentDialogues } from "./dialogue-persistence";
import {selectMeaningfulDialogues,type MeaningfulMemory} from "./meaningful-memory";
import { encounterMemories } from "./social-memory";
import { createOctopusDialogueExecutor } from "./octopus-dialogue";
import { refreshIntervention, refreshSkyClock, SKY_CRON } from "./aloisia-interventions";
import { visitorDialogue } from "./visitor-dialogue";
import { collectVisitorCount, isVisitorCount } from "./visitor-counts";
import { publicResidentBase, projectPublicResidentBase, type PublicResidentBase } from "./resident-projection";
import { cloudflarePublicCache, readPublicSnapshot } from "./public-read-cache";
import { materializedFeed, type FeedBuild } from "./materialized-feed";
import { runAutonomousTick, schedulerProgress, TransientBeforeCommit, verifyApprovedProvider } from "./autonomous-scheduler";
import {castWithIntake,residentIntakeReceipt} from "./resident-intake";
import {ROLE_REVISION,FUTURE_POSTAL_POLICY} from "./owner-roles";

export interface SherlockBindings {
  SHERLOCK_DB?: D1Database;
  VISITOR_COUNTS_ENABLED?: string;
  VISITOR_COUNTS_LIMIT?: { limit(input: {key:string}): Promise<{success:boolean}> };
  SHERLOCK_API_TOKEN?: string;
  SHERLOCK_AUTONOMOUS_CRON_ENABLED?: string;
  SHERLOCK_NARRATIVE_ENABLED?: string;
  SHERLOCK_COMIC_INCIDENTS_ENABLED?: string;
  OCTOPUS?: { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
  PUBLISHER_HEALTH?: { fetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> };
  SHERLOCK_PUBLIC_SESSION_ID?: string;
  SHERLOCK_PUBLIC_ORIGIN?: string;
  SHERLOCK_WORLD_TIMEZONE?: string;
  VISITOR_DIALOGUE_ENABLED?: string;
  VISITOR_DIALOGUE_LIMIT?: { limit(input: {key:string}): Promise<{success:boolean}> };
}

function json(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}
function errorMessage(error: unknown): string { return error instanceof Error ? error.message : "Unexpected error"; }
function validId(id: string): boolean { return /^[a-f0-9-]{36}$/i.test(id); }

const BLACKLACE_CAST: readonly CharacterState[] = [
  { id: "marie-jeanne", place: "port" },
  { id: "natasha", place: "rotas" },
  { id: "marty", place: "port" },
  { id: "slobodane", place: "rotas" },
  { id: "lolo", place: "institute" },
  { id: "nikolas", place: "sator" },
  { id: "ludmila", place: "ludmila" },
  { id: "max", place: "max" },
];

/** Dedicated Worker entrypoint; no public mutation without configured token. */
async function handleRequest(request: Request, env: SherlockBindings, fromScheduler=false,onCommitted?:(cycle:CommittedCycle)=>void,beginAppend?:()=>Promise<void>): Promise<Response> {
    const url = new URL(request.url);
    if (isVisitorCount(url.pathname)) {
      return collectVisitorCount(request, env.SHERLOCK_DB, env.VISITOR_COUNTS_ENABLED === "true", env.VISITOR_COUNTS_LIMIT);
    }
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ service: "sherlock", status: env.SHERLOCK_DB && env.SHERLOCK_API_TOKEN && env.OCTOPUS ? "configured" : "unavailable" },
        env.SHERLOCK_DB && env.SHERLOCK_API_TOKEN && env.OCTOPUS ? 200 : 503);
    }
    if (url.pathname === "/api/sherlock/progress") {
      if (!env.SHERLOCK_API_TOKEN || request.headers.get("authorization") !== `Bearer ${env.SHERLOCK_API_TOKEN}`) return json({error:"Unauthorized"},401);
      if (request.method !== "GET") return json({error:"Method not allowed"},405);
      const id=env.SHERLOCK_PUBLIC_SESSION_ID;
      if (!env.SHERLOCK_DB || !id || !validId(id)) return json({status:"unavailable"},503);
      try { return json(await schedulerProgress(env.SHERLOCK_DB,id)); }
      catch { return json({status:"unverified"},503); }
    }
    // Authenticated, read-only binding readiness check. Never claims a lease or calls a model.
    if (url.pathname === "/api/sherlock/scheduler-health") {
      if (!env.SHERLOCK_API_TOKEN || request.headers.get("authorization") !== `Bearer ${env.SHERLOCK_API_TOKEN}`) return json({error:"Unauthorized"},401);
      if (request.method !== "GET") return json({error:"Method not allowed"},405);
      if (!env.PUBLISHER_HEALTH) return json({status:"unavailable"},503);
      try {
        await verifyApprovedProvider(env.PUBLISHER_HEALTH.fetch.bind(env.PUBLISHER_HEALTH) as typeof fetch);
        return json({status:"ready"});
      } catch { return json({status:"unavailable"},503); }
    }
    if (url.pathname === "/api/sherlock/visitor-dialogue") {
      const origin=request.headers.get("origin");
      if(!origin || origin!==env.SHERLOCK_PUBLIC_ORIGIN)return json({error:"Forbidden"},403);
      const headers={"access-control-allow-origin":origin,"vary":"Origin","access-control-allow-methods":"POST, OPTIONS","access-control-allow-headers":"content-type","cache-control":"no-store"};
      if(request.method==="OPTIONS")return new Response(null,{status:204,headers});
      const reply=(value:unknown,status=200)=>new Response(JSON.stringify(value),{status,headers:{...headers,"content-type":"application/json"}});
      if(request.method!=="POST")return reply({error:"Method not allowed"},405);
      if(env.VISITOR_DIALOGUE_ENABLED!=="true"||!env.OCTOPUS||!env.VISITOR_DIALOGUE_LIMIT)return reply({error:"Dialogue unavailable"},503);
      try {
        const ip=request.headers.get("cf-connecting-ip");
        if(!ip||!(await env.VISITOR_DIALOGUE_LIMIT.limit({key:ip})).success||!(await env.VISITOR_DIALOGUE_LIMIT.limit({key:"global"})).success)return reply({error:"Rate limited",code:"RATE_LIMIT"},429);
        if(Number(request.headers.get("content-length")||0)>4096)return reply({error:"Too large"},413);
        const raw=await request.text();if(raw.length>4096)return reply({error:"Too large"},413);
        return reply(await visitorDialogue(env.OCTOPUS.fetch.bind(env.OCTOPUS) as typeof fetch,JSON.parse(raw)));
      }catch(error){const code=error instanceof Error && error.message==="Qwen unavailable"?"QWEN_UNAVAILABLE":"DIALOGUE_UNAVAILABLE";return reply({error:"Dialogue unavailable",code},503);}
    }
    // Authenticated, server-side decision using Sherlock's persisted world state.
    if (request.method === "POST" && url.pathname === "/api/aloisia/decide") {
      if (!env.SHERLOCK_API_TOKEN || request.headers.get("authorization") !== `Bearer ${env.SHERLOCK_API_TOKEN}`) return json({ error: "Unauthorized" }, 401);
      if (!env.SHERLOCK_DB || !env.SHERLOCK_PUBLIC_SESSION_ID || !validId(env.SHERLOCK_PUBLIC_SESSION_ID)) return json({ error: "World session unavailable" }, 503);
      try {
        const session = await loadSession(env.SHERLOCK_DB, env.SHERLOCK_PUBLIC_SESSION_ID);
        if (!session) return json({ error: "World session unavailable" }, 503);
        const decision = await refreshIntervention(env.SHERLOCK_DB, session.state, env.OCTOPUS?.fetch.bind(env.OCTOPUS) as typeof fetch | undefined, true);
        return json({ decision, status: decision ? "saved" : "unchanged" });
      } catch { return json({ error: "Aloisia decision unavailable" }, 503); }
    }
    // Public, shared ambience state; D1 is the sole source of truth.
    if (url.pathname === "/api/aloisia/ambience") {
      const allowedOrigin = env.SHERLOCK_PUBLIC_ORIGIN || "https://benoitlub.github.io";
      const origin = request.headers.get("origin");
      const cors = allowedOrigin && origin === allowedOrigin
        ? { "access-control-allow-origin": allowedOrigin, "vary": "Origin" }
        : {};
      if (request.method === "OPTIONS") {
        return new Response(null, { status: origin === allowedOrigin ? 204 : 403,
          headers: { ...cors, "access-control-allow-methods": "GET, PUT, OPTIONS",
            "access-control-allow-headers": "authorization, content-type" } });
      }
      if (!env.SHERLOCK_DB) return new Response(JSON.stringify({ error: "Ambience unavailable" }), { status: 503, headers: { "content-type": "application/json", ...cors } });
      if (request.method === "GET") {
        try {
          const record = await env.SHERLOCK_DB.prepare("SELECT phase,night,unstable,source,zone,world_cycle,sky,sky_updated_at,sky_source,updated_at FROM aloisia_ambience WHERE singleton=1").first();
          if (!record) return new Response(JSON.stringify({ error: "Ambience uninitialized" }), { status: 503, headers: { "content-type": "application/json", ...cors } });
          return new Response(JSON.stringify({ phase: record.phase, night: Boolean(record.night), unstable: Boolean(record.unstable), source: record.source, scope: record.world_cycle == null ? "global" : "local", zone: record.zone ?? null, worldCycle: record.world_cycle ?? null, sky: record.sky ?? null, skySource: record.sky_source ?? null, skyUpdatedAt: record.sky_updated_at ?? null, updatedAt: record.updated_at }), { headers: { "content-type": "application/json", "cache-control": "no-store", ...cors } });
        } catch { return new Response(JSON.stringify({ error: "Ambience unavailable" }), { status: 503, headers: { "content-type": "application/json", ...cors } }); }
      }
      if (request.method === "PUT") {
        if (!env.SHERLOCK_API_TOKEN || request.headers.get("authorization") !== `Bearer ${env.SHERLOCK_API_TOKEN}`) return json({ error: "Unauthorized" }, 401);
        try {
          const input = await request.json() as { phase?: unknown; source?: unknown };
          const presets: Record<string, { night: number; unstable: number }> = {
            "phase-signal": { night: 0, unstable: 0 },
            "phase-feuch": { night: 0, unstable: 1 },
            "phase-reboot": { night: 1, unstable: 1 },
            "phase-sator": { night: 1, unstable: 0 },
          };
          if (typeof input.phase !== "string" || !Object.prototype.hasOwnProperty.call(presets, input.phase) ||
              typeof input.source !== "string" || ["aloisia-qwen","aloisia-world-signals"].includes(input.source) || !/^[a-zA-Z0-9_-]{1,64}$/.test(input.source)) return json({ error: "Invalid ambience command" }, 400);
          const preset = presets[input.phase];
          await env.SHERLOCK_DB.prepare("UPDATE aloisia_ambience SET phase=?,night=?,unstable=?,source=?,zone=NULL,world_cycle=NULL,sky=NULL,sky_source=NULL,sky_updated_at=NULL,updated_at=CURRENT_TIMESTAMP WHERE singleton=1")
            .bind(input.phase,preset.night,preset.unstable,input.source).run();
          return new Response(JSON.stringify({ phase: input.phase, ...{ night: Boolean(preset.night), unstable: Boolean(preset.unstable) } }), { headers: { "content-type": "application/json", ...cors } });
        } catch { return json({ error: "Ambience update failed" }, 503); }
      }
      return json({ error: "Method not allowed" }, 405);
    }
    // Opt-in, read-only projection: never expose session snapshots, IDs, operation IDs or secrets.
    if (request.method === "GET" && url.pathname === "/api/sherlock/public-feed") {
      const origin = env.SHERLOCK_PUBLIC_ORIGIN, db = env.SHERLOCK_DB, sessionId = env.SHERLOCK_PUBLIC_SESSION_ID;
      if (!origin || !db || !sessionId || !validId(sessionId)) return json({ error: "Public feed unavailable" }, 503);
      const scope = ["feed-v2",sessionId,origin,env.SHERLOCK_WORLD_TIMEZONE ?? "Europe/Paris",env.SHERLOCK_NARRATIVE_ENABLED ?? "false",env.SHERLOCK_COMIC_INCIDENTS_ENABLED ?? "false"];
      return readPublicSnapshot(request,scope,cloudflarePublicCache(),async()=>{
      try {
        const now = new Date();
        const headers = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "access-control-allow-origin": origin, "vary": "Origin" };
        const response = (body:string) => new Response(body,{headers});
        const build=async():Promise<FeedBuild>=>{
        let materialize=true;
        const session = await loadSession(db, sessionId);
        if (!session) return {response:json({ error: "Public feed unavailable" }, 503),materialize:false};
        const verified = new Map(session.decisions
          .filter(decision => decision.source === "octopus" && decision.action.actor === decision.actorId)
          .map(decision => [`${decision.cycle}:${decision.actorId}`, decision.action]));
        type PublicEntry =
          | { id: string; cycle: number; actor: string; kind: "waited"; place: PlaceId; activity?: string; intention?: string }
          | { id: string; cycle: number; actor: string; kind: "moved"; from: PlaceId; to: PlaceId; activity?: string; intention?: string }
          | { id: string; cycle: number; actors: readonly [string, string]; kind: "met"; place: PlaceId };
        const entries: PublicEntry[] = [];
        for (const event of session.events) {
          if (event.type === "character.waited") {
            const action = verified.get(`${event.cycle}:${event.actor}`);
            if (action?.kind === "wait") entries.push({
              id: event.id, cycle: event.cycle, actor: event.actor, kind: "waited", place: event.at,
              activity: session.state.characters[event.actor]?.activity,
              intention: session.state.characters[event.actor]?.intention,
            });
            continue;
          }
          if (event.type === "characters.met") {
            entries.push({ id: event.id, cycle: event.cycle, actors: event.actors, kind: "met", place: event.at });
            continue;
          }
          if (event.type === "character.moved") {
            const action = verified.get(`${event.cycle}:${event.actor}`);
            if (action?.kind === "move" && action.to === event.to) entries.push({
              id: event.id, cycle: event.cycle, actor: event.actor, kind: "moved", from: event.from, to: event.to,
              activity: session.state.characters[event.actor]?.activity,
              intention: session.state.characters[event.actor]?.intention,
            });
            continue;
          }
        }
        // Presence is state, not only activity: publish a verified snapshot for every
        // resident so newly-added or currently-idle characters are visible immediately.
        for (const character of Object.values(session.state.characters)) {
          entries.push({
            id: `presence:${session.state.cycle}:${character.id}`,
            cycle: session.state.cycle,
            actor: character.id,
            kind: "waited",
            place: character.place,
            activity: character.activity ?? "idle",
            intention: character.intention ?? `Présent à ${character.place}`,
          });
        }
        const publicEntries = entries.slice(-20);
        const signals = worldSignals(session.state).map(signal => signal.observable
          ? signal
          : { place: signal.place, observable: false, intensity: signal.intensity, trace: signal.trace });
        // Public projection of persisted, Octopus-verified dialogue only. Never expose session or operation IDs.
        const stored = await loadDialogues(db, sessionId);
        const encounters = new Map(encounterMemories(session.events).map(e => [e.id, e]));
        const dialogues = stored.flatMap(item => {
          const encounter = encounters.get(item.encounterId);
          if (!encounter || item.source !== "octopus" || item.dialogue.encounterId !== encounter.id ||
              item.dialogue.participants.some((p, i) => p !== encounter.participants[i])) return [];
          return item.dialogue.turns.filter(turn => encounter.participants.includes(turn.speaker) &&
            typeof turn.text === "string" && turn.text.length > 0 && turn.text.length <= 600)
            .map((turn, i) => ({ id: item.encounterId + ":" + i, cycle: item.cycle,
              place: encounter.place, speaker: turn.speaker, text: turn.text }));
        }).slice(-24);
        // The optional prop is read-only and fail-soft. It does not disclose
        // resident decisions, mission/operation/session IDs or exact meetings.
        let sceneProps:ReturnType<typeof publicMissionProps>|undefined;
        if(env.SHERLOCK_NARRATIVE_ENABLED==="true"){
          try{const mission=await loadMission(db,sessionId);if(mission)sceneProps=publicMissionProps(FRUNCH,mission,session);}
          catch{materialize=false;/* Never persist a partial projection of a temporary failure. */}
        }
        let comicIncidents:ComicIncident[]=[];
        if(env.SHERLOCK_COMIC_INCIDENTS_ENABLED==="true"){
          try{comicIncidents=publicComicIncidents(session,await loadComicRecord(db,sessionId));}
          catch{/* Optional projection fails closed; no private data, no effect. */}
        }
        return {response:response(JSON.stringify({ entries: publicEntries, signals, dialogues, ...publicResidentBase(session.state), ...(sceneProps?{sceneProps}:{}), ...(comicIncidents.length?{comicIncidents}:{}) })),materialize};
        };
        // The fact-only public snapshot depends on the committed world revision,
        // not the clock hour. Keep the existing 60-second edge cache / read
        // frequency, then recompute the current public availability cheaply.
        // Comic effects still use the live path because they expire within a minute.
        const materialized=env.SHERLOCK_COMIC_INCIDENTS_ENABLED==="true"
          ? (await build()).response
          : await materializedFeed(db,sessionId,JSON.stringify(["v2",...scope]),build,response);
        if(!materialized.ok)return materialized;
        const base=await materialized.json() as PublicResidentBase & Record<string,unknown>;
        return response(JSON.stringify({...base,...projectPublicResidentBase(base,now,env.SHERLOCK_WORLD_TIMEZONE)}));
      } catch { return json({ error: "Public feed unavailable" }, 503); }
      });
    }
    if (!url.pathname.startsWith("/api/sherlock/")) return json({ error: "Not found" }, 404);
    if (!env.SHERLOCK_API_TOKEN || request.headers.get("authorization") !== `Bearer ${env.SHERLOCK_API_TOKEN}`)
      return json({ error: "Unauthorized" }, 401);
    if (!env.SHERLOCK_DB) return json({ error: "D1 binding unavailable" }, 503);
    const db = env.SHERLOCK_DB;
    // Owner-only read receipt: a single indexed baseline row, no history,
    // model request, mutation or scheduler lease. It proves what this Worker read.
    if(url.pathname==="/api/sherlock/resident-intake"){
      if(request.method!=="GET")return json({error:"Method not allowed"},405);
      const sessionId=env.SHERLOCK_PUBLIC_SESSION_ID;
      if(!sessionId||!validId(sessionId))return json({error:"World session unavailable"},503);
      try{
        const initial=await loadInitial(db,sessionId);
        if(!initial)return json({error:"World session unavailable"},503);
        return json({...residentIntakeReceipt(initial,BLACKLACE_CAST),roleRevision:ROLE_REVISION,futurePostalPolicy:{carrier:FUTURE_POSTAL_POLICY.carrier,scope:FUTURE_POSTAL_POLICY.scope,legacyFrunchUnchanged:true}});
      }catch{return json({error:"Resident intake unavailable"},503);}
    }
    if (request.method === "POST" && url.pathname === "/api/sherlock/sessions") {
      try {
        const sessionId = crypto.randomUUID();
        await createSession(db, sessionId, initialWorld(castWithIntake(BLACKLACE_CAST)));
        const session = await loadSession(db, sessionId);
        if (!session) throw new Error("Session verification failed");
        return json({ sessionId, ...session }, 201);
      } catch (error) { return json({ error: errorMessage(error) }, 503); }
    }
    const match = url.pathname.match(/^\/api\/sherlock\/sessions\/([^/]+)(?:\/(cycles|narrative))?$/);
    if (!match || !validId(match[1])) return json({ error: "Not found" }, 404);
    const sessionId = match[1];
    if(match[2]==="narrative"){
      if(env.SHERLOCK_NARRATIVE_ENABLED!=="true")return json({error:"Narrative missions disabled"},503);
      if(request.method!=="GET"&&request.method!=="POST")return json({error:"Method not allowed"},405);
      // The manual authored-offer workflow opts into a server-verified public
      // scope, not a guessed session based only on equal world cycles.
      const publicScope=url.searchParams.get("scope")==="public";
      if(publicScope&&(!env.SHERLOCK_PUBLIC_SESSION_ID||!validId(env.SHERLOCK_PUBLIC_SESSION_ID)||sessionId!==env.SHERLOCK_PUBLIC_SESSION_ID))
        return json({error:"Configured public session mismatch"},409);
      try{
        const session=await loadSession(db,sessionId);
        if(!session)return json({error:"Session not found"},404);
        const record=request.method==="POST"?await offerMission(db,sessionId,session):await loadMission(db,sessionId);
        const result=record?missionReport(record,session):{status:"not-offered"};
        // Private response explicitly attests the new scope guard ran. A
        // stale Worker that ignores the query cannot authorize the workflow.
        return json(publicScope?{...result,scope:"public",sessionId}:result);
      }catch{return json({error:"Narrative mission unavailable; read before retrying"},503);}
    }
    if (request.method === "GET" && !match[2] && url.searchParams.get("view") === "dialogues") {
      try {
        if (!await loadInitial(db,sessionId)) return json({ error: "Session not found" }, 404);
        const dialogues = await loadDialogues(db, sessionId);
        return json({ sessionId, dialogues });
      } catch (error) { return json({ error: errorMessage(error) }, 503); }
    }
    if (request.method === "GET" && !match[2]) {
      try {
        const session = await loadSession(db, sessionId);
        return session ? json({ sessionId, ...session }) : json({ error: "Session not found" }, 404);
      } catch (error) { return json({ error: errorMessage(error) }, 503); }
    }
    if (request.method === "POST" && match[2] === "cycles") {
      // Reject any late legacy GitHub tick against the public session after cutover.
      if(env.SHERLOCK_AUTONOMOUS_CRON_ENABLED==="true"&&sessionId===env.SHERLOCK_PUBLIC_SESSION_ID&&!fromScheduler)return json({error:"Public world uses the autonomous scheduler"},409);
      if (!env.OCTOPUS) return json({ error: "Octopus service binding unavailable" }, 503);
      let appendStarted=false;
      try {
        const executor = createOctopusHttpExecutor({
          endpoint: "https://octopus.internal/mission",
          fetcher: env.OCTOPUS.fetch.bind(env.OCTOPUS) as typeof fetch,
        });
        await ensureSessionCharacters(db, sessionId, castWithIntake(BLACKLACE_CAST));
        // Select the resident from the same authoritative session used for the
        // actual decision. Do not separately replay the entire world to choose.
        const result = await commitOctopusCycle(db, sessionId, undefined, executor, env.SHERLOCK_NARRATIVE_ENABLED==="true", env.SHERLOCK_COMIC_INCIDENTS_ENABLED==="true",async()=>{if(beginAppend)await beginAppend();appendStarted=true;});
        if(fromScheduler){
          onCommitted?.(result);
          return json(result);
        }
        return json({...result,...await enrichCommittedCycle(db,sessionId,result,env,env.OCTOPUS.fetch.bind(env.OCTOPUS) as typeof fetch)});
      } catch (error) {
        if(fromScheduler){
          // Even a malformed or rejected model decision cannot have appended a
          // cycle here. The scheduler still requires the identical D1 proof.
          if(!appendStarted){
            console.warn("SHERLOCK autonomous failure: before append");
            throw new TransientBeforeCommit("Cycle preparation failed before append");
          }
          // Never classify an error at/after append as safe to retry.
          console.warn("SHERLOCK autonomous failure: append or verification (ambiguous)");
        }
        const message = errorMessage(error);
        const status = message === "Session not found" ? 404 : /Stale cycle|UNIQUE constraint/i.test(message) ? 409 : 502;
        return json({ error: message, committed: "unknown", instruction: "Read the session before retrying." }, status);
      }
    }
    return json({ error: "Method not allowed" }, 405);
}

/** Optional ambience/dialogue work cannot gate authoritative scheduler proof. */
async function enrichCommittedCycle(db:D1Database,sessionId:string,result:CommittedCycle,env:SherlockBindings,fetcher:typeof fetch){
  // A genuine cycle in the public island is the sole automatic trigger.
  // An unavailable ambience service must never turn a committed cycle into a retry.
  let aloisiaStatus: "not-public" | "saved" | "unchanged" | "unavailable" = "not-public";
  if (sessionId === env.SHERLOCK_PUBLIC_SESSION_ID) {
    try {
      const intervention = await refreshIntervention(db, result.state, fetcher);
      aloisiaStatus = intervention ? "saved" : "unchanged";
    } catch { aloisiaStatus = "unavailable"; }
  }
  // A completed world cycle is never rolled back because dialogue generation failed.
  // Generate at most one canonical dialogue per verified encounter; D1 primary key
  // also prevents duplicate commits under concurrent requests.
  let dialogueStatus: "none" | "saved" | "unavailable" = "none";
  try {
    const pending=await newestPendingEncounter(db,sessionId,result.state.cycle);
    // When there is no eligible new dialogue, never load/replay the entire journal again.
    if(pending){
      const updated=await loadSession(db,sessionId);
      const encounter=encounterMemories([pending])[0];
      if(updated&&encounter&&encounter.participants.every(actor=>updated.state.characters[actor]?.place===encounter.place&&updated.state.characters[actor]?.occupation!=="rest")){
        const generate = createOctopusDialogueExecutor({
          endpoint: "https://octopus.internal/mission",
          fetcher: fetcher,
        });
        const history=encounterMemories(updated.events);
        let remembered:MeaningfulMemory[]=[];
        try{remembered=selectMeaningfulDialogues(await loadRecentDialogues(db,sessionId,encounter.cycle),history,encounter.participants,encounter.cycle);}catch{/* No fabricated or unverified memory. */}
        const generated = await generate(encounter, history, remembered);
        await appendDialogue(db, sessionId, updated.events, generated.proposal, generated);
        dialogueStatus = "saved";
      }
    }
  } catch { dialogueStatus = "unavailable"; }
  return { dialogueStatus, aloisiaStatus };
}

export default {
  fetch(request:Request,env:SherlockBindings):Promise<Response>{return handleRequest(request,env);},
  async scheduled(event:{cron?:string},env:SherlockBindings):Promise<void>{
    if(event.cron===SKY_CRON){
      if(!env.SHERLOCK_DB)throw new Error("Missing weather storage");
      await refreshSkyClock(env.SHERLOCK_DB);
      return;
    }
    if(event.cron!=="37 * * * *"||env.SHERLOCK_AUTONOMOUS_CRON_ENABLED!=="true")return;
    if(!env.SHERLOCK_DB||!env.SHERLOCK_API_TOKEN||!env.OCTOPUS||!env.PUBLISHER_HEALTH||!env.SHERLOCK_PUBLIC_SESSION_ID||!validId(env.SHERLOCK_PUBLIC_SESSION_ID))throw new Error("Autonomous scheduler not configured");
    const sessionId=env.SHERLOCK_PUBLIC_SESSION_ID;
    let committed:CommittedCycle|undefined;
    const result=await runAutonomousTick({
      db:env.SHERLOCK_DB,sessionId,
      fetcher:env.PUBLISHER_HEALTH.fetch.bind(env.PUBLISHER_HEALTH) as typeof fetch,
      execute:beginAppend=>handleRequest(new Request("https://sherlock.internal/api/sherlock/sessions/"+sessionId+"/cycles",{method:"POST",headers:{authorization:"Bearer "+env.SHERLOCK_API_TOKEN}}),env,true,cycle=>{committed=cycle;},beginAppend)
    });
    console.log("SHERLOCK autonomous",result.status,result.cycle);
    // Only after the durable proof and release; a Qwen/ambience or dialogue
    // timeout/crash here can no longer keep the world lease locked.
    if(result.status==="advanced"&&committed){
      await enrichCommittedCycle(env.SHERLOCK_DB,sessionId,committed,env,env.OCTOPUS.fetch.bind(env.OCTOPUS) as typeof fetch);
    }
  },
};
