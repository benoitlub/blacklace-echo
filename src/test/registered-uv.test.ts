import {describe,it,expect} from 'vitest';
import {uvOpacity,validateUVManifest} from '../../public/registered-uv.js';
const entry={scene:'max',parent:'04_table_premier_plan.webp',level:2,direction:'left',file:'assets/uv/max/table.webp',depth:3};
describe('registered ultraviolet layers',()=>{
 it('requires both sufficient perception and the correct angle',()=>{
 expect(uvOpacity({amount:1,level:1,x:-1},entry)).toBe(0);
 expect(uvOpacity({amount:1,level:2,x:1},entry)).toBe(0);
 expect(uvOpacity({amount:1,level:2,x:0},entry)).toBe(0);
 expect(uvOpacity({amount:1,level:2,x:-1,bass:1},entry)).toBe(1);
 expect(uvOpacity({amount:0,level:3,x:-1},entry)).toBe(0);
 });
 it('rejects external URLs, traversal and invalid depths',()=>{
 expect(validateUVManifest({version:1,layers:[entry,{...entry,file:'https://example.com/a.png'},{...entry,file:'assets/uv/../a.png'},{...entry,depth:9}]})).toEqual([entry]);
 });
});
