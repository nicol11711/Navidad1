import * as T from "three";
import {
  state,
  scene,
  renderer,
  camera,
  high,
  sin,
  cos,
  tau,
  ease,
  clamp,
  found,
} from "./motor.js";
import {
  group,
  glow,
  points,
  mesh,
  sky,
  fragments,
  shine,
  magic,
  bulbs,
  warm,
  last,
  prize,
  light,
  present,
  ripple,
  hiddenStar,
  weather,
  houses,
  halo,
} from "./mundo.js";
import { createLights } from "./luces.js";
import { createFireworks } from "./fuegos.js";
import { createGreeting } from "./saludo.js";

import { effect } from "./audio.js";
const fireworks = createFireworks(
  scene,
  camera,
  renderer,
  () => effect("firework"),
  createGreeting(camera, renderer),
);
let celebrationTime = 0;
const updateLights = createLights(scene, renderer, houses, halo);
// Estela celeste, encendido y onda expansiva.
const shooting = group(0, 0, 0);
for (let i = 0; i < 18; i++)
  glow(shooting, -i * 0.23, i * 0.078, 0, 1.35 - i * 0.07, 0xcceaff);
const wave = mesh(
  new T.RingGeometry(0.96, 1, 96),
  new T.MeshBasicMaterial({
    color: 0xffdc76,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  }),
  0,
  0.22,
  0,
  1,
  1,
  1,
);
wave.rotation.x = -Math.PI / 2;
const energy = points(320, (i) => [0, i / 16, 0], 0xffdb74, 0.14);
energy.frustumCulled = false;
const treeLight = new T.PointLight(0xffbd48, 0, 15);
scene.add(treeLight);
export function animateWorld(dt, age) {
  const { mode, t, ready, pending, activated } = state;
  const celebrating = ["final", "greeting", "gift", "open"].includes(mode);
  if (mode === "final" || mode === "greeting") {
    celebrationTime += dt;
    fireworks(celebrationTime, high);
  } else {
    // Separar los destellos del texto de bienvenida en pantallas anchas.
    const intro =
      mode === "intro" ? 1 : mode === "arrival" ? 1 - ease(age / 2) : 0;
    const spread = 1 + intro * clamp(camera.aspect - 0.9) * 0.72;
    // Dejar el cielo despejado mientras los fragmentos encienden la estrella.
    fireworks(mode === "ritual" ? -5 : t, high, true, spread);
  }
  weather(dt, celebrating);
  sky.position.copy(camera.position);
  const ritual = mode === "ritual",
    power = ready ? 1 : ritual ? clamp((age - 3) / 2) : 0;
  updateLights(t, power);
  fragments.forEach((f, i) => {
    f.visible = ritual || pending === i + 1;
    const a = t * 3 + (i * tau) / 3,
      r = 5 * (1 - clamp((age - 2) / 2));
    if (ritual)
      f.position.set(r * sin(a), 2 + 9.7 * clamp(age / 4), r * cos(a));
    else
      f.position.set(
        ...[
          [-14, 2.55, 6],
          [3, 3.15, 17.5],
          [-19, 1, 16],
        ][i],
      );
    f.rotation.y = t;
  });
  shine.scale.setScalar(3 + power * 12 + sin(t * 2) * 0.5);
  magic.color.set(power > 0.1 ? 0xfff198 : 0xb89555);
  bulbs.color.setRGB(
    0.85 + power,
    0.38 + 0.1 * sin(t * 3) + power * 0.6,
    0.06 + power * 0.5,
  );
  warm.color.setRGB(
    1,
    0.68 + 0.3 * (celebrating ? clamp(celebrationTime / 4) : 0),
    0.29,
  );
  const open = mode === "open" ? clamp(age) : 0;
  last.parent.visible = mode === "gift" || mode === "open";
  last.parent.position.set(0, -0.85 + 0.08 * sin(2 * t), -6);
  last.parent.rotation.y = 0.3 * sin(t);
  last.position.y = 1.27 + open * 2;
  last.rotation.z = open * 0.6;
  last.visible = open < 1;
  prize.visible = light.visible = open > 0;
  prize.position.set(0, 0.85 * open, -5.7);
  prize.rotation.y = sin(t);
  light.position.y = prize.position.y;
  sky.material.uniforms.time.value = t;
  const lift = found.has(1)
    ? 1
    : pending === 1
      ? clamp((t - activated) * 1.6)
      : 0;
  present.position.y = 1.27 + lift * 0.64;
  present.position.x = lift * 1.24;
  present.rotation.z = -lift * 0.65;
  ripple.visible = hiddenStar.visible = found.has(3) || pending === 3;
  ripple.scale.setScalar((t * 2) % 5);
  const phase = t % 16;
  shooting.visible = phase < 2;
  shooting.position.set(phase * 38 - 40, 28 - phase * 12, -55);
  wave.visible = mode === "final" && age < 3;
  wave.scale.setScalar(age * 13);
  wave.material.opacity = 1 - clamp(age / 3);

  treeLight.position.set(0, ritual ? 12 - 10 * ease((age - 3) / 2) : 4, 3);
  treeLight.intensity = ritual
    ? 20 + 70 * ease(age / 3)
    : ready
      ? 55
      : 18 + 3 * sin(t);
  energy.visible = ritual || celebrating;
  if (!energy.visible) return;
  const attr = energy.geometry.attributes.position;
  for (let i = 0; i < attr.count; i++) {
    const a = i * 2.4 + t * 2,
      r = ritual ? 5 * (1 - ease(age / 4)) : 5 + (i % 19);
    const h = ritual
      ? 2 + 9.7 * ease(age / 4) + sin(i) * 0.6
      : 24 - ((i * 0.83 + t * 3) % 24);
    attr.setXYZ(i, r * sin(a), h, r * cos(a));
  }
  attr.needsUpdate = true;
}
