import {TransientBeforeCommit} from "./autonomous-scheduler";
import { describe, expect, it, vi } from "vitest";
import { createOctopusHttpExecutor } from "./octopus-http";
import type { DecisionRequest } from "./octopus-cycle";
import { initialWorld } from "./world-core";

const request: DecisionRequest = {
  sessionId: "session-1",
  cycle: 1,
  state: initialWorld([{ id: "marie-jeanne", place: "port" }]),
  allowedActions: [{ actor: "marie-jeanne", kind: "wait" }],
};

describe("Sherlock Octopus HTTP boundary", () => {
  it("accepts a completed matching mission with JSON text", async () => {
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const operationId = JSON.parse(String(init?.body)).operationId;
      return new Response(JSON.stringify({
        status: "completed", operationId,
        output: { text: '```json\n{"action":{"actor":"marie-jeanne","kind":"wait"}}\n```' },
      }), { status: 200 });
    });
    const decide = createOctopusHttpExecutor({ endpoint: "https://octopus.example/mission", fetcher: fetcher as typeof fetch });
    const result = await decide(request);
    expect(result.action).toEqual({ actor: "marie-jeanne", kind: "wait" });
    expect(result.source).toBe("octopus");
    expect(fetcher).toHaveBeenCalledOnce();
    const mission = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(mission.prompt).toContain("Curieuse et indépendante");
    expect(mission.prompt).toContain("Marie-Jeanne est la fille du maire Révennes");
    expect(mission.prompt).toContain('"actor":"marie-jeanne"');
  });

  it("passes an unexplained local anomaly without leaking Feuch", async () => {
    const localRequest: DecisionRequest = {
      ...request,
      state: initialWorld([{ id: "marie-jeanne", place: "fournaise" }]),
    };
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const mission = JSON.parse(String(init?.body));
      return new Response(JSON.stringify({
        status: "completed", operationId: mission.operationId,
        output: { action: { actor: "marie-jeanne", kind: "wait" } },
      }), { status: 200 });
    });
    await createOctopusHttpExecutor({ endpoint: "https://octopus.example/mission", fetcher: fetcher as typeof fetch })(localRequest);
    const mission = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(mission.context.metadata.localSignals).toContainEqual(expect.objectContaining({ trace: "unexplained local anomaly" }));
    const signalText = JSON.stringify(mission.context.metadata.localSignals);
    expect(signalText).not.toContain("feuch");
    expect(mission.prompt).toContain("never infer or name a hidden cause");
  });

  it("normalizes a self-move to wait while preserving the Octopus provenance", async () => {
    const localRequest: DecisionRequest = {
      ...request,
      state: initialWorld([{ id: "max", place: "rotas" }]),
      allowedActions: [{ actor: "max", kind: "wait" }, { actor: "max", kind: "move", to: "port" }],
    };
    const decide = createOctopusHttpExecutor({
      endpoint: "https://octopus.example/mission",
      fetcher: (async (_url: string | URL | Request, init?: RequestInit) => new Response(JSON.stringify({
        status: "completed", operationId: JSON.parse(String(init?.body)).operationId,
        output: { action: { actor: "max", kind: "move", to: "rotas" } },
      }), { status: 200 })) as typeof fetch,
    });
    const result = await decide(localRequest);
    expect(result.action).toEqual({ actor: "max", kind: "wait" });
    expect(result.source).toBe("octopus");
    expect(result.operationId).toBeTruthy();
  });

  it("does not expose hidden entities in the mission payload", async () => {
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const mission = JSON.parse(String(init?.body));
      return new Response(JSON.stringify({
        status: "completed", operationId: mission.operationId,
        output: { action: { actor: "marie-jeanne", kind: "wait" } },
      }), { status: 200 });
    });
    await createOctopusHttpExecutor({ endpoint: "https://octopus.example/mission", fetcher: fetcher as typeof fetch })(request);
    const mission = JSON.parse(String(fetcher.mock.calls[0][1]?.body));
    expect(mission.context.metadata.state).not.toHaveProperty("hidden");
    expect(mission.prompt).not.toContain('"hidden"');
  });

  it("offers a real choice between two adjacent destinations after a long visit", async () => {
    const local: DecisionRequest = {
      ...request, state: initialWorld([{id:"natasha",place:"ludmila"}]),
      allowedActions:[{actor:"natasha",kind:"move",to:"rotas"},{actor:"natasha",kind:"move",to:"max"}],
      residence:{ownWaits:2,elapsedHours:36,anchor:false,reason:"leave-visit"}
    };
    for (const choice of local.allowedActions) {
      const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        const payload = JSON.parse(String(init?.body));
        return new Response(JSON.stringify({status:"completed",operationId:payload.operationId,output:{action:choice}}), {status:200});
      });
      const result = await createOctopusHttpExecutor({endpoint:"https://octopus.example/mission",fetcher:fetcher as typeof fetch})(local);
      expect(result.action).toEqual(choice);
      const mission=JSON.parse(String(fetcher.mock.calls[0][1]?.body));
      expect(mission.context.metadata.allowedActions).toEqual(local.allowedActions);
      expect(mission.prompt).toContain("choose your own next reachable place");
      expect(mission.context.metadata.residence.ownWaits).toBe(2);
    }
  });

  it("rejects incomplete missions instead of inventing an action", async () => {
    const decide = createOctopusHttpExecutor({
      endpoint: "https://octopus.example/mission",
      fetcher: (async () => new Response(JSON.stringify({ status: "waiting-executor", output: {} }), { status: 202 })) as typeof fetch,
    });
    await expect(decide(request)).rejects.toThrow("not completed");
  });

  it("rejects unknown destinations and non-JSON output", async () => {
    for (const text of ['{"action":{"actor":"marie-jeanne","kind":"move","to":"secret-yacht"}}', "hello"]) {
      const decide = createOctopusHttpExecutor({
        endpoint: "https://octopus.example/mission",
        fetcher: (async (_url: string | URL | Request, init?: RequestInit) => new Response(JSON.stringify({
          status: "completed", operationId: JSON.parse(String(init?.body)).operationId, output: { text },
        }), { status: 200 })) as typeof fetch,
      });
      await expect(decide(request)).rejects.toThrow();
    }
  });
});


