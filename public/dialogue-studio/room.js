import {mountVisitorDialogue} from '../visitor-dialogue.js';
import {dailyInvitation} from './social.js';
export function mountRoom(root, config, {fetcher=fetch, actions={}, context, dailyEvents=()=>[], sharedExperience, residentContext=()=>({})}={}){
 const doc=root.ownerDocument;
 const make=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
 const nodes=config.nodes;
 if(!nodes?.[config.start])throw Error('Missing start node');
 for(const n of Object.values(nodes))for(const c of n.choices??[])if(!nodes[c.target])throw Error('Unknown dialogue target');
 const stage=make('div','ds-stage'), image=make('img','ds-image'), foreground=make('img','ds-foreground'), actor=make('img','ds-actor'), objects=make('div','ds-objects');
 stage.append(image,actor,foreground,objects);
 const panel=make('section','ds-panel'), title=make('h2','',config.name), talk=make('p','ds-talk'), choices=make('div','ds-choices'), chat=make('div','ds-chat'), voice=make('button','','Écouter');
 talk.setAttribute('role','status');voice.type='button';panel.append(title,talk,voice,choices,chat);root.replaceChildren(stage,panel);
 let current=config.start, destroyed=false;const heard=new Set();
 function asset(el,url){el.hidden=!url;if(url)el.src=url;else el.removeAttribute('src')}
 function say(text){talk.textContent=text}
 function show(id){if(destroyed)return;current=id;const n=nodes[id];asset(image,n.image??config.background);image.alt=config.name;asset(actor,config.poses?.[n.pose]);actor.alt=config.name;asset(foreground,config.foreground);foreground.alt='';say(n.text);choices.replaceChildren();for(const c of n.choices??[]){const b=make('button','',c.label);b.type='button';b.onclick=()=>{dialogue.reset();show(c.target)};choices.append(b)}const story=dailyInvitation(dailyEvents(),{heard:[...heard]});if(story){const b=make('button','',story.invitation);b.type='button';b.onclick=()=>{dialogue.reset();heard.add(story.id);b.remove();say(story.text)};choices.append(b)}if(sharedExperience){for(const item of sharedExperience.available()){const b=make('button','','Partager : '+item.name);b.type='button';b.onclick=()=>{dialogue.reset();const result=sharedExperience.offer(item.key,config.character,residentContext());show(current);say(result.reply)};choices.append(b)}}}
 const dialogue=mountVisitorDialogue(chat,{character:()=>config.character,place:()=>config.place,endpoint:config.endpoint,fetcher,pepinState:context,onReply:(line)=>{if(!destroyed)say(line)}});
 for(const o of config.objects??[]){const b=make('button','ds-object',o.label);b.type='button';b.style.left=Math.max(0,Math.min(100,o.x))+'%';b.style.top=Math.max(0,Math.min(100,o.y))+'%';b.onclick=()=>{dialogue.reset();if(o.target&&nodes[o.target])show(o.target);if(o.action&&Object.hasOwn(actions,o.action))actions[o.action]({show,current})};objects.append(b)}
 voice.onclick=()=>{const win=doc.defaultView;const synth=win?.speechSynthesis;const v=synth?.getVoices().find(v=>v.localService&&v.lang.startsWith('fr'));if(!v)return;synth.cancel();const u=new win.SpeechSynthesisUtterance(talk.textContent);u.voice=v;u.rate=config.voice?.rate??1;u.pitch=config.voice?.pitch??1;synth.speak(u)};
 show(current);
 return {show,reset(){dialogue.reset();show(config.start)},destroy(){destroyed=true;dialogue.destroy();root.replaceChildren()}};
}
