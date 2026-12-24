/** A voluntary gallery of the real, public island artwork. It is not a travel route:
 * no scene links, visitor counts, camera activation or new audio. */
export const PORT_PRESENTATION = [
  { title: "Porsa Rotas", text: "L'arrivée face au volcan, depuis la mer.", art: "port/port-jour.webp" },
  { title: "La guérite de Marie-Jeanne", text: "On débarque et on rejoint le village à pied.", art: "assets/port/guerite-mj-exterieur-jour.png" },
  { title: "Rotas", text: "Les rues, les commerces et la place du village.", art: "assets/rotas/square.webp" },
  { title: "La baie de Rotas", text: "Une échappée sur la mer entre les maisons blanches.", art: "rotas-cote/bay/master.webp" },
  { title: "Le petit port", text: "Une promenade à hauteur de quai, le regard libre.", art: "assets/petit-port-rotas/provisoire/quai-jour.webp" },
  { title: "Café Birdy", text: "Un moment de calme face à la baie.", art: "cafe-birdy/terrasse.webp" },
  { title: "Max Liberty", text: "Le nouveau comptoir côté plage et sa radio vintage.", art: "assets/rotas/max-liberty/bar-plage.webp" },
  { title: "Le sentier côtier", text: "La mer, les falaises et les chemins à découvrir.", art: "assets/coastal-walk/coast/day/master.webp" },
  { title: "Le chemin des lanternes", text: "Sur les hauteurs, des bifurcations invitent à l'exploration.", art: "assets/coastal-walk/lantern-path/night/master.webp" },
  { title: "La clairière SATOR", text: "L'île change de visage après le coucher du soleil.", art: "assets/coastal-walk/sator/night/master.webp" },
  { title: "Le refuge de Slobodane", text: "Au cœur de la forêt, une véritable entrée dans le décor.", art: "assets/coastal-walk/refuge-seuil/night/master.webp" },
  { title: "Gateway Experience", text: "Un seuil mystérieux, à franchir volontairement.", art: "assets/coastal-walk/gateway-seuil/night/master.webp" },
  { title: "La cascade du Reboot", text: "L'eau se fait entendre depuis son emplacement dans le paysage.", art: "assets/coastal-walk/waterfall/night/master.webp" },
  { title: "Blacklace Island", text: "Le reste t'attend au détour d'un chemin.", art: "port/port-nuit.webp" },
] as const;

export const PRESENTATION_DWELL_MS = 6000;

export function wrapPresentationIndex(index: number) {
  return ((index % PORT_PRESENTATION.length) + PORT_PRESENTATION.length) % PORT_PRESENTATION.length;
}

export function mountPortPresentation(doc: Document, base: URL, reducedMotion: MediaQueryList) {
  const view = doc.querySelector<HTMLDialogElement>('#port-presentation')!;
  const art = doc.querySelector<HTMLImageElement>('#port-presentation-art')!;
  const title = doc.querySelector<HTMLElement>('#port-presentation-title')!;
  const caption = doc.querySelector<HTMLElement>('#port-presentation-caption')!;
  const count = doc.querySelector<HTMLElement>('#port-presentation-count')!;
  const status = doc.querySelector<HTMLElement>('#port-presentation-status')!;
  const close = doc.querySelector<HTMLButtonElement>('#port-presentation-close')!;
  const previous = doc.querySelector<HTMLButtonElement>('#port-presentation-prev')!;
  const next = doc.querySelector<HTMLButtonElement>('#port-presentation-next')!;
  const play = doc.querySelector<HTMLButtonElement>('#port-presentation-play')!;
  const launch = [...doc.querySelectorAll<HTMLButtonElement>('[data-port-presentation-open]')];
  let open = false, running = false, index = 0, ticket = 0, timer: ReturnType<typeof setTimeout> | undefined;
  let trigger: HTMLButtonElement | undefined;
  const clear = () => { if (timer !== undefined) clearTimeout(timer); timer = undefined; };
  function updatePlay() {
    play.textContent = running ? "Pause" : "Lecture";
    play.setAttribute('aria-pressed', String(running));
    // Continuously changing captions do not interrupt a screen reader while playing.
    caption.setAttribute('aria-live', running ? 'off' : 'polite');
  }
  function arm() {
    clear();
    if (open && running && !doc.hidden) timer = setTimeout(() => { void show(index + 1, 1); }, PRESENTATION_DWELL_MS);
  }
  async function show(requested: number, direction = 1) {
    clear();
    const currentTicket = ++ticket;
    for (let attempt = 0; attempt < PORT_PRESENTATION.length; ++attempt) {
      const candidate = wrapPresentationIndex(requested + attempt * direction);
      const frame = PORT_PRESENTATION[candidate];
      const url = new URL(frame.art, base).href;
      const image = new Image();
      image.src = url;
      try { await image.decode(); } catch { if (!open || currentTicket !== ticket) return; continue; }
      if (!open || currentTicket !== ticket) return;
      index = candidate;
      art.src = url;
      art.alt = frame.title;
      title.textContent = frame.title;
      caption.textContent = frame.text;
      count.textContent = (candidate + 1) + " / " + PORT_PRESENTATION.length;
      view.dataset.index = String(candidate);
      status.hidden = true;
      arm();
      return;
    }
    if (currentTicket !== ticket || !open) return;
    status.hidden = false;
    status.textContent = "Les images sont momentanément indisponibles. Tu peux reprendre la visite ou retourner au port.";
    running = false; updatePlay();
  }
  function stop() {
    open = false; running = false; ++ticket; clear(); updatePlay();
    if (view.open) view.close();
    trigger?.focus({ preventScroll: true });
  }
  function begin(button: HTMLButtonElement) {
    if (open) return;
    trigger = button; open = true; running = !reducedMotion.matches;
    index = 0; status.hidden = false; status.textContent = "Chargement de la présentation…";
    updatePlay(); view.showModal(); close.focus();
    void show(0);
  }
  launch.forEach(button => button.addEventListener('click', () => begin(button)));
  close.addEventListener('click', stop);
  previous.addEventListener('click', () => { void show(index - 1, -1); });
  next.addEventListener('click', () => { void show(index + 1); });
  play.addEventListener('click', () => { running = !running; updatePlay(); arm(); });
  view.addEventListener('cancel', e => { e.preventDefault(); stop(); });
  view.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault(); e.stopPropagation(); void show(index + (e.key === 'ArrowRight' ? 1 : -1), e.key === 'ArrowRight' ? 1 : -1);
    }
  });
  // The port's gaze gestures must not capture the presentation controls.
  ['pointerdown','pointermove','pointerup','pointercancel'].forEach(event => view.addEventListener(event, e => e.stopPropagation()));
  doc.addEventListener('visibilitychange', arm);
  doc.defaultView?.addEventListener('pagehide', stop);
}
