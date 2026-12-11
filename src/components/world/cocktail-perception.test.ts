import { describe, expect, it } from "vitest";
import { decodeCocktail } from "./cocktail-perception";

describe("short-lived Blacklace cocktail perception", () => {
  const now = 100_000;
  it("carries a gentle, unexpired state between routes", () => {
    const effect = { until: now + 23_000, intensity: "soft" };
    expect(decodeCocktail(JSON.stringify(effect), now)).toEqual(effect);
    expect(decodeCocktail(JSON.stringify(effect), effect.until)).toBeNull();
  });
  it("ignores expired, invalid and overlong effects", () => {
    for (const data of [null, "{", '{"intensity":"off","until":104000}', '{"intensity":"normal","until":140000}',
      '{"intensity":"normal","until":"104000"}']) expect(decodeCocktail(data, now)).toBeNull();
  });
});
