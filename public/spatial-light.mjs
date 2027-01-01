// Experimental pure world-space shadow sampler. No network, DOM or clock ownership.
// Coordinates: metres east/north, seconds on a shared caller-owned travel clock.
// Sun vector points toward the sun; flat receiver approximation, not ray tracing.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export function cloudShadow({x,y,z=0,travel=0,cover=1,sun=[.6,.4,.7],night=false,clouds=[]}){
  if(night||!Number.isFinite(sun[2])||sun[2]<=.05)return 0;
  let transmission=1;
  for(const c of clouds){
    if(!(c.radius>0)||!(c.height>z))continue;
    const dz=c.height-z;
    const dx=x+sun[0]/sun[2]*dz-c.x-(c.vx??0)*travel;
    const dy=y+sun[1]/sun[2]*dz-c.y-(c.vy??0)*travel;
    const opacity=smooth(1-Math.hypot(dx,dy)/c.radius)*clamp((c.opacity??.25)*cover,0,.65);
    transmission*=1-opacity;
  }
  return clamp((1-transmission)*smooth((sun[2]-.05)/.2),0,.65);
}
export function materialLight(shadow,material){
  const response={sky:0,water:.65,facade:1,ground:1,vegetation:.8,emissive:0};
  return 1-clamp(shadow,0,.65)*(response[material]??0);
}
