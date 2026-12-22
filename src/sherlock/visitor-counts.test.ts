import { describe, expect, it, vi } from "vitest";
import { collectVisitorCount } from "./visitor-counts";
import worker from "./worker";
import type { D1Database } from "./persistence";

const url = "https://worker.example/api/sherlock/visitor-count";
const base = {origin:"https://benoitlub.github.io","content-type":"text/plain"};
const post = (body:string, headers:HeadersInit = base) => new Request(url,{method:"POST",headers,body});
const mock = () => {
  const bind = vi.fn(() => ({}));
  const prepare = vi.fn(() => ({bind}));
  const batch = vi.fn(async () => []);
  const limit = vi.fn(async () => ({success:true}));
  return {bind,prepare,batch,limit,db:{prepare,batch} as unknown as D1Database};
};

describe("Blacklace opt-in counters", () => {
  it("writes only one known code and a coarse UTC date, never request metadata", async () => {
    const m=mock();
    const res=await collectVisitorCount(post("max/radio-on",{...base,"cf-connecting-ip":"192.0.2.3",
      "referer":"https://example.invalid/private","user-agent":"unique"}),m.db,true,{limit:m.limit});
    expect(res.status).toBe(204);
    expect(m.limit).toHaveBeenCalledWith({key:"blacklace-anonymous-counts"});
    expect(m.bind.mock.calls[0]).toHaveLength(1);
    expect(m.bind.mock.calls[1]).toEqual([expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),"max/radio-on"]);
    expect(m.batch).toHaveBeenCalledTimes(1);
  });

  it("never stores free text, oversized, GPC, off-origin or disabled calls", async () => {
    const m=mock();
    expect((await collectVisitorCount(post("refuge/dialogue my message"),m.db,true,{limit:m.limit})).status).toBe(400);
    expect((await collectVisitorCount(post("x".repeat(33)),m.db,true,{limit:m.limit})).status).toBe(400);
    expect((await collectVisitorCount(post("max/cocktail",{...base,"sec-gpc":"1"}),m.db,true,{limit:m.limit})).status).toBe(204);
    expect((await collectVisitorCount(post("max/radio-on",{...base,origin:"https://example.invalid"}),m.db,true,{limit:m.limit})).status).toBe(403);
    expect((await collectVisitorCount(post("max/view"),m.db,false,{limit:m.limit})).status).toBe(503);
    expect(m.batch).not.toHaveBeenCalled();
  });

  it("has no public stats read route", async () => {
    const m=mock();
    const env={SHERLOCK_DB:m.db,VISITOR_COUNTS_ENABLED:"true",VISITOR_COUNTS_LIMIT:{limit:m.limit}};
    expect((await worker.fetch(new Request(url,{headers:base}),env)).status).toBe(405);
    expect((await worker.fetch(new Request(url+"s",{headers:base}),env)).status).toBe(401);
    expect(m.batch).not.toHaveBeenCalled();
  });
});

