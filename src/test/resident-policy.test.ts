import { describe, expect, it } from 'vitest';
import { resolveResident, residentProjection } from '../../public/resident-policy.js';
import { residentAction } from '../../public/resident-dialogues.js';

const resident = (id = 'natasha', extra = {}) => ({id,place:'rotas',available:true,...extra});
const at = (id: string, hour: number, feuch = 0, extra = {}) => resolveResident(resident(id,extra),{hour,feuch});

describe('configurable resident encounter windows', () => {
  it('opens Natasha at 7, closes her routine at 22, and allows stronger signals', () => {
    expect(at('natasha',6.99).available).toBe(false);
    expect(at('natasha',7).available).toBe(true);
    expect(at('natasha',21.99).available).toBe(true);
    expect(at('natasha',22).available).toBe(false);
    expect(at('natasha',3,2).available).toBe(true);
  });
  it('switches Marty from daytime deliveries to Gateway at night with a signal', () => {
    expect(at('marty',6).encounter.activity).toBe('deliver');
    expect(at('marty',21).available).toBe(false);
    expect(at('marty',21,1)).toMatchObject({available:true,encounter:{activity:'gateway'}});
    expect(at('marty',0.5,1).available).toBe(true);
    expect(at('marty',1,1).available).toBe(false);
  });
  it('makes Slobodane available for evening meditation with feuch', () => {
    expect(at('slobodane',19).available).toBe(false);
    expect(at('slobodane',19,1)).toMatchObject({available:true,encounter:{activity:'meditate'}});
    expect(at('slobodane',3,3).available).toBe(true);
  });
  it('keeps Nikolas DJ sets in suitable locations', () => {
    expect(at('nikolas',9.99).available).toBe(false);
    expect(at('nikolas',10).encounter.activity).toBe('work');
    expect(at('nikolas',20,1,{place:'max'}).encounter.activity).toBe('dj');
    expect(at('nikolas',20,1,{place:'sator'}).encounter.activity).toBe('chat');
    expect(at('nikolas',2,0,{place:'max'}).available).toBe(false);
    expect(at('nikolas',2,1,{place:'max'}).available).toBe(true);
  });
  it('gives verified occupations and rest precedence over routine rules', () => {
    expect(at('natasha',3,0,{occupation:'broadcast'}).available).toBe(true);
    expect(at('natasha',12,3,{occupation:'rest'}).available).toBe(false);
    expect(at('marty',12,3,{available:false}).available).toBe(false);
  });
  it('does not advertise a broadcast unless Natasha is actually broadcasting', () => {
    expect(residentAction('natasha',at('natasha',12))).toBeNull();
    expect(residentAction('natasha',at('natasha',3,0,{occupation:'broadcast'}))?.path).toBe('control#liveScreen');
  });
});

describe('public presence projection compatibility', () => {
  const snapshot = (actor:string,cycle:number,place='rotas') => ({id:`presence:${cycle}:${actor}`,cycle,actor,place,kind:'waited'});
  const world = {hour:12,feuch:0};
  it('treats an empty modern list as authoritative', () => {
    expect(residentProjection({residents:[],entries:[snapshot('natasha',2)],world}).residents).toEqual([]);
    expect(residentProjection({residents:[resident('natasha',{available:false})],entries:[snapshot('natasha',2)],world}).residents[0].available).toBe(false);
  });
  it('suppresses conflicting duplicate identities and invalid rows', () => {
    const result=residentProjection({world,residents:[resident(),resident('natasha',{place:'max'}),resident('marty',{available:undefined}),resident('unknown')]});
    expect(result.residents).toEqual([]);
  });
  it('uses the latest legacy snapshot per actor and rejects stale locations after a move', () => {
    const entries=[snapshot('natasha',2),snapshot('natasha',3,'max'),snapshot('marty',2),{actor:'marty',kind:'moved',cycle:3,to:'port'}];
    expect(residentProjection({world,entries}).residents).toMatchObject([{id:'natasha',place:'max'}]);
  });
  it('rejects malformed modern data instead of reviving legacy presences', () => {
    expect(()=>residentProjection({residents:null,entries:[snapshot('natasha',2)]})).toThrow();
    expect(()=>residentProjection(null)).toThrow();
  });
  it('does not choose between conflicting legacy locations at the same cycle', () => {
    const entries=[snapshot('natasha',2),snapshot('natasha',2,'max')];
    expect(residentProjection({world,entries}).residents).toEqual([]);
    expect(residentProjection({world,entries:[...entries,snapshot('natasha',3,'port')]}).residents).toMatchObject([{id:'natasha',place:'port'}]);
  });
});
