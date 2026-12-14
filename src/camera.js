import { gsap } from "gsap";
import { state, V, camera, look, clamp } from "./motor.js";
camera.position.set(0, 10, 47);
// La misma curva temporal controla la posición y el punto de mirada.
const ease = gsap.parseEase("power2.inOut");
export function fly(view, duration = 2) {
  const [x, y, z, a, b, c] = view;
  state.flight = {
    from: camera.position.clone(),
    to: new V(x, y, z + (camera.aspect < 0.85 ? 4 : 0)),
    eye: look.clone(),
    target: new V(a, b, c),
    time: state.t,
    duration,
  };
}
export function updateCamera() {
  const { flight, t } = state;
  if (flight) {
    const u = clamp((t - flight.time) / flight.duration),
      s = ease(u);
    camera.position.lerpVectors(flight.from, flight.to, s);
    look.lerpVectors(flight.eye, flight.target, s);
    if (u === 1) state.flight = null;
  }
  camera.lookAt(look);
}
