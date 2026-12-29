import {watchIslandMotion} from "../island-ambience.js";
import {createBayWeather} from '../bay-weather.js';
import {setBaySpatial,setBaySky} from './nature.js?v=studio-spatial-1';
import {anchors} from '../spatial-audio.js?v=studio-spatial-1';
const $=id=>document.getElementById(id);
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
export function installBayView(daySource){
  const day=$('terrasse'),night=$('soiree'),table=$('tablePhoto'),evening=$('nightVista');
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const canvases=[day.querySelector('.bay-weather'),night.querySelector('.bay-weather')];
  const painters=canvases.map(createBayWeather);
  const stopMotion=watchIslandMotion("coast",motion=>{setBaySky(motion);painters.forEach(p=>p.setMotion(motion));});
  const loaded=['',''];let current=-1,frame=0,last=0,drag=null,lookX=0,lookY=0,headX=0,headY=0,shared;
  try{if(parent!==window)shared=parent.blacklaceSharedFace;}catch{}
  function apply(){
    if(current<0){setBaySpatial(null);return;}
    const section=[day,night][current],plate=[table,evening][current];
    const portrait=matchMedia('(orientation:portrait)').matches;
    const z=1.032,w=plate.clientWidth,h=plate.clientHeight,sw=section.clientWidth,sh=section.clientHeight;
    const anchor=current===0&&portrait?.615:.5;
    const left=sw/2-anchor*w-(z-1)*w/2;
    const right=left+w*z;
    // Touch explores the photograph, face tracking remains a small physical
    // head movement. Looking right translates the scenery LEFT in both modes.
    const amount=lookX>=0?Math.max(0,right-sw):Math.max(0,-left);
    const head=drag||!shared?.active?0:headX;
    const px=media.matches?0:clamp(-lookX*Math.min(amount,480)-head*13,sw-right,-left);
    const py=media.matches?0:clamp(-lookY*8-(drag?0:headY)*5,-8,8);
    const signed=clamp(lookX+(drag||!shared?.active?0:headX),-1,1);
    section.style.setProperty('--bay-near-x',px.toFixed(2)+'px');
    section.style.setProperty('--bay-near-y',py.toFixed(2)+'px');
    section.style.setProperty('--bay-pose-x',(px-signed*12).toFixed(2)+'px');
    // Far opening creeps back against the near plane: the actual sea/hills
    // travel less than Birdy, the table and the railing.
    section.style.setProperty('--bay-far-difference',(signed*9).toFixed(2)+'px');
    if(current===0&&sw){const pr=plate.getBoundingClientRect(),sr=section.getBoundingClientRect();setBaySpatial({x:(pr.left-sr.left+anchors['birdy-bay'].uv[0]*pr.width+signed*9)/sw,reduced:media.matches});}
    else setBaySpatial(null);
    return {x:signed*9,y:clamp(lookY+headY,-1,1)*5};
  }
  function schedule(){
    cancelAnimationFrame(frame);
    if(current>=0&&!document.hidden&&!media.matches)frame=requestAnimationFrame(tick);
  }
  function tick(t){
    if(current<0||document.hidden||media.matches)return;
    if(t-last>50){const position=apply()||{};painters[current].draw(t/1000,position);last=t;}
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    const next=!day.hidden?0:!night.hidden?1:-1;
    if(next!==current){
      if(current>=0){painters[current].clear();[day,night][current].style.removeProperty('--bay-near-x');[day,night][current].style.removeProperty('--bay-near-y');[day,night][current].style.removeProperty('--bay-pose-x');}
      current=next;drag=null;lookX=lookY=0;
    }
    for(const section of [day,night])section.tabIndex=media.matches?-1:0;
    if(current<0||media.matches||document.hidden){
      painters.forEach(p=>p.clear());apply();cancelAnimationFrame(frame);return;
    }
    const url=current===0?daySource():'nuit.webp';
    if(loaded[current]!==url){
      const index=current;loaded[index]=url;
      painters[index].source(url,index===0?'birdyDay':'birdyNight').then(ok=>{
        if(!ok){loaded[index]='';return;}
        if(index!==current||media.matches||document.hidden)return;
        painters[index].draw(performance.now()/1000,apply()||{});
      });
    }
    apply();schedule();
  }
  for(const section of [day,night]){
    section.addEventListener('pointerdown',e=>{
      if(media.matches||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||e.target.closest('button,a,input,details,dialog,#conversation,.nightTalk'))return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,oldX:lookX,oldY:lookY};
      section.setPointerCapture(e.pointerId);
    });
    section.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      lookX=clamp(drag.oldX+(e.clientX-drag.x)*2/section.clientWidth,-1,1);
      lookY=clamp(drag.oldY+(e.clientY-drag.y)*2/section.clientHeight,-1,1);
      apply();
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])section.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
    section.addEventListener('keydown',e=>{
      if(media.matches||e.target!==section)return;
      const keys={ArrowLeft:[-.2,0],ArrowRight:[.2,0],ArrowUp:[0,-.2],ArrowDown:[0,.2],Home:[-lookX,-lookY]};
      if(!keys[e.key])return;
      e.preventDefault();lookX=clamp(lookX+keys[e.key][0],-1,1);lookY=clamp(lookY+keys[e.key][1],-1,1);apply();
    });
  }
  const disconnect=shared?.subscribe((x,y)=>{headX=x;headY=y;if(!drag&&current>=0)apply();});
  media.addEventListener('change',sync);window.addEventListener('resize',sync);
  document.addEventListener('visibilitychange',sync);
  addEventListener('pagehide',e=>{cancelAnimationFrame(frame);if(!e.persisted){disconnect?.();stopMotion();}});
  addEventListener('pageshow',sync);
  return {sync};
}
