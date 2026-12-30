import type { Triple } from "./pasarela.js";

export type Block = {
  id: string;
  size: Triple;
  center: Triple;
  color: string;
  rotation: number;
};

export type Obstacle = {
  kind: "sweep" | "rotor" | "lift" | "crusher" | "pendulum" | "gate" | "roller" | "hammer";
  x: number;
  y: number;
  z: number;
  size: Triple;
  phase: number;
  period: number;
  amplitude: number;
  color: string;
};

export type Waypoint = { x: number; z: number };

export type Track = {
  name: string;
  objective: string;
  palette: [string, string, string];
  blocks: Block[];
  obstacles: Obstacle[];
  route: Waypoint[];
};

export function slab(
  id: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  color: string,
  top = 2,
): Block {
  return { id, size: [width, 1, depth], center: [x, top - 0.5, z], color, rotation: 0 };
}

// Los clientes y Rapier evalúan exactamente la misma trayectoria en ticks de 60 Hz.
export function obstacleAt(h: Obstacle, tick: number) {
  const angle = (2 * Math.PI * tick) / h.period + h.phase;
  const offset = h.amplitude * Math.sin(angle);
  const vertical = h.kind === "lift" || h.kind === "crusher";
  const swing = h.kind === "pendulum" || h.kind === "hammer";
  return {
    x: h.x + (vertical || h.kind === "rotor" ? 0 : offset),
    y: h.y + (vertical ? offset : swing ? 0.16 * offset * offset : 0),
    z: h.z,
    yaw: h.kind === "rotor" ? angle : 0,
  };
}

// Muro o pilar fijo de 2,7 m: hay que rodearlo.
export function wall(
  id: string,
  x: number,
  z: number,
  width: number,
  depth: number,
  color: string,
): Block {
  return { id: "wall" + id, size: [width, 2.7, depth], center: [x, 3.35, z], color, rotation: 0 };
}

/** Obstáculo móvil en forma compacta. */
export function trap(
  kind: Obstacle["kind"],
  x: number,
  z: number,
  size: Triple,
  period: number,
  amplitude: number,
  phase: number,
  color: string,
): Obstacle {
  const y = kind === "crusher" ? 4.3 : kind === "rotor" ? 2.5 : kind === "lift" ? 2 : 2.65;
  return { kind, x, y, z, size, period, amplitude, phase, color };
}

// ¿Tocaría una cápsula en (x, y, z) este obstáculo en ese tick?
function touches(h: Obstacle, tick: number, x: number, y: number, z: number) {
  const at = obstacleAt(h, tick);
  const [w, height, d] = h.size;
  if (Math.abs(y - at.y) > height / 2 + 0.85) return false;
  const dx = x - at.x, dz = z - at.z;
  if (h.kind === "rotor") {
    const c = Math.cos(at.yaw), s = Math.sin(at.yaw);
    const along = Math.max(-w / 2, Math.min(w / 2, dx * c - dz * s));
    return Math.hypot(dx - along * c, dz + along * s) < height / 2 + 0.5;
  }
  return Math.abs(dx) < w / 2 + 0.45 && Math.abs(dz) < d / 2 + 0.45;
}

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

// Piloto automático: sigue la ruta pública y, entre varias maniobras, elige la
// primera que no choca, no pisa un muro ni cae al vacío.
export function trackInput(
  track: Track,
  pos: { x: number; y: number; z: number },
  grounded: boolean,
  tick: number,
  vel: { x: number; z: number } = { x: 0, z: 0 },
) {
  const point = track.route.find((p) => p.z <= pos.z - 1) ?? track.route.at(-1)!;
  // Un muro delante: apunta a su hueco más cercano a la ruta.
  let aim = point.x;
  for (const b of track.blocks) {
    if (!b.id.startsWith("wall")) continue;
    const ahead = pos.z - (b.center[2] + b.size[2] / 2);
    const half = b.size[0] / 2 + 0.75;
    if (ahead < -b.size[2] - 0.3 || ahead > 4) continue;
    if (Math.min(pos.x, aim) > b.center[0] + half - 0.1) continue;
    if (Math.max(pos.x, aim) < b.center[0] - half + 0.1) continue;
    const gaps = [b.center[0] - half, b.center[0] + half].filter((x) =>
      track.blocks.some(
        (f) =>
          !f.id.startsWith("wall") &&
          Math.abs(x - f.center[0]) <= f.size[0] / 2 - 0.3 &&
          Math.abs(b.center[2] - f.center[2]) <= f.size[2] / 2,
      ),
    );
    gaps.sort((m, n) => Math.abs(m - pos.x) - Math.abs(n - pos.x));
    if (gaps.length) aim = gaps[0];
  }
  const toward = clamp((aim - pos.x) * 0.85);
  // En el aire corrige poco para no perder distancia (salvo con lanzador).
  if (!grounded)
    return { x: toward * (vel.z < -12 ? 1 : 0.3), z: -1, jump: false };
  const on = (x: number, z: number, wall: boolean) =>
    track.blocks.filter(
      (b) =>
        b.id.startsWith("wall") === wall &&
        Math.abs(x - b.center[0]) <= b.size[0] / 2 + (wall ? 0.45 : 0) &&
        Math.abs(z - b.center[2]) <= b.size[2] / 2 + (wall ? 0.45 : 0),
    );
  const floor = (x: number, z: number) =>
    (z > -18 && Math.abs(x) < 5) ||
    (on(x - 0.2, z, false).length > 0 && on(x + 0.2, z, false).length > 0);
  const under = on(pos.x, pos.z, false);
  const ice = under.some((b) => b.id.startsWith("ice"));
  const speed = ice ? 8 : under.some((b) => b.id.startsWith("boost")) ? 10 : 6;
  const grip = ice ? 0.96 : 0;
  const near = track.obstacles.filter((h) => Math.abs(h.z - pos.z) < 14);
  const horizon = 36;
  // Ticks sin percances de una maniobra.
  const safety = (x: number, z: number, jump: boolean) => {
    const length = Math.max(1, Math.hypot(x, z));
    let px = pos.x, pz = pos.z, vx = vel.x, vz = vel.z, air = jump;
    for (let t = 1; t <= (jump ? 60 : horizon); t++) {
      vx = vx * grip + (x / length) * speed * (1 - grip);
      vz = vz * grip + (z / length) * speed * (1 - grip);
      px += vx / 60;
      pz += vz / 60;
      let py = pos.y;
      if (air) {
        py += (8 * t) / 60 - 10 * (t / 60) ** 2;
        if (t >= 48) {
          air = false;
          py = pos.y;
          if (!floor(px, pz) || !floor(px, pz - 0.3)) return 0;
        }
      } else if (t <= 18 && !floor(px, pz)) return t / 100; // caer es lo peor
      // Los muros no se mueven: solo importan de cerca.
      if (t <= 14 && py < 5.4 && on(px, pz, true).length) return t;
      if (near.some((h) => touches(h, tick + t, px, py, pz))) return t;
    }
    return Infinity;
  };
  const side = toward < 0 ? -1 : 1;
  const moves: [number, number, boolean][] = [
    [toward, -1, false], [toward * 0.3, -1, true], [0, -1, false], [0, -1, true],
    [side, -1, false], [-side, -1, false], [side, 0, false], [-side, 0, false],
    [0, 0, false], [0, 1, false],
  ];
  let best = moves[0], score = -1;
  for (const move of moves) {
    const value = safety(...move);
    if (value > score) [best, score] = [move, value];
    if (value === Infinity) break;
  }
  return { x: best[0], z: best[1], jump: best[2] };
}
