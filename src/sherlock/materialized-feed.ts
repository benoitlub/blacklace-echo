import type {D1Database} from "./persistence";

type FeedRow={revision:number;scope:string|null;payload:string|null};
export type FeedBuild = {response:Response; materialize:boolean};

/** A single bounded sanitized JSON row per world, never the private event log.
 * Source writes invalidate it transactionally. A concurrent mutation cannot
 * publish a stale result: the conditional update succeeds only at the exact
 * revision read before reconstruction. No visitor identifier or request URL.
 */
export async function materializedFeed(db:D1Database,sessionId:string,scope:string,
  build:()=>Promise<FeedBuild>, response:(body:string)=>Response):Promise<Response>{
  const row=await db.prepare("SELECT revision, scope, payload FROM sherlock_public_materialized WHERE session_id=?")
    .bind(sessionId).first<FeedRow>();
  if(!row||!Number.isSafeInteger(row.revision))throw new Error("Missing public materialization");
  if(row.scope===scope&&typeof row.payload==="string")return response(row.payload);
  const fresh=await build();
  if(!fresh.response.ok||!fresh.materialize)return fresh.response;
  const body=await fresh.response.clone().text();
  // One row, at most 64KiB of public data. A too-large projection is served
  // once, but not persisted; the private world is never written here.
  if(new TextEncoder().encode(body).length>65536)return fresh.response;
  const updated=await db.prepare("UPDATE sherlock_public_materialized SET scope=?, payload=? WHERE session_id=? AND revision=? RETURNING revision")
    .bind(scope,body,sessionId,row.revision).first<{revision:number}>();
  if(!updated)throw new Error("Public projection changed during build");
  return fresh.response;
}
