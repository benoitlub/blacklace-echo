import { describe, it, expect } from 'vitest';
import { BAG_KEY, createCollectionSession, readBag } from '../../public/collection-session.js';
function fixture() {
  let time=1000;
  const data = new Map([[BAG_KEY, JSON.stringify({ mushroom:{name:'Champignon du Feuch',kind:'mushroom',scene:'forest'}, prism:{name:'Prisme marin',kind:'crystal',scene:'coast'} })]]);
  const storage={getItem:(key:string)=>data.get(key)||null,setItem:(key:string,value:string)=>data.set(key,value)};
  return {storage,session:createCollectionSession({storage,now:()=>time}),advance:(ms:number)=>{time+=ms}};
}
describe('usable collection',()=>{
  it('migrates the existing bag, consumes once, retains discoveries and never consumes prisms',()=>{
    const {session,storage}=fixture();
    expect(session.use('mushroom').ok).toBe(true);
    expect(readBag(storage).mushroom.consumedAt).toBe(1000);
    expect(session.use('mushroom').ok).toBe(false);
    expect(session.use('prism').ok).toBe(true);
    expect(session.use('prism').ok).toBe(true);
    expect(readBag(storage).prism.consumedAt).toBeUndefined();
  });
  it('ramps, combines families, tapers, expires and stops immediately',()=>{
    const {session,advance}=fixture();session.use('mushroom');
    expect(session.snapshot().amount).toBe(0);advance(3000);
    expect(session.snapshot().amount).toBeCloseTo(.7);
    session.use('prism');expect(session.snapshot().profiles).toEqual(['feuch','sator']);expect(session.snapshot().amount).toBeCloseTo(.7);
    advance(85000);expect(session.snapshot().amount).toBeGreaterThan(0);expect(session.snapshot().amount).toBeLessThan(.7);
    advance(5000);expect(session.snapshot().profiles).toEqual([]);
    session.use('prism');expect(session.snapshot().profiles).toEqual(['sator']);
    session.stop();expect(session.snapshot().amount).toBe(0);
  });
  it('keeps roll music on its own 260-second timer while a mushroom bends pitch, then restores roll',()=>{
    const {storage,session,advance}=fixture();
    const bag=readBag(storage);bag.roll={name:'Feuch Roll de Pépin',kind:'feuch-roll'};storage.setItem(BAG_KEY,JSON.stringify(bag));
    session.use('roll');advance(10000);expect(session.snapshot().rollMusic).toBe(true);
    session.use('mushroom');expect(session.snapshot().profiles).toEqual(['feuch']);expect(session.snapshot().rollMusic).toBe(true);expect(session.snapshot().mushroomPitch).toBeCloseTo(1.05);
    advance(90001);expect(session.snapshot().profiles).toEqual(['roll']);expect(session.snapshot().mushroomPitch).toBe(1);expect(session.snapshot().rollMusic).toBe(true);
    advance(160000);expect(session.snapshot().rollMusic).toBe(false);expect(session.snapshot().profiles).toEqual([]);
  });
  it('does not lose a mushroom when persistence fails and ignores malformed data',()=>{
    const {storage}=fixture();
    const session=createCollectionSession({storage:{...storage,setItem(){throw Error('quota')}}});
    expect(session.use('mushroom').ok).toBe(false);expect(session.snapshot().profiles).toEqual([]);
    expect(readBag(storage).mushroom.consumedAt).toBeUndefined();
    expect(readBag({getItem:()=>'{broken'})).toEqual({});
    expect(readBag({getItem:()=>'{"a":null,"b":{"name":"x","kind":"unknown"}}'})).toEqual({});
  });
});
