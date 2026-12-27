// The private Octopus binding is never exposed to the browser.
// Authored refuge lines provide an honest, local fallback; never imitate a live model.
function refugeLine(message) {
 const text = message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 if (/\b(mixture|mixtures|gouter|champignon|champignons|boire|reprendre)\b/.test(text)) return "La cabane n'a pas besoin d’une deuxième gorgée pour finir sa phrase. Regarde d’abord ce qui a changé.";
 if (/\b(passage|reflet|flaque|etrange)\b/.test(text)) return "Un reflet peut te faire signe. Tu n’as pas à le suivre tout de suite ; il sera encore là quand tu sauras quoi lui demander.";
 if (/\b(foret|arbres|racines|fenetre|cabane)\b/.test(text)) return "De ma fenêtre, je vois surtout les racines. Depuis le sentier, on les prend pour des obstacles. D’ici, elles ont l’air de se rendre visite.";
 if (/\b(merci|salut|bonjour|bonsoir)\b/.test(text)) return "Assieds-toi si tu veux. Tu n’as rien à prendre pour rester un moment.";
 return "Je n’ai pas de réponse à tout. Qu’est-ce que tu as remarqué dans la cabane ?";
}
export function mountVisitorDialogue(container,{character,place,onReply,endpoint,fetcher=fetch,pepinState}){
 const doc=container.ownerDocument,form=doc.createElement('form');form.className='bl-dialogue-input';
 const input=doc.createElement('input');input.type='text';input.maxLength=600;input.placeholder='Parler au personnage…';input.setAttribute('aria-label','Votre message');
 const button=doc.createElement('button');button.type='submit';button.textContent='↗';button.setAttribute('aria-label','Envoyer le message');button.title='Envoyer';
 const note=doc.createElement('small');note.setAttribute('role','status');note.className='bl-dialogue-status';
 const outer=container.closest('details');const wrapper=outer||doc.createElement('details');
 if(!outer){wrapper.className='bl-bubble-write';const summary=doc.createElement('summary');summary.textContent='Écrire';summary.setAttribute('aria-label','Écrire au personnage');wrapper.append(summary);container.append(wrapper);const cancel=doc.createElement('button');cancel.type='button';cancel.className='bl-bubble-write-close';cancel.textContent='×';cancel.setAttribute('aria-label','Refermer la saisie');cancel.onclick=()=>{wrapper.open=false;summary.focus();};form.append(input,button,cancel);wrapper.addEventListener('toggle',()=>{if(wrapper.open)input.focus({preventScroll:true});});}
 else form.append(input,button);
 (outer?container:wrapper).append(form);container.append(note);
 function closeWrite(){wrapper.open=false;wrapper.querySelector('summary')?.focus({preventScroll:true});}

 let alive=true, pending=null;
 form.onsubmit=async e=>{e.preventDefault();const message=input.value.trim();if(!message||pending)return;
 if(!endpoint){note.textContent='Dialogue libre indisponible. Les réponses scénarisées restent accessibles.';return;}
 const local=()=>{if(character()!=='slobodane'||place()!=='refuge')return false;onReply(refugeLine(message));input.value='';closeWrite();note.textContent='Réplique écrite · dialogue libre indisponible';return true;};
 const controller=new AbortController();pending=controller;button.disabled=true;note.textContent='Le personnage écoute…';
 const timer=setTimeout(()=>controller.abort(),15000);
 const body={character:character(),place:place(),message};
 if(body.character==='pepin'&&pepinState){
   const {signature,focus,previous}=pepinState();
   Object.assign(body,{signature,focus,previous});
 }
 try{const response=await fetcher(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:controller.signal});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw Error(data.code||'offline');const generated=data.source==='octopus'&&data.model==='qwen';const scripted=data.source==='scripted'&&data.model===undefined;if(!generated&&!scripted||typeof data.reply!=='string'||!data.reply.trim())throw Error('unverified');
 if(alive&&!controller.signal.aborted){if(body.character==='pepin')onReply(data.reply,generated?'qwen':'scripted');else onReply(data.reply);input.value='';closeWrite();note.textContent=scripted?'Réplique écrite · dialogue libre indisponible':'';}
 }catch(error){if(alive&&pending===controller&&!local())note.textContent=controller.signal.aborted?'Le signal ne répond pas.':error.message==='QWEN_UNAVAILABLE'?'Qwen n’est pas disponible pour le moment.':error.message==='RATE_LIMIT'?'Le canal est occupé. Réessaie dans un instant.':'La liaison est indisponible.';}
 finally{clearTimeout(timer);if(pending===controller){pending=null;button.disabled=false;}}};
 return {reset(){pending?.abort();pending=null;button.disabled=false;input.value='';note.textContent='';wrapper.open=false;},destroy(){alive=false;pending?.abort();form.remove();note.remove();if(!outer)wrapper.remove();}};
}
