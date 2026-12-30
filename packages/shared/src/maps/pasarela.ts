export type Triple = [number, number, number];
const angle = Math.atan(0.25);
export const barrierX = (tick: number) => 3 * Math.sin((Math.PI * tick) / 120);
function block(
  id: string,
  size: Triple,
  center: Triple,
  color: string,
  rotation = 0,
) {
  return { id, size, center, color, rotation };
}
export const course = [
  block("start", [10, 1, 15], [0, -0.5, -2.5], "#347bfa"),
  block(
    "ramp",
    [10, 1, Math.sqrt(68)],
    [0, 1 - 0.5 * Math.cos(angle), -14 - 0.5 * Math.sin(angle)],
    "#1bc9bf",
    angle,
  ),
  block("bridge", [10, 1, 12], [0, 1.5, -24], "#347bfa"),
  block("end", [10, 1, 18], [0, 1.5, -41], "#347bfa"),
  block("block", [3, 1, 1], [-2, 2.5, -23], "#ff466d"),
  block("moving", [2, 1, 1], [0, 2.5, -38], "#ff466d"),
  block("goal", [10, 6, 0.5], [0, 5, -46], "white"),
];

export const maps = {
  senda: "Senda secreta",
  fuga: "Estampida",
  vuelo: "Órbita tropical",
  pasarela: "Pasarela",
  hielo: "Curva polar",
  coral: "Arrecife fugaz",
};
export type MapId = keyof typeof maps;
export const warningTicks = 39,
  restoreTicks = 210;
const common = course.filter((b) => !["bridge", "end", "block"].includes(b.id));
const landing = block("landing", [10, 1, 14], [0, 1.5, -43], "#5840cb");
export const launches = [-22, -72, -122];
const sky = [
  ...course.slice(0, 2),
  ...launches.flatMap((z, i) => [
    block("pad" + i, [10, 1, 4], [0, 1.5, z], "#ffab09"),
    block("dock" + i, [12, 1, 12], [0, 1.5, z - 24], "#18cbb3"),
  ]),
  block("entry", [10, 1, 2], [0, 1.5, -19], "#8646ed"),
  block("iceSky", [9, 1, 18], [1, 1.5, -61], "#84edff"),
  block("gateSky", [5, 1.4, 1], [-1, 2.7, -58], "#ff3773"),
  block("gateSun", [4, 1.4, 1], [3.5, 2.7, -66], "#ff3773"),
  ...Array.from({ length: 18 }, (_, i) =>
    block(
      "tileSky" + i,
      [3.25, 1, 2.94],
      [((i % 3) - 1) * 3.33, 1.5, -103.5 - 3 * Math.floor(i / 3)],
      i % 2 ? "#ee7bff" : "#ff8252",
    ),
  ),
  block("final", [10, 1, 20], [0, 1.5, -162], "#8452f6"),
  block("moving", [2, 1, 1], [0, 2.5, -160], "#ff4166"),
  block("goal", [10, 6, 0.5], [0, 5, -168], "white"),
];
export const objectives: Record<MapId, string> = {
  senda: "Descubre el camino · Verde es seguro",
  fuga: "Busca la ruta verde · Rojo es caída",
  vuelo: "Cruza los tres lanzadores y llega a la meta",
  coral: "Evita las baldosas rojas y llega a la meta",
  hielo: "Controla el derrape y cruza la meta",
  pasarela: "Salta el hueco y cruza la meta",
};
export const stampedeCheckpointInterval = 10;
export const gridRows = { senda: 14, fuga: 42 };
// Casillas de 3 m. El tablero de Estampida es el doble de ancho.
export const gridColumns = { senda: 8, fuga: 16 };
// Segundo tablero de Estampida, pegado a la meta. Sus filas continúan la numeración.
export const finalBoard = { z: -296, rows: 14 };
export const rowZ = (row: number) =>
  row < 42 ? -25.5 - 3 * row : finalBoard.z - 1.5 - 3 * (row - 42);
/** Fila de tablero bajo z, o -1 fuera de los tableros. */
export function rowAt(map: "senda" | "fuga", z: number) {
  const first = Math.floor((-24 - z) / 3);
  if (first >= 0 && first < gridRows[map]) return first;
  const last = Math.floor((finalBoard.z - z) / 3);
  return map === "fuga" && last >= 0 && last < finalBoard.rows ? 42 + last : -1;
}
export const gridX = (map: "senda" | "fuga", column: number) =>
  (column - (gridColumns[map] - 1) / 2) * 3;
