export function createIslandAudio(){
 let ctx, bus, stream, timer, beat=0, bpm=100, next=0;
 const tempos={coast:110,'coast-forest':85,sator:138,forest:75,refuge:92,gateway:65,cave:80,waterfall:70,mangrove:95,furnace:150};
 function note(time,freq,duration,volume,type='sine',end=freq){
 const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,time);o.frequency.exponentialRampToValueAtTime(end,time+duration);g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(volume,time+.015);g.gain.exponentialRampToValueAtTime(.0001,time+duration);o.connect(g);g.connect(bus);o.start(time);o.stop(time+duration+.01);
 }
 function schedule(){if(ctx.state!=='running')return;if(next<ctx.currentTime)next=ctx.currentTime+.03;while(next<ctx.currentTime+.12){note(next,95,.19,.32,'sine',42);if(beat%2===0)note(next,110*[1,1.2,1.5,1.333][Math.floor(beat/4)%4],.48,.08,'triangle');note(next+30/bpm,3200,.055,.035,'triangle',1800);beat++;next+=60/bpm;}}
 return {setScene(id){bpm=tempos[id]||100},async start(){if(ctx){await ctx.resume();if(!timer){next=ctx.currentTime+.05;timer=setInterval(schedule,35);schedule()}return stream.stream}ctx=new AudioContext();bus=ctx.createGain();bus.gain.value=.65;stream=ctx.createMediaStreamDestination();bus.connect(stream);bus.connect(ctx.destination);await ctx.resume();next=ctx.currentTime+.05;timer=setInterval(schedule,35);schedule();return stream.stream},pause(){ctx?.suspend().catch(()=>{})},resume(){ctx?.resume().catch(()=>{})},destroy(){clearInterval(timer);ctx?.close().catch(()=>{})}};
}
