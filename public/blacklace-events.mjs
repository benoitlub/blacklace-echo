/** Confirmed editions. December times in Paris use UTC+01:00. */
import {createTimedRegistry, createAnnouncementProvider} from "./timed-event-registry.mjs";

export const carnival = Object.freeze({id:"carnaval-rotas-2026-12-31",startMs:Date.parse("2026-12-31T19:30:00Z"),endMs:Date.parse("2026-12-31T19:35:00Z"),timeLabel:"20h30",label:"Carnaval de Rotas"});

function edition(year, posterBase, parade) {
  const date = year + "-12-31";
  const slots = [
    {id:"feux-" + date + "-22h", startMs:Date.parse(date + "T21:00:00Z"), endMs:Date.parse(date + "T21:01:30Z"), timeLabel:"22h00", label:"Naissance du Feuch"},
    {id:"feux-" + date + "-2359", startMs:Date.parse(date + "T22:59:00Z"), endMs:Date.parse(date + "T23:01:00Z"), timeLabel:"23h59", label:"Passage en " + (year + 1)}
  ];
  const registry = createTimedRegistry({fireworks:slots, carnival:parade ? [parade] : []});
  const announce = createAnnouncementProvider(registry, {
    title:"Les feux du 31", subtitle:"Fête de la naissance du Feuch",
    dayLabel:"31 décembre " + year, venue:"Plage de Max Liberty",
    posterPath:posterBase + ".svg", latePosterPath:posterBase + "-minuit.svg",
    startsMs:Date.parse(year + "-12-25T23:00:00Z"), track:"fireworks", sideTracks:{carnival:"carnival"}
  });
  return {slots:registry.events("fireworks"), announce};
}

const editions = [
  edition(2026, "assets/events/feux-du-31", carnival),
  edition(2027, "assets/events/feux-du-31-2027")
];

export const celebrations = Object.freeze(editions.flatMap(entry => entry.slots));
export const timedEvents = createTimedRegistry({fireworks:celebrations, carnival:[carnival]});
export const activeBlacklaceEvent = (now=Date.now()) => timedEvents.active("fireworks", now);
export const activeCarnivalEvent = (now=Date.now()) => timedEvents.active("carnival", now);
export function getAnnouncement(now=Date.now()) {
  for (const entry of editions) {
    const announcement = entry.announce(now);
    if (announcement) return announcement;
  }
  return null;
}
