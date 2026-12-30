// Animales: caracol, erizo, mofeta, ajolote, pavo real y yeti.
import { TAU, sides, ball, block, disc, arc, body, arms, legs, cheeks } from "./parts.mjs";

const caracol = {
  trim: "2e6b45",
  draw(kit) {
    const { on, coat, sweep, loft, pad, stroke, smile, eyes, colors } = kit;
    on("head");
    ball(kit, coat, 0, 1.27, 0.01, 0.4, 0.34, 0.34, 40);
    // Ojos en la punta de dos antenas.
    for (const s of sides) {
      sweep(coat, [
        [s * 0.15, 1.5, 0.06, 0.085, 0.085],
        [s * 0.23, 1.68, 0.09, 0.055, 0.055],
        [s * 0.25, 1.8, 0.1, 0.06, 0.06],
      ], 1, 14);
      ball(kit, colors.white, s * 0.26, 1.85, 0.1, 0.13, 0.135, 0.115, 24);
    }
    eyes(0.26, 1.845, 0.2, "2e6b45", 1.05);
    smile(0.372, 1.17);
    cheeks(kit, 0.24, 1.2, 0.29);
    body(kit, coat, "e8ffc4");
    // Concha en espiral: llena la espalda.
    const shell = "f28a2e",
      spiral = (grow, x) => {
        const path = [];
        for (let i = 0; i <= 36; i++) {
          const t = i / 36,
            a = -0.5 + t * TAU * 2.1,
            r = 0.31 * (1 - t) ** 0.85,
            w = (0.2 - 0.12 * t) * grow;
          path.push([x * (1 - t), 0.7 + r * Math.sin(a), -0.52 - r * Math.cos(a), w, w * 0.78]);
        }
        return path;
      };
    sweep(shell, spiral(1, 0), 0.9, 18);
    for (const s of sides) sweep("ffd08a", spiral(0.34, s * 0.17), 1, 8);
    ball(kit, "c9581d", 0, 0.7, -0.52, 0.21, 0.09, 0.09, 16);
    stroke("ffd08a", 0.03, [-0.19, 0.7, -0.58], [0, 0.7, -0.63], [0.19, 0.7, -0.58]);
    sweep(coat, [
      [0, 0.32, -0.12, 0.17, 0.11],
      [0, 0.2, -0.42, 0.13, 0.07],
      [0, 0.17, -0.67, 0, 0],
    ]);
    arms(kit, { sleeve: coat });
    legs(kit, { leg: coat, shoe: "5fb85a", sole: "e8ffc4" });
  },
};

const erizo = {
  trim: "5a2d18",
  draw(kit) {
    const { on, coat, pad, fin, stroke, eyes, smile, colors } = kit;
    const face = "ffd2a1",
      tip = "f4b25c";
    on("head");
    ball(kit, coat, 0, 1.29, -0.02, 0.43, 0.37, 0.36, 36);
    pad(face, 0, 1.23, 0.19, 0.33, 0.27, 0.19, 0.9, 32);
    // Púas en abanico por arriba y por detrás.
    const spike = (x, y, z, dx, dy, dz, r, c) =>
      kit.sweep(c, [
        [x, y, z, r * 0.6, r * 0.6],
        [x + dx * 0.3, y + dy * 0.3, z + dz * 0.3, r * 0.85, r * 0.7],
        [x + dx, y + dy, z + dz, 0.001, 0.001],
      ], 0.8, 10, false, 1);
    for (let i = 0; i < 46; i++) {
      const y = 1 - (2 * (i + 0.5)) / 46,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      if (z > 0.3 || y < -0.45) continue;
      spike(x * 0.36, 1.3 + y * 0.31, z * 0.29 - 0.02, x * 0.23, y * 0.21 + 0.05, z * 0.21 - 0.1, 0.105, i % 3 ? coat : tip);
    }
    for (const s of sides) {
      ball(kit, face, s * 0.34, 1.54, 0.09, 0.11, 0.12, 0.07, 18);
      ball(kit, colors.rose, s * 0.345, 1.545, 0.14, 0.06, 0.07, 0.03, 14);
    }
    eyes(0.14, 1.27, 0.355, "5a2d18");
    ball(kit, colors.ink, 0, 1.19, 0.43, 0.058, 0.042, 0.04, 16);
    smile(0.385, 1.09);
    cheeks(kit, 0.24, 1.15, 0.33);
    body(kit, coat, face);
    for (let j = 0; j < 5; j++)
      for (let i = -2; i <= 2; i++) {
        if (j % 2 && i === 2) continue;
        const x = (i + (j % 2) * 0.5) * 0.115,
          y = 0.38 + j * 0.135;
        spike(x * 0.9, y, -0.17, x * 0.5, 0.1, -0.24, 0.085, (i + j) % 3 ? coat : tip);
      }
    arms(kit, { sleeve: coat, hand: face });
    legs(kit, { leg: coat, shoe: face, toe: face });
  },
};

