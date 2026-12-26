import { describe,expect,it } from "vitest";
import { festivalContext } from "./festive-calendar";
import { CONNECTIONS } from "./world-core";

describe("shared festivities in Sherlock",()=>{
  it("uses the actual published calendar and responsibilities without inventing attendance",()=>{
    const ctx=festivalContext(Date.parse("2026-12-26T10:00:00Z"),"institute",[{actor:"lolo",kind:"move",to:"rotas"},{actor:"lolo",kind:"wait"}]);
    expect(ctx.roles.official.organizer).toBe("Maire Révennes");
    expect(ctx.roles.unofficial.initiator).toBe("Ludmila");
    expect(ctx.agenda.map(e=>[e.place,e.localTime,e.phase])).toEqual([["rotas","20h30","announced"],["max","22h00","announced"],["max","23h59","announced"]]);
    expect(ctx.agenda[0]).toMatchObject({minimumMoveDecisions:1,possibleNextDestinations:["rotas"]});
    expect(ctx.agenda[1]).toMatchObject({minimumMoveDecisions:2,possibleNextDestinations:["rotas"]});
    expect(CONNECTIONS.institute).toContain(ctx.agenda[1].possibleNextDestinations[0]);
    expect(ctx.agenda.every(e=>!("attendance" in e))).toBe(true);
    expect(ctx.guidance).toContain("Never teleport");
  });
  it("does not offer an expired event or generate past attendance",()=>{
    expect(festivalContext(Date.parse("2026-12-25T22:59:59Z")).agenda).toEqual([]);
    const late=festivalContext(Date.parse("2026-12-31T21:02:00Z"),"max");
    expect(late.agenda.map(e=>e.localTime)).toEqual(["23h59"]);
    expect(late.agenda[0].minimumMoveDecisions).toBe(0);
    expect(festivalContext(Date.parse("2026-12-31T23:01:00Z")).agenda).toEqual([]);
  });
  it("honors the actual permitted next actions, even when a shorter route exists",()=>{
    const ctx=festivalContext(Date.parse("2026-12-31T19:31:00Z"),"institute",[{actor:"lolo",kind:"wait",occupation:"rest"}]);
    expect(ctx.agenda[0].phase).toBe("in-progress");
    expect(ctx.agenda[0].possibleNextDestinations).toEqual([]);
  });
});
