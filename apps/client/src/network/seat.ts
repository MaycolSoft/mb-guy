import type { Client, Room } from "@colyseus/sdk";
import type { MapId, Mode, SkinId } from "shared/catalog";

export type AirSeat = {
  kind: "air";
  token: string;
  roomId: string;
  name: string;
  /** Id estable del grupo: los reúne si el servidor se reinicia. */
  group?: string;
  size: number;
  teams: boolean;
  team: number;
  jet: number;
};
export type RaceSeat = {
  kind: "race";
  token: string;
  roomId: string;
  name: string;
  code: string;
  mapId: MapId;
  mode: Mode;
  target: number;
  difficulty: number;
  track: number;
  skinId: SkinId;
};
export type Seat = AirSeat | RaceSeat;

// Por pestaña: sobrevive a recargar y no pisa otra pestaña.
const key = "mb.seat",
  life = 5 * 60_000;
export function saveSeat(seat: Seat) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ...seat, at: Date.now() }));
  } catch {
    /* Sin almacenamiento no hay regreso tras recargar. */
  }
}
export function readSeat(): Seat | undefined {
  try {
    const seat = JSON.parse(sessionStorage.getItem(key) || "null");
    if (seat && Date.now() - seat.at < life) return seat;
  } catch {
    /* Dato ilegible. */
  }
}
export function clearSeat() {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* Nada que borrar. */
  }
}

/** Respuesta del emparejador; lo demás es red o servidor caído. */
const answered = (e: unknown) => {
  const code = (e as { code?: number }).code ?? 0;
  return code >= 4200 && code < 4300;
};
const gone = 4212;

async function enterAgain<T>(client: Client, seat: Seat) {
  if (seat.kind === "race") {
    const { code, mapId, mode, target, difficulty, track } = seat;
    const response = await fetch("/game/resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, mapId, mode, target, difficulty, track }),
    });
    if (!response.ok) throw Error("Sin sala");
    const { roomId } = await response.json();
    return client.joinById<T>(roomId, {
      name: seat.name,
      skinId: seat.skinId,
      code,
    });
  }
  const { name, jet, team, group, size, teams } = seat;
  try {
    return await client.joinById<T>(seat.roomId, {
      name,
      jet,
      team,
      friend: true,
    });
  } catch (e) {
    if (!group || !answered(e)) throw e;
    return client.joinOrCreate<T>("air", {
      group,
      size,
      teams,
      name,
      jet,
      team,
      friend: true,
    });
  }
}

/**
 * Recupera la plaza; si ya no existe, entra otra vez en la misma sala o en la
 * del mismo grupo.
 */
export async function resume<T>(
  client: Client,
  seat: Seat,
  cancelled: () => boolean,
) {
  const start = Date.now();
  let refusals = 0;
  do {
    try {
      return await synced(await client.reconnect<T>(seat.token));
    } catch (e) {
      // El servidor puede tardar unos segundos en notar el corte.
      const early =
        (e as { code?: number }).code !== gone && Date.now() - start < 12_000;
      if (answered(e) && !early) {
        try {
          return await synced(await enterAgain<T>(client, seat));
        } catch (again) {
          if (answered(again) && ++refusals > 5) return;
        }
      }
    }
    await new Promise((done) => setTimeout(done, 1000));
  } while (Date.now() - start < 60_000 && !cancelled());
}
// La sala de carrera no es utilizable hasta recibir su estado.
async function synced<T>(room: Room<T>) {
  if (room.serializerId === "schema")
    await new Promise<void>((done) => {
      room.onStateChange.once(() => done());
      setTimeout(done, 3000);
    });
  return room;
}
