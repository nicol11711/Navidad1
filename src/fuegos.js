import * as T from "three";

// Cada entrada indica tiempo, posición horizontal, altura, profundidad, patrón y color.
const score = [
  [0, 0, 15, -14, "sphere", 0xffbc44],
  [0.4, -12, 15, -15, "spark", 0xffe1a3],
  [0.52, 12, 15, -15, "spark", 0xffe1a3],
  [0.85, -9, 18, -9, "star", 0xff375c],
  [1, 9, 18, -10, "rings", 0x55bfff],
  [1.45, -16, 20, -12, "sphere", 0x69eaff],
  [1.65, 16, 20, -12, "sphere", 0xff6091],
  [2.15, 0, 22, -13, "rain", 0xffbb44],
  [2.42, -8, 16, -8, "spark", 0xff5566],
  [2.58, 8, 16, -8, "spark", 0x88ffce],
  [3, -16, 16, -7, "spark", 0xfffaff],
  [3.25, 15, 17, -9, "spark", 0xff4362],
  [3.55, -19, 23, -16, "star", 0xffcf65],
  [3.7, 19, 23, -16, "star", 0xffcf65],
  [4, -7, 22, -12, "rings", 0xffce63],
  [4.4, 7, 21, -7, "sphere", 0x54bfff],
  [4.8, -17, 18, -10, "sphere", 0xff5577],
  [5.05, 17, 18, -10, "sphere", 0x70ffe4],
  [5.32, -10, 24, -17, "spark", 0x93bcff],
  [5.48, 10, 24, -17, "spark", 0xff87cc],
  [5.6, 0, 19, -6, "star", 0xffdf83],
  // Anillos, lluvia dorada y chispas convergen en una esfera central.
  [6.05, 0, 24, -17, "rings", 0xfff4cf],
  [6.35, -14, 19, -12, "rain", 0xffb940],
  [6.45, 14, 19, -12, "rain", 0xffb940],
  [6.8, 0, 16, -9, "spark", 0xffffff],
  [7.1, -6, 18, -6, "spark", 0xff3344],
  [7.23, 6, 18, -8, "spark", 0x67cdff],
  [7.55, 0, 22, -12, "sphere", 0xffec9b],
  [7.65, -17, 23, -16, "rings", 0xffcd52],
  [7.78, 17, 23, -16, "rings", 0xffcd52],
  [9.3, 0, 22, -3, "greeting", 0xffce64],
];
// Lanzamientos lejanos entre las montañas, espaciados para que se lea el título.
const valley = [
  [0, -18, 19, -24, "sphere", 0xffc454],
  [1.15, 16, 18, -22, "rings", 0x80dfff],
  [4.4, -13, 17, -25, "star", 0xff5679],
  [7.1, 18, 19, -24, "sphere", 0xffd378],
  [8.2, -18, 18, -21, "spark", 0x93eaff],
];
const tau = 2 * Math.PI;
function direction(pattern, i, count) {
  const a = (tau * i) / count,
    c = Math.cos(a),
    s = Math.sin(a),
    random = Math.random;
  if (pattern === "star") {
    // Distribuir los puntos a lo largo de las diez aristas.
    const vertex = (k) =>
      new T.Vector3(
        Math.sin((k * tau) / 10),
        Math.cos((k * tau) / 10),
        0,
      ).multiplyScalar(k % 2 ? 0.43 : 1);
    const k = (i * 10) / count,
      j = Math.floor(k);
    const v = vertex(j).lerp(vertex(j + 1), k - j);
    v.z = random() * 0.2 - 0.1;
    return v;
  }
  if (pattern === "rings") {
    return new T.Vector3(c, s, 0)
      .multiplyScalar(0.54 + 0.24 * (i % 3))
      .applyAxisAngle(new T.Vector3(1, 0, 0), (i % 3) - 0.8);
  }
  if (pattern === "rain")
    return new T.Vector3(c, 0.25 + random() * 0.6, s).multiplyScalar(
      0.45 + 0.55 * random(),
    );
  return new T.Vector3()
    .randomDirection()
    .multiplyScalar(0.38 + 0.62 * random());
}

