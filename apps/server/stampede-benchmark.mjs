import { Race, Runner, ready } from "shared";
import { Round } from "./dist/game/round.js";
await ready;
// Standalone replay. Only this process uses the seeded random stream.
for (const seed of [17, 391, 8021, 90013]) {
  let n = seed;
  Math.random = () =>
    (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296;
  const s = Object.assign(new Race(), {
    mode: "race",
    mapId: "fuga",
    target: 32,
    host: "a",
  });
  s.players.set("a", new Runner());
  const round = new Round(s);
  round.command("a", "start");
  round.sim.crossing = () => {
    throw Error("secret");
  };
  const bots = [...s.players].filter(([, r]) => r.bot);
  const gates = [3, 20, 65, 150],
    splits = gates.map(() => new Map());
  for (let t = 0; t < 11000 && s.phase !== "results"; t++) {
    round.step();
    for (const [id] of bots) {
      const p = round.sim.players.get(id),
        v = p.body.translation();
      gates.forEach((g, i) => {
        if (-v.z >= g && !splits[i].has(id))
          splits[i].set(id, [round.sim.tick, v.x]);
      });
    }
  }
  const stats = (a) => [
    Math.min(...a),
    a.sort((a, b) => a - b)[a.length >> 1],
    Math.max(...a),
  ];
  const times = bots
    .filter(([, r]) => r.place)
    .map(([, r]) => +(r.finishTick / 60).toFixed(1));
  const drops = bots.map(([id]) => round.sim.players.get(id).respawn);
  console.log(
    JSON.stringify({
      seed,
      finished: times.length,
      dnf: bots
        .filter(([, r]) => !r.place)
        .map(([id]) => [
          id,
          round.sim.players.get(id).body.translation(),
          round.sim.players.get(id).respawn,
        ]),
      times: stats(times),
      falls: stats(drops),
      total: drops.reduce((a, b) => a + b, 0),
      lanes: splits.map(
        (m) => new Set([...m.values()].map((v) => Math.round(v[1]))).size,
      ),
      start: stats([...splits[0].values()].map((v) => v[0])),
      overtaken: bots.filter(
        ([id, r]) => r.place && r.place < [...splits[1].keys()].indexOf(id) + 1,
      ).length,
    }),
  );
  round.sim.dispose();
}
