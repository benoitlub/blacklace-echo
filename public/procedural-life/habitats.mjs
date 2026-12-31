import {createFlock,rng} from './flock.mjs';
import {renderShoal} from './render.mjs';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)};
const defaultCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
// Native pixels of the unmodified Birdy panorama. Not the weekly portraits.
export const birdyShoal=Object.freeze({
  x:548,y:572,w:510,h:184,count:20,seed:847,opacity:.87,
  water:[[551,589],[1055,589],[1055,695],[1000,710],[940,715],[880,731],[816,742],[741,751],[655,739],[584,711],[551,675]]
});
export function createShallowShoal(source,profile=birdyShoal,makeCanvas=defaultCanvas){
 const {x,y,w,h,water,count,seed,opacity,scale=.83,mode,waterAlpha,palette,strictMask=false}=profile;
 const mask=makeCanvas(w,h),mg=mask.getContext('2d',{willReadFrequently:true});
 const layer=makeCanvas(w,h),g=layer.getContext('2d');
 mg.drawImage(source,x,y,w,h,0,0,w,h);
 const rgba=mg.getImageData(0,0,w,h).data;
 mg.clearRect(0,0,w,h);mg.fillStyle='white';mg.beginPath();
 water.forEach(([px,py],i)=>i?mg.lineTo(px-x,py-y):mg.moveTo(px-x,py-y));mg.closePath();mg.fill();
 const matte=mg.getImageData(0,0,w,h);
 const inside=(px,py)=>{let hit=false;for(let i=0,j=water.length-1;i<water.length;j=i++){const [xi,yi]=water[i],[xj,yj]=water[j];if((yi>py)!==(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)hit=!hit;}return hit;};
 for(let j=0;j<w*h;j++){
   const k=j*4,r=rgba[k],gr=rgba[k+1],b=rgba[k+2];
   const edge=Math.min(j%w,w-1-j%w,Math.floor(j/w),h-1-Math.floor(j/w));
   // Blue/green pixels only: tropical vegetation, petals and wood stay intact.
   if(strictMask&&!inside(x+j%w+.5,y+Math.floor(j/w)+.5)){matte.data[k+3]=0;continue;}
   matte.data[k+3]*=(waterAlpha?waterAlpha(r,gr,b):smooth((Math.min(gr,b)-r-14)/42))*smooth(edge/13);
 }
 mg.putImageData(matte,0,0);
 const flock=createFlock({count,seed});for(let i=0;i<count;i++)flock.scale[i]*=scale;
 let last=null;
 return {
   draw(target,t,{active=true,sea=1}={}){
     if(!active||!Number.isFinite(t)){last=null;return;}
     const dt=last===null?0:clamp(t-last,0,.12);last=t;
     flock.setMode(mode??(sea>1.3?'current':'calm'));
     // Bounded substeps, even after a suspended tab or a frozen view.
     for(let remaining=dt;remaining>1e-6;){const step=Math.min(remaining,.025);flock.step(step);remaining-=step;}
     renderShoal(g,flock,w,h,flock.time,{backgroundEnabled:false,detail:false,palette});
     g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0);g.globalCompositeOperation='source-over';
     target.save();target.globalAlpha*=opacity;target.drawImage(layer,x,y);target.restore();
   },
   pause(){last=null;},
   get time(){return flock.time},mask
 };
}
// Local, foreground habitats. Coordinates are calibrated independently for
// Noa's two illustrations; no implied continuous panorama or fish in the pool.
export const noaButterflyHabitats=Object.freeze({
 front:[{x:79,y:226,rx:41,ry:30},{x:183,y:314,rx:33,ry:39}],
 terrasse:[{x:78,y:217,rx:40,ry:37},{x:160,y:322,rx:36,ry:31}]
});
export function createButterflies(habitats,seed=741){
 const rand=rng(seed);
 const agents=habitats.map((r,i)=>({...r,phase:rand()*6.28,offset:i*9+rand()*2,size:1.55+rand()*.65}));
 return {
 draw(g,t,{active=true}={}){
  if(!active||!Number.isFinite(t))return;
  for(const a of agents){
   const cycle=((t+a.offset)%23+23)%23;
   if(cycle>17.5)continue; // pauses in foliage; not constant visual noise
   const vis=smooth(cycle/1.1)*smooth((17.5-cycle)/1.1);
   const p=t*.49+a.phase,x=a.x+a.rx*(.65*Math.sin(p)+.25*Math.sin(p*2.7)),y=a.y+a.ry*(.68*Math.cos(p*.82)+.23*Math.sin(p*3.1));
   const vx=.65*Math.cos(p)+.675*Math.cos(p*2.7),flap=.18+.82*Math.abs(Math.sin(t*13+a.phase));
   g.save();g.translate(x,y);g.rotate(Math.atan2(.45*Math.cos(p*.82),vx||.001)+Math.PI/2);g.scale(a.size,a.size);g.globalAlpha*=vis*.87;
   for(const side of [-1,1]){
    g.save();g.scale(side*flap,1);
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(1,-5,7,-6,5,-1);g.quadraticCurveTo(7,4,0,2);g.closePath();
    g.fillStyle='#283e42';g.fill();
    g.beginPath();g.moveTo(.6,0);g.quadraticCurveTo(3,-4.5,4.7,-3.3);g.quadraticCurveTo(5.3,-1.7,1.3,.7);g.closePath();g.fillStyle='#e7b961';g.fill();
    g.beginPath();g.moveTo(1,1);g.quadraticCurveTo(5,.6,4.1,2.7);g.quadraticCurveTo(2.6,4,1,1);g.fillStyle='#4eb9aa';g.fill();g.restore();
   }
   g.strokeStyle='#253335';g.lineWidth=.72;g.beginPath();g.moveTo(0,-2.5);g.lineTo(0,3.8);g.stroke();g.restore();
  }
 }
 };
}
