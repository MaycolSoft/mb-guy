import type { Client, Room } from "@colyseus/core";
import { emotes } from "shared/catalog";

/** Segundos que se guarda la plaza tras un corte. */
export const grace = 30;

/** Emotes validados, como mucho uno cada 1,5 s por jugador. */
export function onEmote(
  room: Room<any>,
  who: (c: Client) => string | undefined,
) {
  const last = new Map<string, number>();
  room.onMessage("emote", (c: Client, n: unknown) => {
    const now = Date.now(),
      name = who(c);
    if (
      !name ||
      !Number.isInteger(n) ||
      !emotes[n as number] ||
      now - (last.get(c.sessionId) || 0) < 1500
    )
      return;
    last.set(c.sessionId, now);
    room.broadcast("emote", { name, n });
  });
}
