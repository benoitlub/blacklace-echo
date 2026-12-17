import {Box3, Color, DirectionalLight, HemisphereLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer} from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {readRotasReceipt, readRotasBytes} from "./rotas-delivery.mjs";

async function open() {
  const stage = document.querySelector("#stage");
  const status = document.querySelector("#status");
  const base = import.meta.env.BASE_URL;
  const abort = new AbortController();
  const stop = () => abort.abort();
  addEventListener("pagehide", stop, {once:true});
  let model;
  let renderer;
  let controls;
  let watch;
  function clean() {
    watch?.disconnect();
    controls?.dispose();
    if (renderer) {
      renderer.domElement.remove();
      renderer.dispose();
    }
    model?.traverse(object => {
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials.filter(Boolean)) {
        for (const entry of Object.values(material)) if (entry?.isTexture) entry.dispose();
        material.dispose();
      }
    });
  }
  try {
    const receipt = await readRotasReceipt(base, abort.signal);
    const bytes = await readRotasBytes(base, receipt, abort.signal);
    model = (await new GLTFLoader().parseAsync(bytes, "")).scene;
    if (abort.signal.aborted) { clean(); return; }
    const bounds = new Box3().setFromObject(model);
    const center = bounds.getCenter(new Vector3());
    const radius = bounds.getSize(new Vector3()).length() / 2;
    if (!Number.isFinite(radius) || radius <= 0) throw new Error("Scene has no visible extent");
    const scene = new Scene();
    scene.background = new Color("#172e35");
    scene.add(model, new HemisphereLight("#fff2df","#497679",2.0));
    const sun = new DirectionalLight("#ffe5bd",2.2);
    sun.position.copy(center).add(new Vector3(1,1.8,1).multiplyScalar(radius));
    scene.add(sun);
    const camera = new PerspectiveCamera(45, 1, radius/1000, radius*30);
    renderer = new WebGLRenderer({antialias:true});
    renderer.setPixelRatio(Math.min(1.65, devicePixelRatio));
    stage.prepend(renderer.domElement);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.minDistance = radius * 0.22;
    controls.maxDistance = radius * 8;
    controls.maxPolarAngle = Math.PI*.48;
    const render = () => renderer.render(scene, camera);
    controls.addEventListener("change", render);
    const resize = () => {
      camera.aspect = Math.max(.25, stage.clientWidth / Math.max(1, stage.clientHeight));
      camera.updateProjectionMatrix();
      renderer.setSize(stage.clientWidth,stage.clientHeight,false);
      render();
    };
    const reset = () => {
      // Frame the authored plaza and fountain, not the broad base disk.
      // Preserve a comfortable horizontal field of view on narrow phones.
      const unit = Math.max(bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z) / 48;
      const scale = Math.max(radius / 100, unit);
      controls.target.set(center.x, bounds.min.y + 2.6 * scale, center.z - 1.6 * scale);
      camera.position.copy(controls.target).add(new Vector3(11, 6.9, 18.6)
        .multiplyScalar(scale * Math.max(1, 1.05 / camera.aspect)));
      controls.update();
      render();
    };
    const spin = angle => {
      const offset = camera.position.clone().sub(controls.target).applyAxisAngle(new Vector3(0,1,0),angle);
      camera.position.copy(controls.target).add(offset);
      controls.update();
    };
    const zoom = factor => {
      const offset = camera.position.clone().sub(controls.target);
      const distance = Math.min(controls.maxDistance, Math.max(controls.minDistance, offset.length()*factor));
      camera.position.copy(controls.target).add(offset.setLength(distance));
      controls.update();
    };
    resize();
    reset();
    watch = new ResizeObserver(resize);watch.observe(stage);
    for (const [id, fn] of Object.entries({left:()=>spin(.24), right:()=>spin(-.24), closer:()=>zoom(.82), farther:()=>zoom(1.22), reset})) {
      const button = document.querySelector("#"+id); button.disabled = false;button.addEventListener("click",fn);
    }
    addEventListener("pagehide", event => { if (!event.persisted) clean(); },{once:true});
    status.textContent = "";
    stage.dataset.sceneReady = "true";
    stage.dataset.receiptSha = receipt.sha256;
  } catch {
    clean();
    if (!abort.signal.aborted) status.textContent = "Le décor 3D n’est pas accessible ici. La promenade d’origine reste disponible.";
  }
}
void open();
