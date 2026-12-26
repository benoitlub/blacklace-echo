type PortPhase = 'crossing' | 'berth' | 'step' | 'dock' | 'walking' | 'exterior';
type Sound = 'berth' | 'step' | 'bell';
type SceneBus = {gain: GainNode; playing(): boolean; release(): void};
type IslandWindow = Window & {blacklaceSharedAudio?: {createSceneBus(): SceneBus | null}};

function grain(context: BaseAudioContext, kind: Sound) {
  const size = Math.floor(context.sampleRate * (kind === 'step' ? .48 : .45));
  const clip = context.createBuffer(1, size, context.sampleRate), out = clip.getChannelData(0);
  let seed = 1753, low = 0, bend = 0;
  for (let i=0; i<size; i++) {
    seed = (Math.imul(seed,1664525) + 1013904223)|0;
    const t = i/context.sampleRate, n = seed / 2147483648;
    low = .89*low + .11*n;
    if (kind === 'bell') {
      out[i] = (Math.sin(t*1180*Math.PI*2)+.32*Math.sin(t*1762*Math.PI*2)) * Math.min(1,t*280) * Math.exp(-t*12) * .17;
    } else {
      bend += (kind === 'step' ? 480 - 490*t + 160*low : 235 - 118*t) * 2*Math.PI/context.sampleRate;
      const load = Math.max(0,t-.021);
      const thud = Math.sin(t*64*Math.PI*2)* Math.exp(-t*49) * Math.min(1,t*220);
      const flex = (Math.sin(bend)+.24*Math.sin(bend*1.82)) *
        (.55+.45*Math.sin(t*91)) * Math.min(1,load*34) * Math.exp(-load*13);
      out[i] = (thud*.27 + flex*.23 + (low*.27+n*.035)*Math.exp(-t*17)) * (kind==='berth'?.75:1);
    }
  }
  return clip;
}

export function installDocking({root,reduced,setPhase,status}:{
  root: HTMLElement;
  reduced: MediaQueryList;
  setPhase(phase: PortPhase):void;
  status: HTMLElement;
}) {
  let frame=0, elapsed=0, last=0;
  let active: 'approach'|'kiosk'|null=null, beat: PortPhase|null=null;
  let bus: SceneBus|null=null;
  const clips = new Map<Sound,AudioBuffer>();
  const sources = new Set<AudioBufferSourceNode>();
  const curves = { crossing:'Sur l’eau, en approche de Porsa Rotas.', berth:'Le bateau accoste.', step:'Premier pas sur le ponton.', dock:'Vous voilà sur l’île.', walking:'En longeant le ponton vers la guérite.', exterior:'À la guérite de Marie-Jeanne.' } as const;

  function sound(kind: Sound) {
    // The parent owns sound consent and mute. The scene never starts audio itself.
    try {
      if (parent===window||document.hidden) return;
      bus ??= (parent as IslandWindow).blacklaceSharedAudio?.createSceneBus() ?? null;
      if (!bus?.playing()) return;
      const context=bus.gain.context;
      let clip=clips.get(kind);
      if(!clip){clip=grain(context,kind); clips.set(kind,clip);}
      const source=context.createBufferSource();
      source.buffer=clip; source.connect(bus.gain);
      sources.add(source);
      source.onended=()=>{sources.delete(source);source.disconnect();};
      source.start();
    } catch { /* Remaining motion also works without sound. */ }
  }
  function mark(phase: PortPhase) {
    if (beat===phase) return;
    beat=phase; status.textContent=curves[phase]; setPhase(phase);
    if(phase==='berth'||phase==='step')sound(phase);
  }
  const prop=(name:string,value:number)=>root.style.setProperty(name,String(value));
  const smooth=(x:number)=>{const t=Math.max(0,Math.min(x,1));return t*t*(3-2*t);};
  function pose(x:number, lift:number, boat:number, pontoon:number) {
    prop('--boat-shift',x);prop('--landing-lift',lift);prop('--landing-bow-alpha',boat);prop('--landing-planks-alpha',pontoon);
  }
  function cancel(){
    cancelAnimationFrame(frame); active=null; beat=null; last=0;
    for(const source of sources){try{source.stop();}catch{}}
  }
  function finish(phase:'dock'|'exterior') {
    // No cancellation of the short creak tail when the landing completes normally.
    cancelAnimationFrame(frame);active=null;last=0;
    pose(0,0,0,0);status.textContent=curves[phase];mark(phase);
  }
  function tick(now:number) {
    if(!active)return;
    const dt=last?Math.min(now-last,80):0;
    last=now; if(!document.hidden)elapsed+=dt;
    if(active==='kiosk') {
      const t=smooth(elapsed/1100);
      pose(5*t,Math.sin(t*Math.PI)*.42,0,0);
      if(t>=1){finish('exterior');return;}
    } else {
      const t=smooth(elapsed/3350);
      const drop=elapsed<3350?0:smooth((elapsed-3350)/630);
      const firstStep=elapsed<3980?0:smooth((elapsed-3980)/650);
      const bob=Math.sin(elapsed*.005)*(.65-.54*t)*(1-firstStep);
      pose((1-t)*9,(1-firstStep)*(bob+2.7*(1-t)) + Math.sin(firstStep*Math.PI)*1.02,1-firstStep,t*(1-firstStep));
      if(elapsed>=4630){finish('dock');return;}
      if(elapsed>=3980)mark('step');
      else if(elapsed>=3350) {prop('--landing-list',Math.sin(drop*Math.PI)*.65);mark('berth');}
      if(elapsed>=3980)prop('--landing-list',0);
    }
    frame=requestAnimationFrame(tick);
  }
  function begin(action:'approach'|'kiosk') {
    cancel(); elapsed=0; active=action;
    prop('--landing-list',0);
    if(reduced.matches){finish(action==='approach'?'dock':'exterior');return;}
    mark(action==='approach'?'crossing':'walking');
    frame=requestAnimationFrame(tick);
  }
  function skip(){cancel();prop('--landing-list',0);finish('dock');}
  function preference(){if(reduced.matches&&active) {const end=active==='approach'?'dock':'exterior';cancel();finish(end);}}
  const leave=(event:PageTransitionEvent)=>{if(!event.persisted){cancel();reduced.removeEventListener('change',preference);bus?.release();}};
  reduced.addEventListener('change',preference);
  window.addEventListener('pagehide',leave);
  return {arrive:()=>begin('approach'),walk:()=>begin('kiosk'),skip,cancel,sound};
}
