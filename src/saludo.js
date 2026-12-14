import { Color, Vector3 } from "three";

// El lienzo solo sirve de plantilla. Cada píxel elegido será una chispa 3D.
function lettering(lines) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const font = "bold 72px Georgia, serif";
  ctx.font = font;
  canvas.width =
    Math.ceil(Math.max(...lines.map((line) => ctx.measureText(line).width))) +
    12;
  canvas.height = lines.length * 80;
  ctx.font = font;
  ctx.textAlign = "center";
  lines.forEach((line, i) => ctx.fillText(line, canvas.width / 2, 64 + i * 80));
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const sparks = [];
  for (let y = 0; y < canvas.height; y += 3) {
    for (let x = 0; x < canvas.width; x += 3) {
      if (pixels[(y * canvas.width + x) * 4 + 3] < 100) continue;
      sparks.push({
        x: x - canvas.width / 2,
        y: canvas.height / 2 - y,
        seed: Math.random() * Math.PI * 2,
      });
    }
  }
  return { sparks, width: canvas.width, height: canvas.height };
}

export function createGreeting(camera, renderer) {
  const wide = lettering(["Feliz Navidad"]);
  const narrow = lettering(["Feliz", "Navidad"]);
  const gold = new Color(0xffb12e);
  const white = new Color(0xffedaf);
  const point = new Vector3();

  // Proyectar el estallido en el cielo sobre el árbol, incluso al girar el móvil.
  return (age, put) => {
    const mask = camera.aspect < 0.95 ? narrow : wide;
    const depth = 41;
    const height = 2 * depth * Math.tan((camera.fov * Math.PI) / 360);
    const scale =
      height *
      Math.min((0.82 * camera.aspect) / mask.width, 0.23 / mask.height);
    const size = Math.max(
      4,
      ((scale * renderer.domElement.clientHeight) / height) * 10,
    );
    const reach = 1 - (1 - Math.min(1, age / 0.92)) ** 4;
    const fall = Math.max(0, age - 3.4);
    camera.updateMatrixWorld();
    for (const { x, y, seed } of mask.sparks) {
      const flicker = Math.sin(age * 6 + seed);
      const drift = fall * fall;
      point
        .set(
          x * scale * reach + drift * Math.cos(seed),
          y * scale * reach + height * 0.255 - drift * (1.8 + Math.sin(seed)),
          -depth + Math.sin(seed) * (0.22 + 3 * (1 - reach) + fall),
        )
        .applyMatrix4(camera.matrixWorld);
      const fade = Math.max(0, 1 - fall * (0.85 + 0.13 * Math.cos(seed)));
      put(
        point.x,
        point.y,
        point.z,
        seed < 1.6 ? white : gold,
        size * (1 + 0.16 * flicker),
        fade * (0.72 + 0.22 * flicker) * reach,
      );
    }
  };
}
