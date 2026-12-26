// Local written conversations. No generated reply or live broadcast is invented.
export const RESIDENT_CONVERSATIONS = {
  max:{
    greeting:'Bienvenue au Max Liberty ! Tu viens pour un verre ou simplement pour regarder la mer ?',
    topics:[
      {label:'Un cocktail original.',reply:()=> 'Touche la tablette du bar : mes recettes n’ont pas toutes le même effet sur le décor.'},
      {label:'Pour la mer, surtout.',reply:()=> 'Alors prends ton temps. Rien ne t’oblige à quitter le comptoir avant le dernier rayon.'},
      {label:'Et les soirées ici ?',reply:({hour})=>hour>=19?'Le soir, les fresques se réveillent. Même le mobilier semble raconter quelque chose.':'Les soirées attendront. Pour l’instant, profite du sable et du vent.'},
    ]
  },
  ludmila:{
    greeting:'Tu viens danser, ou tu veux savoir ce qui se prépare derrière le rideau ?',
    topics:[
      {label:'Parle-moi du Miracle.',reply:()=> 'J’aime les endroits où la lumière semble pousser parmi les plantes. Le Miracle devra garder un peu de mystère.'},
      {label:'Tu prépares une fête ?',reply:()=> 'Je préfère une soirée qui surprend à une soirée qui se répète. Les promesses ne remplacent pas la danse.'},
      {label:'Et la musique ?',reply:()=> 'Elle doit laisser respirer les gens. Et parfois les faire oublier qu’ils avaient prévu de rentrer.'}
    ]
  },
  birdy:{
    greeting:'Tu veux admirer la baie ou entendre ma toute dernière théorie sur les oiseaux ?',
    topics:[
      {label:'Admirons la baie.',reply:()=> 'Les vagues ont l’air de refaire la même chose. C’est quand même un sacré talent de ne jamais se lasser.'},
      {label:'Raconte ta théorie !',reply:()=> 'Je crois que le premier bateau à voile était un oiseau qui avait raté son examen de décollage.'},
      {label:'C’est quel jour-manche ?',reply:()=> 'Le jour se termine toujours par manche. C’est beaucoup plus facile pour organiser la semaine.'}
    ]
  },
  pepin:{
    greeting:'Tu veux en savoir plus sur mon Feuch Roll ou regarder les flacons ?',
    topics:[
      {label:'Parle-moi du Feuch Roll.',reply:()=> 'C’est une expérience de Blacklace. Le Roll est dans le monde du jeu, pas dans ta poche réelle.'},
      {label:'Tes flacons sont bizarres.',reply:()=> 'Ils sont parfaitement normaux. C’est leur contenu qui n’a pas reçu le mémo.'},
      {label:'Tu notes tout ?',reply:()=> 'Dans mon carnet, oui. Sauf les choses que j’oublie de noter. Ce sont souvent les meilleures.'}
    ]
  },
  'ten-net': {
    greeting:'Tu cherches une idée de tatouage, ou tu veux juste regarder la lumière changer ?',
    topics:[
      {label:'Les tatouages fluorescents',reply:()=> 'Le jour, un dessin discret. La nuit, il raconte une autre histoire.'},
      {label:'L’œil orange de Natasha',reply:()=> 'Un œil qui s’illumine quand le jour s’éteint. Pour une fois, le dessin regarde aussi la nuit.'},
      {label:'Tes motifs préférés',reply:()=> 'Les spirales, les yeux et les signes qui laissent un peu de place à l’imagination.'},
    ]
  },
  'marie-jeanne': {
    greeting:'Bienvenue à Porsa Rotas. Tu viens pour découvrir l’île ou pour retrouver quelqu’un ?',
    topics:[
      {label:'Les arrivées',reply:()=> 'Je surveille les arrivées et les départs. Les voyageurs ont parfois des histoires plus étranges que leurs bagages.'},
      {label:'Marty et Natasha',reply:()=> 'Marty transporte les colis, Natasha les nouvelles. Quand je les croise, je prends le temps de discuter.'},
      {label:'Une pause à Rotas',reply:({hour})=>hour<12?'Je préfère accueillir les premiers voyageurs avant de prendre ma pause.':'Une infusion de feuline marbré au salon de thé me ferait plaisir.'},
      {label:'Les phénomènes étranges',reply:({feuch})=>feuch>=2?'Le signal est inhabituel. Je préfère observer avant de tirer des conclusions.':'Pour le moment, je garde les yeux ouverts.'},
    ],
  },
  natasha: {
    greeting: 'Tu tombes bien. Je ramasse les nouvelles de l’île, y compris celles qui prétendent ne pas en être.',
    portrait:'natasha.webp',
    topics:[
      {label:'Les nouvelles de l’île',reply:({hour})=>hour<12?'Le matin, Rotas a toujours l’air de savoir quelque chose avant nous. Je commence par écouter.':'Je garde un œil sur les passages et l’autre sur les gens qui jurent n’avoir rien remarqué.'},
      {label:'Le signal de feuch',reply:({feuch})=>feuch>=2?'Tu le sens aussi ? Les coïncidences commencent à se tenir beaucoup trop près les unes des autres.':'Pour le moment, les choses gardent à peu près leur forme. Ça nous laisse le temps de les regarder.'},
      {label:'Ta transmission',reply:()=> 'Quand ma transmission est ouverte, tu peux la rejoindre depuis cette rencontre. Sinon, on peut très bien discuter sans caméra.'},
    ],
  },
  marty: {
    greeting:'Une seconde, je vérifie que ce colis ne m’a pas encore livré à ma propre destination.',
    portrait:'marty.webp',
    topics:[
      {label:'La livraison du jour',reply:({hour})=>hour<12?'Je commence par le port. Après, je suis les adresses. Enfin… celles qui restent au même endroit.':'Le plus long, ce n’est pas le chemin. Ce sont les gens qui disent « pendant que tu es là ».'},
      {label:'Gateway Experience',reply:()=> 'Un chemin, un peu d’attention, et l’île cesse d’être un fond d’écran. Si tu veux, le passage est accessible depuis le sentier.'},
      {label:'Les raccourcis',reply:({feuch})=>feuch>=2?'Avec ce niveau de feuch, je fais confiance aux repères plutôt qu’aux raccourcis. SATOR a au moins le mérite de se lire dans les deux sens.':'Le port, Rotas et le Max Liberty font une bonne boucle. Je me méfie surtout des raccourcis qui me reconnaissent.'},
    ],
  },
  slobodane: {
    greeting:'Tu peux t’arrêter un instant. La forêt n’exige pas que tu arrives avec une conclusion.',
    topics:[
      {label:'La forêt suspendue',reply:()=> 'Regarde les racines comme des chemins que les arbres ont gardés pour eux. Le sentier conduit jusqu’à la forêt et à mon refuge.'},
      {label:'Retrouver le calme',reply:()=> 'Pour commencer, laisse le paysage finir sa phrase. Nous ne sommes pas obligés de remplir tous les silences.'},
      {label:'Le feuch aujourd’hui',reply:({feuch})=>feuch>=2?'Quand l’île devient plus insistante, je préfère observer un détail à la fois. Une feuille suffit parfois à remettre le reste à sa place.':'Aujourd’hui, on peut encore entendre les petites choses. C’est souvent là que je commence.'},
    ],
  },
  nikolas: {
    greeting:'Approche. J’essaie de trouver le moment où un son cesse d’être un bruit et commence à devenir un lieu.',
    topics:[
      {label:'La musique de l’île',reply:()=> 'La musique accompagne le lieu. Elle n’a pas besoin de le recouvrir. Les graves peuvent laisser une petite empreinte dans la lumière.'},
      {label:'Le DJ set',reply:({hour})=>hour>=19||hour<3?'C’est une bonne heure pour laisser les morceaux se répondre. Si le set est annoncé ici, la playlist est à portée de main.':'Je garde les idées qui résistent au lendemain. Ça fait un tri assez cruel dans une sélection.'},
      {label:'Le signal de feuch',reply:({feuch})=>feuch>=2?'Quand le signal monte, je commence par baisser un peu ce qui était déjà trop fort. Le reste trouve sa place.':'Un signal tranquille permet d’entendre les nuances. Je ne suis pas pressé de les remplacer par du volume.'},
    ],
  },
};