const mofeta = {
  trim: "7a3fd0",
  draw(kit) {
    const { on, coat, sweep, loft, pad, stroke, fin, eyes, smile, colors } = kit;
    const white = "f6f3ff";
    on("head");
    ball(kit, coat, 0, 1.28, 0, 0.43, 0.36, 0.35, 40);
    for (const s of sides) {
      ball(kit, coat, s * 0.3, 1.56, -0.02, 0.13, 0.15, 0.08, 20);
      ball(kit, colors.rose, s * 0.3, 1.56, 0.045, 0.07, 0.085, 0.03, 14);
      fin(white, s * 0.3, 1.17, 0.12, s * 0.2, -0.06, -0.02, 0.1);
    }
    sweep(white, [
      [0, 1.4, 0.33, 0.02, 0.01],
      [0, 1.54, 0.27, 0.08, 0.035],
      [0, 1.65, 0.05, 0.14, 0.04],
      [0, 1.6, -0.2, 0.15, 0.04],
      [0, 1.4, -0.33, 0.14, 0.035],
      [0, 1.08, -0.3, 0.09, 0.03],
    ], 0.9, 20);
    pad(white, 0, 1.13, 0.27, 0.2, 0.13, 0.12, 0.95, 24);
    eyes(0.165, 1.31, 0.33, "7a3fd0", 1.08);
    ball(kit, "ff6d9a", 0, 1.19, 0.39, 0.05, 0.036, 0.03, 14);
    smile(0.386, 1.095);
    cheeks(kit, 0.29, 1.2, 0.27);
    // Lazo entre las orejas.
    for (const s of sides) ball(kit, "ff4f9a", 0.2 + s * 0.085, 1.66, 0.12, 0.09, 0.065, 0.045, 16);
    ball(kit, "ff9cc6", 0.2, 1.66, 0.145, 0.04, 0.045, 0.035, 12);
    body(kit, coat, white);
    // Cola enorme en alto con dos rayas: se reconoce desde lejos.
    const tail = [
      [0, 0.42, -0.16, 0.08],
      [0, 0.45, -0.45, 0.15],
      [0, 0.77, -0.63, 0.21],
      [0, 1.2, -0.63, 0.25],
      [0, 1.62, -0.56, 0.23],
      [0, 1.86, -0.41, 0.13],
      [0, 1.83, -0.27, 0.001],
    ];
    sweep(coat, tail.map(([x, y, z, r]) => [x, y, z, r, r * 0.85]), 0.95, 24, false, 3);
    for (const s of sides)
      sweep(white, tail.slice(1).map(([x, y, z, r], i) => [x + s * r * 0.48, y + (i > 3 ? r * 0.45 : 0), z - r * 0.66, r * 0.27, r * 0.27]), 1, 10, false, 3);
    arms(kit, { sleeve: coat, hand: white });
    legs(kit, { leg: coat, shoe: coat, toe: white });
  },
};

