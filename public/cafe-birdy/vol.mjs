import {pose,camera,ease,clamp,mix,sin,cos,min,max,exp,abs,tau,rad} from './motion.mjs'

// A rigid head, breast, tail and two independently projected wing frames.
// Local coordinates are millimetre-like units in the feather atlas, not screen pixels.
const V=(x,y,z=0)=>({x,y,z})
const rotate=(x,y,r)=>V(cos(r)*x-sin(r)*y,sin(r)*x+cos(r)*y)
const add=(a,b)=>V(a.x+b.x,a.y+b.y,a.z+b.z)
const scale=(a,w)=>V(a.x*w,a.y*w,a.z*w)
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z
const normal=a=>scale(a,1/Math.hypot(a.x,a.y,a.z))
const cross=(a,b)=>V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x)
const around=(v,axis,theta)=>add(add(scale(v,cos(theta)),scale(cross(axis,v),sin(theta))),scale(axis,dot(v,axis)*(1-cos(theta))))
const move=(g,origin,rot,x,y)=>{g.translate(origin.x,origin.y);g.rotate(rot);g.translate(-x,-y)}
const rect=(g,im,x,y,w,h)=>g.drawImage(im,x,y,w,h,x,y,w,h)
function clip(g,pts) {
 g.beginPath()
 for(let i=0;i<pts.length;i++)g[i?'lineTo':'moveTo'](...pts[i])
 g.closePath();g.clip()
}
export function bones(p) {
 const h=p.pitch*rad,b=(p.body+.40*p.pitch)*rad
 const neck=rotate(487,99,h)
 const at=(x,y)=>add(neck,rotate(x-514,y-282,b))
 return {neck,h,b,at,shoulder:at(579,365),hip:at(779,633),tail:b+p.fan*rad}
}
// A shoulder sweeps an inclined arc. Axial rotation feathers the blade on the
// return stroke. Each side uses a separate projection, including its depth.
export function wing(phase,side,body,shoulder) {
 const sweep=sin(phase),turn=cos(phase)
 const a=1.06*sweep+.158
 const sweepAxis=normal(V(.56,-.83+.09*sin(body),0))
 const lateral=V(0,0,side)
 const upright=normal(V(.83,.56,0))
 const forward=normal(add(add(scale(sweepAxis,sin(a)),scale(lateral,cos(a))),scale(upright,.277-.091*sin(phase*2+.32))))
 const chord=normal(around(normal(cross(forward,scale(sweepAxis,side))),forward,side*(.355+1.06*turn)))
 const root=add(shoulder,V(side*28,-11,side*92))
 const yaw=.245+.035*cos(phase)
 const project=v=>{
  const z=v.z*cos(yaw)-v.x*sin(yaw),k=3450/(3450-z)
  return V((v.x*cos(yaw)+v.z*sin(yaw))*k+root.x, v.y*k+root.y,z)
 }
 const tip=scale(forward,side>0?810:745)
 const chordLength=226
 const point=(u,v)=>{
   const bend=scale(upright, -36*4*u*(1-u)+45*u*u*turn)
   return project(add(add(scale(tip,u),bend),scale(chord,v*chordLength)))
 }
 return {point,sweep,turn,side,chord,forward}
}
// Use projected leading and trailing edges to orient the feather atlas.
// The wing is its own transparent atlas island, not a crop of the flower plate.
function blade(g,im,W,far){
 const origin=W.point(0,0),tip=W.point(1,0),base=W.point(0,1)
 const dir=V((tip.x-origin.x)/652,(tip.y-origin.y)/652)
 const edge=V((base.x-origin.x)/167,(base.y-origin.y)/167)
 const c=.91,s=.414
 const A=dir.x*c+edge.x*s,B=dir.y*c+edge.y*s,C=-dir.x*s+edge.x*c,D=-dir.y*s+edge.y*c
 if(abs(A*D-B*C)<.008)return
 g.save()
 g.transform(A,B,C,D,origin.x-924*A-291*C,origin.y-924*B-291*D)
 rect(g,im,865,0,671,458)
 g.restore()
}
function disc(g,x,y,r,color){
 g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
}
export function paintBird(g,atlas,p,samples=6) {
 const k=bones(p)
 const paintSide=side=>{
  const total=side<0?.92:1
  // Accumulate short sub-exposures. Exposure narrows at the extreme of a stroke.
  const shutter=.34+.29*p.speed
  for(let n=0;n<samples;n++){
   const pos=n/max(samples-1,1)-.5
   const w=wing(p.phase+(samples===1?0:pos*shutter),side,k.b,k.shoulder)
   const area=abs(cross(w.forward,w.chord).z)
   const amount=(.80+.2*min(1,area*3))*(.95+.05*w.sweep)
   g.save()
   const alpha=(total*amount)/samples
   g.globalAlpha*=alpha/(1-n*alpha*.86)
   blade(g,atlas,w,side<0)
   g.restore()
  }
 }
 g.save();g.translate(p.x,p.y);g.scale(p.scale,p.scale)
 paintSide(-1)
 g.save();move(g,k.hip,k.tail,779,633)
 clip(g,[[610,586],[862,534],[1170,934],[1185,1024],[917,1024],[600,709]])
 rect(g,atlas,580,528,603,496)
 g.restore()
 g.save();move(g,k.neck,k.b,514,282)
 clip(g,[[302,206],[465,142],[648,205],[841,436],[969,631],[736,759],[400,676],[270,372]])
 rect(g,atlas,265,131,708,632)
 g.restore()
 g.save();move(g,k.neck,k.h,514,282)
 clip(g,[[0,34],[664,34],[632,257],[541,322],[446,407],[357,412],[260,314],[0,294]])
 rect(g,atlas,0,22,665,402)
 // A blink and small corneal catchlight.
 if(p.blink>.03){
  g.save();g.translate(413,173);g.rotate(-.11);g.beginPath();g.ellipse(0,0,28,26,0,0,tau);g.clip()
  g.fillStyle='#192124';g.fillRect(-32,-28,64,52*p.blink)
  g.fillStyle='#171b1c';g.fillRect(-32,27-8*p.blink,64,10)
  g.strokeStyle='#837669';g.lineWidth=2.2;g.beginPath();g.moveTo(-26,-22+44*p.blink);g.quadraticCurveTo(0,-17+42*p.blink,26,-22+44*p.blink);g.stroke();g.restore()
 }
 if(p.blink<.3)disc(g,410,165,3.8,'rgba(255,255,255,.92)')
 g.restore()
 paintSide(1)
 g.restore()
}
function glow(g,x,y,r,a,colour='255,192,87'){
 const l=g.createRadialGradient(x,y,0,x,y,r)
 l.addColorStop(0,'rgba('+colour+','+a+')')
 l.addColorStop(.4,'rgba('+colour+','+a*.36+')')
 l.addColorStop(1,'rgba('+colour+',0)')
 g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r)
}
function light(g,t){
 g.save();g.globalCompositeOperation='screen'
 for(const [x,y,r] of [[437,106,82],[1115,189,63],[1244,291,50],[1296,311,32],[1416,375,49],[1571,531,63]]){
   glow(g,x,y,r,.125+.028*sin(3.21*t+x)+.036*cos(5.3*t-y))
 }
 for(let i=0;i<42;i++){
   let x=(i*521.87+23*sin(1.05*t+i)-14*t+1680)%1680
   let y=(i*119.4-16*t+19*cos(.88*t+i)+960)%960
   const b=.5+.5*cos(t*2.7+i*309)
   const r=.55+(i%7)*.23
   const a=(.16+.42*b)*(.7+.3*sin(t*.71+i*71))
   glow(g,x,y,r*3.35,a*.62)
   disc(g,x,y,r,'rgba(255,223,136,'+a+')')
 }
 g.restore()
}
// The near petal hides the inserted tip. It uses exactly the same camera as the contact.
function overlap(g,im,f){
 g.save();clip(g,f.lip)
 const xs=f.lip.map(i=>i[0]),ys=f.lip.map(i=>i[1])
 const x=min(...xs)-2,y=min(...ys)-2
 rect(g,im,x,y,max(...xs)-x+2,max(...ys)-y+2)
 g.restore()
}
export function draw(g,images,b,t,options={}){
 const w=g.canvas.width,h=g.canvas.height
 const p=pose(b,t)
 const c=options.fixed?{x:0,y:0,width:1672,height:941}:camera(b,t,w/h)
 g.save()
 g.clearRect(0,0,w,h)
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high"
 g.scale(w/c.width,h/c.height);g.translate(-c.x,-c.y)
 if(!options.alpha){
  g.drawImage(images.plate,0,0,1672,941)
  if(b.lanterns!==false)light(g,t)
 }
 paintBird(g,images.atlas,p,options.samples??6)
 if(!options.alpha){
  for(const f of b.contact)overlap(g,images.plate,f)
  if(b.lanterns!==false)for(const f of b.contact){
   const shine=exp(-(((t-(f===b.contact[0]?3.24:9.19))/.089)**2))
   if(shine>.002)glow(g,f.x+(f===b.contact[0]?16:35),f.y+(f===b.contact[0]?99:98),12,shine*.92,'255,249,210')
  }
 }
 g.restore()
 return {p,c}
}
