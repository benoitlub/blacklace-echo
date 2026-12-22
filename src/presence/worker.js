import { MAX_PEOPLE,MAX_FRAME,validInvite,validScene,normalizeName,validPhoto } from '../../public/island-presence-protocol.js';
const TTL=2*60*60*1000, LEASE=75_000;
const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,'0')).join('');
const digest=async token=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),x=>x.toString(16).padStart(2,'0')).join('');
function reply(body,status=200,origin){
 return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...(origin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})}});
}
export default {
 async fetch(request,env){
  const origin=request.headers.get('Origin');
  if(origin!==env.PRESENCE_ORIGIN)return reply({error:'origin'},403);
  const path=new URL(request.url).pathname;
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, GET, OPTIONS','Vary':'Origin'}});
  if(!(await env.PRESENCE_LIMIT.limit({key:request.headers.get('CF-Connecting-IP')||'local'})).success)return reply({error:'limit'},429,origin);
  if(path==='/invite'&&request.method==='POST'){
   const invite=random(), room=await digest(invite);
   const stub=env.ROOM.get(env.ROOM.idFromName(room));
   const res=await stub.fetch('https://room.internal/create',{method:'POST',body:room});
   return res.ok?reply({invite,expiresAt:Date.now()+TTL},201,origin):reply({error:'unavailable'},503,origin);
  }
  const match=path.match(/^\/socket\/([a-f0-9]{64})$/);
  if(match&&request.method==='GET'&&request.headers.get('Upgrade')?.toLowerCase()==='websocket')
   return env.ROOM.get(env.ROOM.idFromName(match[1])).fetch(new Request('https://room.internal/socket',request));
  return reply({error:'not-found'},404,origin);
 }
};
export class PresenceRoom {
 constructor(ctx){this.ctx=ctx;}
 async fetch(request){
  const path=new URL(request.url).pathname;
  if(path==='/create'&&request.method==='POST'){
   const room=await request.text(); if(!validInvite(room)||await this.ctx.storage.get('room'))return reply({},409);
   await this.ctx.storage.put({room,expires:Date.now()+TTL}); await this.ctx.storage.setAlarm(Date.now()+TTL); return reply({},201);
  }
  if(path!=='/socket')return reply({},404);
  const expires=await this.ctx.storage.get('expires');
  if(!expires||expires<Date.now())return reply({},404);
  if(this.ctx.getWebSockets().length>=MAX_PEOPLE)return reply({},409);
  const pair=new WebSocketPair(),client=pair[0],socket=pair[1];
  this.ctx.acceptWebSocket(socket);
  socket.serializeAttachment({joined:false,last:Date.now(),tick:0});
  await this.ctx.storage.setAlarm(Date.now()+15_000);
  return new Response(null,{status:101,webSocket:client});
 }
 send(ws,body){try{ws.send(JSON.stringify(body))}catch{}}
 active(){return this.ctx.getWebSockets().map(ws=>[ws,ws.deserializeAttachment()]).filter(([,a])=>a?.joined&&!a.closed&&Date.now()-a.last<=LEASE);}
 broadcast(){
  const all=this.active();
  for(const [ws,a] of all){
   const peers=a.scene?all.filter(([other,b])=>other!==ws&&a.scene===b.scene).map(([,b])=>({id:b.id,name:b.name,photo:b.photo,slot:b.slot})):[]; 
   this.send(ws,{type:'nearby',scene:a.scene,peers});
  }
 }
 remove(ws,code=1000){try{ws.serializeAttachment({closed:true});ws.close(code)}catch{}this.broadcast();}
 async webSocketMessage(ws,raw){
  let a=ws.deserializeAttachment(), msg;
  if(!a||a.closed||typeof raw!=='string'||raw.length>MAX_FRAME){this.remove(ws,1008);return;}
  try{msg=JSON.parse(raw)}catch{this.remove(ws,1008);return;}
  if(!msg||typeof msg!=='object'||Array.isArray(msg)){this.remove(ws,1008);return;}
  const now=Date.now();
  if(a.joined&&msg.type!=='leave'&&now-a.tick<500)return;
  const expires=await this.ctx.storage.get('expires');
  if(!expires||now>=expires){this.remove(ws,1008);return;}
  if(!a.joined){
   if(msg.type!=='join'||!validInvite(msg.invite)||await digest(msg.invite)!==await this.ctx.storage.get('room')||!normalizeName(msg.name)||!validPhoto(msg.photo)||!validScene(msg.scene)){this.remove(ws,1008);return;}
   // Re-read after awaited storage so duplicate join messages cannot replace identity.
   a=ws.deserializeAttachment();if(a?.joined||a?.closed){this.remove(ws,1008);return;}
   const active=this.active(); if(active.length>=MAX_PEOPLE){this.remove(ws,1008);return;}
   const occupied=new Set(active.map(([,p])=>p.slot));
   const slot=Array.from({length:MAX_PEOPLE},(_,i)=>i).find(i=>!occupied.has(i));
   a={joined:true,last:now,tick:now,slot,id:random().slice(0,16),token:random(),name:normalizeName(msg.name),photo:msg.photo,scene:msg.scene};
   ws.serializeAttachment(a);this.send(ws,{type:'joined',token:a.token,expiresAt:expires});this.broadcast();return;
  }
  if(msg.token!==a.token||msg.type==='join'||!['leave','move','ping'].includes(msg.type)){this.remove(ws,1008);return;}
  if(msg.type==='leave'){this.remove(ws);return;}
  if(now-a.tick<500){return;}
  if(msg.type==='move'&&!validScene(msg.scene)){this.remove(ws,1008);return;}
  const changed=msg.type==='move'&&msg.scene!==a.scene;
  ws.serializeAttachment({...a,last:now,tick:now,scene:changed?msg.scene:a.scene});if(changed)this.broadcast();
 }
 webSocketClose(ws){this.remove(ws);}
 webSocketError(ws){this.remove(ws,1011);}
 async alarm(){
  const expires=await this.ctx.storage.get('expires'),now=Date.now();
  for(const ws of this.ctx.getWebSockets()){const a=ws.deserializeAttachment();if(!expires||now>=expires||!a||a.closed||now-a.last>(a.joined?LEASE:15_000))this.remove(ws,1008);}
  if(!expires||now>=expires){await this.ctx.storage.deleteAll();return;}
  if(this.ctx.getWebSockets().length)await this.ctx.storage.setAlarm(Math.min(expires,now+15_000));
  else await this.ctx.storage.setAlarm(expires);
 }
}