describe("agenda transmitted in resident decision",()=>{
 it("uses the published agenda in the actual model request without forcing attendance",async()=>{
  vi.useFakeTimers();vi.setSystemTime(new Date("2026-12-26T10:00:00Z"));
  try{
   const fetcher=vi.fn(async(_url:string|URL|Request,init?:RequestInit)=>{
    const mission=JSON.parse(String(init?.body));
    expect(mission.context.metadata.festivities.roles.official.organizer).toBe("Maire Révennes");
    expect(mission.context.metadata.festivities.agenda).toHaveLength(3);
    expect(mission.prompt).toContain("Never teleport");
    return new Response(JSON.stringify({status:"completed",operationId:mission.operationId,output:{action:{actor:"marie-jeanne",kind:"wait"}}}),{status:200});
   });
   expect((await createOctopusHttpExecutor({endpoint:"https://octopus.example/mission",fetcher:fetcher as typeof fetch})(request)).action).toEqual({actor:"marie-jeanne",kind:"wait"});
  }finally{vi.useRealTimers();}
 });
});


describe("physical mail decision support",()=>{
 it("offers a mailbox habit before the actor is in the loft without revealing an unseen letter",async()=>{
  const outside:DecisionRequest={...request,state:initialWorld([{id:"natasha",place:"max"}]),allowedActions:[{actor:"natasha",kind:"move",to:"rotas"},{actor:"natasha",kind:"wait"}]};
  const fetcher=vi.fn(async(_url:string|URL|Request,init?:RequestInit)=>{
   const m=JSON.parse(String(init?.body));
   expect(m.context.metadata.postal.habit).toContain("relever le courrier");
   expect(m.context.metadata.postal.current).toBeNull();
   expect(JSON.stringify(m.context.metadata.postal)).not.toContain("Frunch");
   expect(m.prompt).toContain("Postal decision support");
   expect(m.context.metadata.allowedActions).toEqual(outside.allowedActions);
   return new Response(JSON.stringify({status:"completed",operationId:m.operationId,output:{action:{actor:"natasha",kind:"wait"}}}),{status:200});
  });
  const result=await createOctopusHttpExecutor({endpoint:"https://octopus.example/mission",fetcher:fetcher as typeof fetch})(outside);
  expect(result.action).toEqual({actor:"natasha",kind:"wait"});
 });
});

it("passes the reviewed owner role to the actual Marty decision without claiming a delivery",async()=>{
 const fetcher=vi.fn(async(_url:string|URL|Request,init?:RequestInit)=>{
  const m=JSON.parse(String(init?.body));
  expect(m.prompt).toContain("Marty est le livreur attitré");
  expect(m.prompt).toContain("contrat Frunch déjà offert reste sur son itinéraire initial");
  expect(m.prompt).not.toContain("Marie-Jeanne est la fille");
  return Response.json({status:"completed",operationId:m.operationId,output:{action:{actor:"marty",kind:"wait"}}});
 });
 const result=await createOctopusHttpExecutor({endpoint:"https://octopus.example/mission",fetcher:fetcher as typeof fetch})({
  ...request,state:initialWorld([{id:"marty",place:"rotas"}]),allowedActions:[{actor:"marty",kind:"wait"}]
 });
 expect(result.action).toEqual({actor:"marty",kind:"wait"});
 expect(fetcher).toHaveBeenCalledOnce();
});

it("distinguishes a temporary Octopus rejection from a generic cycle error",async()=>{
  const decide=createOctopusHttpExecutor({endpoint:"https://octopus.example/mission",
    fetcher:(async()=>new Response(null,{status:503})) as typeof fetch});
  await expect(decide(request)).rejects.toBeInstanceOf(TransientBeforeCommit);
});
