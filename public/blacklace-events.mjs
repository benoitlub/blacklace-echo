/** Owner-confirmed local calendar. No visitor identity, attendance or inferred event history.
 * 31 December 2026 in Europe/Paris is UTC+01:00. All windows are absolute instants. */
const dayLabel = "31 décembre 2026";
const title = "Les feux du 31";
const venue = "Plage de Max Liberty";
const posterPath = "assets/events/feux-du-31.svg";
const announcementStart = Date.parse("2026-12-25T23:00:00Z");
export const carnival = Object.freeze({id:"carnaval-rotas-2026-12-31",startMs:Date.parse("2026-12-31T19:30:00Z"),endMs:Date.parse("2026-12-31T19:35:00Z"),timeLabel:"20h30",label:"Carnaval de Rotas"});
export function activeCarnivalEvent(now = Date.now()) {
  return Number.isFinite(now)&&now>=carnival.startMs&&now<carnival.endMs?carnival:null;
}
export const celebrations = Object.freeze([
  Object.freeze({id:"feux-2026-12-31-22h",startMs:Date.parse("2026-12-31T21:00:00Z"),endMs:Date.parse("2026-12-31T21:01:30Z"),timeLabel:"22h00",label:"Naissance du Feuch"}),
  Object.freeze({id:"feux-2026-12-31-2359",startMs:Date.parse("2026-12-31T22:59:00Z"),endMs:Date.parse("2026-12-31T23:01:00Z"),timeLabel:"23h59",label:"Passage en 2027"}),
]);
/** A pure clock predicate; neither imports nor calls any simulation or event API. */
export function activeBlacklaceEvent(now = Date.now()) {
  if(!Number.isFinite(now))return null;
  return celebrations.find(event=>now>=event.startMs&&now<event.endMs)??null;
}
export function getAnnouncement(now = Date.now()) {
  if(!Number.isFinite(now)||now<announcementStart)return null;
  const slots=celebrations.filter(event=>now<event.endMs);
  return slots.length?{title,dayLabel,venue,slots,posterPath,...(now<carnival.endMs?{carnival}:{})}:null;
}
