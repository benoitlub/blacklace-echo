import {week,weekday,greeting} from './manche.js'
// The same visitor-dialogue transport contract as Pépin, with a fully local cast.
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
export const pages=[
 ['Le colibri chromatique','Ce matin, sous le premier parasol, un colibri à gorge turquoise a plongé le bec dans un hibiscus rouge.','Il est reparti la gorge écarlate. Sur la fleur, trois pétales avaient viré au turquoise.','J’ai marqué la branche d’un fil jaune pour la retrouver demain.','Le fil est déjà mauve.'],
 ['Le siffleur de Rotas','Je l’ai baptisé Biscotte le matin où il est arrivé avec une miette de pain et un air terriblement fier.','À midi, il a rapporté la miette. Il avait dû remarquer que je ne mangeais pas.','Trois notes pour me dire bonjour. Sol, si, la. Il attend toujours que je termine la dernière.'],
 ['La feulette tachetée','On la reconnaît à ses taches, qui restent visibles un petit moment après son départ.','J’en ai suivi une jusqu’à la mangrove. Six petites taches me précédaient sur le sentier. À mon retour, il y en avait sept.','J’ai compté deux fois. La septième était sur mon nez.']
]
export const lines={
 welcome:greeting(weekday()),
 manche:['C’est moi qui ai inventé la semaine Manche. Le lundi refusait de se lever.\n\nJe l’ai déclaré dimanche. Maintenant il arrive en retard par principe.','Et le lundi ?|Ta tenue|Ton encyclopédie'],
 monday:['Lundi-manche, mardi-manche… jusqu’à samedi-manche. Le dimanche, on l’a laissé tranquille. C’était déjà son jour de repos.','Ta tenue|Ta musique|Ton encyclopédie'],
 outfit:['Je change de tenue tous les jours. J’ai essayé de faire pareil avec les noms des oiseaux.\n\nJ’ai arrêté au troisième Biscotte. Plus personne ne mangeait à la bonne table.','La semaine Manche ?|Biscotte|Ta musique'],
 book:['Du travail ? J’ai passé deux heures à regarder une feulette faire le mort. Je lui ai apporté un café.\n\nElle s’est relevée pour le sucre. J’ai noté : « Décès réversible. »','Le carnet|Et le Brumeux ?|La feulette'],
 band:['J’adore les Naive New Beaters ! Je leur ai écrit pour les inviter ici. J’ai précisé qu’on avait une scène avec vue sur la baie. Il faudra juste que Max me prête deux tables.','Ils ont répondu ?|Biscotte|La semaine Manche ?'],
 concert:['Pas encore. Je leur ai proposé un dimanche. Ici, ils avaient sept dates et une seule loge.\n\nIls m’ont demandé un plan. J’ai envoyé le calendrier.','La semaine Manche ?|Ta tenue|Un café ?'],
 sunny:['Papa dit que je crois tout ce qu’on me raconte. C’est sûrement vrai. Papa ne me mentirait jamais.','Ton enfance|La semaine Manche ?|Biscotte'],
 age:['J’ai vingt-sept ans. Biscotte en a au moins trois. Le café, lui, change d’âge chaque fois que mon père raconte son inauguration.','Ton enfance|Biscotte|Ton café'],
 favorite:['La feulette. Elle a cette façon de poser sa patte sur ton genou quand tu lui parles. Le jour où elle l’a fait pour la première fois, j’ai oublié le reste de ma phrase.','La feulette|Où la trouver ?|Le carnet'],
 cat:['Le chat du port fait la sieste sous la table du fond. Les oiseaux lui apportent des brindilles. Je crois qu’ils essaient de lui construire un nid.','Biscotte|Le carnet|La feulette'],
 tern:['Regarde les sternes au-dessus de la baie. Celle qui ferme la marche attend sa sœur. Elle fait toujours un détour, juste au-dessus des cuisines de Max.','Voir la baie|Biscotte|Le colibri'],
 yacht:['Ludmila m’a appelée pour une histoire de passager clandestin sur son yacht. C’était un bernard-l’ermite. Il avait emménagé dans un dé à coudre.','La baie|Un café ?|Le carnet'],
 turtle:['Il y a une tortue qui passe sous le ponton. Une fois par semaine, j’emporte ma tasse et on regarde ensemble le soleil se lever. On se connaît depuis que je suis petite.','Ton enfance|La baie|Le carnet'],
 pico:['Lui, c’est Biscotte. Une aile en vrac, quand je l’ai trouvé. Maintenant, il vole très bien.\n\nIl vient vérifier que je mange. Si je saute le petit déjeuner, il me confisque le pain.','Son chant|Comment tu l’as soigné ?|Le carnet'],
 about:['Je suis née à Rotas. Petite, je ramenais tellement de bêtes blessées chez nous que mon père a posé une pancarte sur la porte. « Pour les humains, sonnez deux fois. »','D’où vient ton nom ?|La feulette|Biscotte'],
 name:['Mon premier mot, c’était un sifflement. Mon père m’a appelée Birdy. Biscotte, lui, m’appelle comme ça… Tu veux essayer ?','Son chant|Ton enfance|La baie'],
 tea:['Serré, avec une pointe de vanille ? Ah… attends. Tu entends ces trois notes ? Depuis que Biscotte a appris à imiter le moulin, je sers un café de trop tous les matins.','Son chant|Avec plaisir|La terrasse'],
 serve:['Tiens. La tasse à fleurs, c’est la mienne. La tienne, c’est celle à fleurs aussi. Ça fait six ans que je me dis qu’il faudrait un système.','La baie|Le carnet|Biscotte'],
 hurt:['Une aile abîmée, ça prend du temps. Pendant six semaines j’ai fait mes croquis près de lui, en silence. Un matin il m’a arraché le crayon pour que je le suive dehors.','Et ensuite ?|Son chant|Le carnet'],
 saved:['Il a traversé la baie d’un trait. J’ai pleuré comme une idiote. Le lendemain à six heures, il frappait à ma fenêtre avec ce fichu crayon.','Son chant|La baie|La feulette'],
 why:['Je dessine ce que font les animaux quand ils pensent qu’on ne les regarde plus. Ça prend du temps. Surtout depuis que j’en ai surpris un en train de me dessiner.','Qui donc ?|Le carnet|La feulette'],
 artist:['Un poulpe, tout près du ponton. Il m’avait fait huit bras. Il dit que c’est plus simple pour servir les cafés.','Un café ?|La baie|Creature-Sync'],
 bay:['Là-bas, c’est Rotas. Entre le voilier et le clocher, j’ai vu un dauphin remonter cinq fois avec la même algue. La sixième fois, son petit l’a attrapée. C’était une leçon.','Voir la baie|Le colibri|Et toi, Birdy ?'],
 home:['J’ai grandi au-dessus du port. Ma chambre donnait sur les nids des hirondelles. La nuit, je les entendais se retourner dans leur sommeil. J’ignorais qu’on pouvait rêver en sifflant.','Son chant|Ton café|Les animaux'],
 terrace:['Les premières clientes étaient deux tourterelles. Elles venaient se poser sur la rambarde quand je prenais mon café. J’ai ajouté deux chaises. Puis il a fallu acheter la maison.','Un café ?|Voir la baie|Le carnet'],
 colibri:['Tu vois le bord turquoise de l’hibiscus ? Guette le colibri. À chaque visite il laisse un peu de la couleur de sa gorge et repart avec un peu de celle de la fleur.','Voir la baie|Et le fil ?|Le carnet'],
 thread:['J’avais noué un fil jaune sur la branche pour la retrouver. Le soir il était mauve. Depuis, je note aussi la couleur de mes cheveux avant de sortir.','Aloisia|Voir la baie|Le carnet'],
 feulette:['Une feulette tachetée a dormi dans mon panier à pain. Au réveil elle était déjà partie, mais ses taches ronflaient encore. J’ai servi les tartines en silence.','Où la trouver ?|Le carnet|Les animaux'],
 mangrove:['Au bord de la mangrove. Assieds-toi sur une racine et fais mine de lire. Les feulettes sont incapables de résister à quelqu’un qui tourne une page.','La feulette|Le carnet|Ton enfance'],
 creature:['La console en bois est au comptoir. Ouvre Creature-Sync et lance l’écoute si tu veux. Biscotte a déjà réussi à se faire identifier comme une bouilloire. Deux fois.','Au comptoir|Biscotte|Son chant'],
 aloisia:['Je me demande si Aloisia a inventé toutes ces couleurs d’un coup. Parfois, le soir, j’ai l’impression qu’elle en essaie encore une dernière sur la baie, juste pour lui faire plaisir.','À qui ?|Voir la baie|Le colibri'],
 love:['À celui qui l’a créée. Imagine aimer quelqu’un au point de lui offrir une île… et passer la matinée à choisir la couleur d’une plume.','Le colibri|Le carnet|Voir la baie'],
 brumeux:['Je laisse des dessins à la bibliothèque du Brumeux. Lui seul sait où il les range. Il m’en a rendu un avec la mention « L’animal conteste la ressemblance. »','La feulette|Le carnet|Les animaux'],
 hello:['Salut, toi ! Pose-toi. Ça va bien, j’ai retrouvé le nid que je cherchais depuis dimanche. Il était dans mon chapeau de paille.','Et toi, Birdy ?|Biscotte|Un café ?'],
 kind:['Merci… J’allais te retourner le compliment, mais tu as vu sa huppe ? Il est persuadé que tu parlais de lui.','Biscotte|Son chant|Un café ?'],
 bye:['À bientôt. Si tu entends ces trois notes au détour du sentier, réponds-lui. Il aime bien savoir que les gens sont rentrés.','Son chant|Le sentier|Rester un peu'],
 quiet:['On peut aussi rester là, sans parler. Je garde ta place et je te préviens si le petit turquoise revient.','Voir la baie|Le carnet|Un café ?'],
 pepin:['Pépin ? Il m’a demandé si je pouvais apprendre aux oiseaux à faire sa publicité. Les mouettes ont négocié des parts dans la boutique.','Creature-Sync|Les animaux|Biscotte'],
 max:['Si tu longes la côte tu trouveras le bar de Max Liberty. Dis-lui que j’ai retrouvé son ouvre-bouteille. Je te laisse deviner dans quel nid.','Biscotte|Le sentier|Un café ?'],
 unknown:['Là, je sèche. Je peux te raconter ce que j’ai vu sur la baie, ou te présenter le drôle de client assis à côté de moi.','Biscotte|La baie|Et toi, Birdy ?'],
 other:['Je note la question dans la marge. D’habitude, quand je ne sais pas, je retourne observer. Ça te dit de regarder l’hibiscus avec moi ?','Voir la baie|Le colibri|Le carnet'],
 lesson:['Écoute Biscotte, puis siffle les trois mêmes notes avec les touches. Si tu y arrives, il te fera sa petite révérence sonore.','Son chant|Biscotte'],
 success:['Il vient de te répondre ! Tu sais ce que ça veut dire ? Demain matin, c’est chez toi qu’il viendra vérifier le petit déjeuner.','Rejouer|Un café ?|Le carnet'],
 again:['Tu l’as entendu ? Il termine toujours sa phrase un peu plus bas. Mon père croyait que c’était une question. Je crois qu’il avait raison.','Son chant|Biscotte|La baie']
}
export function brain(day=weekday){
 let previous='welcome',count=0,visitor=''
 function go(key){previous=key;return lines[key]}
 function reply(input){
  const q=clean(input)
  const is=s=>s.test(q)
  if(is(/\b(je m appelle|mon prenom est|moi c est) [a-z]+/)){
    const name=input.trim().match(/(?:appelle|prénom est|prenom est|moi c.est)\s+([\p{L}-]{1,25})/iu)?.[1]
    if(name){visitor=name;previous='hello';return ['Enchantée, '+name+' ! Si tu entends ton prénom dans les arbres en repartant, tu sauras qui nous écoutait.','Biscotte|Son chant|Et toi, Birdy ?']}
  }
  if(is(/mon (nom|prenom)|qui suis je/)&&visitor)return ['Bien sûr, '+visitor+'. Et je crois que Biscotte l’a retenu aussi.','Biscotte|Son chant']
  if(is(/\b(et ensuite|et apres|la suite|puis|apres quoi|raconte|continue|pourquoi|oui|volontiers|d accord|avec plaisir|vas y|qui donc|qui ca|a qui|montre moi)\b/) && q.length<26){
    const next={tea:'serve',why:'artist',hurt:'saved',pico:'hurt',about:'home',name:'lesson',colibri:'thread',feulette:'mangrove',aloisia:'love',bay:'colibri',saved:'lesson',terrace:'tea',unknown:'bay',welcome:'pico'}[previous]
    if(next)return go(next)
  }
  if(is(/tenue|habit(s|uee)?$|habill|garde robe|chemise|mariniere|blouse|ta robe/)){
    const pair=go('outfit')
    return ['Pour '+week[day()][0].toLowerCase()+', j’ai choisi '+week[day()][1]+'. '+pair[0],pair[1]]
  }
  const rules=[
    [/ils ont repondu|concert|ils viennent/,'concert'],
    [/naive new|new beat|musique|groupe|chanson|qu est ce que tu ecoutes/,'band'],
    [/naiv|optimis|positi|credule/,'sunny'],
    [/semaine|^manche|invente.*manche/,'manche'],
    [/lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche/,'monday'],
    [/brumeux|bibliotheque/,'brumeux'],
    [/encyclop|boulot|travail|metier/,'book'],
    [/quel age|ton age|as tu un age/,'age'],
    [/corail|poisson|tortue|crabe/,'turtle'],
    [/mouette|sterne|mouett|oiseaux de mer/,'tern'],
    [/chat\b|chien|mammifere/,'cat'],
    [/yacht|yatch|ludmila/,'yacht'],
    [/quel.*(animal|oiseau).*prefe|prefer.*(animal|oiseau)/,'favorite'],
    [/creatu|console|tradui|traduc|institut|ecoute|synchron|micro|octopus/,'creature'],
    [/brumeux|bibliotheque/,'brumeux'],[/alois/,'aloisia'],[/createur|amoureu|a qui/,'love'],
    [/pepin|boutique|feuch roll/,'pepin'],[/\bmax\b|liberty|bar de la plage/,'max'],
    [/ton nom|pourquoi birdy|appelles tu|comment tu t appelles|ton prenom/,'name'],
    [/ton enfance|origines?|grandi|ou es tu nee|viens tu|d ou tu viens/,'home'],
    [/qui es\b|qui tu es|parle moi de toi|toi birdy|ton age|presente|ton histoire|insulaire|tu t appelles/,'about'],
    [/mangrove|ou la trouver|ou la voir/,'mangrove'],[/feui?ll?ette|tachetee/,'feulette'],
    [/\bfil\b|mauve/,'thread'],[/colibri|hibiscus|turquoise|\bfleur|couleur|butin/,'colibri'],
    [/siffl(er|e\b|es\b|ons)|son chant|chant(e|er|ent)?\b|musique|jouer|entend|melodie|notes?|apprend|apprends|imit(er|e)/,'lesson'],
    [/aile|blesse|soign|recueilli|sauv|gueri/,'hurt'],
    [/biscot|oiseau|siffleur|perch|plume|monsieur|reserv|qui est|c est qui|chaise|comment il s appelle/,'pico'],
    [/poulpe|pieuvre|huit bras/,'artist'],[/dessin|croquis|carnet|anim|bete|passion|observ|metier|naturaliste|prefer/,'why'],
    [/rotas|baie|mer\b|bateau|dauphin|voilier|plage|montagne|village|port\b|blacklace|sentier/,'bay'],
    [/terrasse|ton cafe|cafe birdy|ou sommes|ou suis|ici/,'terrace'],
    [/cafe|boire|tasse|manger|serre|commande|expresso|boisson|\bthe\b|sucre|chocolat/,'tea'],
    [/jolie|belle|beau|magnifique|charmante|adorable|je t aime|sourire/,'kind'],
    [/revoir|bientot|bye|ciao|je pars|bonne journee/,'bye'],
    [/rester|silence|calme|triste|fatigue|seul|pas bien|repose|merci/,'quiet'],
    [/coucou|salut|bonjour|bonsoir|hello|^hey|ca va|vas tu|tu vas|birdy/,'hello']
  ]
  const key=rules.find(([re])=>is(re))?.[1]
  if(key==='pico'&&previous==='pico')return go('hurt')
  if(key==='about'&&previous==='about')return go('home')
  return go(key||(count++%2?'other':'unknown'))
 }
 return {get topic(){return previous},go,reply}
}
