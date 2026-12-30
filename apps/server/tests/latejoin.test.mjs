import test from "node:test";
import assert from "node:assert/strict";
import { Race, Runner, ready } from "shared";
import { Round } from "../dist/game/round.js";
await ready;
for (const mode of ["race", "flag", "floor"])
  test("entrar con la partida empezada · " + mode, (t) => {
    const s = new Race();
    Object.assign(s, { mode, target: 8, host: "a", mapId: "fuga" });
    const round = new Round(s);
    t.after(() => round.sim.dispose());
    const human = (name) => Object.assign(new Runner(), { name });
    round.join("a", human("a"));
    round.command("a", "start");
    round.ready("a", s.roundId);
    for (let i = 0; i < 320; i++) round.step();
    if (mode === "floor") round.sim.tick = 900;
    assert.equal(s.phase, "racing");
    const size = s.players.size;
    round.join("late", human("late"));
    assert.ok(s.players.has("late"));
    assert.ok(s.players.size <= size + 1);
    assert.equal(s.players.size, round.sim.players.size);
    assert.equal(s.players.get("late").out, mode === "floor");
    for (let i = 0; i < 60; i++) round.step();
  });
