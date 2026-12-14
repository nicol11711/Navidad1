import * as T from "three";
import { scene, camera, sin, cos, PI, tau, high, state } from "./motor.js";
let seed = 2026;
function rand() {
  return (seed = (seed * 16807) % 2147483647) / 2147483647;
}
scene.fog = new T.FogExp2(0x244477, 0.012);
scene.add(new T.HemisphereLight(0xc4ddff, 0x375183, 1.25));
const moonlight = new T.DirectionalLight(0xabcfff, 1.6);
moonlight.position.set(10, 18, -7);
scene.add(moonlight);

// Cielo envolvente con cortinas de aurora y luna.
const sky = new T.Mesh(
  new T.SphereGeometry(280, 48, 36),
  new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec3 d;
  void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 d;uniform float time;
  void main(){
    vec3 p=normalize(d);
    float a=atan(p.x,-p.z), h=max(p.y,0.);
    vec3 c=mix(vec3(.015,.032,.115),vec3(.21,.425,.66),exp(-h*10.));
    float wave=.12+.045*sin(a*9.+time*.18)+.03*cos(a*16.-time*.11);
    float b=h-wave;
    c+=vec3(.015,.4,.32)*smoothstep(-.02,.03,b)*exp(-max(b,0.)*14.)*
       (.65+.22*sin(135.*a+time)+.13*cos(310.*a))*(.5-.5*cos(6.*a));
    float r=distance(p,normalize(vec3(.39,.335,-1.)));
    c+=vec3(.86,.89,.82)*(1.-smoothstep(.031,.032,r))+.28*exp(-r*12.);
    gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
    #include <colorspace_fragment>
  }`,
  }),
);
scene.add(sky);
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(0.5, 12, 8),
  cone = new T.ConeGeometry(0.5, 1, 12),
  disk = new T.CylinderGeometry(0.5, 0.5, 1, 48);
const gold = new T.MeshBasicMaterial({ color: 0xffcf67 }),
  warm = new T.MeshBasicMaterial({ color: 0xffdf92, fog: false });
const snow = 0xbad4ef,
  timber = 0x512632,
  pine = 0x084047;
const materials = new Map(),
  batches = new Map();
function group(x, y, z, parent = scene) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function mesh(geo, color, x, y, z, w, h, d, parent = scene, angle = 0) {
  if (!materials.has(color))
    materials.set(
      color,
      color.isMaterial ? color : new T.MeshStandardMaterial({ color }),
    );
  const obj = new T.Mesh(geo, materials.get(color));
  obj.position.set(x, y, z);
  obj.scale.set(w, h, d);
  obj.rotation.z = angle;
  parent.add(obj);
  return obj;
}
const box = (...args) => mesh(cube, ...args);
const fixed = group(0, 0, 0);
// Agrupar las piezas inmóviles reduce las llamadas de dibujo.
function batch() {
  fixed.updateMatrixWorld();
  fixed.traverse((o) => {
    if (!o.isMesh) return;
    const key = o.geometry.id + "-" + o.material.id;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(o);
  });
  for (const list of batches.values()) {
    const m = new T.InstancedMesh(
      list[0].geometry,
      list[0].material,
      list.length,
    );
    list.forEach((o, i) => m.setMatrixAt(i, o.matrixWorld));
    scene.add(m);
  }
  scene.remove(fixed);
  batches.clear();
  fixed.clear();
}
const texture = document.createElement("canvas");
texture.width = texture.height = 128;
const ctx = texture.getContext("2d"),
  gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
["#fff", "#fff6", "#fff1", "#fff0"].forEach((c, i) =>
  gradient.addColorStop([0, 0.12, 0.5, 1][i], c),
);
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 128, 128);
export const halo = new T.CanvasTexture(texture);
function glow(parent, x, y, z, size, color = 0xffa532) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  s.position.set(x, y, z);
  s.scale.setScalar(size);
  parent.add(s);
  return s;
}
function points(count, spread, color, size) {
  const geo = new T.BufferGeometry(),
    data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) data.set(spread(i), 3 * i);
  geo.setAttribute("position", new T.BufferAttribute(data, 3));
  const p = new T.Points(
    geo,
    new T.PointsMaterial({
      size,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(p);
  return p;
}
const stars = points(
  1600,
  () => [rand() * 200 - 100, rand() * 60, -75],
  0xffffff,
  0.18,
);
stars.material.fog = false;
const flakes = points(
  4500,
  () => [rand() * 100 - 50, rand() * 40, rand() * 110 - 45],
  0xffffff,
  0.075,
);
box(0x8caacf, 0, -0.3, 0, 260, 0.6, 260, fixed);
for (let i = 0; i < 46; i++) {
  const x = rand() * 200 - 100,
    h = 11 + rand() * 22,
    z = -65 - rand() * 30;
  mesh(cone, 0x334d72, x, h / 2, z, 44, h, 42, fixed);
  mesh(cone, snow, x, h * 0.85, z, 14, h * 0.32, 14, fixed);
}
// Sombras de contacto agrupadas, sin mapas de sombras en tiempo real.
const shadow = new T.MeshBasicMaterial({
  color: 0x1b3655, transparent: true, opacity: 0.3, depthWrite: false
});
const footprint = new T.CircleGeometry(0.5, 20);
function contact(x, z, width, depth) {
  mesh(footprint, shadow, x, 0.025, z, width, depth, 1, fixed).rotation.x = -PI/2;
}
contact(0, 0, 10, 9);
function fir(x, z, h) {
  if (Math.abs(x) < 25) contact(x, z, h * 0.56, h * 0.48);
  for (let j = 0; j < 5; j++) {
    const w = h * (0.55 - 0.084 * j),
      y = h * (0.27 + 0.14 * j);
    mesh(cone, pine, x, y, z, w, 0.36 * h, w, fixed);
    mesh(cone, snow, x, y + 0.05 * h, z, w * 0.83, 0.31 * h, w * 0.83, fixed);
  }
}
for (let i = 0; i < 380; i++) {
  const z = rand() * 105 - 55;
  fir(
    (i % 2 ? 1 : -1) * (z < -25 ? rand() * 60 : 29 + rand() * 28),
    z,
    4 + rand() * 12,
  );
}
for (const side of [-1, 1])
  for (let z = 19; z < 55; z += 4)
    fir(side * (11 + rand() * 5), z, 6 + rand() * 7);
const smoke = [];
export const houses = [];
function house(x, z, color) {
  houses.push([x, z]);
  contact(x, z, 9, 7.8);
  const g = group(x, 0, z, fixed);
  box(color, 0, 2, 0, 6, 4, 5, g);
  for (let i = 0; i < 14; i++)
    box(color, 0, 4 + i * 0.2, 0, 6 - i * 0.42, 0.22, 5, g);
  for (const s of [-1, 1]) {
    box(timber, s * 1.7, 5.25, 0, 5, 0.38, 6, g, -s * 0.74);
    box(snow, s * 1.7, 5.52, 0, 5.2, 0.32, 6.2, g, -s * 0.74);
    for (let j = 0; j < 11; j++)
      mesh(
        ball,
        gold,
        s * j * 0.34,
        6.71 - j * 0.31,
        3.04,
        0.12,
        0.12,
        0.12,
        g,
      );
    for (const a of [-1, 1]) {
      box(warm, s * 1.85 + a * 0.28, 2, 2.52, 0.48, 1.55, 0.08, g);
      box(warm, s * 3.01, 2, a * 1.25, 0.08, 1.6, 1.12, g);
    }
    box(timber, s * 1.85, 2, 2.6, 1.24, 0.09, 0.1, g);
    box(snow, s * 1.85, 1.14, 2.62, 1.45, 0.16, 0.32, g);
    glow(scene, x + s * 1.85, 2, z + 2.75, 4);
  }
  box(timber, 0, 1.35, 2.54, 1.36, 2.7, 0.14, g);
  mesh(ball, warm, 0, 4.8, 2.56, 1, 1, 0.1, g);
  box(timber, 2, 6, -1, 0.9, 3, 0.9, g);
  smoke.push([x + 2, z - 1]);
}
for (let i = 0; i < 7; i++) {
  house(i * 8 - 24, -21, [timber, 0x265456, 0x873939][i % 3]);
  if (i !== 3) house(i * 8 - 24, -11, [0x974836, timber, 0x214558][i % 3]);
}
house(-14, 2, 0xa02d32);
fir(14, 2, 8);
fir(11, 3, 5);
for (const s of [-1, 1]) {
  for (let i = 0; i < 4; i++)
    house(s * (8 + i * 4), 14 + i * 5, i % 2 ? timber : 0x734835);
  for (let i = 0; i < 8; i++) {
    const x = s * (4 + i * 0.29),
      z = i * 4 + 2;
    box(0x192436, x, 1.45, z, 0.14, 2.9, 0.14, fixed);
    box(warm, x, 3, z, 0.47, 0.72, 0.47, fixed);
    mesh(cone, timber, x, 3.6, z, 0.94, 0.53, 0.94, fixed);
    glow(scene, x, 3, z, 4);
    glow(scene, x, 0.12, z, 3);
  }
  fir(s * 5, -6, 8);
  fir(s * 19, 1, 10);
}
const steam = points(
  smoke.length * 8,
  (i) => [smoke[i >> 3][0], 7.5 + rand() * 4, smoke[i >> 3][1]],
  0xabcaff,
  2,
);
steam.material.map = halo;
steam.material.opacity = 0.15;
// Árbol central y adornos.
const shape = new T.Shape();
for (let i = 0; i < 10; i++) {
  const r = i % 2 ? 0.44 : 1;
  shape.lineTo(r * sin((i * PI) / 5), r * cos((i * PI) / 5));
}
const starGeo = new T.ExtrudeGeometry(shape, {
  depth: 0.12,
  bevelSize: 0.035,
  bevelThickness: 0.05,
});
const magic = new T.MeshBasicMaterial({ color: 0xa57c42 });
const topStar = mesh(starGeo, magic, 0, 11.7, 0, 1, 1, 1);
const shine = glow(scene, 0, 11.7, 0.3, 4);
const bulbs = new T.MeshBasicMaterial({ color: 0xffbf53, fog: false });
box(timber, 0, 1, 0, 1.1, 2, 1.1, fixed);
for (let i = 0; i < 9; i++) {
  const w = 8 - i * 0.78,
    y = 2.45 + i;
  mesh(cone, pine, 0, y, 0, w, 3, w, fixed);
  for (let j = 0; j < 52; j++) {
    const a = (tau * j) / 52,
      r = w * (0.45 + 0.038 * sin(a * 5 + i));
    const x = r * sin(a),
      z = r * cos(a),
      h = y - 1.29 - 0.22 * sin(a * 5 + i);
    const size = j % 4 ? 0.112 : 0.32;
    mesh(
      ball,
      j % 4 ? bulbs : j % 8 ? 0xd51c32 : 0xfabb39,
      x,
      h,
      z,
      size,
      size,
      size,
      fixed,
    );
    if (j % 6 === 0) glow(scene, x, h, z, 1.2);
  }
}
function gift(x, y, z, parent) {
  const g = group(x, y, z, parent);
  box(0xbd1532, 0, 0.6, 0, 1.5, 1.2, 1.5, g);
  box(gold, 0, 0.6, 0, 0.24, 1.22, 1.52, g);
  const lid = group(0, 1.27, 0, g);
  box(0xec2441, 0, 0, 0, 1.66, 0.25, 1.66, lid);
  box(gold, 0, 0, 0, 0.25, 0.27, 1.68, lid);
  for (const s of [-1, 1])
    mesh(
      new T.TorusGeometry(0.27, 0.055, 8, 24),
      gold,
      s * 0.27,
      0.29,
      0,
      1,
      0.62,
      1,
      lid,
      s * 0.5,
    );
  return lid;
}
for (let i = 0; i < 10; i++)
  gift(4 * sin(i * 2), 0, 4 * cos(i * 2), fixed).parent.scale.setScalar(
    0.45 + rand() * 0.5,
  );
const present = gift(-14, 0, 6, scene);
fir(8, -6, 6);
const ice = mesh(
  disk,
  new T.MeshStandardMaterial({ color: 0x48aecd, roughness: 0.16 }),
  -19,
  0.02,
  16,
  13,
  0.14,
  11,
);
const ripple = mesh(
  new T.RingGeometry(0.94, 1, 64),
  warm,
  -19,
  0.13,
  16,
  1,
  1,
  1,
);
ripple.rotation.x = -PI / 2;
const hiddenStar = mesh(starGeo, gold, -19, 0.18, 16, 1, 1, 1);
hiddenStar.rotation.x = -PI / 2;
box(timber, 3, 1, 17, 0.22, 2, 0.22, fixed);
const mailbox = group(3, 2, 17);
for (const s of [-1, 1]) {
  box(0xb51332, s * 0.69, 0, 0, 0.08, 1, 1, mailbox);
  box(0xb51332, 0, s * 0.47, 0, 1.4, 0.07, 1, mailbox);
}
box(timber, 0, 0, -0.48, 1.4, 1, 0.06, mailbox);
const door = group(0, -0.5, 0.51, mailbox);
box(0xe52032, 0, 0.5, 0, 1.45, 1, 0.06, door);
box(gold, 0, 0.62, 0.04, 1, 0.12, 0.05, door);
batch();

const fragments = [0, 1, 2].map(() =>
  mesh(starGeo, gold, 0, 0, 0, 0.46, 0.46, 0.46),
);
const last = gift(0, 0, 0, scene);
scene.add(camera);
camera.add(last.parent);
const prize = mesh(starGeo, gold, 0, 0, 0, 0.45, 0.45, 0.45, camera);
const light = glow(camera, 0, 0, -5, 3);
export {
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
  group,
  glow,
  mesh,
  box,
  ball,
  gold,
  points,
  topStar,
  ice,
  mailbox,
  door,
};
export function weather(dt, celebrating) {
  const { t } = state;
  flakes.geometry.setDrawRange(0, high ? 4500 : 2000);
  for (const cloud of [steam, flakes]) {
    const attr = cloud.geometry.attributes.position;
    const visibleCount = Math.min(attr.count, cloud.geometry.drawRange.count);
    for (let i = 0; i < visibleCount; i++) {
      if (cloud === steam) {
        const h = (t * 0.8 + i * 0.51) % 4;
        attr.setXYZ(i, smoke[i >> 3][0] + h * 0.38, 7.5 + h, smoke[i >> 3][1]);
      } else {
        const h =
          attr.getY(i) - dt * (1 + (i % 5) * 0.35) * (celebrating ? 2 : 1);
        attr.setY(i, h < 0 ? 40 : h);
      }
    }
    attr.needsUpdate = true;
  }
  flakes.position.x = sin(t * 0.6) * 1.4;
}
