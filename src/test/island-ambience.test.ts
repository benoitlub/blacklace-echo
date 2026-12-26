import { describe, expect, it } from 'vitest';
import { resolveIslandAmbience,resolveIslandMotion } from '../../public/island-ambience.js';

describe('island scene ambience', () => {
  it('uses the island light boundaries when the service is unavailable', () => {
    expect(resolveIslandAmbience(null, 6).night).toBe(true);
    expect(resolveIslandAmbience(null, 7).night).toBe(false);
    expect(resolveIslandAmbience(null, 18).night).toBe(false);
    expect(resolveIslandAmbience(null, 19).night).toBe(true);
  });
  it('does not let the neutral signal override local lighting', () => {
    expect(resolveIslandAmbience({ phase: 'phase-signal', night: false }, 23).night).toBe(true);
    expect(resolveIslandAmbience({ phase: 'phase-signal', night: true }, 12).night).toBe(false);
  });
  it('accepts a deliberate island event for both day and night', () => {
    expect(resolveIslandAmbience({ phase: 'phase-feuch', night: true }, 12)).toEqual({ phase: 'phase-feuch', night: true });
    expect(resolveIslandAmbience({ phase: 'phase-sator', night: false }, 23)).toEqual({ phase: 'phase-sator', night: false });
  });
  it('rejects unknown phases and malformed night values', () => {
    expect(resolveIslandAmbience({ phase: 'unknown', night: true }, 12)).toEqual({ phase: 'phase-signal', night: false });
    expect(resolveIslandAmbience({ phase: 'phase-reboot', night: 'false' }, 23)).toEqual({ phase: 'phase-reboot', night: true });
  });
});

describe('local manifestations',()=>{
 it('only affect the named zone, not another scene or the clock',()=>{
  const payload={scope:'local',phase:'phase-sator',zone:'sator',night:true};
  expect(resolveIslandAmbience(payload,12,'forest')).toEqual({phase:'phase-sator',night:false});
  expect(resolveIslandAmbience(payload,12,'port')).toEqual({phase:'phase-signal',night:false});
  expect(resolveIslandAmbience(payload,23,'forest')).toEqual({phase:'phase-sator',night:true});
  expect(resolveIslandAmbience(payload,23,'rotas')).toEqual({phase:'phase-signal',night:true});
 });
 it('returns to calm if a local intervention is stale',()=>{
  expect(resolveIslandAmbience({scope:'local',phase:'phase-feuch',zone:'rotas',updatedAt:'2020-01-01 10:00:00'},12,'rotas')).toEqual({phase:'phase-signal',night:false});
 });
});

// The existing local phase governs the actual motion of masks, never other zones.
describe("Aloisia's scene motion",()=>{
 it("applies bounded phase-specific motion only to the zone",()=>{
   const event={phase:"phase-feuch",scope:"local",zone:"max",updatedAt:new Date().toISOString()};
   const active=resolveIslandMotion(event,10,"coast");
   expect(active.sea).toBeGreaterThan(1);expect(active.wind).toBeGreaterThan(1);
   expect(resolveIslandMotion(event,10,"refuge").sea).toBe(1);
   expect(resolveIslandMotion({phase:"phase-reboot"},10,"coast").cloud).toBeLessThan(1);
   expect(resolveIslandMotion(null,10,"coast").light).toBe(1);
 });
});