const ajolote = {
  trim: "8c2f7a",
  draw(kit) {
    const { on, coat, sweep, pad, stroke, fin, eyes, colors } = kit;
    const gill = "e8327e";
    on("head");
    ball(kit, coat, 0, 1.27, 0, 0.47, 0.32, 0.34, 40);
    // Tres branquias plumosas a cada lado.
    for (const s of sides)
      for (let j = 0; j < 3; j++) {
        const a = 0.85 - j * 0.55,
          x = s * 0.4,
          y = 1.3 + 0.16 * Math.sin(a),
          X = s * (0.42 + 0.3 * Math.cos(a)),
          Y = y + 0.34 * Math.sin(a);
        sweep(gill, [
          [x, y, -0.04, 0.06, 0.05],
          [(x + X) / 2, (y + Y) / 2 + 0.03, -0.07, 0.048, 0.04],
          [X, Y + 0.02, -0.09, 0.012, 0.012],
        ], 1, 10);
        for (let k = 1; k <= 3; k++) {
          const t = k / 3.4;
          ball(kit, "ff5c9d", x + (X - x) * t, y + (Y - y) * t + 0.06, -0.06, 0.045, 0.055, 0.035, 10);
        }
      }
    eyes(0.24, 1.31, 0.29, "8c2f7a", 0.95);
    stroke("8c2f7a", 0.015, [-0.18, 1.18, 0.3, 0], [-0.1, 1.13, 0.325], [0, 1.115, 0.335], [0.1, 1.13, 0.325], [0.18, 1.18, 0.3, 0]);
    cheeks(kit, 0.34, 1.2, 0.235, "ff4f8b");
    for (const [x, y] of [[-0.05, 1.5], [0.06, 1.52], [0, 1.45]])
      pad("e8649c", x, y, 0.255 + (1.52 - y) * 0.55, 0.018, 0.018, 0.012);
    body(kit, coat, "ffe3ee");
    // Cola con aleta vertical.
    sweep(gill, [
      [0, 0.52, -0.16, 0.03, 0.14],
      [0, 0.54, -0.45, 0.04, 0.27],
      [0, 0.68, -0.7, 0.035, 0.27],
      [0, 0.94, -0.86, 0.025, 0.17],
      [0, 1.14, -0.9, 0.001, 0.001],
    ], 0.9, 20);
    sweep(coat, [
      [0, 0.5, -0.14, 0.12, 0.12],
      [0, 0.52, -0.45, 0.095, 0.12],
      [0, 0.67, -0.69, 0.07, 0.085],
      [0, 0.94, -0.85, 0.035, 0.04],
      [0, 1.07, -0.88, 0.001, 0.001],
    ], 1, 18);
    for (let j = 0; j < 4; j++)
      ball(kit, "ff5c9d", 0, 0.97 - j * 0.13, -0.175 - (j > 2 ? 0.05 : 0), 0.04, 0.05, 0.04, 10);
    arms(kit, { sleeve: coat, extra: (s) => [-1, 0, 1].forEach((j) => ball(kit, gill, s * 0.366 + j * 0.055, 0.35, 0.11, 0.028, 0.04, 0.028, 10)) });
    legs(kit, { leg: coat, shoe: coat, toe: gill });
  },
};

const pavo = {
  trim: "0d3f7a",
  draw(kit) {
    const { on, coat, sweep, pad, stroke, fin, eyes, colors } = kit;
    on("head");
    ball(kit, coat, 0, 1.26, 0.01, 0.38, 0.33, 0.33, 40);
    for (const s of sides) pad(colors.white, s * 0.155, 1.3, 0.26, 0.13, 0.145, 0.075, 1, 24);
    eyes(0.155, 1.3, 0.335, "0d3f7a");
    sweep(colors.gold, [
      [0, 1.17, 0.31, 0.11, 0.075],
      [0, 1.14, 0.43, 0.065, 0.045],
      [0, 1.09, 0.51, 0.001, 0.001],
    ], 0.85, 16);
    for (const i of [-1, 0, 1]) {
      const x = i * 0.14,
        y = 1.8 - Math.abs(i) * 0.06;
      stroke(coat, 0.017, [i * 0.04, 1.55, 0], [x * 0.8, y - 0.09, 0], [x, y, 0]);
      ball(kit, "14c2a3", x, y + 0.025, 0, 0.065, 0.075, 0.035, 16);
      disc(kit, colors.gold, x, y + 0.025, 0.033, 0.026, 0.03, 0.01, 8);
      disc(kit, colors.gold, x, y + 0.025, -0.033, 0.026, 0.03, 0.01, 8);
    }
    body(kit, coat, "3ad0c0");
    // Abanico de plumas con ocelos por las dos caras.
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.29,
        L = 1.06 - 0.012 * Math.abs(i),
        s = Math.sin(a),
        c = Math.cos(a),
        z = -0.43 - (Math.abs(i) % 2) * 0.035,
        at = (t, w, h) => [s * L * t, 0.7 + c * L * t, z, w, h];
      // La hoja va de canto en X·Y: ancha en el plano, fina en fondo.
      sweep(i % 2 ? "12a86b" : "1cc98a", [
        at(0.12, 0.035, 0.022),
        at(0.45, 0.1, 0.024),
        at(0.78, 0.17, 0.026),
        at(0.96, 0.14, 0.024),
        at(1.06, 0.001, 0.001),
      ], 0.9, 10);
      const x = s * L * 0.83,
        y = 0.7 + c * L * 0.83;
      for (const f of sides) {
        disc(kit, colors.gold, x, y, z + f * 0.027, 0.098, 0.11, 0.012, 12);
        disc(kit, "1668d8", x, y, z + f * 0.036, 0.065, 0.075, 0.01);
        disc(kit, colors.ink, x, y - 0.012, z + f * 0.044, 0.032, 0.038, 0.008, 8);
        kit.sweep("e9ff9a", [
          [s * 0.2, 0.7 + c * 0.2, z + f * 0.028, 0.008],
          [s * L * 0.68, 0.7 + c * L * 0.68, z + f * 0.03, 0.008],
        ], 1, 6, false, 1);
      }
    }
    arms(kit, {
      sleeve: coat,
      extra: (s) => {
        for (let j = 0; j < 2; j++)
          fin("14c2a3", s * 0.37, 0.66 - j * 0.055, 0.0, s * 0.1, -0.15, -0.09, 0.052);
      },
    });
    legs(kit, { leg: colors.gold, shoe: colors.gold, toe: colors.gold });
  },
};

