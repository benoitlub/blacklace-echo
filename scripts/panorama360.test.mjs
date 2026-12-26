import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {cameraRay,degrees,wrapYaw,validPanorama,softenSeam,projectPanorama} from '../public/coastal-walk/panorama360.js';
test('exact source and correct cardinal directions and poles',async()=>{
 const b=await readFile(new URL('../public/assets/panorama360/sator-large/day.webp',import.meta.url));
 assert.equal(createHash('sha256').update(b).digest('hex'),'36b6d4b6a7097ca392fd5d0c2b9f53ca5526dccaec6b0c78d0acbbb606d4d2aa');
 assert.equal(validPanorama(1536,768),true);assert.equal(validPanorama(1536,900),false);
 for(const d of [0,-90,90,180]){
  const ray=cameraRay(50,50,101,101,degrees(d),0);
  assert.ok(Math.abs(wrapYaw(ray.longitude-degrees(d)))<1e-8);
  assert.ok(Math.abs(ray.latitude)<1e-8)
 }
 assert.ok(Math.abs(cameraRay(50,50,101,101,0,Math.PI/2).latitude-Math.PI/2)<1e-8);
 assert.ok(Math.abs(cameraRay(50,50,101,101,0,-Math.PI/2).latitude+Math.PI/2)<1e-8);
});
test('join blends only existing edge pixels and closes 360° seamlessly',()=>{
 const width=1024,height=512,data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const i=(y*width+x)*4;data[i]=x<width/2?20:120;data[i+3]=255;}
 const original=data.slice(),blend=softenSeam(data,width,height);
 assert.deepEqual(data,original);assert.equal(blend[0],70);assert.equal(blend[(width-1)*4],70);assert.equal(blend[16*4],20);
 const a=new Uint8ClampedArray(17*9*4),b=a.slice();
 projectPanorama({width,height,data:blend},17,9,-Math.PI,0,a);
 projectPanorama({width,height,data:blend},17,9,Math.PI,0,b);
 assert.deepEqual(a,b);assert.equal(a[(4*17+8)*4],70);
});
