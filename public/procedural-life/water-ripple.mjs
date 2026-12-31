// Shared native-pixel refraction kernel extracted without changing Noa V4.1 defaults.
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function clearance(a,w,h){
 const dist=new Uint16Array(w*h);
 for(let i=0;i<dist.length;i++)dist[i]=a[i*4+3]>220?65535:0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x;dist[i]=Math.min(dist[i],x?dist[i-1]+1:0,y?dist[i-w]+1:0);
 }
 for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){
  const i=y*w+x;dist[i]=Math.min(dist[i],x<w-1?dist[i+1]+1:0,y<h-1?dist[i+w]+1:0);
 }
 return dist;
}
export function sampleMaskedPixel(source,w,h,x,y,u,v,limit,output,p,blend=1){
 const dist=Math.hypot(u,v);if(dist>limit){const f=limit/dist;u*=f;v*=f;}
 const sx=clamp(x-u,0,w-2),sy=clamp(y-v,0,h-2),ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy;
 const a=(iy*w+ix)*4,b=a+4,k=a+w*4,l=k+4;
 for(let j=0;j<3;j++){
  const rgb=(source[a+j]*(1-fx)+source[b+j]*fx)*(1-fy)+(source[k+j]*(1-fx)+source[l+j]*fx)*fy;
  output[p+j]=output[p+j]*(1-blend)+rgb*blend;
 }
}
export const poolWaterTuning=Object.freeze({ax:.116,ay:.176,bx:.054,by:.158,dx1:1.02,dx2:.53,dy1:1.2,dy2:.50,light:25});
export function ripplePoolPixel(source,w,h,x,y,t,fade,limit,d,p,strength=1,lightGain=1){
 const q=poolWaterTuning;
 const a=x*q.ax+y*q.ay-t*2.0+Math.sin(x*.031-y*.025)*.8,b=x*q.bx-y*q.by+t*1.45;
 sampleMaskedPixel(source,w,h,x,y,(Math.sin(a)*q.dx1+Math.sin(b)*q.dx2)*fade*strength,(Math.cos(b)*q.dy1+Math.sin(a)*q.dy2)*fade*strength,limit,d,p);
 const light=(Math.max(0,Math.cos(a)*Math.cos(b))**5)*fade*(.2+.8*(d[p]+d[p+1]+d[p+2])/765)*q.light*lightGain;
 d[p]=Math.min(255,d[p]+light*.67);d[p+1]=Math.min(255,d[p+1]+light);d[p+2]=Math.min(255,d[p+2]+light*.92);
}
