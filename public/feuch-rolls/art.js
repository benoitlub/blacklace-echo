const TAU=Math.PI*2,C=Math.cos,S=Math.sin
function seed(r){return ()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296)}
const sets=[['#87eddf','#83c5ff','#b8a8ff','#f2e9ff'],['#ff9459','#ff627c','#be73ff','#ffdb93'],['#a781ff','#679bff','#ff78ae','#ffbf70'],['#ffce87','#ff8093','#a386ff','#9be6d6']]
export function character(canvas) {
 const ctx=canvas.getContext('2d'),rand=seed(421)
 let k=1,aim=1, gazeX=0,gazeY=0,last=-100,blink=4,then=0,jump=0
 const dots=Array.from({length:2200},()=>[rand()*TAU,rand(),rand(),rand(),rand()])
 const stars=Array.from({length:360},()=>[rand()*TAU,150+rand()*173,rand(),rand()])
 const less=matchMedia('(prefers-reduced-motion: reduce)').matches
 function resize(){
  let side=Math.min(1050,Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio)))
  canvas.width=side;canvas.height=side/1.04
  draw(then)
 }
 function glow(x,y,r,color,level){
  let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00')
  ctx.globalAlpha=level;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 function ell(x,y,rx,ry,c,op,a=0){
  ctx.fillStyle=c;ctx.globalAlpha=op;ctx.beginPath();ctx.ellipse(x,y,rx,ry,a,0,TAU);ctx.fill()
 }
 function sparkle(x,y,r,c,op){
  glow(x,y,5*r,c,.14*op);ctx.fillStyle=c;ctx.globalAlpha=op;ctx.beginPath()
  ctx.moveTo(x,y-r*1.35);ctx.quadraticCurveTo(x+r*.05,y-r*.05,x+r,y);ctx.quadraticCurveTo(x+r*.05,y+r*.05,x,y+r*1.35);ctx.quadraticCurveTo(x-r*.05,y+r*.05,x-r,y);ctx.quadraticCurveTo(x-r*.05,y-r*.05,x,y-r*1.35);ctx.fill()
 }
 function draw(t){
  if(!canvas.width)return
  const p=sets[k],q=t*.47+k*.9
  ctx.globalCompositeOperation='source-over';ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height)
  let sc=canvas.width/620
  ctx.setTransform(sc,0,0,sc,canvas.width/2,canvas.height*.478)
  ctx.globalCompositeOperation='lighter'
  for(const [a,d,r,h] of stars){
   let b=a+t*.014*(.5+h),x=d*C(b),y=.86*d*S(b)
   let o=(.26+.23*S(a*102+t+h))*(1-Math.max(0,d-225)/106)
   if(r>.966)sparkle(x,y,3+h*4,p[3],o*1.85)
   else {ctx.fillStyle=p[h>.5?2:3];ctx.globalAlpha=o;ctx.fillRect(x,y,1+r*1.7,1+r*1.7)}
  }
  ctx.translate(0,7*S(q))
  let m=.975+.024*S(t*1.41)+jump;ctx.scale(m,m)
  glow(-81,44,208,p[1],.27);glow(82,-58,219,p[2],.24);glow(0,0,234,p[0],.14)
  for(let j=0;j<3;j++){
   let a=t*.08+2.23*j
   ctx.globalAlpha=.16;ctx.strokeStyle=p[j];ctx.lineWidth=.85;ctx.beginPath()
   ctx.ellipse(0,0,240-j*10,139+9*j,a,0,TAU);ctx.stroke()
   let b=(j===1?-.3:.3)*t+j*1.88
   let x=(240-j*10)*C(b),y=(139+9*j)*S(b)
   let px=x*C(a)-y*S(a),py=x*S(a)+y*C(a)
   glow(px,py,18,p[j],.39);ell(px,py,3.8,3.8,p[3],1)
  }
  const edge=a=>144+16*C(3*a+q)+10*S(5*a-q*.9)+5*S(2*a+t)
  for(let i=0;i<48;i++){
   let x=i/47,j=Math.floor(3.99*x),f=t*.29
   ctx.strokeStyle=p[j];ctx.globalAlpha=.11+.14*x;ctx.lineWidth=1.1;ctx.beginPath()
   for(let h=0;h<=150;h++){
    let a=h*TAU/150,r=edge(a)+24*S(4*a+q+x*5)+29*S(a*2-f+x*4)+19*C(3*a-f*3+x*2)
    ctx.lineTo(C(a)*r,S(a)*r*.99)
   }
   ctx.closePath();ctx.stroke()
  }
  for(const [a,d,e,g,h] of dots){
   let z=a+t*(.07+.10*e),r=edge(z)+36*C(3*z+q+d*2)+47*(h-.52)+14*S(9*z-t*d)
   let x=r*C(z),y=r*S(z)
   ctx.fillStyle=p[Math.min(3,Math.floor(4*g))];ctx.globalAlpha=.38+.29*S(t*1.5+g*60)+h*.25
   let w=.63+2*e*e;ctx.fillRect(x,y,w,w)
   if(e>.983)sparkle(x,y,2.1+d*4,'#ffe7c0',.79)
  }
  // Inner silhouette and aurora
  ctx.globalCompositeOperation='source-over'
  let bg=ctx.createRadialGradient(0,3,5,0,0,146)
  bg.addColorStop(0,'#1c1028');bg.addColorStop(.47,'#23112e');bg.addColorStop(.65,'#31153bde');bg.addColorStop(.83,p[2]+'33');bg.addColorStop(1,p[1]+'00')
  ctx.fillStyle=bg;ctx.globalAlpha=1;ctx.fillRect(-150,-150,300,300)
  ctx.globalCompositeOperation='lighter'
  for(let j=0;j<30;j++){
   ctx.beginPath();ctx.lineWidth=1.5;ctx.globalAlpha=.08;ctx.strokeStyle=p[j%4]
   for(let i=0;i<=100;i++){
    let a=i*TAU/100,r=83+j*1.67+7*C(3*a+q)+5*S(4*a-q+1.6*j/30)
    ctx.lineTo(r*C(a),r*S(a))
   }ctx.closePath();ctx.stroke()
  }
  glow(-39,-17,65,p[2],.17);glow(40,28,69,p[1],.18)
  if(t>blink+.22)blink=t+2.4+rand()*4.6
  let f=1-.93*Math.max(0,1-Math.abs(t-blink-.105)*9.5)
  ctx.rotate(-.08+.05*S(q*.8));ctx.translate(gazeX+S(.73*t)*3,gazeY+2*C(.9*t))
  for(let j of [-1,1]){
   let x=j*27,y=-6
   glow(x,y,31,'#ffb775',.29);ell(x,y,7.8,17*f,'#fff2bb',1,.02*j)
   glow(x*1.7,y+24,13,'#ff807a',.26)
  }
  ctx.strokeStyle='#ffcf99';ctx.globalAlpha=.94;ctx.lineWidth=3.1;ctx.lineCap='round';ctx.beginPath()
  ctx.moveTo(-8,17);ctx.quadraticCurveTo(0,24+4*S(t*.8),8,17);ctx.stroke()
 }
 function animate(ms){
  if(!less)requestAnimationFrame(animate)
  if(document.hidden||ms-last<37||!canvas.offsetWidth)return
  last=ms;then=ms*.001;jump*=.9
  if(k!==aim){k=aim;jump=.055}
  draw(then)
 }
 window.addEventListener('pointermove',ev=>{
  let r=canvas.getBoundingClientRect()
  gazeX=Math.max(-12,Math.min(12,(ev.clientX-r.left-r.width/2)*.034))
  gazeY=Math.max(-9,Math.min(9,(ev.clientY-r.top-r.height/2)*.035))
 },{passive:true})
 window.addEventListener('resize',resize)
 resize();requestAnimationFrame(animate)
 return (key)=>{aim=+key===0?0:1+([...key].reduce((n,x,i)=>n+(i+1)*Number(x),0)%3);jump=.06;if(less){k=aim;jump=0;draw(0)}}
}
let active
export function silence(){if(active){active.close().catch(()=>{});active=null}}
export async function play(e,key,finish){
 silence()
 const ac=new AudioContext(),v=Array.from(key,Number);active=ac
 await ac.resume()
 if(active!==ac)return
 let now=ac.currentTime+.06
 const root=196*2**([0,-3,2,5,-5][e.scene%5]/12)
 const scale=[0,2,4,7,9,12,14,16,19,21]
 const out=ac.createGain();out.gain.value=.115;out.connect(ac.destination)
 let phrase=[0,2,3,1,2,3,1,0],step=.41+v[1]*.059
 for(let i=0;i<8;i++){
  const n=Math.min(9,phrase[i]+(i%2?v[0]:0)+(i>4?v[4]:0))
  const f=root*2**(scale[n]/12)
  const at=now+i*step+(i%2?.037*v[6]:0)
  function note(t,hz,vol,duration,pan){
   const o=ac.createOscillator(),g=ac.createGain(),p=ac.createStereoPanner()
   p.pan.value=pan;o.frequency.value=hz;o.connect(g);g.connect(p);p.connect(out)
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.035)
   g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.start(t);o.stop(t+duration+.01)
  }
  let end=at+1.1+.36*v[5]
  note(at,f,.68,end-at,Math.sin(i)*v[2]*.32)
  if(v[3])note(at,f*2.002,.08*v[3],.65,0)
  if(v[7])note(at,root/2,.12*v[7],1.3,0)
  if(v[8])note(at+step*1.45,f,.10*v[8],1.15,-.44)
 }
 setTimeout(()=>{if(active===ac){silence();finish()}},(step*8+1.88)*1000)
}
