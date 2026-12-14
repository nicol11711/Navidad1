import test from "node:test";
import assert from "node:assert/strict";
import { Scene } from "three";
import { createFireworks } from "../src/fuegos.js";

test("el cielo inicial tiene fuegos silenciosos y el final conserva su sonido", () => {
  const scene = new Scene();
  let bursts = 0;
  const update = createFireworks(
    scene,
    { aspect: 1.5 },
    { getPixelRatio: () => 1 },
    () => bursts++,
  );
  update(1.6, false, true);
  assert.ok(scene.children[0].geometry.drawRange.count > 100);
  assert.equal(bursts, 0);
  update(0.1, true);
  update(1.1, true);
  assert.equal(bursts, 1);
});

test("30 explosiones y un saludo final, sin repetir la secuencia", () => {
  const scene = new Scene();
  let bursts = 0;
  let greeting = false;
  const update = createFireworks(
    scene,
    { aspect: 0.48 },
    { getPixelRatio: () => 1 },
    () => bursts++,
    () => {
      greeting = true;
    },
  );
  const { geometry } = scene.children[0];
  const { position, style } = geometry.attributes;
  assert.equal(geometry.drawRange.count, 0);
  for (let i = 0; i < 220; i++) {
    update(i / 10, i % 2 === 0);
    const count = geometry.drawRange.count;
    assert.ok(count <= position.count);
    if (i === 25) assert.ok(count > 100);
    if (i === 92) assert.equal(bursts, 30);
    if (i === 120) assert.ok(greeting);
    if (i >= 155) assert.equal(count, 0);
    for (let j = 0; j < count; j++) {
      assert.ok(
        Number.isFinite(position.getX(j) + position.getY(j) + position.getZ(j)),
      );
      assert.ok(style.getX(j) > 0 && style.getY(j) >= 0 && style.getY(j) <= 1);
    }
  }
  assert.equal(bursts, 31);
});

test("cada explosión se anuncia una vez a 15, 30 y 60 fps", () => {
  for (const fps of [15, 30, 60]) {
    let bursts = 0;
    const update = createFireworks(
      new Scene(),
      { aspect: 1.6 },
      { getPixelRatio: () => 1 },
      () => bursts++,
    );
    for (let frame = 0; frame <= fps * 11; frame++) update(frame / fps, true);
    assert.equal(bursts, 31);
  }
});
