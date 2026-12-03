import {describe,it,expect} from 'vitest';import {decodeDepthLabels,extendPlaneEdges} from '../data/rotasDepth';
describe('five-plane contour mattes',()=>{
 it('keeps sky and rear scenery distinct and fills a black outline from its neighboring facade',()=>{
  const rgba=new Uint8ClampedArray([255,0,0,255,0,0,0,255,255,0,0,255]);
  expect([...decodeDepthLabels(rgba,3,1)]).toEqual([2,2,2]);
  const colors=new Uint8ClampedArray([0,0,255,255,0,255,0,255,255,0,0,255,255,255,0,255,255,0,255,255]);
  expect([...decodeDepthLabels(colors,5,1)]).toEqual([0,1,2,3,4]);
 });
 it('fills only behind nearer objects while keeping the sky and far scenery clear',()=>{
  const pixels=new Uint8ClampedArray([0,0,0,0,120,80,40,255,0,0,0,0,0,0,0,0]);
  extendPlaneEdges(pixels,new Uint8Array([0,2,4,1]),4,1,2);
  expect([...pixels.slice(8,12)]).toEqual([120,80,40,255]);expect(pixels[3]).toBe(0);expect(pixels[15]).toBe(0);
 });
 it('keeps an invalid matte opaque instead of punching holes through the scene',()=>{
  expect([...decodeDepthLabels(new Uint8ClampedArray(16),2,2)]).toEqual([2,2,2,2]);
 });
});
