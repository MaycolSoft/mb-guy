import { Client, type Room } from "@colyseus/sdk";

export type Online = { id: string; name: string };
export type Invite = { from: string; code: string };
type State = { me: string; players: Online[]; invite?: Invite };

let state: State = { me: "", players: [] };
let room: Room | undefined;
let connecting = false;
let sent = "";
const listeners = new Set<() => void>();
function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((f) => f());
}
export const social = {
  get: () => state,
  subscribe(f: () => void) {
    listeners.add(f);
    return () => void listeners.delete(f);
  },
  invite(to: string, code: string) {
    room?.send("invite", { to, code });
  },
  dismiss: () => set({ invite: undefined }),
};
// Sin nombre guardado también se aparece en la lista.
const guest = "Jugador " + Math.floor(100 + Math.random() * 900);
function savedName() {
  try {
    return localStorage.getItem("mb.name")?.trim().slice(0, 16) || guest;
  } catch {
    return guest;
  }
}
async function sync() {
  const name = savedName();
  if (connecting) return;
  if (room) {
    if (name !== sent) room.send("name", (sent = name));
    return;
  }
  connecting = true;
  try {
    const joined = await new Client(location.origin + "/game").joinOrCreate(
      "social",
      { name },
    );
    sent = name;
    joined.reconnection.enabled = false;
    room = joined;
    joined.onMessage("list", (players: Online[]) => set({ players }));
    joined.onMessage("invited", (invite: Invite) => set({ invite }));
    joined.onLeave(() => {
      room = undefined;
      set({ me: "", players: [] });
    });
    set({ me: joined.sessionId });
    joined.send("list");
  } catch {
    /* Se reintenta en el siguiente ciclo. */
  } finally {
    connecting = false;
  }
}
export function startSocial() {
  void sync();
  setInterval(() => void sync(), 2000);
}
