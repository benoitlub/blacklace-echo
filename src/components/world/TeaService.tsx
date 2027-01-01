import {useEffect,useId,useLayoutEffect,useRef,useState} from 'react';
import type {CSSProperties} from 'react';
import '@/styles/tea-service.css';

// Same native 1672×941 art plane as TeaDepth and TeaReflection. No new scene,
// autonomous residence, clock or network endpoint. Both poses are approved artwork.
const W=1672,H=941;
export const VIOLET_WELCOME={x:1395,y:254,w:168,h:258} as const;
// The full-body tray pose is the approved atlas crop; behind the counter the
// lower body is intentionally invisible. Match the welcome's head registration.
export const VIOLET_TRAY={x:1376.5,y:254,w:203,h:535} as const;
const OCCLUDERS=[
 'M1275 493 L1425 495 L1530 502 L1672 509 L1672 941 L1275 941 Z',
 'M1348 492 L1348 480 L1341 472 L1333 456 L1334 432 L1343 417 L1355 410 L1355 401 L1366 397 L1366 386 L1378 379 L1387 382 L1391 397 L1407 404 L1414 414 L1423 426 L1417 450 L1410 465 L1400 475 L1400 492 Z',
 'M1426 497 L1426 479 L1438 472 L1455 474 L1471 480 L1471 495 Z',
 'M1474 503 L1474 481 L1468 475 L1471 454 Q1480 435 1508 434 L1511 420 Q1518 415 1523 426 L1524 435 Q1551 441 1554 460 L1555 483 L1547 501 Z',
 'M1558 505 L1558 472 L1552 456 Q1554 430 1584 423 L1587 411 Q1594 406 1599 418 L1599 424 Q1630 430 1634 451 L1637 477 L1628 501 Z',
];
const WELCOME=`${import.meta.env.BASE_URL}assets/rotas/characters/violet-welcome.png`;
const TRAY=`${import.meta.env.BASE_URL}assets/rotas/characters/violet-tray.png`;
export function VioletSilhouette({served,night,onReady}:{served:boolean;night:boolean;onReady:(ready:boolean)=>void}){
 const maskId='violet-counter-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');const [ready,setReady]=useState(false);
 useEffect(()=>{let alive=true;const load=(url:string)=>{const image=new Image();image.src=url;return image.decode()};
  void Promise.all([load(WELCOME),load(TRAY)]).then(()=>{if(alive){setReady(true);onReady(true)}},()=>{if(alive){setReady(false);onReady(false)}});
  return()=>{alive=false;onReady(false)};
 },[onReady]);
 return <svg className="rv-scene rv-violet-figure" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false" data-violet-ready={ready?'true':undefined} data-violet-pose={served?'tray':'welcome'} data-violet-night={night?'true':'false'}>
   <defs><mask id={maskId} x="0" y="0" width={W} height={H} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style={{maskType:'luminance'}}><rect width={W} height={H} fill="white"/>{OCCLUDERS.map(d=><path key={d} d={d} fill="black"/>)}</mask></defs>
   <g mask={`url(#${maskId})`} className="rv-violet-light">
     <image href={WELCOME} x={VIOLET_WELCOME.x} y={VIOLET_WELCOME.y} width={VIOLET_WELCOME.w} height={VIOLET_WELCOME.h} opacity={served?0:1} />
     <image href={TRAY} x={VIOLET_TRAY.x} y={VIOLET_TRAY.y} width={VIOLET_TRAY.w} height={VIOLET_TRAY.h} opacity={served?1:0}/>
   </g>
 </svg>;
}

