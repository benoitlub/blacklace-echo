// A deliberately authored fictional event. Never infer a resident position or
// alter Sherlock's feed, schedule, history, letter state or visitor dialogue.
export const NATASHA_APPOINTMENT=Object.freeze({
 date:'31 décembre 2026',timeLabel:'18h15–18h30 (heure de Paris)',
 opens:Date.parse('2026-12-30T23:00:00Z'),
 starts:Date.parse('2026-12-31T17:15:00Z'),
 ends:Date.parse('2026-12-31T17:30:00Z')
});
// A second, single authorized appointment; the previous event remains historical.
export const NATASHA_PORTRAIT_APPOINTMENT=Object.freeze({
 date:'2 janvier 2027',timeLabel:'16h00–16h30 (heure de Paris)',
 opens:Date.parse('2027-01-01T15:00:00Z'),
 starts:Date.parse('2027-01-02T15:00:00Z'),
 ends:Date.parse('2027-01-02T15:30:00Z'),kind:'portrait'
});
export const NATASHA_APPOINTMENTS=Object.freeze([NATASHA_APPOINTMENT,NATASHA_PORTRAIT_APPOINTMENT]);
export function selectedAppointment(now=Date.now()){
 return Number.isFinite(now)?NATASHA_APPOINTMENTS.find(event=>now>=event.opens&&now<event.ends)||null:null;
}
export function appointmentState(now=Date.now()){
 const event=selectedAppointment(now);
 return !event?'closed':now<event.starts?'announced':'open';
}
const poses=Object.freeze({welcome:'03-Natasha-accueille.png',notes:'02-Natasha-lit-ses-notes.png',micro:'01-Natasha-au-micro.png'});
// These lines belong ONLY to the prepared fictional encounter; not the public
// Sherlock history, nor a new utterance made by an autonomous character.
const scenes=Object.freeze({
 welcome:'« Bienvenue dans mon atelier. Tu préfères parler du studio ou du carnaval ? »',
 studio:'« Un micro, des notes et la baie comme décor : difficile de faire plus sérieux. Les mouettes, elles, ne respectent aucun conducteur. »',
 carnival:'« Pour le carnaval, je préfère garder un peu de mystère. Profite de Rotas et de ses lumières. »'
});
export function mountLoftAppointment({root,figure,presence,canEnter=()=>true,onStart=()=>{}}){
 const time=root.querySelector('[data-appointment-time]'),notice=root.querySelector('[data-appointment-notice]');
 const launch=root.querySelector('[data-appointment-enter]'),dialog=root.querySelector('[data-appointment-scene]');
 const line=root.querySelector('[data-appointment-line]'),signal=root.querySelector('[data-appointment-signal]');
 const close=root.querySelector('[data-appointment-close]');
 const photoHint=root.querySelector('[data-appointment-photo]');
 const photos=()=>{if(photoHint)photoHint.hidden=!active||!figure.src.endsWith(poses.welcome);};
 let stage='approche',active=false,destroyed=false,activeEvent=null;
 const title=root.querySelector('strong'),carnival=root.querySelector('[data-appointment-topic=carnival]');
 function choose(topic){
  if(!active)return;
  const pose=topic==='studio'?'micro':topic==='carnival'?'notes':'welcome';
  figure.src='assets/'+poses[pose];
  line.textContent=topic==='photo'?'Pose scénarisée : un portrait souvenir, si tu le souhaites.':scenes[topic]||scenes.welcome;photos();
 }
 function stop(restore=false){
  if(!active)return;
  active=false;activeEvent=null;delete document.body.dataset.loftRendezvousOpen;
  figure.hidden=true;dialog.hidden=true;photos();
  if(restore&&!launch.hidden&&!launch.disabled)launch.focus({preventScroll:true});
 }
 function refresh(){
  if(destroyed)return;
  const now=Date.now(),state=appointmentState(now),event=selectedAppointment(now);
  const portrait=event?.kind==='portrait';
  root.dataset.appointmentState=state;
  if(state!=='open'||stage!=='interieur'||activeEvent!==event)stop();
  if(event){time.textContent=event.date+' · '+event.timeLabel;title.textContent=portrait?'Portrait souvenir au studio · fiction scénarisée':'Rencontre au studio · fiction scénarisée';}
  carnival.hidden=portrait;
  root.hidden=state==='closed'||!['approche','seuil','interieur'].includes(stage);
  launch.hidden=state!=='open'||stage!=='interieur'||active;
  launch.disabled=!canEnter();
  notice.hidden=active;
  notice.textContent=state==='announced'?(portrait?'Portrait souvenir scénarisé au studio. Appareil gratuit à la guérite de MJ. Le loft reste librement visitable.':'Rendez-vous fictionnel prévu au studio. Le loft reste librement visitable.'):
   stage==='interieur'?'Une rencontre scénarisée vous attend, si vous souhaitez y participer.':
   'Rendez-vous scénarisé ouvert. Approchez-vous du loft et entrez dans le studio.';
  photos();
  if(active)signal.textContent='Signal autonome (distinct de cette scène) : '+(presence?.textContent?.trim()||'non confirmé.');
 }
 function enter(){
  if(appointmentState()!=='open'||stage!=='interieur'||!canEnter()||active)return;
  onStart();
  active=true;activeEvent=selectedAppointment();document.body.dataset.loftRendezvousOpen='true';dialog.hidden=false;
  figure.hidden=false;choose(activeEvent?.kind==='portrait'?'photo':'welcome');refresh();
  dialog.querySelector('h2').focus({preventScroll:true});
 }
 launch.addEventListener('click',enter);
 close.addEventListener('click',()=>{stop();refresh();if(!launch.hidden&&!launch.disabled)launch.focus({preventScroll:true});});
 root.addEventListener('click',e=>{const topic=e.target.closest('button[data-appointment-topic]')?.dataset.appointmentTopic;if(topic)choose(topic);});
 root.addEventListener('keydown',e=>{if(e.key==='Escape'&&active){e.preventDefault();e.stopPropagation();close.click();}});
 document.addEventListener('visibilitychange',refresh);
 const timer=setInterval(refresh,1000); // Local clock only; no network polling.
 refresh();
 return {
  stageChanged(next){if(stage!==next)stop();stage=next;refresh();},
  refresh,
  destroy(){if(destroyed)return;destroyed=true;clearInterval(timer);document.removeEventListener('visibilitychange',refresh);stop();root.hidden=true;}
 };
}
