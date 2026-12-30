// Formas reutilizables por las recetas. Todas dibujan en el hueso activo.
export const sides = [-1, 1];
export const TAU = Math.PI * 2;

/** Elipsoide liso centrado en (x, y, z); las bolas pequeñas gastan menos. */
export function ball({ sweep }, c, x, y, z, rx, ry, rz = rx, n = 28, e = 1) {
  const size = Math.max(rx, ry, rz),
    lat = size < 0.14 ? 4 : size < 0.3 ? 6 : 8,
    sides = Math.min(n, size < 0.05 ? 8 : size < 0.1 ? 10 : size < 0.2 ? 16 : 32),
    rows = [];
  for (let k = 0; k <= lat; k++) {
    const t = (k / lat - 0.5) * Math.PI,
      r = k % lat ? Math.cos(t) : 0;
    rows.push([x, y + ry * Math.sin(t), z, rx * r, rz * r]);
  }
  sweep(c, rows, e, sides, true, size < 0.05 ? 1 : 2);
}

/** Lenteja barata para detalles planos (manchas, ocelos, remaches). */
export function disc({ sweep }, c, x, y, z, rx, ry, d = 0.012, n = 12) {
  const row = (t, k) => [x, y + ry * t, z, rx * k, d * k];
  sweep(c, [row(-1, 0), row(-0.7, 0.72), row(0, 1), row(0.7, 0.72), row(1, 0)], 1, n, true, 1);
}

/** Bloque vertical de cantos redondeados entre `y0` e `y1`. */
export function block(
  { loft },
  c,
  x,
  y0,
  y1,
  z,
  w,
  d,
  e = 0.3,
  n = 28,
  taper = 1,
) {
  const h = Math.min(0.05, (y1 - y0) / 4),
    wide = (t) => 1 + (taper - 1) * t;
  loft(
    c,
    [
      [y0, 0, 0, z, x],
      [y0 + h * 0.25, w * 0.9, d * 0.9, z, x],
      [y0 + h, w, d, z, x],
      [(y0 + y1) / 2, w * wide(0.5), d * wide(0.5), z, x],
      [y1 - h, w * wide(1), d * wide(1), z, x],
      [y1 - h * 0.25, w * 0.9 * wide(1), d * 0.9 * wide(1), z, x],
      [y1, 0, 0, z, x],
    ],
    e,
    n,
  );
}

/** Puntos `[x, y, z, ancho, fondo]` de un aro o arco para `sweep`. */
export function arc(at, from, to, steps, w, h = w) {
  return Array.from({ length: steps + 1 }, (_, i) => [
    ...at(from + ((to - from) * i) / steps),
    w,
    h,
  ]);
}

/** Torso redondeado con pechera opcional. */
export function body(kit, c, belly, w = 1) {
  kit.on("torso");
  kit.loft(
    c,
    [
      [0.25, 0, 0],
      [0.3, 0.2 * w, 0.165 * w],
      [0.44, 0.285 * w, 0.232 * w],
      [0.6, 0.275 * w, 0.225 * w],
      [0.78, 0.232 * w, 0.19 * w],
      [0.94, 0.182 * w, 0.158 * w],
      [0.995, 0, 0],
    ],
    0.85,
    28,
  );
  if (belly)
    kit.loft(
      belly,
      [
        [0.34, 0, 0, 0.18 * w],
        [0.42, 0.17 * w, 0.06, 0.188 * w],
        [0.58, 0.19 * w, 0.07, 0.175 * w],
        [0.74, 0.13 * w, 0.064, 0.14 * w],
        [0.86, 0, 0, 0.15 * w],
      ],
      0.95,
    );
}

/** Brazos con mano de manopla. `extra(s, x)` añade detalles a cada brazo. */
export function arms(kit, { sleeve, hand = sleeve, cuff, r = 1, extra }) {
  const { loft, pad, limb } = kit;
  for (const s of sides) {
    limb("Arm", s);
    loft(sleeve, [
      [0.47, 0, 0, 0.065, s * 0.359],
      [0.535, 0.09 * r, 0.096 * r, 0.043, s * 0.345],
      [0.65, 0.095 * r, 0.1 * r, 0, s * 0.322],
      [0.805, 0.103 * r, 0.112 * r, 0, s * 0.257],
      [0.87, 0.071, 0.075, 0, s * 0.235],
      [0.885, 0, 0, 0, s * 0.224],
    ]);
    if (cuff) pad(cuff, s * 0.351, 0.535, 0.048, 0.106, 0.042, 0.11, 0.8, 16);
    pad(hand, s * 0.366, 0.437, 0.082, 0.096, 0.1, 0.103, 0.85, 16);
    pad(hand, s * 0.305, 0.476, 0.147, 0.051, 0.069, 0.061);
    extra?.(s);
  }
}

/** Piernas cortas con zapato. `sole` y `toe` son opcionales. */
export function legs(kit, { leg, shoe = leg, sole, toe, extra }) {
  const { loft, pad, limb } = kit;
  for (const s of sides) {
    limb("Leg", s);
    const x = s * 0.139;
    loft(leg, [
      [0.09, 0, 0, 0, x],
      [0.187, 0.088, 0.1, 0, x],
      [0.347, 0.114, 0.119, 0, x],
      [0.41, 0.087, 0.09, 0, x],
      [0.427, 0, 0, 0, x],
    ]);
    loft(
      shoe,
      [
        [0.005, 0, 0, 0.045, x],
        [0.035, 0.128, 0.182, 0.045, x],
        [0.11, 0.128, 0.176, 0.044, x],
        [0.165, 0.115, 0.125, 0.005, x],
        [0.225, 0.105, 0.105, 0, x],
        [0.235, 0, 0, 0, x],
      ],
      0.75,
    );
    if (sole) pad(sole, x, 0.038, 0.046, 0.136, 0.036, 0.188, 0.55, 20);
    if (toe)
      for (const j of [-1, 0, 1])
        pad(toe, x + j * 0.072, 0.062, 0.19, 0.046, 0.05, 0.072, 0.95, 10);
    extra?.(s);
  }
}

export function cheeks({ pad }, x, y, z, c = "ff6d78") {
  for (const s of sides) pad(c, s * x, y, z, 0.05, 0.025, 0.017);
}
