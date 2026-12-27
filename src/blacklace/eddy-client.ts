import { metaverseCandidate } from "./eddy-metaverse";
import type { Plan } from "./eddy-geometry";

export const METAVERSE_ENDPOINT = "https://blacklace-metaverse.benoitlubert.workers.dev/hybrid/execute";
export type Assembly = {
  status: "completed" | "incomplete";
  executed: true;
  manifest: ReturnType<typeof metaverseCandidate>["world"];
  missing: string[];
  verifiedAssets: false;
};

export async function assembleWithMetaverse(plan: Plan, signal: AbortSignal, request: typeof fetch = fetch): Promise<Assembly> {
  const {world}=metaverseCandidate(plan);
  const response=await request(METAVERSE_ENDPOINT,{
    method:"POST", headers:{"Content-Type":"application/json"},
    body:JSON.stringify({capability:"scene.assemble",world}), signal,
    credentials:"omit", cache:"no-store",
  });
  if(!response.ok) throw new Error("Metaverse a répondu HTTP "+response.status+".");
  const data=await response.json();
  if(data?.executed!==true || !["completed","incomplete"].includes(data.status)
    || data.manifest?.version!==1 || !Array.isArray(data.manifest.scenes)
    || !Array.isArray(data.missing) || !data.missing.every((v:unknown)=>typeof v==="string"))
    throw new Error("Réponse Metaverse invalide ou plan refusé.");
  return data as Assembly;
}
