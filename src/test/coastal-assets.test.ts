import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { coastalAssets } from '../../public/coastal-assets.js';

describe('coastal scene resources', () => {
  it('only declares files that exist at the served paths', () => {
    for (const [scene, phases] of Object.entries(coastalAssets)) {
      const {assetScene = scene, ...variants} = phases as {assetScene?: string; day?: Record<string,string>; night?: Record<string,string>};
      expect(typeof assetScene).toBe('string');
      if (assetScene !== scene) expect(Object.prototype.hasOwnProperty.call(coastalAssets, assetScene)).toBe(true);
      for (const [phase, files] of Object.entries(variants)) {
        expect(['day','night']).toContain(phase);
        for (const [depth, file] of Object.entries(files)) {
          expect(file).toBe(depth + '.webp');
          expect(existsSync(`public/assets/coastal-walk/${assetScene}/${phase}/${file}`), `${scene}/${phase}/${file}`).toBe(true);
        }
      }
    }
  });

  it('uses separate day and night masters without declaring unproduced depth layers', () => {
    for (const id of ['mushroom-garden', 'lantern-path', 'volcanic-descent', 'celestial-plateau', 'moscovium-terraces', 'moscovium-return'] as const) {
      expect(coastalAssets[id]).toEqual({
        day: { master: 'master.webp' }, night: { master: 'master.webp' },
      });
      const base = `public/assets/coastal-walk/${id}`;
      expect(readFileSync(base + '/day/master.webp').equals(readFileSync(base + '/night/master.webp')), id).toBe(false);
    }
  });

  it('reuses the actual terrace master for the lower step, without fabricated depth layers', () => {
    expect(coastalAssets['moscovium-lower']).toEqual({assetScene:'moscovium-terraces',day:{master:'master.webp'},night:{master:'master.webp'}});
  });

  it('does not request unproduced scenes', () => {
    for (const missing of ['observatory', 'brumeux-library', 'underwater-cave']) {
      expect(Object.prototype.hasOwnProperty.call(coastalAssets, missing)).toBe(false);
    }
  });
});