export function residentAction(id, resident) {
  if(id==='natasha' && resident.occupation==='broadcast') return {label:'Ouvrir la transmission de Natasha',path:'control#liveScreen'};
  if(id==='marty' && resident.encounter.activity==='gateway') return {label:'Découvrir Gateway Experience',path:'coastal-walk/#gateway'};
  if(id==='slobodane') return {label:'Explorer le sentier et la forêt',path:'coastal-walk/#forest'};
  if(id==='nikolas' && resident.encounter.activity==='dj') return {label:'Écouter la playlist de Nikolas',url:'https://open.spotify.com/playlist/2zNtREkDcJEpTsWNHvkmfG'};
  return null;
}

// Each local turn has exactly two visitor replies; no model, keyboard or network request.
const visitorLabels={
 'marie-jeanne':['Je découvre l’île.','Je cherche quelqu’un.','Tu prends une pause ?','Il se passe des choses étranges ?'],
 natasha:['Quelles sont les nouvelles ?','Le signal a changé ?','Tu fais une transmission ?'],
 marty:['Où vas-tu livrer ?','Parle-moi du Gateway.','Tu connais un raccourci ?'],
 slobodane:['Parle-moi de la forêt.','Je cherche un peu de calme.','Que dit le feuch aujourd’hui ?'],
 nikolas:['Comment chantes-tu l’île ?','Tu prépares un set ?','Et le signal de feuch ?']
};
export function localResidentTurn(id,selected=-1,context={hour:12,feuch:0}){
 const profile=RESIDENT_CONVERSATIONS[id];
 const fallback={greeting:'Bonjour. Tu peux t’arrêter un instant.',topics:[{label:'Je découvre l’île.',reply:()=> 'Prends le temps de regarder les détails. Ils racontent souvent une autre histoire.'},{label:'Je continue ma promenade.',reply:()=> 'Bonne promenade. Tu pourras revenir quand tu voudras.'}]};
 const p=profile||fallback,labels=visitorLabels[id]||p.topics.map(t=>t.label);
 const n=p.topics.length,valid=Number.isInteger(selected)&&selected>=0&&selected<n;
 const start=valid?(selected+1)%n:0;
 let choices=[start,(start+1)%n].map(next=>({next,label:labels[next]}));
 if(n===2&&valid)choices=[{next:(selected+1)%n,label:labels[(selected+1)%n]},{next:-1,label:'Reprendre la conversation'}];
 return {line:valid?p.topics[selected].reply(context):p.greeting,choices};
}
