/** Incremental routine-only accounting; never substitutes for account-wide D1 limits.
 * No database access, no purchase, no scheduler or live feature flag. */
export type RowCost={reads:number;writes:number};
export type D1DailyBudget={
 utcDay:string; account:RowCost|null; routine:RowCost|null;
 accountLimits:RowCost; routineLimits:RowCost; reserve:RowCost;
};
const valid=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0;
const validCost=(x:RowCost|null|undefined):x is RowCost=>!!x&&valid(x.reads)&&valid(x.writes);
export const INITIAL_ROUTINE_LIMITS:RowCost={reads:50_000,writes:2_000};
/** Require genuine D1 result metadata for every measured statement; no count of returned results. */
export function sumReportedD1Rows(results:readonly unknown[]):RowCost|null{
 let reads=0,writes=0;
 for(const result of results){
   const meta=(result as {meta?:{rows_read?:unknown;rows_written?:unknown}}|null)?.meta;
   if(!valid(meta?.rows_read)||!valid(meta?.rows_written))return null;
   reads+=meta.rows_read;writes+=meta.rows_written;
 }
 return valid(reads)&&valid(writes)?{reads,writes}:null;
}
/** Fails closed if account measures are missing, stale or not sufficient. Reserve separately
 * for other workloads. Projected cost is an upper bound made by the caller, not billing. */
export function mayReserveRoutineBudget(budget:D1DailyBudget|null,now:number,projected:RowCost):boolean{
 if(!budget||!Number.isFinite(now)||!validCost(projected)||!validCost(budget.account)||
    !validCost(budget.routine)||!validCost(budget.accountLimits)||!validCost(budget.routineLimits)||!validCost(budget.reserve))return false;
 const date=new Date(now);
 if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==budget.utcDay)return false;
 return budget.account.reads+projected.reads+budget.reserve.reads<=budget.accountLimits.reads&&
  budget.account.writes+projected.writes+budget.reserve.writes<=budget.accountLimits.writes&&
  budget.routine.reads+projected.reads<=budget.routineLimits.reads&&
  budget.routine.writes+projected.writes<=budget.routineLimits.writes;
}
