// Arranque independiente de Three.js para equipos sin soporte WebGL.
const entry = document.currentScript.dataset;
const world = document.getElementById("world");
const loading = document.getElementById("loading");
const full = document.getElementById("full");
const root = document.documentElement;
const request = root.requestFullscreen || root.webkitRequestFullscreen;
const exit = document.exitFullscreen || document.webkitExitFullscreen;
if (
  request &&
  exit &&
  (document.fullscreenEnabled || document.webkitFullscreenEnabled)
) {
  full.hidden = false;
  const active = () =>
    document.fullscreenElement || document.webkitFullscreenElement;
  full.onclick = async () => {
    try {
      await (active() ? exit.call(document) : request.call(root));
    } catch {
      full.hidden = true;
    }
  };
  function sync() {
    full.title = active() ? "Salir de pantalla completa" : "Pantalla completa";
    full.setAttribute("aria-label", full.title);
  }
  document.addEventListener("fullscreenchange", sync);
  document.addEventListener("webkitfullscreenchange", sync);
}
document.getElementById("settings").onclick = () =>
  document.getElementById("options").showModal();
document.getElementById("replay").onclick = () => location.reload();

// Postal animada de reserva. La aventura completa necesita aceleración 3D.
function fallback() {
  const card = document.createElement("canvas");
  world.replaceWith(card);
  const ctx = card.getContext("2d");
  loading.hidden = true;
  for (const id of ["sound", "settings", "controls", "status", "marker"])
    document.getElementById(id)?.setAttribute("hidden", "");
  const panel = document.getElementById("panel");
  const text = document.createElement("p");
  text.textContent =
    "¡Feliz Navidad! Activa WebGL para explorar el pueblo en 3D.";
  const retry = document.createElement("button");
  retry.textContent = "Volver a intentar";
  retry.onclick = () => location.reload();
  panel.replaceChildren(text, retry);
  function draw(t) {
    const w = innerWidth,
      h = innerHeight;
    if (card.width !== w || card.height !== h) {
      card.width = w;
      card.height = h;
    }
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "#04091f");
    sky.addColorStop(1, "#386390");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#aecce2";
    ctx.fillRect(0, h * 0.73, w, h * 0.27);
    for (let i = -5; i <= 5; i++) {
      const x = w * 0.5 + i * h * 0.16,
        s = i === 0 ? h * 0.28 : h * (0.12 + 0.07 * Math.abs(Math.sin(i)));
      for (let j = 0; j < 4; j++) {
        const y = 0.73 * h - s + j * s * 0.16,
          r = s * (0.19 + j * 0.055);
        ctx.fillStyle = "#082e3c";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - r, y + s * 0.53);
        ctx.lineTo(x + r, y + s * 0.53);
        ctx.fill();
        ctx.fillStyle = "#ffdc87";
        for (let k = -3; k <= 3; k++)
          ctx.fillRect(x + (r * k) / 4, y + s * 0.46, 3, 3);
      }
    }
    ctx.fillStyle = "#ffe9a1";
    ctx.font = "30px Georgia";
    ctx.textAlign = "center";
    ctx.fillText("★", w / 2, h * 0.46);
    ctx.fillStyle = "white";
    for (let i = 1; i < 180; i++)
      ctx.fillRect((i * 137) % w, (i * 239 + t * 0.035) % h, 2, 2);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
const gl =
  world.getContext("webgl2", { antialias: true }) ||
  world.getContext("webgl", { antialias: true });
if (!gl) fallback();
else {
  const script = document.createElement("script");
  if (entry.module) script.type = "module";
  script.src = entry.entry;
  script.onerror = fallback;
  document.head.append(script);
}
