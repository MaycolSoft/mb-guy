import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { Client } from "@colyseus/sdk";
import { setTimeout as sleep } from "node:timers/promises";
import { neutral } from "shared/air";
test("Air War comparte sala, separa formatos y simula el vuelo en servidor", async (t) => {
  const url = "http://127.0.0.1:26579";
  const server = spawn(process.execPath, ["apps/server/dist/index.js"], {
    env: { ...process.env, PORT: "26579", GAME_BIND: "127.0.0.1" },
  });
  const rooms = [];
  t.after(() => {
    for (const r of rooms) r.connection.close();
    server.kill();
  });
  async function until(fn) {
    for (let i = 0; i < 180; i++) {
      if (await fn()) return;
      await sleep(60);
    }
    assert.fail(String(fn));
  }
  await until(() =>
    fetch(url + "/health")
      .then((r) => r.ok)
      .catch(() => false),
  );
  async function join(size, teams, jet, roomId) {
    const r = roomId
      ? await new Client(url).joinById(roomId, { jet })
      : await new Client(url).joinOrCreate("air", { size, teams, jet });
    rooms.push(r);
    r.onMessage("notice", () => {});
    const data = { r };
    r.onMessage("pilot", (id) => (data.id = id));
    r.onMessage("frame", (f) => {
      data.f = f;
      if (f.shots.some((s) => s.kind === 2)) data.seek = true;
    });
    await until(() => data.f && data.id !== undefined);
    assert.equal(data.f.players.length, size);
    assert.equal(data.f.players[data.id].jet, jet);
    return data;
  }
  const a = await join(10, true, 0),
    b = await join(10, true, 1);
  assert.equal(a.r.roomId, b.r.roomId);
  assert.notEqual(a.id, b.id);
  b.r.send("fly", { ...neutral(), boost: true, y: 0.5, seek: true });
  await until(
    () =>
      a.f.players[b.id].speed > 180 &&
      a.f.players[b.id].pitch > 0 &&
      a.seek &&
      a.f.players[b.id].cd > 0,
  );
  const c = await join(10, false, 1);
  assert.notEqual(a.r.roomId, c.r.roomId);
  const friend = await join(10, false, 0, c.r.roomId);
  assert.equal(friend.r.roomId, c.r.roomId);
  assert.equal(friend.f.teams, false);
  await until(() => c.f.humans === 2);
  await friend.r.leave();
  rooms.pop();
  await until(() => c.f.humans === 1);
  await join(20, false, 0);
  const d = await join(32, true, 1);
  await until(() => d.f.scores.some((n) => n > 0));
});

import { AirRoom } from "../dist/rooms/AirRoom.js";
test("Alerta, señuelo, turbo y recarga en vuelo", () => {
  const room = new AirRoom();
  room.setTimestep = () => {};
  room.broadcast = () => {};
  room.onCreate({ size: 10, teams: false });
  room.fighters.length = 2;
  const [pilot, enemy] = room.fighters;
  room.onJoin({ sessionId: "pilot", send() {} }, { jet: 0 });
  assert.equal(pilot.grace, 8);
  Object.assign(pilot, { x: 0, y: 600, z: 0, yaw: 0, shield: 0 });
  Object.assign(enemy, { x: 0, y: 600, z: 630, yaw: 0, shield: 0 });
  room.step();
  assert.equal(pilot.incoming, false);
  pilot.grace = 0;
  room.step();
  assert.equal(pilot.incoming, true);
  pilot.input.flare = pilot.input.boost = true;
  room.step();
  assert.equal(pilot.incoming, false);
  assert.ok(room.shots.some((s) => s.decoy));
  assert.equal(pilot.flareCd, 5);
  for (let i = 0; i < 20; i++) room.step();
  assert.ok(pilot.speed > 300);
  pilot.input.flare = true;
  room.step();
  assert.ok(pilot.flareCd < 4.5);
  assert.equal(pilot.hp, 100);
});

const pilot = (sessionId) => ({ sessionId, send() {} });
function local(teams) {
  const room = new AirRoom();
  room.roomId = "prueba";
  room.setTimestep = () => {};
  room.broadcast = (_, frame) => (room.last = frame);
  room.onCreate({ size: 10, teams });
  return room;
}
const teamOf = (room, id) => room.fighters.find((f) => f.client === id).team;

test("El invitado entra en el equipo de quien invita", () => {
  const room = local(true);
  room.onJoin(pilot("a"), {});
  room.onJoin(pilot("b"), { team: teamOf(room, "a") });
  assert.equal(teamOf(room, "b"), teamOf(room, "a"));
  // Sin invitación se equilibra.
  room.onJoin(pilot("c"), {});
  room.onJoin(pilot("d"), {});
  assert.deepEqual([teamOf(room, "c"), teamOf(room, "d")], [1, 1]);
  // Equipo lleno: entra en el otro. Un valor inválido se ignora.
  for (const id of ["e", "f", "g"]) room.onJoin(pilot(id), { team: 0 });
  room.onJoin(pilot("h"), { team: 0 });
  assert.equal(teamOf(room, "h"), 1);
  room.onJoin(pilot("i"), { team: "0" });
  assert.equal(teamOf(room, "i"), 1);
  assert.equal(new Set(room.fighters.map((f) => f.client)).size, 10);
});

