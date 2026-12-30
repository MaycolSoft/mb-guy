// Comida viviente: taco, rosquilla, maki y palomitas.
import { TAU, sides, ball, block, disc, arc, body, arms, legs, cheeks } from "./parts.mjs";

const taco = {
  trim: "8a3b12",
  draw(kit) {
    const { on, coat, loft, pad, stroke, eyes, smile, colors } = kit;
    on("head");
    // Dos medias lunas de tortilla con el relleno entre ambas.
    const moon = (c, z, r, d, n = 30) =>
      loft(
        c,
        [
          [1.55 - r, 0, 0, z],
          [1.55 - r * 0.9, r * 0.44, d, z],
          [1.55 - r * 0.66, r * 0.75, d, z],
          [1.55 - r * 0.34, r * 0.94, d, z],
          [1.55, r, d, z],
          [1.585, r * 0.9, d * 0.7, z],
          [1.6, 0, 0, z],
        ],
        0.55,
        n,
      );
    for (const s of sides) moon(coat, s * 0.19, 0.6, 0.092, 30);
    moon("8a4a26", 0, 0.54, 0.12, 20);
    // Lechuga, tomate, queso y cebolla asoman arriba.
    for (let i = 0; i < 9; i++) {
      const x = -0.48 + i * 0.12,
        y = 1.62 + 0.09 * (1 - (x / 0.5) ** 2);
      ball(kit, i % 2 ? "58c23c" : "82da42", x, y, (i % 3) * 0.09 - 0.09, 0.1, 0.1, 0.13, 10);
    }
    for (const [x, z] of [[-0.29, 0.07], [0.02, -0.08], [0.3, 0.05]])
      ball(kit, "f03a3a", x, 1.77, z, 0.09, 0.085, 0.085, 14);
    for (const x of [-0.4, -0.15, 0.16, 0.39])
      stroke(colors.gold, 0.024, [x, 1.66, 0.09], [x + 0.04, 1.84, 0.02], [x + 0.11, 1.85, -0.09, 0]);
    for (const x of [-0.14, 0.17])
      stroke("a84ac4", 0.018, [x - 0.07, 1.74, 0], [x, 1.86, 0.02], [x + 0.07, 1.75, 0]);
    // Manchas tostadas por delante y por detrás.
    for (const [x, y] of [[-0.36, 1.43], [0.39, 1.33], [-0.22, 1.12], [0.12, 1.02], [0.28, 1.47]]) {
      disc(kit, "c97a1e", x, y, -0.279, 0.052, 0.038);
      disc(kit, "d98c25", -x * 1.08, y + 0.06, -0.279, 0.026, 0.022, 0.012, 8);
    }
    for (const s of sides) pad("d98c25", s * 0.39, 1.43, 0.28, 0.03, 0.025, 0.012);
    eyes(0.16, 1.34, 0.278, "8a3b12", 1.1);
    smile(0.296, 1.17);
    cheeks(kit, 0.27, 1.22, 0.278);
    // Sarape rayado.
    body(kit, "1f9e8f");
    for (const [y, c, w] of [[0.44, "f04a55", 0.287], [0.54, colors.milk, 0.283], [0.64, colors.gold, 0.272]])
      loft(c, [[y - 0.035, 0, 0], [y - 0.028, w, w * 0.83], [y + 0.028, w - 0.008, w * 0.82], [y + 0.035, 0, 0]], 0.85, 28);
    for (const s of sides)
      for (const [x, c] of [[0.07, "f04a55"], [0.14, colors.gold]])
        stroke(c, 0.016, [s * x, 0.4, 0.232], [s * x, 0.33, 0.214], [s * x, 0.27, 0.19, 0]);
    arms(kit, { sleeve: "1f9e8f", hand: coat, cuff: "f04a55" });
    legs(kit, { leg: "704028", shoe: "d8412f", sole: colors.milk });
  },
};

