import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('port footsteps are 62% of the shared trail level; other callers keep the original gain',async()=>{
  const gains=[];
  const oldFetch=globalThis.fetch, oldRandom=Math.random;
  class MockAudioContext {
    currentTime=0;
    state='running';
    destination={};
    createGain(){
      const node={gain:{value:0,setTargetAtTime(){}},connect(){}};
      gains.push(node);
      return node;
    }
    createBufferSource(){return {playbackRate:{},connect(){},start(){}}}
    async decodeAudioData(bytes){return bytes}
  }
  globalThis.window={AudioContext:MockAudioContext,addEventListener(){}};
  globalThis.window.parent=globalThis.window;
  globalThis.document={addEventListener(){}};
  globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(4)});
  Math.random=()=>.5;
  try {
    const {startSound,step}=await import('../public/balade/son.js');
    startSound(true);
    await new Promise(resolve=>setImmediate(resolve));
    const source=await readFile(new URL('../public/petit-port-rotas/port.js',import.meta.url),'utf8');
    const {STEP_LEVEL:level}=await import('../public/petit-port-rotas/route.js');
    assert.equal(level,.62);
    assert.match(source,/step\(STEP_LEVEL\)/);
    const guided=await readFile(new URL('../public/port-tour.js',import.meta.url),'utf8');
    assert.match(guided,/footsteps\?\.step\(STEP_LEVEL\)/);
    step();
    assert.equal(gains.at(-1).gain.value,.52+.5*.15);
    step(level);
    assert.equal(gains.at(-1).gain.value,(.52+.5*.15)*.62);
  } finally {
    globalThis.fetch=oldFetch;
    Math.random=oldRandom;
    delete globalThis.window;
    delete globalThis.document;
  }
});
