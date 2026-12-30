export const modes = {
  free: "Práctica",
  race: "Carrera",
  royale: "Batalla real",
  teams: "Equipos",
  flag: "Bandera",
  floor: "Suelo mortal",
} as const;
export type Mode = keyof typeof modes;
export const war = (m: Mode) => m !== "race" && m !== "free";
export const teams = (m: Mode) => m === "teams" || m === "flag";
export const powers = {
  punch: {
    name: "Guante",
    delay: 66,
    range: 2.55,
    force: 14,
    lift: 5.6,
    color: "#ff3758",
  },
  bat: {
    name: "Bate",
    delay: 108,
    range: 3.45,
    force: 17,
    lift: 6.1,
    color: "#26ecff",
  },
  hammer: {
    name: "Mazo",
    delay: 162,
    range: 3.1,
    force: 19,
    lift: 8,
    color: "#ffbb26",
  },
} as const;
export type Power = keyof typeof powers;
export const keys = Object.keys(powers) as Power[];
export const arena = Array.from({ length: 121 }, (_, i) => {
  const x = (i % 11) - 5,
    z = Math.floor(i / 11) - 5;
  return {
    id: "arena" + i,
    size: [3, 1, 3] as [number, number, number],
    center: [
      x * 3,
      Math.abs(x) === 3 && Math.abs(z) === 9 ? 0.18 : -0.5,
      z * 3,
    ] as [number, number, number],
    rotation: 0,
    ring: Math.max(Math.abs(x), Math.abs(z)),
  };
}).filter(
  ({ center: [x, , z] }) =>
    Math.abs(x) !== 9 || Math.abs(z) >= 9 || Math.abs(z) <= 3,
);
export function base(team: number) {
  return team === 1 ? -13 : 13;
}
export function start(slot: number) {
  return {
    x: (slot % 2 ? 1 : -1) * (10.8 + Math.floor(slot / 16) * 2.6),
    y: 0.85,
    z: ((Math.floor(slot / 2) % 8) - 3.5) * 3,
  };
}

import { pose, type Hazard } from "./maps/pasarela.js";
export const crates = arena
  .filter(
    ({ center: [x, , z] }) =>
      (Math.abs(x) === 9 && (Math.abs(z) === 12 || !z)) ||
      (Math.abs(x) === 12 && Math.abs(z) === 6) ||
      (Math.abs(x) === 3 && Math.abs(z) === 9) ||
      (Math.abs(x) === 6 && !z) ||
      (!x && !z),
  )
  .map(({ id, center: [x, y, z] }, i) => ({
    id,
    x,
    y: y + 0.5,
    z: Math.abs(x) === 9 ? z * 0.93 : z,
    weapon: keys[i % 3],
  }));
export const sweepers: Hazard[] = [-4.8, 4.8].map((z, i) => ({
  kind: "rotor",
  x: 0,
  z,
  size: [8, 0.48, 0.54],
  phase: i + 1,
}));
export function obstaclePose(h: Hazard, tick: number, battle: boolean) {
  const v = pose(h, tick);
  if (battle) v.y = 0.52;
  return v;
}
