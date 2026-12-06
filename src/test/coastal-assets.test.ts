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

  it('does not request unproduced scenes', () => {
    for (const missing of ['observatory', 'celestial-plateau', 'brumeux-library', 'underwater-cave']) {
      expect(Object.prototype.hasOwnProperty.call(coastalAssets, missing)).toBe(false);
    }
  });
});
