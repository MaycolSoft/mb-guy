import { Scout } from "./scout.js";
import {
  arena,
  base,
  capacity,
  direction,
  gridRows,
  gridColumns,
  finalBoard,
  steer,
  idle,
  crates,
  crusherAutopilot,
  powers,
  Race,
  Runner,
  Simulation,
  roster,
  teams,
  war,
  type Power,
  type SkinId,
} from "shared";
const names =
  "Rayo Nube Kiwi Duna Pipo Kira Kai Coco Bimba Neo Sol Roco Eco Lima Churro Pixel Uma Taco Blas Nori Luz Bruno Mora Teo Zoe Axel Iris Azul Otto Nala Yuki".split(
    " ",
  );
const shuffle = () => [...roster].sort(() => Math.random() - 0.5);
const distance = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);
export class Round {
  sim: Simulation;
  private clock = 0;
  private results = new Map<string, string>();
  private arrivals = new Map<string, string>();
  private actions = new Map<string, Power>();
  private loaded = new Set<string>();
  /** Orden sorteado del catálogo: fija qué aspectos llevarán los bots. */
  private deck = shuffle();
  constructor(
    readonly state: Race,
    readonly difficulty = 1,
  ) {
    this.sim = new Simulation(state.mapId, war(state.mode));
    if (state.mode !== "free") state.phase = "lobby";
    this.draw();
  }
  /**
   * Publica un aspecto por cada bot previsto para que el móvil los precargue.
   * Sin repetir ni copiar a un humano mientras el catálogo alcance.
   */
  private draw() {
    const s = this.state;
    const humans = [...s.players.values()].filter((r) => !r.bot);
    const taken = new Set<string>(humans.map((r) => r.skinId));
    const free = this.deck.filter((id) => !taken.has(id));
    const pool = free.length ? free : this.deck;
    const bots =
      s.phase === "lobby" ? Math.min(capacity, s.target) - humans.length : 0;
    s.botSkins = Array.from(
      { length: Math.max(0, bots) },
      (_, i) => pool[i % pool.length],
    ).join();
  }
  private scouts = new Map<string, Scout>();
  private previousLane?: number;
  reset() {
    const s = this.state;
    this.scouts.clear();
    this.sim.dispose();
    this.sim = new Simulation(s.mapId, war(s.mode), this.previousLane);
    s.tick = 0;
    s.seconds = 0;
    s.outcome = "";
    s.departed.clear();
    s.drops.clear();
    s.boxes.clear();
    this.results.clear();
    this.actions.clear();
    this.loaded.clear();
    this.arrivals.clear();
    let slot = 0;
    for (const [id, r] of s.players) {
      const p = this.sim.add(id, slot++);
      if (s.mode === "race") p.body.collider(0).setCollisionGroups(0x00010003);

      if (s.mode === "race" && s.mapId === "fuga" && r.bot) {
        this.scouts.set(id, new Scout(p.slot));
        const v = p.body.translation();
        p.body.setTranslation(
          {
            ...v,
            x: v.x + (Math.random() - 0.5) * 0.22,
            z: v.z + (Math.random() - 0.5) * 0.38,
          },
          true,
        );
      }
      Object.assign(r, p.body.translation(), {
        yaw: p.yaw,
        team: teams(s.mode) ? (p.slot % 2) + 1 : 0,
        flag: false,
        hit: 0,
        readyAt: 0,
        out: false,
        cast: 0,
        power: "",
        respawn: 0,
        finish: false,
        place: 0,
        finishTick: 0,
        diving: false,
        jumps: 0,
        grounded: false,
        stunned: false,
      });
    }
  }
  /** Añade un humano, también con la partida empezada. */
  join(id: string, r: Runner) {
    const s = this.state,
      playing = !["free", "lobby"].includes(s.phase);
    // En partida ocupa el puesto de un bot que aún compite, mejor si viste igual.
    const rivals = playing
      ? [...s.players].filter(([, p]) => p.bot && !p.out && !p.place && !p.flag)
      : [];
    const bot = rivals.find(([, p]) => p.skinId === r.skinId) ?? rivals[0];
    const used = new Set([...this.sim.players.values()].map((p) => p.slot));
    const slot = bot
      ? this.sim.players.get(bot[0])!.slot
      : Array.from({ length: capacity }, (_, i) => i).find((i) => !used.has(i));
    if (slot === undefined) throw Error("Sala llena");
    if (bot) {
      this.sim.remove(bot[0]);
      this.scouts.delete(bot[0]);
      this.actions.delete(bot[0]);
      s.players.delete(bot[0]);
    }
    const p = this.sim.add(id, slot);
    if (playing && s.mode === "race")
      p.body.collider(0).setCollisionGroups(0x00010003);
    if (playing && teams(s.mode)) {
      const blue = [...s.players.values()].filter((a) => a.team === 1).length;
      r.team = bot ? bot[1].team : blue * 2 <= s.players.size ? 1 : 2;
    }
    // Con el suelo ya hundiéndose solo se puede mirar hasta la revancha.
    if (s.phase === "racing" && s.mode === "floor" && this.sim.tick >= 900) {
      r.out = true;
      p.body.setEnabled(false);
    }
    Object.assign(r, p.body.translation(), { yaw: p.yaw });
    s.players.set(id, r);
    // En partida se conserva la lista: los bots no cambian de aspecto.
    if (s.phase === "lobby") this.draw();
  }
  lobby() {
    for (const [id, r] of this.state.players)
      if (r.bot) this.state.players.delete(id);
    this.state.phase = "lobby";
    this.deck = shuffle();
    this.draw();
    this.reset();
  }
  command(id: string, cmd: string) {
    const s = this.state;
    if (id !== s.host) return;
    if (cmd === "restart" && s.phase === "results") {
      this.lobby();
      return;
    }
    if (
      cmd !== "start" ||
      s.phase !== "lobby" ||
      Math.max(s.players.size, s.target) < 2
    )
      return;
    const pool = [...names];
    this.draw();
    const looks = s.botSkins.split(",") as SkinId[];
    let next = 0;
    while (s.players.size < Math.min(capacity, s.target)) {
      const r = new Runner();
      r.bot = true;
      r.name =
        "◇ " + pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      r.skinId = looks[next++];
      s.players.set("bot:" + s.players.size, r);
    }
    this.reset();
    if (s.mapId === "fuga" && s.mode === "race")
      this.previousLane = this.sim.crossing(0)[0];
    s.roundId++;
    // Nadie cuenta hasta que los móviles pinten la pista (tope 25 s).
    s.phase = "loading";
    s.seconds = 25;
    this.clock = 1500;
  }
  ready(id: string, roundId: number) {
    const s = this.state;
    if (s.phase === "loading" && roundId === s.roundId && s.players.has(id))
      this.loaded.add(id);
  }
  leave(id: string) {
    const s = this.state,
      r = s.players.get(id);
    if (
      s.phase === "racing" &&
      r &&
      !this.results.has(id) &&
      !this.arrivals.has(id)
    )
      this.results.set(id, r.name + " · abandono");
    if (
      r &&
      s.mode === "race" &&
      (s.phase === "racing" || s.phase === "results")
    ) {
      s.departed.set(
        id,
        Object.assign(new Runner(), {
          name: r.name,
          skinId: r.skinId,
          place: r.place,
          finishTick: r.finishTick,
          out: !r.place && s.phase === "racing",
          x: r.x,
          z: r.z,
        }),
      );
    }
    s.players.delete(id);
    this.sim.remove(id);
    this.actions.delete(id);
    if (s.host === id)
      s.host = [...s.players].find(([, p]) => !p.bot)?.[0] ?? "";
    if (["loading", "countdown"].includes(s.phase) && s.players.size < 2)
      this.lobby();
    else if (s.phase === "lobby") this.draw();
  }
  cast(id: string, key: Power) {
    const r = this.state.players.get(id);
    if (
      !r ||
      r.out ||
      !this.sim.battle ||
      this.state.phase !== "racing" ||
      !r.power ||
      r.power !== key ||
      this.actions.has(id)
    )
      return;
    this.actions.set(id, key);
  }
  enemies(id: string) {
    const r = this.state.players.get(id)!;
    return [...this.state.players].filter(
      ([other, t]) => other !== id && !t.out && (!r.team || t.team !== r.team),
    );
  }
  attack(id: string, key: Power) {
    const s = this.state,
      r = s.players.get(id)!,
      p = this.sim.players.get(id)!,
      tick = this.sim.tick;
    if (
      r.out ||
      r.power !== key ||
      p.lockedUntil > tick ||
      tick < r.readyAt ||
      p.body.translation().y < 0
    )
      return;
    const { delay, range, force, lift } = powers[key];
    r.readyAt = tick + delay;
    r.cast = tick;
    const pos = p.body.translation();
    const targets = this.enemies(id)
      .map(([other, t]) => {
        const q = this.sim.players.get(other)!,
          v = q.body.translation();
        const d = distance(pos, v),
          dx = (v.x - pos.x) / (d || 1),
          dz = (v.z - pos.z) / (d || 1);
        return {
          q,
          t,
          d,
          dx,
          dz,
          height: Math.abs(pos.y - v.y),
          dot: dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw),
        };
      })
      .filter(
        (a) =>
          a.d <= range &&
          a.height < 1.65 &&
          (key === "hammer" || a.dot > (key === "bat" ? -0.2 : 0.18)),
      )
      .sort((a, b) => a.d - b.d);
    for (const { q, t, dx, dz } of targets) {
      t.hit = tick;
      q.diving = q.canDive = false;
      q.grace = 0;
      q.lockedUntil = tick + 17;
      q.body.setLinvel({ x: dx * force, y: lift, z: dz * force }, true);
      if (key === "punch") break;
    }
  }
  available(box: (typeof crates)[number]) {
    return (
      !this.sim.drops.has(box.id) &&
      (this.state.boxes.get(box.id) ?? 0) <= this.sim.tick
    );
  }
  pickup(r: Runner, pos: { x: number; y: number; z: number }) {
    if (r.cast && this.sim.tick - r.cast < 24) return;
    for (const box of crates) {
      if (
        box.weapon === r.power ||
        !this.available(box) ||
        Math.abs(pos.y - box.y - 0.85) > 0.95 ||
        distance(pos, box) > 1.32
      )
        continue;
      this.state.boxes.set(box.id, this.sim.tick + 360);
      r.power = box.weapon;
      r.cast = 0;
      break;
    }
  }
  bot(id: string, r: Runner) {
    const sim = this.sim,
      p = sim.players.get(id)!,
      v = p.body.translation(),
      { x, z } = v;
    const a = p.input,
      level = this.difficulty;
    const driver = sim.mapId === "fuga" ? this.scouts.get(id) : undefined;
    if (
      sim.tick <
      (driver?.reaction ?? 15 + ((p.slot * 13) % 40)) + (2 - level) * 15
    )
      return;
    if (sim.battle) {
      if (sim.tick < 95 - level * 20 + (p.slot % 5) * 6) return;
      let goal = { x: 0, z: 0 },
        best = Infinity;
      for (const [other] of this.enemies(id)) {
        const target = sim.players.get(other)!.body.translation(),
          d = distance(v, target);
        if (d < best) {
          best = d;
          goal = target;
        }
      }
      if (r.power && sim.tick < 210 && !r.flag)
        goal = { x: 0, z: Math.sign(z) * 3 };
      if (!r.power && !r.flag) {
        let nearest = Infinity;
        for (const box of crates) {
          const d = distance(box, v);
          if (this.available(box) && d < nearest) {
            nearest = d;
            goal = box;
          }
        }
      }
      if (this.state.mode === "flag" && (r.flag || (r.power && p.slot % 4 < 2)))
        goal = { x: base(r.team) * (r.flag ? 1 : -1), z: 0 };
      if (
        (Math.abs(x) > 7 || Math.abs(goal.x) > 7) &&
        Math.abs(x - goal.x) > 2
      ) {
        const side = Math.abs(x) > 7 ? Math.sign(x) : Math.sign(goal.x);
        if (x * side > 9 !== goal.x * side > 9) {
          const bridge =
            this.state.mode === "flag"
              ? 0
              : Math.abs(z) > 8
                ? Math.sign(z) * 12
                : 0;
          goal = { x: Math.abs(z - bridge) > 0.45 ? x : goal.x, z: bridge };
        }
      }
      if (this.state.mode === "floor" && sim.tick > 900 && Math.hypot(x, z) > 4)
        goal = { x: 0, z: 0 };
      const dir = direction(goal.x - x, goal.z - z);
      Object.assign(a, dir);
      if (
        r.power &&
        sim.tick > 210 &&
        best < powers[r.power].range &&
        Math.random() < 0.26 + level * 0.1
      )
        this.cast(id, r.power);
      if (
        p.grounded &&
        ((Math.abs(x) < 4.6 && Math.abs(Math.abs(z) - 4.8) < 2.5) ||
          (Math.abs(Math.abs(x) - 3) < 2 && Math.abs(Math.abs(z) - 9) < 2.4) ||
          Math.random() < 0.012)
      )
        a.jump = true;
      return;
    }
    const map = sim.mapId;
    const lane = driver?.line ?? 0;
    if (map === "fuga" && this.lastBoard(id, p, level)) return;
    const gate = map === "fuga" && crusherAutopilot(x, z, sim.tick);
    if (gate) {
      Object.assign(a, gate);
      return;
    }
    const turn = steer(map, x, z, p.grounded, driver?.bend, lane);
    if (turn) {
      Object.assign(a, turn);
      return;
    }
    let target = 0,
      wait = false;
    const progress = -z;
    if (map === "senda" || map === "fuga") {
      if (progress <= 19) {
        // Fan out within the ramp, with a stable passing line per runner.
        a.x = driver
          ? Math.max(
              -0.56,
              Math.min(
                0.56,
                (Math.max(
                  -4,
                  Math.min(4, (p.slot % 8) + 0.5 - 4 + driver.line * 0.65),
                ) -
                  x) *
                  0.35,
              ),
            )
          : 0;
        a.z = -(0.8 + 0.02 * (p.slot % 7) + 0.035 * level);
        return;
      }
      const rows = gridRows[map],
        row = Math.floor((progress - 24) / 3);
      if (progress > 19 && row < rows) {
        if (row + 1 < rows) {
          if (p.falling) {
            Object.assign(a, idle());
            return;
          }
          let scout = this.scouts.get(id);
          if (!scout) {
            scout = new Scout(p.slot);
            this.scouts.set(id, scout);
          }
          const nearby = [];
          for (const q of sim.players.values())
            if (q !== p && !q.falling && !q.finish)
              nearby.push(q.body.translation());
          Object.assign(
            a,
            scout.move(
              v,
              sim.tick,
              sim.drops,
              nearby,
              map === "fuga" ? 3 : 2,
              level,
              gridColumns[map],
            ),
          );
          return;
        }
        target = x;
      }
      if (progress >= 24 + rows * 3 && progress < 28 + rows * 3)
        wait = Math.abs(x) > 1;
    } else if (map === "coral") target = 1.25;
    else if (map === "hielo") target = 1;
    else if (map === "pasarela") target = 1.5;
    else if (map === "vuelo") target = progress < 61 ? 2 : -1;
    a.x = Math.abs(target - x) > 0.14 ? Math.sign(target - x) : 0;
    a.z = wait ? 0 : -(0.8 + level * 0.1);
    const obstacles =
      map === "vuelo"
        ? [58, 66, 160]
        : map === "hielo"
          ? [31, 38]
          : map === "pasarela"
            ? [30, 38]
            : map === "coral"
              ? [28, 38]
              : [33 + 3 * gridRows[map]];
    if (
      p.grounded &&
      obstacles.some((n) => n - progress > 0 && n - progress < 2.3)
    )
      a.jump = true;
  }
  // Estampida es más larga y tiene más trampas.
  private get limit() {
    return this.state.mode === "race" && this.state.mapId === "fuga"
      ? 180
      : 120;
  }
  // Tablero junto a la meta: otro explorador con las filas desplazadas.
  private lastBoard(
    id: string,
    p: NonNullable<ReturnType<Simulation["players"]["get"]>>,
    level: number,
  ) {
    const sim = this.sim,
      { x, z } = p.body.translation();
    const end = finalBoard.z - 3 * finalBoard.rows;
    if (z > finalBoard.z + 4 || z <= end) return false;
    if (p.falling) {
      Object.assign(p.input, idle());
      return true;
    }
    // Desde la última fila se sigue recto: girar haría caer.
    if (z <= end + 3) {
      Object.assign(p.input, { x: 0, z: -1, jump: false });
      return true;
    }
    const shift = finalBoard.z + 24;
    let scout = this.scouts.get(id + "/final");
    if (!scout) {
      scout = new Scout(p.slot);
      this.scouts.set(id + "/final", scout);
    }
    const nearby = [];
    for (const q of sim.players.values()) {
      const at = q.body.translation();
      if (q !== p && !q.falling && !q.finish)
        nearby.push({ x: at.x, z: at.z - shift });
    }
    const first = gridRows.fuga * gridColumns.fuga;
    Object.assign(
      p.input,
      scout.move(
        { x, z: z - shift },
        sim.tick,
        {
          get: (tile) => sim.drops.get("tileGrid" + (+tile.slice(8) + first)),
          size: sim.drops.size,
        },
        nearby,
        3,
        level,
        gridColumns.fuga,
      ),
    );
    return true;
  }
  end(title: string) {
    this.state.phase = "results";
    this.state.seconds = 0;
    const lines = [...this.arrivals.values(), ...this.results.values()];
    this.state.outcome = [title, ...lines].join("\n");
  }
  step() {
    const s = this.state,
      sim = this.sim;
    if (s.phase === "free" || s.phase === "lobby") {
      sim.step();
      return;
    }
    if (s.phase === "loading") {
      s.seconds = Math.ceil(--this.clock / 60);
      // Quien pierde la conexión sigue contando hasta el tope, por si vuelve.
      const waiting = [...s.players].some(
        ([id, r]) => !r.bot && !this.loaded.has(id),
      );
      if (!waiting || this.clock <= 0) {
        s.phase = "countdown";
        s.seconds = 5;
        this.clock = 300;
      }
      return;
    }
    if (s.phase === "countdown") {
      s.seconds = Math.ceil(--this.clock / 60);
      if (!this.clock) {
        s.phase = "racing";
        s.seconds = this.limit;
      }
      return;
    }
    if (s.phase !== "racing") return;
    for (const [id, r] of s.players) {
      const p = sim.players.get(id)!;
      if (r.out || p.finish) {
        p.input = idle();
        continue;
      }
      if (sim.battle && p.lockedUntil <= sim.tick)
        this.pickup(r, p.body.translation());
      if (r.bot && sim.tick % 5 === p.slot % 5) this.bot(id, r);
    }
    for (const [id, key] of this.actions) this.attack(id, key);
    this.actions.clear();
    sim.step();
    const tick = sim.tick;
    s.seconds = Math.max(0, this.limit - Math.floor(tick / 60));
    if (s.mode === "floor" && tick % 900 === 0)
      for (const tile of arena)
        if (tile.ring === 6 - tick / 900) sim.collapse(tile.id);
    const alive: Runner[] = [];
    for (const [id, r] of s.players) {
      const p = sim.players.get(id)!;
      if (r.out || this.results.has(id) || this.arrivals.has(id)) continue;
      if (!sim.battle && p.finish) {
        r.place = this.arrivals.size + 1;
        r.finishTick = tick;
        r.finish = true;
        this.arrivals.set(
          id,
          this.arrivals.size +
            1 +
            ". " +
            r.name +
            " · " +
            (tick / 60).toFixed(2) +
            " s",
        );
        p.body.setEnabled(false);
        continue;
      }
      if (sim.battle && p.respawn !== r.respawn) {
        r.respawn = p.respawn;
        r.flag = false;
        r.power = "";
        r.cast = r.hit = r.readyAt = 0;
        if (s.mode !== "flag") {
          r.out = true;
          p.body.setEnabled(false);
          this.results.set(id, r.name + " · fuera");
          continue;
        }
      }
      if (s.mode === "flag") {
        const pos = p.body.translation();
        if (
          pos.y > 0 &&
          pos.y < 3 &&
          distance(pos, { x: base(r.team) * (r.flag ? 1 : -1), z: 0 }) < 1.7
        ) {
          if (r.flag) {
            this.end((r.team === 1 ? "Azul" : "Rojo") + " gana · " + r.name);
            return;
          }
          if (![...s.players.values()].some((t) => t.team === r.team && t.flag))
            r.flag = true;
        }
      }
      alive.push(r);
    }
    if (!sim.battle) {
      if (!alive.length || !s.seconds) {
        for (const [id, r] of s.players)
          if (!this.results.has(id) && !this.arrivals.has(id))
            this.results.set(id, r.name + " · tiempo agotado");
        this.end(this.arrivals.size ? "Clasificación" : "Sin ganador");
      }
    } else if (!alive.length) this.end("Empate");
    else if (teams(s.mode) && alive.every((t) => t.team === alive[0].team))
      this.end(alive[0].team === 1 ? "Gana Azul" : "Gana Rojo");
    else if (alive.length === 1) this.end("Gana " + alive[0].name);
    else if (!s.seconds) this.end("Empate · tiempo agotado");
  }
}
