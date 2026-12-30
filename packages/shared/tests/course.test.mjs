import {
  Simulation,
  ready,
  barrierX,
  steer,
  circuits,
  crushers,
  gridColumns,
  layouts,
  gridX,
  finalBoard,
  rowAt,
  rowZ,
  zaps,
  zapPhase,
  zapOn,
  toyHit,
  rollers,
  rollerX,
  spinners,
  crusherOpen,
  crusherAutopilot,
  stunTicks,
  ballPose,
  tracksByMap,
  trackInput,
  obstacleAt,
} from "shared";
import test from "node:test";
import R from "@dimforge/rapier3d-compat";
import assert from "node:assert/strict";
await ready;
function follow(s, p) {
  const { x, z } = p.body.translation();
  const a = steer(s.mapId, x, z, p.grounded);
  if (a) Object.assign(p.input, a);
  return !!a;
}
test("hielo conserva impulso y admite solo un segundo salto", () => {
  const s = new Simulation("hielo"),
    p = s.add("p", 0);
  p.body.setTranslation({ x: 1, y: 2.81, z: -19 }, true);
  for (let i = 0; i < 10; i++) s.step();
  p.input.z = -1;
  for (let i = 0; i < 20; i++) s.step();
  p.input.z = 0;
  s.step();
  assert.ok(p.body.linvel().z < -3);
  for (let i = 0; i < 8; i++) {
    p.input.jump = true;
    s.step();
  }
  assert.equal(p.jumps, 2);
  assert.ok(p.diving);
  s.dispose();
});
test("Marea · el tablón avisa, pierde soporte y regresa", () => {
  const s = new Simulation("coral"),
    p = s.add("p", 0);
  const stand = () => p.body.setTranslation({ x: 0, y: 2.81, z: -42.5 }, true);
  stand();
  for (let i = 0; i < 20; i++) s.step();
  assert.ok(s.drops.has("tileport3") && p.grounded);
  for (let i = 0; i < 100; i++) s.step();
  assert.equal(p.respawn, 1);
  for (let i = 0; i < 120; i++) s.step();
  assert.equal(s.drops.size, 0);
  stand();
  for (let i = 0; i < 15; i++) s.step();
  assert.ok(p.grounded);
  s.dispose();
});

for (const [id, track] of Object.entries(tracksByMap))
  test(id + " · los 32 corredores llegan a la meta", () => {
    const s = new Simulation(id);
    const players = Array.from({ length: 32 }, (_, i) => {
      const p = s.add(String(i), i);
      p.body.collider(0).setCollisionGroups(0x00010003);
      return p;
    });
    for (let t = 0; t < 5400 && !players.every((p) => p.finish); t++) {
      for (const p of players) {
        if (p.finish) p.body.setEnabled(false);
        else if (t % 5 === p.slot % 5)
          Object.assign(
            p.input,
            trackInput(track, p.body.translation(), p.grounded, s.tick, p.body.linvel()),
          );
      }
      s.step();
    }
    assert.deepEqual(
      players.filter((p) => !p.finish).map((p) => [p.slot, p.body.translation()]),
      [],
    );
    s.dispose();
  });