function wideTrack(map: "senda" | "fuga") {
  const rows = gridRows[map],
    columns = gridColumns[map],
    end = -24 - 3 * rows;
  return [
    ...course.slice(0, 2),
    block("plaza", [3 * columns, 1, 6], [0, 1.5, -21], "#724cff"),
    ...Array.from({ length: columns * rows }, (_, i) =>
      block(
        "tileGrid" + i,
        [3, 1, 3],
        [gridX(map, i % columns), 1.5, -25.5 - 3 * Math.floor(i / columns)],
        map === "senda"
          ? "#ffcf46"
          : (i + Math.floor(i / columns)) % 2
            ? "#ec78ff"
            : "#ff956a",
      ),
    ),
    block("exit", [3 * columns, 1, 6], [0, 1.5, end - 3], "#20bfad"),
    block("end", [10, 1, 12], [0, 1.5, end - 12], "#7044ff"),
    block("moving", [2, 1, 1], [0, 2.5, end - 9], "#ff4166"),
    block("goal", [10, 6, 0.5], [0, 5, end - 14], "white"),
  ];
}
const initial = {
  senda: wideTrack("senda"),
  fuga: wideTrack("fuga"),
  vuelo: sky,
  pasarela: course,
  hielo: [
    ...common,
    landing,
    block("ice1", [9, 1, 6], [-1, 1.5, -21], "#78eafa"),
    block("ice2", [8, 1, 6], [1.5, 1.5, -27], "#78eafa"),
    block("ice3", [8, 1, 4], [-1, 1.5, -34], "#78eafa"),
    block("gate1", [5, 1.4, 1], [-3, 2.7, -22], "#ed246b"),
    block("gate2", [4, 1.4, 1], [3.5, 2.7, -28], "#ed246b"),
    block("gate3", [3, 1.4, 1], [-3.5, 2.7, -34], "#ed246b"),
  ],
  coral: [
    ...common,
    landing,
    ...Array.from({ length: 24 }, (_, i) => {
      const row = Math.floor(i / 4),
        col = i % 4;
      return block(
        "tile" + i,
        [2.42, 1, 2.92],
        [(col - 1.5) * 2.5, 1.5, -19.5 - row * 3],
        (row + col) % 2 ? "#ff8566" : "#ffbc52",
      );
    }).filter((b) => !["tile5", "tile11", "tile14", "tile16"].includes(b.id)),
  ],
};

