// Lightweight, opt-in arrival pilot. No remote generation or tracking.
export function mountPortMagnetism(root: HTMLElement) {
  const events = [
    {phase:'phase-feuch', text:'Une lueur remonte le quai…', color:'#b6ffab', target:'walk-to-mj'},
    {phase:'phase-reboot', text:'Un reflet semble vous attendre…', color:'#91eaff', target:'walk-to-mj'},
    {phase:'phase-sator', text:'Trois éclats dessinent un chemin…', color:'#e4b5ff', target:'walk-to-mj'},
    {phase:'phase-signal', text:'Une lumière vous fait signe…', color:'#ffe2a0', target:'walk-to-mj'}
  ];
  let phase='phase-signal', shown=false;
  const panel=document.createElement('section');
  panel.setAttribute('aria-label','Choisir votre première exploration');
  panel.hidden=true;
  panel.style.cssText='position:absolute;z-index:60;left:50%;transform:translateX(-50%);bottom:calc(68px + env(safe-area-inset-bottom));width:min(90%,420px);padding:10px;background:#10282be8;color:#fff4d5;border:1px solid #ffffff44;border-radius:12px;box-sizing:border-box;font:14px system-ui';
  const hint=document.createElement('p');hint.style.cssText='margin:0 0 8px;text-align:center';hint.setAttribute('role','status');panel.append(hint);
  const routes=document.createElement('div');routes.style.cssText='display:flex;flex-wrap:wrap;gap:6px;justify-content:center';panel.append(routes);
  const choices=[['Voir la guérite','mj'],['Découvrir Rotas','rotas'],['Explorer le littoral','coast']];
  for(const [label,id] of choices){
    const button=document.createElement('button');button.type='button';button.textContent=label;
    button.style.cssText='min-height:44px;padding:6px 10px;border:1px solid #ffe2a088;border-radius:8px;background:#173c40;color:#fff4d5;cursor:pointer';
    button.onclick=()=>{
      if(id==='mj'){document.getElementById(root.dataset.phase==='dock'?'walk-to-mj':'mj-landmark')?.click();return;}
      const dest=id==='rotas'?'../porsa-rotas/#quai':'../coastal-walk/';
      const url=new URL(dest,location.href);
      const host=window.parent as Window & {blacklaceImmersion?:{navigate:(s:string)=>boolean}};
      if(window.parent===window||!host.blacklaceImmersion?.navigate(url.href))location.assign(url.href);
    };routes.append(button);
  }
  const glow=document.createElement('div');glow.setAttribute('aria-hidden','true');
  glow.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:5;opacity:0';
  root.append(glow,panel);
  let animation:Animation|undefined;
  const sync=()=>{
    const active=['dock','explore'].includes(root.dataset.phase||'');
    panel.hidden=!active;
    if(!active){animation?.cancel();glow.style.opacity='0';return;}
    if(shown)return;shown=true;
    const event=events.find(e=>e.phase===phase)||events[3];
    hint.textContent=event.text;
    glow.style.background='radial-gradient(ellipse at 50% 70%,'+event.color+'55,transparent 35%)';
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&typeof glow.animate==='function'){
      animation=glow.animate([{opacity:0},{opacity:0.8},{opacity:0}],{duration:4200,easing:'ease-in-out'});
    }
  };
  const ambience=(e:Event)=>{phase=(e as CustomEvent).detail?.phase||'phase-signal';};
  root.addEventListener('blacklace:ambience',ambience);
  const observer=new MutationObserver(sync);observer.observe(root,{attributes:true,attributeFilter:['data-phase']});sync();
  window.addEventListener('pagehide',e=>{if(e.persisted)return;observer.disconnect();animation?.cancel();root.removeEventListener('blacklace:ambience',ambience);panel.remove();glow.remove();},{once:true});
}