for (const [id, track] of Object.entries(tracksByMap))
  test(id + " · cada punto de retorno tiene suelo y queda libre de trampas", () => {
    const checkpoints = track.blocks.filter((b) => b.id.startsWith("checkpoint"));
    assert.ok(checkpoints.length >= 2);
    const walls = track.blocks.filter((b) => b.id.startsWith("wall"));
    for (const block of checkpoints) {
      const s = new Simulation(id),
        p = s.add("p", 0);
      for (let slot = 0; slot < 32; slot++) {
        p.slot = slot;
        p.body.setTranslation(
          { x: block.center[0], y: 2.81, z: block.center[2] },
          true,
        );
        p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        p.stunUntil = p.lockedUntil = 0;
        // Contacto directo con la plaza, aunque un muro ocupe su centro.
        p.returnPoint = undefined;
        const half = block.size[2] / 2;
        for (const x of [-4, 4, 0]) {
          p.body.setTranslation(
            { x: block.center[0] + x, y: 2.81, z: block.center[2] + half - 0.5 },
            true,
          );
          s.step();
          if (p.returnPoint) break;
        }
        const back = p.returnPoint;
        assert.ok(back, block.id);
        for (const w of walls)
          assert.ok(
            Math.abs(back.x - w.center[0]) > w.size[0] / 2 + 0.35 ||
              Math.abs(back.z - w.center[2]) > w.size[2] / 2 + 0.35,
            [block.id, w.id, slot].join(),
          );
        assert.ok(Math.abs(back.x - block.center[0]) < block.size[0] / 2);
        assert.ok(Math.abs(back.z - block.center[2]) < half);
        for (const h of track.obstacles)
          for (let tick = 0; tick < h.period; tick++) {
            const at = obstacleAt(h, tick);
            const reach = h.kind === "rotor" ? h.size[0] / 2 : h.size[2] / 2;
            assert.ok(
              Math.abs(at.z - back.z) > reach + 0.35 ||
                Math.abs(at.x - back.x) > h.size[0] / 2 + 0.35,
              [block.id, h.kind, h.z, slot].join(),
            );
          }
      }
      const back = { ...p.returnPoint };
      p.body.setTranslation({ x: 0, y: -6, z: back.z - 9 }, true);
      s.step();
      assert.ok(Math.abs(p.body.translation().z - back.z) < 0.01);
      for (let i = 0; i < 20; i++) s.step();
      assert.ok(p.grounded && p.respawn === 1, block.id);
      s.dispose();
    }
  });

test("Pistas · el golpe empuja atrás y la cinta acelera", () => {
  const s = new Simulation("pasarela"),
    p = s.add("p", 0);
  const hammer = tracksByMap.pasarela.obstacles.find((h) => h.kind === "gate");
  const at = obstacleAt(hammer, s.tick + 1);
  p.body.setTranslation({ x: at.x, y: 2.81, z: at.z }, true);
  s.step();
  s.step();
  assert.ok(p.stunUntil > s.tick && p.body.linvel().z > 3);
  p.body.setTranslation({ x: -3.5, y: 2.81, z: -87 }, true);
  p.stunUntil = p.lockedUntil = 0;
  p.input.z = -1;
  for (let i = 0; i < 25; i++) s.step();
  assert.ok(p.body.linvel().z < -9, JSON.stringify([p.body.translation(), p.body.linvel(), p.boosted]));
  s.dispose();
});

for (const map of ["fuga"])
  test(map + " · 32 corredores, rojo inmediato y ruta verde permanente", () => {
    const s = new Simulation(map);
    const players = Array.from({ length: 32 }, (_, i) => s.add(String(i), i));
    assert.equal(
      new Set(players.map((p) => JSON.stringify(p.body.translation()))).size,
      32,
    );
    for (let i = 0; i < 15; i++) s.step();
    assert.ok(players.every((p) => p.grounded));
    let last;
    const rows = 42;
    const cols = gridColumns[map];
    for (let row = 0; row < rows; row++) {
      players.forEach((p, i) => {
        p.body.setTranslation(
          { x: gridX(map, i % cols), y: 2.81, z: -25.5 - row * 3 },
          true,
        );
        p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      });
      s.step();
      const safe = Array.from({ length: cols }, (_, i) => i).filter(
        (i) => s.drops.get("tileGrid" + (row * cols + i)) === 0,
      );
      assert.equal(safe.length, 3);
      if (last) assert.ok(last.some((i) => safe.includes(i)));
      last = safe;
      players.forEach((p, i) => {
        assert.equal(p.grounded, safe.includes(i % cols));
        if (!p.grounded) assert.ok(p.body.linvel().y <= -10);
      });
      for (let j = 0; j < 45; j++) s.step();
      // Una trampa puede tener a alguien en el aire tras aturdirlo.
      assert.ok(players.every((p) => p.grounded || p.stunUntil > s.tick));
    }
    for (let i = 0; i < 215; i++) s.step();
    assert.equal(s.drops.size, rows * cols);
    assert.equal(
      [...s.drops.values()].filter((t) => t === 0).length,
      rows * 3,
    );
    s.dispose();
  });
