import test from "node:test";
import assert from "node:assert/strict";
import { AirRoom } from "../dist/rooms/AirRoom.js";

function setup() {
  const room = new AirRoom();
  const notices = [];
  room.setSimulationInterval = () => {};
  room.broadcast = (_, frame) => (room.last = frame);
  room.tell = (_, text) => notices.push(text);
  room.onCreate({ size: 10, teams: false });
  room.fighters.length = 2;
  room.onJoin({ sessionId: "a", send() {} }, {});
  const [me, bot] = room.fighters;
  Object.assign(bot, { x: 0, y: 900, z: 2000 });
  /** Coloca al piloto sobre el poder de ese tipo y avanza un paso. */
  const grab = (kind, who = me) => {
    const item = room.pickups.slots.find((s) => s.kind === kind && !s.wait);
    Object.assign(who, {
      x: item.x,
      y: item.y,
      z: item.z,
      yaw: 0,
      pitch: 0,
    });
    room.step();
    return item;
  };
  return { room, me, bot, grab, notices };
}

test("Los poderes dan vida, escudo y turbo, y reaparecen", () => {
  const { room, me, grab, notices } = setup();
  me.hp = 30;
  const health = grab(0);
  assert.equal(me.hp, 80);
  assert.ok(health.wait > 0);
  assert.ok(!room.pickups.list().some((p) => p.id === health.id));

  grab(1);
  assert.ok(me.shield >= 6 && me.guard === 6);
  room.publish();
  assert.equal(room.last.players[me.id].guard, 6);

  Object.assign(me, { cd: 2, flareCd: 2, loopCd: 5, rollCd: 3 });
  grab(2);
  assert.deepEqual(
    [me.turbo, me.cd, me.flareCd, me.loopCd, me.rollCd],
    [5, 0, 0, 0, 0],
  );
  assert.equal(notices.length, 3);

  for (let i = 0; i <= 15 * 30; i++) {
    me.x = me.z = 0;
    me.y = 700;
    me.pitch = 0;
    room.pickups.step(1 / 30);
  }
  assert.equal(room.pickups.list().length, 12);
});

test("Con la vida llena o siendo bot no se gasta", () => {
  const { room, me, bot, grab } = setup();
  assert.equal(grab(0).wait, 0);
  assert.equal(me.hp, 100);
  Object.assign(me, { x: 0, y: 700, z: 0 });
  assert.equal(grab(1, bot).wait, 0);
  assert.equal(room.pickups.list().length, 12);
});
