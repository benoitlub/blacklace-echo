import { lazy, Suspense, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

const Model = lazy(() => import("./BeachRadioModel"));
const artistId = "6oztN7PuRPBS7pn6HE1AIM";
const artistURL = `https://open.spotify.com/artist/${artistId}`;
const embedURL = `https://open.spotify.com/embed/artist/${artistId}`;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

type Props = {
  powered: boolean;
  open: boolean;
  controlsHidden: boolean;
  onOpen: () => void;
  onHide: () => void;
  onPower: () => void;
};

export default function BeachRadio({ powered, open, controlsHidden, onOpen, onHide, onPower }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const object = useRef<HTMLButtonElement>(null);
  const gesture = useRef<{ id: number; x: number; from: number; moved: boolean }>();
  const swallowClick = useRef(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [position, setPosition] = useState(.60);
  const panelId = useId();
  const helpId = useId();
  const shown = !controlsHidden && open;

  useLayoutEffect(() => {
    const target = root.current;
    if (!target) return;
    const update = () => setDimensions({ width: target.clientWidth, height: target.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const {width, height} = dimensions;
  // Counter line registered against the 948×1536 beach artwork, including its cover crop.
  const scale = Math.max(width / 948, height / 1536);
  const imageWidth = 948 * scale, imageHeight = 1536 * scale;
  const anchorX = (width - imageWidth) / 2 + imageWidth * (.28 + .42 * position);
  const anchorY = (height - imageHeight) * (width > height ? .73 : .50) + imageHeight * (.669 + .101 * position);
  const margin = Math.min(87, width * .23);
  const style = {
    "--radio-x": width ? `${clamp(anchorX, margin, width - margin)}px` : "54%",
    "--radio-y": height ? `${clamp(anchorY, height * .38, height - 33)}px` : "70%",
  } as CSSProperties;

  function begin(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.stopPropagation();
    swallowClick.current = false;
    gesture.current = { id: event.pointerId, x: event.clientX, from: position, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g || g.id !== event.pointerId) return;
    event.stopPropagation();
    const dx = event.clientX - g.x;
    if (Math.abs(dx) >= 5) g.moved = true;
    if (!g.moved) return;
    swallowClick.current = true;
    setPosition(clamp(g.from + dx / Math.max(100, imageWidth * .42), 0, 1));
  }
  function end(event: PointerEvent<HTMLButtonElement>) {
    if (gesture.current?.id !== event.pointerId) return;
    event.stopPropagation();
    gesture.current = undefined;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function hide() { onHide(); object.current?.focus(); }

  return <div ref={root} className="max-beach-radio-layout" style={style}
    onKeyDown={event => {
      if (shown && event.key === "Escape") { event.stopPropagation(); hide(); }
    }}>
    <div className="max-beach-radio-object" hidden={controlsHidden} data-powered={powered}>
      <span className="max-beach-radio-shadow" aria-hidden="true" />
      <button ref={object} type="button" className="max-beach-radio-control" aria-label="Afficher le lecteur ATY"
        aria-expanded={shown} aria-controls={powered ? panelId : undefined} aria-describedby={helpId}
        onPointerDown={begin} onPointerMove={move} onPointerUp={end} onPointerCancel={end}
        onLostPointerCapture={() => { gesture.current = undefined; }}
        onClick={event => { if (!swallowClick.current || event.detail === 0) onOpen(); swallowClick.current = false; }}
        onKeyDown={event => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault(); event.stopPropagation();
          setPosition(value => clamp(value + (event.key === "ArrowRight" ? .13 : -.13), 0, 1));
        }}>
        <span className="max-beach-radio-case" aria-hidden="true">
          <span className="max-beach-radio-symbol">♫</span>
          <Suspense fallback={null}><Model /></Suspense>
        </span>
        <span className="max-beach-radio-station" aria-hidden="true">ATY</span>
      </button>
      <button type="button" className="max-beach-radio-power" aria-label={powered ? "Éteindre la radio ATY" : "Allumer la radio ATY"}
        title={powered ? "Éteindre" : "Allumer"} aria-pressed={powered} onClick={onPower}>⏻</button>
      <span id={helpId} className="max-beach-radio-sr">Glisse le poste sur le comptoir ou utilise les flèches gauche et droite.</span>
    </div>
    {powered && <section id={panelId} className="max-beach-radio-panel" data-visible={shown}
      aria-label="Radio · ATY" aria-hidden={!shown}>
      <div className="max-beach-radio-heading">
        <a href={artistURL} data-radio-fallback target="_blank" rel="noopener noreferrer">Ouvrir ATY sur Spotify ↗</a>
        <button type="button" aria-label="Ranger le lecteur sans couper la musique" onClick={hide}>⌄</button>
      </div>
      {/* Hidden with CSS, not unmounted: the same Spotify session keeps playing. */}
      <iframe title="Lecteur Spotify · ATY" src={embedURL} allow="encrypted-media; fullscreen"
        referrerPolicy="strict-origin-when-cross-origin" width="100%" height="352" />
    </section>}
  </div>;
}
