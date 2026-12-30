// Original low-poly fish designed with a silver-green body, ray fins and a forked tail.
// Coordinate convention: head +X, dorsal +Y, side +Z; all units in metres.
export function createFishMesh(){
 const rings=[[-.86,.035,.038],[-.65,.11,.08],[-.28,.235,.14],[.16,.27,.15],[.56,.19,.115],[.82,.065,.055],[.91,0,0]];
 const vertices=[],faces=[],sides=10;
 for(const [x,ry,rz] of rings)for(let k=0;k<sides;k++){const a=2*Math.PI*k/sides;vertices.push([x,ry*Math.cos(a),rz*Math.sin(a)])}
 for(let r=0;r<rings.length-1;r++)for(let j=0;j<sides;j++){
  const a=r*sides+j,b=r*sides+(j+1)%sides,c=b+sides,d=a+sides;faces.push({indices:[a,b,c,d],material:'body'});
 }
 function fin(points,material){const i=vertices.length;vertices.push(...points);faces.push({indices:points.map((_,j)=>i+j),material})}
 fin([[-.76,0,0],[-1.40,.33,0],[-1.23,0,0],[-1.40,-.33,0]],'tail');
 fin([[-.42,.19,0],[-.18,.54,0],[.22,.25,0]],'fin');
 fin([[-.45,-.18,0],[-.12,-.36,0],[.16,-.22,0]],'fin');
 fin([[-.05,-.05,.14],[-.42,-.22,.35],[.35,-.06,.12]],'fin');
 fin([[-.05,-.05,-.14],[-.42,-.22,-.35],[.35,-.06,-.12]],'fin');
 return {vertices,faces,eyes:[[.68,.06,.105],[.68,.06,-.105]]};
}
export function posedVertex([x,y,z],phase){
 // A continuous bend affects the rear body more strongly than the head.
 const a=Math.max(0,Math.min(1,(.25-x)/1.65));return [x,y,z+Math.sin(phase+a*1.6)*a*a*.27];
}
