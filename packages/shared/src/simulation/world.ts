import { arena, start, sweepers, obstaclePose } from "../arena.js";
import R from "@dimforge/rapier3d-compat";
import {
  stunTicks,
  stunImmunity,
  crusherHit,
  toyHit,
  ballLanes,
  ballPose,
  ballRadius,
} from "../maps/estampida.js";
import { spawn, direction, idle, canRoll, recoveryTicks, rollTicks } from "./player.js";
import {
  layouts,
  tracksByMap,
  hazards,
  circuits,
  type Hazard,
  gridRows,
  gridColumns,
  gridX,
  finalBoard,
  rowAt,
  stampedeCheckpointInterval,
  type MapId,
  warningTicks,
  restoreTicks,
  barrierX,
} from "../maps/pasarela.js";
import { obstacleAt, type Obstacle } from "../maps/track.js";
export const ready = R.init();
function player(world: R.World, slot: number) {
  const p = spawn(slot);
  const body = world.createRigidBody(
    R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).lockRotations(),
  );
  world.createCollider(
    R.ColliderDesc.capsule(0.45, 0.35)
      .setFriction(0)
      .setCollisionGroups(0x00010002),
    body,
  );
  return {
    body,
    slot,
    input: idle(),
    grounded: false,
    falling: false,
    lockedUntil: 0,
    stunUntil: 0,
    lastBoard: false,
    grace: 0,
    slideUntil: 0,
    yaw: Math.PI,
    canDive: false,
    diving: false,
    landing: 0,
    jumps: 0,
    sliding: false,
    flying: false,
    checkpoint: 0,
    returnPoint: undefined as { x: number; y: number; z: number } | undefined,
    boosted: false,
    turn: -1,
    respawn: 0,
    finish: false,
  };
}
export class Simulation {
  world = new R.World({ x: 0, y: -20, z: 0 });
  players = new Map<string, ReturnType<typeof player>>();
  tick = 0;
  private elapsed = 0;
  private barrierZ = -38;
  private obstacles: { h: Hazard | Obstacle; body: R.RigidBody }[] = [];
  moving!: R.RigidBody;
  goal!: R.Collider;
  drops = new Map<string, number>();
  private safe = new Set<string>();
  private surfaces = new Map<number, string>();
  private tiles = new Map<string, R.Collider>();
  constructor(
    public readonly mapId: MapId = "pasarela",
    readonly battle = false,
    previousLane?: number,
  ) {
    this.world.timestep = 1 / 60;
    if (!battle && mapId === "fuga") {
      const width = 3;
      const columns = gridColumns[mapId],
        lefts = columns - width + 1;
      const random = (n: number) => Math.floor(Math.random() * n);
      let column;
        // Salida en la zona central, distinta de la ronda anterior.
        column =
          previousLane === undefined
            ? 3 + random(8)
            : 3 + ((previousLane - 2 + random(7)) % 8);
      let bend = column,
        paused = true;
      const rows =
        gridRows.fuga + finalBoard.rows;
      for (let row = 0; row < rows; row++) {
        if (row === gridRows[mapId]) bend = column = random(lefts);
        // Destinos lejanos al azar, con alguna parada corta: ningún carril
          // recto sirve y la ruta no se puede adivinar.
          let turned = false;
          if (column === bend) {
            do bend = random(lefts);
            while (Math.abs(bend - column) < 4);
            turned = true;
          }
          const pause: boolean = !paused && !turned && Math.random() < 0.2;
          if (row > 0 && row !== gridRows.fuga && !pause) column += Math.sign(bend - column);
          paused = pause || turned;
        for (let i = 0; i < width; i++)
          this.safe.add("tileGrid" + (columns * row + column + i));
      }
    }
    if (battle) this.world.gravity = { x: 0, y: -24, z: 0 };
    const obstacles = battle ? sweepers : mapId === "fuga" ? hazards(mapId) : tracksByMap[mapId].obstacles;
    for (const h of obstacles) {
      const { x, y, z, yaw } = "period" in h ? obstacleAt(h, 0) : obstaclePose(h, 0, battle);
      const body = this.world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased()
          .setTranslation(x, y, z)
          .setRotation({
            x: 0,
            y: Math.sin(yaw / 2),
            z: 0,
            w: Math.cos(yaw / 2),
          }),
      );
      const [w, height, d] = h.size;
      this.world.createCollider(
        ("period" in h && h.kind === "roller"
          ? // Rodillo de pista: tumbado a lo ancho, diámetro = alto.
            R.ColliderDesc.cylinder(w / 2, height / 2).setRotation({
              x: 0,
              y: 0,
              z: Math.SQRT1_2,
              w: Math.SQRT1_2,
            })
          : h.kind === "rotor" && !battle
          ? R.ColliderDesc.capsule((w - height) / 2, height / 2).setRotation({
              x: 0,
              y: 0,
              z: Math.SQRT1_2,
              w: Math.SQRT1_2,
            })
          : h.kind === "roller"
            ? R.ColliderDesc.cylinder(d / 2, 0.5).setRotation({
                x: Math.SQRT1_2,
                y: 0,
                z: 0,
                w: Math.SQRT1_2,
              })
            : R.ColliderDesc.cuboid(w / 2, height / 2, d / 2)
        ).setFriction(0.2).setSensor("period" in h && h.kind !== "lift"),
        body,
      );
      this.obstacles.push({ h, body });
    }
    for (const { id, size, center, rotation } of battle
      ? arena
      : layouts[mapId]) {
      const desc =
        id === "moving"
          ? R.RigidBodyDesc.kinematicPositionBased()
          : R.RigidBodyDesc.fixed();
      const body = this.world.createRigidBody(
        desc.setTranslation(...center).setRotation({
          x: Math.sin(rotation / 2),
          w: Math.cos(rotation / 2),
          y: 0,
          z: 0,
        }),
      );
      const collider = this.world.createCollider(
        R.ColliderDesc.cuboid(size[0] / 2, size[1] / 2, size[2] / 2).setSensor(
          id === "goal",
        ),
        body,
      );
      this.surfaces.set(collider.handle, id);
      if (battle || id.startsWith("tile")) this.tiles.set(id, collider);
      if (id === "moving") {
        this.moving = body;
        this.barrierZ = center[2];
      }
      if (id === "goal") this.goal = collider;
    }
  }
  add(id: string, slot: number) {
    const p = player(this.world, slot);
    if (this.battle) {
      p.body.setTranslation(start(slot), true);
      p.body.collider(0).setCollisionGroups(0x00010003);
      p.body.enableCcd(true);
      p.yaw = slot % 2 ? -Math.PI / 2 : Math.PI / 2;
    }
    this.players.set(id, p);
    return p;
  }
  remove(id: string) {
    const p = this.players.get(id);
    if (p) this.world.removeRigidBody(p.body);
    this.players.delete(id);
  }
  advance(dt: number) {
    this.elapsed = Math.min(5, this.elapsed + dt * 60);
    while (this.elapsed >= 1) {
      this.step();
      this.elapsed--;
    }
  }
  step() {
    this.tick++;
    if (!this.battle && !this.safe.size)
      for (const [id, start] of this.drops) {
        const age = this.tick - start;
        if (start === 0) continue;
        if (age === warningTicks) this.tiles.get(id)!.setEnabled(false);
        if (age >= restoreTicks) {
          this.tiles.get(id)!.setEnabled(true);
          this.drops.delete(id);
        }
      }
    for (const { h, body } of this.obstacles) {
      if (this.battle && this.drops.has("arena38")) {
        body.setEnabled(false);
        continue;
      }
      const { x, y, z, yaw } = "period" in h ? obstacleAt(h, this.tick) : obstaclePose(h, this.tick, this.battle);
      body.setNextKinematicTranslation({ x, y, z });
      if (h.kind === "rotor")
        body.setNextKinematicRotation({
          x: 0,
          y: Math.sin(yaw / 2),
          z: 0,
          w: Math.cos(yaw / 2),
        });
    }
    this.moving?.setNextKinematicTranslation({
      x: barrierX(this.tick),
      y: 2.5,
      z: this.barrierZ,
    });
    for (const p of this.players.values()) {
      if (p.falling) {
        p.body.setLinvel({ x: 0, y: p.body.linvel().y - 20 / 60, z: 0 }, true);
        p.input.jump = false;
        continue;
      }
      if (!p.body.isEnabled() || p.lockedUntil > this.tick) {
        if (p.stunUntil > this.tick) {
          const v = p.body.linvel();
          p.body.setLinvel({ x: v.x * 0.85, y: v.y, z: v.z * 0.85 }, true);
        }
        p.input.jump = false;
        continue;
      }

      const { x, z } = direction(p.input.x, p.input.z);
      if (!p.diving && !p.landing && (x || z)) p.yaw = Math.atan2(x, z);
      const v = p.body.linvel();
      const glide = this.battle
        ? !p.grounded
          ? 0.937
          : this.tick < p.slideUntil
            ? 0.87
            : 0.74
        : p.sliding
          ? 0.96
          : 0;
      let belt = 0,
        drift = 0,
        bounce = 0;
      let pace = this.battle ? 7.35 : p.sliding ? 8 : p.boosted ? 10 : 6;
      if (!this.battle && this.mapId === "fuga") {
        const pos = p.body.translation();
        if (pos.z > -150) pace = 6.85;
        for (const turn of circuits.fuga.turns) {
          const forward = turn.z - pos.z;
          if (!p.grounded) continue;
          const side = pos.x - turn.to;
          if (forward > 15 && forward < 21 && Math.abs(side) < 3) belt = 3;
          if (Math.hypot(side, forward - 12) < 2.85) {
            drift = (12 - forward) * 1.33;
            belt = side * 1.33;
          }
          if (Math.hypot(Math.abs(side) - 3.7, forward - 5) < 1) bounce = 10;
          if (
            Math.abs(Math.abs(side) - 4.14) < 1.03 &&
            Math.abs(forward - 22.8) < 1.03
          ) {
            p.body.setLinvel({ x: -Math.sign(side) * 6, y: 5, z: v.z }, true);
            p.lockedUntil = this.tick + 14;
            p.input.jump = false;
            continue;
          }
        }
      }
      if (!this.battle && this.mapId === "fuga") this.stunners(p);
      if (p.lockedUntil > this.tick) continue;
      if (p.landing) {
        if (p.input.jump && canRoll(p.landing)) p.landing = -1;
        else if (p.landing > 0) p.landing++;
        else p.landing--;
        p.input.jump = false;
        const rolling = p.landing < 0;
        const friction = rolling ? 0.88 : 0.76;
        p.body.setLinvel({
          x: drift + (v.x - drift) * friction,
          y: bounce || v.y,
          z: -belt + (v.z + belt) * friction,
        }, true);
        if (p.landing > recoveryTicks || p.landing < -rollTicks) p.landing = 0;
        continue;
      }
      if (this.battle && p.grounded) p.grace = this.tick + 5;
      const jumping = (p.grounded || this.tick <= p.grace) && p.input.jump;
      const launchDive = p.input.jump && p.canDive && !p.grounded;
      if (jumping) {
        p.grace = 0;
        p.canDive = true;
        p.jumps++;
      }
      if (launchDive) {
        p.canDive = false;
        p.diving = true;
        p.jumps++;
      }
      if (p.diving) {
        const speed = this.battle
          ? launchDive
            ? 13
            : Math.max(8, Math.hypot(v.x, v.z) * 0.982)
          : 8;
        p.body.setLinvel(
          {
            x: speed * Math.sin(p.yaw),
            y: launchDive
              ? this.battle
                ? 3.65
                : Math.max(3.5, Math.min(4.5, v.y))
              : v.y,
            z: speed * Math.cos(p.yaw),
          },
          true,
        );
      } else
        p.body.setLinvel(
          {
            x: drift + v.x * glide + x * pace * (1 - glide),
            y: bounce || (jumping ? (this.battle ? 9.2 : 8) : v.y),
            z: p.flying ? -15 : -belt + v.z * glide + z * pace * (1 - glide),
          },
          true,
        );
      p.input.jump = false;
    }
    this.world.step();
    const broken = new Set<string>();
    for (const p of this.players.values()) {
      if (!p.body.isEnabled()) continue;
      const pos = p.body.translation();
      if (!this.battle && this.mapId !== "fuga" && !p.finish && p.lockedUntil <= this.tick) {
        for (const { h, body } of this.obstacles) {
          if (h.kind === "lift" || Math.abs(pos.z - h.z) > h.size[0] + 1) continue;
          if (!this.world.intersectionPair(body.collider(0), p.body.collider(0))) continue;
          // Impacto breve, con empuje hacia atrás y sin encadenar golpes.
          p.body.setLinvel({ x: 0, y: 3, z: 7 }, true);
          p.stunUntil = p.lockedUntil = this.tick + 21;
          p.canDive = p.diving = false;
          break;
        }
      }
      const hit = this.world.castRayAndGetNormal(
        new R.Ray(pos, { x: 0, y: -1, z: 0 }),
        0.87,
        true,
        R.QueryFilterFlags.EXCLUDE_SENSORS,
        0x00010002,
        undefined,
        p.body,
      );
      p.grounded =
        !p.falling && !!hit && hit.normal.y >= 0.7 && p.body.linvel().y < 3;
      let trap = false;
      if (p.grounded && hit) {
        if (this.battle && p.diving) p.slideUntil = this.tick + 8;
        if (!this.battle && p.diving) p.landing = 1;
        p.canDive = false;
        p.diving = false;
        const id = this.surfaces.get(hit.collider.handle) ?? "";
        p.flying = false;
        if (id === "plaza2") p.lastBoard = true;
        if (id.startsWith("turn"))
          p.turn = Math.max(p.turn, Number(id.slice(4)));
        if (id.startsWith("checkpoint")) {
          // Reaparece junto a la entrada de la plaza, fuera del alcance de las trampas.
          const center = hit.collider.translation();
          p.returnPoint = {
            x: center.x + ((p.slot % 8) - 3.5) * 0.65,
            y: center.y + 1.36,
            z: center.z + hit.collider.halfExtents().z - 1.5,
          };
        }
        p.boosted = id.startsWith("boost");
        if (id.startsWith("pad")) {
          p.flying = true;
          p.grounded = false;
          p.jumps++;
          p.body.setLinvel({ x: 0, y: 16, z: -15 }, true);
        }
        p.sliding = id.startsWith("ice");
        // Con medio pie aún en la casilla buena, la falsa vecina no cuenta.
        const edge =
          id.startsWith("tileGrid") && !this.safe.has(id) && this.onSafe(pos);
        if (!this.battle && !edge && this.tiles.has(id) && !this.drops.has(id))
          this.drops.set(id, this.safe.has(id) ? 0 : this.tick);
        trap = !edge && id.startsWith("tileGrid") && !this.safe.has(id);
        if (trap) broken.add(id);
        else if (this.mapId === "fuga" && this.safe.has(id)) {
          const tile = Number(id.slice(8));
          const row = Math.floor(tile / gridColumns.fuga);
          if (
            row < gridRows.fuga &&
            (row + 1) % stampedeCheckpointInterval === 0 &&
            tile + 1 > p.checkpoint
          )
            p.checkpoint = tile + 1;
        }
      }
      // Un hueco abierto ya no devuelve impacto en el rayo de suelo.
      if (
        this.safe.size &&
        !hit &&
        !p.falling &&
        pos.y <= 2.87 &&
        p.body.linvel().y < 3
      ) {
        const columns = gridColumns.fuga;
        const col = Math.floor((pos.x + 1.5 * columns) / 3);
        const row = rowAt("fuga", pos.z);
        const id = "tileGrid" + (row * columns + col);
        trap =
          row >= 0 &&
          col >= 0 &&
          col < columns &&
          (this.drops.get(id) ?? 0) > 0 &&
          !this.onSafe(pos);
      }
      if (trap) {
        // Caída cinemática para que el borde vecino no sostenga la cápsula.
        p.falling = true;
        p.grounded = false;
        p.body.setBodyType(R.RigidBodyType.KinematicVelocityBased, true);
        p.body.setLinvel({ x: 0, y: -10, z: 0 }, true);
      }
      if (
        !this.battle &&
        this.world.intersectionPair(this.goal, p.body.collider(0))
      )
        p.finish = true;
      if (!p.grounded || p.finish || p.stunUntil > this.tick) p.landing = 0;
      if (pos.y < -5) {
        p.falling = false;
        if (p.body.isKinematic())
          p.body.setBodyType(R.RigidBodyType.Dynamic, true);
        const back = this.battle ? start(p.slot) : spawn(p.slot);
        p.grace = p.slideUntil = p.lockedUntil = p.stunUntil = 0;
        if (p.finish) {
          p.returnPoint = undefined;
          p.turn = -1;
          p.checkpoint = 0;
          p.lastBoard = false;
        }
        if (p.returnPoint) Object.assign(back, p.returnPoint);
        else if (p.lastBoard) {
          Object.assign(back, {
            x: (p.slot % 8) - 3.5,
            y: 2.86,
            z: finalBoard.z + 3,
          });
        } else if (p.turn >= 0) {
          const { from, z } = circuits[this.mapId].turns[p.turn];
          Object.assign(back, { x: from, y: 2.86, z });
        } else if (this.mapId === "fuga" && p.checkpoint) {
          const tile = p.checkpoint - 1;
          Object.assign(back, {
            x: gridX("fuga", tile % gridColumns.fuga),
            y: 2.86,
            z: -25.5 - 3 * Math.floor(tile / gridColumns.fuga),
          });
        }
        p.flying = false;
        p.body.setTranslation(back, true);
        p.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        p.respawn++;
        p.canDive = false;
        p.diving = false;
        p.boosted = p.sliding = false;
        p.grounded = false;
        p.finish = false;
        p.input = idle();
      }
    }
    for (const id of broken) this.tiles.get(id)!.setEnabled(false);
  }
  // Prensas y bolas: golpe no letal que aturde y empuja hacia atrás.
  private stunners(p: ReturnType<typeof player>) {
    const pos = p.body.translation();
    const exit = crusherHit(pos.x, pos.z, this.tick);
    if (exit !== undefined) {
      // Fuera del alcance: nunca se encadena un segundo golpe parado.
      p.body.setTranslation({ x: pos.x, y: pos.y, z: exit }, true);
      p.body.setLinvel({ x: 0, y: 4, z: 3 }, true);
    } else {
      if (p.stunUntil && this.tick < p.stunUntil + stunImmunity) return;
      if (toyHit(pos.x, pos.y, pos.z, this.tick)) {
        p.body.setLinvel({ x: 0, y: 3, z: 0 }, true);
        p.stunUntil = p.lockedUntil = this.tick + stunTicks;
        p.diving = p.canDive = false;
        p.input.jump = false;
        return;
      }
      if (pos.y >= 3.6) return;
      const lane = ballLanes.findIndex((z) => Math.abs(pos.z - z) < 1.2);
      if (lane < 0) return;
      const ball = ballPose(lane, this.tick);
      if (Math.hypot(pos.x - ball.x, pos.z - ball.z) >= ballRadius + 0.35)
        return;
      // Solo hacia atrás: de lado sacaría de una pasarela de 10 m.
      p.body.setLinvel({ x: 0, y: 5, z: 9 }, true);
    }
    p.stunUntil = p.lockedUntil = this.tick + stunTicks;
    p.diving = p.canDive = false;
    p.input.jump = false;
  }
  // Solo la simulación del servidor orienta al bot. No replicar casillas ocultas.
  /** Alguna casilla segura a menos de 35 cm del centro del corredor. */
  private onSafe({ x, z }: { x: number; z: number }) {
    const map = "fuga",
      columns = gridColumns[map];
    return [
      [0.35, 0],
      [-0.35, 0],
      [0, 0.35],
      [0, -0.35],
    ].some(([dx, dz]) => {
      const col = Math.floor((x + dx + 1.5 * columns) / 3),
        row = rowAt(map, z + dz);
      return (
        col >= 0 &&
        col < columns &&
        row >= 0 &&
        this.safe.has("tileGrid" + (row * columns + col))
      );
    });
  }
  crossing(row: number) {
    const options: number[] = [];
    const columns = gridColumns.fuga;
    for (let i = 0; i < columns; i++)
      if (
        this.safe.has("tileGrid" + (row * columns + i)) &&
        (row === 0 || this.safe.has("tileGrid" + ((row - 1) * columns + i)))
      )
        options.push(i);
    return options;
  }
  collapse(id: string) {
    if (!this.tiles.has(id) || this.drops.has(id)) return;
    this.tiles.get(id)!.setEnabled(false);
    this.drops.set(id, this.tick);
  }
  dispose() {
    this.world.free();
  }
}
