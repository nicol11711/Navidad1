import * as T from "three";

// Todas las bombillas y sus halos se dibujan en una sola pasada.
export function createLights(scene, renderer, houses, halo) {
  const positions = [],
    colors = [];
  const palette = [0xffc052, 0xff3459, 0xffe99a, 0x26efa6, 0xffbd52, 0x53bfff];
  function bulb(x, y, z, i) {
    positions.push(x, y, z);
    new T.Color(palette[i % palette.length]).toArray(colors, colors.length);
  }
  // Reflejos difusos agrupados sobre las fachadas y la nieve.
  const pools = [];
  function pool(x, y, z, width, height, floor) {
    const plane = new T.Object3D();
    plane.position.set(x, y, z);
    plane.scale.set(width, height, 1);
    if (floor) plane.rotation.x = -Math.PI / 2;
    plane.updateMatrix();
    pools.push(plane.matrix);
  }
  for (const [x, z] of houses) {
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      bulb(
        x + 6 * u - 3,
        3.88 - 0.45 * Math.sin(u * Math.PI * 2) ** 2,
        z + 2.88,
        i,
      );
    }
    for (const side of [-1, 1]) {
      pool(x + side * 1.85, 2.7, z + 2.53, 3.8, 4, false);
      pool(x + side * 1.85, 0.04, z + 3, 5, 6, true);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      pool(side * (4 + i * 0.29), 0.05, 2 + 4 * i, 6, 6, true);
      if (i === 7) continue;
      for (let k = 0; k < 12; k++) {
        const u = k / 12;
        bulb(
          side * (4 + (i + u) * 0.29),
          3.2 - 0.72 * Math.sin(Math.PI * u),
          2 + 4 * (i + u),
          k,
        );
      }
    }
  }
  const reflections = new T.InstancedMesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      map: halo,
      color: 0xffad45,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
    pools.length,
  );
  pools.forEach((matrix, i) => reflections.setMatrixAt(i, matrix));
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("tint", new T.Float32BufferAttribute(colors, 3));
  const uniforms = { time: { value: 0 }, scale: { value: 1 } };
  const garlands = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `attribute vec3 tint;
      uniform float time, scale;
      varying vec3 hue;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        float pulse=.84+.16*sin(time*2.+dot(position,vec3(1.6,.7,1.3)));
        hue=tint*pulse;
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(scale*pulse/max(1.,-eye.z),6.,96.);
      }`,
      fragmentShader: `varying vec3 hue;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float core=1.-smoothstep(.08,.2,r);
        gl_FragColor=vec4(hue*(1.+core)+.17*core,core+.38*exp(-r*r*6.));
        #include <colorspace_fragment>
      }`,
    }),
  );
  // Dos luces reales iluminan los objetos que pasan bajo las guirnaldas.
  const lamps = [-1, 1].map((side) => {
    const lamp = new T.PointLight(0xffab49, 20, 9);
    lamp.position.set(side * 4.75, 2.85, 13.4);
    return lamp;
  });
  scene.add(garlands, reflections, ...lamps);
  return (t, power) => {
    uniforms.time.value = t;
    uniforms.scale.value = renderer.domElement.height * 1.02;
    reflections.material.opacity = 0.72 + 0.15 * power + 0.06 * Math.sin(t);
    lamps.forEach((lamp, i) => {
      lamp.intensity = 23 + power * 10 + 2 * Math.sin(t * 1.8 + i);
    });
  };
}
