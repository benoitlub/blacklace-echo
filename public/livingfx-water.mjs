// LivingFX 2.5D extension. Image-conditioned water only; no scene or clock ownership.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(v,d)=>typeof v==='number'&&Number.isFinite(v)?v:d;
export function waterMotion(input={}){return {sea:clamp(finite(input.sea,1),.2,1.8),wind:clamp(finite(input.wind,1),.2,1.8),cover:clamp(finite(input.cover,1),0,1.5),night:input.night===true};}
export function advanceWater(state,delta,input){const target=waterMotion(input),dt=clamp(finite(delta,0),0,.15),a=1-Math.exp(-dt/1.5);return {time:state.time+dt*(.65+.35*state.wind),sea:state.sea+(target.sea-state.sea)*a,wind:state.wind+(target.wind-state.wind)*a,cover:state.cover+(target.cover-state.cover)*a,night:target.night};}
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
function inside(x,y,poly){let inPoly=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inPoly=!inPoly;}return inPoly;}
function edgeDistance(x,y,poly){let d=Infinity;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[j],[c,e]=poly[i],dx=c-a,dy=e-b,t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1),0,1);d=Math.min(d,Math.hypot(x-a-dx*t,y-b-dy*t));}return d;}
// All positions measured in original master pixels. Feather is inward only; no motion outside the polygon.
// R: mask, G: visual depth, B: local wave amplitude, A: opaque metadata. No source pixels modified.
export function buildWaterMask(profile,maxSide=768){const {width,height,regions}=profile;if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||!Array.isArray(regions))throw new Error('Invalid water profile');const scale=Math.min(1,clamp(finite(maxSide,768),8,1536)/Math.max(width,height)),w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale)),data=new Uint8Array(w*h*4);for(let n=3;n<data.length;n+=4)data[n]=255;
 for(const r of regions){const poly=r.polygon;if(!Array.isArray(poly)||poly.length<3||!poly.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))throw new Error('Invalid water polygon');const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]),x0=clamp(Math.floor(Math.min(...xs)*w/width),0,w-1),x1=clamp(Math.ceil(Math.max(...xs)*w/width),0,w-1),y0=clamp(Math.floor(Math.min(...ys)*h/height),0,h-1),y1=clamp(Math.ceil(Math.max(...ys)*h/height),0,h-1),feather=clamp(finite(r.feather,8),1,30);for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++){const x=(i+.5)*width/w,y=(j+.5)*height/h;if(!inside(x,y,poly))continue;const a=Math.round(255*smooth(edgeDistance(x,y,poly)/feather));const k=(j*w+i)*4;if(a>data[k]){data[k]=a;data[k+1]=Math.round(255*clamp(finite(r.depth,.5),0,1));data[k+2]=Math.round(255*clamp(finite(r.strength,.6),0,1));}}}
 return {width:w,height:h,data};}
