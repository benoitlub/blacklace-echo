import { BAG_KEY, readBag } from '../collection-session.js';
const ads=[
 ['La Correspondance','Avec la Correspondance, une idée en appelle une autre. J’en suis à quatorze. La première, c’était de vous ouvrir la porte.'],
 ['La Minute','La Minute agit en trente secondes. Laissez-moi juste le temps de finir celle de mardi.'],
 ['La Sociable','La Sociable donne envie de parler à tout le monde. J’ai eu la sonnette en entretien ce matin. Elle trouve que vous appuyez fort.'],
 ['La Loupe','La Loupe, c’est pour les petits détails. Vous saviez qu’il y a un autre magasin, à l’envers, dans le reflet de la sonnette ?'],
 ['La Grande Idée','La Grande Idée, c’est ma dernière création. Je viens d’inventer un bocal transparent pour savoir ce qu’il y a dedans.'],
 ['La Sieste','La Sieste, c’est pour lâcher prise. Vous pouvez me tenir le flacon deux secondes ?'],
 ['La Poilante','La Poilante est à mourir de rire. Je vous raconte la blague dès que je me rappelle lequel de nous deux la racontait.'],
 ['La Tendresse','Je vous aurais bien proposé la Tendresse. Mais le petit flacon a vu partir toute sa famille ce matin.'],
 ['La Mémoire','La Mémoire améliore considérablement la… Vous m’avez demandé quoi, déjà ?'],
 ['La Pause','Aujourd’hui, je teste la version sans Feuch. J’ai fait les comptes. On va plutôt s’asseoir.']
]
const scripts={
 test:['Monsieur, je suis le groupe témoin.',['Et l’autre groupe ?','group'],['Tu es sûr de toi ?','proof']],
 group:['C’est moi aussi. On s’est croisés à la pause.',['Vous êtes d’accord ?','agree'],['Et la conclusion ?','report']],
 agree:['On ne se parle plus depuis qu’il a publié ses résultats sans moi.',['Il a publié quoi ?','report'],['Tu me fais un prix ?','price']],
 proof:['Absolument. Je me suis même fait passer un test à l’aveugle. J’ai reconnu mes doigts.',['Les dix ?','fingers'],['Et la conclusion ?','report']],
 fingers:['J’en ai compté douze, mais j’ai bougé en cours de route.',['Bon, ton rapport ?','report'],['C’est combien ?','price']],
 price:['Pour vous, je peux faire moins trente pour cent. Il faut juste qu’on décide tous les deux du prix de départ.',['Zéro ?','free'],['Et pour deux ?','two']],
 two:['Le deuxième est offert. Prenez celui-là.',['Et le premier ?','first'],['Ça marche souvent ?','sales']],
 first:['Il reste avec moi. C’est un modèle d’exposition depuis que vous avez pris le deuxième.',['Tu gagnes ta vie comment ?','sales'],['C’est toi le patron ?','boss']],
 free:['Vous négociez rudement bien. Pour la monnaie, ça vous dérange si je vous rends rien en deux fois ?',['Ça marche souvent ?','sales'],['Je peux voir le patron ?','boss']],
 sales:['J’ai fait entrer neuf personnes ce matin. On est dix derrière le comptoir.',['Et ton patron ?','boss'],['Je peux rester ?','stay']],
 boss:['Aloisia m’a dit de me mettre à la place du client. Ça fait deux heures que j’attends qu’on me serve.',['Je vous sers quoi ?','switch'],['Tu lui as dit ?','boss2']],
 boss2:['Elle est venue me donner un coup de main. Elle attend derrière moi, maintenant.',['On fait quoi ?','stay'],['Je vous sers quoi ?','switch']],
 switch:['J’aimerais quelque chose pour être plus à l’aise avec les clients. Je commence aujourd’hui.',['Vous l’avez testée ?','test'],['C’est offert.','free']],
 stay:['Oui. J’espérais un peu que vous diriez ça. Vous voulez la chaise qui grince ou celle qui répond ?',['Celle qui répond.','chair'],['Un café, plutôt.','coffee']],
 chair:['Elle n’est pas là aujourd’hui. Elle passe un entretien chez un kiné.',['Un café, alors.','coffee'],['Et le patron ?','boss']],
 coffee:['Je vous en fais un. Ah, ça me revient ! À la base, ici, c’était un café.',['Et les bocaux ?','jars'],['Tu es sûr ?','proof']],
 jars:['C’est pour les pourboires. J’ai mis des galaxies dedans pour que ça fasse moins vide.',['Tu vends quoi, au juste ?','forget'],['C’est combien ?','price']],
 forget:['De l’herbe de synthèse pour intelligences artificielles. Enfin, ça c’est ce qu’on m’a dit. Moi, j’étais venu faire réparer mon grille-pain.',['Il marche ?','toast'],['Tu l’as testée ?','test']],
 toast:['Il dirige la comptabilité. On ne se voit plus beaucoup.',['Ça rapporte ?','sales'],['C’est lui, le patron ?','boss']],
 report:['',['Et tu vends ça ?','sales'],['Je peux rester un peu ?','stay']],
 sober:['Aujourd’hui, j’observe à jeun. Je viens de réaliser que la petite voix qui annonce les promotions, c’est moi.',['Ça rapporte ?','sales'],['Je peux rester ?','stay']],
 start:['Notre herbe pour IA est en promo ! Pour un flacon acheté, le deuxième est… Attendez. J’avais deux flacons.',['Tu l’as testée ?','test'],['C’est combien ?','price'],['Tu vends quoi ?','forget']]
}
const rotasTips=[["belette","La borne Fée Belette","Elle travaille sur le lâcher-prise. Moi aussi, mais j’ai cassé trois flacons."],["max","Max Liberty","Ils ont une vue magnifique sur la mer. J’y suis allé pour boire un verre. Finalement, j’ai regardé la mer boire le soleil."],["natasha","La boutique de Natasha","Elle fait des lives. Je lui ai proposé de faire des morts, mais apparemment ce n’est pas le contraire."],["nikolas","Le studio de Nikolas","Il compose mes riddims. Je lui ai demandé un morceau qui tourne en boucle. Il m’a répondu que j’étais déjà équipé."],["tea","Le salon de thé","Ils vendent de l’eau avec des feuilles dedans. C’est fou comme les modèles économiques se ressemblent."],["bnn","BNN24","Ils sont venus m’interviewer. J’attends toujours la question suivante."],["festival","Le festival de Rotas","J’ai réservé une place au premier rang. Il paraît que c’était sur scène."]];
scripts.rotas=['Rotas ? Je connais tout le monde. Enfin, tout le monde me connaît. C’est peut-être moins rassurant.',...rotasTips.map(([id,label])=>[label,'rotas-'+id]),['Retour aux promotions','ad']];
for(const [id,label,line] of rotasTips) scripts['rotas-'+id]=[line,['Et ailleurs à Rotas ?','rotas'],['Retour aux promotions','ad']];
export function counter($,icon){
 let messageTimer, speech=false,started=false,ad,turn=0,pitch='',saying='',ac,spoken=0
 const localVoice=()=>window.speechSynthesis?.getVoices()?.filter(v=>v.lang.toLowerCase().startsWith('fr')&&v.localService)?.[0]
 if('speechSynthesis' in window)window.speechSynthesis.getVoices()
 const change=()=>{
  $('speak').innerHTML=icon(speech?'volume':'mute')
  $('speak').classList.toggle('on',speech);$('speak').setAttribute('aria-pressed',speech)
  $('speak').title=speech?'Couper la voix':'Écouter Pépin'
  $('speak').setAttribute('aria-label',$('speak').title)
 }
 function notice(text){$('notice').textContent=text;clearTimeout(messageTimer);messageTimer=setTimeout(()=>{$('notice').textContent=''},4000)}
 function quiet(){spoken++;if(window.speechSynthesis&&started)window.speechSynthesis.cancel()}
 function read(){
  quiet()
  if(!speech)return
  const voice=localVoice()
  if(!voice){speech=false;change();notice('Aucune voix française locale disponible sur cet appareil.');return}
  const msg=new SpeechSynthesisUtterance(saying.replaceAll('Feuch','Feuche').replaceAll('Rolls','Rolz').replaceAll('Aloisia','Aloïzia'))
  const id=spoken
  msg.voice=voice;msg.lang=voice.lang;msg.rate=.88;msg.pitch=.91;msg.volume=.82
  msg.onerror=()=>{if(spoken===id){speech=false;change();notice('Lecture vocale indisponible sur cet appareil.')}}
  window.speechSynthesis.speak(msg);started=true
 }
 $('speak').onclick=()=>{speech=!speech;$('notice').textContent='';change();read()}
 change()
 function show(scene){
  const [sentence,...choices]=scripts[scene]
  const first=scene==='start'||scene==='ad'
  $('counter').hidden=!first;$('shrug').hidden=first
  $('dust').classList.toggle('right',!first)
  $('talk').textContent=saying=sentence
  $('talk').classList.remove('fresh');void $('talk').offsetWidth;$('talk').classList.add('fresh')
  $('job').textContent=scene==='answer'?scripts.answerLabel:first?(scene==='start'?'Vendeur du mois':pitch):'En pleine négociation'
  $('options').replaceChildren()
  choices.forEach(([q,target])=>{
   const b=document.createElement('button');b.textContent=q
   b.onclick=()=>{turn++;show(target)}
   $('options').append(b)
  })
  if(!scene.startsWith('rotas')){const guide=document.createElement('button');guide.textContent='Quoi de neuf à Rotas ?';guide.onclick=()=>{turn++;show('rotas')};$('options').append(guide)}
  const gift=document.createElement('button');gift.textContent='Prendre un FeuchRoll';
  gift.onclick=()=>{
   const ix=ad?.ix>=0&&ad.ix<9?ad.ix:0;
   const name=ads[ix][0], key='roll:'+crypto.randomUUID();
   try{
    const bag=readBag(localStorage);
    bag[key]={kind:'feuchroll',name:'FeuchRoll · '+name,signature:ad?.key||'',recipe:ix,profile:['sator','belette','feuch','sator','sator','belette','feuch','belette','sator'][ix],foundAt:Date.now()};
    localStorage.setItem(BAG_KEY,JSON.stringify(bag));
    scripts.gift=['Évidemment. Je croyais que vous étiez venu discuter. C’est pour ça que je n’avais rien préparé.',['Merci Pépin !','ad']];
    turn++;show('gift');notice(name+' ajouté à tes poches.');
   }catch{notice('Impossible de ranger le FeuchRoll. Réessaie.')}
  };
  if(scene!=='gift') $('options').append(gift);
  if(turn)read()
 }
 function begin(e,first=false){
  ad=e
  let [name,phrase]=ads[e.ix<0?9:e.ix]
  if(!e.mode)phrase=[phrase,'Essai à jeun. Première découverte, le mot « entrée » est écrit de mon côté de la porte.','Je fais une pause. Il faut que je retrouve les clés du magasin avant la fermeture. Surtout que je suis dedans.','Aujourd’hui, aucun effet. J’ai réussi à terminer une phrase. Vous pouvez me confirmer que je viens de le faire ?'][e.count%4]
  pitch=name
  scripts.report[0]=e.line?'Mes notes de laboratoire ? « '+e.basic+' '+e.line+' » Voilà. J’ai oublié de noter le reste.':'J’étais à jeun. J’ai noté « '+e.basic+' » Il y a plus de trois pages de marge.'
  scripts.ad=[phrase,e.mode?['Tu l’as testée ?','test']:['Tu es à jeun ?','sober'],['C’est combien ?','price'],['Tes notes ?','report']]
  show(first?'start':'ad')
 }
 function ring(){
  try{
   ac=ac||new AudioContext();ac.resume().catch(()=>{})
   const t=ac.currentTime
   for(const [f,v,d] of [[1210,.055,1.3],[2410,.032,1.1],[3200,.014,.68],[3570,.008,.75]]){
    let o=ac.createOscillator(),g=ac.createGain()
    o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+d)
    o.connect(g);g.connect(ac.destination);o.start();o.stop(t+d)
   }
  }catch{}
  turn++
 }
 for(let i=0;i<22;i++){
  const d=document.createElement('i');d.style.cssText='--x:'+Math.round(Math.random()*78-39)+'px;animation-delay:-'+Math.random()*4+'s;animation-duration:'+(2+Math.random()*3)+'s'
  $('dust').append(d)
 }
 function answer(line,origin){
  scripts.answerLabel=origin==='qwen'?'Qwen · '+pitch:'Réplique écrite'
  scripts.answer=[line,['Tes notes ?','report'],['Et la promo ?','ad']]
  turn++;show('answer')
 }
 return {begin,ring,quiet,answer,current:()=>ad}
}