// Un único buffer dinámico para todas las estelas, destellos y chispas.
export function createFireworks(
  scene,
  camera,
  renderer,
  onBurst = () => {},
  drawGreeting = () => {},
) {
  const capacity = 24000,
    geo = new T.BufferGeometry();
  const attribute = (name, k) => {
    const buffer = new T.BufferAttribute(new Float32Array(capacity * k), k);
    geo.setAttribute(name, buffer.setUsage(T.DynamicDrawUsage));
    return buffer;
  };
  const pos = attribute("position", 3),
    tint = attribute("tint", 3),
    style = attribute("style", 2);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { density: { value: 1 } },
    vertexShader: `attribute vec3 tint; attribute vec2 style; uniform float density;
    varying vec4 light;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(style.x*density*44./max(1.,-eye.z),1.,96.);
      light=vec4(tint,style.y);
    }`,
    fragmentShader: `varying vec4 light;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      float glow=exp(-r*r*6.)*.45+exp(-r*r*55.)*2.;
      gl_FragColor=vec4(light.rgb,light.a*glow);
      #include <colorspace_fragment>
    }`,
  });
  const cloud = new T.Points(geo, material);
  cloud.frustumCulled = false;
  geo.setDrawRange(0, 0);
  scene.add(cloud);
  function buildCue([at, x, y, z, pattern, color]) {
    const count = pattern === "greeting" ? 0 : pattern === "spark" ? 90 : 240;
    const sparks = Array.from({ length: count }, (_, i) => ({
      velocity: direction(pattern, i, count).multiplyScalar(
        pattern === "spark" ? 3 : 6.5,
      ),
      life:
        (pattern === "rain" ? 3 : pattern === "spark" ? 1.1 : 2.1) *
        (0.75 + 0.25 * Math.random()),
      size: 5 + Math.random() * 8,
    }));
    return { at, x, y, z, pattern, color: new T.Color(color), sparks };
  }
  const cues = score.map(buildCue);
  const distant = valley.map(buildCue);
  let used = 0,
    previous = -1;
  function put(x, y, z, color, size, opacity) {
    pos.setXYZ(used, x, y, z);
    tint.setXYZ(used, color.r, color.g, color.b);
    style.setXY(used++, size, opacity);
  }
  return function update(seconds, high, ambient = false, spread = 1) {
    used = 0;
    material.uniforms.density.value = renderer.getPixelRatio();
    const width = Math.min(1, camera.aspect / 0.98);
    for (const cue of ambient ? distant : cues) {
      const { at, y, z, color, sparks, pattern } = cue;
      // Solo se repiten los fuegos ambientales. El final se ejecuta una vez.
      const elapsed = (ambient ? seconds % 11 : seconds) - at,
        x = cue.x * width * spread;
      if (elapsed < 0 || elapsed > (pattern === "greeting" ? 6 : 4)) continue;
      // Ascenso desde el valle. Cada muestra retrasada conserva su posición.
      for (let j = 0; j < 32; j++) {
        const u = elapsed - j * 0.012;
        if (u < 0 || u > 1) continue;
        put(
          x * (0.68 + 0.32 * u),
          2 + (y - 2) * u * (1.5 - 0.5 * u),
          z - 3 + 3 * u,
          color,
          j ? 9 - j * 0.2 : 23,
          1 - j / 32,
        );
      }
      // Usar la misma marca para el destello y el sonido evita perder
      // eventos cuando el fotograma cae justo en el instante de explosión.
      const burstAt = at + 1;
      const age = (ambient ? seconds % 11 : seconds) - burstAt;
      if (age < 0) continue;
      if (!ambient && previous < burstAt) onBurst();
      if (age < 0.28) put(x, y, z, color, 88, 1 - age / 0.28);
      if (pattern === "greeting") {
        drawGreeting(age, put);
        continue;
      }
      for (let i = 0; i < sparks.length; i += high ? 1 : 2) {
        const { velocity: v, life, size } = sparks[i];
        if (age > life) continue;
        const fade = 1 - age / life;
        for (let k = 0; k < (ambient ? 2 : high ? 5 : 2); k++) {
          const u = age - k * 0.028;
          if (u < 0) break;
          const d = (ambient ? 1.08 : 1.45) * (1 - Math.exp(-u * 1.6));
          put(
            x + v.x * d,
            y + v.y * d - (pattern === "rain" ? 2.1 : 1.05) * u * u,
            z + v.z * d,
            color,
            size * (ambient ? 1.35 : 1) * (0.55 + 0.45 * fade),
            fade * (k ? 0.34 / k : 1),
          );
        }
      }
    }
    previous = ambient ? -1 : seconds;
    geo.setDrawRange(0, used);
    for (const a of [pos, tint, style]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, used * a.itemSize);
      a.needsUpdate = true;
    }
  };
}
