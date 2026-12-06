import {describe,expect,it} from "vitest";
import {screenSignal} from "./nikolas-screen";

describe("Nikolas music bands",()=>{
 it("keeps the artwork still without audible music or in reduced-motion mode",()=>{
  expect(screenSignal()).toEqual({active:false,bass:0,mid:0,treble:0});
  expect(screenSignal({bass:1,mid:1,treble:1,energy:1},true)).toEqual(screenSignal());
 });
 it("keeps bass, mids and treble independent and rejects invalid analyser data",()=>{
  const signal=screenSignal({bass:.16,mid:NaN,treble:1.3,energy:-1});
  expect(signal.active).toBe(true);
  expect(signal.bass).toBeGreaterThan(.16);
  expect(signal.mid).toBe(0);
  expect(signal.treble).toBe(1);
 });
});
