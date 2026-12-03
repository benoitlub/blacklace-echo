// Public lore only. Do not turn draft memories or Aloisia's origin into exposition.
export const RESIDENT_STORIES = {
  marty: [
    {id:'marty.rotas',label:'Pour commencer : le village de Rotas',text:'Mon boulot, c’est de livrer. Ça donne une excellente excuse pour passer partout et poser des questions. Rotas, c’est le village : le marché, le salon de thé, les boutiques. Commence par là. Une île se comprend aussi en regardant où ses habitants prennent le temps de s’arrêter.',path:'rotas/',destination:'Visiter Rotas'},
    {id:'marty.observer',label:'Ton rôle sur l’île',text:'Je suis livreur, et j’anime Moscomiul Break. Entre deux livraisons, j’observe les anomalies. Mon conseil : retiens un détail, puis reviens le voir plus tard. Tu n’as pas besoin de tout comprendre le premier jour. Moi non plus, d’ailleurs.'},
  ],
  natasha: [
    {id:'natasha.signals',label:'Les nouvelles et les anomalies',text:'Je fais le lien entre les visiteurs et les zones de l’île. Mes transmissions parlent des glitches, des médias perdus et des souvenirs qui réapparaissent. Ce sont mes sujets d’enquête ; une rumeur ne devient pas une preuve parce qu’elle passe devant une caméra.'},
    {id:'natasha.family',label:'Qui est Nikolas ?',text:'Nikolas est mon frère. Lui cherche les réponses dans le son ; moi, dans les signaux et les témoignages. Si tu veux comprendre la place de la musique ici, va lui parler. Il est DJ, et son parcours est lié à la Fournaise.'},
  ],
  slobodane: [
    {id:'slobodane.sator',label:'Les dolmens de SATOR',text:'Dans la forêt SATOR, il y a des dolmens et des accès instables. Commence par regarder ce qui est là, avant de décider ce que cela signifie. Tu peux rejoindre la clairière par le sentier. Les passages ne demandent pas tous la même attention.',path:'coastal-walk/#sator',destination:'Découvrir la clairière SATOR'},
    {id:'slobodane.refuge',label:'La forêt et ton refuge',text:'Mon refuge se trouve dans la forêt suspendue. On peut y faire une halte, puis reprendre le chemin. La transe guidée appartient à cette exploration : on laisse une place à ce que l’on perçoit, sans être obligé de lui donner tout de suite une explication.',path:'coastal-walk/#refuge',destination:'Voir le refuge'},
  ],
  nikolas: [
    {id:'nikolas.furnace',label:'La musique et la Fournaise',text:'Je suis DJ, et la Fournaise fait partie des lieux auxquels ma musique est liée. Sur cette île, le son accompagne aussi le déplacement. Le bar, le sentier et la Fournaise n’ont pas besoin de raconter la même chose au même volume.',path:'coastal-walk/#furnace',destination:'Découvrir la Fournaise'},
    {id:'nikolas.sister',label:'Natasha et toi',text:'Natasha est ma sœur. Elle suit les nouvelles et les anomalies de l’île. Pour entendre ce qui se raconte entre les lieux, demande-lui ce qu’elle observe. Moi, je garde un peu de silence entre deux morceaux : ça fait aussi partie du récit.'},
  ],
};
export const STORY_KEY='blacklace.stories.v1';
const known = new Set(Object.values(RESIDENT_STORIES).flat().map(story=>story.id));
export function readStoryJournal(storage) {
  try {const ids=JSON.parse(storage.getItem(STORY_KEY)||'[]');return Array.isArray(ids)?[...new Set(ids.filter(id=>known.has(id)))]:[]}catch{return []}
}
export function rememberStory(id,storage) {
  if(!known.has(id))return false;
  try {storage.setItem(STORY_KEY,JSON.stringify([...new Set([...readStoryJournal(storage),id])]));return true}catch{return false}
}
export const RESIDENT_PLACES = {
  port:{label:'Port de Porsa Rotas',path:'port/'},rotas:{label:'Rotas',path:'rotas/'},
  max:{label:'Max Liberty',path:'map?place=max'},ludmila:{label:'Club Rouge',path:null},
  institute:{label:'Institut du Feuch',path:'feuch-institute/'},sator:{label:'Clairière SATOR',path:'coastal-walk/#sator'},
  fournaise:{label:'Fournaise',path:'coastal-walk/#furnace'},reboot:{label:'Cascade du Reboot',path:'coastal-walk/#waterfall'},
  observatoire:{label:'Observatoire',path:'coastal-walk/#observatory'},
};
