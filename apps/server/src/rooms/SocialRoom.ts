import { Room, type Client } from "@colyseus/core";
import { rooms, airRooms } from "./registry.js";

const clean = (name: unknown) =>
  typeof name === "string"
    ? name
        .replace(/[\p{Cc}\p{Cf}]/gu, "")
        .trim()
        .slice(0, 16)
    : "";

/** Jugadores conectados e invitaciones a una sala, sin compartir enlaces. */
export class SocialRoom extends Room {
  maxClients = 100;
  private names = new Map<string, string>();
  private lastInvite = new Map<string, number>();

  onCreate() {
    this.onMessage("list", (c) => c.send("list", this.list()));
    this.onMessage("name", (c, name: unknown) => {
      const next = clean(name);
      if (!next || next === this.names.get(c.sessionId)) return;
      this.names.set(c.sessionId, next);
      this.publish();
    });
    this.onMessage("invite", (c, msg: { to?: string; code?: string }) => {
      const code = String(msg?.code || "");
      const target = this.clients.find((t) => t.sessionId === msg?.to);
      const now = Date.now();
      if (
        !target ||
        target === c ||
        !(
          rooms.has(code) ||
          airRooms.has(/^air=([\w-]{1,64})(\.[01])?$/.exec(code)?.[1] ?? "")
        ) ||
        now - (this.lastInvite.get(c.sessionId + target.sessionId) || 0) < 2000
      )
        return;
      this.lastInvite.set(c.sessionId + target.sessionId, now);
      target.send("invited", { from: this.names.get(c.sessionId), code });
    });
  }
  onAuth(_: Client, o: { name?: unknown }) {
    return Boolean(clean(o?.name));
  }
  onJoin(c: Client, o: { name: string }) {
    this.names.set(c.sessionId, clean(o.name));
    this.publish();
  }
  onLeave(c: Client) {
    this.names.delete(c.sessionId);
    for (const key of this.lastInvite.keys())
      if (key.startsWith(c.sessionId)) this.lastInvite.delete(key);
    this.publish();
  }
  private list() {
    return Array.from(this.names, ([id, name]) => ({ id, name }));
  }
  private publish() {
    this.broadcast("list", this.list());
  }
}
