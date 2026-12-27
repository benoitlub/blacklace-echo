import test from 'node:test';
import assert from 'node:assert/strict';
import {validTurns} from '../public/conversation-bubbles.mjs';
test('public turns are filtered by place and deduplicated',()=>{
 const t={id:'a',place:'rotas',speaker:'Marty',text:'Salut !'};
 assert.deepEqual(validTurns([t,t,{...t,id:'b',place:'max'},null], 'rotas'),[t]);
});
test('invalid input and oversized turns are ignored',()=>{
 assert.deepEqual(validTurns(null,'rotas'),[]);
 assert.deepEqual(validTurns([{id:'a',place:'rotas',speaker:'Marty',text:'x'.repeat(2001)}],'rotas'),[]);
});
