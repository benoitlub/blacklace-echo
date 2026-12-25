// Distances are relative listening mixes, not simulated physical measurements.
// Houses run above the rocks; at the overlook the breakers are more distant.
export const baySoundscape = Object.freeze({
  'bay-overlook': {cutoff:520,pan:.30},
  'bay-houses': {cutoff:940,pan:.50},
  'bay-return': {cutoff:1150,pan:-.45},
});

// Original synthetic sound effect: sparse, nasal gull-like calls, not music or
// a species recording. Articulation uses rough partials and breath rather than
// the forest recording. Silence between irregular clusters is intentional.
export function makeDistantGulls(context) {
  const rate=context.sampleRate,duration=44;
  const buffer=context.createBuffer(1,Math.floor(rate*duration),rate);
  const out=buffer.getChannelData(0);
  let seed=31872;
  function noise(){seed=(seed*1664525+1013904223)>>>0;return seed/2147483648-1}
  function call(start,length,pitch,strength){
    let phase=0,rough=0;
    for(let i=0;i<length*rate;i++){
      const n=Math.floor(start*rate)+i,t=i/rate,x=t/length;
      const envelope=Math.pow(Math.sin(Math.PI*x),1.25)*(.82+.18*Math.sin(t*90));
      const f=pitch*(.77+.52*Math.sin(Math.PI*Math.min(1,x*1.35))-.17*x+x*.035*noise());
      phase+=2*Math.PI*f/rate;
      rough=.83*rough+.17*noise();
      const tone=Math.sin(phase)+.63*Math.sin(2*phase+.3*Math.sin(t*78))+.25*Math.sin(3*phase)+.11*Math.sin(4*phase);
      out[n]+=(.30*tone+.10*rough)*envelope*strength;
    }
  }
  for(const [start,count,pitch,volume] of [[2.3,2,670,.66],[9.65,1,580,.52],[16.4,3,595,.67],[27.2,2,720,.60],[38.1,2,650,.48]]){
    let offset=0;
    for(let j=0;j<count;j++){
      const length=.28+(noise()+1)*.19;
      call(start+offset,length,pitch*(1-j*.07+noise()*.05),volume*(1-j*.10));
      offset+=length+.16+(noise()+1)*.12;
    }
  }
  return buffer;
}

// Listening positions along the houses, not geographic measurements or
// evidence anyone is present. The village courtyard is behind the visitor
// on the outward path, and on the inland right on the return toward Rotas.
const walkMix = Object.freeze({
  'bay-houses': {
    start:{ocean:.105,cutoff:650,wind:.040,gulls:.019,courtyard:.093,water:.052,seaPan:.48,villagePan:-.45},
    middle:{ocean:.157,cutoff:860,wind:.054,gulls:.044,courtyard:.037,water:.023,seaPan:.44,villagePan:-.62},
    end:{ocean:.180,cutoff:600,wind:.060,gulls:.078,courtyard:0,water:0,seaPan:.30,villagePan:-.70},
  },
  'bay-return': {
    start:{ocean:.180,cutoff:600,wind:.060,gulls:.078,courtyard:0,water:0,seaPan:-.30,villagePan:.70},
    middle:{ocean:.157,cutoff:1020,wind:.054,gulls:.044,courtyard:.037,water:.023,seaPan:-.44,villagePan:.62},
    end:{ocean:.105,cutoff:720,wind:.040,gulls:.019,courtyard:.093,water:.052,seaPan:-.48,villagePan:.45},
  },
});
export function bayWalkMix(scene, progress=0) {
  const shape=walkMix[scene];if(!shape)return null;
  const f=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
  const a=f<=.5?shape.start:shape.middle,b=f<=.5?shape.middle:shape.end;
  const x=f<=.5?f*2:(f-.5)*2,t=x*x*(3-2*x);
  return Object.fromEntries(Object.keys(a).map(k=>[k,a[k]+(b[k]-a[k])*t]));
}

// Original, non-musical domestic texture: short wooden/ceramic contact
// sounds with irregular gaps, no voices, no recorded people, no assertion
// that anyone is home. Set very low and spatially inland by the mixer.
export function makeCourtyard(context) {
  const rate=context.sampleRate,duration=37,buffer=context.createBuffer(1,rate*duration,rate),out=buffer.getChannelData(0);
  let seed=90317;const noise=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2147483648-1;};
  for(const [when,kind] of [[1.9,'wood'],[5.4,'ceramic'],[5.78,'ceramic'],[12.7,'wood'],[17.1,'ceramic'],[24.3,'wood'],[24.84,'wood'],[31.9,'ceramic']]){
    const length=kind==='wood'?.16:.23;
    const base=kind==='wood'?160:1180+(noise()+1)*500;
    for(let i=0;i<length*rate;i++){
      const t=i/rate,env=Math.min(1,t/.004)*Math.exp(-t*(kind==='wood'?22:17));
      const body=kind==='wood'?.6*Math.sin(2*Math.PI*base*t)+.18*Math.sin(2*Math.PI*base*2.7*t):.55*Math.sin(2*Math.PI*base*t)+.25*Math.sin(2*Math.PI*base*1.63*t);
      const n=Math.floor(when*rate)+i;
      out[n]+=.46*env*(body+.18*noise()*Math.exp(-t*45));
    }
  }
  return buffer;
}

// Soft water beyond the houses: original procedural trickle, not the
// waterfall loop or a claim that a visible fountain is at this spot.
export function makeCourtyardWater(context) {
  const rate=context.sampleRate,duration=13,buffer=context.createBuffer(1,rate*duration,rate),out=buffer.getChannelData(0);
  let seed=16579,slow=0,fast=0,drop=0;
  const noise=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/2147483648-1};
  for(let i=0;i<out.length;i++){
    const n=noise(),t=i/rate;
    slow+=Math.min(.2,250/rate)*(n-slow);fast+=Math.min(.5,2700/rate)*(n-fast);
    if(noise()>.9978)drop=.34*(.65+.35*noise());
    drop*=Math.exp(-130/rate);
    const mod=.78+.12*Math.sin(2*Math.PI*t/13)+.10*Math.sin(2*Math.PI*3*t/13);
    const seam=Math.min(1,i/(rate*.035),(out.length-1-i)/(rate*.035));
    out[i]=((fast-slow)*.53*mod+drop*noise())*seam;
  }
  return buffer;
}
