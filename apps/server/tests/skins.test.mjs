import test from "node:test";
import assert from "node:assert/strict";
import { Race, Runner, ready, roster } from "shared";
import { Round } from "../dist/game/round.js";
await ready;
const human = (name, skinId) => Object.assign(new Runner(), { name, skinId });
function room(t, target, mode = "race") {
  const s = new Race();
  Object.assign(s, { mode, target, host: "a", mapId: "pasarela" });
  const round = new Round(s);
  t.after(() => round.sim.dispose());
  return { s, round };
}
const bots = (s) => [...s.players.values()].filter((r) => r.bot);
const list = (s) => (s.botSkins ? s.botSkins.split(",") : []);
function unique(s, humans) {
  const worn = bots(s).map((r) => r.skinId);
  assert.equal(new Set(worn).size, worn.length);
  for (const id of worn) assert.ok(roster.includes(id) && !humans.includes(id));
  assert.deepEqual(worn, list(s));
}
for (const mode of ["race", "teams", "royale"])
  test("31 bots sin repetir ni copiar al humano · " + mode, (t) => {
    const { s, round } = room(t, 32, mode);
    round.join("a", human("a", roster[0]));
    assert.equal(list(s).length, 31);
    round.command("a", "start");
    unique(s, [roster[0]]);
    round.end("Fin");
    round.command("a", "restart");
    assert.equal(list(s).length, 31);
    round.command("a", "start");
    unique(s, [roster[0]]);
  });
test("la lista se ajusta a quien entra y sale del lobby", (t) => {
  const { s, round } = room(t, 8);
  round.join("a", human("a", "projectx"));
  const before = list(s);
  assert.equal(before.length, 7);
  round.join("b", human("b", before[0]));
  assert.equal(list(s).length, 6);
  assert.ok(!list(s).includes(before[0]));
  round.leave("b");
  assert.deepEqual(list(s), before);
});
test("entrada tardía: releva al bot igual y el resto no cambia", (t) => {
  const { s, round } = room(t, 8);
  round.join("a", human("a", roster[0]));
  round.command("a", "start");
  const before = new Map([...s.players].map(([id, r]) => [id, r.skinId]));
  const published = s.botSkins;
  const [id, twin] = [...s.players].filter(([, r]) => r.bot)[3];
  round.join("late", human("late", twin.skinId));
  assert.ok(!s.players.has(id));
  assert.equal(s.botSkins, published);
  for (const [other, r] of s.players)
    if (other !== "late") assert.equal(r.skinId, before.get(other));
  assert.equal(
    bots(s).filter((r) => r.skinId === s.players.get("late").skinId).length,
    0,
  );
});
test("sin bots en modo libre", (t) => {
  const { s, round } = room(t, 0, "free");
  round.join("a", human("a", roster[0]));
  assert.equal(s.botSkins, "");
});
