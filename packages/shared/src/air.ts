export const jets = ["Falco 15", "Vega 35"];
/** Pinturas del hangar; por la red viaja el índice. 0 conserva la de fábrica. */
export const paints: { name: string; color?: number }[] = [
  { name: "Original" },
  { name: "Rojo", color: 0xe8343f },
  { name: "Naranja", color: 0xff8a1f },
  { name: "Amarillo", color: 0xffd21f },
  { name: "Verde", color: 0x2fbf5a },
  { name: "Azul", color: 0x2475ff },
  { name: "Morado", color: 0x8d4bd6 },
  { name: "Negro", color: 0x2b2f3a },
];
export const islands = Array.from({ length: 21 }, (_, i) => {
  const a = i * 2.4,
    r = 300 + i * 95;
  return {
    x: Math.sin(a) * r,
    z: Math.cos(a) * r,
    radius: 150 + (i % 4) * 34,
    h: i % 3 === 0 ? 94 : 180 + (i % 5) * 55,
  };
});
export type Point = { x: number; y: number; z: number };
export type Pilot = Point & {
  id: number;
  name: string;
  jet: number;
  /** Índice en paints. */
  paint?: number;
  yaw: number;
  pitch: number;
  bank: number;
  hp: number;
  kills: number;
  wait: number;
  team: number;
  cd: number;
  speed: number;
  grace: number;
  flareCd: number;
  incoming: boolean;
  lock: number;
  turbo: number;
  /** Ascenso actual (-1..1), mueve los timones. */
  climbRate: number;
  flap: boolean;
  /** 0 ninguna, 1 loop, 2 tonel; trickT son los segundos que faltan. */
  trick: number;
  trickT: number;
  rollDir: number;
  loopCd: number;
  rollCd: number;
  /** Lo pilota una persona. */
  human?: boolean;
  /** Segundos de escudo recogido en el aire. */
  guard?: number;
};
export type Shot = Point & { id: number; kind: number };
export type Pickup = Point & { id: number; kind: number };
export type Frame = {
  humans: number;
  teams: boolean;
  players: Pilot[];
  shots: Shot[];
  /** Poderes disponibles: 0 vida, 1 escudo, 2 turbo y recarga. */
  pickups?: Pickup[];
  time: number;
  /** Segundos para la revancha, solo al acabar la ronda. */
  next?: number;
  scores: number[];
  events: (Point & { kind: string })[];
};
export type Input = {
  x: number;
  y: number;
  flare: boolean;
  boost: boolean;
  gun: boolean;
  rocket: boolean;
  seek: boolean;
  flap: boolean;
  loop: boolean;
  roll: boolean;
};
/** Duración en segundos de cada maniobra. */
export const tricks = { loop: 2.8, roll: 0.9 };
export function neutral(): Input {
  return {
    flare: false,
    x: 0,
    y: 0,
    boost: false,
    gun: false,
    rocket: false,
    seek: false,
    flap: false,
    loop: false,
    roll: false,
  };
}
export function forward(p: { yaw: number; pitch: number }) {
  return {
    x: -Math.sin(p.yaw) * Math.cos(p.pitch),
    y: Math.sin(p.pitch),
    z: -Math.cos(p.yaw) * Math.cos(p.pitch),
  };
}

type Island = (typeof islands)[number];
export function elevation(i: Island, x: number, z: number) {
  const u = (x - i.x) / i.radius,
    v = (z - i.z) / i.radius,
    a = Math.atan2(v, u),
    seed = i.x * 0.02 + i.z * 0.01;
  const d =
    Math.hypot(u, v) /
    (1 +
      0.14 * Math.sin(3 * a + seed) +
      0.08 * Math.cos(5 * a - seed) +
      0.045 * Math.sin(9 * a + seed));
  if (i.h === 94) return Math.min(15, (1 - d) * 64);
  const ridge =
    0.69 +
    0.18 * Math.sin(6 * u + seed) * Math.cos(5 * v - seed) +
    0.09 * Math.cos(11 * v + 4 * u) +
    0.04 * Math.sin(19 * u - 13 * v);
  return (
    (1 - d) * (d > 1 ? 65 : 35 + (1 + d) * (1 - d * d) * (i.h - 35) * ridge)
  );
}
export const towers = islands.flatMap((i) =>
  i.h !== 94
    ? []
    : Array.from({ length: 49 }, (_, k) => {
        const x = i.x + ((k % 7) - 3) * 26,
          z = i.z + (Math.floor(k / 7) - 3) * 26;
        return {
          x,
          z,
          y:
            26 +
            Math.round(
              (1 + Math.sin(k * 17 + i.z)) *
                (22 + (i.radius % 27)) *
                (1 - Math.hypot(x - i.x, z - i.z) / 145),
            ),
        };
      }).filter(
        (b) =>
          elevation(i, b.x, b.z) >= 15 &&
          Math.sin(b.x * b.z) > -0.52 + 0.4 * Math.cos(i.x) &&
          (i.radius > 190 || Math.abs(b.z - i.z) > 10),
      ),
);
