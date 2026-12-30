import test from "node:test";
import assert from "node:assert/strict";
import { Race, Runner, ready, keys, base, skins } from "shared";
import { Round } from "../dist/game/round.js";
await ready;
function setup(t, mode, target = 0, mapId = "pasarela") {
  const s = new Race();
  Object.assign(s, { mode, target, host: "a", mapId });
  for (const name of ["a", "b"]) {
    const r = new Runner();
    r.name = name;
    s.players.set(name, r);
  }
  const round = new Round(s);
  t.after(() => round.sim.dispose());
  const run = (n) => {
    for (let i = 0; i < n; i++) round.step();
  };
  const load = () => {
    for (const [id, r] of s.players) if (!r.bot) round.ready(id, s.roundId);
  };
  return {
    s,
    round,
    run,
    load,
    start: () => {
      round.command("a", "start");
      load();
      run(302);
    },
  };
}
test("anfitrión, cuenta cancelada, desempate, salida y reinicio", (t) => {
  const { s, round, run, start, load } = setup(t, "race");
  round.command("b", "start");
  assert.equal(s.phase, "lobby");
  round.command("a", "start");
  run(299);
  assert.equal(round.sim.tick, 0);
  round.leave("b");
  assert.equal(s.phase, "lobby");
  const b = new Runner();
  b.name = "b";
  s.players.set("b", b);
  start();
  for (const p of round.sim.players.values()) p.finish = true;
  run(2);
  assert.equal(s.phase, "results");
  assert.match(s.outcome, /1\. a.*\n2\. b/);
  round.leave("a");
  assert.equal(s.host, "b");
  assert.match(s.outcome, /1\. a/);
  round.command("b", "restart");
  assert.equal(s.outcome, "");
  s.players.set("c", new Runner());
  round.command("b", "start");
  round.ready("b", s.roundId);
  round.ready("c", s.roundId);
  run(301);
  round.sim.tick = 7199;
  run(1);
  assert.match(s.outcome, /Sin ganador/);
  assert.equal(s.roundId, 3);
});
test("32 plazas, dos equipos y controles bloqueados al eliminar", (t) => {
  const { s, round, start, run } = setup(t, "teams", 32);
  start();
  assert.equal([...s.players.values()].filter((r) => r.team === 1).length, 16);
  for (const [id, r] of s.players) {
    assert.ok(skins[r.skinId]);
    if (r.team === 2)
      round.sim.players
        .get(id)
        .body.setTranslation({ x: 0, y: -7, z: 0 }, true);
  }
  run(1);
  assert.equal(s.outcome.split("\n")[0], "Gana Azul");
  round.command("a", "restart");
  assert.equal(s.players.size, 2);
});
for (const power of keys)
  test("MB WAR · " + power, (t) => {
    const { s, round, start, run } = setup(t, "royale");
    start();
    const [a, b] = round.sim.players.values();
    a.body.setTranslation({ x: 0, y: 0.81, z: 0 }, true);
    b.body.setTranslation({ x: 1, y: 0.81, z: 0 }, true);
    a.yaw = Math.PI / 2;
    round.cast("a", power);
    run(1);
    assert.equal(s.players.get("a").cast, 0);
    s.players.get("a").power = power;
    round.cast("a", power);
    run(1);
    const r = s.players.get("a"),
      first = r.cast;
    assert.equal(r.power, power);
    assert.ok(s.players.get("b").hit);
    assert.ok(b.body.linvel().x > 5);
    run(23);
    round.cast("a", power);
    run(1);
    assert.equal(r.cast, first);
  });
test("llevar bandera, perderla al caer y capturar", (t) => {
  const { s, round, start, run } = setup(t, "flag");
  start();
  const a = round.sim.players.get("a"),
    r = s.players.get("a");
  function place(x, y = 0.81) {
    a.body.setTranslation({ x, y, z: 0 }, true);
    run(1);
  }
  place(base(2));
  assert.ok(r.flag);
  place(0, -6);
  assert.ok(!r.flag && !r.out);
  place(base(2));
  place(base(1));
  assert.match(s.outcome, /Azul gana/);
});
test("suelo mortal elimina un anillo y decide ganador", (t) => {
  const { s, round, start, run } = setup(t, "floor");
  start();
  round.sim.tick = 899;
  run(1);
  assert.ok(round.sim.drops.size > 0);
  round.sim.players.get("b").body.setTranslation({ x: 0, y: -7, z: 0 }, true);
  run(1);
  assert.match(s.outcome, /Gana a/);
});
for (const mapId of ["senda", "fuga", "pasarela", "hielo", "coral", "vuelo"])
  test("bot recorre " + mapId, (t) => {
    const { s, round, start } = setup(t, "race", 8, mapId);
    start();
    round.sim.crossing = () => {
      throw Error("El bot consultó la ruta privada");
    };
    for (
      let i = 0;
      i < (mapId === "fuga" ? 10800 : mapId === "senda" ? 7200 : 5500) &&
      ![...round.sim.players.values()].some((p) => p.finish);
      i++
    )
      round.step();
    assert.ok([...round.sim.players.values()].some((p) => p.finish));
    assert.equal(s.players.size, 8);
  });
