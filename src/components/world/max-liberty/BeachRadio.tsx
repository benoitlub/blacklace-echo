import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";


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
  const radioShapeId = useId();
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
  // Counter line registered against the 1672×941 owner beach artwork, including its cover crop.
  const scale = Math.max(width / 1672, height / 941);
  const imageWidth = 1672 * scale, imageHeight = 941 * scale;
  const anchorX = (width - imageWidth) / 2 + imageWidth * (.28 + .42 * position);
  const anchorY = (height - imageHeight) * .50 + imageHeight * (.76 - .09 * position);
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
          <svg className="max-beach-radio-art" viewBox="180 310 685 520" aria-hidden="true">
            <defs><clipPath id={radioShapeId}><path clipRule="evenodd" d="M 184 699 L 186 460 Q 186 378 264 372 L 329 370 L 330 351 Q 330 341 352 341 L 385 342 Q 453 313 522 315 Q 604 315 675 350 L 724 352 Q 738 353 738 366 L 738 372 L 761 372 Q 854 375 860 454 L 860 700 Q 858 747 814 774 L 790 789 Q 772 802 738 805 L 737 814 Q 737 824 714 824 L 689 818 L 686 805 L 316 786 L 314 791 Q 291 793 266 787 L 265 773 Q 186 770 184 699 Z M 406 356 L 407 364 L 663 374 L 662 356 Q 596 330 524 330 Q 462 325 406 356 Z" /></clipPath></defs>
            <image href={import.meta.env.BASE_URL+"assets/rotas/max-liberty/radio-vintage.png"} width="1024" height="1024" clipPath={`url(#${radioShapeId})`}/>
          </svg>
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
