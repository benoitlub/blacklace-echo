// Blacklace · a drawing tool for a local surface, independent of the scene renderer.
export const MATERIALS = Object.freeze({
  rock: Object.freeze({ label: 'Roche', ink: '#f4a35a', resting: '#c4a386', width: 7, settle: 850, hint: 'Le trait rougeoie avant de se fixer dans la roche.' }),
  sand: Object.freeze({ label: 'Sable', ink: '#614835', resting: '#614835', width: 10, settle: 0, hint: 'Trace dans le sable, puis laisse la vague l’effacer.' }),
  wall: Object.freeze({ label: 'Graffiti', ink: '#e57aff', resting: '#e57aff', width: 13, settle: 0, hint: 'Ajoute une couche de couleur au mur.' }),
});
const SIZE = 1000, MARGIN = 4, MAX_STROKES = 48, MAX_POINTS = 550;
const NS = 'http://www.w3.org/2000/svg';
const limit = (v, min = 0, max = SIZE) => Math.min(max, Math.max(min, v));
const validPoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);

export function createStrokeModel() {
  const strokes = [];
  let active = null;
  const point = p => ({ x: Math.round(limit(p.x) * 10) / 10, y: Math.round(limit(p.y) * 10) / 10 });
  return {
    begin(p) {
      if (active || !validPoint(p) || strokes.length >= MAX_STROKES) return false;
      active = [point(p)]; strokes.push(active); return true;
    },
    append(p) {
      if (!active || !validPoint(p) || active.length >= MAX_POINTS) return false;
      const next = point(p), prev = active.at(-1);
      if (Math.hypot(next.x - prev.x, next.y - prev.y) < MARGIN) return false;
      active.push(next); return true;
    },
    finish() { active = null; },
    cancel() { if (active) strokes.pop(); active = null; },
    undo() { active = null; return strokes.pop() != null; },
    clear() { active = null; strokes.length = 0; },
    get count() { return strokes.length; },
    get paths() {
      return strokes.map(p => 'M' + p.map(v => v.x + ',' + v.y).join('L') +
        (p.length === 1 ? 'h.1' : ''));
    },
  };
}

export function mountSurfaceDrawing({ surface, material, announce = () => {} }) {
  if (!surface || !Object.hasOwn(MATERIALS, material)) throw new TypeError('Surface ou matière inconnue.');
  const style = MATERIALS[material], strokes = createStrokeModel(), ctrl = new AbortController();
  const layer = document.createElementNS(NS, 'g');
  const cursor = document.createElementNS(NS, 'circle');
  const hitArea = document.createElementNS(NS, 'rect');
  hitArea.setAttribute('width', SIZE); hitArea.setAttribute('height', SIZE);
  hitArea.setAttribute('fill', 'transparent');
  hitArea.style.pointerEvents = 'none';
  surface.append(hitArea, layer, cursor);
  cursor.setAttribute('r', '13'); cursor.setAttribute('fill', 'none');
  cursor.setAttribute('stroke', '#fff'); cursor.setAttribute('stroke-width', '4');
  let active = false, pointer = null, keyboard = false, drawing = false, wake = 0;
  let aim = { x: 500, y: 500 };
  const pathNodes = [];
  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function paint() {
    const paths = strokes.paths;
    while (pathNodes.length > paths.length) pathNodes.pop().remove();
    paths.forEach((d, i) => {
      let node = pathNodes[i];
      if (!node) {
        node = document.createElementNS(NS, 'path');
        node.setAttribute('fill', 'none');
        node.setAttribute('stroke-linecap', 'round');
        node.setAttribute('stroke-linejoin', 'round');
        node.setAttribute('stroke-width', style.width);
        node.setAttribute('stroke', style.resting);
        if (style.settle && !reduced()) node.animate([{ stroke: style.ink }, { stroke: style.resting }], style.settle);
        pathNodes.push(node); layer.append(node);
      }
      if (node.getAttribute('d') !== d) node.setAttribute('d', d);
    });
    cursor.setAttribute('visibility', active && keyboard ? 'visible' : 'hidden');
    cursor.setAttribute('cx', aim.x); cursor.setAttribute('cy', aim.y);
  }
  function map(event) {
    const matrix = surface.getScreenCTM();
    if (!matrix) return null;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    return validPoint(p) ? p : null;
  }
  function end() {
    const id = pointer;
    pointer = null; drawing = false; strokes.finish();
    if (id !== null && surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
  }
  const listen = (event, fn) => surface.addEventListener(event, fn, { signal: ctrl.signal });
  listen('pointerdown', event => {
    if (!active || pointer !== null || event.button !== 0 || !event.isPrimary) return;
    const p = map(event);
    if (!p || !strokes.begin(p)) { if (p) announce('Limite atteinte. Annule ou efface un trait.'); return; }
    keyboard = false; drawing = false; pointer = event.pointerId;
    surface.setPointerCapture(pointer);
    event.preventDefault(); event.stopPropagation(); paint();
  });
  listen('pointermove', event => {
    if (!active || event.pointerId !== pointer) return;
    if (strokes.append(map(event))) paint();
    event.stopPropagation();
  });
  listen('pointerup', event => {
    if (event.pointerId === pointer) { strokes.append(map(event)); end(); paint(); }
  });
  for (const event of ['pointercancel', 'lostpointercapture']) {
    listen(event, e => { if (e.pointerId === pointer) { strokes.cancel(); end(); paint(); } });
  }
  listen('keydown', event => {
    if (!active || pointer !== null) return;
    const step = event.shiftKey ? 40 : 14;
    const movement = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key];
    if (!movement && event.key !== ' ') return;
    event.preventDefault(); keyboard = true;
    if (movement) {
      aim = { x: limit(aim.x + movement[0]), y: limit(aim.y + movement[1]) };
      if (drawing) strokes.append(aim);
    } else if (!event.repeat) {
      if (drawing) { strokes.finish(); drawing = false; }
      else { drawing = strokes.begin(aim); if (!drawing) announce('Limite atteinte. Annule ou efface un trait.'); }
    }
    paint();
  });
  paint();
  return {
    setActive(on) {
      active = Boolean(on);
      if (!active) end();
      if (active && wake) { clearTimeout(wake); wake = 0; layer.getAnimations().forEach(a => a.cancel()); strokes.clear(); }
      surface.dataset.drawingActive = String(active);
      hitArea.style.pointerEvents = active ? 'all' : 'none';
      surface.tabIndex = active ? 0 : -1;
      paint();
    },
    undo() { end(); if (strokes.undo()) announce('Dernier trait annulé.'); paint(); },
    clear() { end(); strokes.clear(); announce('Surface effacée.'); paint(); },
    wave() {
      if (material !== 'sand') return false;
      clearTimeout(wake);
      if (reduced() || !strokes.count) { this.clear(); return true; }
      layer.getAnimations().forEach(a => a.cancel());
      layer.animate([{ opacity: 1 }, { opacity: 0 }], 480);
      wake = setTimeout(() => { wake = 0; this.clear(); }, 470);
      return true;
    },
    destroy() { end(); clearTimeout(wake); ctrl.abort(); hitArea.remove(); layer.remove(); cursor.remove(); delete surface.dataset.drawingActive; surface.tabIndex = -1; },
  };
}
