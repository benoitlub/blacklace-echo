import { useEffect, useRef, useState } from "react";
import { useEventAnnouncement, posterUrl, EventPosterDialog } from "./EventPoster";

export default function RotasShopSignal() {
  const [playing, setPlaying] = useState(false);
  const announcement=useEventAnnouncement();
  const [posterOpen,setPosterOpen]=useState(false);
  const video=useRef<HTMLVideoElement>(null);
  const [needsPlay,setNeedsPlay]=useState(false);
  const showPoster=Boolean(announcement&&posterOpen);
  function resumeVideo(){
    const screen=video.current;
    if(!screen)return;
    screen.muted=true;
    void screen.play().then(()=>setNeedsPlay(false)).catch(()=>{if(!screen.hidden)setNeedsPlay(true)});
  }
  useEffect(()=>{
    const screen=video.current;
    if(!screen)return;
    if(showPoster){screen.pause();setNeedsPlay(false)}else resumeVideo();
  },[showPoster]);
  useEffect(()=>{if(!announcement)setPosterOpen(false);},[announcement]);
  return <div className="rv-shop-signal" data-playing={playing}>
    <svg className="rv-shop-circuit" viewBox="0 0 1000 1778" preserveAspectRatio="none" aria-hidden="true">
      <g className="rv-shop-traces">
        <path d="M288 691h-41l-31 34v98l-32 31v117l53 44h36M711 691h38l39 34v99l29 31v118l-52 42h-30M262 556h101l30-30h55m103 0h55l30 30h101" />
        <path d="M287 825h73l21 24h52m134 0h55l22-24h67M194 884v44m616-44v44" />
      </g>
      <g className="rv-shop-nodes">
        <circle cx="448" cy="526" r="4"/><circle cx="551" cy="526" r="4"/><circle cx="273" cy="1015" r="5"/>
        <circle cx="735" cy="1015" r="5"/><circle cx="184" cy="854" r="4"/><circle cx="817" cy="855" r="4"/>
      </g>
    </svg>
    <div className="rv-shop-broadcast" role="region" aria-label="Écran de la boutique">
      <video ref={video} hidden={showPoster} autoPlay muted loop playsInline preload="auto" aria-label="Vidéo de Natasha"
        onPlaying={() => {setPlaying(true);setNeedsPlay(false)}} onWaiting={() => setPlaying(false)}
        onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
        onError={() => setPlaying(false)}
        src={`${import.meta.env.BASE_URL}assets/videos/natasha-live.mp4`} />
      {needsPlay&&!showPoster&&<button className="rv-shop-resume" type="button" onClick={resumeVideo} aria-label="Démarrer la vidéo de Natasha">▶</button>}
      {showPoster&&announcement&&<img className="bl-event-shop-screen-art" src={posterUrl(announcement)} alt="" />}
      <p><i aria-hidden="true" />Natasha · Enregistrement</p>
      {announcement&&<button className="bl-event-shop-toggle" type="button" aria-label={"Voir l’affiche : "+announcement.title} title={announcement.title} onClick={()=>{video.current?.pause();setPosterOpen(true);}}><strong>✦ {announcement.title}</strong><span>Programme du 31 décembre</span></button>}
      {announcement&&posterOpen&&<EventPosterDialog announcement={announcement} onClose={()=>setPosterOpen(false)}/> }
    </div>
  </div>;
}