test("Al acabar la ronda hay revancha en la misma sala", () => {
  const room = local(true);
  room.lock = room.disconnect = () => assert.fail("la sala no se cierra");
  room.onJoin(pilot("a"), { jet: 1, name: "Ana" });
  const me = room.fighters.find((f) => f.client === "a");
  room.tick = 5399;
  me.kills = 3;
  room.scores = [3, 1];
  room.step();
  assert.equal(room.last.time, 0);
  assert.equal(room.last.next, 8);
  for (let i = 0; i < 239; i++) room.step();
  assert.equal(room.last.next, 1);
  room.step();
  assert.equal(room.last.time, 180);
  assert.equal(room.last.next, undefined);
  assert.deepEqual(room.last.scores, [0, 0]);
  assert.equal(room.shots.length, 0);
  assert.deepEqual(
    [me.client, me.name, me.jet, me.kills, me.hp],
    ["a", "Ana", 1, 0, 100],
  );
  room.step();
  assert.equal(room.tick, 1);
});

test("El invitado aparece junto a su amigo y el frame marca personas", () => {
  const room = local(true);
  room.onJoin(pilot("a"), {});
  const host = room.fighters.find((f) => f.client === "a");
  Object.assign(host, { x: 300, y: 600, z: -200, yaw: 1 });
  room.onJoin(pilot("b"), { team: host.team, friend: true });
  const guest = room.fighters.find((f) => f.client === "b");
  assert.ok(Math.hypot(guest.x - 300, guest.z + 200) < 200);
  assert.deepEqual([guest.y, guest.yaw, guest.shield], [600, 1, 4]);
  room.publish();
  assert.deepEqual(
    room.last.players.filter((p) => p.human).map((p) => p.id),
    [host.id, guest.id].sort((a, b) => a - b),
  );
});

test("Un corte guarda la plaza y los emotes van limitados", async (t) => {
  const url = "http://127.0.0.1:26581";
  const server = spawn(process.execPath, ["apps/server/dist/index.js"], {
    env: { ...process.env, PORT: "26581", GAME_BIND: "127.0.0.1" },
    stdio: "ignore",
  });
  t.after(() => server.kill());
  for (let i = 0; i < 100; i++) {
    if (await fetch(url + "/health").catch(() => null)) break;
    await sleep(50);
  }
  const client = new Client(url);
  async function back(token) {
    for (let i = 0; i < 50; i++) {
      try {
        return await client.reconnect(token);
      } catch {
        await sleep(100);
      }
    }
    assert.fail("no reconectó");
  }
  function listen(r) {
    const data = { notices: [], emotes: [] };
    r.onMessage("pilot", () => {});
    r.onMessage("frame", (f) => (data.f = f));
    r.onMessage("notice", (n) => data.notices.push(n));
    r.onMessage("emote", (e) => data.emotes.push(e));
    return data;
  }
  for (const kind of ["air", "race"]) {
    const host = await client.create(kind, {
      name: "Ana",
      size: 10,
      ticket: "b".repeat(32),
    });
    const a = listen(host);
    for (let i = 0; i < 50 && kind === "race" && !host.state.code; i++)
      await sleep(20);
    const guest = await client.joinById(host.roomId, {
      name: "Beto",
      code: host.state?.code,
    });
    listen(guest);
    await sleep(100);
    assert.deepEqual(a.notices, ["Beto entró"]);
    const token = guest.reconnectionToken;
    guest.reconnection.enabled = false;
    await guest.leave(false);
    await sleep(100);
    const again = await back(token);
    const b = listen(again);
    assert.equal(again.sessionId, guest.sessionId);
    await sleep(100);
    assert.equal(a.notices.length, 1, "un corte no anuncia salida");
    for (const n of [9, "0", 2, 1]) again.send("emote", n);
    await sleep(200);
    assert.deepEqual(a.emotes, [{ name: "Beto", n: 2 }]);
    assert.equal(b.emotes.length, 1);
    const used = again.reconnectionToken;
    await again.leave();
    await sleep(100);
    assert.deepEqual(a.notices, ["Beto entró", "Beto salió"]);
    await assert.rejects(client.reconnect(used));
    await host.leave();
  }
});

function duel() {
  const room = local(false);
  room.fighters.length = 2;
  room.onJoin(pilot("a"), {});
  const [me, enemy] = room.fighters;
  Object.assign(me, { x: 0, y: 600, z: 0, yaw: 0, shield: 0, grace: 0 });
  Object.assign(enemy, { x: 0, y: 900, z: 2000, yaw: 0 });
  return { room, me, enemy };
}

