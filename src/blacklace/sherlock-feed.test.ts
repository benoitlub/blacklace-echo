import { describe, expect, it } from "vitest";
import { describeWorldEntry, parsePublicFeed, confirmedResidentScenes } from "./sherlock-feed";

describe("Sherlock public chat projection", () => {
  it("accepts a validated wait event and describes it as an event, not dialogue", () => {
    const entries = parsePublicFeed({ entries: [{ id: "1:1", cycle: 1, actor: "marie-jeanne", kind: "waited", place: "port" }] });
    expect(entries).toHaveLength(1);
    expect(describeWorldEntry(entries[0])).toEqual({
      name: "MARIE JEANNE", text: "Cycle 1 : MARIE JEANNE reste à Port Porsa Rotas.",
    });
  });
  it("accepts and describes a verified movement event", () => {
    const entries = parsePublicFeed({ entries: [{ id: "2:1", cycle: 2, actor: "marie-jeanne", kind: "moved", from: "port", to: "rotas" }] });
    expect(entries).toHaveLength(1);
    expect(describeWorldEntry(entries[0])).toEqual({
      name: "MARIE JEANNE", text: "Cycle 2 : MARIE JEANNE se déplace de Port Porsa Rotas vers Rotas.",
    });
  });

  it("accepts and describes a resident encounter", () => {
    const entries = parsePublicFeed({ entries: [{ id: "3:2", cycle: 3, actors: ["ludmila", "natasha"], kind: "met", place: "rotas" }] });
    expect(entries).toHaveLength(1);
    expect(describeWorldEntry(entries[0])).toEqual({
      name: "SHERLOCK", text: "Cycle 3 : LUDMILA rencontre NATASHA à Rotas.",
    });
  });

  it("rejects malformed envelopes and filters unsupported or malformed events", () => {
    expect(() => parsePublicFeed({ entries: null })).toThrow("Invalid Sherlock feed");
    expect(parsePublicFeed({ entries: [
      { id: "1:0", cycle: 1, actor: "marie-jeanne", kind: "started", place: "port" },
      { id: "1:1", cycle: 1, actor: "marie-jeanne", kind: "waited", place: "port" },
      { id: "1:2", cycle: -1, actor: "marie-jeanne", kind: "waited", place: "port" },
      { id: "2:1", cycle: 1, actor: "marie-jeanne", kind: "waited", place: "port" },
      { id: "1:0", cycle: 1, actor: "marie-jeanne", kind: "waited", place: "port" },
    ] })).toHaveLength(1);
  });
});

describe("HoloMap exact resident scenes",()=>{
  const natasha={id:"natasha",place:"rotas",scene:"natasha-loft",occupation:"studio-session",available:true};
  const mj={id:"marie-jeanne",place:"port",scene:"marie-jeanne-booth",occupation:"welcome",available:true};
  it("only projects a confirmed scene from the current world",()=>{
    expect(confirmedResidentScenes({world:{cycle:41},residents:[natasha,mj]})).toEqual({natasha:{place:"rotas",label:"Loft de Natasha",cycle:41},"marie-jeanne":{place:"port",label:"Guérite de Marie-Jeanne",cycle:41}});
  });
  it("does not invent a café location, a loft from broadcast, or a stale/duplicate location",()=>{
    expect(confirmedResidentScenes({world:{cycle:41},residents:[{...natasha,occupation:"broadcast"},{...mj,available:false},{id:"nikolas",place:"rotas",scene:"fournaise-cafe",occupation:"dj",available:true}]})).toEqual({});
    expect(confirmedResidentScenes({world:{cycle:41},residents:[natasha,{...natasha,place:"port"}]})).toEqual({});
    expect(confirmedResidentScenes({residents:[natasha]})).toEqual({});
  });
});
