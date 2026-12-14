import { $ } from "./interfaz.js";

// Mezclador local. El contexto solo se crea tras un clic voluntario.
export let audio,
  muted = false;
const carol = $("carol");
// Conserva el punto de escucha entre visitas sin iniciar audio automáticamente.
const positionKey = "christmas-village:audio-243s-v3";
let savedAt = 0;
function rememberPosition() {
  if (!carol.readyState || carol.seeking) return;
  savedAt = carol.currentTime;
  try {
    localStorage.setItem(positionKey, String(savedAt));
  } catch {
    // El modo privado puede impedir guardar el progreso.
  }
}
carol.addEventListener(
  "loadedmetadata",
  () => {
    try {
      const position = Number(localStorage.getItem(positionKey));
      if (position > 0 && position < carol.duration)
        carol.currentTime = position;
    } catch {
      // Sin almacenamiento, la mezcla comienza desde el primer tema.
    }
  },
  { once: true },
);
carol.addEventListener("timeupdate", () => {
  if (Math.abs(carol.currentTime - savedAt) >= 5) rememberPosition();
});
carol.addEventListener("pause", rememberPosition);
let master,
  noise,
  wind,
  zone = 0,
  timer;
function available() {
  return audio && !muted && !document.hidden;
}
function tone(f, duration, level, delay = 0, type = "sine", end = f) {
  if (!available()) return;
  const start = audio.currentTime + delay;
  const source = audio.createOscillator(),
    gain = audio.createGain();
  source.type = type;
  source.frequency.setValueAtTime(f, start);
  source.frequency.exponentialRampToValueAtTime(end, start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(
    level,
    start + Math.min(0.035, duration * 0.2),
  );
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(gain).connect(master);
  source.start(start);
  source.stop(start + duration);
}
export function chime(f = 660, length = 2) {
  tone(f, length, 0.065);
  tone(f * 2.01, length * 0.62, 0.016);
}
// Un búfer compartido de ruido filtrado produce viento y sonidos transitorios.
function rustle(hz, level, duration, delay = 0) {
  if (!available()) return;
  const src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain();
  src.buffer = noise;
  src.loop = true;
  filter.type = "bandpass";
  filter.frequency.value = hz;
  const at = audio.currentTime + delay;
  gain.gain.setValueAtTime(level, at);
  src.connect(filter).connect(gain).connect(master);
  src.start(at);
  if (duration) {
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    src.stop(at + duration);
  }
  return gain;
}
// La pista cantada se reproduce por separado de los efectos sintetizados.
// Así también funciona con file:// sin solicitar el MP3 mediante fetch.
function environment() {
  if (!available()) return;
  wind?.gain.setTargetAtTime(
    0.025 + 0.007 * Math.sin(audio.currentTime),
    audio.currentTime,
    0.55,
  );
  if (zone === 1 || zone === 2)
    rustle(1400 + Math.random() * 900, 0.04, 0.09, 0.16);
}

export function ambience(place) {
  zone = place;
}
export function effect(name) {
  switch (name) {
    case "gift":
      rustle(2800, 0.23, 0.55);
      tone(320, 0.45, 0.06, 0, "triangle", 760);
      break;
    case "ice":
      for (let i = 0; i < 4; i++) {
        rustle(3200, 0.17, 0.12, i * 0.07);
        tone(1600, 0.17, 0.027, i * 0.07, "sine", 400);
      }
      break;
    case "mail":
      rustle(2100, 0.18, 0.55);
      rustle(3500, 0.12, 0.52, 0.3);
      break;
    case "tree":
    case "fragment":
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 2, 0.055, i * 0.14));
      break;
    case "firework":
      rustle(180, 0.55, 1, 0.12);
      tone(100, 0.8, 0.09, 0.12, "sine", 36);
      rustle(3700, 0.038, 0.55, 0.25);
      break;
  }
}
function sync() {
  if (!audio) return;
  const active = !muted;
  $("sound").textContent = active ? "♫ Silenciar" : "♫ Activar";
  $("sound").setAttribute("aria-pressed", String(active));
  if (!available()) {
    carol.pause();
    audio.suspend();
    return;
  }
  audio.resume();
  carol.play().catch((error) => {
    if (error.name === "AbortError") return;
    console.warn("No se pudo iniciar la música", error);
    muted = true;
    sync();
  });
}
export function music() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) {
    $("sound").hidden = true;
    return;
  }
  if (!audio) {
    audio = new Context();
    master = audio.createGain();
    master.gain.value = 0.42;
    master.connect(audio.destination);
    carol.volume = 0.6;
    noise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    wind = rustle(320, 0.035, 0);
    timer = setInterval(environment, 650);
  }
  sync();
}
$("sound").onclick = () => {
  if (audio) muted = !muted;
  music();
};
document.addEventListener("visibilitychange", sync);
window.addEventListener("pagehide", (event) => {
  rememberPosition();
  if (!event.persisted) {
    clearInterval(timer);
    carol.pause();
    audio?.close();
  }
});
