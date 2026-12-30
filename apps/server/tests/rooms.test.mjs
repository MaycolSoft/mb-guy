import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Client } from "@colyseus/sdk";
import { setTimeout as sleep } from "node:timers/promises";
const url = process.env.TEST_GAME || "http://127.0.0.1:26571";
async function until(fn, attempts = 100) {
  for (let i = 0; i < attempts; i++) {
    if (await fn()) return;
    await sleep(50);
  }
  throw Error("Tiempo agotado: " + fn);
}
test("salas privadas, entradas y desconexión", async (t) => {
  const clients = new Set();
  const server = process.env.TEST_GAME
    ? null
    : spawn(process.execPath, ["apps/server/dist/index.js"], {
        env: { ...process.env, PORT: "26571" },
        stdio: "inherit",
      });
  t.after(async () => {
    for (const c of clients) c.connection.close();
    server?.kill();
  });
  await until(
    () =>
      fetch(url + "/health")
        .then((r) => r.ok)
        .catch(() => false),
    300,
  );
  const connect = async (promise) => {
    const r = await promise;
    r.reconnection.enabled = false;
    r.onMessage("notice", () => {});
    clients.add(r);
    await until(() => r.state?.code);
    return r;
  };
  const create = () =>
    connect(
      new Client(url).create("race", {
        ticket: "a".repeat(32),
        name: "Sol",
        mapId: "coral",
        skinId: "lava",
      }),
    );
  const a = await create(),
    other = await create();
  const code = a.state.code;
  const resolve = (code) =>
    fetch(url + "/resolve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
  const host = await connect(
    new Client(url).create("race", {
      name: "Uno",
      mode: "race",
      mapId: "fuga",
      target: 8,
      ticket: "b".repeat(32),
    }),
  );
  const invite = await (await resolve(host.state.code)).json();
  const guest = await connect(
    new Client(url).joinById(invite.roomId, {
      name: "Dos",
      code: host.state.code,
    }),
  );
  await until(() => host.state.players.size === 2);
  host.send("start");
  await until(() => [host, guest].every((r) => r.state.phase === "loading"));
  for (const r of [host, guest]) r.send("ready", r.state.roundId);
  await until(() => [host, guest].every((r) => r.state.phase === "racing"), 400);
  for (const room of [host, guest]) {
    assert.equal(room.state.mapId, "fuga");
    assert.equal(room.state.players.size, 8);
    assert.equal(
      [...room.state.players.values()].filter((p) => p.bot).length,
      6,
    );
    assert.ok(
      room.state.players.has(host.sessionId) &&
        room.state.players.has(guest.sessionId),
    );
    clients.delete(room);
  }
  await guest.leave();
  await host.leave();
  assert.equal((await resolve("!")).status, 404);
  const { roomId } = await (await resolve(code.toLowerCase())).json();
  assert.equal(a.roomId, roomId);
  const join = (key = code) =>
    new Client(url).joinById(roomId, { name: "Sol", code: key });
  await assert.rejects(join("!"));
  await assert.rejects(
    new Client(url).joinById(roomId, { name: "Sol", code, skinId: "bad" }),
  );
  const b = await connect(join());
  assert.equal(b.state.mapId, "coral");
  assert.equal(b.state.players.get(a.sessionId).skinId, "lava");
  await until(() => a.state.players.size === 2);
  const player = () => a.state.players.get(b.sessionId);
  assert.equal(player().name, "Sol #2");
  b.send("input", { seq: 1, x: 100, z: 0, jump: false });
  await sleep(150);
  assert.equal(player().ack, 0);
  b.send("input", { seq: 2, x: 0, z: -1, jump: false });
  await until(() => player().z < -0.1);
  await sleep(400);
  assert.ok(player().z > -2);
  for (const seq of [3, 4, 5]) {
    b.send("input", { seq, x: 0, z: -1, jump: true });
    await until(() => player().ack === seq);
  }
  assert.equal(player().jumps, 2);
  assert.ok(player().diving);
  await until(() => player().grounded);
  assert.equal(player().diving, false);
  assert.equal(other.state.players.size, 1);
  for (let i = 0; i < 30; i++) await connect(join());
  await until(() => a.state.players.size === 32);
  await assert.rejects(join());
  // Un corte guarda la plaza (air.test); salir a propósito la libera ya.
  await b.leave();
  await until(() => a.state.players.size === 31);
  for (const r of clients) if (r !== b) await r.leave();
  await until(async () => (await resolve(code)).status === 404);
});
test("sala MB WAR con 31 bots, cuenta y habilidad replicada", async (t) => {
  const endpoint = "http://127.0.0.1:26573";
  const server = spawn(process.execPath, ["apps/server/dist/index.js"], {
    env: { ...process.env, PORT: "26573" },
  });
  t.after(() => server.kill());
  await until(
    () =>
      fetch(endpoint + "/health")
        .then((r) => r.ok)
        .catch(() => false),
    300,
  );
  const room = await new Client(endpoint).create("race", {
    name: "Oso",
    ticket: "b".repeat(32),
    skinId: "oso",
    mode: "floor",
    target: 32,
  });
  room.reconnection.enabled = false;
  t.after(() => room.connection.close());
  await until(() => room.state?.phase === "lobby");
  room.send("start");
  await until(() => room.state.phase === "loading");
  room.send("ready", room.state.roundId);
  await until(() => room.state.phase === "countdown");
  assert.equal(room.state.players.size, 32);
  const me = () => room.state.players.get(room.sessionId);
  room.send("input", { x: 1, z: 0, jump: true, seq: 1 });
  await sleep(120);
  assert.equal(me().ack, 0);
  await until(() => room.state.phase === "racing", 200);
  room.send("cast", "shield");
  room.send("input", { x: 1, z: 0, jump: false, seq: 2 });
  await until(() => me().power);
  room.send("input", { x: 0, z: 0, jump: false, seq: 3 });
  assert.equal(me().cast, 0);
  assert.ok(room.state.boxes.size > 0);
  room.send("cast", me().power);
  await until(() => me().cast > 0);
  assert.equal(me().skinId, "oso");
  assert.ok(me().readyAt > room.state.tick);
  await room.leave();
});
