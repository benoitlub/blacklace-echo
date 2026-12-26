/** Cache only already-sanitized public projections. Never cache an authenticated
 * session, logs, visitor identity or a caller-controlled query string. */
export interface PublicEdgeCache {
  match(key: Request): Promise<Response | undefined>;
  put(key: Request, response: Response): Promise<void>;
}
const TTL_SECONDS=60;
const snapshotHeader='x-blacklace-snapshot-at';
const inFlight=new WeakMap<PublicEdgeCache,Map<string,Promise<Response>>>();
const failing=new WeakMap<PublicEdgeCache,Map<string,number>>();
export function cloudflarePublicCache(): PublicEdgeCache | undefined {
  return (globalThis as typeof globalThis & {caches?: {default?: PublicEdgeCache}}).caches?.default;
}
export async function readPublicSnapshot(request: Request, scope: readonly string[], cache: PublicEdgeCache|undefined, build:()=>Promise<Response>, clock=Date.now): Promise<Response> {
  if(!cache)return build();
  // The key is stable across origins, search params and cache-busting requests;
  // scope disambiguates deployments, the authorized public world and features.
  const data=new TextEncoder().encode(JSON.stringify(scope));
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('');
  const key=new Request(new URL('/__blacklace-public-cache/v1/'+hash,request.url),{method:'GET'});
  const id=key.url;
  const outgoing=(response:Response)=>{
    const headers=new Headers(response.headers);
    // Browser behavior stays no-store; only the Worker may reuse this projection.
    headers.set('cache-control','no-store');
    return new Response(response.body,{status:response.status,headers});
  };
  try{
    const hit=await cache.match(key);
    const stamp=hit?.headers.get(snapshotHeader);
    const age=clock()-Number(stamp);
    if(hit?.ok&&stamp!==null&&stamp!==undefined&&age>=0&&age<TTL_SECONDS*1000)return outgoing(hit);
  }catch{/* cache availability never grants data or changes the public schema */}
  let errors=failing.get(cache);if(!errors){errors=new Map();failing.set(cache,errors);}
  // Never publish stale residents if D1 is unavailable. Briefly suppress repeated
  // failing queries in one isolate, rather than hammer a daily exhausted quota.
  const blockedUntil=errors.get(id)??0;
  if(clock()<blockedUntil)return new Response(JSON.stringify({error:'Public feed unavailable'}),{status:503,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store'}});
  errors.delete(id);
  let pending=inFlight.get(cache);if(!pending){pending=new Map();inFlight.set(cache,pending);}
  let task=pending.get(id);
  if(!task){
    task=(async()=>{
      const fresh=await build();
      if(!fresh.ok){if(fresh.status===503)errors!.set(id,clock()+30000);return fresh;}
      // Cache only successful projections; store the time of the completed read.
      const stored=fresh.clone();const headers=new Headers(stored.headers);
      headers.set(snapshotHeader,String(clock()));headers.set('cache-control',`public, max-age=${TTL_SECONDS}`);
      // The response remains genuinely public and never varies by caller identity.
      try{await cache.put(key,new Response(stored.body,{status:stored.status,headers}));}catch{/* degrade to direct successful result */}
      return fresh;
    })();
    pending.set(id,task);
    const clear=()=>{if(pending!.get(id)===task)pending!.delete(id);};
    void task.then(clear,clear);
  }
  return outgoing((await task).clone());
}
