// Local written conversations. No generated reply or live broadcast is invented.
export const RESIDENT_CONVERSATIONS = {
  birdy: {
    greeting:'Moi, c’est Birdy. Tu as trouvé les marches du café, sur le sentier côtier ?',
    topics:[
      {label:'La terrasse',reply:({hour})=>hour>=6 && hour<18 ? 'Regarde le bord turquoise des hibiscus. Tu devines qui est passé par là ?' : 'Les oiseaux dorment. Moi, j’attends la dernière valse. Tu restes ?'},
      {label:'Creature-Sync',reply:()=> 'La borne est sur mon comptoir. Le petit triangle jaune, juste sous le colibri.'},
      {label:'Tes envies',reply:()=> 'Un jour, je prendrai le premier bateau sans regarder sa destination. Tu ferais ça, toi ?'},
    ],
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
