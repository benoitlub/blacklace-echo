const {min,max,sin,cos,atan,PI,exp}=Math
export const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n))
export const mix=(a,b,t)=>a+(b-a)*t
export const ease=x=>clamp(x)**2*(3-2*clamp(x))
const bell=(x,y,a,b)=>exp(-((x/a)**2+(y/b)**2))
export const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
function sample(s,i,j){
 const x=i/168,y=j/96,e=Math.abs(x-.5)*2
 return [.073+.084*e*e+.133*max(0,(y-.42)/.58), y<.17?.16:0]
}
const vertex=`
precision highp float;
attribute vec4 point;
uniform vec2 scale;
uniform vec4 eye;
uniform vec4 field;
uniform vec4 gaze;
uniform float focal;
uniform float time;
varying vec2 uv;
varying float omega;
void main(){
 uv=point.xy;
 float w=point.w;
 vec2 wind=vec2(sin(time*1.63+uv.x*26.+uv.y*7.)+.6*sin(2.39*time+uv.y*11.),.69*cos(.8*time+uv.x*32.+uv.y*12.))*w;
 float depth=1.-eye.z*point.z;
 vec2 position=uv*vec2(1536.,1024.)-field.zw+wind-eye.xy*point.z;
 position-=(field.xy-field.zw)*depth;
 vec2 roll=vec2(cos(eye.w),sin(eye.w));
 position=mat2(roll.x,-roll.y,roll.y,roll.x)*position;
 // Rotate the perspective ray about the optical centre, not the image.
 vec3 ray=vec3(position/focal,depth);
 ray.xz=mat2(gaze.x,gaze.y,-gaze.y,gaze.x)*ray.xz;
 ray.yz=mat2(gaze.z,gaze.w,-gaze.w,gaze.z)*ray.yz;
 gl_Position=vec4(ray.xy*focal*scale,0.,ray.z);
 omega=point.z;
}`
const fragment=`
precision highp float;
varying vec2 uv;
varying float omega;
uniform sampler2D tex;
uniform float time;
uniform int locationId;
uniform float mood;
uniform vec2 pixels;
float area(vec2 v,vec2 c,vec2 r){
 vec2 p=(v-c)/r;return max(0.,1.-dot(p,p));
}
void main(){
 vec2 pos=uv;
 float foamy=0.;
 if(locationId==1 || locationId==2 || locationId==4 || locationId==0 || locationId==5){
   float sea=0.;
   if(locationId==1) sea=area(uv,vec2(.884,.489),vec2(.26,.205));
   if(locationId==2) sea=area(uv,vec2(.949,.535),vec2(.095,.12));
   if(locationId==0) sea=area(uv,vec2(.804,.49),vec2(.081,.07));
   if(locationId==5) sea=area(uv,vec2(.233,.41),vec2(.30,.133));
   if(locationId==4){
     sea=area(uv,vec2(.49,.718),vec2(.287,.1));
     float falls=area(uv,vec2(.35,.29),vec2(.141,.29))+area(uv,vec2(.438,.28),vec2(.05,.233));
     float spray=sin(uv.y*104.-time*10.+sin(uv.x*189.));
     pos.y+=.0018*spray*falls*mood;
     foamy=falls*spray*.048;
   }
   vec2 ripple=vec2(sin(uv.y*373.+time*2.7+sin(uv.x*74.)),sin(uv.x*140.+uv.y*360.-time*3.1));
   pos+=ripple*vec2(.0013,.00175)*sea*mood;
   foamy+=pow(max(0.,ripple.y*ripple.x),5.)*.44*sea;
 }
 vec3 rgb=texture2D(tex,pos).rgb;
 vec2 screen=gl_FragCoord.xy/pixels;
 float vig=dot(screen-.5,screen-.5);
 rgb*=1.028-.215*vig;
 float shade=max(0.,.32-dot(rgb,vec3(.3,.48,.22)));
 rgb+=vec3(-.005,.047,.061)*shade;
 rgb+=vec3(1.,.80,.47)*(.08+.016*sin(.68*time))*area(screen,vec2(.85,1.),vec2(.47,.67));
 if(locationId==0){
   float f=.68+.12*sin(time*4.2)+.07*sin(time*10.4);
   float glow=area(uv,vec2(.554,.60),vec2(.041,.067))+area(uv,vec2(.832,.65),vec2(.068,.11))+area(uv,vec2(.151,.14),vec2(.086,.145))+area(uv,vec2(.208,.222),vec2(.072,.124))+area(uv,vec2(.295,.266),vec2(.041,.075))+area(uv,vec2(.473,.412),vec2(.022,.035));
   rgb+=vec3(.36,.15,.035)*glow*glow*f;
 }
 gl_FragColor=vec4(rgb+vec3(foamy*mood),1.);
}`
function accelerated(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power',depth:false})
 if(!gl)return null
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
  const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const loc=Object.fromEntries(['eye','field','scale','gaze','focal','time','locationId','pixels','mood'].map(n=>[n,gl.getUniformLocation(program,n)]))
 const attr=gl.getAttribLocation(program,'point')
 gl.enableVertexAttribArray(attr)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.vertexAttribPointer(attr,4,gl.FLOAT,false,0,0)
 const indices=[]
 for(let j=0;j<96;j++)for(let i=0;i<168;i++){
  const a=j*169+i
  indices.push(a,a+1,a+170,a,a+170,a+169)
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE)
 for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR)
 let current
 return (s,c,t)=>{
  if(s!==current){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s.image)
   const points=[]
   for(let j=0;j<=96;j++)for(let i=0;i<=168;i++)points.push(i/168,j/96,...sample(s,i,j))
   gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(points),gl.STATIC_DRAW)
   gl.uniform1i(loc.locationId,s.index)
   gl.uniform1f(loc.mood,calm?0:1)
   current=s
  }
  gl.viewport(0,0,canvas.width,canvas.height)
  gl.uniform2f(loc.pixels,canvas.width,canvas.height)
  gl.uniform4f(loc.eye,c.x,c.y,c.z,c.roll)
  gl.uniform4f(loc.field,c.cx,c.cy,c.ox,c.oy)
  gl.uniform2f(loc.scale,2/c.w,-2/c.h)
  gl.uniform4f(loc.gaze,c.cyaw,c.syaw,c.cpitch,c.spitch)
  gl.uniform1f(loc.focal,c.focal)
  gl.uniform1f(loc.time,t)
  gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
 }
}
// A software projection for browsers without accelerated graphics. Invert the
// projection on a coarse grid, then interpolate UVs across each output tile.
function software(canvas){
 const g=canvas.getContext('2d',{alpha:false})
 let img,colors,current,grid,previous
 return (s,c,t)=>{
  const w=canvas.width,h=canvas.height
  if(s!==current){
   const buffer=document.createElement('canvas');buffer.width=1536;buffer.height=1024
   const ctx=buffer.getContext('2d',{willReadFrequently:true});ctx.drawImage(s.image,0,0,1536,1024)
   colors=new Uint32Array(ctx.getImageData(0,0,1536,1024).data.buffer)
   grid=new Float32Array(169*97)
   for(let j=0;j<=96;j++)for(let i=0;i<=168;i++)grid[j*169+i]=sample(s,i,j)[0]
   current=s;previous=null
  }
  if(!img||w!==img.width||h!==img.height){img=g.createImageData(w,h);previous=null}
  // At rest only the independent particles and firelight need updating.
  if(previous&&previous.scene===s&&absDiff(c,previous)<.22)return
  previous={...c,scene:s}
  function absDiff(a,b){
   return Math.abs(a.cx-b.cx)+Math.abs(a.cy-b.cy)+Math.abs(a.z-b.z)*80+Math.abs(a.w-b.w)+Math.abs(a.x-b.x)*.14+Math.abs(a.y-b.y)*.14+(Math.abs(a.yaw-b.yaw)+Math.abs(a.pitch-b.pitch))*a.focal
  }
  const dest=new Uint32Array(img.data.buffer),n=10,nx=Math.ceil(w/n)+1
  const mesh=new Float32Array(nx*(Math.ceil(h/n)+1)*2)
  const ca=cos(c.roll),sa=sin(c.roll)
  for(let j=0;j<=Math.ceil(h/n);j++)for(let i=0;i<nx;i++){
   let x=(i*n/w-.5)*c.w,y=(j*n/h-.5)*c.h
   // Undo head rotation (pitch, then yaw) before casting the terrain ray.
   x/=c.focal;y/=c.focal
   const z0=c.cpitch-c.spitch*y
   y=c.cpitch*y+c.spitch
   const z1=c.cyaw*z0-c.syaw*x
   x=(c.cyaw*x+c.syaw*z0)*c.focal/z1;y*=c.focal/z1
   let dx=ca*x-sa*y+c.cx-c.ox,dy=sa*x+ca*y+c.cy-c.oy
   let u=c.ox+dx*(1-c.z*.103)+c.x*.103,v=c.oy+dy*(1-c.z*.103)+c.y*.103
   // Solve the intersection of this ray with the height field. Use the
   // directional derivative along the ray to stabilise steep surfaces.
   let distance=.103
   for(let l=0;l<7;l++){
    const a=clamp(u*168/1536,0,167.9999),b=clamp(v*96/1024,0,95.9999),p=(a|0)+(b|0)*169
    const z=mix(mix(grid[p],grid[p+1],a%1),mix(grid[p+169],grid[p+170],a%1),b%1)
    const sx=c.x-dx*c.z,sy=c.y-dy*c.z
    const zx=mix(grid[p+1]-grid[p],grid[p+170]-grid[p+169],b%1)*(168/1536)
    const zy=mix(grid[p+169]-grid[p],grid[p+170]-grid[p+1],a%1)*(96/1024)
    const step=(z-distance)/clamp(1-sx*zx-sy*zy,.60,8)
    distance+=step;u+=sx*step;v+=sy*step
    if(Math.abs(step)<.00001)break
   }
   let k=(j*nx+i)*2;mesh[k]=clamp(u,0,1534.9);mesh[k+1]=clamp(v,0,1022.9)
  }
  for(let y=0;y<h;y++){
   let row=(y/n|0)*nx*2,a=y%n/n
   for(let x=0;x<w;x+=n){
    const l=row+(x/n)*2,r=l+nx*2
    let u=mix(mesh[l],mesh[r],a),v=mix(mesh[l+1],mesh[r+1],a)
    let du=(mix(mesh[l+2],mesh[r+2],a)-u)/n,dv=(mix(mesh[l+3],mesh[r+3],a)-v)/n
    const end=min(w,x+n)
    for(let i=x;i<end;i++,u+=du,v+=dv){
     const idx=(u|0)+(v|0)*1536
     const f=(u%1*256)|0,k=(v%1*256)|0
     const A=colors[idx],B=colors[idx+1],C=colors[idx+1536],D=colors[idx+1537]
     const ab=(((A&0xff00ff)*(256-f)+(B&0xff00ff)*f)>>>8)&0xff00ff,cd=(((C&0xff00ff)*(256-f)+(D&0xff00ff)*f)>>>8)&0xff00ff
     const gg=(((A&65280)*(256-f)+(B&65280)*f)*(256-k)+((C&65280)*(256-f)+(D&65280)*f)*k)>>>16
     dest[y*w+i]=0xff000000|((ab*(256-k)+cd*k)>>>8)&0xff00ff|gg&65280
    }
   }
  }
  g.putImageData(img,0,0)
 }
}
export function camera(s,state,aspect,t){
 const f=state.f,step=state.phase,walk=calm?0:state.motion
 const start=state.intro,wide=clamp((aspect-.6)/1.1)
 const k=min(3,Math.floor(f*4)),q=f*4-k
 const axis=d=>{
  const [a,b,c,e]=[-1,0,1,2].map(index=>s.keys[clamp(k+index,0,4)][d])
  return b+.5*q*(c-a+q*(2*a-5*b+4*c-e+q*(3*(b-c)+e-a)))
 }
 const arc=f-.53*sin(f*2*PI)/(2*PI)
 const z=.03+s.z*arc
 const first=s.index===0,ox=first?696:768,oy=first?415:419
 const x=1040*((.044-.082*arc+.062*sin(PI*f))*(1-start)+.012*sin(step)*walk)
 const y=1040*((.028-.083*arc-.059*ease((f-.65)/.35))*(1-start)+.009*sin(step*2+.6)*walk)
 const roll=.0016*sin(step-.5)*walk+(calm?0:.0014*sin(.55*t))
 let h=min(974,1440/aspect)*(1-.20*f)
 if(first)h=mix(h,min(759,1330/aspect),start)
 const w=aspect*h
 const baseX=mix(axis(0),mix(704,779,wide),start)
 const baseY=mix(axis(1),441,start)
 // Limit the frustum to the photographed area, even when panning at a corner.
 const X=clamp(baseX+state.panX+sin(step)*walk*1.72,w/2+13,1523-w/2)
 const Y=clamp(baseY+state.panY+sin(step*2)*walk*.94,h/2+13,1011-h/2)
 // Reserve photo margins at the outer edges instead of exposing empty pixels.
 const focal=h*1.14
 const margin=focal+(w*w+h*h)/(4*focal)
 const yaw=clamp(state.yaw||0,-atan((X-w/2-13)/margin),atan((1523-X-w/2)/margin))
 const pitch=clamp(state.pitch||0,-atan((Y-h/2-13)/margin),atan((1011-Y-h/2)/margin))
 return {x,y,z,roll,cx:X,cy:Y,ox,oy,w,h,panX:X-baseX,panY:Y-baseY,focal,
  yaw,pitch,cyaw:cos(yaw),syaw:sin(yaw),cpitch:cos(pitch),spitch:sin(pitch)}
}
export function createPainter(surface=document.querySelector('#vista'),air=document.querySelector('#air')){
 let draw
 
 let gpu=false,ratio,zoom=1
 try{draw=accelerated(surface);gpu=!!draw}catch(e){console.warn(e)}
 function fallback(){
  const blank=surface.cloneNode(false)
  surface.replaceWith(blank);surface=blank;gpu=false;draw=software(surface);size()
 }
 function size(){
  const w=surface.clientWidth,h=surface.clientHeight
  if(!w||!h)return
  const factor=min(devicePixelRatio||1,Math.sqrt((gpu?1900000:940000)/(w*h)))*zoom
  ratio=w/h
  surface.width=max(1,Math.round(w*factor));surface.height=max(1,Math.round(h*factor))
  air.width=surface.width;air.height=surface.height
 }
 if(!gpu)fallback()
 else surface.addEventListener('webglcontextlost',fallback,{once:true})
 size()
 window.addEventListener('resize',size)
 let frames=0,elapsed=0
 return (scene,state,time,dt)=>{
  if(++frames===24){
   if(elapsed>1.3&&zoom>.64&&state.motion>.5){zoom*=.79;size()}
   frames=0;elapsed=0
  }
  elapsed+=dt
  const cam=camera(scene,state,ratio,time)
  draw(scene,cam,calm?0:time)
  
  return cam
 }
}
