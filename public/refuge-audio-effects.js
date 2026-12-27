// Mix a short, bounded echo/filter into the existing authorized recording.
// No generated music, extra recording, feedback, or extra AudioContext.
const profiles = Object.freeze({
 roots: {wet:.16,delay:.095,cutoff:1800},
 echo: {wet:.36,delay:.29,cutoff:2400},
 photism: {wet:.38,delay:.18,cutoff:1250},
 mirror: {wet:.24,delay:.06,cutoff:3200},
});
export function createRefugeAudioEffect(ctx,input,output){
 const dry=ctx.createGain(), wet=ctx.createGain(), delay=ctx.createDelay(.5), tone=ctx.createBiquadFilter();
 dry.gain.value=1;wet.gain.value=0;delay.delayTime.value=.12;tone.type='lowpass';tone.frequency.value=2200;tone.Q.value=.3;
 input.connect(dry).connect(output);input.connect(delay).connect(tone).connect(wet).connect(output);
 const ramp=(param,value)=>{const t=ctx.currentTime;param.cancelScheduledValues(t);param.setTargetAtTime(value,t,.045)};
 return {select(id){
  const profile=Object.hasOwn(profiles,id)?profiles[id]:null;
  ramp(dry.gain,1-(profile?.wet||0));ramp(wet.gain,profile?.wet||0);
  if(profile){ramp(delay.delayTime,profile.delay);ramp(tone.frequency,profile.cutoff)}
 }};
}
