// A dependency-free, bounded spherical panorama renderer. Longitude ±90°.
// Texture rows are latitude-linear; no wrap at the sides.
const rad=Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export function cameraBounds(aspect,pitch,vertical=[-64,86],fov=56){
 const t=Math.tan(fov*rad/2)/Math.max(1,aspect);
 const cone=Math.atan(t*Math.hypot(aspect,1))/rad;
 const p=clamp(pitch,vertical[0]+cone,vertical[1]-cone);
 const yaw=90-Math.asin(clamp(Math.sin(cone*rad)/Math.cos(p*rad),0,1))/rad;
 return {pitch:p,yawLimit:Math.max(0,yaw),t,cone};
}
export function mountPanorama180({canvas,texture,overlay=null,vertical=[-64,86],initial={yaw:0,pitch:0},fov=56}){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});
 if(!gl)throw Error('WebGL unavailable');
 const vertex='attribute vec2 p; varying vec2 uv; void main(){ uv=p; gl_Position=vec4(p,0.,1.); }';
 const fragment=`precision highp float; varying vec2 uv; uniform sampler2D base,fx; uniform vec2 lens,lat; uniform float yaw,pitch,roll;
 void main(){vec2 q=uv*lens; q=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*q;
 vec3 v=normalize(vec3(q,1.)); float c=cos(pitch),s=sin(pitch);
 v=vec3(v.x,v.y*c+v.z*s,v.z*c-v.y*s); c=cos(yaw);s=sin(yaw);
 v=vec3(v.x*c+v.z*s,v.y,v.z*c-v.x*s);
 vec2 p=vec2(atan(v.x,v.z)/3.14159265359+.5,(lat.y-asin(clamp(v.y,-1.,1.)))/(lat.y-lat.x));
 vec4 a=texture2D(base,p),b=texture2D(fx,p);gl_FragColor=vec4(mix(a.rgb,b.rgb,b.a),1.);}`;
 const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};
 const program=gl.createProgram(),vs=sh(gl.VERTEX_SHADER,vertex),fs=sh(gl.FRAGMENT_SHADER,fragment);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const pos=gl.getAttribLocation(program,'p');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
 const uni=n=>gl.getUniformLocation(program,n);
 function make(unit,source){const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(source)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));return tex}
 const base=make(0,texture),fx=make(1,overlay);gl.uniform1i(uni('base'),0);gl.uniform1i(uni('fx'),1);gl.uniform2f(uni('lat'),...vertical.map(x=>x*rad));
 let yaw=initial.yaw,pitch=initial.pitch,roll=0,dead=false;
 function draw({refreshOverlay=false,swayYaw=0,swayRoll=0}={}){
  if(dead)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
  const scale=Math.min(devicePixelRatio||1,2,1600/Math.max(w,h)),cw=Math.round(w*scale),ch=Math.round(h*scale);
  if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;gl.viewport(0,0,cw,ch)}
  const b=cameraBounds(w/h,pitch,vertical,fov);pitch=b.pitch;yaw=clamp(yaw,-b.yawLimit,b.yawLimit);
  gl.uniform2f(uni('lens'),b.t*w/h,b.t);gl.uniform1f(uni('pitch'),pitch*rad);gl.uniform1f(uni('yaw'),clamp(yaw+swayYaw,-b.yawLimit,b.yawLimit)*rad);gl.uniform1f(uni('roll'),(roll+swayRoll)*rad);
  if(refreshOverlay&&overlay){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,fx);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,overlay)}
  gl.drawArrays(gl.TRIANGLE_STRIP,0,4);canvas.dataset.yaw=yaw.toFixed(2);canvas.dataset.pitch=pitch.toFixed(2);
 }
 function look(nextYaw,nextPitch){yaw=Number.isFinite(nextYaw)?nextYaw:yaw;pitch=Number.isFinite(nextPitch)?nextPitch:pitch;draw()}
 function nudge(dx,dy){look(yaw+dx,pitch+dy)}
 function dispose(){dead=true;gl.deleteTexture(base);gl.deleteTexture(fx);gl.deleteBuffer(buffer);gl.deleteProgram(program);gl.deleteShader(vs);gl.deleteShader(fs)}
 draw();return {draw,look,nudge,dispose,get view(){return {yaw,pitch}}};
}
