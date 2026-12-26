// Each stopping point is a position on one of the published photographs. The
// same coastal camera moves between positions before changing photograph.
export const photographs={
 sortie:{keys:[[765,548],[775,527],[798,492],[826,450],[858,405]],z:2.4,water:[[.24,.58],[.28,.58],[.28,.63],[.24,.63]]},
 quai:{keys:[[765,521],[789,502],[827,485],[871,455],[899,421]],z:2.25,water:[[.34,.64],[.43,.64],[.45,.69],[.34,.70]]},
 terrasse:{keys:[[760,506],[769,484],[792,467],[809,441],[820,419]],z:2.1,water:[[.02,.55],[.11,.55],[.11,.62],[.02,.62]]},
 retour:{keys:[[765,530],[748,508],[724,480],[700,447],[677,417]],z:2.2,water:[[.79,.71],[.94,.71],[.94,.76],[.79,.76]]}
};
// Coordinates are in the photographed scene; projectScenePoint keeps markers
// on the same paving stones while the shared coastal camera moves or turns.
export const places={
 sortie:{title:'La sortie de Rotas',art:'sortie',f:0,links:[['descente','Descendre vers le quai',.52,.62],['rotas','Remonter vers Rotas',.44,.72]]},
 descente:{title:'La descente entre les maisons',art:'sortie',f:.36,links:[['approche','Continuer la descente',.53,.57],['sortie','Vers Rotas',.46,.72]]},
 approche:{title:'Les mâts du petit port',art:'sortie',f:.68,links:[['quai','Rejoindre le quai',.54,.56],['descente','Remonter la descente',.46,.72]]},
 quai:{title:'Le petit quai de Rotas',art:'quai',f:0,links:[['abords','La terrasse sous les arcades',.61,.49],['approche','Vers Rotas',.68,.74],['retour','Vers les lanternes',.84,.53],['loft','Loft de Natasha',.57,.43]]},
 abords:{title:'Au pied des arcades',art:'quai',f:.38,links:[['terrasse','Entrer sous les arcades',.61,.49],['quai','Revenir au quai',.68,.72]]},
 terrasse:{title:'Sous les arcades',art:'terrasse',f:0,links:[['abords','Revenir au quai',.65,.69],['retour','Continuer vers les lanternes',.72,.59]]},
 retour:{title:'Le chemin du retour',art:'retour',f:0,links:[['quai','Rejoindre le quai',.53,.61],['approche','Remonter vers Rotas',.46,.53],['lanternes','Revenir vers les lanternes',.60,.68]]}
};
// Aim for the far end of the photographed section before changing images.
export const passageEnd={
 'sortie:rotas':.29,'approche:quai':.98,'quai:approche':.30,'quai:retour':.39,
 'quai:loft':.28,'abords:terrasse':.79,'terrasse:abords':.29,'terrasse:retour':.36,
 'retour:quai':.34,'retour:approche':.30,'retour:lanternes':.38
};
export const STEP_RATE=1.68,STEP_LEVEL=.62,FULL_PATH_MS=7100;

const cache=new Map();
export function loadPortScene(art, phase){
 const key=art+'|'+phase;
 if(!cache.has(key)){
  const image=new Image();
  image.src=new URL('../assets/petit-port-rotas/provisoire/'+art+'-'+(phase==='night'?'nuit':'jour')+'.webp',import.meta.url).href;
  cache.set(key,image.decode().then(()=>({id:'petit-port-'+art,index:-1,stableGeometry:true,image,...photographs[art]})).catch(error=>{cache.delete(key);throw error}));
 }
 return cache.get(key);
}