test("32 jugadores recorren Estampida hasta la meta tras las curvas", () => {
  const s = new Simulation("fuga");
  const players = Array.from({ length: 32 }, (_, i) => s.add(String(i), i));
  // Seguir el centro de cada curva.
  for (let i = 0; i < 10000 && !players.every((p) => p.finish); i++) {
    for (const p of players) {
      const { x, z } = p.body.translation();
      const last = z < finalBoard.z + 4 && z > finalBoard.z - 42;
      const row = last
        ? Math.max(42, rowAt("fuga", z))
        : Math.min(41, Math.max(0, Math.floor((-z - 24) / 3)));
      const first = Array.from({ length: 16 }, (_, j) => j).find((j) =>
        s.safe.has("tileGrid" + (row * 16 + j)),
      );
      if (p.finish) {
        p.input.x = p.input.z = 0;
        continue;
      }
      const gate = crusherAutopilot(x, z, s.tick);
      if (gate) {
        Object.assign(p.input, gate);
        continue;
      }
      if (last) {
        const dx = gridX("fuga", first + 1) - x;
        p.input.x = Math.abs(dx) > 0.1 ? Math.sign(dx) : 0;
        p.input.z = z > finalBoard.z && Math.abs(dx) > 0.4 ? 0 : -1;
        p.input.jump = false;
        continue;
      }
      if (follow(s, p)) continue;
      const target = z > -19 ? 0 : z < -150 ? 1 : gridX("fuga", first + 1);
      const dx = target - x;
      p.input.x = Math.abs(dx) > 0.1 ? Math.sign(dx) : 0;
      p.input.z =
        ((z < -150 && z > -155) || (z < -19 && z > -23)) && Math.abs(dx) > 0.4
          ? 0
          : -1;
      p.input.jump = z < -157 && z > -158 && p.grounded;
    }
    s.step();
  }
  for (const p of players)
    assert.ok(
      p.finish && !p.respawn,
      JSON.stringify([p.slot, p.respawn, p.body.translation()]),
    );
  s.dispose();
});

for (const map of ["fuga"])
  test(map + " · cruzar desde verde al borde de un hueco ya abierto", () => {
    const s = new Simulation(map);
    const green = (i) => s.safe.has("tileGrid" + i);
    let i = 0;
    while (green(i) === green(i + 1)) i++;
    const dir = green(i) ? 1 : -1;
    const edge = (i + 1 - gridColumns[map] / 2) * 3;
    const p = s.add("runner", 0);
    for (let pass = 1; pass <= 2; pass++) {
      p.body.setTranslation({ x: edge - dir * 0.15, y: 2.8, z: -25.5 }, true);
      p.input.x = dir;
      s.step();
      assert.ok(p.grounded);
      // Con medio pie en la casilla buena aún hay apoyo; más allá, se cae.
      for (let j = 0; j < 8 && !p.falling; j++) s.step();
      assert.ok(p.falling, "pasada " + pass);
      assert.ok((p.body.translation().x - edge) * dir > 0.3);
      p.input.x = 0;
      for (let j = 0; j < 8; j++) s.step();
      assert.ok(p.body.translation().y < 1.5);
      for (let j = 0; j < 40; j++) s.step();
      assert.equal(p.respawn, pass);
    }
    s.dispose();
  });

