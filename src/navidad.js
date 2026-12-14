import { state, found, names, views, render, camera } from "./motor.js";
import { fly, updateCamera } from "./camera.js";
import { loadModels } from "./recursos.js";
import { $, nav, show } from "./interfaz.js";
import { chime, music, ambience, effect } from "./audio.js";
import {
  bindDestinations,
  collect,
  updateInteractions,
} from "./interacciones.js";
import { animateWorld } from "./animaciones.js";

bindDestinations(visit);
const places = ["Plaza central", "Taller", "Calle principal", "Lago"];
function enter() {
  music();
  chime();
  $("intro").hidden = true;
  state.mode = "arrival";
  state.start = state.t;
  fly([-6, 20, 29, 0, 2, 0], 3);
  show(
    "",
    "La magia de esta Navidad necesita volver a despertar…",
    "Explorar el pueblo",
    () => visit(0),
  );
}
function visit(i, afterLetter = false) {
  state.pending = 0;
  ambience(i);
  state.mode = "visit";
  state.place = i;
  state.start = state.t;
  fly(views[i]);
  chime(440 + i * 55);
  nav.hidden = $("status").hidden = false;
  [...nav.children].forEach((b) =>
    b.setAttribute("aria-current", Number(b.dataset.place) === i),
  );
  $("status").textContent = names
    .map((n, j) => (found.has(j + 1) ? "✦ " : "◇ ") + n)
    .join("　");
  if (!i) {
    if (found.size < 3)
      return show(
        places[i],
        "Reúne los tres fragmentos de la estrella en el taller, el buzón y el lago.",
      );
    effect("tree");
    state.mode = "ritual";
    nav.hidden = true;
    show("", "Los tres fragmentos vuelven a la estrella…");
    return;
  }
  // La carta se puede volver a leer incluso después de recoger Esperanza.
  if (i === 2 && afterLetter && !found.has(i)) {
    state.pending = i;
    show(
      places[i],
      "La carta ha encendido una nueva luz.",
      "Recoger Esperanza",
      collect,
    );
    return;
  }
  if (i === 2 && found.has(i)) {
    show(places[i], "✦ Esperanza recuperada", "Volver a leer la carta", () =>
      interact(i),
    );
    return;
  }
  if (found.has(i))
    return show(
      places[i],
      "✦ " + names[i - 1] + " recuperada",
      found.size === 3 ? "Volver a la plaza" : "Seguir explorando",
      () => visit(0),
    );
  show(
    places[i],
    "",
    ["", "Abrir regalo", "Abrir el buzón", "Tocar el hielo"][i],
    () => interact(i),
  );
}
function interact(i) {
  effect(["", "gift", "mail", "ice"][i]);
  state.activated = state.t;
  chime([0, 880, 523, 1046][i], 4);
  if (i !== 2) {
    state.pending = i;
    show(places[i], "", "Recoger " + names[i - 1], collect);
    return;
  }
  state.mode = "mail";
  state.start = state.t;
  show();
  nav.hidden = true;
  fly([3, 2.32, 20.8, 3, 2.25, 17.6], 1.1);
}
// En dos columnas, Calle principal queda a la derecha de Lago.
const menuOrder = [0, 1, 3, 2];
menuOrder.forEach((i) => {
  const b = document.createElement("button");
  b.dataset.place = i;
  b.textContent = places[i];
  b.onclick = () => visit(i);
  nav.append(b);
});
function activate() {
  // El encendido completo da paso al espectáculo sin pedir otro clic.
  state.ready = true;
  ambience(-1);
  state.mode = "final";
  state.start = state.t;
  nav.hidden = $("status").hidden = true;
  show();
  fly([0, 14, 38, 0, 13, 0], 3.6);
  chime(130, 6);
  chime(392, 5);
}
function openGift() {
  effect("gift");
  state.mode = "open";
  state.start = state.t;
  chime(1046, 4);
  show(
    "¡Feliz Navidad!",
    "Que esta estrella ilumine tu camino y te acompañe todo el año.",
    "REPLAY EXPERIENCE",
    () => location.reload(),
  );
}
show("", "", "Entrar al pueblo　 ✦", enter);

function updateStory(age) {
  if (state.mode === "intro")
    camera.position.z = 40 + 7 * Math.exp(-state.t * 0.25);
  if (state.mode === "arrival" && age > 3) {
    state.mode = "arrived";
    fly(views[0], 3);
  }
  if (state.mode === "ritual" && age > 5) return activate();
  if (state.mode === "final" && age > 4) {
    state.mode = "greeting";
    show(
      "Merry Christmas",
      "Que la magia de la Navidad ilumine cada corazón, que nunca falten motivos para sonreír y que la esperanza nos acompañe siempre. ¡FELIZ NAVIDAD!",
    );
  }
  if (state.mode === "greeting" && age > 15.5) {
    state.mode = "gift";
    show("El último regalo", "", "Abrir regalo", openGift);
  }
}

// El reloj de la historia y las partículas se detienen al ocultar la pestaña.
let previous;
function animate(ms) {
  const dt =
    previous === undefined ? 0 : Math.min(0.15, (ms - previous) / 1000);
  previous = ms;
  state.t += dt;
  const age = state.t - state.start;
  updateStory(age);
  updateCamera();
  // Una transición automática puede haber reiniciado el reloj de escena.
  animateWorld(dt, state.t - state.start);
  updateInteractions(state.t - state.start);
  render(dt);
  $("loading").hidden = true;
  requestAnimationFrame(animate);
}
// El mundo procedural está disponible mientras se incorporan las decoraciones.
requestAnimationFrame(animate);
loadModels();
