import { elevation, routeBetween, validPlan, type Plan } from "./eddy-geometry";

// Candidate compatible with Metaverse Creator's HybridWorld shape.
// Faces and assets remain empty until supplied by the production pipeline.
export function metaverseCandidate(plan: Plan) {
  if (!validPlan(plan) || !plan.nodes.length) throw new Error("Plan vide ou invalide");
  const ids=new Map(plan.nodes.map((n,i)=>[n.id,"eddy-"+i]));
  const transform=()=>({position:[0,0,0] as [number,number,number],rotation:[0,0,0] as [number,number,number],scale:[1,1,1] as [number,number,number]});
  const scenes=plan.nodes.map(n=>{
    const id=ids.get(n.id)!;
    const portals=plan.edges.flatMap((e,i)=>{
      const other=e.from===n.id?e.to:e.to===n.id?e.from:null;
      if(!other)return [];
      const target=ids.get(other)!;
      return [{id:id+"-liaison-"+i,target,arrivalYaw:0,reciprocal:target+"-liaison-"+i,transform:transform()}];
    });
    return {id,faces:{},objects:[],portals};
  });
  const geography={
    version:1 as const, coordinateSystem:"holomap-percent",
    ...(plan.rotas ? {rotasLocal:{coordinateSystem:"rotas-glb-percent-xz",...plan.rotas}} : {}),
    nodes:plan.nodes.map(n=>({...n,scene:ids.get(n.id)!})),
    routes:plan.edges.map(e=>{
      const a=plan.nodes.find(n=>n.id===e.from)!, b=plan.nodes.find(n=>n.id===e.to)!;
      return {...e,points:routeBetween(a,b).map(p=>({x:p.x,y:p.y})),provisional:true};
    }),
  };
  const world={version:1 as const,entry:ids.get(plan.nodes[0].id)!,scenes,blacklaceGeography:geography};
  const anchors=plan.nodes.map(n=>({scene:ids.get(n.id)!,label:n.label,map:{x:n.x,y:n.y},height:elevation(n.x,n.y),heightSource:"illustrative"}));
  return {world,anchors,sourcePlan:plan, status:"candidate", verifiedAssets:false};
}