test("Estampida · desvíos obligatorios y retorno a la décima fila", () => {
  const s = new Simulation("fuga");
  for (let start = 0; start <= 32; start++) {
    for (let lane = 0; lane < 16; lane++) {
      const straight = Array.from({ length: 10 }, (_, i) =>
        s.safe.has("tileGrid" + ((start + i) * 16 + lane)),
      );
      assert.ok(straight.includes(false));
    }
  }
  const p = s.add("runner", 0);
  const x = gridX("fuga", s.crossing(9)[0]);
  p.body.setTranslation({ x, y: 2.81, z: -52.5 }, true);
  s.step();
  p.body.setTranslation({ x: 15, y: -6, z: -61 }, true);
  s.step();
  assert.equal(p.respawn, 1);
  assert.equal(p.body.translation().z, -52.5);
  assert.equal(p.body.translation().x, x);
  s.dispose();
});
test("Estampida · cinta, rebote, disco y parachoques afectan al corredor", () => {
  const sim = new Simulation("fuga");
  const p = sim.add("guest", 0);
  const turn = circuits.fuga.turns[0];
  const velocity = (side, forward) => {
    p.body.setTranslation(
      { x: turn.to + side, y: 2.81, z: turn.z - forward },
      true,
    );
    p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    p.grounded = true;
    sim.step();
    return p.body.linvel();
  };
  try {
    assert.ok(velocity(0, 18).z < -2);
    assert.ok(velocity(3.7, 5).y > 8);
    assert.ok(velocity(0, 10).x > 2);
    assert.ok(velocity(4.14, 22.8).x < -4);
  } finally {
    sim.dispose();
  }
});

test("Estampida · un desvío lateral ante el martillo no frena al corredor", () => {
  const turn = circuits.fuga.turns[2];
  for (const bend of [-1.6, 1.6]) {
    const input = steer("fuga", turn.to - 2, turn.z - 24.5, true, bend, 1);
    assert.equal(input.z, -1);
    assert.ok(input.x > 0);
    assert.ok(input.jump);
  }
});

test("Estampida · el salto del rodillo depende del cuerpo, no del carril elegido", () => {
  const { from, to, z } = circuits.fuga.turns[1];
  for (const lane of [-2, 2]) {
    const input = steer("fuga", (from + to) / 2 + 1, z, true, 0, lane);
    assert.equal(input.x, -1);
    assert.ok(input.jump);
  }
});

test("Estampida · la prensa aturde, expulsa y no encadena golpes", () => {
  const s = new Simulation("fuga"),
    p = s.add("p", 0);
  while (crusherOpen(1, s.tick + 1)) s.step();
  p.body.setTranslation({ x: 0, y: 2.81, z: crushers.gates[0].z }, true);
  s.step();
  const stunned = p.stunUntil;
  assert.equal(stunned, s.tick + stunTicks);
  p.input.z = -1;
  p.input.jump = true;
  for (let i = 0; i < stunTicks - 2; i++) s.step();
  assert.ok(p.body.translation().z > crushers.gates[0].z + 1.55, "sin control");
  assert.equal(p.jumps, 0);
  p.input.z = 0;
  for (let i = 0; i < 300; i++) s.step();
  assert.ok(p.stunUntil === stunned && !p.respawn);
  s.dispose();
});

test("Estampida · cada portón se cruza desde cualquier columna y momento", () => {
  for (const gate of crushers.gates)
    for (let column = 0; column < 3; column++)
      for (let delay = 0; delay < 180; delay += 30) {
        const s = new Simulation("fuga"),
          p = s.add("p", 0);
        p.body.setTranslation(
          { x: gate.x + crushers.columns[column], y: 2.81, z: gate.z + 2.4 },
          true,
        );
        for (let i = 0; i < 5 + delay; i++) s.step();
        for (let i = 0; i < 450 && p.body.translation().z > gate.z - 1.9; i++) {
          const { x, z } = p.body.translation();
          const auto = crusherAutopilot(x, z, s.tick);
          Object.assign(p.input, auto ?? { x: 0, z: -1 });
          s.step();
        }
        assert.ok(p.body.translation().z <= gate.z - 1.9);
        assert.equal(p.stunUntil, 0, [gate.z, column, delay].join());
        s.dispose();
      }
});

