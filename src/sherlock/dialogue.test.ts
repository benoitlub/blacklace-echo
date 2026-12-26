import { describe, expect, it } from "vitest";
import { dialogueContext, validateDialogue } from "./dialogue";
import type { EncounterMemory } from "./social-memory";

const encounter: EncounterMemory = {
  id: "29:3", cycle: 29, place: "rotas",
  participants: ["marty", "natasha"], summary: "marty et natasha se sont rencontrés à rotas.",
};

describe("Sherlock dialogue contract", () => {
  it("uses only prior recorded encounters as memory", () => {
    const context = dialogueContext(encounter, [
      { ...encounter, id: "12:2", cycle: 12 },
      { ...encounter, id: "30:1", cycle: 30 },
    ]);
    expect(context.priorEncounters).toHaveLength(1);
    expect(context.priorEncounters[0].cycle).toBe(12);
    expect(context).not.toHaveProperty("hidden");
  });

  it("offers a local open civic topic without inventing memories or opinions", () => {
    const local = dialogueContext(encounter, []);
    expect(local.civicTopics?.[0]).toMatchObject({id: "civic.rotas.short-term-rentals", status: "ongoing-topic"});
    expect(local.civicTopics?.[0].perspectives).toHaveLength(3);
    expect(local.instruction).toContain("Ne force pas le sujet");
    expect(local.priorEncounters).toEqual([]);
    expect(dialogueContext({...encounter, place:"sator"}, [])).not.toHaveProperty("civicTopics");
  });

  it("validates a two-way exchange and proposed intentions", () => {
    expect(validateDialogue(encounter, {
      encounterId: "29:3", participants: ["marty", "natasha"],
      turns: [{ speaker: "marty", text: "Tu as vu la fontaine ?" }, { speaker: "natasha", text: "Je vais vérifier." }],
      followUps: [{ actor: "natasha", intention: "Examiner la fontaine" }],
    }).turns).toHaveLength(2);
  });

  it("rejects unverified participants and one-sided dialogue", () => {
    expect(() => validateDialogue(encounter, {
      encounterId: "29:3", participants: ["marty", "natasha"],
      turns: [{ speaker: "marty", text: "Bonjour" }, { speaker: "feuch", text: "Surprise" }],
      followUps: [],
    })).toThrow("Invalid dialogue turn");
    expect(() => validateDialogue(encounter, {
      encounterId: "29:3", participants: ["marty", "natasha"],
      turns: [{ speaker: "marty", text: "Bonjour" }, { speaker: "marty", text: "Allô ?" }],
      followUps: [],
    })).toThrow("Both participants");
  });
});