// Desplazamiento lateral de cada recta. Los cruces unen tramos sin solaparse.
const lanes: Record<MapId, number[]> = {
  pasarela: [20, -14, 0],
  hielo: [-24, 12, -12, 0],
  coral: [16, 34, -12, 0],
  senda: [-18, 16, 0],
  fuga: [24, -18, 0],
  vuelo: [-26, 0],
};
export const themes: Record<MapId, [string, string, string]> = {
  pasarela: ["#3176fb", "#05c9b1", "#ffb827"],
  hielo: ["#62cfee", "#546ce4", "#bfffff"],
  coral: ["#ff786a", "#983ee4", "#ffcf42"],
  senda: ["#874fff", "#da50c7", "#ffcd38"],
  fuga: ["#2479ED", "#7046E8", "#46CDE9"],
  vuelo: ["#02b9ac", "#176aff", "#ffe22e"],
};
function circuit(map: MapId) {
  const blocks = initial[map].filter((b) => b.id !== "goal");
  const end = initial[map].find(
    (b) => b.id === "end" || b.id === "final" || b.id === "landing",
  )!;
  const start = end.center[2] - end.size[2] / 2;
  const turns = lanes[map].map((to, i) => {
    const from = i ? lanes[map][i - 1] : 0;
    const z = start - 5 - i * 38;
    const theme = themes[map];
    blocks.push(
      block(
        "turn" + i,
        [Math.abs(to - from) + 10, 1, 10],
        [(to + from) / 2, 1.5, z],
        theme[0],
      ),
      block("run" + i, [10, 1, 28], [to, 1.5, z - 19], theme[1]),
    );
    return { from, to, z };
  });
  let finish = start - 38 * turns.length - 8;
  if (map === "fuga") {
    // Pasillo de las bolas, plaza de retorno, tablero final y podio.
    const columns = gridColumns.fuga,
      end = finalBoard.z - 3 * finalBoard.rows;
    finish = end - 1;
    blocks.push(
      block("sweep", [10, 1, 8], [0, 1.5, finalBoard.z + 10], themes[map][1]),
      block(
        "plaza2",
        [3 * columns, 1, 6],
        [0, 1.5, finalBoard.z + 3],
        "#724cff",
      ),
      ...Array.from({ length: columns * finalBoard.rows }, (_, i) =>
        block(
          "tileGrid" + (i + columns * gridRows.fuga),
          [3, 1, 3],
          [
            gridX("fuga", i % columns),
            1.5,
            rowZ(gridRows.fuga + Math.floor(i / columns)),
          ],
          (i + Math.floor(i / columns)) % 2 ? "#ec78ff" : "#ff956a",
        ),
      ),
      block("podium", [3 * columns, 1, 14], [0, 1.5, end - 7], themes[map][0]),
      block("goal", [3 * columns, 6, 0.5], [0, 5, finish], "white"),
    );
  } else
    blocks.push(
      block("podium", [10, 1, 14], [0, 1.5, finish + 1], themes[map][0]),
      block("goal", [10, 6, 0.5], [0, 5, finish], "white"),
    );
  return { start, turns, finish, blocks };
}
export const circuits = Object.fromEntries(
  (Object.keys(maps) as MapId[]).map((m) => [m, circuit(m)]),
) as Record<MapId, ReturnType<typeof circuit>>;
export const layouts = Object.fromEntries(
  (Object.keys(maps) as MapId[]).map((m) => [m, circuits[m].blocks]),
) as Record<MapId, typeof course>;
export function hazards(map: MapId) {
  return circuits[map].turns.flatMap(
    ({ to, z, from }, i) =>
      [
        {
          kind: "rotor",
          x: to,
          z: z - 12,
          size: [8.6, 0.5, 0.55] as Triple,
          phase: i + 1,
        },
        {
          kind:
            map === "fuga" && i === 1
              ? "pendulum"
              : map === "fuga" && i === 2
                ? "hammer"
                : "gate",
          x: to,
          z: z - 25,
          size:
            map === "fuga" && i > 0
              ? ([1.8, 1.42, 1.1] as Triple)
              : ([3.6, 1.12, 1] as Triple),
          phase: i + 2,
        },
        {
          kind: map === "fuga" && i === 1 ? "roller" : "piston",
          x: (from + to) / 2,
          z,
          size: [1, 1.1, 6] as Triple,
          phase: i + 3,
        },
      ] as const,
  );
}
export type Hazard = ReturnType<typeof hazards>[number];
export function pose(h: Hazard, tick: number) {
  const t = tick / 50 + h.phase; // 60 = velocidad anterior
  if (h.kind === "pendulum" || h.kind === "hammer") {
    const swing = Math.sin(t * (h.kind === "hammer" ? 2 : 1.65)) * 0.76;
    return {
      x: h.x + 4 * Math.sin(swing),
      y: 6.71 - 4 * Math.cos(swing),
      z: h.z,
      yaw: 0,
    };
  }
  if (h.kind === "roller")
    return { x: h.x + Math.sin(t) * 1.2, y: 2.51, z: h.z, yaw: 0 };
  return {
    x: h.x + (h.kind === "gate" ? 3.3 * Math.sin(t * 2.3) : 0),
    y:
      h.kind === "rotor"
        ? 2.48
        : h.kind === "gate"
          ? 2.56
          : 1.5 + 1.1 * Math.sin(t * 2),
    z: h.z,
    yaw: h.kind === "rotor" ? t * 1.7 * (h.phase % 2 ? 1 : -1) : 0,
  };
}
// Orientación para pilotos automáticos en las curvas. El jugador decide su propia trayectoria.
export function steer(
  map: MapId,
  x: number,
  z: number,
  grounded: boolean,
  bend = 0,
  lane = 0,
) {
  const { start, turns, finish } = circuits[map];
  if (z > start + 1) return;
  // El tablero final lo resuelve quien conoce las casillas, no este piloto.
  if (map === "fuga" && z < finalBoard.z + 5 && z > finish + 1) return;
  const i = Math.floor((start - z + 1) / 38);
  const turn = turns[i];
  if (!turn)
    return { x: 0, z: -1, jump: grounded && z - finish < 2.4 && z > finish };
  const dx = turn.to + lane - x,
    forward = turn.z - z;
  const straight = map === "fuga" && forward > 4;
  const across = !straight && forward >= -0.2 + bend && Math.abs(dx) > 0.36;
  const piston =
    ((turn.from + turn.to) / 2 - x) * Math.sign(turn.to - turn.from);
  return {
    x: across
      ? Math.sign(dx)
      : straight
        ? Math.max(-0.6, Math.min(0.6, dx * 0.55))
        : 0,
    z: across ? 0 : -1,
    jump:
      grounded &&
      (across
        ? piston > (map === "fuga" ? -1.6 : 0) && piston < 2.5
        : [12, 25].some(
            (n) => n - forward > (map === "fuga" ? -1 : 0) && n - forward < 2.6,
          )),
  };
}
