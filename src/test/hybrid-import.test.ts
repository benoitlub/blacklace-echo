import {describe,it,expect} from "vitest";
import {mkdtemp,mkdir,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {inspectCandidate} from "../../scripts/import-hybrid.mjs";
const legacy={version:1,world:"blacklace-island",entry:"port",scenes:[{id:"port",route:"port/"}]};
function candidate(uri="assets/test.webp"){
 return {status:"candidate",published:false,verifiedAssets:false,manifest:{...legacy,runtime:"legacy",hybridScenes:[{id:"port",faces:{north:[{depth:1,media:{kind:"image",uri}}]},objects:[],portals:[]}]}};
}
describe("hybrid import review",()=>{
 it("checks local presence without activating renderer",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"hybrid-"));
  try{
   await mkdir(join(dir,"assets"));await writeFile(join(dir,"assets/test.webp"),"fixture");
   const result=await inspectCandidate(candidate(),legacy,dir);
   expect(result.runtime).toBe("legacy");expect(result.assetsPresent).toEqual(["assets/test.webp"]);expect(result.missing).toHaveLength(5);
   await expect(inspectCandidate(candidate("assets/../test.webp"),legacy,dir)).rejects.toThrow();
   await expect(inspectCandidate(candidate("assets/missing.webp"),legacy,dir)).rejects.toThrow();
   const changed=candidate();changed.manifest.scenes=[{id:"port",route:"other/"}];
   await expect(inspectCandidate(changed,legacy,dir)).rejects.toThrow("Legacy inventory mismatch");
  }finally{await rm(dir,{recursive:true,force:true});}
 });
});
