import { describe, test, expect, vi } from "vitest";
import { assembleWithMetaverse, METAVERSE_ENDPOINT } from "../blacklace/eddy-client";
import { metaverseCandidate } from "../blacklace/eddy-metaverse";
import type { Plan } from "../blacklace/eddy-geometry";

const plan:Plan={version:1,nodes:[{id:"a",label:"Rotas",x:34,y:54},{id:"b",label:"Max",x:61,y:68}],edges:[{from:"a",to:"b"}]};
describe("connexion Metaverse",()=>{
  test("transmet le monde et conserve la réponse incomplète",async()=>{
    const world=metaverseCandidate(plan).world;
    const request=vi.fn(async()=>new Response(JSON.stringify({status:"incomplete",executed:true,manifest:world,missing:["eddy-0:north"],verifiedAssets:false}),{status:200}));
    const signal=new AbortController().signal;
    const result=await assembleWithMetaverse(plan,signal,request as typeof fetch);
    expect(request).toHaveBeenCalledWith(METAVERSE_ENDPOINT,expect.objectContaining({method:"POST",signal,credentials:"omit"}));
    expect(JSON.parse((request.mock.calls as unknown as [unknown,{body:string}][])[0][1].body).capability).toBe("scene.assemble");
    expect(result.status).toBe("incomplete");
  });
  test("signale les erreurs HTTP et les réponses invalides",async()=>{
    const signal=new AbortController().signal;
    const failed=vi.fn(async()=>new Response("",{status:503}));
    await expect(assembleWithMetaverse(plan,signal,failed as typeof fetch)).rejects.toThrow("503");
    const invalid=vi.fn(async()=>new Response("{}",{status:200}));
    await expect(assembleWithMetaverse(plan,signal,invalid as typeof fetch)).rejects.toThrow("invalide");
  });
});
