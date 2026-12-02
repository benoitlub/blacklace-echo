import { describe, expect, it } from 'vitest';
import { resolveIslandAmbience } from '../../public/island-ambience.js';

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