const donut = {
  trim: "8d2b64",
  draw(kit) {
    const { on, coat, sweep, pad, stroke, loft, eyes, smile, colors } = kit;
    on("head");
    const R = 0.29,
      at = (r) => (a) => [r * Math.cos(a), 1.45 + r * Math.sin(a), 0];
    // La rosquilla: el hueco se ve de frente y de espaldas.
    sweep(coat, arc(at(R), Math.PI / 2, 2.5 * Math.PI, 20, 0.19), 1, 24, false, 1);
    sweep("ff5fa8", arc(at(R + 0.006), -0.12, Math.PI + 0.12, 14, 0.199), 1, 24, false, 1);
    for (const [a, len] of [[-0.14, 0.1], [0.5, 0.05], [2.6, 0.06], [3.28, 0.11]])
      for (const s of sides)
        ball(kit, "ff5fa8", 0.38 * Math.cos(a), 1.45 + 0.38 * Math.sin(a) - len * 0.5, s * 0.14, 0.065, len, 0.065, 12);
    const tones = [colors.white, colors.gold, colors.mint, "7a48e0", "58d44a"];
    for (const s of sides)
      for (let i = 0; i < 15; i++) {
        const a = 0.12 + i * 0.207,
          r = R + [-0.085, 0.02, 0.1][i % 3],
          z = s * Math.sqrt(Math.max(0, 0.199 ** 2 - (r - R) ** 2)) * 1.02,
          x = r * Math.cos(a),
          y = 1.45 + r * Math.sin(a),
          t = a + i * 1.7;
        stroke(tones[i % 5], 0.014, [x - 0.028 * Math.cos(t), y - 0.028 * Math.sin(t), z], [x + 0.028 * Math.cos(t), y + 0.028 * Math.sin(t), z]);
      }
    ball(kit, "e3163f", 0.02, 1.95, 0, 0.075, 0.07, 0.075, 16);
    stroke("3f8c3a", 0.012, [0.02, 2.0, 0], [0.07, 2.04, 0], [0.14, 2.03, 0, 0]);
    eyes(0.14, 1.215, 0.178, "8d2b64", 1.05);
    smile(0.18, 1.065);
    cheeks(kit, 0.255, 1.11, 0.162);
    body(kit, "7ddfd2");
    loft(colors.milk, [[0.29, 0, 0], [0.31, 0.3, 0.245], [0.42, 0.295, 0.242], [0.45, 0, 0]], 0.9, 28);
    for (const y of [0.57, 0.7])
      pad("ff5fa8", 0, y, y > 0.6 ? 0.205 : 0.224, 0.034, 0.034, 0.018);
    pad("ff5fa8", 0, 0.66, -0.215, 0.11, 0.11, 0.03, 0.9, 16);
    arms(kit, { sleeve: "7ddfd2", hand: coat, cuff: colors.milk });
    legs(kit, { leg: coat, shoe: "ff5fa8", sole: colors.milk });
  },
};

const sushi = {
  trim: "214b3c",
  draw(kit) {
    const { on, coat, loft, sweep, pad, stroke, fin, eyes, smile, colors } = kit;
    on("head");
    block(kit, coat, 0, 0.94, 1.56, 0, 0.43, 0.31, 0.55, 32);
    // Granos de arroz alrededor, fuera de la cara.
    for (let i = 0; i < 44; i++) {
      const a = i * 2.4,
        y = 1.0 + ((i * 0.37) % 1) * 0.46,
        x = 0.405 * Math.cos(a),
        z = 0.29 * Math.sin(a);
      if (z > 0.16 && Math.abs(x) < 0.34) continue;
      disc(kit, colors.white, x, y, z, 0.05, 0.034, 0.05, 8);
    }
    // Salmón: cubre la cabeza y cae por la espalda como una capa.
    const salmon = "ff7438";
    sweep(salmon, [
      [0, 1.51, 0.43, 0.001, 0.001],
      [0, 1.57, 0.36, 0.4, 0.06],
      [0, 1.66, 0.13, 0.49, 0.12],
      [0, 1.65, -0.16, 0.48, 0.12],
      [0, 1.47, -0.37, 0.43, 0.08],
      [0, 1.17, -0.41, 0.33, 0.07],
      [0, 0.99, -0.48, 0.2, 0.05],
      [0, 0.93, -0.56, 0.001, 0.001],
    ], 0.8, 24, false, 4);
    for (const z of [0.2, 0, -0.2])
      stroke("ffd6b8", 0.022, [-0.4, 1.7 - Math.abs(z) * 0.08, z + 0.09, 0], [0, 1.78 - Math.abs(z) * 0.1, z - 0.02], [0.4, 1.7 - Math.abs(z) * 0.08, z + 0.09, 0]);
    for (const y of [1.34, 1.14])
      stroke("ffd6b8", 0.02, [-0.29, y + 0.1, -0.462, 0], [0, y, -0.488], [0.29, y + 0.1, -0.462, 0]);
    eyes(0.165, 1.26, 0.3, "214b3c", 1.05);
    smile(0.318, 1.09);
    cheeks(kit, 0.29, 1.15, 0.292);
    // Kimono de alga con palillos cruzados a la espalda.
    body(kit, "17382f");
    loft("58d44a", [[0.46, 0, 0], [0.48, 0.3, 0.246], [0.57, 0.296, 0.242], [0.59, 0, 0]], 0.85, 28);
    for (const s of sides) {
      fin(colors.milk, s * 0.17, 0.9, 0.13, s * -0.17, -0.26, 0.11, 0.06);
      stroke("c98a4a", 0.026, [s * -0.3, 0.3, -0.31], [s * 0.36, 1.02, -0.36], [s * 0.6, 1.3, -0.3, 0.016]);
    }
    ball(kit, "8fd94a", 0, 0.66, -0.3, 0.12, 0.11, 0.09, 16);
    arms(kit, { sleeve: "17382f", hand: coat, cuff: "58d44a" });
    legs(kit, { leg: coat, shoe: salmon, sole: colors.milk });
  },
};

