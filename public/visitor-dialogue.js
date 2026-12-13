// The private Octopus binding is never exposed to the browser.
export function mountVisitorDialogue(container,{character,place,onReply,endpoint,fetcher=fetch}){
 const doc=container.ownerDocument,form=doc.createElement('form');form.className='bl-dialogue-input';
 const input=doc.createElement('input');input.type='text';input.maxLength=600;input.placeholder='Parler au personnage…';input.setAttribute('aria-label','Votre message');
 const button=doc.createElement('button');button.type='submit';button.textContent='↗';button.setAttribute('aria-label','Envoyer le message');button.title='Envoyer';
 const note=doc.createElement('small');note.setAttribute('role','status');note.className='bl-dialogue-status';
 form.append(input,button);container.append(form,note);
 let alive=true, pending=null;
 form.onsubmit=async e=>{e.preventDefault();const message=input.value.trim();if(!message||pending)return;
 if(!endpoint){note.textContent='Dialogue libre indisponible. Les réponses scénarisées restent accessibles.';return;}
 const controller=new AbortController();pending=controller;button.disabled=true;note.textContent='Le personnage écoute…';
 const timer=setTimeout(()=>controller.abort(),15000);
 try{const response=await fetcher(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({character:character(),place:place(),message}),signal:controller.signal});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.code||'offline');if(data.source!=='octopus'||data.model!=='qwen'||typeof data.reply!=='string')throw Error('unverified');
 if(alive&&!controller.signal.aborted){onReply(data.reply);input.value='';note.textContent='';}
 }catch(error){if(alive&&pending===controller)note.textContent=controller.signal.aborted?'Le signal ne répond pas.':error.message==='QWEN_UNAVAILABLE'?'Qwen n’est pas disponible pour le moment.':error.message==='RATE_LIMIT'?'Le canal est occupé. Réessaie dans un instant.':'La liaison est indisponible.';}
 finally{clearTimeout(timer);if(pending===controller){pending=null;button.disabled=false;}}};
 return {reset(){pending?.abort();pending=null;button.disabled=false;input.value='';note.textContent='';},destroy(){alive=false;pending?.abort();form.remove();note.remove();}};
}
