import {describe,it,expect} from 'vitest';
import {createRefugeAudioEffect} from '../../public/refuge-audio-effects.js';
function param(){return {value:0,cancelScheduledValues(){},setTargetAtTime(value:number){this.value=value}}}
function node(){return {gain:param(),delayTime:param(),frequency:param(),Q:param(),connections:[] as unknown[],connect(target:unknown){this.connections.push(target);return target}}}
describe('Local refuge audio',()=>{
 it('processes the existing audio once, restores unity and never adds feedback',()=>{
  const dry=node(),wet=node(),delay=node(),tone=node(),input=node(),output=node();let nodes=[dry,wet];
  const ctx={currentTime:1,createGain:()=>nodes.shift(),createDelay:()=>delay,createBiquadFilter:()=>tone};
  const effect=createRefugeAudioEffect(ctx,input,output);
  expect(input.connections).toEqual([dry,delay]);expect(delay.connections).toEqual([tone]);expect(tone.connections).toEqual([wet]);expect(dry.connections).toEqual([output]);expect(wet.connections).toEqual([output]);
  expect(dry.gain.value).toBe(1);expect(wet.gain.value).toBe(0);
  const mixes=new Set<number>();for(const p of ['roots','echo','photism','mirror']){effect.select(p);mixes.add(wet.gain.value);expect(dry.gain.value+wet.gain.value).toBeCloseTo(1);expect(wet.gain.value).toBeLessThan(.5);expect(delay.delayTime.value).toBeLessThan(.5);}
  expect(mixes.size).toBe(4);effect.select(null);expect(dry.gain.value).toBe(1);expect(wet.gain.value).toBe(0);
 });
});
