import { SocialRoom } from "./rooms/SocialRoom.js";
import { AirRoom } from "./rooms/AirRoom.js";
import express from "express";
import { createServer } from "node:http";
import { Server, matchMaker } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { roomName } from "shared";
import { RaceRoom } from "./rooms/RaceRoom.js";
import { ready } from "shared";
import { rooms, allow } from "./rooms/registry.js";
await ready;
const app = express();
app.post("/resolve", express.json({ limit: "1kb" }), (req, res) => {
  const code = String(req.body?.code || "")
    .trim()
    .toUpperCase();
  const roomId = rooms.get(code);
  if (!allow(req.ip || "") || !roomId) {
    res.sendStatus(404);
    return;
  }
  res.json({ roomId });
});
// Tras un reinicio, el primero en volver recrea la sala con el mismo código.
const reviving = new Map<string, Promise<string>>();
app.post("/resume", express.json({ limit: "1kb" }), async (req, res) => {
  const { code, mapId, mode, target, difficulty, track } = req.body ?? {};
  if (!allow(req.ip || "") || !/^[A-Z2-9]{6}$/.test(code)) {
    res.sendStatus(404);
    return;
  }
  try {
    let roomId = rooms.get(code) ?? (await reviving.get(code));
    if (!roomId) {
      const created = matchMaker
        .createRoom(roomName, {
          resume: code,
          mapId,
          mode,
          target,
          difficulty,
          track,
        })
        .then((room) => room.roomId)
        .finally(() => reviving.delete(code));
      reviving.set(code, created);
      roomId = await created;
    }
    res.json({ roomId });
  } catch {
    res.sendStatus(400);
  }
});
app.get("/health", (_, res) => {
  res.json({ ok: true });
});
const server = new Server({
  transport: new WebSocketTransport({ server: createServer(app) }),
});
server.define(roomName, RaceRoom);
server.define("social", SocialRoom);
server.define("air", AirRoom).filterBy(["size", "teams", "group"]);
await server.listen(Number(process.env.PORT || 2567), process.env.GAME_BIND);
