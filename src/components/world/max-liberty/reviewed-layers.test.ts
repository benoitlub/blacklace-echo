import {describe,it,expect} from "vitest";
import {reviewedLayers} from "./reviewed-layers";
import {maxLibertyFront} from "./front-scene";
const layers=maxLibertyFront.layers.map(l=>({depth:Number(l.depth),media:{kind:"image",uri:"assets/rotas/max-liberty/"+l.file}}));
const review={status:"review_only",runtime:"legacy",assetsPresent:layers.map(l=>l.media.uri),manifest:{hybridScenes:[{id:"max-liberty-front",faces:{north:layers}}]}};
describe("reviewed Max Liberty layers",()=>{
 it("accepts five local ordered reviewed planes",()=>expect(reviewedLayers(review)).toEqual(maxLibertyFront.layers.map(l=>[l.file,l.depth])));
 it("rejects absent review or unlisted assets",()=>{expect(reviewedLayers(null)).toBeNull();expect(reviewedLayers({...review,assetsPresent:[]})).toBeNull();});
 it("rejects untrusted paths and depth",()=>{const bad=structuredClone(review);bad.manifest.hybridScenes[0].faces.north[0].depth=100;expect(reviewedLayers(bad)).toBeNull();});
});
