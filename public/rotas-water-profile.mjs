// Conservative interior-water masks digitized against the actual 2026 Rotas masters.
// Coordinates are original image pixels, not viewport pixels. No boats/roofs sampled intentionally.
const region=(polygon,depth,strength,feather=8)=>({polygon,depth,strength,feather});
export const ROTAS_WATER=Object.freeze({
 coast:{width:864,height:1536,sourceGitSha:'f72649ca637cbfd2777e56e7f2cd36d9bb5a0514',regions:[
 region([[552,407],[610,409],[605,421],[578,437],[550,431]],.92,.36,5),
 region([[640,410],[736,409],[733,448],[683,448],[670,438]],.96,.4,7),
 region([[692,459],[731,458],[729,529],[712,533],[695,514]],.88,.5,7),
 region([[569,673],[607,671],[633,678],[623,697],[581,698],[559,710],[552,701]],.72,.59,6),
 region([[633,700],[665,706],[684,729],[675,755],[651,754],[629,736]],.66,.68,6),
 region([[556,747],[584,745],[613,749],[651,758],[663,777],[655,794],[627,795],[603,784],[574,791],[559,780]],.60,.76,8),
 region([[584,872],[642,871],[652,887],[641,902],[618,916],[589,910]],.45,.84,7),
 region([[588,923],[615,920],[619,942],[603,953],[586,945]],.39,.86,6),
 region([[581,962],[607,958],[606,984],[590,995],[576,986]],.33,.85,6)
 ]},
 square:{width:1536,height:1152,sourceGitSha:'77d6f9f941644a2dd8bd8aaf5139eba085043f58',regions:[
 region([[0,310],[85,314],[120,327],[111,352],[82,380],[55,409],[0,426]],.75,.59,8),
 region([[161,342],[215,342],[220,361],[204,379],[166,380]],.82,.48,7),
 region([[0,480],[45,493],[88,502],[117,506],[143,523],[130,541],[92,550],[72,534],[49,536],[24,542],[0,552]],.42,.82,8)
 ]}
});
const cover={alize:1,eclaircie:.24,retour:.84,cumulus:1.5,irise:1.1};
export function rotasWaterMotion(detail={}){return {sea:detail.sea,wind:detail.wind,night:detail.night,cover:Object.hasOwn(cover,detail.sky)?cover[detail.sky]:1};}
