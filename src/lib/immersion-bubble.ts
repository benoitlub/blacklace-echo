import * as THREE from 'three';

export type BubbleHotspot = { label: string; yaw: number; pitch: number; href: string };
export type BubbleScene = {
  id: string;
  // Three.js cube face order: +X, -X, +Y, -Y, +Z, -Z.
  day?: string[];
  night?: string[];
  hotspots?: BubbleHotspot[];
  initialYaw?: number;
  returnHref: string;
};
export function validFaces(faces: unknown): faces is string[] {
  return Array.isArray(faces) && faces.length === 6 &&
    faces.every(x => typeof x === 'string' && x.length > 0) && new Set(faces).size === 6;
}
export function safeRoute(href: string) {
  return href.length > 0 && href === href.trim() &&
    !/^[a-z][a-z0-9+.-]*:|^\/\/|\\|[\x00-\x1f\x7f]/i.test(href);
}
export async function mountBubble(host: HTMLElement, scene: BubbleScene, night = false) {
  const faces = night ? scene.night : scene.day;
  if (!validFaces(faces)) throw Error('Six faces distinctes sont nécessaires');
  const texture = await new THREE.CubeTextureLoader().loadAsync(faces);
  texture.colorSpace = THREE.SRGBColorSpace;
  const world = new THREE.Scene();
  world.background = texture;
  const camera = new THREE.PerspectiveCamera(70, 1, .1, 100);
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch (error) { texture.dispose(); throw error; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'Panorama interactif, utilisez les flèches pour regarder');
  host.style.position = 'relative';
  host.append(canvas);
  const initialYaw = scene.initialYaw ?? 0;
  let yaw = initialYaw, pitch = 0, pointer: number | null = null, x = 0, y = 0;
  let disposed = false;
  // Manual navigation is the anchor; head motion is an independent relative offset.
  let headYaw = 0, headPitch = 0, headRoll = 0;
  const clamp = () => {
    yaw = ((yaw % 360) + 360) % 360;
    pitch = Math.max(-89.5, Math.min(89.5, pitch));
  };
  const markers = (scene.hotspots ?? []).filter(h => safeRoute(h.href)).map(h => {
    const a = document.createElement('a');
    a.textContent = h.label; a.href = h.href;
    a.style.cssText = 'position:absolute;transform:translate(-50%,-50%);color:white;background:#18251dcc;padding:.5em .8em;border-radius:1em;text-decoration:none';
    host.append(a); return { h, a };
  });
  const direction = (y: number, p: number) => {
    const t = THREE.MathUtils.degToRad(y), v = THREE.MathUtils.degToRad(p);
    return new THREE.Vector3(Math.sin(t) * Math.cos(v), Math.sin(v), -Math.cos(t) * Math.cos(v));
  };
  const render = () => {
    if (disposed) return;
    const actualYaw = ((yaw + headYaw) % 360 + 360) % 360;
    const actualPitch = Math.max(-89.5, Math.min(89.5, pitch + headPitch));
    camera.lookAt(direction(actualYaw, actualPitch));
    camera.rotateZ(THREE.MathUtils.degToRad(headRoll));
    camera.updateMatrixWorld();
    renderer.render(world, camera);
    host.dataset.yaw = String(actualYaw); host.dataset.pitch = String(actualPitch); host.dataset.roll = String(headRoll);
    host.dataset.anchorYaw = String(yaw); host.dataset.anchorPitch = String(pitch);
    for (const { h, a } of markers) {
      const v = direction(h.yaw, h.pitch);
      const front = v.dot(camera.getWorldDirection(new THREE.Vector3())) > 0;
      v.project(camera);
      a.hidden = !front || Math.abs(v.x) > 1 || Math.abs(v.y) > 1;
      a.style.left = (v.x + 1) * 50 + '%';
      a.style.top = (1 - v.y) * 50 + '%';
    }
  };
  const resize = () => {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    camera.aspect = w / h;
    // Keep an inviting horizontal view on narrow phone screens.
    const portraitFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(65 / 2)) / camera.aspect));
    camera.fov = Math.min(120, Math.max(70, portraitFov));
    camera.updateProjectionMatrix(); renderer.setSize(w, h, false); render();
  };
  const down = (e: PointerEvent) => {
    if (pointer !== null || e.button !== 0) return;
    pointer = e.pointerId; x = e.clientX; y = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (pointer !== e.pointerId) return;
    yaw -= (e.clientX - x) * .22; pitch += (e.clientY - y) * .22;
    x = e.clientX; y = e.clientY; clamp(); render();
  };
  const up = (e: PointerEvent) => {
    if (pointer !== e.pointerId) return;
    pointer = null;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
  };
  const key = (e: KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home'].includes(e.key)) return;
    e.preventDefault();
    if (e.key === 'Home') { yaw = initialYaw; pitch = 0; }
    else {
      yaw += e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0;
      pitch += e.key === 'ArrowUp' ? 5 : e.key === 'ArrowDown' ? -5 : 0;
    }
    clamp(); render();
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('lostpointercapture', up);
  canvas.addEventListener('keydown', key);
  const observer = new ResizeObserver(resize);
  observer.observe(host); clamp(); resize();
  return {
    setLook(nextYaw: number, nextPitch: number) {
      if (!Number.isFinite(nextYaw) || !Number.isFinite(nextPitch)) return;
      yaw = nextYaw; pitch = nextPitch; clamp(); render();
    },
    setHeadOffset(nextYaw: number, nextPitch: number, nextRoll = 0) {
      if (![nextYaw,nextPitch,nextRoll].every(Number.isFinite)) return;
      headYaw = Math.max(-90, Math.min(90, nextYaw));
      headPitch = Math.max(-45, Math.min(45, nextPitch));
      headRoll = Math.max(-10, Math.min(10, nextRoll));
      render();
    },
    dispose() {
      if (disposed) return;
      disposed = true; observer.disconnect(); canvas.remove();
      markers.forEach(({ a }) => a.remove()); texture.dispose(); renderer.dispose();
    }
  };
}
