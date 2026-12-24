import { describe, expect, it, vi } from "vitest";
import { collectVisitorCount } from "./visitor-counts";
import worker from "./worker";
import type { D1Database } from "./persistence";

const url = "https://worker.example/api/sherlock/visitor-count";
const base = {origin:"https://benoitlub.github.io","content-type":"text/plain"};
const post = (body:string, headers:HeadersInit = base) => new Request(url,{method:"POST",headers,body});
const mock = () => {
  const bind = vi.fn(() => ({}));
  const first = vi.fn(async () => ({entries:2,sessions:1}));
  const prepare = vi.fn((_sql:string) => ({bind,first}));
  const batch = vi.fn(async () => []);
  const limit = vi.fn(async () => ({success:true}));
  return {bind,first,prepare,batch,limit,db:{prepare,batch} as unknown as D1Database};
};

describe("Blacklace anonymous entrance ledger", () => {
  it("writes only one known code and a coarse UTC date, never request metadata", async () => {
    const m=mock();
    const res=await collectVisitorCount(post("island/entry",{...base,"cf-connecting-ip":"192.0.2.3",
      "referer":"https://example.invalid/private","user-agent":"unique"}),m.db,true,{limit:m.limit});
    expect(res.status).toBe(204);
    expect(m.limit).toHaveBeenCalledWith({key:"blacklace-anonymous-counts"});
    expect(m.bind.mock.calls[0]).toHaveLength(1);
    expect(m.bind.mock.calls[1]).toEqual([expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),"island/entry"]);
    expect(m.batch).toHaveBeenCalledTimes(1);
    expect((await collectVisitorCount(post("island/session"),m.db,true,{limit:m.limit})).status).toBe(204);
    expect(m.bind.mock.calls[3]).toEqual([expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),"island/session"]);
  });

  it("never stores free text, oversized, GPC, off-origin or disabled calls", async () => {
    const m=mock();
    expect((await collectVisitorCount(post("refuge/dialogue my message"),m.db,true,{limit:m.limit})).status).toBe(400);
    expect((await collectVisitorCount(post("x".repeat(33)),m.db,true,{limit:m.limit})).status).toBe(400);
    expect((await collectVisitorCount(post("island/entry",{...base,"sec-gpc":"1"}),m.db,true,{limit:m.limit})).status).toBe(204);
    expect((await collectVisitorCount(post("island/entry",{...base,origin:"https://example.invalid"}),m.db,true,{limit:m.limit})).status).toBe(403);
    expect((await collectVisitorCount(post("island/entry"),m.db,false,{limit:m.limit})).status).toBe(503);
    expect((await collectVisitorCount(post("max/view"),m.db,true,{limit:m.limit})).status).toBe(400);
    expect(m.batch).not.toHaveBeenCalled();
  });

  it("public read contains both aggregate totals, not QA or dates", async () => {
    const m=mock();
    const env={SHERLOCK_DB:m.db,VISITOR_COUNTS_ENABLED:"true",VISITOR_COUNTS_LIMIT:{limit:m.limit}};
    const result=await worker.fetch(new Request(url,{headers:base}),env);
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({entries:2,sessions:1});
    expect(m.prepare.mock.calls[0][0]).toContain("event = 'island/entry'");
    expect(m.prepare.mock.calls[0][0]).toContain("-29 days");
    expect((await worker.fetch(new Request(url+"s",{headers:base}),env)).status).toBe(401);
    expect(m.batch).not.toHaveBeenCalled();
  });
});

