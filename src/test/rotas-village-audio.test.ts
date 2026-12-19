import { afterEach, describe, expect, it, vi } from 'vitest';
import { createIslandNature } from '../../public/island-nature.js';

afterEach(() => vi.unstubAllGlobals());

describe('Rotas village ambience', () => {
  it('keeps quiet before starting, mixes a softer evening, and leaves Max unchanged', async () => {
    const sources: { buffer?: unknown; gain?: { gain: { last: number } }; loop?: boolean }[] = [];
    let contexts = 0, suspended = 0;
    class FakeContext {
      destination = {};
      currentTime = 0;
      constructor() { contexts++; }
      createAnalyser() { return { frequencyBinCount: 512 }; }
      createGain() { return {
        gain: { value: 0, last: 0, setTargetAtTime(level: number) { this.last = level; } },
        connect: (target: unknown) => target,
      }; }
      createStereoPanner() { return { pan: { setTargetAtTime() {} }, connect: (target: unknown) => target }; }
      createBufferSource() { const s = {
        start() {}, buffer: undefined, loop: false,
        connect(gain: { gain: { last: number } }) { Object.assign(s, {gain}); return gain; },
      }; sources.push(s); return s; }
      async decodeAudioData(bytes: ArrayBuffer) { return new Uint8Array(bytes)[0]; }
      async resume() {}
      async suspend() { suspended++; }
      async close() {}
    }
    vi.stubGlobal('AudioContext', FakeContext);
    const recordingFetch = vi.fn(async (url: URL) => ({
      ok: true, arrayBuffer: async () => new Uint8Array([url.pathname.endsWith('/ocean.ogg') ? 1 : url.pathname.endsWith('/birds.ogg') ? 2 : 3]).buffer,
    }));
    vi.stubGlobal('fetch', recordingFetch);
    const nature = createIslandNature();
    nature.setScene('rotas');
    expect(contexts).toBe(0);
    expect(recordingFetch).not.toHaveBeenCalled();
    await nature.start();
    const village = sources.find(s => s.buffer === 3)!;
    const birds = sources.find(s => s.buffer === 2)!;
    const ocean = sources.find(s => s.buffer === 1)!;
    expect(village.loop).toBe(true);
    expect(village.gain?.gain.last).toBe(.44);
    expect(birds.gain?.gain.last).toBe(.045);
    nature.setScene('rotas', true);
    expect(village.gain?.gain.last).toBeCloseTo(.15);
    expect(birds.gain?.gain.last).toBe(0);
    nature.setScene('max');
    expect(village.gain?.gain.last).toBe(0);
    expect(ocean.gain?.gain.last).toBe(.11);
    nature.pause();
    expect(suspended).toBe(1);
    expect(recordingFetch).toHaveBeenCalledTimes(3);
    nature.destroy();
  });
});
