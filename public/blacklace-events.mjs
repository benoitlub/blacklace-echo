/** Owner-confirmed local calendar. No visitor identity, attendance or inferred event history.
 * 31 December 2026 in Europe/Paris is UTC+01:00. All windows are absolute instants. */
import {createTimedRegistry,createAnnouncementProvider} from "./timed-event-registry.mjs";
const dayLabel = "31 décembre 2026";
const title = "Les feux du 31";
const venue = "Plage de Max Liberty";
const posterPath = "assets/events/feux-du-31.svg";
const announcementStart = Date.parse("2026-12-25T23:00:00Z");
export const carnival = Object.freeze({id:"carnaval-rotas-2026-12-31",startMs:Date.parse("2026-12-31T19:30:00Z"),endMs:Date.parse("2026-12-31T19:35:00Z"),timeLabel:"20h30",label:"Carnaval de Rotas"});
export const celebrations = Object.freeze([
  Object.freeze({id:"feux-2026-12-31-22h",startMs:Date.parse("2026-12-31T21:00:00Z"),endMs:Date.parse("2026-12-31T21:01:30Z"),timeLabel:"22h00",label:"Naissance du Feuch"}),
  Object.freeze({id:"feux-2026-12-31-2359",startMs:Date.parse("2026-12-31T22:59:00Z"),endMs:Date.parse("2026-12-31T23:01:00Z"),timeLabel:"23h59",label:"Passage en 2027"}),
]);
/** Additional festivals add their own tracks and campaign configs, not dates in renderers. */
export const timedEvents=createTimedRegistry({"fireworks":celebrations,"carnival":[carnival]});
export const activeBlacklaceEvent=(now=Date.now())=>timedEvents.active("fireworks",now);
export const activeCarnivalEvent=(now=Date.now())=>timedEvents.active("carnival",now);
export const getAnnouncement=createAnnouncementProvider(timedEvents,{
  title,subtitle:"Fête de la naissance du Feuch",dayLabel,venue,posterPath,latePosterPath:"assets/events/feux-du-31-minuit.svg",startsMs:announcementStart,track:"fireworks",sideTracks:{carnival:"carnival"},
});
