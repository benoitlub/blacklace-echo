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
 assert.doesNotMatch(p,/location\.(replace|assign)/);
 // Only the explicit navigational intent may leave a walking section.
 assert.match(p,/if\(intent\)\{const target=intent;intent=null;navigate\(target.url\);\}/);
 assert.equal((p.match(/location\.href\s*=/g)||[]).length,1);
 assert.match(p,/const arrived=direction>0\?position.f===1:position.f===0/);
 assert.match(p,/optionalBay\.hidden=false/);
 const entry=await readFile(new URL('index.html',dir),'utf8');
 assert.match(entry,/id="vue-baie" href="overlook\.html\?sens=retour" hidden/);
 assert.match(p,/bay.decode\(\).then/);
 assert.match(h,/href="..\/coastal-walk\/#coast"/);
 assert.match(js,/sens=retour&segment=maisons/);
 assert.doesNotMatch(js,/location\.(assign|replace)/);
 assert.match(js,/weather.source\(phaseAsset\('back',phase\),'overlook','bay\/water-mask.webp'\)/);
 assert.match(js,/phaseAsset=\(name,phase\)=>'bay\/'\+name\+\(phase==='night'\?'-nuit':''\)/);
 assert.match(js,/inverseDepth\(px,py\)/);
 assert.match(css,/prefers-reduced-motion/);
});