const yeti = {
  trim: "1d5fa8",
  draw(kit) {
    const { on, coat, sweep, pad, stroke, fin, eyes, colors } = kit;
    const skin = "8fd0f5",
      horn = "46618f",
      scarf = "f2542d";
    on("head");
    ball(kit, coat, 0, 1.3, -0.02, 0.45, 0.39, 0.37, 40);
    pad(skin, 0, 1.24, 0.22, 0.31, 0.24, 0.15, 0.9, 32);
    for (const s of sides) {
      // Cuernos curvos.
      sweep(horn, [
        [s * 0.3, 1.52, 0, 0.11, 0.11],
        [s * 0.53, 1.6, 0, 0.085, 0.085],
        [s * 0.62, 1.79, 0.02, 0.055, 0.055],
        [s * 0.53, 1.95, 0.05, 0.001, 0.001],
      ], 1, 18, false, 3);
      fin(coat, s * 0.37, 1.22, 0.05, s * 0.22, -0.13, 0, 0.11);
      stroke(coat, 0.045, [s * 0.04, 1.43, 0.37, 0.02], [s * 0.15, 1.45, 0.36], [s * 0.28, 1.39, 0.3, 0]);
      fin(colors.white, s * 0.07, 1.105, 0.385, 0, 0.055, 0.012, 0.025);
    }
    for (let i = -2; i <= 2; i++)
      fin(coat, i * 0.08, 1.62, 0.1 - Math.abs(i) * 0.03, i * 0.07, 0.17 - Math.abs(i) * 0.03, 0.03, 0.09);
    eyes(0.13, 1.29, 0.36, "1d5fa8", 0.88);
    ball(kit, horn, 0, 1.2, 0.385, 0.075, 0.05, 0.035, 16);
    stroke(colors.ink, 0.015, [-0.12, 1.135, 0.36, 0], [-0.06, 1.102, 0.382], [0, 1.095, 0.388], [0.06, 1.102, 0.382], [0.12, 1.135, 0.36, 0]);
    body(kit, coat, skin, 1.12);
    // Melena en capas por la espalda y bufanda que vuela.
    for (let j = 0; j < 4; j++)
      for (let i = -2; i <= 2; i++) {
        if (j % 2 && i === 2) continue;
        const x = (i + (j % 2) * 0.5) * 0.12;
        fin(j % 2 ? "cfe0fa" : coat, x, 0.83 - j * 0.14, -0.2, x * 0.25, -0.2, -0.1, 0.09);
      }
    sweep(scarf, arc((a) => [0.25 * Math.cos(a), 0.945, 0.215 * Math.sin(a)], 0, TAU, 20, 0.065), 1, 14, false, 1);
    for (const s of sides)
      sweep(scarf, [
        [s * 0.07, 0.945, -0.21, 0.07, 0.035],
        [s * 0.2, 0.87, -0.39, 0.09, 0.03],
        [s * 0.34, 0.67 + s * 0.04, -0.45, 0.095, 0.028],
      ], 0.5, 14);
    arms(kit, { sleeve: coat, hand: skin, r: 1.3, extra: (s) => fin(coat, s * 0.39, 0.6, 0, s * 0.1, -0.13, -0.02, 0.09) });
    legs(kit, { leg: coat, shoe: skin, toe: skin });
  },
};

export const animals = { caracol, erizo, mofeta, ajolote, pavo, yeti };
