import { describe, expect, it } from 'vitest';
// Pure local state: the tasting menu never writes to the collection.
import { createTasting, MIXTURES, refugeNoelSeason } from '../../public/slobodane-refuge.js';

describe('Slobodane tasting', () => {
  it('only serves a selected mixture after an explicit taste', () => {
    let now = 4200;
    const t = createTasting(() => now);
    expect(t.active()).toBeNull();
    expect(t.taste('invalid')).toBeNull();
    expect(t.active()).toBeNull();
    for (const id of ['roots', 'echo', 'mirror', 'photism']) { expect(t.taste(id).item.id).toBe(id); now += 45000; }
    expect(new Set(MIXTURES.map((m: {id:string}) => m.id)).size).toBe(4);
  });
  it('clears immediately or expires after 25 seconds', () => {
    let time = 0;
    const t = createTasting(() => time);
    t.taste('roots');
    time = 24999;
    expect(t.active()?.item.id).toBe('roots');
    time++;
    expect(t.active()).toBeNull();
    expect(t.phase()).toBe('rest');
    expect(t.taste('echo')).toBeNull();
    time = 45000;
    t.taste('echo'); t.stop();
    expect(t.active()).toBeNull();
    expect(t.phase()).toBe('rest');
    expect(t.taste('photism')).toBeNull();
  });
});

describe('Noël au refuge', () => {
  it('only illuminates from 21 December to 6 January inclusive', () => {
    for (const [month, day, visible] of [[11,20,false],[11,21,true],[11,31,true],[0,1,true],[0,6,true],[0,7,false],[6,1,false]] as const) {
      expect(refugeNoelSeason(new Date(2026,month,day,12))).toBe(visible);
    }
  });
});
