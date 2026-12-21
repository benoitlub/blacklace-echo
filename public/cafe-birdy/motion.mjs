// The origin is the tip of the bill. Positions are in plate pixels, angles in degrees.
export const {sin,cos,PI,min,max,exp,abs}=Math
export const tau=PI*2, rad=PI/180
export const clamp=x=>max(0,min(1,x))
export const ease=x=>(x=clamp(x),x*x*x*(10+x*(6*x-15)))
const bell=(x,w)=>exp(-(x*x)/(w*w))
export const mix=(a,b,t)=>a+(b-a)*t
export function validate(b) {
 if(b.version!==1||b.publish!==false||b.size[0]!==1672||b.size[1]!==941||b.duration!==12||b.fps!==60||
    !(b.scale>=.45&&b.scale<=1.4)||!(b.tempo>=.65&&b.tempo<=1.35)||b.contact.length!==2||b.visits.length!==4)throw Error('Paramètres du plan')
 for(const a of b.contact)if(![a.x,a.y,a.angle].every(Number.isFinite)||!Array.isArray(a.lip)||a.lip.length<3||a.lip.some(pt=>!Array.isArray(pt)||pt.length!==2||!pt.every(Number.isFinite))||!(a.x>0&&a.x<1672&&a.y>0&&a.y<941&&Math.abs(a.angle)<55))throw Error('Point de butinage')
 let last=0
 for(const [i,v] of b.visits.entries()){
  if(v.id!==Math.floor(i/2)||v.stop<=v.arrival+.12||v.arrival<=last+.18||!(v.probes>=1&&v.probes<=8)||
     !(v.arrival>1.5&&v.stop<9.5)||[v.arrival,v.stop,v.probes].some(x=>!Number.isFinite(x)))throw Error('Chronologie du butinage')
  last=v.stop
 }
 if(b.visits[1].stop>4.35||b.visits[2].arrival<6.12)throw Error('Garder le temps du changement de fleur')
 return b
}
// Nonuniform Hermite splines. A flat tangent at an extremum avoids overshooting a stop.
function sample(keys,t){
 let i=0
 while(i<keys.length-2&&keys[i+1][0]<t)i++
 const a=keys[i],b=keys[i+1],p=keys[max(0,i-1)],q=keys[min(i+2,keys.length-1)]
 const d=b[0]-a[0],u=clamp((t-a[0])/d)
 const slope=(l,m,r,j)=>l===m||m===r||(m[j]-l[j])*(r[j]-m[j])<=0?0:2/((m[0]-l[0])/(m[j]-l[j])+(r[0]-m[0])/(r[j]-m[j]))
 return a.map((v,j)=>mix(v,b[j],u*u*(3-2*u))+d*u*(1-u)*((1-u)*slope(p,a,b,j)-u*slope(a,b,q,j)))
}
export function camera(b,t,aspect=16/9){
 const [a,z]=b.contact
 const w=sample([[0,1668],[1.22,1490],[2.78,1190],[4.43,1250],[5.19,1420],[6.62,1360],[8.65,1190],[9.77,1410],[11.68,1668],[12,1668]],t)[1]
 const yPan=ease((t-4.1)/2.45)*(1-ease((t-9.16)/2.4))
 const xPan=ease((t-3.98)/2.25)*(1-ease((t-9.7)/1.9))
 const close=ease(t/2.5)*(1-ease((t-9.12)/2.7))
 const width=aspect<1?min(935*aspect,510+38*(1-close)):min(w,940*aspect)
 const height=width/aspect
 const x=aspect<1?mix(a.x,z.x,xPan)+b.scale*(140+265*ease(t/.94)*(1-ease((t-1.28)/.73))+88*bell(t-3.44,.207)+308*ease((t-4.18)/.77)*(1-ease((t-5.22)/1.14))+87*bell(t-5.99,.22)+82*bell(t-8.095,.197)+243*ease((t-9.17)/.7)+70*ease((t-10.72)/.6)):
  mix(836,mix(a.x+217,z.x+216,xPan),close)+90*bell(t-5.17,.71)
 const y=mix(470,mix(a.y+48,z.y+17,yPan),close)
 return {x:max(0,min(1672-width,x-width/2)),y:max(0,min(941-height,y-height/2)),width,height}
}
export function pose(b,t){
 const [a,z]=b.contact
 // Distance from the blossom, altitude, head pitch, scale and trunk pitch.
 const k=[
  [-.1,1510,124,-9,.19,-25],[.16,1110,39,-6,.226,-22],[.48,605,-38,-2,.288,-13],
  [.83,356,24,-3,.358,-1],[1.07,279,-28,6,.366,14],[1.33,304,-55,4,.361,12],
  [1.54,227,-27,-3,.365,8],[1.79,90,3,-2,.369,3],[2.25,8,2,0,.37,0],
  [3.1,6,0,0,.369,3],[3.43,111,-24,5,.352,12],[3.76,9,1,1,.364,3],
  [4.15,9,4,0,.365,2],[4.52,193,-61,7,.35,18],[4.79,311,-97,-3,.327,17],
  [4.98,368,-52,-18,.32,9],[5.33,340,-26,-17,.305,-9],[5.63,248,1,-10,.326,-5],
  [5.87,206,-65,-14,.342,1],[6.06,230,-80,-19,.349,6],[6.27,76,-27,-17,.352,0],
  [6.8,4,0,-18,.356,-4],[7.82,4,0,-18,.36,-1],[8.05,99,-67,-19,.357,10],
  [8.21,76,-29,-14,.358,7],[8.48,8,-2,-16,.365,0],[9.13,7,0,-16,.367,-2],
  [9.56,199,-94,-13,.36,9],[9.92,290,-201,2,.334,15],
  [10.26,246,-190,5,.331,10],[10.49,198,-218,-7,.343,7],[10.72,222,-254,-4,.338,14],
  [10.94,326,-232,9,.334,18],[11.21,639,-319,13,.291,26],[11.63,1400,-661,17,.21,27],[12,1800,-805,20,.16,25]]
 let [,dx,dy,pitch,scale,body]=sample(k,t)
 let cross=ease((t-4.9)/.89)
 let x=mix(a.x,z.x,cross)+dx*b.scale, y=mix(a.y,z.y,cross)+dy*b.scale
 let sway=sin(14.1*t+.9)+.39*sin(26.5*t)
 const dwell=(a,d)=>{const u=clamp((t-a)/d);return d*(u-sin(tau*u)/tau)}
 const speed=1-.32*(1-cos(tau*clamp((t-1.6)/1.9)))-.32*(1-cos(tau*clamp((t-6.1)/2.1)))
 let phase=tau*b.tempo*(8.56*t-2.74*dwell(1.6,1.9)-2.74*dwell(6.1,2.1)+.113*sin(t*4.74)+.05*sin(t*10.4)+.24*sin(t*2.83))
 let touch=0, flower=-1
 x+=b.scale*(4*sin(12.1*t)+2*sin(t*5.2))
 y+=b.scale*(4.75*sway+2.7*cos(t*6.2))
 pitch+=1.36*sin(10.3*t)+.85*sin(20.3*t+1)
 for(const v of b.visits){
  let dt=t-v.arrival,d=v.stop-v.arrival,u=clamp(dt/d)
  let weight=ease(1+dt/.21)*ease(1+(v.stop-t)/.185)
  if(!weight)continue
  let f=b.contact[v.id]
  let r=(9+(1-cos(u*tau*v.probes))*6+3*sin(13*t))*b.scale
  let ang=f.angle+.75*sin(13.5*t)+.4*sin(8.7*t)
  x=mix(x,f.x-r*cos(rad*f.angle),weight)
  y=mix(y,f.y-r*sin(rad*f.angle)+.96*sin(10*t),weight)
  pitch=mix(pitch,ang,weight)
  touch=weight;flower=v.id
 }
 // No frame-to-frame state. A hovering bird stabilizes its head while the torso and tail correct.
 let pulse=.5+.5*sin(phase)
 body+=2.1*sin(8.8*t)+.8*sway+.63*cos(phase)
 const fan=4.2*sin(8.8*t-.7)+2.4*cos(16.7*t)+2.9*sin(4*t)+.7*sin(phase-.85)
 const blink=bell(t-1.153,.026)+bell(t-4.79,.029)+bell(t-7.966,.023)+bell(t-10.23,.024)
 return {x,y,pitch,body,fan,phase,speed,scale:scale*b.scale,blink,touch,flower,pulse,
  focus:clamp((.346-scale)*10),shine:.5+.25*sin(t*6.4)+.19*sin(t*11.3)}
}
