import test from "node:test";
import assert from "node:assert/strict";
import { paints } from "shared/air";
import { AirRoom } from "../dist/rooms/AirRoom.js";

test("El color del avión se valida y llega a los demás", async () => {
  const room = new AirRoom();
  let frame;
  room.roomId = "pintura";
  room.setSimulationInterval = () => {};
  room.broadcast = (type, data) => type === "frame" && (frame = data);
  room.onCreate({ size: 32, teams: true });
  const join = (sessionId, paint) => {
    room.onJoin({ sessionId, send() {} }, { paint });
    return room.fighters.find((f) => f.client === sessionId);
  };
  const last = paints.length - 1;
  const me = join("ok", last);
  assert.equal(me.paint, last);
  for (const [i, bad] of [-1, paints.length, 1.5, "2", null, {}].entries())
    assert.equal(join("mal" + i, bad).paint, 0);
  room.publish();
  assert.equal(frame.players[me.id].paint, last);
  room.restart();
  assert.equal(frame.players[me.id].paint, last);
  // Al salir, la plaza vuelve a un bot con los colores de fábrica.
  await room.onLeave({ sessionId: "ok" }, true);
  assert.equal(me.paint, 0);
});