test("Estampida · una persona con 0,4 s de retraso cruza la prensa", () => {
  // Avanza a fondo 24 ticks después de verla levantarse.
  const s = new Simulation("fuga"),
    p = s.add("p", 0),
    gate = crushers.gates[0];
  p.body.setTranslation({ x: 0, y: 2.81, z: gate.z + 1.9 }, true);
  for (let i = 0; i < 5; i++) s.step();
  while (crusherOpen(1, s.tick) !== crushers.open - 24) s.step();
  p.input.z = -1;
  while (p.body.translation().z > gate.z - 1.9 && s.tick < 900) s.step();
  assert.equal(p.stunUntil, 0);
  s.dispose();
});

test("Estampida · la ruta del tablero ancho es aleatoria y continua", () => {
  const seen = new Set();
  for (let n = 0; n < 60; n++) {
    const s = new Simulation("fuga");
    let last;
    for (let row = 0; row < 42; row++) {
      const safe = Array.from({ length: 16 }, (_, i) => i).filter((i) =>
        s.safe.has("tileGrid" + (row * 16 + i)),
      );
      assert.equal(safe.length, 3);
      if (last !== undefined) assert.ok(Math.abs(safe[0] - last) <= 1);
      last = safe[0];
      seen.add(last);
    }
    for (let lane = 0; lane < 16; lane++) {
      let run = 0;
      for (let row = 0; row < 42; row++) {
        run = s.safe.has("tileGrid" + (row * 16 + lane)) ? run + 1 : 0;
        assert.ok(run < 10);
      }
    }
    s.dispose();
  }
  assert.equal(seen.size, 14);
});

test("Estampida · la bola aturde sin tirar de la pista, se salta y da inmunidad", () => {
  const s = new Simulation("fuga"),
    p = s.add("p", 0);
  const hit = (y) => {
    const ball = ballPose(0, s.tick + 1);
    p.body.setTranslation({ x: ball.x, y, z: ball.z }, true);
    p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    const before = p.stunUntil;
    s.step();
    return p.stunUntil !== before;
  };
  assert.ok(!hit(4.2));
  assert.ok(hit(2.81));
  for (let i = 0; i < 100; i++) s.step();
  assert.ok(p.grounded && !p.respawn);
  assert.ok(!hit(2.81), "inmune");
  for (let i = 0; i < 90; i++) s.step();
  assert.ok(hit(2.81));
  s.dispose();
});

test("Estampida · las prensas y bolas no afectan a otros mapas", () => {
  const s = new Simulation("senda"),
    p = s.add("p", 0);
  const ball = ballPose(0, 1);
  p.body.setTranslation({ x: ball.x, y: 2.81, z: ball.z }, true);
  s.step();
  assert.equal(p.stunUntil, 0);
  s.dispose();
});

test("Estampida · el tablero final llega a la meta con ruta segura y caídas", () => {
  const s = new Simulation("fuga");
  for (let row = 42; row < 56; row++) {
    const safe = Array.from({ length: 16 }, (_, i) => i).filter((i) =>
      s.safe.has("tileGrid" + (row * 16 + i)),
    );
    assert.equal(safe.length, 3);
    if (row > 42)
      assert.ok(
        s.safe.has("tileGrid" + (row * 16 + safe[1] - 16)) ||
          s.safe.has("tileGrid" + (row * 16 + safe[0] - 16)),
      );
  }
  assert.ok(
    circuits.fuga.finish < rowZ(55) && circuits.fuga.finish > rowZ(55) - 3,
  );
  const p = s.add("p", 0);
  p.body.setTranslation({ x: 0, y: 2.81, z: finalBoard.z + 3 }, true);
  s.step();
  s.step();
  const bad = Array.from({ length: 16 }, (_, i) => i).find(
    (i) => !s.safe.has("tileGrid" + (42 * 16 + i)),
  );
  p.body.setTranslation({ x: gridX("fuga", bad), y: 2.81, z: rowZ(42) }, true);
  for (let i = 0; i < 90 && !p.respawn; i++) s.step();
  assert.equal(p.respawn, 1);
  assert.equal(p.body.translation().z, finalBoard.z + 3);
  s.dispose();
});

