// Native plane of the approved Rotas day/night masters: no scene art is drawn here.
export const VIOLETTE_WIDTH=1672, VIOLETTE_HEIGHT=941, SERVICE_DURATION=12;
export const VIOLETTE_ATLAS_SIZE=[1536,1024];
export const CUP=Object.freeze({x:757.5,y:647.5});
export const POSES=Object.freeze([
 {x:60,y:0,w:406,h:1024}, {x:565,y:0,w:388,h:1024}, {x:1080,y:0,w:386,h:1024},
].map(Object.freeze));
const STEPS=[
 {t:0,x:1472,y:730,h:400,p:0},{t:1.55,x:1472,y:730,h:400,p:0},
 {t:1.65,x:1472,y:730,h:400,p:1},{t:2.8,x:1392,y:735,h:410,p:1},
 {t:5,x:1231,y:787,h:438,p:1},{t:6.7,x:763,y:825,h:426,p:1},
 {t:6.8,x:763,y:825,h:426,p:2},{t:9.3,x:763,y:825,h:426,p:2},
 {t:9.5,x:763,y:825,h:426,p:0},{t:12,x:763,y:825,h:426,p:0},
];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
export function violetteAt(seconds,{reduced=false,served=false}={}){
 const t=!served?0:reduced?SERVICE_DURATION:clamp(Number.isFinite(seconds)?seconds:0,0,SERVICE_DURATION);
 const k=STEPS.findIndex(p=>p.t>t);
 const a=k<0?STEPS.at(-1):STEPS[Math.max(0,k-1)], b=k<0?a:STEPS[k];
 const s=b.t===a.t?0:smooth((t-a.t)/(b.t-a.t));
 const pose=a.p;
 const stage=!served?'welcome':t<1.65?'welcome':t<6.8?'carry':t<9.5?'serve':'served';
 const x=lerp(a.x,b.x,s), y=lerp(a.y,b.y,s), h=lerp(a.h,b.h,s);
 const bob=reduced||!served||t===SERVICE_DURATION?0:pose===1?Math.sin(t*7)*2:Math.sin(t*2)*.7;
 return {t,x,y,h,pose,stage,bob,flow:pose===2&&!reduced?Math.max(0,Math.min(1,(t-7.15)*4,(8.9-t)*4)):0};
}
export const OCCLUSIONS=Object.freeze({
 counter:'M 1270 491 L 1667 512 L 1672 941 L 1270 941 Z',
 chair:'M 1101 597 Q 1172 567 1209 587 Q 1220 612 1185 662 L 1160 733 L 1155 822 L 1143 941 L 892 941 Q 883 887 934 849 L 1012 802 L 1054 751 L 1060 665 Q 1078 627 1101 597 Z',
 table:'M 394 667 Q 405 650 475 637 Q 580 627 719 624 Q 834 633 871 659 Q 896 682 870 707 L 842 740 L 790 749 Q 765 845 714 895 L 715 941 L 442 941 L 437 854 Q 415 801 403 722 Q 383 696 394 667 Z',
});
export function occlusionsFor(x){return [x>1210&&'counter',x>1020&&x<1310&&'chair',x<1020&&'table'].filter(Boolean)}
export function violetteBounds(sample){const p=POSES[sample.pose],w=sample.h*p.w/p.h;return {x:sample.x-w/2,y:sample.y-sample.h+sample.bob,w,h:sample.h};}
export function streamOrigin(sample){const b=violetteBounds(sample),p=POSES[sample.pose];return {x:sample.x-(1286-p.x-p.w/2)*b.h/p.h,y:b.y+381*b.h/p.h};}
/** Composite only the actress and her shadow/stream. Destination-out leaves the actual TeaDepth pixels untouched. */
export function paintViolette(ctx,atlas,paths,sample){
 const {x,y,h,pose,flow}=sample,p=POSES[pose],b=violetteBounds(sample);
 ctx.clearRect(0,0,VIOLETTE_WIDTH,VIOLETTE_HEIGHT);
 if(x<1300){ctx.save();ctx.fillStyle='rgba(25,15,20,.25)';ctx.filter='blur(6px)';ctx.beginPath();ctx.ellipse(x,y-3,Math.max(14,b.w*.23),8,0,0,Math.PI*2);ctx.fill();ctx.restore();}
 ctx.save();if(pose===2){ctx.translate(2*x,0);ctx.scale(-1,1)}ctx.drawImage(atlas,p.x,p.y,p.w,p.h,b.x,b.y,b.w,h);ctx.restore();
 ctx.save();ctx.globalCompositeOperation='destination-out';ctx.fillStyle='black';for(const name of occlusionsFor(x))ctx.fill(paths[name]);ctx.restore();
 if(flow){const spout=streamOrigin(sample);ctx.save();ctx.globalAlpha=flow*.66;ctx.strokeStyle='#c38b49';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(spout.x,spout.y);ctx.quadraticCurveTo(spout.x-3,spout.y+43,CUP.x,CUP.y-1.5);ctx.stroke();ctx.restore();}
}
