import {createIslandNature} from '../island-nature.js?v=rotas-walk-sound-1';

// In the island the shell remains sole owner of mute, focus, and the audio
// context. The direct link receives a simple user-gesture sound control.
export function mountBaySound(scene,host,night=false){
  const audio=host?.blacklaceSharedAudio;
  const nature=audio?.nature??createIslandNature();
  const setPhase=value=>{nature.setScene(scene,Boolean(value));audio?.music.setScene('coast',Boolean(value));};
  setPhase(night);
  nature.setPerspective(0);
  if(!audio){
    let enabled=false,started=false;
    const button=document.createElement('button');
    button.id='bay-sound';
    button.type='button';
    button.textContent='♪';
    button.dataset.islandAudioControl='';
    Object.assign(button.style,{position:'absolute',top:'max(68px,calc(env(safe-area-inset-top) + 60px))',right:'max(12px,env(safe-area-inset-right))',width:'44px',zIndex:'3',borderRadius:'50%'});
    const label=()=>{button.setAttribute('aria-pressed',String(enabled));button.setAttribute('aria-label',enabled?'Couper les ambiances':'Activer les ambiances');button.textContent=enabled?'♪':'♩';};
    label();document.body.append(button);
    button.onclick=async()=>{enabled=!enabled;sessionStorage.setItem('blacklace-audio',enabled?'on':'off');label();
      if(enabled){started=true;await nature.start({paused:document.hidden});}
      else nature.pause();
    };
    document.addEventListener('visibilitychange',()=>{if(!started)return;if(document.hidden||!enabled)nature.pause();else nature.resume();});
    window.addEventListener('pagehide',e=>{if(!e.persisted)nature.destroy();else nature.pause();});
    window.addEventListener('pageshow',()=>{if(started&&enabled&&!document.hidden)nature.resume();});
  }
  return {setPhase,setPerspective:x=>nature.setPerspective(x),setJourney:(f,x)=>nature.setBayJourney?.(scene,f,x),footstep:()=>nature.bayFootstep?.(scene),snapshot:()=>nature.soundscapeSnapshot?.()};
}
