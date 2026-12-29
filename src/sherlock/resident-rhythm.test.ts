import { describe, expect, it } from "vitest";
import { initialWorld } from "./world-core";
import { allowedActionsFor } from "./octopus-cycle";
import type { DecisionProvenance } from "./persistence";
import { residencePressure, rhythmChoices, quieterExits } from "./resident-rhythm";

const now = new Date("2026-12-24T09:00:00Z");
const wait = (actor: string, cycle: number, recordedAt: string, occupation: "chat" | "welcome" = "chat"): DecisionProvenance =>
  ({actorId:actor, cycle, recordedAt, operationId:String(cycle), source:"octopus", action:{kind:"wait",actor,occupation}});
const move = (actor:string,cycle:number,to:"ludmila"|"rotas", recordedAt:string):DecisionProvenance =>
  ({actorId:actor, cycle, recordedAt, operationId:String(cycle), source:"octopus", action:{actor,kind:"move",to}});
function world(actor:"natasha"|"marty"|"marie-jeanne", place:"ludmila"|"rotas"|"port", occupation:"chat"|"welcome"="chat"){
  const w = initialWorld([{id:actor,place,occupation}]); return {...w,cycle:92};
}
describe("actual resident rhythm",()=>{
  it("breaks Natasha's long nightclub visit without choosing her destination",()=>{
    const w=world("natasha","ludmila");
    const decisions=[move("natasha",46,"ludmila","2026-12-21 12:00:00"),wait("natasha",78,"2026-12-23 09:00:00"),wait("marty",84,"2026-12-23 12:00:00"),wait("natasha",86,"2026-12-23 15:00:00")];
    const p=residencePressure(w,"natasha",decisions,now);
    expect(p).toMatchObject({ownWaits:2,anchor:false,reason:"leave-visit"});
    expect(p.elapsedHours).toBe(69);
    expect(rhythmChoices(allowedActionsFor(w,"natasha"),w,"natasha",p)).toEqual([
      {actor:"natasha",kind:"move",to:"rotas"}
    ]);
  });
  it("does not confuse other residents' cycles with a personal stay",()=>{
    const w=world("marty","ludmila");
    const p=residencePressure(w,"marty",[wait("natasha",70,"2026-12-21 10:00:00"),wait("marty",92,"2026-12-24 08:55:00")],now);
    expect(p.reason).toBe("curiosity");
    expect(rhythmChoices(allowedActionsFor(w,"marty"),w,"marty",p)).toContainEqual({actor:"marty",kind:"wait",occupation:"chat"});
  });
  it("allows the port host to keep welcoming during a real shift",()=>{
    const w=world("marie-jeanne","port","welcome");
    const p=residencePressure(w,"marie-jeanne",[wait("marie-jeanne",20,"2026-12-21 10:00:00","welcome"),wait("marie-jeanne",28,"2026-12-22 10:00:00","welcome"),wait("marie-jeanne",36,"2026-12-23 10:00:00","welcome")],now);
    expect(p.reason).toBe("fresh");
    expect(rhythmChoices(allowedActionsFor(w,"marie-jeanne"),w,"marie-jeanne",p)).toContainEqual({actor:"marie-jeanne",kind:"wait",occupation:"welcome"});
  });
  it("offers studio action or a trip at home rather than another identical chat",()=>{
    const w=world("natasha","rotas");
    const p=residencePressure(w,"natasha",[wait("natasha",70,"2026-12-24 05:30:00"),wait("natasha",78,"2026-12-24 06:10:00"),wait("natasha",86,"2026-12-24 08:20:00")],now);
    const actions=rhythmChoices(allowedActionsFor(w,"natasha"),w,"natasha",p);
    expect(p.reason).toBe("change-activity");
    expect(actions).toContainEqual({actor:"natasha",kind:"wait",occupation:"studio-session"});
    expect(actions).not.toContainEqual({actor:"natasha",kind:"wait",occupation:"chat"});
    expect(actions.some(a=>a.kind==="move")).toBe(true);
  });
  it("does not interrupt a genuine recent nap, even during a lengthy visit",()=>{
    const w=world("natasha","ludmila");
    w.characters.natasha={...w.characters.natasha,occupation:"rest",occupationSince:86};
    const history=[wait("natasha",70,"2026-12-22 07:00:00"),wait("natasha",78,"2026-12-23 09:00:00"),
      {...wait("natasha",86,"2026-12-24 08:15:00"),action:{actor:"natasha",kind:"wait" as const,occupation:"rest" as const}}];
    const p=residencePressure(w,"natasha",history,now);
    expect(p.reason).toBe("fresh");
    expect(rhythmChoices(allowedActionsFor(w,"natasha"),w,"natasha",p)).toContainEqual({actor:"natasha",kind:"wait",occupation:"rest"});
    expect(residencePressure(w,"natasha",history,new Date("2026-12-24T11:00:00Z")).reason).toBe("leave-visit");
  });
  it("resets pressure after an actual move",()=>{
    const w=world("natasha","rotas");
    const p=residencePressure(w,"natasha",[wait("natasha",20,"2026-12-21 10:00:00"),wait("natasha",28,"2026-12-22 10:00:00"),move("natasha",86,"rotas","2026-12-24 08:55:00")],now);
    expect(p).toMatchObject({ownWaits:0,reason:"fresh"});
  });
});

it("offers quieter adjacent visits at crowded Rotas while keeping all original choices",()=>{
  const w=initialWorld(["lolo","slobodane","max","ludmila","marie-jeanne","nikolas","natasha","marty"]
    .map(id=>({id,place:id==="marty"?"ludmila" as const:"rotas" as const})));
  const choices=allowedActionsFor(w,"lolo");
  const before=JSON.stringify(choices);
  const exits=quieterExits(w,"lolo",choices,false);
  expect(exits[0]).toBe("institute");
  for(const to of exits)expect(choices).toContainEqual({actor:"lolo",kind:"move",to});
  expect(JSON.stringify(choices)).toBe(before);
  expect(quieterExits(w,"lolo",choices,true)).toEqual([]);
  expect(quieterExits(w,"natasha",allowedActionsFor(w,"natasha"),false)).toEqual([]);
  const resting={...w,characters:{...w.characters,lolo:{...w.characters.lolo,occupation:"rest" as const}}};
  expect(quieterExits(resting,"lolo",choices,false)).toEqual([]);
});