type Rect={x:number;y:number;w:number;h:number};
type Geometry={width:number;height:number;artWidth:number;artHeight:number;offsetX:number;offsetY:number;protectedRects?:Rect[]};
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(v,Math.max(lo,hi)));
const overlap=(a:Rect,b:Rect)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
function target(x:number,y:number,w=62,h=62):Rect{return {x:x-w/2,y:y-h/2,w,h};}
// Responsive overlay placement from the same existing camera/scene geometry,
// with a margin for the shared face-flat 1.025 overscan and head drift.
export function violetDialogueLayout(g:Geometry,served=false){
 const {width:vw,height:vh,artWidth:aw,artHeight:ah,offsetX:ox,offsetY:oy}=g;
 const scaleX=aw/W,scaleY=ah/H;
 const x=(p:number)=>ox+p*scaleX,y=(p:number)=>oy+p*scaleY;
 const face:Rect={x:x(1427)-12,y:y(257)-12,w:(1533-1427)*scaleX+24,h:(382-257)*scaleY+24};
 const faceCenter={x:face.x+face.w/2,y:face.y+face.h/2};
 const visible=overlap(face,{x:52,y:44,w:Math.max(0,vw-104),h:Math.max(0,vh-112)})>=face.w*face.h*.5;
 const panelW=Math.min(vw>vh?Math.max(190,Math.round(vw*.30)):292,292,Math.max(132,vw-112));const panelH=Math.min(vh<500?160:185,Math.max(54,vh-132));
 const left=56,right=Math.max(left,vw-56-panelW),top=56;
 const points=g.protectedRects??[target(x(757.5),y(647.5),72,64),target(x(36.7/100*W),y(.626*H)),target(x(.273*W),y(.707*H)),target(x(.411*W),y(.762*H)),target(clamp(x(.54*W),54,vw-54),clamp(y(.50*H),82,vh-95),110,90),target(clamp(x(.44*W),54,vw-54),clamp(y(.51*H),82,vh-95),86,60)];
 if(!visible){return {mode:'locator' as const,x:Math.max(8,vw-56-Math.min(188,vw-112)),y:Math.min(Math.max(100,Math.round(vh*.15)),Math.max(62,vh-126)),w:Math.min(188,Math.max(100,vw-112)),h:44,face};}
 const distance=(r:Rect)=>Math.hypot(r.x+r.w/2-faceCenter.x,r.y+r.h/2-faceCenter.y);
 const score=(r:Rect)=>overlap(r,face)*1e5+points.reduce((s,p)=>s+overlap(r,p)*100,0)+distance(r);
 const findBox=(h:number)=>{
  const low=Math.max(top,vh-76-h);
  const candidates=[
   [faceCenter.x-panelW/2,face.y+face.h+16], [faceCenter.x-panelW/2,low], [face.x-panelW-14,face.y], [face.x+face.w+14,face.y], [faceCenter.x-panelW/2,face.y-h-14], [right,low], [left,low], [right,top],[left,top], [right,face.y+face.h+16], [right,face.y-h-14], [face.x-panelW-14,low],
  ];
  return candidates.map(([a,b])=>({x:clamp(a,left,right),y:clamp(b,top,low),w:panelW,h})).sort((a,b)=>score(a)-score(b))[0];
 };
 const clear=(box:Rect)=>overlap(box,face)===0&&points.every(p=>overlap(box,p)===0);
 const standard=findBox(panelH);
 // In a short landscape (e.g. 800×360), a full 160px panel may not
 // fit below the visible face. Keep the existing action available and
 // scroll only the text, rather than a locator which cannot advance.
 const compactBox=vw>vh&&vh>=244&&vh<=400?findBox(112):null;
 const useCompact=compactBox&&clear(compactBox)&&(!clear(standard)||(distance(standard)>Math.max(260,vw*.38)&&distance(compactBox)+100<distance(standard)));
 const best=useCompact?compactBox:standard;
 // In unusually cramped zoom/orientation, preserve every control and the face
 // by offering the compact locator instead of covering them with a panel.
 if(overlap(best,face)>0||points.some(p=>overlap(best,p)>0)){
  const smallW=Math.min(176,panelW),smallH=44;const compact=[{x:clamp(faceCenter.x-smallW/2,left,Math.max(left,vw-56-smallW)),y:clamp(face.y+face.h+12,top,Math.max(top,vh-76-smallH)),w:smallW,h:smallH},{x:Math.max(left,vw-56-smallW),y:Math.min(top+52,Math.max(top,vh-76-smallH)),w:smallW,h:smallH},{x:left,y:Math.max(top,vh-76-smallH),w:smallW,h:smallH}].sort((a,b)=>score(a)-score(b))[0];
  return {mode:'locator' as const,...compact,face};
 }
 return {mode:'dialogue' as const,...best,face};
}

