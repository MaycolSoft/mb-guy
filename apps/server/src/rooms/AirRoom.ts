import { randomUUID } from "node:crypto";
import { Room, type Client } from "@colyseus/core";
import {
  forward,
  islands,
  elevation,
  towers,
  neutral,
  tricks,
  paints,
  type Input,
  type Pilot,
  type Point,
  type Frame,
} from "shared/air";
import { airRooms } from "./registry.js";
import { Pickups } from "../game/pickups.js";
import { grace, onEmote } from "./social-tools.js";
const dt = 1 / 30;
const round = 180 * 30,
  rest = 8 * 30;
const clamp = (v: number, m = 1) => Math.max(-m, Math.min(m, v));
const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function aim(p: Pilot, q: Point) {
  const a = Math.atan2(p.x - q.x, p.z - q.z) - p.yaw;
  return {
    x: Math.atan2(Math.sin(a), Math.cos(a)),
    y: Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z)) - p.pitch,
  };
}
function terrain(p: Point) {
  if (p.y > 400) return false;
  if (
    p.y < 9 ||
    (Math.abs(p.x) < 55 &&
      Math.abs(p.z) < 164 &&
      p.y < (p.x > 20 && Math.abs(p.z - 30) < 32 ? 55 : 24))
  )
    return true;
  return (
    islands.some(
      (i) =>
        Math.abs(p.x - i.x) < 1.35 * i.radius &&
        Math.abs(p.z - i.z) < 1.35 * i.radius &&
        p.y < elevation(i, p.x, p.z) + 6,
    ) ||
    (p.y < 100 &&
      towers.some(
        (b) =>
          Math.abs(p.x - b.x) < 12 && Math.abs(p.z - b.z) < 12 && p.y < b.y + 5,
      ))
  );
}
type Fighter = Pilot & {
  /** Morro al empezar el loop. */
  entry: number;
  client?: string;
  input: Input;
  gun: number;
  shield: number;
};
function spawn(p: Fighter) {
  const a = Math.random() * Math.PI * 2;
  Object.assign(p, {
    x: Math.sin(a) * 1450,
    z: Math.cos(a) * 1450,
    y: 450 + Math.random() * 180,
    yaw: a,
    pitch: 0,
    climbRate: 0,
    flap: false,
    trick: 0,
    trickT: 0,
    rollDir: 1,
    loopCd: 0,
    rollCd: 0,
    entry: 0,
    bank: 0,
    hp: 100,
    cd: 0,
    gun: 0,
    wait: 0,
    shield: 2,
    guard: 0,
    grace: p.client ? 8 : 0,
    flareCd: 0,
    incoming: false,
    lock: -1,
    turbo: 0,
    input: neutral(),
    speed: 148,
  });
}
export class AirRoom extends Room {
  fighters: Fighter[] = [];
  shots: {
    id: number;
    owner: Fighter;
    kind: number;
    target?: Fighter;
    decoy?: Point;
    pos: Point;
    dir: Point;
    life: number;
  }[] = [];
  scores = [0, 0];
  events: Frame["events"] = [];
  pickups = new Pickups();
  tick = 0;
  serial = 0;
  teams = false;
  /** Sobrevive a reinicios: los clientes lo usan para volver a juntarse. */
  group = "";
  onCreate(o: any) {
    this.group = /^[a-f0-9-]{36}$/.test(o.group) ? o.group : randomUUID();
    this.maxClients = [10, 20, 32].includes(o.size) ? o.size : 10;
    this.teams = o.teams === true;
    for (let id = 0; id < this.maxClients; id++) {
      const p = {
        id,
        jet: id % 2,
        team: this.teams ? id % 2 : id,
        name: "IA " + (id + 1),
        kills: 0,
        input: neutral(),
      } as Fighter;
      spawn(p);
      this.fighters.push(p);
    }
    this.onMessage("fly", (client, m) => {
      const p = this.fighters.find((f) => f.client === client.sessionId);
      if (p && Number.isFinite(m?.x) && Number.isFinite(m.y))
        p.input = {
          x: clamp(m.x),
          y: clamp(m.y),
          flare: !!m.flare || p.input.flare,
          gun: !!m.gun,
          boost: !!m.boost || p.input.boost,
          rocket: !!m.rocket || p.input.rocket,
          seek: !!m.seek || p.input.seek,
          flap: !!m.flap,
          loop: !!m.loop || p.input.loop,
          roll: !!m.roll || p.input.roll,
        };
    });
    this.onMessage("hello", (c) => {
      const p = this.fighters.find((f) => f.client === c.sessionId);
      if (p) c.send("pilot", p.id);
      c.send("group", this.group);
    });
    onEmote(
      this,
      (c) => this.fighters.find((f) => f.client === c.sessionId)?.name,
    );
    this.setTimestep(() => this.step(), 1000 * dt);
    airRooms.add(this.roomId);
  }
  onDispose() {
    airRooms.delete(this.roomId);
  }
  onJoin(c: Client, o: any) {
    // Con invitación entra en ese equipo si hay hueco; si no, en el que tenga menos humanos.
    const humans = [0, 1].map(
      (team) => this.fighters.filter((f) => f.client && f.team === team).length,
    );
    const team =
      o.team === 0 || o.team === 1 ? o.team : Number(humans[1] < humans[0]);
    const free = this.fighters.filter((f) => !f.client);
    const p = (this.teams && free.find((f) => f.team === team)) || free[0];
    this.shots = this.shots.filter((s) => s.owner !== p && s.target !== p);
    p.client = c.sessionId;
    spawn(p);
    p.jet = Number(o.jet === 1);
    p.paint = Number.isInteger(o.paint) && paints[o.paint] ? o.paint : 0;
    p.name = String(o.name || "Piloto").slice(0, 14);
    p.kills = 0;
    p.input = neutral();
    if (o.friend) this.spawnNearFriend(p);
    c.send("pilot", p.id);
    this.broadcast("notice", p.name + " entró", { except: c });
  }
  /** El invitado aparece detrás de un amigo, protegido. */
  spawnNearFriend(p: Fighter) {
    const humans = this.fighters.filter((f) => f !== p && f.client && f.hp > 0);
    const host = humans.find((f) => f.team === p.team) ?? humans[0];
    if (!host) return;
    const back = 140,
      side = 45;
    p.x = host.x + Math.sin(host.yaw) * back + Math.cos(host.yaw) * side;
    p.z = host.z + Math.cos(host.yaw) * back - Math.sin(host.yaw) * side;
    p.y = Math.max(430, host.y);
    p.yaw = host.yaw;
    p.shield = 4;
  }
  onBeforeShutdown() {
    // No es una salida voluntaria: los clientes deben volver.
    void this.disconnect(4001);
  }
  onDrop(c: Client) {
    const p = this.fighters.find((f) => f.client === c.sessionId);
    if (!p) return;
    // Corte de red: se guarda su avión, protegido mientras tanto.
    p.input = neutral();
    p.shield = p.grace = grace;
    this.allowReconnection(c, grace);
  }
  onReconnect(c: Client) {
    const p = this.fighters.find((f) => f.client === c.sessionId);
    if (!p) return;
    p.input = neutral();
    p.shield = 2;
    p.grace = 3;
  }
  onLeave(c: Client) {
    const p = this.fighters.find((f) => f.client === c.sessionId);
    if (p) {
      this.broadcast("notice", p.name + " salió", { except: c });
      delete p.client;
      p.paint = 0;
      p.grace = 0;
      p.input = neutral();
      p.name = "IA " + (p.id + 1);
    }
  }
  step() {
    if (++this.tick > round) {
      if (this.tick >= round + rest) this.restart();
      else if ((this.tick - round) % 30 === 0) this.publish();
      return;
    }
    this.pickups.step(dt);
    const pursued = new Set<number>();
    for (const p of this.fighters) p.incoming = false;
    for (const p of this.fighters) {
      if (p.hp <= 0) {
        if ((p.wait -= dt) <= 0) spawn(p);
        continue;
      }
      p.shield -= dt;
      p.guard = Math.max(0, (p.guard ?? 0) - dt);
      p.grace = Math.max(0, p.grace - dt);
      p.flareCd = Math.max(0, p.flareCd - dt);
      p.turbo = Math.max(0, p.turbo - dt);
      const u = p.input;
      if (u.flare && p.flareCd === 0) {
        p.flareCd = 5;
        this.events.push({ kind: "flare", x: p.x, y: p.y, z: p.z });
      }
      u.flare = false;
      if (p.client && u.boost && p.turbo === 0) p.turbo = 5;
      const boosting = p.client ? p.turbo > 3 : false;
      u.boost = false;
      if (!p.client) u.gun = u.seek = u.boost = false;
      p.loopCd = Math.max(0, p.loopCd - dt);
      p.rollCd = Math.max(0, p.rollCd - dt);
      if (p.client && !p.trick) {
        if (u.loop && !p.loopCd) {
          p.trick = 1;
          p.trickT = tricks.loop;
          p.loopCd = 8;
          p.entry = p.pitch;
        } else if (u.roll && !p.rollCd) {
          p.trick = 2;
          p.trickT = tricks.roll;
          p.rollCd = 5;
          p.rollDir = u.x < 0 ? -1 : 1;
        }
      }
      u.loop = u.roll = false;
      p.flap = !!p.client && u.flap && !boosting && p.trick !== 1;
      p.lock = -1;
      let target: Fighter | undefined,
        best = Infinity;
      // En pleno loop no se apunta.
      if (p.trick !== 1) {
        for (const q of this.fighters) {
          if (q.team === p.team || q.hp <= 0 || q.trick === 2) continue;
          if (
            !p.client &&
            q.client &&
            (q.grace > 0 ||
              q.turbo > 3 ||
              pursued.has(q.id) ||
              (this.tick + q.id * 30) % 300 > 160)
          )
            continue;
          const a = aim(p, q),
            angle = Math.hypot(a.x, a.y),
            d = distance(p, q);
          if (
            p.client &&
            (angle > (u.gun && !u.seek ? 0.24 : 0.58) ||
              d > 1150 ||
              q.shield > 0 ||
              q.flareCd > 3.4)
          )
            continue;
          const cost = d + angle * (p.client ? 1500 : 450);
          if (cost < best) {
            target = q;
            best = cost;
          }
        }
        if (p.client && target) p.lock = target.id;
        if (!p.client && target) {
          if (target.client) pursued.add(target.id);
          const v = forward(target),
            lead = (distance(p, target) / 780) * target.speed;
          const a = aim(p, {
            x: target.x + lead * v.x,
            y: target.y + lead * v.y,
            z: target.z + lead * v.z,
          });
          u.x = clamp(-a.x * 3);
          u.y = p.y < 410 ? 1 : clamp(a.y * 4);
          u.gun =
            Math.hypot(a.x, a.y) < 0.13 &&
            best < 850 &&
            (!target.client || (this.tick + p.id * 13) % 75 < 27);
          u.seek =
            (!target.client ||
              (distance(p, target) > 550 &&
                target.flareCd <= 3.4 &&
                !this.shots.some((s) => s.target === target))) &&
            best < 760 &&
            Math.abs(a.x) < 0.35 &&
            Math.abs(a.y) < 0.3;
          u.boost = best > 1050;
        }
      }
      const radius = Math.hypot(p.x, p.z);
      const home = aim(p, { x: 0, y: 500, z: 0 });
      const assist = Math.max(0, Math.min(1, (radius - 2180) / 210));
      // Durante una maniobra las alas quedan niveladas y manda el servidor.
      const bank = p.trick
        ? 0
        : u.x * (1 - assist) - clamp(home.x * 2) * assist;
      p.bank +=
        (bank - p.bank) * (1 - Math.exp(-dt * (bank * p.bank <= 0 ? 9 : 6)));
      const turn = (p.jet ? 1.52 : 1.31) * (p.client ? 1 : 0.86);
      p.yaw -= p.bank * turn * (p.flap ? 1.45 : 1) * dt;
      const ceiling = clamp(Math.max(0, (p.y - 890) / 110));
      const rate =
        u.y * (1 - ceiling) -
        ceiling * 0.63 -
        p.pitch * (p.client ? 0.88 : 0.58);
      let progress = 0;
      if (p.trick) {
        p.trickT = Math.max(0, p.trickT - dt);
        if (p.trickT < 0.001) p.trickT = 0;
        const length = p.trick === 1 ? tricks.loop : tricks.roll;
        progress = 1 - p.trickT / length;
      }
      if (p.trick === 1) {
        // Vuelta completa: sin límite de morro y acaba nivelado.
        p.climbRate = p.trickT ? 1 : 0;
        p.pitch = p.trickT
          ? p.entry * (1 - progress) + Math.PI * 2 * progress
          : 0;
      } else {
        p.climbRate += (rate - p.climbRate) * (1 - Math.exp(-dt * 9));
        p.pitch = clamp(p.pitch + p.climbRate * dt, 0.96);
      }
      const cruise =
        (p.jet ? 142 : 158) *
        (1 - 0.085 * p.bank * p.bank - 0.09 * Math.sin(p.pitch));
      const desired =
        cruise *
        (p.client
          ? boosting
            ? 2.15
            : p.flap
              ? 0.66
              : 1
          : u.boost
            ? 1.32
            : 0.93);
      p.speed +=
        (desired - p.speed) * (1 - Math.exp(-dt * (boosting ? 3.1 : 1.85)));
      const v = forward(p);
      p.x += v.x * p.speed * dt;
      p.z += v.z * p.speed * dt;
      p.y += v.y * p.speed * dt;
      if (p.trick === 2) {
        const slide = 55 * Math.sin(Math.PI * progress) * p.rollDir * dt;
        p.x += Math.cos(p.yaw) * slide;
        p.z -= Math.sin(p.yaw) * slide;
      }
      if (p.trick && !p.trickT) p.trick = 0;
      if (terrain(p)) {
        this.destroy(p);
        continue;
      }
      // Solo las personas recogen poderes; los bots no los quitan.
      const power = p.client && this.pickups.collect(p);
      if (power) this.tell(p, power);
      p.cd = Math.max(0, p.cd - dt);
      p.gun -= dt;
      const kind = u.seek ? 2 : u.rocket ? 1 : 0;
      if ((kind && p.cd === 0) || (!kind && u.gun && p.gun <= 0)) {
        if (kind) p.cd = kind === 2 ? (p.client ? 2.6 : 6) : 1.6;
        else p.gun = p.client ? 0.095 : 0.21;
        // Lead a nearby target inside the human pilot's aiming cone.
        if (p.client && target && kind !== 2) {
          const a = aim(p, target);
          if (Math.hypot(a.x, a.y) < 0.24) {
            const lead =
              (distance(p, target) / (kind ? 580 : 830)) * target.speed;
            const heading = forward(target);
            for (const k of ["x", "y", "z"] as const)
              v[k] = target[k] + heading[k] * lead - p[k];
          }
        }
        this.shots.push({
          id: ++this.serial,
          kind,
          owner: p,
          pos: { x: p.x, y: p.y, z: p.z },
          dir: v,
          target: kind === 2 ? target : undefined,
          life: kind ? 3 : 1.15,
        });
      }
      u.seek = u.rocket = false;
    }
    this.shots = this.shots.filter((s) => {
      const { dir, pos, owner, kind } = s;
      // El tonel rompe el seguimiento del misil.
      if (s.target && (s.target.hp <= 0 || s.target.trick === 2))
        s.target = undefined;
      if (s.target && s.target.flareCd > 3.4) {
        const { x, y, z } = s.target;
        s.decoy = { x, y: y - 18, z };
        s.target = undefined;
        s.life = Math.min(s.life, 1.45);
      }
      if (s.decoy) {
        const d = distance(s.decoy, pos);
        if (d < 20) {
          this.events.push({ ...pos, kind: "boom" });
          return false;
        }
        for (const k of ["x", "y", "z"] as const)
          dir[k] = (s.decoy[k] - pos[k]) / d;
      }
      const target = s.target;
      if (target && target.hp > 0) {
        const d = distance(target, pos) || 1;
        for (const k of ["x", "y", "z"] as const)
          dir[k] += ((target[k] - pos[k]) / d - dir[k]) * 0.14;
      }
      const step =
        ((kind === 2 ? (owner.client ? 460 : 320) : kind ? 580 : 830) * dt) /
        (Math.hypot(dir.x, dir.y, dir.z) || 1);
      pos.x += dir.x * step;
      pos.y += dir.y * step;
      pos.z += dir.z * step;
      if (s.decoy) return (s.life -= dt) > 0;
      for (const q of this.fighters) {
        if (
          (!owner.client && q.grace > 0) ||
          q.team === owner.team ||
          q.hp <= 0 ||
          q.shield > 0 ||
          q.trick === 2 ||
          distance(q, pos) > (kind ? 32 : 24)
        )
          continue;
        q.hp -=
          !owner.client && q.client
            ? kind
              ? 22
              : 4
            : owner.client
              ? kind === 2
                ? 65
                : kind
                  ? 75
                  : 16
              : kind === 2
                ? 55
                : kind
                  ? 75
                  : 10;
        if (q.hp <= 0) {
          this.destroy(q);
          owner.kills++;
          this.tell(owner, "Derribaste a " + q.name);
          this.tell(q, owner.name + " te derribó");
          if (this.teams) this.scores[owner.team]++;
        } else this.events.push({ ...pos, kind: "hit" });
        return false;
      }
      return (s.life -= dt) > 0 && !terrain(pos);
    });
    for (const s of this.shots)
      if (s.target && s.target.hp > 0) s.target.incoming = true;
    if (this.tick % 2 === 0) this.publish();
  }
  publish() {
    const over = this.tick >= round;
    const frame: Frame = {
      humans: this.fighters.filter((p) => p.client).length,
      teams: this.teams,
      players: this.fighters.map(
        ({ client, input, shield, gun, entry, ...p }) => ({
          ...p,
          human: !!client,
        }),
      ),
      shots: over
        ? []
        : this.shots.map(({ id, pos, kind }) => ({ id, kind, ...pos })),
      scores: this.scores,
      time: Math.max(0, 180 - Math.floor(this.tick / 30)),
      next: over ? Math.ceil((round + rest - this.tick) / 30) : undefined,
      events: this.events,
      pickups: over ? [] : this.pickups.list(),
    };
    this.broadcast("frame", frame);
    this.events = [];
  }
  /** Revancha en la misma sala y con los mismos pilotos. */
  restart() {
    this.tick = 0;
    this.pickups.reset();
    this.scores = [0, 0];
    this.shots = [];
    this.events = [];
    for (const p of this.fighters) {
      p.kills = 0;
      spawn(p);
    }
    this.publish();
  }
  tell(p: Fighter, text: string) {
    this.clients?.find((c) => c.sessionId === p.client)?.send("notice", text);
  }
  destroy(p: Fighter) {
    p.hp = 0;
    p.wait = 3;
    this.events.push({ x: p.x, y: p.y, z: p.z, kind: "boom" });
  }
}