const palomitas = {
  trim: "7a1f3d",
  draw(kit) {
    const { on, coat, loft, pad, stroke, eyes, smile, colors } = kit;
    on("head");
    // Cubo rayado, más ancho arriba.
    block(kit, coat, 0, 0.93, 1.6, 0, 0.34, 0.27, 0.32, 36, 1.3);
    const wide = (y) => 1 + (0.3 * (y - 0.98)) / 0.57;
    for (const x of [-0.19, 0, 0.19])
      for (const s of sides)
        loft(colors.milk, [
          [0.96, 0, 0, s * 0.263, x * 0.98],
          [0.99, 0.047, 0.018, s * 0.27 * wide(0.99), x * wide(0.99)],
          [1.27, 0.052, 0.018, s * 0.27 * wide(1.27), x * wide(1.27)],
          [1.55, 0.058, 0.018, s * 0.27 * wide(1.55), x * wide(1.55)],
          [1.58, 0, 0, s * 0.27 * wide(1.58), x * wide(1.58)],
        ], 0.4, 12);
    for (const s of sides)
      for (const z of [-0.11, 0.11])
        stroke(colors.milk, 0.035, [s * 0.345, 0.99, z], [s * 0.443, 1.55, z]);
    block(kit, colors.milk, 0, 1.55, 1.63, 0, 0.46, 0.366, 0.32, 36);
    // Frente blanco para la cara.
    pad(colors.milk, 0, 1.27, 0.305, 0.3, 0.24, 0.055, 0.6, 28);
    for (let i = 0; i < 24; i++) {
      const top = i > 15,
        a = (i * TAU) / (top ? 8 : 16),
        r = top ? 0.17 : 0.33,
        y = top ? 1.8 + (i % 3) * 0.025 : 1.68 + (i % 2) * 0.05;
      ball(kit, i % 3 ? "fff0b8" : "ffd24d", r * Math.cos(a), y, r * 0.75 * Math.sin(a), 0.12, 0.11, 0.11, 10);
    }
    ball(kit, "fff0b8", 0, 1.9, 0, 0.14, 0.12, 0.13, 14);
    ball(kit, "fff0b8", 0.5, 1.6, 0.08, 0.075, 0.07, 0.07, 12);
    eyes(0.14, 1.3, 0.348, "7a1f3d");
    smile(0.362, 1.15);
    cheeks(kit, 0.23, 1.19, 0.352);
    body(kit, colors.milk);
    for (const s of sides) {
      stroke(coat, 0.04, [s * 0.12, 0.92, 0.14], [s * 0.13, 0.6, 0.232], [s * 0.12, 0.36, 0.208]);
      stroke(coat, 0.04, [s * 0.12, 0.92, -0.14], [s * 0.13, 0.6, -0.232], [s * 0.12, 0.36, -0.208]);
      pad(colors.gold, s * 0.075, 0.9, 0.19, 0.085, 0.05, 0.035);
    }
    // Entrada gigante a la espalda.
    block(kit, colors.gold, 0, 0.5, 0.75, -0.265, 0.19, 0.035, 0.25, 20);
    pad(coat, 0, 0.625, -0.3, 0.1, 0.055, 0.015, 0.5);
    arms(kit, { sleeve: coat, hand: "ffd24d", cuff: colors.milk });
    legs(kit, { leg: coat, shoe: colors.milk, sole: coat });
  },
};

export const foods = { taco, donut, sushi, palomitas };
