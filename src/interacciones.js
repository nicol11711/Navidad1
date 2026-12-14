import * as T from "three";
import {
  state,
  found,
  camera,
  look,
  views,
  V,
  PI,
  tau,
  ease,
  clamp,
} from "./motor.js";
import {
  group,
  box,
  mesh,
  ball,
  glow,
  topStar,
  present,
  ice,
  mailbox,
  door,
  last,
  fragments,
} from "./mundo.js";
import { fly } from "./camera.js";
import { chime, effect } from "./audio.js";
import { $, panel } from "./interfaz.js";

let visit;
export function bindDestinations(onVisit) {
  visit = onVisit;
}
// Objetos seleccionables y ayudas visuales en pantalla.
const canvas = $("world"),
  ray = new T.Raycaster(),
  cursor = new T.Vector2();
const marker = document.createElement("span");
marker.id = "marker";
document.body.append(marker);
const destinations = [topStar, present.parent, mailbox, ice];
export function collect() {
  if (!state.pending) return;
  effect("fragment");
  found.add(state.pending);
  chime(1320);
  visit(state.place);
}
function activeObject() {
  if (state.mode === "gift") return last.parent;
  if (
    state.mode !== "visit" ||
    state.flight ||
    (found.has(state.place) && state.place !== 2) ||
    (!state.place && !state.ready)
  )
    return null;
  return state.pending
    ? fragments[state.pending - 1]
    : destinations[state.place];
}
function pick(e) {
  const target = activeObject();
  if (!target) return false;
  cursor.set(
    (e.clientX / innerWidth) * 2 - 1,
    1 - (e.clientY / innerHeight) * 2,
  );
  ray.setFromCamera(cursor, camera);
  const bounds = marker.getBoundingClientRect();
  return (
    ray.intersectObject(target, true).length > 0 ||
    (!marker.hidden &&
      Math.hypot(
        e.clientX - bounds.x - bounds.width / 2,
        e.clientY - bounds.y - bounds.height / 2,
      ) < 24)
  );
}

// Órbita limitada para evitar pasar bajo la nieve.
const fingers = new Map();
let drag = false,
  origin,
  span = 0;
function orbit(dx, dy, factor = 1) {
  if (state.mode !== "visit" || state.flight) return;
  const polar = new T.Spherical().setFromVector3(
    camera.position.clone().sub(look),
  );
  polar.theta -= dx * 0.006;
  polar.phi = T.MathUtils.clamp(polar.phi + dy * 0.005, 0.18, 1.54);
  polar.radius = T.MathUtils.clamp(
    polar.radius * factor,
    state.place ? 3 : 14,
    state.place ? 16 : 38,
  );
  camera.position.setFromSpherical(polar).add(look);
}
function distance() {
  const [a, b] = fingers.values();
  return Math.max(1, a.distanceTo(b));
}
canvas.onpointerdown = (e) => {
  if (!["visit", "gift"].includes(state.mode)) return;
  canvas.setPointerCapture(e.pointerId);
  origin = new T.Vector2(e.clientX, e.clientY);
  fingers.set(e.pointerId, origin);
  drag = fingers.size > 1;
  if (drag) span = distance();
};
canvas.onpointermove = (e) => {
  const old = fingers.get(e.pointerId);
  if (!old) {
    const hot = pick(e);
    marker.classList.toggle("hot", hot);
    canvas.style.cursor = hot
      ? "pointer"
      : state.mode === "visit"
        ? "grab"
        : "default";
    return;
  }
  const p = new T.Vector2(e.clientX, e.clientY);
  fingers.set(e.pointerId, p);
  if (fingers.size === 2) {
    const next = distance();
    orbit(0, 0, span / next);
    span = next;
  } else if (p.distanceTo(origin) > 5 || drag) {
    drag = true;
    orbit(p.x - old.x, p.y - old.y);
  }
};
canvas.onpointercancel = (e) => {
  fingers.delete(e.pointerId);
  drag = true;
};
canvas.onpointerup = (e) => {
  if (fingers.delete(e.pointerId) && !drag && pick(e))
    panel.querySelector("button")?.click();
};
canvas.onwheel = (e) => orbit(0, 0, Math.exp(e.deltaY * 0.001));
$("closer").onclick = () => orbit(0, 0, 0.85);
$("farther").onclick = () => orbit(0, 0, 1.18);
$("reset").onclick = () => fly(views[state.place], 0.7);
window.addEventListener("keydown", (e) => {
  if (
    document.querySelector("dialog[open]") ||
    state.mode !== "visit" ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey
  )
    return;
  const moves = {
    ArrowLeft: [-14, 0],
    ArrowRight: [14, 0],
    ArrowUp: [0, -12],
    ArrowDown: [0, 12],
    "+": [0, 0, 0.85],
    "-": [0, 0, 1.18],
  };
  if (Object.hasOwn(moves, e.key)) {
    e.preventDefault();
    orbit(...moves[e.key]);
  }
  if (e.key === "Home") $("reset").click();
});

// Sobre con solapa articulada y papel que emerge antes de la lectura.
const envelope = group(0, 0, 0, mailbox),
  flap = group(0, 0.31, 0.04, envelope);
box(0xffe6ae, 0, 0, 0, 1.04, 0.62, 0.06, envelope);
const triangle = new T.Shape();
triangle.moveTo(-0.52, 0);
triangle.lineTo(0, -0.44);
triangle.lineTo(0.52, 0);
mesh(
  new T.ShapeGeometry(triangle),
  new T.MeshBasicMaterial({ color: 0xffcf86, side: T.DoubleSide }),
  0,
  0,
  0,
  1,
  1,
  1,
  flap,
);
mesh(ball, 0xad1729, 0, -0.32, 0.04, 0.15, 0.15, 0.05, flap);
const paper = box(0xfffbee, 0, 0, -0.04, 0.95, 0.55, 0.02, envelope);
const aura = glow(envelope, 0, 0, -0.1, 2);
$("letter").onclose = () => visit(2, true);
function animateMail(age) {
  const mail = state.mode === "mail" || state.mode === "reading";
  door.rotation.x = mail ? 1.65 * ease((age - 0.6) / 0.7) : 0;
  envelope.visible = mail;
  if (!mail) return;
  const out = ease((age - 1.2) / 1.1),
    turn = ease((age - 2.3) / 1.25);
  envelope.position.set(0, 0.45 * turn, 1.54 * out);
  envelope.rotation.y = tau * turn;
  flap.rotation.x = -PI * ease((age - 3.55) / 0.65);
  paper.position.y = 0.58 * ease((age - 4.2) / 0.65);
  aura.material.opacity = out * 0.6;
  if (age > 4.9 && state.mode === "mail") {
    effect("mail");
    state.mode = "reading";
    chime(784);
    $("letter").showModal();
  }
}
export function updateInteractions(age) {
  animateMail(age);
  const blur = state.flight
    ? Math.sin(
        PI * clamp((state.t - state.flight.time) / state.flight.duration),
      )
    : 0;
  canvas.style.filter = blur > 0.05 ? "blur(" + blur + "px)" : "none";
  $("controls").hidden = state.mode !== "visit";
  const target = activeObject();
  marker.hidden = !target;
  if (target) {
    camera.updateMatrixWorld();
    const center = target.getWorldPosition(new V());
    if (target === present.parent || target === last.parent) center.y += 0.8;
    center.project(camera);
    marker.hidden = Math.abs(center.z) > 1;
    marker.style.left = (center.x + 1) * 50 + "%";
    marker.style.top = (1 - center.y) * 50 + "%";
  }
}
