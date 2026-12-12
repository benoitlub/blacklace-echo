import { lazy, Suspense, useId, useRef } from "react";

const Model = lazy(() => import("./BeachRadioModel"));
const artistId = "6oztN7PuRPBS7pn6HE1AIM";
const artistURL = `https://open.spotify.com/artist/${artistId}`;
const embedURL = `https://open.spotify.com/embed/artist/${artistId}`;

type Props = { open: boolean; onOpen: () => void; onClose: () => void };

export default function BeachRadio({ open, onOpen, onClose }: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const title = useId();
  return <>
    <button ref={trigger} type="button" className="max-beach-radio-control"
      aria-label="Allumer la radio ATY" aria-haspopup="dialog" aria-expanded={open} onClick={onOpen}>
      <span className="max-beach-radio-case" aria-hidden="true">
        <span className="max-beach-radio-symbol">♫</span>
        <Suspense fallback={null}><Model /></Suspense>
      </span>
      <span>Radio · ATY</span>
    </button>
    {open && <dialog className="max-beach-radio-panel" aria-labelledby={title}
      ref={node => { if (node && !node.open) node.showModal(); }}
      onClose={() => { onClose(); trigger.current?.focus(); }}>
      <div className="max-beach-radio-heading">
        <h2 id={title}>Radio · ATY</h2>
        <form method="dialog"><button autoFocus type="submit" aria-label="Fermer la radio">✕</button></form>
      </div>
      <iframe title="Lecteur Spotify · ATY" src={embedURL}
        allow="encrypted-media; fullscreen" referrerPolicy="strict-origin-when-cross-origin"
        width="100%" height="352" />
      <a href={artistURL} data-radio-fallback target="_blank" rel="noopener noreferrer">Ouvrir ATY sur Spotify ↗</a>
    </dialog>}
  </>;
}
