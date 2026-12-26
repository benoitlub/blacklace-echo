import { useEffect, useRef, useState } from "react";
import "@/styles/event-poster.css";

type Slot = { id: string; startMs: number; endMs: number; timeLabel: string; label: string };
export type Announcement = { title: string; dayLabel: string; venue: string; slots: Slot[]; posterPath: string; subtitle?: string; relatedEvents?: Slot[]; carnival?: Slot };
type GetAnnouncement = (now?: number) => Announcement | null;

// Data-only event metadata; the renderer never follows external URLs or path traversal.
const localPoster = (path: string) => typeof path === "string" && /^assets\/events\/[\w./-]+\.(?:svg|png|jpg|jpeg|webp)$/i.test(path) && !path.split('/').includes('..');
const related = (announcement:Announcement) => announcement.relatedEvents ?? (announcement.carnival ? [announcement.carnival] : []);

// Public schedule: fail closed if the shared manifest has not been published or is unavailable.
export function useEventAnnouncement(): Announcement | null {
  const [announcement,setAnnouncement] = useState<Announcement|null>(null);
  useEffect(()=>{
    let live=true;
    let get: GetAnnouncement | undefined;
    let timer: ReturnType<typeof setTimeout>;
    function refresh(){
      if(!live||!get)return;
      clearTimeout(timer);
      try {
        const value=get(Date.now());
        if(value && value.slots.length && localPoster(value.posterPath)){
          setAnnouncement(value);
          // Recheck at exact slot expiry (and at most every 15 seconds).
          const next=Math.min(...value.slots.map(slot=>slot.endMs),...related(value).map(slot=>slot.endMs));
          timer=setTimeout(refresh,Math.max(1,Math.min(15000,next-Date.now())));
        }else{
          setAnnouncement(null);
          timer=setTimeout(refresh,15000);
        }
      }catch{setAnnouncement(null);}
    }
    const url=new URL("blacklace-events.mjs",new URL(import.meta.env.BASE_URL,location.origin)).href;
    void import(/* @vite-ignore */ url).then(module=>{
      if(!live||typeof module.getAnnouncement!=="function")return;
      get=module.getAnnouncement;refresh();
    }).catch(()=>{});
    document.addEventListener("visibilitychange",refresh);
    window.addEventListener("focus",refresh);
    return()=>{live=false;clearTimeout(timer);document.removeEventListener("visibilitychange",refresh);window.removeEventListener("focus",refresh);};
  },[]);
  return announcement;
}

export function posterUrl(announcement:Announcement){
  return import.meta.env.BASE_URL+announcement.posterPath;
}

export function EventPosterDialog({announcement,onClose}:{announcement:Announcement;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    dialog.current?.showModal();
    return()=>dialog.current?.close();
  },[]);
  return <dialog ref={dialog} className="bl-event-poster-dialog" aria-label={"Affiche : "+announcement.title}
    onCancel={event=>{event.preventDefault();onClose();}} onClose={onClose}>
    <button className="bl-event-poster-close" type="button" aria-label="Fermer l’affiche" onClick={onClose}>×</button>
    <img src={posterUrl(announcement)} alt="" className="bl-event-poster-art" />
    <div className="bl-event-poster-info">
      <strong>{announcement.title}</strong>
      {announcement.subtitle&&<span>{announcement.subtitle}</span>}
      <span>{announcement.dayLabel} · {announcement.venue}</span>
      {related(announcement).map(slot=><span key={slot.id}>{slot.timeLabel} · {slot.label}</span>)}
      <span>{announcement.slots.map(slot=>slot.timeLabel+" — "+slot.label).join(" · ")} (heure de Paris)</span>
    </div>
  </dialog>;
}