const LINES={welcome:'« Une infusion de feuline marbré ? Les rayures remontent quand on ment. C’est pour ça que le maire prend toujours un café. »',served:'« Les marbrures remontent déjà, et tu n’as rien dit. Au fait, Pépin a laissé un papier sous la soucoupe de gauche. »'};
export function VioletDialogue({container,geometry,served,ready,onCounter,onTable,onServe}:{container:HTMLElement|null;geometry:Geometry;served:boolean;ready:boolean;onCounter:()=>void;onTable:()=>void;onServe:()=>void}){
 const [measured,setMeasured]=useState<Geometry|null>(null);
 useLayoutEffect(()=>{
   if(!container||!ready)return;
   const read=()=>{
     const image=container.querySelector('img.rv-scene:not([alt=""])');
     if(!image)return;
     const r=container.getBoundingClientRect(),a=image.getBoundingClientRect();
     const rects=[...container.querySelectorAll('.rv-feuline-cup,.rv-decor-find,.rv-tea-door,.rv-observation,.rv-gazette-note,.rv-paths summary,.rv-back,.rv-full')].map(e=>e.getBoundingClientRect()).filter(v=>v.width>0&&v.height>0&&v.right>r.left&&v.left<r.right&&v.bottom>r.top&&v.top<r.bottom).map(v=>({x:Math.round(v.left-r.left)-6,y:Math.round(v.top-r.top)-6,w:Math.ceil(v.width)+12,h:Math.ceil(v.height)+12}));
     const next={width:r.width,height:r.height,artWidth:Math.round(a.width),artHeight:Math.round(a.height),offsetX:Math.round(a.left-r.left),offsetY:Math.round(a.top-r.top),protectedRects:rects};
     setMeasured(old=>JSON.stringify(old)===JSON.stringify(next)?old:next);
   };
   read();const animation=setInterval(read,100);const observer=new ResizeObserver(read);observer.observe(container);
   return()=>{clearInterval(animation);observer.disconnect()};
 },[container,ready,geometry.width,geometry.height,geometry.artWidth,geometry.artHeight,geometry.offsetX,geometry.offsetY,served]);
 const placement=violetDialogueLayout(measured??geometry,served);const action=useRef<HTMLButtonElement>(null),lineRef=useRef<HTMLParagraphElement>(null),focusOnReveal=useRef(false);
 useLayoutEffect(()=>{if(lineRef.current)lineRef.current.scrollTop=0;},[served,placement.mode]);
 useEffect(()=>{if(placement.mode==='dialogue'&&focusOnReveal.current){focusOnReveal.current=false;action.current?.focus({preventScroll:true});}},[placement.mode]);
 if(!ready||!measured)return null;
 const compact=placement.mode==='dialogue'&&placement.h<=112;
 const style={left:placement.x,top:placement.y,width:placement.w,'--violet-panel-height':`${placement.h}px`} as CSSProperties;
 return <aside aria-label="Violet · service scénarisé" className={`rv-tea-dialogue bl-inline-conversation rv-violet-dialogue rv-violet-${placement.mode}${compact?' rv-violet-compact':''}`} data-violet-dialogue={placement.mode} style={style}>
   {placement.mode==='locator'?<button type="button" className="rv-violet-locator" onClick={()=>{focusOnReveal.current=true;onCounter()}}>Violet · au comptoir →</button>:<>
     <span className="bl-inline-speaker">Violet · scène écrite</span><p ref={lineRef} className="bl-inline-line" role="status" tabIndex={0} onKeyDown={event=>{
       const line=event.currentTarget,delta=event.key==='ArrowDown'?20:event.key==='ArrowUp'?-20:event.key==='PageDown'?line.clientHeight:event.key==='PageUp'?-line.clientHeight:0;
       if(line.scrollHeight>line.clientHeight&&(delta||event.key==='Home'||event.key==='End')){event.preventDefault();event.stopPropagation();line.scrollTop=event.key==='Home'?0:event.key==='End'?line.scrollHeight:line.scrollTop+delta;}
     }}>{served?LINES.served:LINES.welcome}</p>
     <button ref={action} type="button" onClick={served?onTable:onServe}>{served?'Voir la tasse':'Une infusion, s’il te plaît'}</button>
   </>}
 </aside>;
}
