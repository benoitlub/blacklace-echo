// The same source photograph, reprojected only within conservative openings.
// A mask keeps moving pixels off buildings, trees, people and terrace furniture.
const p=(...xy)=>xy.reduce((out,x,i)=>i%2?(out.at(-1).push(x),out):[...out,[x]],[]);
export const bayProfiles=Object.freeze({
  birdyDay:{
    depth:[p(.012,.138,.176,.125,.211,.19,.272,.213,.351,.246,.348,.301,.277,.363,.245,.399,.219,.449,.180,.497,.104,.512,.077,.467,.026,.419,.015,.363)],
    sky:[p(.023,.126,.164,.125,.182,.176,.170,.204,.099,.192,.023,.20),p(.274,.189,.298,.185,.345,.216,.345,.239,.282,.229)],
    water:[p(.108,.406,.202,.388,.251,.381,.237,.434,.187,.486,.106,.515,.085,.478)],
  },
  birdyNight:{
    depth:[p(.815,.15,.991,.15,.993,.49,.931,.485,.907,.441,.895,.378,.875,.377,.865,.456,.826,.444,.809,.395,.808,.313)],
    sky:[p(.817,.154,.991,.154,.993,.333,.941,.308,.88,.296,.811,.303)],
    water:[p(.81,.401,.866,.395,.869,.448,.846,.466,.812,.443),p(.916,.388,.993,.391,.993,.502,.935,.478,.907,.452)],
    night:true
  },
  overlook:{
    sky:[p(.351,.026,.985,.023,.988,.342,.902,.329,.84,.285,.811,.29,.735,.265,.671,.198,.59,.185,.506,.207,.445,.227,.39,.218,.348,.185)],
    externalWater:true
  }
});
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
export function inverseDepth(x,y){return {far:[-x*6,-y*3],mid:[-x*15,-y*9],near:[-x*26,-y*15]};}
const load=url=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=url;});
const canvasFor=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
function polygonMask(w,h,polygons){
  const mask=canvasFor(w,h),g=mask.getContext('2d');
  // Feather a few source pixels entirely inside the safe openings.
  g.filter='blur(1.7px)';g.fillStyle='white';
  for(const points of polygons??[]){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x*w,y*h):g.moveTo(x*w,y*h));g.closePath();g.fill();
  }
  g.filter='none';return mask;
}
function imageMask(w,h,img){
  const mask=canvasFor(w,h),g=mask.getContext('2d',{willReadFrequently:true});
  g.drawImage(img,0,0,w,h);const data=g.getImageData(0,0,w,h);
  for(let i=0;i<data.data.length;i+=4){
    const l=Math.round((data.data[i]*.213+data.data[i+1]*.715+data.data[i+2]*.072)*data.data[i+3]/255);
    data.data[i]=data.data[i+1]=data.data[i+2]=255;data.data[i+3]=l;
  }
  g.putImageData(data,0,0);return mask;
}
export function createBayWeather(canvas){
  const g=canvas.getContext('2d',{alpha:true});let picture,profile,stage,masks={},generation=0,ready=false,w=0,h=0;
  let points=[],target={wind:1,sea:1,cloud:1,light:1},motion={...target},cloudClock=0,seaClock=0,previous=null;
  function setMotion(value){for(const key of Object.keys(target)){const next=Number(value?.[key]);target[key]=Number.isFinite(next)?clamp(next,.35,1.8):1;}}
  function clear(){if(g)g.clearRect(0,0,canvas.width,canvas.height);}
  async function source(url,key,waterMask){
    const token=++generation;ready=false;delete canvas.dataset.weatherReady;clear();
    const next=bayProfiles[key];if(!g||!next)return false;
    try{
      const [art,ocean]=await Promise.all([load(url),waterMask?load(waterMask):Promise.resolve(null)]);
      if(token!==generation)return false;
      picture=art;profile=next;
      w=Math.min(1100,art.naturalWidth);h=Math.round(w*art.naturalHeight/art.naturalWidth);
      canvas.width=w;canvas.height=h;
      stage=canvasFor(w,h);masks={
        depth:profile.depth?polygonMask(w,h,profile.depth):null,
        sky:polygonMask(w,h,profile.sky),
        water:ocean?imageMask(w,h,ocean):polygonMask(w,h,profile.water)
      };
      // Pick genuine sea pixels, including highlights already in the photograph.
      const probe=canvasFor(w,h),ctx=probe.getContext('2d',{willReadFrequently:true});
      ctx.drawImage(art,0,0,w,h);
      const rgba=ctx.getImageData(0,0,w,h).data,alpha=masks.water.getContext('2d').getImageData(0,0,w,h).data;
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
  function draw(seconds,{x=0,y=0,animate=true}={}){
    if(!ready||!g)return;
    clear();const dt=previous===null?0:clamp(seconds-previous,0,.2);previous=seconds;
    for(const key of Object.keys(motion))motion[key]+=(target[key]-motion[key])*(1-Math.exp(-dt*1.3));
    if(animate){cloudClock+=dt*motion.cloud;seaClock+=dt*motion.sea;}
    const tc=animate?cloudClock:0,t=animate?seaClock:0;
    canvas.dataset.motionCloud=motion.cloud.toFixed(2);canvas.dataset.motionSea=motion.sea.toFixed(2);
    const fx=clamp(x,-12,12)*w/1000,fy=clamp(y,-8,8)*h/700;
    if(masks.depth)layer(masks.depth,fx,fy);
    // Actual cloud texture moves very slowly. The sky mask never crosses the horizon.
    const cloud=animate?Math.sin(tc/29)*w*.009*motion.wind:0;
    if(animate||fx||fy)layer(masks.sky,fx+cloud,fy*.5);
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
