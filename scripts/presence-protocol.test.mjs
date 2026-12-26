import test from 'node:test';
import assert from 'node:assert/strict';
import {validInvite,validPhoto,normalizeName,sceneFor,MAX_PEOPLE} from '../public/island-presence-protocol.js';
import {PresenceRoom} from '../src/presence/worker.js';
const base=new URL('https://benoitlub.github.io/blacklace-echo/');
test('known route stops are canonical; other rooms or external pages are absent',()=>{
  assert.equal(sceneFor('petit-port-rotas/index.html?scene=quai&phase=night',base),'petit-port/quai');
  assert.equal(sceneFor('petit-port-rotas/?scene=abords',base),'petit-port/abords');
  assert.equal(sceneFor('map?place=rotas&room=cote',base),'rotas/cote');
  assert.equal(sceneFor('map?place=rotas&room=plaza',base),null);
  assert.equal(sceneFor('https://other.invalid/petit-port-rotas/?scene=quai',base),null);
  assert.equal(sceneFor('petit-port-rotas/?scene=invalid',base),null);
});
test('input is bounded and not a remote photo or HTML',()=>{
 assert.equal(validPhoto('https://example.com/tracking.jpg'),false);
 assert.equal(validPhoto('data:image/svg+xml;base64,aA=='),false);
 assert.equal(validPhoto('data:image/jpeg;base64,/9j/2Q=='),false);
 assert.equal(normalizeName('  André  '),'André');
 assert.equal(normalizeName('x'.repeat(33)),null);
 assert.equal(normalizeName('A\u0000B'),null);
 assert.equal(validInvite('a'.repeat(64)),true);
 assert.equal(validInvite('a'.repeat(63)),false);
});
function mockSocket(){return {a:{joined:false,last:Date.now(),tick:0},out:[],closed:false,serializeAttachment(a){this.a=a},deserializeAttachment(){return this.a},send(s){this.out.push(JSON.parse(s))},close(){this.closed=true}}}
const secret='b'.repeat(64);
async function harness(expires=Date.now()+10000){
 const hash=Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(secret))).toString('hex'), sockets=[];
 const storage={async get(k){return k==='room'?hash:expires},async setAlarm(){},async deleteAll(){}};
 const room=new PresenceRoom({getWebSockets:()=>sockets.filter(s=>!s.closed),storage});
 const connect=()=>{const s=mockSocket();sockets.push(s);return s};
 const join=(s,name,scene='petit-port/quai',invite=secret)=>room.webSocketMessage(s,JSON.stringify({type:'join',invite,name,photo:null,scene}));
 const send=(s,type,extra={},token=s.a.token)=>room.webSocketMessage(s,JSON.stringify({type,token,...extra}));
 return {room,connect,join,send};
}
test('real room handler: wrong invite, token, nearby filters, disconnect and capacity',async()=>{
 const {room,connect,join,send}=await harness();
 const bad=connect();await join(bad,'bad','petit-port/quai','c'.repeat(64));assert(bad.closed);
 const a=connect(),b=connect(),c=connect();
 await join(a,'A');await join(b,'B');await join(c,'C','petit-port/terrasse');
 assert.deepEqual(a.out.at(-1).peers.map(p=>p.name),['B']);
 assert.deepEqual(c.out.at(-1).peers,[]);
 assert.equal('token' in a.out.at(-1).peers[0],false);
 b.a.tick-=1000;await send(b,'move',{scene:'petit-port/terrasse'});
 assert.deepEqual(a.out.at(-1).peers,[]);assert.deepEqual(c.out.at(-1).peers.map(p=>p.name),['B']);
 await send(b,'leave');assert(b.closed);assert.deepEqual(c.out.at(-1).peers,[]);
 a.a.tick-=1000;await send(a,'move',{scene:'petit-port/quai'},'wrong');assert(a.closed);
 for(let i=1;i<MAX_PEOPLE;i++){const s=connect();await join(s,'N'+i);assert(!s.closed)}
 const overflow=connect();await join(overflow,'Overflow');assert(overflow.closed);
 room.webSocketClose(c);assert(c.closed);
});
test('expiry, invalid messages, duplicate joins and frame size close sessions',async()=>{
 const exp=await harness(Date.now()-1);const expired=exp.connect();await exp.join(expired,'Too late');assert(expired.closed);
 const {room,connect,join}=await harness();const giant=connect();await room.webSocketMessage(giant,'x'.repeat(16001));assert(giant.closed);
 const duplicate=connect();await join(duplicate,'A');duplicate.a.tick-=1000;await join(duplicate,'A');assert(duplicate.closed);
});
