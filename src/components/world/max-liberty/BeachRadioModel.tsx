import { useEffect, useRef } from "react";
import { AmbientLight, Box3, DirectionalLight, PerspectiveCamera, Scene, Vector3, WebGLRenderer, type Material, type Mesh, type Object3D } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Rendered by Metaverse Creator. This is the exported GLB only, with no private source.
const radioGlb = "data:model/gltf-binary;base64,Z2xURgIAAAD0EgAAGAwAAEpTT057ImFzc2V0Ijp7InZlcnNpb24iOiIyLjAiLCJnZW5lcmF0b3IiOiJNZXRhdmVyc2UgQ3JlYXRvciAocHJvY2VkdXJhbCkifSwic2NlbmUiOjAsInNjZW5lcyI6W3sibm9kZXMiOlswLDEsMiwzLDQsNSw2LDcsOCw5LDEwLDExLDEyLDEzLDE0LDE1LDE2XX1dLCJub2RlcyI6W3sibmFtZSI6IkNhc2UiLCJ0cmFuc2xhdGlvbiI6WzAsMC4zNCwwXSwic2NhbGUiOlsxLjMyLDAuNjIsMC4zMl0sIm1lc2giOjB9LHsibmFtZSI6IkZhY2VwbGF0ZSIsInRyYW5zbGF0aW9uIjpbMCwwLjM0LDAuMTcxXSwic2NhbGUiOlsxLjIyLDAuNTIsMC4wMzFdLCJtZXNoIjoxfSx7Im5hbWUiOiJTcGVha2VyIiwidHJhbnNsYXRpb24iOlstMC4yOCwwLjM0LDAuMl0sInNjYWxlIjpbMC40LDAuNCwwLjA0N10sIm1lc2giOjN9LHsibmFtZSI6IlNwZWFrZXIgZ3JpbGxlIDEiLCJ0cmFuc2xhdGlvbiI6Wy0wLjI4LDAuMjA1LDAuMjMyXSwic2NhbGUiOlswLjI0LDAuMDEyLDAuMDEyXSwibWVzaCI6MX0seyJuYW1lIjoiU3BlYWtlciBncmlsbGUgMiIsInRyYW5zbGF0aW9uIjpbLTAuMjgsMC4yNSwwLjIzMl0sInNjYWxlIjpbMC4zNCwwLjAxMiwwLjAxMl0sIm1lc2giOjF9LHsibmFtZSI6IlNwZWFrZXIgZ3JpbGxlIDMiLCJ0cmFuc2xhdGlvbiI6Wy0wLjI4LDAuMjk1LDAuMjMyXSwic2NhbGUiOlswLjM0LDAuMDEyLDAuMDEyXSwibWVzaCI6MX0seyJuYW1lIjoiU3BlYWtlciBncmlsbGUgNCIsInRyYW5zbGF0aW9uIjpbLTAuMjgsMC4zMzk5OTk5OTk5OTk5OTk5NywwLjIzMl0sInNjYWxlIjpbMC4zNCwwLjAxMiwwLjAxMl0sIm1lc2giOjF9LHsibmFtZSI6IlNwZWFrZXIgZ3JpbGxlIDUiLCJ0cmFuc2xhdGlvbiI6Wy0wLjI4LDAuMzg1LDAuMjMyXSwic2NhbGUiOlswLjM0LDAuMDEyLDAuMDEyXSwibWVzaCI6MX0seyJuYW1lIjoiU3BlYWtlciBncmlsbGUgNiIsInRyYW5zbGF0aW9uIjpbLTAuMjgsMC40Mjk5OTk5OTk5OTk5OTk5NCwwLjIzMl0sInNjYWxlIjpbMC4zNCwwLjAxMiwwLjAxMl0sIm1lc2giOjF9LHsibmFtZSI6IlNwZWFrZXIgZ3JpbGxlIDciLCJ0cmFuc2xhdGlvbiI6Wy0wLjI4LDAuNDc1LDAuMjMyXSwic2NhbGUiOlswLjI0LDAuMDEyLDAuMDEyXSwibWVzaCI6MX0seyJuYW1lIjoiRk0gZGlhbCIsInRyYW5zbGF0aW9uIjpbMC4yOSwwLjQ3LDAuMjA1XSwic2NhbGUiOlswLjM5LDAuMTE5LDAuMDM4XSwibWVzaCI6Mn0seyJuYW1lIjoiRnJlcXVlbmN5IG5lZWRsZSIsInRyYW5zbGF0aW9uIjpbMC4yNiwwLjQ3LDAuMjNdLCJzY2FsZSI6WzAuMDE0LDAuMDkzLDAuMDE1XSwibWVzaCI6MX0seyJuYW1lIjoiVm9sdW1lIGtub2IiLCJ0cmFuc2xhdGlvbiI6WzAuMTcsMC4yNjcsMC4yMjRdLCJzY2FsZSI6WzAuMTE3LDAuMTE3LDAuMDc3XSwibWVzaCI6M30seyJuYW1lIjoiVHVuaW5nIGtub2IiLCJ0cmFuc2xhdGlvbiI6WzAuNDUsMC4yNjcsMC4yMjRdLCJzY2FsZSI6WzAuMTE3LDAuMTE3LDAuMDc3XSwibWVzaCI6M30seyJuYW1lIjoiQW50ZW5uYSIsInRyYW5zbGF0aW9uIjpbMC40LDAuOTIsLTAuMDc1XSwic2NhbGUiOlswLjAyNywwLjYxLDAuMDI3XSwicm90YXRpb24iOlswLDAsLTAuMjYsMC45NjU2MDg2MTYzNjU4NjQ5XSwibWVzaCI6MX0seyJuYW1lIjoiUnViYmVyIGZvb3QiLCJ0cmFuc2xhdGlvbiI6Wy0wLjQ2LDAuMDMzLDBdLCJzY2FsZSI6WzAuMTUsMC4wNjUsMC4xOF0sIm1lc2giOjF9LHsibmFtZSI6IlJ1YmJlciBmb290IiwidHJhbnNsYXRpb24iOlswLjQ2LDAuMDMzLDBdLCJzY2FsZSI6WzAuMTUsMC4wNjUsMC4xOF0sIm1lc2giOjF9XSwibWVzaGVzIjpbeyJwcmltaXRpdmVzIjpbeyJhdHRyaWJ1dGVzIjp7IlBPU0lUSU9OIjowfSwiaW5kaWNlcyI6MSwibWF0ZXJpYWwiOjB9XX0seyJwcmltaXRpdmVzIjpbeyJhdHRyaWJ1dGVzIjp7IlBPU0lUSU9OIjowfSwiaW5kaWNlcyI6MSwibWF0ZXJpYWwiOjF9XX0seyJwcmltaXRpdmVzIjpbeyJhdHRyaWJ1dGVzIjp7IlBPU0lUSU9OIjowfSwiaW5kaWNlcyI6MSwibWF0ZXJpYWwiOjJ9XX0seyJwcmltaXRpdmVzIjpbeyJhdHRyaWJ1dGVzIjp7IlBPU0lUSU9OIjoyfSwiaW5kaWNlcyI6MywibWF0ZXJpYWwiOjB9XX1dLCJtYXRlcmlhbHMiOlt7InBick1ldGFsbGljUm91Z2huZXNzIjp7ImJhc2VDb2xvckZhY3RvciI6WzAuODUsMC40OSwwLjA3LDFdLCJtZXRhbGxpY0ZhY3RvciI6MCwicm91Z2huZXNzRmFjdG9yIjowLjd9fSx7InBick1ldGFsbGljUm91Z2huZXNzIjp7ImJhc2VDb2xvckZhY3RvciI6WzAuMTIsMC4xNCwwLjE3LDFdLCJtZXRhbGxpY0ZhY3RvciI6MCwicm91Z2huZXNzRmFjdG9yIjowLjd9fSx7InBick1ldGFsbGljUm91Z2huZXNzIjp7ImJhc2VDb2xvckZhY3RvciI6WzAuMTIsMC42NiwwLjU1LDFdLCJtZXRhbGxpY0ZhY3RvciI6MCwicm91Z2huZXNzRmFjdG9yIjowLjQ4fSwiZW1pc3NpdmVGYWN0b3IiOlswLjA0LDAuMzgsMC4yOF19XSwiYnVmZmVycyI6W3siYnl0ZUxlbmd0aCI6MTcyOH1dLCJidWZmZXJWaWV3cyI6W3siYnVmZmVyIjowLCJieXRlT2Zmc2V0IjowLCJieXRlTGVuZ3RoIjo5NiwidGFyZ2V0IjozNDk2Mn0seyJidWZmZXIiOjAsImJ5dGVPZmZzZXQiOjk2LCJieXRlTGVuZ3RoIjo3MiwidGFyZ2V0IjozNDk2M30seyJidWZmZXIiOjAsImJ5dGVPZmZzZXQiOjE2OCwiYnl0ZUxlbmd0aCI6NzkyLCJ0YXJnZXQiOjM0OTYyfSx7ImJ1ZmZlciI6MCwiYnl0ZU9mZnNldCI6OTYwLCJieXRlTGVuZ3RoIjo3NjgsInRhcmdldCI6MzQ5NjN9XSwiYWNjZXNzb3JzIjpbeyJidWZmZXJWaWV3IjowLCJjb21wb25lbnRUeXBlIjo1MTI2LCJjb3VudCI6OCwidHlwZSI6IlZFQzMiLCJtaW4iOlstMC41LC0wLjUsLTAuNV0sIm1heCI6WzAuNSwwLjUsMC41XX0seyJidWZmZXJWaWV3IjoxLCJjb21wb25lbnRUeXBlIjo1MTIzLCJjb3VudCI6MzYsInR5cGUiOiJTQ0FMQVIifSx7ImJ1ZmZlclZpZXciOjIsImNvbXBvbmVudFR5cGUiOjUxMjYsImNvdW50Ijo2NiwidHlwZSI6IlZFQzMiLCJtaW4iOlstMC41LC0wLjUsLTAuNV0sIm1heCI6WzAuNSwwLjUsMC41XX0seyJidWZmZXJWaWV3IjozLCJjb21wb25lbnRUeXBlIjo1MTIzLCJjb3VudCI6Mzg0LCJ0eXBlIjoiU0NBTEFSIn1dfSDABgAAQklOAAAAAL8AAAC/AAAAvwAAAD8AAAC/AAAAvwAAAD8AAAA/AAAAvwAAAL8AAAA/AAAAvwAAAL8AAAC/AAAAPwAAAD8AAAC/AAAAPwAAAD8AAAA/AAAAPwAAAL8AAAA/AAAAPwAAAgABAAAAAwACAAQABQAGAAQABgAHAAAAAQAFAAAABQAEAAMABwAGAAMABgACAAAABAAHAAAABwADAAEAAgAGAAEABgAFAAAAAD8AAAAAAAAAv74U+z7Cxcc9AAAAv16D7D4V70M+AAAAvzHb1D7aOY4+AAAAv/MEtT7zBLU+AAAAv9o5jj4x29Q+AAAAvxXvQz5eg+w+AAAAv8LFxz2+FPs+AAAAvzIxDSQAAAA/AAAAv8LFx72+FPs+AAAAvxXvQ75eg+w+AAAAv9o5jr4x29Q+AAAAv/MEtb7zBLU+AAAAvzHb1L7aOY4+AAAAv16D7L4V70M+AAAAv74U+77Cxcc9AAAAvwAAAL8yMY0kAAAAv74U+77Cxce9AAAAv16D7L4V70O+AAAAvzHb1L7aOY6+AAAAv/MEtb7zBLW+AAAAv9o5jr4x29S+AAAAvxXvQ75eg+y+AAAAv8LFx72+FPu+AAAAv8rJ06QAAAC/AAAAv8LFxz2+FPu+AAAAvxXvQz5eg+y+AAAAv9o5jj4x29S+AAAAv/MEtT7zBLW+AAAAvzHb1D7aOY6+AAAAv16D7D4V70O+AAAAv74U+z7Cxce9AAAAvwAAAD8AAAAAAAAAP74U+z7Cxcc9AAAAP16D7D4V70M+AAAAPzHb1D7aOY4+AAAAP/MEtT7zBLU+AAAAP9o5jj4x29Q+AAAAPxXvQz5eg+w+AAAAP8LFxz2+FPs+AAAAPzIxDSQAAAA/AAAAP8LFx72+FPs+AAAAPxXvQ75eg+w+AAAAP9o5jr4x29Q+AAAAP/MEtb7zBLU+AAAAPzHb1L7aOY4+AAAAP16D7L4V70M+AAAAP74U+77Cxcc9AAAAPwAAAL8yMY0kAAAAP74U+77Cxce9AAAAP16D7L4V70O+AAAAPzHb1L7aOY6+AAAAP/MEtb7zBLW+AAAAP9o5jr4x29S+AAAAPxXvQ75eg+y+AAAAP8LFx72+FPu+AAAAP8rJ06QAAAC/AAAAP8LFxz2+FPu+AAAAPxXvQz5eg+y+AAAAP9o5jj4x29S+AAAAP/MEtT7zBLW+AAAAPzHb1D7aOY6+AAAAP16D7D4V70O+AAAAP74U+z7Cxce9AAAAPwAAAAAAAAAAAAAAvwAAAAAAAAAAAAAAPwAAAQAhAAAAIQAgAEAAAQAAAEEAIAAhAAEAAgAiAAEAIgAhAEAAAgABAEEAIQAiAAIAAwAjAAIAIwAiAEAAAwACAEEAIgAjAAMABAAkAAMAJAAjAEAABAADAEEAIwAkAAQABQAlAAQAJQAkAEAABQAEAEEAJAAlAAUABgAmAAUAJgAlAEAABgAFAEEAJQAmAAYABwAnAAYAJwAmAEAABwAGAEEAJgAnAAcACAAoAAcAKAAnAEAACAAHAEEAJwAoAAgACQApAAgAKQAoAEAACQAIAEEAKAApAAkACgAqAAkAKgApAEAACgAJAEEAKQAqAAoACwArAAoAKwAqAEAACwAKAEEAKgArAAsADAAsAAsALAArAEAADAALAEEAKwAsAAwADQAtAAwALQAsAEAADQAMAEEALAAtAA0ADgAuAA0ALgAtAEAADgANAEEALQAuAA4ADwAvAA4ALwAuAEAADwAOAEEALgAvAA8AEAAwAA8AMAAvAEAAEAAPAEEALwAwABAAEQAxABAAMQAwAEAAEQAQAEEAMAAxABEAEgAyABEAMgAxAEAAEgARAEEAMQAyABIAEwAzABIAMwAyAEAAEwASAEEAMgAzABMAFAA0ABMANAAzAEAAFAATAEEAMwA0ABQAFQA1ABQANQA0AEAAFQAUAEEANAA1ABUAFgA2ABUANgA1AEAAFgAVAEEANQA2ABYAFwA3ABYANwA2AEAAFwAWAEEANgA3ABcAGAA4ABcAOAA3AEAAGAAXAEEANwA4ABgAGQA5ABgAOQA4AEAAGQAYAEEAOAA5ABkAGgA6ABkAOgA5AEAAGgAZAEEAOQA6ABoAGwA7ABoAOwA6AEAAGwAaAEEAOgA7ABsAHAA8ABsAPAA7AEAAHAAbAEEAOwA8ABwAHQA9ABwAPQA8AEAAHQAcAEEAPAA9AB0AHgA+AB0APgA9AEAAHgAdAEEAPQA+AB4AHwA/AB4APwA+AEAAHwAeAEEAPgA/AB8AAAAgAB8AIAA/AEAAAAAfAEEAPwAgAA==";

