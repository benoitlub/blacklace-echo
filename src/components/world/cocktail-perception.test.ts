import { describe, expect, it } from "vitest";
import { decodeCocktail } from "./cocktail-perception";
import { COCKTAIL_VISIONS, cocktailStyle } from "./cocktail-visions";

describe("short-lived Blacklace cocktail perception", () => {
  const now = 100_000;
  it("carries a gentle, unexpired state between routes", () => {
    const effect = { until: now + 23_000, intensity: "soft", vision: "floraison" };
    expect(decodeCocktail(JSON.stringify(effect), now)).toEqual(effect);
    expect(decodeCocktail(JSON.stringify(effect), effect.until)).toBeNull();
  });
  it("upgrades the pre-profile state without restarting its clock", () => {
    expect(decodeCocktail('{"until":101000,"intensity":"normal"}', now))
      .toEqual({ until: 101_000, intensity: "normal", vision: "cosmique" });
  });
  it("keeps all five visual identities different and gentler when requested", () => {
    const ids = Object.keys(COCKTAIL_VISIONS) as Array<keyof typeof COCKTAIL_VISIONS>;
    expect(new Set(ids.map(id => COCKTAIL_VISIONS[id].ink)).size).toBe(5);
    expect(new Set(ids.map(id => COCKTAIL_VISIONS[id].warp)).size).toBe(5);
    for (const vision of ids) {
      expect(decodeCocktail(JSON.stringify({ vision, until: now + 1000, intensity: "normal" }), now)?.vision).toBe(vision);
      const full = cocktailStyle(vision, "normal");
      const soft = cocktailStyle(vision, "soft");
      expect(soft["--bl-saturation"]).toBeLessThan(full["--bl-saturation"]!);
      expect(cocktailStyle(vision, "off")).toEqual({});
    }
  });
  it("ignores expired, invalid and overlong effects", () => {
    for (const data of [null, "{", '{"intensity":"off","until":104000}', '{"intensity":"normal","until":140000}',
      '{"intensity":"normal","until":"104000"}', '{"intensity":"normal","until":104000,"vision":"constructor"}',
      '{"intensity":"normal","until":104000,"vision":null}']) expect(decodeCocktail(data, now)).toBeNull();
  });
});