test("Estampida · las trampas nuevas aturden en el sitio y dejan huecos amplios", () => {
  assert.ok(zaps.length + rollers.length + spinners.length >= 10);
  // Cada punto de paso queda libre al menos 0,5 s seguidos en menos de 4 s.
  const points = [
    ...zaps.map((t) => [0, t.z]),
    ...rollers.map((z) => [0, z]),
    ...spinners.map((t) => [t.x + 2, t.z]),
  ];
  for (const [x, z] of points)
    for (let start = 0; start < 1200; start += 60) {
      let free = 0,
        best = 0;
      for (let t = start; t < start + 240; t++) {
        free = toyHit(x, 2.81, z, t) ? 0 : free + 1;
        best = Math.max(best, free);
      }
      assert.ok(best >= 30, [x, z, start, best].join());
    }
  const s = new Simulation("fuga"),
    p = s.add("p", 0);
  while (zapPhase(3, s.tick + 1) >= zapOn) s.step();
  p.body.setTranslation({ x: 0, y: 2.81, z: zaps[3].z }, true);
  s.step();
  assert.ok(p.stunUntil > s.tick);
  const stunned = p.stunUntil;
  for (let i = 0; i < 100; i++) s.step();
  assert.ok(Math.abs(p.body.translation().z - zaps[3].z) < 0.3);
  p.input.z = -1;
  for (let i = 0; i < 20; i++) s.step();
  assert.equal(p.stunUntil, stunned);
  assert.ok(Number.isFinite(rollerX(0, 0, s.tick)));
  s.dispose();
});

test("Estampida · todo suelo dibujado tiene colisionador en su sitio", () => {
  const s = new Simulation("fuga");
  s.step();
  const top = (x, z) => {
    const hit = s.world.castRay(
      new R.Ray({ x, y: 6, z }, { x: 0, y: -1, z: 0 }),
      12,
      true,
      R.QueryFilterFlags.ONLY_FIXED | R.QueryFilterFlags.EXCLUDE_SENSORS,
    );
    return hit && 6 - hit.timeOfImpact;
  };
  // Course y Mystery dibujan estos mismos bloques.
  for (const b of layouts.fuga) {
    if (["goal", "moving", "ramp"].includes(b.id)) continue;
    const [w, h, d] = b.size,
      [cx, cy, cz] = b.center;
    for (const i of [-0.49, -0.25, 0, 0.25, 0.49])
      for (const k of [-0.49, 0, 0.49]) {
        const y = top(cx + i * w, cz + k * d);
        assert.ok(Math.abs(y - cy - h / 2) < 0.01, [b.id, i, k, y].join());
      }
  }
  // Sin rendijas a lo largo del recorrido ni a todo el ancho del tablero.
  for (let z = -18.2; z > -167.9; z -= 0.25)
    assert.equal(Math.round(top(0.1, z)), 2, "z " + z);
  for (let z = -282.1; z > -351.9; z -= 0.25)
    assert.equal(Math.round(top(0.1, z)), 2, "z " + z);
  for (let x = -23.9; x < 24; x += 0.5)
    for (const z of [-21, -24.1, -149.9, -153, -293, -296.1, -337.9, -345])
      assert.equal(Math.round(top(x, z)), 2, x + " " + z);
  s.dispose();
});

test("Estampida · sobre una casilla segura nada hace caer", () => {
  const s = new Simulation("fuga"),
    p = s.add("p", 0);
  const safe = [...s.safe];
  assert.equal(safe.length, 56 * 3);
  for (const id of safe) {
    const { center } = layouts.fuga.find((b) => b.id === id);
    p.body.setTranslation({ x: center[0], y: 2.81, z: center[2] }, true);
    p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
    // Un ciclo completo de todas las trampas.
    for (let t = 0; t < 320; t++) {
      s.step();
      assert.ok(!p.falling && !p.respawn, id);
    }
    const at = p.body.translation();
    assert.ok(Math.hypot(at.x - center[0], at.z - center[2]) < 0.1, id);
  }
  s.dispose();
});
