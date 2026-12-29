// One transparent atlas per document. Drift follows the scene clock even on
// devices where the slower evolution of the 3D density field is disabled.
const vertex = `#version 300 es
out vec2 uv;
void main(){
  uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`;

const fragment = `#version 300 es
precision highp float;
uniform highp sampler3D field;
uniform float time;
uniform bool night;
in vec2 uv;
out vec4 color;

float billow(vec3 p,vec3 center,vec3 radius){
  vec3 d=(p-center)/radius;
  return 1.-dot(d,d);
}
float density(vec3 p,float bank){
  vec3 q=p*vec3(.11,.11,.11)+vec3(0.,bank*.4,0.);
  vec3 gust=vec3(-.0009,-.00045,.00035)*time;
  float n=texture(field,q+gust).r*.52+
          texture(field,q*2.15+gust*1.6).r*.26+
          texture(field,q*4.4+gust*2.1).r*.14+
          texture(field,q*9.+gust*3.).r*.08;
  p.x+=.10*sin(p.y*8.+bank*3.)+.32*(n-.5);
  float d=billow(p,vec3(0.,-.16,.02),vec3(1.02,.18,.32));
  d=max(d,billow(p,vec3(-.48,-.07,-.04),vec3(.41,.24,.31)));
  d=max(d,billow(p,vec3(.36,.01,.09),vec3(.48,.28,.31)));
  d=max(d,billow(p,vec3(-.07,.08,.08),vec3(.43,.34,.36)));
  d=max(d,billow(p,vec3(.15,.24,-.07),vec3(.26,.26,.23)));
  return smoothstep(-.17,.44,d+2.55*(n-.56));
}

void main(){
  float bank=step(.5,uv.y);
  vec2 xy=(vec2(uv.x,fract(uv.y*2.))-.5)*vec2(2.65,1.34);
  if(bank<.5)xy=vec2(-xy.x,xy.y*1.36);
  vec3 sun=normalize(vec3(.82,.72,.24));
  vec3 shade=night?vec3(.095,.12,.25):vec3(.48,.61,.80);
  vec3 light=night?vec3(.59,.71,.99):vec3(1.12,1.065,1.);
  vec4 sum=vec4(0.);
  // Front-to-back integration. Short and long optical paths give soft
  // self-shadowing and a second, more diffuse component in the interior.
  for(int i=0;i<28;i++){
    vec3 p=vec3(xy,.53-float(i)*.039);
    float rho=density(p,bank);
    if(rho<.01)continue;
    float tau=.8*density(p+sun*.07,bank)+1.2*density(p+sun*.18,bank)
              +1.6*density(p+sun*.35,bank);
    float scatter=.68*exp(-tau*1.05)+.32*exp(-tau*.31);
    vec3 rgb=mix(shade,light,scatter)+vec3(.10,.09,.07)*p.y;
    float a=(1.-sum.a)*(1.-exp(-.53*rho));
    sum+=vec4(rgb,1.)*a;
    if(sum.a>.992)break;
  }
  color=vec4(min(sum.rgb,vec3(sum.a)),sum.a)*smoothstep(0.,.07,min(uv.x,1.-uv.x));
}`;

function makeRenderer(){
  const surface=Object.assign(document.createElement('canvas'),{width:320,height:320});
  const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:false,
    powerPreference:'low-power'});
  if(!gl)return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null;
  gl.useProgram(program);
  const noise=new Uint8Array(64**3);
  let seed=847;
  for(let i=0;i<noise.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    noise[i]=seed>>>24;
  }
  gl.bindTexture(gl.TEXTURE_3D,gl.createTexture());
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage3D(gl.TEXTURE_3D,0,gl.R8,64,64,64,0,gl.RED,gl.UNSIGNED_BYTE,noise);
  const time=gl.getUniformLocation(program,'time'),night=gl.getUniformLocation(program,'night');
  // Read back once per density change, never for every copy on every frame.
  const cache=Object.assign(document.createElement('canvas'),{width:surface.width,height:surface.height});
  const ctx=cache.getContext('2d');
  ctx.globalCompositeOperation='copy';
  let last=-Infinity,dark;
  return (seconds,isNight)=>{
    if(gl.isContextLost())return null;
    if(Math.abs(seconds-last)>=.32||dark!==isNight){
      gl.uniform1f(time,seconds);
      gl.uniform1i(night,Number(isNight));
      gl.drawArrays(gl.TRIANGLES,0,3);
      ctx.drawImage(surface,0,0);
      last=seconds;dark=isNight;
    }
    return cache;
  };
}

let render,still;
function atlas(seconds,night){
  try{
    if(render===undefined)render=makeRenderer();
    const surface=render?.(seconds,night);
    if(surface)return surface;
  }catch{ /* The photographic sky remains usable even if GPU setup fails. */ }
  render=null;
  if(!still){
    still=new Image();
    still.src=new URL('./island-clouds.webp',import.meta.url).href;
  }
  return still.naturalWidth?still:null;
}

// Coordinates in master space: origin, span, centre height, cloud width.
// Never move the mask with the wind or apply an extra viewport transform.
export function paintClouds(ctx,seconds,[left,span,cy,size],night=false){
  const sheet=atlas(seconds,night);
  if(!sheet)return;
  const {width:w,height:h}=ctx.canvas;
  const row=sheet.height/(render?2:4),offset=!render&&night?row*2:0;
  ctx.save();
  for(const [index,scale,speed,phase,dy,opacity] of [
    [1,.68,.007,.77,.09,.71],[0,1,.014,.31,0,.91]
  ]){
    const width=size*w*scale;
    const center=left*w+((phase+seconds*speed)%1)*span*w;
    const y=cy*h+dy*size*w-width*.25;
    ctx.globalAlpha=opacity;
    for(const x of [center-span*w,center,center+span*w]){
      if(x+width/2<0||x-width/2>w)continue;
      ctx.drawImage(sheet,0,offset+index*row,sheet.width,row,x-width/2,y,width,width/2);
    }
  }
  ctx.restore();
}
