import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const dir=new URL('../public/rotas-cote/',import.meta.url);
test('overlook is an optional bidirectional route confined to Rotas coast',async()=>{
 const p=await readFile(new URL('passage.js',dir),'utf8');
 const h=await readFile(new URL('overlook.html',dir),'utf8');
 const js=await readFile(new URL('overlook.js',dir),'utf8');
 const css=await readFile(new URL('overlook.css',dir),'utf8');
 assert.match(p,/const duration=14/);
 assert.match(p,/location.replace\('overlook.html\?sens=retour'\)/);
 assert.match(p,/bay.decode\(\).then/);
 assert.match(h,/href="..\/coastal-walk\/#coast"/);
 assert.match(js,/sens=retour&segment=maisons/);
 assert.doesNotMatch(js,/location\.(assign|replace)/);
 assert.match(js,/weather.source\('bay\/back.webp','overlook','bay\/water-mask.webp'\)/);
 assert.match(js,/inverseDepth\(px,py\)/);
 assert.match(css,/prefers-reduced-motion/);
});

