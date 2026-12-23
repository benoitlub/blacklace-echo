/* Coordinate traces are taken from the canonical seven day plates (same canopy)
   and nuit.webp. Keep these curves on the pergola and bougainvillea, never the character. */
const layouts = {
 day: {
  viewBox: '0 0 762 508', size: 1.45, parent: 'tablePhoto',
  trails: [
   ['M83 11 Q126 27 157 39 Q180 41 211 17', [[87,13],[104,21],[123,27],[143,35],[157,39],[175,37],[193,29],[207,19]]],
   ['M286 11 Q320 28 348 33 Q369 38 386 48 Q390 73 380 115', [[290,13],[310,21],[329,29],[348,33],[366,39],[384,47],[389,66],[387,83],[384,99],[380,114]]],
   ['M600 19 Q650 40 692 31 Q729 24 755 8', [[605,21],[623,28],[643,33],[662,35],[684,33],[706,28],[730,21],[748,13]]]
  ]
 },
 night: {
  viewBox: '0 0 1536 1024', size: 2.9, parent: 'nightVista',
  trails: [
   ['M200 45 Q258 67 292 103 Q325 143 358 183', [[205,47],[225,55],[248,66],[270,83],[292,103],[310,124],[328,146],[345,166],[357,181]]],
   ['M408 89 Q515 127 596 113 Q677 103 738 120 Q773 141 800 164', [[414,91],[442,101],[471,110],[503,118],[534,120],[565,118],[596,113],[625,109],[656,107],[687,111],[717,115],[739,122],[761,135],[782,149],[800,164]]],
   ['M438 162 Q494 198 569 192 Q635 184 704 195 Q740 219 765 244', [[442,164],[463,176],[488,185],[514,191],[542,193],[569,192],[595,188],[621,187],[648,188],[676,190],[703,195],[724,209],[745,227],[763,242]]]
  ]
 }
};
export function birdyChristmasSeason(date=new Date()){
 return date.getMonth()===11 && date.getDate()>=21 || date.getMonth()===0 && date.getDate()<=6;
}
const ns='http://www.w3.org/2000/svg';
function svgElement(tag,attrs){
 const node=document.createElementNS(ns,tag);
 for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));
 return node;
}
function makeLights(phase,{viewBox,size,trails}){
 const svg=svgElement('svg',{class:'birdy-christmas','aria-hidden':'true','data-phase':phase,viewBox,preserveAspectRatio:'none'});
 for(const [index,[d,points]] of trails.entries()){
  const group=svgElement('g',{});
  group.append(svgElement('path',{d,fill:'none',stroke:'#92764b','stroke-width':size*.35,opacity:phase==='night'?.85:.6}));
  for(const [i,[cx,cy]] of points.entries()){
   const bulb=svgElement('g',{class:'birdy-christmas-bulb'});
   bulb.style.animationDelay=`${-(index*.8+i*.36)}s`;
   bulb.append(svgElement('circle',{cx,cy,r:size*2.9,fill:'#ffb34e',stroke:'none',opacity:phase==='night'?.27:.16}),
    svgElement('circle',{cx,cy,r:size,fill:'#ffe29c',stroke:'none'}),
    svgElement('circle',{cx:cx-size*.2,cy:cy-size*.25,r:size*.42,fill:'#fff9e6',stroke:'none'}));
   group.append(bulb);
  }
  svg.append(group);
 }
 return svg;
}
export function syncBirdyChristmas(date=new Date()){
 const active=birdyChristmasSeason(date);
 for(const [phase,layout] of Object.entries(layouts)){
  const parent=document.getElementById(layout.parent);
  if(!parent)continue;
  const prior=parent.querySelector('.birdy-christmas');
  if(!active){prior?.remove();continue;}
  if(!prior)parent.append(makeLights(phase,layout));
 }
}
