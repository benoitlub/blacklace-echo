import {describe,it,expect} from "vitest";
import {sumReportedD1Rows,mayReserveRoutineBudget,INITIAL_ROUTINE_LIMITS} from "./routine-budget";
describe("conservative incremental routine budget (no live metering)",()=>{
 const now=Date.parse("2026-12-27T07:30:00Z");
 const good={utcDay:"2026-12-27",account:{reads:30_000,writes:40},routine:{reads:3_000,writes:100},accountLimits:{reads:5_000_000,writes:100_000},routineLimits:INITIAL_ROUTINE_LIMITS,reserve:{reads:100_000,writes:2_000}};
 it("uses only actual reported rows, not query-result length",()=>{
  expect(sumReportedD1Rows([{results:[{x:1}],meta:{rows_read:5000,rows_written:0}},{meta:{rows_read:1,rows_written:3}}])).toEqual({reads:5001,writes:3});
  expect(sumReportedD1Rows([{results:[1]}])).toBeNull();
  expect(sumReportedD1Rows([{meta:{rows_read:-1,rows_written:0}}])).toBeNull();
 });
 it("accepts bounded deltas while failing closed on account-wide or routine budget exhaustion",()=>{
  expect(mayReserveRoutineBudget(good,now,{reads:50,writes:18})).toBe(true);
  expect(mayReserveRoutineBudget({...good,account:null},now,{reads:1,writes:1})).toBe(false);
  expect(mayReserveRoutineBudget({...good,utcDay:"2026-12-26"},now,{reads:1,writes:1})).toBe(false);
  expect(mayReserveRoutineBudget({...good,account:{reads:4_899_999,writes:40}},now,{reads:2,writes:0})).toBe(false);
  expect(mayReserveRoutineBudget({...good,routine:{reads:3_000,writes:1999}},now,{reads:1,writes:2})).toBe(false);
  expect(mayReserveRoutineBudget(good,now,{reads:-1,writes:0})).toBe(false);
 });
});