test("MB WAR · caja compartida, reaparición y recarga al cambiar", (t) => {
  const { s, round, start, run } = setup(t, "royale");
  start();
  const [a, b] = round.sim.players.values(),
    ra = s.players.get("a"),
    rb = s.players.get("b");
  const place = (p, x, z) => p.body.setTranslation({ x, y: 0.82, z }, true);
  place(a, -9, -11.16);
  place(b, -9, -12);
  run(1);
  assert.equal(ra.power, "punch");
  assert.equal(rb.power, "");
  place(b, 12, 1);
  round.cast("a", "punch");
  run(25);
  const ready = ra.readyAt;
  place(a, 9, -11.16);
  run(1);
  assert.equal(ra.power, "bat");
  round.cast("a", "bat");
  run(1);
  assert.equal(ra.readyAt, ready);
  assert.equal(ra.cast, 0);
  place(b, -9, -11.16);
  run(340);
  assert.equal(rb.power, "punch");
});
test("MB WAR · aceleración, salto, impulso y aterrizaje", (t) => {
  const { round, start, run } = setup(t, "royale");
  start();
  run(5);
  const a = round.sim.players.get("a");
  a.input.x = 1;
  run(1);
  const first = a.body.linvel().x;
  run(6);
  assert.ok(first > 0 && a.body.linvel().x > first);
  a.input.jump = true;
  run(14);
  a.input.jump = true;
  run(1);
  assert.ok(a.diving && a.body.linvel().x > 12);
  a.input.jump = true;
  run(1);
  assert.equal(a.jumps, 2);
  run(50);
  assert.ok(a.grounded && !a.diving);
});

test("Estampida cambia de salida en cada revancha de la sala", (t) => {
  const { s, round } = setup(t, "race", 8, "fuga");
  let previous;
  for (let i = 0; i < 20; i++) {
    round.command("a", "start");
    assert.equal(s.phase, "loading");
    const lane = round.sim.crossing(0)[0];
    assert.notEqual(lane, previous);
    previous = lane;
    round.end("Fin");
    round.command("a", "restart");
  }
});

test("Carrera · puesto, tiempo y retirada persisten hasta la revancha", (t) => {
  const { s, start, round } = setup(t, "race", 8, "fuga");
  start();
  const bot = [...s.players.entries()].find(([, p]) => p.bot);
  const [id, r] = bot;
  const p = round.sim.players.get(id);
  p.finish = true;
  round.step();
  assert.equal(r.place, 1);
  assert.ok(r.finishTick > 0);
  assert.equal(p.body.isEnabled(), false);
  round.step();
  assert.equal(r.place, 1);
  round.leave(id);
  assert.equal(s.departed.get(id).place, 1);
  assert.equal(s.departed.get(id).finishTick, r.finishTick);
  round.end("Clasificación");
  round.command("a", "restart");
  assert.equal(s.departed.size, 0);
  assert.ok(!s.players.has(id));
});

test("carga: espera a todos los humanos, con tope, y nadie se mueve", (t) => {
  const { s, round, run } = setup(t, "race", 8, "fuga");
  round.command("a", "start");
  const where = () => [...s.players.values()].map((p) => [p.x, p.z]).join();
  const before = where();
  round.ready("a", s.roundId - 1);
  round.ready("a", s.roundId);
  run(300);
  assert.equal(s.phase, "loading");
  round.ready("b", s.roundId);
  run(1);
  assert.equal(s.phase, "countdown");
  assert.equal(s.seconds, 5);
  run(299);
  assert.equal(round.sim.tick, 0);
  assert.equal(where(), before);
  run(1);
  assert.equal(s.phase, "racing");
  round.end("Fin");
  round.command("a", "restart");
  round.command("a", "start");
  run(1499);
  assert.equal(s.phase, "loading");
  run(1);
  assert.equal(s.phase, "countdown");
});