test("Los flaps frenan y cierran el giro", () => {
  const fly = (flap) => {
    const { room, me } = duel();
    for (let i = 0; i < 45; i++) {
      Object.assign(me.input, { x: 1, flap });
      room.step();
    }
    return me;
  };
  const clean = fly(false),
    slow = fly(true);
  assert.equal(slow.flap, true);
  assert.ok(slow.speed < clean.speed - 30);
  assert.ok(Math.abs(slow.yaw) > Math.abs(clean.yaw) * 1.3);
});

test("El loop da la vuelta completa, sale nivelado y tiene enfriamiento", () => {
  const { room, me } = duel();
  me.input.loop = true;
  let top = me.y,
    steepest = 0;
  for (let i = 0; i < 84; i++) {
    me.input.x = 1;
    room.step();
    top = Math.max(top, me.y);
    steepest = Math.max(steepest, me.pitch);
  }
  assert.ok(steepest > 6, "pasa la vertical y el invertido");
  assert.ok(top > 700);
  assert.deepEqual([me.trick, me.pitch, me.yaw], [0, 0, 0]);
  assert.ok(Math.abs(me.y - 600) < 15);
  assert.ok(me.loopCd > 4);
  me.input.loop = true;
  room.step();
  assert.equal(me.trick, 0);
});

test("El tonel rompe el misil, desplaza y evita impactos", () => {
  const { room, me, enemy } = duel();
  const missile = {
    id: 1,
    owner: enemy,
    kind: 2,
    target: me,
    pos: { x: 0, y: 600, z: 200 },
    dir: { x: 0, y: 0, z: -1 },
    life: 3,
  };
  room.shots = [missile];
  me.input.roll = true;
  room.step();
  assert.equal(me.trick, 2);
  assert.equal(missile.target, undefined);
  missile.pos = { x: me.x, y: me.y, z: me.z };
  room.step();
  assert.equal(me.hp, 100);
  room.shots = [];
  for (let i = 0; i < 30; i++) room.step();
  assert.equal(me.trick, 0);
  assert.ok(me.x > 20 && me.x < 40);
  assert.ok(me.rollCd > 3);
});

test("Tras reiniciar el servidor el grupo y el código se vuelven a juntar", async (t) => {
  const url = "http://127.0.0.1:26597";
  let server;
  async function boot() {
    server = spawn(process.execPath, ["apps/server/dist/index.js"], {
      env: { ...process.env, PORT: "26597", GAME_BIND: "127.0.0.1" },
      stdio: "ignore",
    });
    for (let i = 0; i < 100; i++) {
      if (await fetch(url + "/health").catch(() => null)) return;
      await sleep(50);
    }
  }
  t.after(() => server.kill());
  const client = new Client(url);
  const quiet = (r) => {
    for (const type of ["pilot", "frame", "notice", "difficulty"])
      r.onMessage(type, () => {});
    return r;
  };
  await boot();
  const air = quiet(
    await client.joinOrCreate("air", { size: 20, teams: true }),
  );
  let group;
  air.onMessage("group", (id) => (group = id));
  air.send("hello");
  const race = quiet(
    await client.create("race", { name: "Ana", ticket: "c".repeat(32) }),
  );
  for (let i = 0; i < 50 && !(group && race.state.code); i++) await sleep(20);
  const code = race.state.code;
  const closed = new Promise((done) => air.onLeave(done));
  const exited = new Promise((done) => server.on("exit", done));
  server.kill();
  assert.equal(await closed, 4001, "un reinicio no es salida voluntaria");
  await exited;
  await boot();
  const options = { group, size: 20, teams: true };
  const [a, b] = await Promise.all(
    [0, 1].map(async () => quiet(await client.joinOrCreate("air", options))),
  );
  assert.equal(a.roomId, b.roomId);
  const stranger = quiet(
    await client.joinOrCreate("air", { size: 10, teams: true }),
  );
  assert.notEqual(stranger.roomId, a.roomId);
  const revive = () =>
    fetch(url + "/resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        mapId: "coral",
        mode: "race",
        target: 8,
        difficulty: 1,
        track: 2,
      }),
    }).then((r) => r.json());
  const [one, two] = await Promise.all([revive(), revive()]);
  assert.equal(one.roomId, two.roomId);
  const back = quiet(await client.joinById(one.roomId, { name: "Ana", code }));
  for (let i = 0; i < 50 && !back.state.code; i++) await sleep(20);
  assert.deepEqual(
    [back.state.code, back.state.mapId, back.state.mode, back.state.track],
    [code, "coral", "race", 2],
  );
  await Promise.all([a, b, stranger, back].map((r) => r.leave()));
});
