import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { Client } from "@colyseus/sdk";

test("lista de conectados e invitación a una sala existente", async (t) => {
  const port = "28731";
  const server = spawn(process.execPath, ["apps/server/dist/index.js"], {
    env: { ...process.env, PORT: port, GAME_BIND: "127.0.0.1" },
    stdio: "ignore",
  });
  t.after(() => server.kill());
  const url = "http://127.0.0.1:" + port;
  for (let i = 0; i < 100; i++) {
    if (await fetch(url + "/health").catch(() => null)) break;
    await sleep(50);
  }
  const a = await new Client(url).joinOrCreate("social", { name: "Ana" });
  const b = await new Client(url).joinOrCreate("social", { name: "Beto" });
  let list, invite;
  a.onMessage("list", (v) => (list = v));
  a.onMessage("invited", () => {});
  b.onMessage("list", () => {});
  b.onMessage("invited", (v) => (invite = v));
  const race = await new Client(url).create("race", {
    name: "Ana",
    ticket: "a".repeat(32),
  });
  for (let i = 0; i < 100 && !race.state.code; i++) await sleep(20);
  a.send("list");
  a.send("invite", { to: b.sessionId, code: "NOEXIS" });
  a.send("invite", { to: b.sessionId, code: race.state.code });
  for (let i = 0; i < 100 && !(invite && list); i++) await sleep(20);
  assert.deepEqual(list.map((p) => p.name).sort(), ["Ana", "Beto"]);
  assert.deepEqual(invite, { from: "Ana", code: race.state.code });
  const flight = await new Client(url).create("air", { size: 10, teams: true });
  flight.onMessage("pilot", () => {});
  flight.onMessage("frame", () => {});
  invite = undefined;
  await sleep(2100);
  const code = "air=" + flight.roomId + ".1";
  a.send("invite", { to: b.sessionId, code });
  for (let i = 0; i < 100 && !invite; i++) await sleep(20);
  assert.deepEqual(invite, { from: "Ana", code });
  await Promise.all([a.leave(), b.leave(), race.leave(), flight.leave()]);
});
