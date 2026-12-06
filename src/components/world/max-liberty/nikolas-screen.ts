export type MusicBands = { bass: number; mid: number; treble: number; energy: number };
const clamp = (n: unknown) => typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
const lift = (n: unknown) => Math.pow(clamp(n), .58);

/** Pure mapping: the silent or reduced-motion picture never pulses. */
export function screenSignal(sample?: MusicBands, reduced = false) {
  const active = !reduced && Math.max(clamp(sample?.bass), clamp(sample?.mid), clamp(sample?.treble), clamp(sample?.energy)) > .008;
  return { active, bass: active ? lift(sample?.bass) : 0, mid: active ? lift(sample?.mid) : 0, treble: active ? lift(sample?.treble) : 0 };
}

/** A small feedback surface; no player, FFT, microphone, or second animation loop. */
export function makeNikolasScreen(canvas: HTMLCanvasElement) {
  const ctx=canvas.getContext("2d",{alpha:false});
  if(!ctx)return null;
  const w=canvas.width,h=canvas.height;
  const gradient=ctx.createLinearGradient(0,0,w,h);
  gradient.addColorStop(0,"#43e4db");
  gradient.addColorStop(.57,"#6e75dc");
  gradient.addColorStop(1,"#eeb069");
  let time=0,lastPaint=-Infinity,previous: boolean|undefined;
  const paint=(sample: MusicBands|undefined,timestamp:number,reduced:boolean)=>{
    const {active,bass,mid,treble}=screenSignal(sample,reduced);
    if((!active&&previous===false)||(active&&previous===true&&timestamp-lastPaint<41))return;
    if(active)time+=Math.min(.075,Math.max(0,(timestamp-lastPaint)/1000))*(.75+mid*1.6);
    else time=0;
    previous=active;lastPaint=timestamp;
    canvas.dataset.audioActive=String(active);
    ctx.globalCompositeOperation="source-over";
    ctx.fillStyle=active?"rgba(3, 18, 30, .30)":"#061826";
    ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation="screen";
    for(let i=0;i<5;i++){
      ctx.beginPath();ctx.strokeStyle=gradient;
      ctx.globalAlpha=active?.32+i*.065:.12+i*.045;
      ctx.lineWidth=i===2?2.1:1.15;
      const amplitude=h*(.055+bass*.20);
      for(let x=0;x<=w;x+=4){
        const p=x/w, r=Math.sin(Math.PI*p);
        const wave=Math.sin(p*(8.4+mid*5)+time*3+i*.42)+Math.sin(p*(14+mid*9)-time*1.35)*.38;
        const y=h*(.5+(i-2)*.08)+amplitude*wave*r;
        if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    if(active&&treble>.10){
      ctx.fillStyle="#f1b571";
      ctx.globalAlpha=Math.min(.57,treble*.9);
      for(let i=0;i<Math.floor(treble*14);i++){
        const phase=time*(.22+i*.035)+i*.381966;
        const x=(phase-Math.floor(phase))*w;
        const y=h*(.45+.32*Math.sin(i*12.7-time*1.6));
        ctx.beginPath();ctx.arc(x,y,.6+treble*1.05,0,Math.PI*2);ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  };
  paint(undefined,0,true);
  return paint;
}
