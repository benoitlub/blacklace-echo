import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { coastalAssets } from '../../public/coastal-assets.js';

describe('coastal scene resources', () => {
  it('only declares files that exist at the served paths', () => {
    for (const [scene, phases] of Object.entries(coastalAssets)) {
      for (const [phase, files] of Object.entries(phases)) {
        for (const [depth, file] of Object.entries(files)) {
          expect(file).toBe(depth + '.webp');
          expect(existsSync(`public/assets/coastal-walk/${scene}/${phase}/${file}`), `${scene}/${phase}/${file}`).toBe(true);
        }
      }
    }
  });

  it('registers the reviewed masters without inventing depth or a lantern night variant', () => {
    expect(coastalAssets['mushroom-garden']).toEqual({
      day: { master: 'master.webp' }, night: { master: 'master.webp' },
    });
    expect(coastalAssets['lantern-path']).toEqual({ day: { master: 'master.webp' } });
  });

  it('uses only the reviewed day masters for the volcanic connection', () => {
    expect(coastalAssets['volcanic-descent']).toEqual({ day: { master: 'master.webp' } });
    expect(coastalAssets['celestial-plateau']).toEqual({ day: { master: 'master.webp' } });
  });

  it('does not request unproduced scenes', () => {
    for (const missing of ['observatory', 'brumeux-library', 'underwater-cave']) {
      expect(Object.prototype.hasOwnProperty.call(coastalAssets, missing)).toBe(false);
    }
  });
});
