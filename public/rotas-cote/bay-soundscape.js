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
