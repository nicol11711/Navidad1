import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { $ } from "./interfaz.js";

export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(46, 1, 0.1, 350);
export const renderer = new T.WebGLRenderer({
  canvas: $("world"),
  antialias: true,
});
export const { sin, cos, PI } = Math,
  tau = 2 * PI,
  V = T.Vector3;
export const clamp = (x) => Math.max(0, Math.min(1, x));
export const state = {
  t: 0,
  mode: "intro",
  place: 0,
  start: 0,
  activated: -100,
  ready: false,
  flight: null,
  pending: 0,
};
export const found = new Set(),
  names = ["Alegría", "Esperanza", "Unión"],
  look = new V(0, 12, 0);
export const views = [
  [0, 7, 24, 0, 5, 0],
  [-14, 3, 12, -14, 2, 5],
  [2, 3, 23, 3, 2, 17],
  [-20, 7, 20, -19, 0, 16],
];
export const ease = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n));
export let high = false;
let composer;
const quality = $("quality");
const supported =
  renderer.extensions.has("EXT_color_buffer_float") ||
  renderer.extensions.has("EXT_color_buffer_half_float");
// Automático reduce el coste si varios segundos de fotogramas son lentos.
const limited =
  innerWidth < 850 ||
  navigator.deviceMemory <= 4 ||
  navigator.hardwareConcurrency <= 4;
let preference = 0,
  frames = 0,
  elapsed = 0,
  scale = 1;
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.fov = 46 + Math.max(0, 0.9 - camera.aspect) * 26;
  camera.updateProjectionMatrix();
  const ratio =
    Math.min(
      devicePixelRatio,
      high ? 1.45 : 1,
      Math.sqrt(2800000 / (innerWidth * innerHeight)),
    ) * scale;
  renderer.setPixelRatio(ratio);
  renderer.setSize(innerWidth, innerHeight);
  composer?.setPixelRatio(ratio);
  composer?.setSize(innerWidth, innerHeight);
}
function releaseBloom() {
  if (!composer) return;
  for (const pass of composer.passes) pass.dispose();
  composer.dispose();
  composer = null;
}
function configure(enabled) {
  high = enabled && supported;
  const name = high ? "Alta" : "Ligera";
  quality.textContent =
    "Calidad · " + (preference === 0 ? "Auto (" + name + ")" : name);
  if (!high) releaseBloom();
  resize();
}
quality.onclick = () => {
  preference = (preference + 1) % (supported ? 3 : 2);
  scale = 1;
  frames = elapsed = 0;
  configure(preference === 2 || (!preference && !limited));
};
configure(!limited);
window.addEventListener("resize", resize);
export function render(dt) {
  if (!preference && dt > 0) {
    frames++;
    elapsed += dt;
    if (elapsed >= 4) {
      if (frames / elapsed < 24) {
        if (high) configure(false);
        else if (scale > 0.76) {
          scale = 0.75;
          resize();
        }
      }
      frames = elapsed = 0;
    }
  }
  const special = ["ritual", "final", "greeting", "gift", "open"].includes(
    state.mode,
  );
  if (high && special) {
    if (!composer) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      composer.addPass(
        new UnrealBloomPass(
          new T.Vector2(innerWidth, innerHeight),
          0.58,
          0.38,
          0.69,
        ),
      );
      composer.addPass(new OutputPass());
    }
    composer.render();
  } else {
    releaseBloom();
    renderer.render(scene, camera);
  }
}
// La geometría compartida se conserva entre destinos y se libera al salir.
window.addEventListener("pagehide", (event) => {
  if (event.persisted) return;
  releaseBloom();
  const resources = new Set();
  scene.traverse((obj) => {
    if (obj.geometry) resources.add(obj.geometry);
    if (obj.isInstancedMesh) resources.add(obj);
    for (const mat of [obj.material].flat()) {
      if (!mat) continue;
      resources.add(mat);
      for (const prop of Object.values(mat))
        if (prop?.isTexture) resources.add(prop);
    }
  });
  resources.forEach((r) => r.dispose());
  renderer.dispose();
});
