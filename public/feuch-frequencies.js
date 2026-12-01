// Feuch Frequencies: analyze only explicitly supplied, authorized audio.
export function createFeuchFrequencies(){
 let context=null,analyser=null,source=null,buffer=null;
 const values={bass:0,mid:0,treble:0,energy:0};
 async function connect(stream){
  if(!stream || typeof stream.getAudioTracks!=='function')throw new TypeError('An authorized audio stream is required');
  if(!stream.getAudioTracks().length)throw new Error('No audio track');
  if(!context)context=new AudioContext();
  await context.resume();
  source?.disconnect();analyser?.disconnect();
  analyser=context.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.65;
  source=context.createMediaStreamSource(stream);source.connect(analyser);
  buffer=new Uint8Array(analyser.frequencyBinCount);
 }
 function sample(){
  const target={bass:0,mid:0,treble:0,energy:0};
  if(analyser&&context?.state==='running'){
   analyser.getByteFrequencyData(buffer);
   const band=(lo,hi)=>{const step=context.sampleRate/analyser.fftSize;let sum=0,n=0;for(let i=Math.max(1,Math.ceil(lo/step));i<Math.min(buffer.length,Math.ceil(hi/step));i++){sum+=buffer[i];n++;}return n?sum/n/255:0;};
   target.bass=band(30,180);target.mid=band(180,2500);target.treble=band(2500,10000);target.energy=(target.bass+target.mid+target.treble)/3;
  }
  for(const key of Object.keys(values))values[key]+=(target[key]-values[key])*.18;
  return {...values};
 }
 async function destroy(){source?.disconnect();analyser?.disconnect();if(context&&context.state!=='closed')await context.close();context=analyser=source=buffer=null;for(const key of Object.keys(values))values[key]=0;}
 return {connect,sample,destroy};
}