export const waterVertex=`#version 300 es
precision highp float;out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
export const waterFragment=`#version 300 es
precision highp float;precision highp int;in vec2 uv;out vec4 outColor;uniform sampler2D art,mask;uniform vec2 sourcePx;uniform float t,sea,wind,cover,night;
float waterColor(vec3 c){return smoothstep(.025,.16,min(c.g-c.r,c.b-c.r))*smoothstep(.15,.35,c.b);}
void main(){vec2 p=vec2(uv.x,1.-uv.y);vec3 m=texture(mask,p).rgb;if(m.r<.003){outColor=vec4(0.);return;}vec3 original=texture(art,p).rgb;float gate=waterColor(original);if(gate<.005){outColor=vec4(0.);return;}
float a=(.6+1.6*m.b)*sea;float f1=sin(p.x*92.+p.y*166.-t*2.7),f2=sin(p.x*147.-p.y*248.+t*1.9);vec2 offset=vec2(f1+.42*f2,.47*sin(p.x*68.+p.y*234.+t*2.3))*a/sourcePx;
vec2 q=clamp(p+offset,vec2(0.),vec2(1.));vec3 moved=texture(art,q).rgb;float safe=smoothstep(.15,.75,texture(mask,q).r)*waterColor(moved);vec3 color=mix(original,moved,safe);
// Smooth subpixel crest variations, anchored to painted water. No invented boats, no strobes.
float crest=pow(.5+.5*sin(p.y*(190.+90.*m.g)+10.*sin(p.x*43.+t*.41)-t*(2.+wind)),8.);float breakup=.5+.5*sin(93.*p.x+19.*sin(25.*p.y+t*.17));float glint=crest*breakup*.055*m.b*sea*(1.-.52*cover)*(1.-.85*night);
color=mix(color,color*vec3(.98,1.006,1.018),m.g*.37);color=clamp(color+glint*vec3(.68,.92,1.),0.,1.);
float alpha=m.r*gate*.78;outColor=vec4(color,alpha);}
`;
export function createWaterLayer(canvas,{image,profile,onStatus=()=>{},motion={},maxSide=1024}={}){
 if(!canvas||!image||!profile||image.naturalWidth!==profile.width||image.naturalHeight!==profile.height){onStatus('unmatched');return null;}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');canvas.style.visibility='hidden';
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!gl){onStatus('unavailable');canvas.style.visibility='hidden';return null;}
 let p,vs,fs,art,mask,vao,raf=0,alive=true,lost=false,last=null,lastDraw=0,target=waterMotion(motion),state={time:0,...target};const uniforms={};const objects=[];let frames=0,needsReveal=true;
 function clean(){for(const [kind,obj] of objects.reverse())gl['delete'+kind](obj);objects.length=0;}
 function keep(kind,obj){objects.push([kind,obj]);return obj;}
 function visibility(on){canvas.style.visibility=on?'visible':'hidden';}
 function status(s){onStatus(s);canvas.dataset.waterStatus=s;}
 function shader(k,src){const s=keep('Shader',gl.createShader(k));gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
 function texture(unit,bytes){const tex=keep('Texture',gl.createTexture());gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);if(bytes)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,bytes.width,bytes.height,0,gl.RGBA,gl.UNSIGNED_BYTE,bytes.data);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);return tex;}
 try{p=keep('Program',gl.createProgram());vs=shader(gl.VERTEX_SHADER,waterVertex);fs=shader(gl.FRAGMENT_SHADER,waterFragment);gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));vao=keep('VertexArray',gl.createVertexArray());art=texture(0,null);mask=texture(1,buildWaterMask(profile));gl.useProgram(p);for(const name of ['art','mask','sourcePx','t','sea','wind','cover','night'])uniforms[name]=gl.getUniformLocation(p,name);gl.uniform1i(uniforms.art,0);gl.uniform1i(uniforms.mask,1);gl.uniform2f(uniforms.sourcePx,profile.width,profile.height);const size=Math.min(maxSide, innerWidth<700?768:1024),scale=Math.min(1,size/Math.max(profile.width,profile.height));canvas.width=Math.max(1,Math.round(profile.width*scale));canvas.height=Math.max(1,Math.round(profile.height*scale));gl.viewport(0,0,canvas.width,canvas.height);if(gl.getError()!==gl.NO_ERROR)throw new Error('Water setup failed');}catch(e){clean();visibility(false);status('unavailable');return null;}
 function draw(now){if(!alive||lost||document.hidden||reduced.matches){raf=0;return;}raf=requestAnimationFrame(draw);if(now-lastDraw<66)return;const dt=last===null?0:(now-last)/1000;last=now;lastDraw=now;state=advanceWater(state,dt,target);gl.useProgram(p);gl.bindVertexArray(vao);gl.uniform1f(uniforms.t,state.time);gl.uniform1f(uniforms.sea,state.sea);gl.uniform1f(uniforms.wind,state.wind);gl.uniform1f(uniforms.cover,state.cover);gl.uniform1f(uniforms.night,state.night?1:0);gl.drawArrays(gl.TRIANGLES,0,3);frames++;if(needsReveal){visibility(true);needsReveal=false;}canvas.dataset.waterFrame=String(frames);canvas.dataset.waterSea=state.sea.toFixed(3);canvas.dataset.waterNight=String(state.night);canvas.dataset.waterCover=state.cover.toFixed(3);}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=null;lastDraw=0;needsReveal=true;visibility(false);}
 function resume(){stop();if(!alive||lost)return;if(reduced.matches){status('reduced');return;}if(document.hidden){status('hidden');return;}status('active');raf=requestAnimationFrame(draw);}
 function loss(e){e.preventDefault();lost=true;stop();status('context-lost');}
 function restored(){status('recreate-required');}
 canvas.addEventListener('webglcontextlost',loss);canvas.addEventListener('webglcontextrestored',restored);document.addEventListener('visibilitychange',resume);reduced.addEventListener?.('change',resume);resume();
 return {setMotion(input){target=waterMotion(input);},getStats(){return {frames,...state,width:canvas.width,height:canvas.height};},destroy(){if(!alive)return;alive=false;stop();canvas.removeEventListener('webglcontextlost',loss);canvas.removeEventListener('webglcontextrestored',restored);document.removeEventListener('visibilitychange',resume);reduced.removeEventListener?.('change',resume);if(!lost)clean();status('disposed');}};
}
