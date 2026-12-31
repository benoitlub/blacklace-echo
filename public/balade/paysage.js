const {min,max,sin,cos,atan,PI,exp}=Math
export const clamp=(n,lo=0,hi=1)=>max(lo,min(hi,n))
export const mix=(a,b,t)=>a+(b-a)*t
export const ease=x=>clamp(x)**2*(3-2*clamp(x))
const bell=(x,y,a,b)=>exp(-((x/a)**2+(y/b)**2))
// Conservative depth envelopes calibrated against the real coastal camera.
// A smooth ground plane joins the distant background: no cutout, no invented
// geometry. A bound on near depth keeps the optical expansion below 2.6×.
const WALK_TERRAIN={bridge:[.052,.168,.42,.95,.012],basalt:[.048,.178,.40,.96,.012],terrace:[.048,.151,.44,.95,.009],paved:[.045,.158,.40,.95,.009],beach:[.042,.157,.43,.98,.004]}
export function walkingDepth(profile,x,y){
 const [far,near,start,end,side]=WALK_TERRAIN[profile]??WALK_TERRAIN.paved;
 const ground=ease((y-start)/(end-start));
 return mix(far,near,ground)+side*ground*ease((Math.abs(x-.5)-.28)/.22)
}
export const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
export const paths=[
 {id:'lantern-path',name:'Le chemin des lanternes',to:[1,2],time:14, sea:.64, birds:1, keys:[[954,441],[770,508],[622,550],[638,455],[651,357]],z:4.03},
 {id:'coast',name:'Le sentier côtier',to:[2,4],time:13, sea:1, birds:.77,keys:[[953,442],[915,487],[756,500],[640,466],[568,410]],z:3.64},
 {id:'coast-forest',name:'La lisière de la forêt',to:[3,4],time:13,sea:.26,birds:1.55,keys:[[864,470],[750,518],[676,493],[606,411],[608,326]],z:3.68},
 {id:'sator',name:'La clairière SATOR',to:[4,0],time:12,sea:.03,birds:1.35,keys:[[920,412],[834,452],[755,462],[724,408],[726,333]],z:3.76},
 {id:'waterfall',name:'La cascade du Reboot',to:[0,1],time:14,sea:.07,birds:.92,keys:[[1035,451],[1078,495],[1011,494],[797,416],[568,360]],z:3.28},
 {id:'lantern-return',name:'Vers le port de Rotas',to:[0],time:12,sea:.89,birds:.83,keys:[[791,638],[799,576],[810,505],[826,445],[805,389]],z:2.4}
]
// These walks are used only by the continuous coastal trail; do not reveal them in the film menu.
export const sidePaths=[
 {id:'mangrove-inner',time:11,sea:.02,birds:1.05,keys:[[763,644],[768,603],[775,552],[780,502],[786,460]],z:2.08},
 {id:'sator-hidden',time:10,sea:0,birds:1.26,keys:[[765,611],[766,571],[768,522],[770,476],[780,432]],z:1.86},
 {id:'moscovium-terraces',time:8,sea:.04,birds:.68,stableGeometry:true,keys:[[775,629],[768,591],[744,540],[719,500],[700,458]],z:2.28},
 {id:'moscovium-lower',assetId:'moscovium-terraces',time:7,sea:.03,birds:.65,stableGeometry:true,keys:[[811,650],[827,626],[863,593],[890,548],[899,510]],z:1.75},
 {id:'moscovium-return',time:8,sea:.2,birds:.68,stableGeometry:true,keys:[[767,625],[777,582],[790,535],[799,490],[805,449]],z:2.13},
 // Existing canonical masters: only the walkable portion visible in each image.
 // No inferred reverse camera, no bridge to an unseen volcanic approach.
 {id:'forest',time:15,sea:0,birds:1.48,walkTerrain:'bridge',stride:1.12,localStop:true,keys:[[710,613],[657,545],[627,467],[625,391],[629,309]],z:3.05},
 {id:'mangrove',time:15,sea:.15,birds:1.08,walkTerrain:'bridge',stride:1.12,localStop:true,keys:[[349,635],[380,567],[414,499],[445,443],[466,387]],z:3.0},
 {id:'volcanic-descent',time:16,sea:.30,birds:.72,walkTerrain:'basalt',stride:1.12,localStop:true,keys:[[805,650],[796,588],[867,516],[1048,458],[1152,412]],z:3.15},
 {id:'celestial-plateau',time:12,sea:.2,birds:.66,walkTerrain:'terrace',stride:1.12,localStop:true,keys:[[797,664],[822,610],[851,556],[882,508],[902,480]],z:2.8},
 {id:'furnace',time:13,sea:.08,birds:.53,walkTerrain:'basalt',stride:1.12,localStop:true,keys:[[727,706],[685,650],[599,609],[539,572],[475,524]],z:2.8},

]
export const master = (s,phase='day') => new URL(
 s.id==='lantern-return'&&phase==='night'
  ? '../assets/petit-port-rotas/provisoire/quai-nuit.webp'
  : '../assets/coastal-walk/'+(s.assetId??s.id)+'/'+phase+'/master.webp',
 import.meta.url
).href
const loaded=new Map()
export function getScene(i,phase='day'){
 const s=paths[i]??sidePaths[i-paths.length],url=master(s,phase)
 const cacheKey=s.id+'|'+url
 if(loaded.has(cacheKey))return loaded.get(cacheKey)
 const image=new Image()
 image.src=url
 const lanternNight=s.id==='lantern-path'&&phase==='night'
 const ready=Promise.all([image.decode(),i||lanternNight?null:fetch(new URL('chemin.bin',import.meta.url)).then(r=>r.arrayBuffer()).catch(()=>null)]).then(([,data])=>{
  const depth=data&&data.byteLength===49179?new Uint8Array(data):null
  // The new image frames its steps further left and does not share the day depth map.
  const nightPath={keys:[[760,655],[675,578],[624,528],[594,461],[581,370]],z:2.6}
  const nightReturn={keys:[[1234,644],[1199,600],[1153,553],[1099,495],[1035,435]],z:1.75,waterMask:7}
  return {...s,...(lanternNight?nightPath:s.id==='lantern-return'&&phase==='night'?nightReturn:{}),index:i,image,depth,lanternNight}
 }).catch(e=>{loaded.delete(cacheKey);throw e})
 loaded.set(cacheKey,ready)
 return ready
}
function sample(scene,i,j){
 if(typeof scene.depthSampler==='function')return scene.depthSampler(i/168,j/96);
 if(scene.walkTerrain)return [walkingDepth(scene.walkTerrain,i/168,j/96),0]
 // The painted stonework, shutter frames and railings must not bend as
 // the camera advances. These views use camera motion over a stable plane.
 if(scene.stableGeometry||scene.id==='lantern-return'||scene.lanternNight)return [.087,0]
 const x=i/168,y=j/96
 if(scene.depth){
  const k=(j*169+i)*3,d=scene.depth
  return [(d[k]+d[k+1]*256)/2e5,d[k+2]/95]
 }
 // Smooth terrain in reciprocal metres. Supersede ground with near foliage,
 // mid-distance landmarks and the upper wall of the falls where needed.
 const edge=2*Math.abs(x-.5),basin=ease((y-.31)/.71)
 let z=.047+.198*basin
 let wind=0
 if(scene.index===1){
  const shore=ease((x-.50-y*.17)/.14)
  z=mix(z,.021+.085*ease((y-.50)/.4),shore*(1-ease((y-.64)/.31)))
  z+=.083*ease((.42-x)/.26)*(1-.9*basin)
  z+=.051*bell(x-.27,y-.3,.115,.22)+.04*bell(x-.09,y-.68,.18,.27)
  wind=1.6*bell(x-.17,y-.82,.13,.18)+1.2*bell(x-.51,y,.16,.13)
 }else if(scene.index===2){
  z+=.095*ease((edge-.2)/.68)*(1-basin)+.046*bell(x-.16,y-.37,.15,.25)
  z-=.063*bell(x-.87,y-.43,.15,.18)
  z+=.03*bell(x-.61,y-.21,.12,.3)
  wind=1.15*bell(x-.25,y,.19,.28)+1.35*bell(x-.78,y,.26,.23)+.84*bell(x-.14,y-.7,.16,.27)
 }else if(scene.index===3){
  z+=.081*ease((edge-.19)/.65)*(1-basin)
  z=mix(z,.097,ease((.24-Math.abs(x-.48))/.137)*ease((.75-y)/.15))
  z+=.04*bell(x-.19,y-.49,.13,.25)
  wind=1.32*bell(x-.16,y-.75,.16,.17)+1.4*bell(x-.92,y-.56,.1,.23)+.88*bell(x-.55,y,.22,.11)

 }else if(scene.index===4){
  z=.047+.155*ease((y-.54)/.49)+.046*ease((x-.55)/.27)
  z+=.089*ease((edge-.6)/.37)*(1-basin)+.04*bell(x-.19,y-.87,.19,.19)
  wind=1.49*bell(x-.22,y-.9,.24,.1)+1.04*bell(x-.2,y,.19,.17)
 }
 return [z,wind]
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
 vec2 position=uv*vec2(1536.,870.)-field.zw+wind-eye.xy*point.z;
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
 if(locationId==1 || locationId==2 || locationId==4 || locationId==0 || locationId==5 || locationId==6 || locationId==7 || locationId==8 || locationId==9 || locationId==10){
   float sea=0.;
   if(locationId==1) sea=area(uv,vec2(.884,.489),vec2(.26,.205));
   if(locationId==2) sea=area(uv,vec2(.949,.535),vec2(.095,.12));
   if(locationId==0) sea=area(uv,vec2(.804,.49),vec2(.081,.07));
   if(locationId==5) sea=.33*area(uv,vec2(.114,.427),vec2(.092,.066));
   if(locationId==6) sea=.36*area(uv,vec2(.922,.370),vec2(.066,.061));
   if(locationId==7) sea=.31*area(uv,vec2(.147,.511),vec2(.11,.06));
   if(locationId==8) sea=.45*area(uv,vec2(.948,.49),vec2(.052,.045));
   if(locationId==9) sea=.33*area(uv,vec2(.955,.455),vec2(.045,.04));
   if(locationId==10) sea=.68*area(uv,vec2(.941,.52),vec2(.08,.14));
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
function accelerated(canvas,externalWater){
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
   gl.uniform1i(loc.locationId,s.lanternNight?-1:(s.waterMask??s.index))
   gl.uniform1f(loc.mood,calm?0:1)
   current=s
  }
  if(externalWater&&s.id==='waterfall')gl.uniform1i(loc.locationId,externalWater()?-1:(s.waterMask??s.index));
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
   const buffer=document.createElement('canvas');buffer.width=1536;buffer.height=870
   const ctx=buffer.getContext('2d',{willReadFrequently:true});ctx.drawImage(s.image,0,0,1536,870)
   colors=new Uint32Array(ctx.getImageData(0,0,1536,870).data.buffer)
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
    const a=clamp(u*168/1536,0,167.9999),b=clamp(v*96/870,0,95.9999),p=(a|0)+(b|0)*169
    const z=mix(mix(grid[p],grid[p+1],a%1),mix(grid[p+169],grid[p+170],a%1),b%1)
    const sx=c.x-dx*c.z,sy=c.y-dy*c.z
    const zx=mix(grid[p+1]-grid[p],grid[p+170]-grid[p+169],b%1)*(168/1536)
    const zy=mix(grid[p+169]-grid[p],grid[p+170]-grid[p+1],a%1)*(96/870)
    const step=(z-distance)/clamp(1-sx*zx-sy*zy,.60,8)
    distance+=step;u+=sx*step;v+=sy*step
    if(Math.abs(step)<.00001)break
   }
   let k=(j*nx+i)*2;mesh[k]=clamp(u,0,1534.9);mesh[k+1]=clamp(v,0,868.9)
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
 const f=state.f,step=state.phase,walk=calm?0:state.motion*(s.stride??1)
 const start=state.intro,wide=clamp((aspect-.6)/1.1)
 const k=min(3,Math.floor(f*4)),q=f*4-k
 const axis=d=>{
  const [a,b,c,e]=[-1,0,1,2].map(index=>s.keys[clamp(k+index,0,4)][d])
  return b+.5*q*(c-a+q*(2*a-5*b+4*c-e+q*(3*(b-c)+e-a)))
 }
 const arc=f-.53*sin(f*2*PI)/(2*PI)
 const z=.03+s.z*arc
 const first=s.index===0,ox=first?696:768,oy=first?415:435
 const x=1040*((.044-.082*arc+.062*sin(PI*f))*(1-start)+.012*sin(step)*walk)
 const y=1040*((.028-.083*arc-.059*ease((f-.65)/.35))*(1-start)+.009*sin(step*2+.6)*walk)
 const roll=.0016*sin(step-.5)*walk+(calm?0:.0014*sin(.55*t))
 let h=min(mix(661,545,wide),1090/aspect)
 if(first)h=mix(h,min(759,1330/aspect),start)
 const w=aspect*h
 const baseX=mix(axis(0),mix(704,779,wide),start)
 const baseY=mix(axis(1),441,start)
 // Limit the frustum to the photographed area, even when panning at a corner.
 const X=clamp(baseX+state.panX+sin(step)*walk*1.72,w/2+13,1523-w/2)
 const Y=clamp(baseY+state.panY+sin(step*2)*walk*.94,h/2+13,857-h/2)
 // Reserve photo margins at the outer edges instead of exposing empty pixels.
 const focal=h*1.14
 const margin=focal+(w*w+h*h)/(4*focal)
 const yaw=clamp(state.yaw||0,-atan((X-w/2-13)/margin),atan((1523-X-w/2)/margin))
 const pitch=clamp(state.pitch||0,-atan((Y-h/2-13)/margin),atan((857-Y-h/2)/margin))
 return {x,y,z,roll,cx:X,cy:Y,ox,oy,w,h,panX:X-baseX,panY:Y-baseY,focal,
  yaw,pitch,cyaw:cos(yaw),syaw:sin(yaw),cpitch:cos(pitch),spitch:sin(pitch)}
}
function placeInView(x,y,c){
 const u=x/c.focal,v=y/c.focal,z=c.cyaw+c.syaw*u
 const depth=c.cpitch*z+c.spitch*v
 return [(c.cyaw*u-c.syaw)*c.focal/depth,(c.cpitch*v-c.spitch*z)*c.focal/depth]
}
// Project a still art point through the same depth and camera as the walk.
export function projectScenePoint(scene,c,u,v,width,height){
 const z=sample(scene,Math.round(u*168),Math.round(v*96))[0],d=1-z*c.z
 const x=(u*1536-c.ox-c.x*z)/d-(c.cx-c.ox)
 const y=(v*870-c.oy-c.y*z)/d-(c.cy-c.oy)
 const [px,py]=placeInView(cos(c.roll)*x+sin(c.roll)*y,-sin(c.roll)*x+cos(c.roll)*y,c)
 return [width*(.5+px/c.w),height*(.5+py/c.h)]
}
function ambientLayer(canvas){
 const g=canvas.getContext('2d')
 const particles=Array.from({length:220},(_,i)=>[Math.random(),Math.random(),Math.random(),i*.738])
 const halo=g.createRadialGradient(0,0,0,0,0,1)
 halo.addColorStop(0,'rgba(255,235,127,.56)');halo.addColorStop(.24,'rgba(255,166,35,.29)');halo.addColorStop(1,'rgba(248,131,19,0)')
 return (scene,c,t,hardware)=>{
  const W=canvas.width,H=canvas.height,scale=W/c.w
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H)
  if(scene.index===0&&!scene.lanternNight&&!hardware){
   g.globalCompositeOperation='lighter'
   for(const [u,v,r] of [[232,122,65],[319,193,52],[453,232,33],[851,522,43],[1278,566,73],[728,358,16]]){
    const d=sample(scene,Math.round(u*168/1536),Math.round(v*96/870))[0]
    const dep=1-d*c.z,px=(u-c.ox-c.x*d)/dep+c.ox-c.cx,py=(v-c.oy-c.y*d)/dep+c.oy-c.cy
    const radius=r*scale/dep
    const [x,y]=placeInView(px,py,c)
    g.setTransform(radius,0,0,radius,W/2+x*scale,H/2+y*scale)
    g.globalAlpha=.72+.12*sin(5*t+u)+.078*sin(11*t+v)
    g.fillStyle=halo;g.fillRect(-1,-1,2,2)
   }
  }
  g.globalCompositeOperation='source-over'
  if(calm)return
  for(const [a,b,r,n] of particles){
   const petal=n<17,life=petal?9.5:15
   const age=(t+b*life)%life
   const z=2+r*11
   const dep=z-c.z
   if(dep<.9)continue
   const tX=petal?((n%2>1?-1:1)*(-2.2+age*.51+.33*sin(n+age*1.9))+(a-.5)*3):(a*12-6+.33*sin(.59*t+n))
   const tY=petal?(-2.6+age*.64+.07*cos(n+3.1*age)):(age*.45-3.15+.23*cos(t*.56+n))
   const [x,y]=placeInView((tX*1040-c.x)/dep+c.ox-c.cx,(tY*1040-c.y)/dep+c.oy-c.cy,c)
   if(Math.abs(x)>c.w*.55||Math.abs(y)>c.h*.56)continue
   const alpha=ease((dep-.9)*1.3)*ease(age)*ease(life-age)
   const size=clamp((petal?16.5:3.8)*scale/dep,.65,petal?28:3.7)
   g.setTransform(size,0,0,size,W/2+x*scale,H/2+y*scale)
   if(petal){
    g.rotate(age*3.13+n*.79+sin(n+age*4.77));g.scale(1,.16+.57*Math.abs(cos(n+age*4.45)))
    g.globalAlpha=.84*alpha;g.fillStyle=scene.index===2?'#e4b75b':'#e83765'
    g.beginPath();g.moveTo(-1,0);g.bezierCurveTo(-.4,-1.25,1.3,-1,1,0);g.bezierCurveTo(.8,.96,-.3,1.1,-1,0);g.fill()
    g.fillStyle='#ffae70';g.globalAlpha*=.73;g.beginPath();g.moveTo(-1,0);g.lineTo(.9,.1);g.lineTo(.4,.4);g.fill()
   }else{
    g.globalAlpha=alpha*(.22+.48*sin(.98*t+n)**2);g.fillStyle='#fff4a8'
    g.beginPath();g.arc(0,0,1,0,PI*2);g.fill()
   }
  }
 }
}
export function createPainter(surface=document.querySelector('#vista'),air=document.querySelector('#air'),{externalWater}={}){
 let draw
 const atmosphere=ambientLayer(air)
 let gpu=false,ratio,zoom=1,lastRaster=null
 try{draw=accelerated(surface,externalWater);gpu=!!draw}catch(e){console.warn(e)}
 function fallback(){
  lastRaster=null;const blank=surface.cloneNode(false)
  surface.replaceWith(blank);surface=blank;gpu=false;draw=software(surface);size()
 }
 function size(){
  const w=surface.clientWidth,h=surface.clientHeight
  if(!w||!h)return
  const factor=min(devicePixelRatio||1,Math.sqrt((gpu?1900000:940000)/(w*h)))*zoom
  ratio=w/h
  const width=max(1,Math.round(w*factor)),height=max(1,Math.round(h*factor))
  if(surface.width!==width||surface.height!==height){surface.width=width;surface.height=height}
  if(air.width!==width||air.height!==height){air.width=width;air.height=height}
 }
 if(!gpu)fallback()
 else surface.addEventListener('webglcontextlost',fallback,{once:true})
 size()
 window.addEventListener('resize',size)
 let frames=0,elapsed=0
 const render=(scene,state,time,dt)=>{
  if(++frames===24){
   if(elapsed>1.3&&zoom>.64&&state.motion>.5){zoom*=.79;size()}
   frames=0;elapsed=0
  }
  elapsed+=dt
  const cam=camera(scene,state,ratio,time)
  const renderedTime=calm?0:time;draw(scene,cam,renderedTime);lastRaster={scene,cam,time:renderedTime,width:surface.width,height:surface.height}
  atmosphere(scene,cam,time,gpu)
  return cam
 }
 // WebGL buffers are discarded after the browser presents a frame. On a
 // voluntary shutter only, synchronously repaint the last *same* projection
 // and shader time (no new path step or particle tick), then copy it.
 render.canSnapshot=()=>Boolean(lastRaster&&lastRaster.width===surface.width&&lastRaster.height===surface.height);
 render.snapshot=()=>{
  if(!render.canSnapshot())return null;
  if(gpu)draw(lastRaster.scene,lastRaster.cam,lastRaster.time);
  return {node:surface,data:surface.toDataURL('image/png')};
 };
 render.resize=size
 return render
}
