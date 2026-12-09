// Only reviewed frontal images; never activate arbitrary objects or portals.
export function reviewedLayers(input:unknown):readonly (readonly [string,number])[]|null {
 const r=input as {status?:string;runtime?:string;assetsPresent?:string[];manifest?:{hybridScenes?:{id:string;faces?:{north?:{depth:number;media:{kind:string;uri:string}}[]}}[]}};
 if(r?.status!=="review_only"||r.runtime!=="legacy"||!Array.isArray(r.assetsPresent)||!Array.isArray(r.manifest?.hybridScenes))return null;
 const layers=r.manifest.hybridScenes.find(s=>s?.id==="max-liberty-front")?.faces?.north;
 if(!Array.isArray(layers)||layers.length!==5)return null;
 const result: [string,number][]=[];
 for(const l of layers){
  if(!l||l.media?.kind!=="image"||typeof l.media.uri!=="string"||!/^assets\/rotas\/max-liberty\/[a-zA-Z0-9_-]+\.webp$/.test(l.media.uri)||!r.assetsPresent.includes(l.media.uri)||!Number.isFinite(l.depth)||Math.abs(l.depth)>12|| (result.length&&l.depth<=result[result.length-1][1]))return null;
  result.push([l.media.uri.split("/").pop()!,l.depth]);
 }
 return new Set(result.map(l=>l[0])).size===5?result:null;
}
