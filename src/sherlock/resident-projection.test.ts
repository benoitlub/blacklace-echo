import { describe, expect, it } from 'vitest';
import { initialWorld } from './world-core';
import { publicResidentProjection } from './resident-projection';

describe('shared public encounter context', () => {
  it('publishes a consistent world hour without changing actor locations or the log', () => {
    const state=initialWorld([{id:'natasha',place:'max'},{id:'marty',place:'port'}]);
    const before=JSON.stringify(state);
    const projection=publicResidentProjection(state,new Date('2026-12-02T06:00:00Z'));
    expect(projection.world).toMatchObject({hour:7,timeZone:'Europe/Paris',cycle:0});
    expect(projection.residents.map(r=>[r.id,r.place])).toEqual([['natasha','max'],['marty','port']]);
    expect(JSON.stringify(state)).toBe(before);
  });
  it('keeps an explicit world rest private even with strong signals', () => {
    const state=initialWorld([{id:'natasha',place:'institute',occupation:'rest'}]);
    state.hidden.feuch.state='active';
    const projection=publicResidentProjection(state,new Date('2026-12-02T11:00:00Z'));
    expect(projection.world.feuch).toBe(3);
    expect(projection.residents[0].available).toBe(false);
    expect(Object.keys(projection)).toEqual(['world','residents']);
    expect(projection.world).not.toHaveProperty('hidden');
  });
  it('projects Marie-Jeanne into her booth only during welcome duty at the port', () => {
    const host={id:'marie-jeanne',place:'port' as const,occupation:'welcome' as const};
    expect(publicResidentProjection(initialWorld([host])).residents[0]).toMatchObject({scene:'marie-jeanne-booth',available:true});
    expect(publicResidentProjection(initialWorld([{...host,occupation:'harbor-watch'}])).residents[0]).not.toHaveProperty('scene');
    expect(publicResidentProjection(initialWorld([{...host,place:'rotas'}])).residents[0]).not.toHaveProperty('scene');
  });
  it('uses the configured time zone with a safe Paris fallback', () => {
    const state=initialWorld([]),date=new Date('2026-12-02T06:00:00Z');
    expect(publicResidentProjection(state,date,'UTC').world.hour).toBe(6);
    expect(publicResidentProjection(state,date,'invalid').world).toMatchObject({hour:7,timeZone:'Europe/Paris'});
  });
});


describe("admission des trois habitants",()=>{
 it("n'annonce pas les nouveaux habitants disponibles avant leurs propres choix",()=>{
  const state=initialWorld([{id:"birdy",place:"birdy-cafe",occupation:"rest"},{id:"pepin",place:"feuch-rolls",occupation:"rest"},{id:"ten-net",place:"rotas",occupation:"rest"}]);
  expect(publicResidentProjection(state).residents.every(row=>!row.available)).toBe(true);
 });
});
