import { describe, expect, it } from 'vitest';
// Pure local state: the tasting menu never writes to the collection.
// @ts-expect-error Public scene scripts are loaded directly in the browser.
import { createTasting, MIXTURES } from '../../public/slobodane-refuge.js';

describe('Slobodane tasting', () => {
  it('only serves a selected mixture after an explicit taste', () => {
    const t = createTasting(() => 4200);
    expect(t.active()).toBeNull();
    expect(t.taste('invalid')).toBeNull();
    expect(t.active()).toBeNull();
    for (const id of ['roots', 'echo', 'mirror']) expect(t.taste(id).item.id).toBe(id);
    expect(new Set(MIXTURES.map((m: {id:string}) => m.id)).size).toBe(3);
  });
  it('clears immediately or expires after 25 seconds', () => {
    let time = 0;
    const t = createTasting(() => time);
    t.taste('roots');
    time = 24999;
    expect(t.active()?.item.id).toBe('roots');
    time++;
    expect(t.active()).toBeNull();
    t.taste('echo'); t.stop();
    expect(t.active()).toBeNull();
  });
});
