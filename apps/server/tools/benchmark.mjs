// Ejecutar tras npm run build desde la raíz. Solo simulación, sin red.
import { ready, Race, Runner } from "shared";
import { Round } from "../dist/game/round.js";
await ready;
for (let run = 1; run <= 3; run++) {
  const s = new Race();
  Object.assign(s, { mode: "race", mapId: "pasarela", target: 8, host: "a" });
  s.players.set("a", new Runner());
  const round = new Round(s);
  round.command("a", "start");
  for (let i = 0; i < 180; i++) round.step();
  s.players.get("a").bot = true;
  const times = [];
  while (s.phase === "racing") {
    const t = performance.now();
    round.step();
    times.push(performance.now() - t);
  }
  console.log(
    run,
    "tick",
    round.sim.tick,
    "p95 ms",
    times.sort((a, b) => a - b)[Math.floor(times.length * 0.95)].toFixed(3),
    "meta",
    Array.from(round.sim.players.values()).filter((p) => p.finish).length,
  );
  round.sim.dispose();
}
