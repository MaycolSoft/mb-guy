import { Client, type Room } from "@colyseus/sdk";
import {
  roomName,
  type SkinId,
  type MapId,
  type Mode,
  type Race,
} from "shared/catalog";
export type Session = Room<Race>;
export async function connect(
  name: string,
  mapId: MapId,
  skinId: SkinId,
  options: { mode: Mode; target: number; difficulty: number },
  code?: string,
) {
  const client = new Client(location.origin + "/game");
  if (!code) {
    const ticket = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    return client.create<Race>(roomName, {
      name,
      ticket,
      mapId,
      skinId,
      ...options,
    });
  }
  const response = await fetch("/game/resolve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  });
  if (!response.ok) throw Error();
  const { roomId } = await response.json();
  return client.joinById<Race>(roomId, { name, code, skinId });
}
