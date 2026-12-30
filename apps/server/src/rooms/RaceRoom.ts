import { Round } from "../game/round.js";
import { Room, type Client, type AuthContext } from "@colyseus/core";
import {
  capacity,
  tracks,
  skins,
  type SkinId,
  maps,
  type MapId,
  modes,
  type Mode,
  type Power,
  Race,
  Runner,
  type Input,
} from "shared";
import { register, rooms, allow } from "./registry.js";
import { grace, onEmote } from "./social-tools.js";
export class RaceRoom extends Room<Race> {
  state = new Race();
  maxClients = capacity;
  round!: Round;
  get sim() {
    return this.round.sim;
  }
  private creator = "";
  private sessions = new Map<
    string,
    { seq: number; last: number; start: number; count: number }
  >();
  async onCreate(opts: {
    ticket?: string;
    mapId?: MapId;
    mode?: Mode;
    target?: number;
    difficulty?: number;
    resume?: string;
    track?: number;
  }) {
    // Una sala recuperada no tiene creador: entra quien traiga su código.
    const resumed = /^[A-Z2-9]{6}$/.test(opts.resume ?? "")
      ? opts.resume
      : undefined;
    if (
      !resumed &&
      (typeof opts.ticket !== "string" || !/^[a-f0-9]{32}$/.test(opts.ticket))
    )
      throw Error("Reserva inválida");
    const id = opts.mapId ?? "pasarela";
    if (typeof id !== "string" || !Object.hasOwn(maps, id))
      throw Error("Mapa inválido");
    this.state.mapId = id;
    const { mode = "free", target = 0, difficulty = 1 } = opts;
    if (
      typeof mode !== "string" ||
      !Object.hasOwn(modes, mode) ||
      ![0, 8, 16, 32].includes(target) ||
      ![0, 1, 2].includes(difficulty)
    )
      throw Error("Opciones inválidas");
    this.state.mode = mode;
    this.state.target = target;
    this.round = new Round(this.state, difficulty);
    this.onMessage("start", (c) => this.round.command(c.sessionId, "start"));
    this.onMessage("restart", (c) =>
      this.round.command(c.sessionId, "restart"),
    );
    this.onMessage("ready", (c, id: number) =>
      this.round.ready(c.sessionId, id),
    );
    this.onMessage("cast", (c, k: Power) => this.round.cast(c.sessionId, k));
    const danced = new Map<string, number>();
    this.onMessage("dance", (c) => {
      const now = Date.now();
      if (
        !["free", "lobby"].includes(this.state.phase) ||
        now - (danced.get(c.sessionId) || 0) < 1000
      )
        return;
      danced.set(c.sessionId, now);
      this.broadcast("dance", c.sessionId);
    });
    onEmote(this, (c) => this.state.players.get(c.sessionId)?.name);
    // Cualquier jugador cambia la música y la oyen todos.
    this.onMessage("track", (_, n: number) => {
      if (Number.isInteger(n) && n >= 0 && n < tracks.length)
        this.state.track = n;
    });
    this.creator = resumed ? "" : opts.ticket!;
    if (tracks[opts.track!] !== undefined) this.state.track = opts.track!;
    await this.setPrivate(true);
    this.state.code = register(this.roomId, resumed);
    this.onMessage("hello", (c) => c.send("difficulty", difficulty));
    this.setPatchRate(50);
    this.onMessage("input", (c, msg: Input) => {
      const session = this.sessions.get(c.sessionId);
      if (!session || !["free", "lobby", "racing"].includes(this.state.phase)) return;
      const now = performance.now();
      if (now - session.start >= 1000) {
        session.start = now;
        session.count = 0;
      }
      if (
        ++session.count > 40 ||
        !msg ||
        !Number.isSafeInteger(msg.seq) ||
        msg.seq <= session.seq ||
        msg.seq > 4294967295 ||
        !Number.isFinite(msg.x) ||
        !Number.isFinite(msg.z) ||
        Math.hypot(msg.x, msg.z) > 1.00001 ||
        typeof msg.jump !== "boolean"
      )
        return;
      session.seq = msg.seq;
      session.last = now;
      const p = this.sim.players.get(c.sessionId)!;
      p.input = {
        seq: msg.seq,
        x: msg.x,
        z: msg.z,
        jump: p.input.jump || msg.jump,
      };
    });
    let elapsed = 0;
    this.setSimulationInterval((dt) => {
      const now = performance.now();
      for (const [id, s] of this.sessions)
        if (now - s.last > 250) {
          const input = this.sim.players.get(id)!.input;
          input.x = input.z = 0;
          input.jump = false;
        }
      const before = this.sim.tick;
      elapsed = Math.min(5, elapsed + dt * 0.06);
      while (elapsed >= 1) {
        this.round.step();
        elapsed--;
      }
      if (before === this.sim.tick) return;
      this.state.tick = this.sim.tick;
      for (const key of this.state.drops.keys())
        if (!this.sim.drops.has(key)) this.state.drops.delete(key);
      for (const [key, start] of this.sim.drops)
        // Una casilla repuesta y pisada en el mismo paso cambia de tick.
        if (this.state.drops.get(key) !== start)
          this.state.drops.set(key, start);
      for (const [id, p] of this.sim.players) {
        const r = this.state.players.get(id)!;
        Object.assign(r, p.body.translation(), {
          jumps: p.jumps,
          yaw: p.yaw,
          grounded: p.grounded,
          diving: p.diving,
          respawn: p.respawn,
          finish: p.finish,
          stunned: p.stunUntil > this.sim.tick,
          ack: this.sessions.get(id)?.seq ?? 0,
        });
      }
    }, 1000 / 60);
  }
  onAuth(_: Client, o: any, ctx: AuthContext) {
    if (
      !allow(String(ctx.ip)) ||
      (o?.skinId !== undefined &&
        (typeof o.skinId !== "string" || !Object.hasOwn(skins, o.skinId))) ||
      typeof o?.name !== "string" ||
      !o.name.trim() ||
      o.name.trim().length > 16 ||
      /[\p{Cc}\p{Cf}]/u.test(o.name)
    )
      return false;
    return this.creator
      ? o.ticket === this.creator
      : o.code === this.state.code;
  }
  onJoin(c: Client, o: { name: string; skinId?: SkinId }) {
    const r = new Runner();
    r.skinId = o.skinId ?? "brisa";
    r.name = o.name.trim();
    for (
      let i = 2;
      [...this.state.players.values()].some((a) => a.name === r.name);
      i++
    )
      r.name = o.name.trim().slice(0, 12) + " #" + i;
    this.round.join(c.sessionId, r);
    if (!this.state.host) this.state.host = c.sessionId;
    this.creator = "";
    this.sessions.set(c.sessionId, {
      seq: 0,
      last: 0,
      start: performance.now(),
      count: 0,
    });
    this.broadcast("notice", r.name + " entró", { except: c });
  }
  onBeforeShutdown() {
    void this.disconnect(4001);
  }
  async onLeave(c: Client, consented?: boolean) {
    if (consented === false) {
      try {
        await this.allowReconnection(c, grace);
        // Tras recargar, el cliente vuelve a numerar desde cero.
        const session = this.sessions.get(c.sessionId);
        if (session) session.seq = 0;
        return;
      } catch {
        /* No volvió a tiempo. */
      }
    }
    const name = this.state.players.get(c.sessionId)?.name;
    if (name) this.broadcast("notice", name + " salió", { except: c });
    this.sessions.delete(c.sessionId);
    this.round.leave(c.sessionId);
  }
  onDispose() {
    rooms.delete(this.state.code);
    this.round?.sim.dispose();
  }
}
