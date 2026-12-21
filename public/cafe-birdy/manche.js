export const week=[
 ['Lundi-manche','ma chemise à marguerites','J’ai mis des marguerites pour attirer les papillons. Ça marche ! J’en ai déjà deux dans le dos. Tu me dis quand ils repartent ?'],
 ['Mardi-manche','ma robe corail','Biscotte vient de siffler à ma robe corail. Je crois qu’il me trouve jolie. Enfin… j’étais juste devant une brioche.'],
 ['Mercredi-manche','ma blouse brodée de bleu','Tu vois ces fleurs bleues sur ma manche ? C’est moi qui les ai brodées. Ce matin, un colibri a essayé. Quel compliment !'],
 ['Jeudi-manche','ma chemise à feuillages','J’ai mis du feuillage pour passer inaperçue dans la mangrove. Une feulette m’a arrosée. Je crois que c’est gagné.'],
 ['Vendredi-manche','ma robe lilas','On m’a laissé cette fleur sur la chaise. Je soupçonne le jardinier. Ou le vent. J’ai dit merci aux deux.'],
 ['Samedi-manche','ma marinière rouge et blanche','Écoute… Biscotte répète les Naive New Beaters. Il fait toutes les voix. Pour la batterie, il lui faut ma tasse.'],
 ['Dimanche','ma robe turquoise aux hibiscus','Le dimanche, je prends mon café avec la mer. Tu tombes bien, elle vient de me demander de tes nouvelles.']
]
export const weekday=(date=new Date())=>(date.getDay()+6)%7
export function greeting(i){
 return ['Bon '+week[i][0].toLowerCase()+' ! '+week[i][2],'La semaine Manche ?|Ton encyclopédie|Ta musique']
}
