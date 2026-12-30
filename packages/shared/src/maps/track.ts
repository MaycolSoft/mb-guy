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

export type Waypoint = {
  x: number;
  z: number;
  jump?: boolean;
  wait?: number;
};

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

// El piloto sigue puntos públicos. Anticipa la posición de las trampas
// durante el cruce, incluyendo la anchura de la cápsula.
export function trackInput(
  track: Track,
  pos: { x: number; z: number },
  grounded: boolean,
  tick: number,
) {
  const point = track.route.find((p) => p.z <= pos.z + 0.35);
  if (!point) return { x: 0, z: -1, jump: false };
  const dx = point.x - pos.x;
  const ahead = pos.z - point.z;
  const x = Math.max(-1, Math.min(1, dx * 0.85));
  const jump = grounded && !!point.jump && ahead <= 0.45;
  if (grounded && point.wait !== undefined && ahead <= 0.6) {
    const h = track.obstacles[point.wait];
    const distance = Math.max(0, pos.z - h.z);
    for (let dt = 0; dt <= 45; dt += 5) {
      if (Math.abs(distance - dt * 0.1) > h.size[2] / 2 + 0.6) continue;
      const at = obstacleAt(h, tick + dt);
      if (Math.abs(pos.x - at.x) > h.size[0] / 2 + 0.5) continue;
      if (at.y - h.size[1] / 2 > 3.65 || at.y + h.size[1] / 2 < 2.15) continue;
      return { x, z: 0, jump: false };
    }
  }
  return { x, z: -1, jump };
}
