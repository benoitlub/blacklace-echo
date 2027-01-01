import {createCloudFront} from './island-ambience.js';
import {paintClouds} from './island-clouds.js';
// The same source photograph, reprojected only within conservative openings.
// A mask keeps moving pixels off buildings, trees, people and terrace furniture.
const p=(...xy)=>xy.reduce((out,x,i)=>i%2?(out.at(-1).push(x),out):[...out,[x]],[]);
export const bayProfiles=Object.freeze({
  birdyDay:{
    clouds:[0,.37,.164,.125],
    depth:[p(.012,.138,.176,.125,.211,.19,.272,.213,.351,.246,.348,.301,.277,.363,.245,.399,.219,.449,.180,.497,.104,.512,.077,.467,.026,.419,.015,.363)],
    sky:[p(.023,.126,.164,.125,.182,.176,.170,.204,.099,.192,.023,.20),p(.274,.189,.298,.185,.345,.216,.345,.239,.282,.229)],
    water:[p(.108,.406,.202,.388,.251,.381,.237,.434,.187,.486,.106,.515,.085,.478)],
  },
  birdyNight:{
    clouds:[.80,.21,.23,.157],
    depth:[p(.815,.15,.991,.15,.993,.49,.931,.485,.907,.441,.895,.378,.875,.377,.865,.456,.826,.444,.809,.395,.808,.313)],
    sky:[p(.817,.154,.991,.154,.993,.333,.941,.308,.88,.296,.811,.303)],
    water:[p(.81,.401,.866,.395,.869,.448,.846,.466,.812,.443),p(.916,.388,.993,.391,.993,.502,.935,.478,.907,.452)],
    night:true
  },
  overlook:{
    clouds:[.42,.59,.092,.259],
    // Trace above the actual promontory and right of the palm. The
    // margin is wider than the vertical feather; no mountain pixels enter.
    sky:[p(.442,0,.998,0,.998,.337,.937,.334,.916,.301,.882,.307,.845,.319,.815,.286,.786,.247,.749,.207,.696,.202,.656,.175,.609,.17,.56,.177,.515,.196,.474,.19,.442,.17)],
    externalWater:true
  },
  overlookNight:{
    clouds:[.42,.55,.09,.19],
    // Two sky apertures intentionally exclude the fixed moon and palm, and stay above the night ridge.
    sky:[p(.442,0,.852,0,.852,.267,.82,.246,.78,.207,.75,.176,.69,.172,.64,.154,.59,.157,.54,.174,.50,.176,.46,.159,.442,.15),p(.95,0,.995,0,.995,.335,.952,.335,.95,.25)],
    externalWater:true,night:true
  }
});
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function inverseDepth(x,y){return {far:[-x*6,-y*3],mid:[-x*15,-y*9],near:[-x*26,-y*15]};}
const load=url=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=url;});
const canvasFor=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function polygonMask(w,h,polygons,blur=1.7){
  const mask=canvasFor(w,h),g=mask.getContext('2d');
  // Feather a few source pixels entirely inside the safe openings.
  g.filter=`blur(${blur}px)`;g.fillStyle='white';
  for(const points of polygons??[]){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x*w,y*h):g.moveTo(x*w,y*h));g.closePath();g.fill();
  }
  g.filter='none';return mask;
}
function imageMask(w,h,img,margin=0){
  const mask=canvasFor(w,h),g=mask.getContext('2d',{willReadFrequently:true});
  g.drawImage(img,0,0,w,h);const data=g.getImageData(0,0,w,h);
  for(let i=0;i<data.data.length;i+=4){
    const l=Math.round((data.data[i]*.213+data.data[i+1]*.715+data.data[i+2]*.072)*data.data[i+3]/255);
    data.data[i]=data.data[i+1]=data.data[i+2]=255;data.data[i+3]=l;
  }
  if(margin){
    // Two separable minimum passes with a short taper: no sample from land
    // enters the water mask even at the strongest displacement. Once on load.
    const src=new Uint8Array(w*h),horizontal=new Uint8Array(w*h),safe=new Uint8Array(w*h);
    for(let i=0;i<src.length;i++)src[i]=data.data[i*4+3];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let m=255;for(let j=Math.max(0,x-margin);j<=Math.min(w-1,x+margin);j++)m=Math.min(m,src[y*w+j]);horizontal[y*w+x]=m;
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let m=255;for(let j=Math.max(0,y-margin);j<=Math.min(h-1,y+margin);j++)m=Math.min(m,horizontal[j*w+x]);safe[y*w+x]=m;
    }
    // Feather inward at the deepest part of the footprint, not into land.
    const feather=Math.max(2,Math.round(margin/2));
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let m=0,n=0;for(let j=Math.max(0,x-feather);j<=Math.min(w-1,x+feather);j++){m+=safe[y*w+j];n++;}horizontal[y*w+x]=m/n;
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let m=0,n=0;for(let j=Math.max(0,y-feather);j<=Math.min(h-1,y+feather);j++){m+=horizontal[j*w+x];n++;}data.data[(y*w+x)*4+3]=Math.min(src[y*w+x],Math.round(m/n));
    }
  }
  g.putImageData(data,0,0);return mask;
}
export function createBayWeather(canvas){
  const g=canvas.getContext('2d',{alpha:true});let picture,profile,stage,skyWork,masks={},generation=0,ready=false,w=0,h=0;
  const front=createCloudFront();
  let points=[],target={wind:1,sea:1,cloud:1,light:1},motion={...target},cloudClock=0,seaClock=0,previous=null;
  function setMotion(value){front.select(value?.sky);for(const key of Object.keys(target)){const next=Number(value?.[key]);target[key]=Number.isFinite(next)?clamp(next,.35,1.8):1;}}
  function clear(){if(g)g.clearRect(0,0,canvas.width,canvas.height);}
  async function source(url,key,waterMask){
    const token=++generation;ready=false;delete canvas.dataset.weatherReady;clear();
    const next=bayProfiles[key];if(!g||!next)return false;
    try{
      const [art,ocean]=await Promise.all([load(url),waterMask?load(waterMask):Promise.resolve(null)]);
      if(token!==generation)return false;
      picture=art;profile=next;
      // Render the layered bay at a bounded mobile-friendly resolution. Source
      // art remains full size in the registered static three layers.
      const renderWidth=next.externalWater?clamp(Math.round(canvas.clientWidth||1100),960,1440):1100;
      w=Math.min(renderWidth,art.naturalWidth);h=Math.round(w*art.naturalHeight/art.naturalWidth);
      canvas.width=w;canvas.height=h;
      stage=canvasFor(w,h);skyWork=profile.externalWater?canvasFor(w,h):null;masks={
        depth:profile.depth?polygonMask(w,h,profile.depth):null,
        sky:polygonMask(w,h,profile.sky,profile.externalWater?Math.max(4,w*.006):1.7),
        water:ocean?imageMask(w,h,ocean,profile.externalWater?Math.max(5,Math.round(w*.014)):0):polygonMask(w,h,profile.water)
      };
      // Pick genuine sea pixels, including highlights already in the photograph.
      const probe=canvasFor(w,h),ctx=probe.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(art,0,0,w,h);
      const rgba=ctx.getImageData(0,0,w,h).data,alpha=masks.water.getContext('2d').getImageData(0,0,w,h).data;
      // The seven daytime portraits vary a little. Exclude petals, foliage
      // and the lamp along the boundary of the opening for each portrait.
      if(key==='birdyDay'){
        const sky=masks.sky.getContext('2d'),matte=sky.getImageData(0,0,w,h);
        for(let i=0;i<rgba.length;i+=4){
          if(!matte.data[i+3])continue;
          const blue=rgba[i+2],green=rgba[i+1],red=rgba[i];
          matte.data[i+3]*=clamp((blue-138)/50,0,1)*clamp((green-red+20)/20,0,1);
        }
        sky.putImageData(matte,0,0);
      }
      points=[];let salt=3719;
      const random=()=>{salt=(salt*16807)%2147483647;return salt/2147483647;};
      for(let j=0;j<3200&&points.length<100;j++){
        const x=Math.floor(random()*w),y=Math.floor(random()*h),i=(y*w+x)*4;
        if(alpha[i+3]<245)continue;
        const luminance=(rgba[i]+rgba[i+1]+rgba[i+2])/765;
        if(luminance<(profile.night ? .12 : .32)||rgba[i+2]<rgba[i]||rgba[i+1]<rgba[i]*.95)continue;
        points.push({x,y,phase:random()*Math.PI*2,size:1.6+random()*5,lum:luminance,speed:.7+random()*.8});
      }
      ready=true;canvas.dataset.weatherReady='true';return true;
    } catch {if(token===generation){clear();delete canvas.dataset.weatherReady;}return false;}
  }
  function layer(mask,dx,dy,paint){
    if(!mask)return;
    const b=stage.getContext('2d');b.clearRect(0,0,w,h);
    b.drawImage(picture,dx,dy,w,h);
    paint?.(b);
    b.globalCompositeOperation='destination-in';b.drawImage(mask,0,0);b.globalCompositeOperation='source-over';
    g.drawImage(stage,0,0);
  }
  function cappedSky(seconds,fx,fy){
    if(!masks.sky)return;
    // Drift the photographed sky behind the volumetric foreground.
    // Cross-dissolve the wrapped samples over eight seconds; the main interval
    // is a steady slow drift. The mask is anchored to the registered plate.
    const duration=34,elapsed=((seconds%duration)+duration)%duration,blendStart=26;
    const speed=w*.00155;
    const dx=elapsed*speed,other=(elapsed-duration)*speed;
    const b=stage.getContext('2d');b.clearRect(0,0,w,h);
    const work=skyWork.getContext('2d');
    const crop=(offset,opacity)=>{
      const shift=fx+offset;
      work.clearRect(0,0,w,h);
      work.drawImage(picture,shift,fy,w,h);
      // Both sampled and destination sky must be inside calibrated openings.
      // A horizontal shift never samples a mountain, tree, or roof; the edge
      // reveals the undistorted master rather than stretching an image border.
      work.globalCompositeOperation='destination-in';work.drawImage(masks.sky,shift,fy);work.globalCompositeOperation='source-over';
      b.globalAlpha=opacity;b.drawImage(skyWork,0,0);b.globalAlpha=1;
    };
    crop(dx,1);
    if(elapsed>blendStart){const a=(elapsed-blendStart)/(duration-blendStart);crop(other,a*a*(3-2*a));}
    paintClouds(b,seconds,profile.clouds,!!profile.night,front.state);
    b.globalCompositeOperation='destination-in';b.drawImage(masks.sky,0,0);b.globalCompositeOperation='source-over';g.drawImage(stage,0,0);
    canvas.dataset.cloudTravel=dx.toFixed(2);
  }
  function coastalWaves(t,fx,fy){
    const b=stage.getContext('2d');b.clearRect(0,0,w,h);
    const horizon=.359,base=.095,frequency=26,velocity=1.34;
    const phase=y=>frequency*Math.log(base+Math.max(0,y/h-horizon))-t*velocity;
    const band=Math.max(2,Math.round(h/180));
    // The foamy photographed water is advected in perspective bands: the
    // same crest progresses towards shore and the front at the horizon moves
    // more slowly. Warp is bounded by the eroded sea mask above.
    for(let y=Math.floor(h*horizon)-4;y<h;y+=band){
      const near=Math.max(0,y/h-horizon),a=phase(y),scale=Math.min(1,near/.32);
      const dy=Math.sin(a)*h*.009*scale + Math.sin(a*.51+.9)*h*.0025*scale;
      const dx=Math.cos(a+.35)*w*.0026*scale+fx*.5;
      const sy=clamp(y+dy-fy*.4,0,h-band),sh=Math.min(band,h-y);
      b.drawImage(picture,0,sy*picture.naturalHeight/h,picture.naturalWidth,sh*picture.naturalHeight/h,dx,y,w,sh+.3);
      if(dx>0)b.drawImage(picture,0,sy*picture.naturalHeight/h,1,sh*picture.naturalHeight/h,0,y,dx,sh+.3);
      else if(dx<0)b.drawImage(picture,picture.naturalWidth-1,sy*picture.naturalHeight/h,1,sh*picture.naturalHeight/h,w+dx,y,-dx,sh+.3);
    }
    // Let crests emerge in irregular broken lengths, not parallel neon bars.
    // The same analytic wave phase used by the source drives their progression.
    b.globalCompositeOperation='screen';b.lineCap='round';
    const rand=(n)=>{const a=Math.sin(n*78.233+19.19)*43758.5453;return a-Math.floor(a);};
    let frontCount=0;
    const first=Math.floor((phase(h*horizon))/(2*Math.PI))-1,last=Math.ceil(phase(h)/(2*Math.PI))+1;
    for(let k=first;k<=last;k++){
      const d=Math.exp((k*Math.PI*2+t*velocity)/frequency)-base;
      if(d<.028||d>.475)continue;
      const y=(horizon+d)*h,near=clamp(d/.38,0,1),reveal=Math.min(1,(d-.028)/.045,(.475-d)/.05);
      if(reveal<=0)continue;frontCount++;
      for(let j=0;j<20;j++){
        const seed=k*37+j*3,exist=rand(seed);if(exist<.34)continue;
        let x=(j/20+.028*(rand(seed+1)-.5))*w;
        const span=(.018+rand(seed+2)*.057)*w*(.55+near*.65),yy=y+near*(x/w-.42)*h*.043+Math.sin(x/w*14+k*.73)*h*.006*near;
        const flicker=.65+.35*Math.sin(t*.8+seed*3.1),alpha=reveal*flicker*(.10+near*.17)*(.5+.5*exist)*motion.light*(profile.night?.46:1);
        const grad=b.createLinearGradient(x-span*.5,yy,x+span*.5,yy);grad.addColorStop(0,'rgba(226,255,255,0)');grad.addColorStop(.24,`rgba(205,243,250,${alpha*.55})`);grad.addColorStop(.56,`rgba(246,255,251,${alpha})`);grad.addColorStop(1,'rgba(226,255,255,0)');
        b.strokeStyle=grad;b.lineWidth=.65+near*.9;b.beginPath();b.moveTo(x-span*.5,yy-2*near);b.quadraticCurveTo(x,yy+.7,x+span*.5,yy+2.6*near);b.stroke();
      }
    }
    // Photo-derived individual glints, correlated with the passing wave front.
    for(const v of points){
      const near=Math.max(0,v.y/h-horizon),a=phase(v.y),glint=Math.max(0,Math.sin(t*v.speed+v.phase))**3*(.35+.65*Math.max(0,Math.cos(a))**2);
      if(glint<.03)continue;
      const cx=v.x+fx*.5+Math.cos(a)*w*.002*near/.38,cy=v.y+Math.sin(a)*h*.009*near/.38,rw=v.size*(.8+near*2.7),opacity=glint*(.22+v.lum*.46)*motion.light*(profile.night?.58:1);
      const glow=b.createLinearGradient(cx-rw,cy,cx+rw,cy);glow.addColorStop(0,'rgba(230,255,255,0)');glow.addColorStop(.5,`rgba(245,255,246,${opacity})`);glow.addColorStop(1,'rgba(230,255,255,0)');b.fillStyle=glow;b.fillRect(cx-rw,cy,rw*2,.8+near*2);
    }
    b.globalCompositeOperation='destination-in';b.drawImage(masks.water,0,0);b.globalCompositeOperation='source-over';g.drawImage(stage,0,0);
    canvas.dataset.waveFronts=String(frontCount);
    canvas.dataset.waveTravel=(t*velocity).toFixed(2);
  }
  function draw(seconds,{x=0,y=0,animate=true}={}){
    if(!ready||!g)return;
    clear();const dt=previous===null?0:clamp(seconds-previous,0,.2);previous=seconds;
    for(const key of Object.keys(motion))motion[key]+=(target[key]-motion[key])*(1-Math.exp(-dt*1.3));
    if(animate){cloudClock=front.advance(dt,motion.cloud*(profile.externalWater?motion.wind:1)).travel;seaClock+=dt*motion.sea;}
    const tc=animate?cloudClock:0,t=animate?seaClock:0;
    canvas.dataset.sky=front.state.sky;
    canvas.dataset.motionCloud=motion.cloud.toFixed(2);canvas.dataset.motionSea=motion.sea.toFixed(2);
    const fx=clamp(x,-12,12)*w/1000,fy=clamp(y,-8,8)*h/700;
    if(profile.externalWater){
      if(animate){cappedSky(tc,fx,fy);coastalWaves(t,fx,fy);}
      return;
    }
    if(masks.depth)layer(masks.depth,fx,fy);
    // Actual cloud texture moves very slowly. The sky mask never crosses the horizon.
    const cloud=animate?Math.sin(tc/29)*w*.009*motion.wind:0;
    if(animate||fx||fy)layer(masks.sky,fx+cloud,fy*.5,b=>{
      if(!animate)return;
      b.save();b.translate(fx,fy*.5);
      paintClouds(b,tc,profile.clouds,!!profile.night,front.state);
      b.restore();
    });
    if(animate||fx||fy){
      layer(masks.water,fx*.79+Math.sin(t*.61)*w*.0009,fy*.65+Math.sin(t*.43)*h*.0012*motion.sea,(b)=>{
        if(!animate)return;
        b.globalCompositeOperation='screen';
        for(const v of points){
          const glint=Math.max(0,Math.sin(t*v.speed+v.phase))**4;
          if(glint<.03)continue;
          const rw=v.size*(profile.night?1.12:1)*(1+v.y/h),a=glint*(.16+v.lum*.30)*motion.light;
          const cx=v.x+fx*.79+Math.sin(t*.68+v.phase)*w*.0016,cy=v.y+fy*.65+Math.cos(t*.52+v.phase)*h*.001;
          const glow=b.createLinearGradient(cx-rw,cy,cx+rw,cy);
          const rgb=profile.night?'205,227,255':'255,249,210';
          glow.addColorStop(0,'rgba('+rgb+',0)');glow.addColorStop(.5,'rgba('+rgb+','+a+')');glow.addColorStop(1,'rgba('+rgb+',0)');
          b.fillStyle=glow;b.fillRect(cx-rw,cy,rw*2,profile.night?1.7:1.3);
        }
        b.globalCompositeOperation='source-over';
      });
    }
  }
  function invalidate(){generation++;ready=false;delete canvas.dataset.weatherReady;clear();}
  return {source,draw,clear,invalidate,setMotion};
}
