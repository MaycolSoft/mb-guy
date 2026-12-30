import { circuits, rowZ, finalBoard } from "./pasarela.js";
// Obstáculos con aturdimiento exclusivos de Estampida (mapa "fuga").
// El servidor y la escena derivan su estado del mismo tick.

export const stunTicks = 75; // 1,25 s sin control
export const stunImmunity = 90; // margen posterior frente a las bolas

// Portones de tres prensas que cubren todo el ancho: tras la barrera y al final
// de las dos primeras rectas. Siempre hay al menos una columna abierta.
const [first, second] = circuits.fuga.turns;
export const crushers = {
  gates: [
    { x: 0, z: -165.3 },
    { x: first.to, z: first.z - 30.8 },
    { x: second.to, z: second.z - 30.8 },
  ],
  depth: 2.4,
  columns: [-3.35, 0, 3.35],
  width: 3.2,
  period: 180,
  open: 100, // 1,7 s levantada; cruzar cuesta unos 0,55 s
  warning: 35,
};
const half = crushers.depth / 2 + 0.35;
/** Ticks que la prensa seguirá levantada. 0: está abajo y aturde. */
export function crusherOpen(column: number, tick: number) {
  const t = (tick + (3 - column) * 60) % crushers.period;
  return Math.max(0, crushers.open - t);
}
/** Portón cuya zona (ampliada por detrás) contiene el punto. */
function gateAt(x: number, z: number, approach = 0) {
  return crushers.gates.find(
    (g) => z - g.z < half + approach && g.z - z < half && Math.abs(x - g.x) < 6,
  );
}
/** Punto seguro de rechazo si la prensa golpea; undefined si no hay golpe. */
export function crusherHit(x: number, z: number, tick: number) {
  const gate = gateAt(x, z);
  if (!gate) return;
  const column = crushers.columns.findIndex(
    (c) => Math.abs(x - gate.x - c) <= crushers.width / 2 + 0.1,
  );
  if (column >= 0 && !crusherOpen(column, tick)) return gate.z + half + 0.35;
}

/** Piloto de los bots: espera delante y cruza solo si le da tiempo. */
export function crusherAutopilot(x: number, z: number, tick: number) {
  const gate = gateAt(x, z, 1.2);
  if (!gate) return;
  const front = gate.z + half,
    back = gate.z - half;
  if (z < front) return { x: 0, z: -1, jump: false };
  let column = 0;
  crushers.columns.forEach((c, i) => {
    if (
      Math.abs(x - gate.x - c) < Math.abs(x - gate.x - crushers.columns[column])
    )
      column = i;
  });
  const dx = gate.x + crushers.columns[column] - x;
  // 6 m/s equivalen a 10 ticks por metro.
  if (Math.abs(dx) < 1.2 && crusherOpen(column, tick) >= (z - back) * 10 + 4)
    return { x: 0, z: -1, jump: false };
  return {
    x: Math.abs(dx) > 0.3 ? Math.sign(dx) : 0,
    z: z < front + 0.9 ? 0 : -1,
    jump: false,
  };
}

// Tres bolas gigantes barren la recta final, alternando sentidos.
export const ballRadius = 0.65;
export const ballLanes = [-279.8, -284.3, -287.3];
export const ballPeriod = 280;
export function ballPose(lane: number, tick: number) {
  const angle = (Math.PI * 2 * tick) / ballPeriod + lane * Math.PI;
  return {
    x: 4.5 * Math.sin(angle),
    y: 2 + ballRadius,
    z: ballLanes[lane],
    dir: Math.sign(Math.cos(angle)) || 1,
  };
}

// Trampas sobre los tableros y antes de la barrera. Aturden en el sitio: nunca
// empujan a una casilla falsa. Todas se pueden saltar.
/** Descargas eléctricas: franjas que cruzan todo el ancho. */
export const zaps = [
  { z: rowZ(6), half: 24 },
  { z: rowZ(18), half: 24 },
  { z: rowZ(32), half: 24 },
  { z: -156.8, half: 5 },
  { z: rowZ(49), half: 24 },
];
export const zapPeriod = 200,
  zapOn = 60,
  zapWarning = 45;
/** Ticks desde que empezó la descarga. Activa si es menor que zapOn. */
export const zapPhase = (i: number, tick: number) =>
  (tick + i * 47) % zapPeriod;

/** Carriles con tres bolas cada uno que ruedan sin parar de lado a lado. */
export const rollers = [rowZ(12), rowZ(27), rowZ(37), rowZ(45)];
export const rollersPerLane = 3,
  rollerRadius = 0.75;
export function rollerX(lane: number, ball: number, tick: number) {
  const way = lane % 2 ? -1 : 1;
  const travel = way * (tick / 12) + ball * 16 + lane * 5;
  return (((travel % 48) + 48) % 48) - 24;
}

/** Molinetes de dos brazos que giran despacio. */
export const spinners = [
  { x: -12, z: rowZ(22) },
  { x: 12, z: rowZ(22) },
  { x: -10, z: finalBoard.z - 34.5 },
  { x: 10, z: finalBoard.z - 34.5 },
];
export const spinnerArm = 4.5;
export const spinnerAngle = (i: number, tick: number) =>
  (tick * Math.PI * 2) / 300 + i * 1.3;

export function toyHit(x: number, y: number, z: number, tick: number) {
  if (y >= 3.6 || y < 2.4) return false;
  if (
    zaps.some(
      (s, i) =>
        Math.abs(z - s.z) < 0.6 &&
        Math.abs(x) <= s.half &&
        zapPhase(i, tick) < zapOn,
    )
  )
    return true;
  const lane = rollers.findIndex((r) => Math.abs(z - r) < rollerRadius + 0.35);
  if (lane >= 0)
    for (let i = 0; i < rollersPerLane; i++)
      if (
        Math.hypot(x - rollerX(lane, i, tick), z - rollers[lane]) <
        rollerRadius + 0.3
      )
        return true;
  return spinners.some((s, i) => {
    const dx = x - s.x,
      dz = z - s.z;
    if (Math.hypot(dx, dz) > spinnerArm + 0.3) return false;
    const a = spinnerAngle(i, tick);
    // Distancia a la recta del brazo.
    return Math.abs(dx * Math.sin(a) + dz * Math.cos(a)) < 0.55;
  });
}
