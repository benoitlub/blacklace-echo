import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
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

  it('uses the exact restored Brumeux day master and three registered layers, without a fabricated night', () => {
    expect(coastalAssets['brumeux-library']).toEqual({
      day: { master: 'master.webp', far: 'far.webp', middle: 'middle.webp', near: 'near.webp' },
    });
    const base = 'public/assets/coastal-walk/brumeux-library';
    expect(existsSync(base + '/night')).toBe(false);
    const files = {
      'master.webp': { sha: 'c22385c4049fb1711541bb034c24f0a4ad0959c2545f4ebe8a1c382d2c7f8d73', bytes: 617152, alpha: false },
      'far.webp': { sha: 'c799890b6fb4f8928fd943a6121f05963d9716c3576c2ef93ef62a6e7a6b0407', bytes: 383838, alpha: false },
      'middle.webp': { sha: 'bb5b76b71641c7b655c5dbdae4c2800f699f6651616ae87276b9c96de24eb76c', bytes: 559374, alpha: true },
      'near.webp': { sha: 'b8ea4a6e240dc8757cdfb69f2e6dcce74dfcfc5383c76dc71c76608a883a38fc', bytes: 432148, alpha: true },
    };
    for (const [file, expected] of Object.entries(files)) {
      const data = readFileSync(base + '/day/' + file);
      expect(data.length, file).toBe(expected.bytes);
      expect(createHash('sha256').update(data).digest('hex'), file).toBe(expected.sha);
      expect(data.toString('ascii', 0, 4), file).toBe('RIFF');
      expect(data.toString('ascii', 8, 12), file).toBe('WEBP');
      expect(data.readUInt32LE(4) + 8, file).toBe(data.length);
      const format = data.toString('ascii', 12, 16);
      if (expected.alpha) {
        expect(format, file).toBe('VP8L');
        expect(data[20], file).toBe(0x2f);
        const bits = data.readUInt32LE(21);
        expect([(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1], file).toEqual([1672, 941]);
        expect((bits >>> 28) & 1, file).toBe(1);
      } else {
        expect(format, file).toBe('VP8 ');
        expect(data.subarray(23, 26).toString('hex'), file).toBe('9d012a');
        expect([data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff], file).toEqual([1672, 941]);
      }
    }
  });

  it('does not request unproduced scenes', () => {
    for (const missing of ['observatory', 'underwater-cave']) {
      expect(Object.prototype.hasOwnProperty.call(coastalAssets, missing)).toBe(false);
    }
  });
});