function disposeModel(object: Object3D) {
  const materials = new Set<Material>();
  object.traverse(node => {
    const mesh = node as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) materials.add(material);
  });
  for (const material of materials) material.dispose();
}

export default function BeachRadioModel() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let renderer: WebGLRenderer;
    try { renderer = new WebGLRenderer({ canvas: target, alpha: true, antialias: true }); } catch { return; }
    let disposed = false, model: Object3D | undefined;
    const scene = new Scene();
    const camera = new PerspectiveCamera(35, 1, .01, 20);
    const light = new DirectionalLight(0xffead5, 3.2);
    light.position.set(1, 2, 2);
    scene.add(light, new AmbientLight(0xe4f6ff, 1.8));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    const draw = () => {
      if (disposed || !model) return;
      const width = Math.max(1, target.clientWidth), height = Math.max(1, target.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    const observer = new ResizeObserver(draw);
    observer.observe(target);
    void new GLTFLoader().loadAsync(radioGlb).then(({ scene: object }) => {
      if (disposed) { disposeModel(object); return; }
      model = object;
      const bounds = new Box3().setFromObject(object);
      const center = bounds.getCenter(new Vector3()), size = bounds.getSize(new Vector3());
      object.position.sub(center);
      scene.add(object);
      const distance = Math.max(size.x, size.y, size.z) * 1.8;
      camera.position.set(distance * .45, distance * .3, distance);
      camera.lookAt(0, 0, 0);
      draw();
      target.dataset.modelReady = "true";
    }).catch(() => { /* Keep the native radio control visible. */ });
    return () => { disposed = true; observer.disconnect(); if (model) disposeModel(model); renderer.dispose(); };
  }, []);
  return <canvas className="max-beach-radio-model" ref={canvas} aria-hidden="true" />;
}
