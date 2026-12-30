import test from "node:test";
import assert from "node:assert/strict";
import { Simulation, ready, direction } from "shared";
await ready;
test("paso fijo, diagonal, salto y caída", () => {
  assert.ok(Math.hypot(...Object.values(direction(1, 1))) <= 1);
  for (const fps of [30, 60]) {
    const s = new Simulation(),
      p = s.add("a", 2);
    for (let i = 0; i < fps * 2; i++) s.advance(1 / fps);
    assert.equal(s.tick, 120);
    assert.ok(p.grounded);
    p.input.jump = true;
    s.step();
    assert.ok(!p.input.jump);
    p.input.jump = true;
    s.step();
    assert.ok(p.body.linvel().y < 7.6);
    p.body.setTranslation({ x: 10, y: -6, z: 0 }, true);
    s.step();
    assert.equal(p.respawn, 1);
    s.dispose();
  }
});

test("segundo toque dirige la zambullida y aterrizar la recarga", () => {
  const s = new Simulation(),
    p = s.add("a", 2);
  for (let i = 0; i < 10; i++) s.step();
  for (let n = 0; n < 2; n++) {
    p.input.jump = true;
    s.step();
    assert.ok(p.canDive && !p.diving);
    for (let i = 0; i < 21; i++) s.step();
    p.input.z = -1;
    p.input.jump = true;
    s.step();
    assert.equal(p.body.linvel().z, -10);
    assert.ok(p.diving && p.body.linvel().y > 4);
    p.input.z = 1;
    p.input.jump = true;
    s.step();
    assert.equal(p.body.linvel().z, -10);
    assert.equal(p.jumps, 2 * (n + 1));
    p.input.z = 0;
    for (let i = 0; i < 70 && !p.grounded; i++) s.step();
    assert.ok(p.grounded && !p.diving && !p.canDive);
  }
  s.dispose();
});
