import {describe, expect, it} from 'vitest';
import {boothPresence} from './booth-presence';

const host = {id:'marie-jeanne', place:'port', scene:'marie-jeanne-booth', occupation:'welcome', available:true};
const feed = (resident: object) => ({residents:[resident]});
describe('Marie-Jeanne booth presence', () => {
  it('only opens the greeting on an exact active Sherlock confirmation', () => {
    expect(boothPresence(feed(host))).toBe('here');
    expect(boothPresence(feed({...host, scene:null}))).toBe('around');
    expect(boothPresence(feed({...host, occupation:'harbor-watch'}))).toBe('around');
    expect(boothPresence(feed({...host, available:false}))).toBe('around');
    expect(boothPresence(feed({...host, place:'rotas'}))).toBe('away');
  });
  it('never infers presence from recent movements or ambiguous feeds', () => {
    expect(boothPresence({entries:[{actor:'marie-jeanne',to:'port'}]})).toBe('unknown');
    expect(boothPresence({residents:[host, {...host, place:'rotas'}]})).toBe('unknown');
    expect(boothPresence(null)).toBe('unknown');
  });
});
