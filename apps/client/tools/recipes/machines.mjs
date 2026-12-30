// Robots y aparatos: tele, tostadora, máquina de chicles y cohete.
import { TAU, sides, ball, block, arc, body, arms, legs, cheeks } from "./parts.mjs";

/** Enchufe al final de un cable que sale de la espalda. */
function plug(kit, c) {
  const { stroke, colors } = kit;
  stroke(colors.ink, 0.032, [0, 0.45, -0.2], [0.06, 0.25, -0.43], [0.3, 0.2, -0.52], [0.45, 0.38, -0.56], [0.42, 0.55, -0.57]);
  block(kit, c, 0.42, 0.54, 0.68, -0.57, 0.085, 0.065, 0.45, 16);
  for (const x of [0.385, 0.455])
    stroke(colors.gold, 0.017, [x, 0.67, -0.57], [x, 0.77, -0.57]);
}

const tele = {
  trim: "1b7f8c",
  draw(kit) {
    const { on, coat, pad, stroke, loft, colors } = kit;
    on("head");
    block(kit, coat, 0, 0.94, 1.66, 0.03, 0.52, 0.26, 0.28, 40);
    // Joroba del tubo, con rejillas: la firma de la espalda.
    block(kit, "1b7f8c", 0, 1.02, 1.56, -0.31, 0.34, 0.15, 0.35, 28);
    for (let j = 0; j < 4; j++)
      stroke(colors.ink, 0.02, [-0.23, 1.12 + j * 0.1, -0.462], [0.23, 1.12 + j * 0.1, -0.462]);
    pad(colors.milk, -0.07, 1.3, 0.287, 0.4, 0.3, 0.035, 0.4, 36);
    pad("11163a", -0.07, 1.3, 0.305, 0.365, 0.262, 0.032, 0.45, 36);
    // Cara de píxeles.
    for (const s of sides) {
      const x = -0.07 + s * 0.15;
      pad(colors.mint, x, 1.35, 0.33, 0.058, 0.085, 0.013, 0.4);
      pad(colors.white, x - 0.018, 1.39, 0.34, 0.018, 0.022, 0.008, 0.4);
      pad(colors.rose, -0.07 + s * 0.25, 1.21, 0.33, 0.045, 0.022, 0.012, 0.4);
    }
    for (const [x, y] of [[-0.09, 1.21], [-0.045, 1.175], [0, 1.175], [0.045, 1.175], [0.09, 1.21]])
      pad(colors.mint, x - 0.07, y, 0.33, 0.024, 0.022, 0.012, 0.3, 8);
    for (const y of [1.45, 1.28])
      ball(kit, colors.gold, 0.415, y, 0.29, 0.055, 0.055, 0.05, 16);
    for (let j = 0; j < 3; j++)
      stroke(colors.ink, 0.012, [0.37, 1.04 + j * 0.045, 0.29], [0.47, 1.04 + j * 0.045, 0.29]);
    for (const s of sides) {
      stroke("c9d3e0", 0.018, [s * 0.05, 1.65, -0.05], [s * 0.34, 1.93, -0.08]);
      ball(kit, "ff5a5f", s * 0.34, 1.93, -0.08, 0.06, 0.06, 0.06, 14);
    }
    ball(kit, "c9d3e0", 0, 1.66, -0.05, 0.11, 0.06, 0.1, 16);
    body(kit, "394a78");
    block(kit, coat, 0, 0.48, 0.78, 0.19, 0.16, 0.06, 0.3, 20);
    for (const [i, c] of ["ff5a5f", "ffd33d", "58d44a", "32edf1"].entries())
      block(kit, c, -0.0975 + i * 0.065, 0.55, 0.72, 0.245, 0.03, 0.012, 0.3, 8);
    plug(kit, coat);
    arms(kit, { sleeve: coat, hand: colors.milk, cuff: "1b7f8c" });
    legs(kit, { leg: "394a78", shoe: coat, sole: colors.milk });
  },
};

const tostada = {
  trim: "a23c2a",
  draw(kit) {
    const { on, coat, pad, stroke, loft, eyes, smile, colors } = kit;
    on("head");
    block(kit, coat, 0, 0.99, 1.54, 0, 0.5, 0.3, 0.42, 40);
    block(kit, "e6463c", 0, 0.93, 1.03, 0, 0.51, 0.31, 0.42, 40);
    for (const s of sides) {
      const z = s * 0.11;
      // Ranura y rebanada saliendo.
      block(kit, colors.ink, 0, 1.5, 1.555, z, 0.36, 0.062, 0.3, 24);
      const slice = (c, k, d) =>
        loft(c, [
          [1.45, 0, 0, z],
          [1.47, 0.27 * k, d, z],
          [1.72, 0.27 * k, d, z],
          [1.79, 0.33 * k, d, z],
          [1.88, 0.31 * k, d, z],
          [1.93 * (k < 1 ? 0.996 : 1), 0.18 * k, d * 0.8, z],
          [1.945 * (k < 1 ? 0.995 : 1), 0, 0, z],
        ], 0.45, 28);
      slice("b96a26", 1, 0.047);
      slice("ffd98a", 0.86, 0.056);
    }
    pad("e07f2c", 0.07, 1.74, -0.168, 0.09, 0.06, 0.012);
    // Palanca lateral y ruedas traseras.
    stroke(colors.ink, 0.022, [0.47, 1.36, 0], [0.57, 1.36, 0]);
    block(kit, "e6463c", 0.6, 1.32, 1.4, 0, 0.05, 0.085, 0.5, 16);
    for (let j = 0; j < 3; j++)
      stroke(colors.ink, 0.018, [-0.25, 1.14 + j * 0.08, -0.302], [0.05, 1.14 + j * 0.08, -0.302]);
    ball(kit, "e6463c", 0.24, 1.22, -0.295, 0.09, 0.09, 0.04, 20);
    stroke(colors.milk, 0.014, [0.24, 1.22, -0.338], [0.265, 1.275, -0.335]);
    eyes(0.17, 1.3, 0.29, "a23c2a", 1.1);
    smile(0.305, 1.14);
    cheeks(kit, 0.31, 1.18, 0.288);
    body(kit, "e6463c", colors.milk);
    plug(kit, "e6463c");
    arms(kit, { sleeve: coat, hand: "e6463c", cuff: colors.ink });
    legs(kit, { leg: colors.ink, shoe: coat, sole: "e6463c" });
  },
};

const chicle = {
  trim: "2352b8",
  draw(kit) {
    const { on, coat, pad, stroke, loft, eyes, smile, colors } = kit;
    on("head");
    ball(kit, "d5f1ff", 0, 1.38, 0, 0.45, 0.43, 0.42, 40);
    // Bolas por detrás, arriba y a los lados; la cara queda libre.
    const tones = ["ff3d55", "ffd33d", "3fcf5a", "2f8cff", "b45cff", "ff8a2a"];
    for (let i = 0; i < 60; i++) {
      const y = 1 - (2 * (i + 0.5)) / 60,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996,
        x = r * Math.cos(a),
        z = r * Math.sin(a);
      if (y < -0.75 || (z > 0.25 && y < 0.55)) continue;
      ball(kit, tones[i % 6], x * 0.43, 1.38 + y * 0.41, z * 0.4, 0.085, 0.085, 0.085, 8);
    }
    block(kit, coat, 0, 0.92, 1.035, 0, 0.3, 0.27, 0.7, 28);
    block(kit, coat, 0, 1.775, 1.87, 0, 0.19, 0.18, 0.7, 28);
    ball(kit, colors.gold, 0, 1.915, 0, 0.07, 0.06, 0.07, 16);
    eyes(0.155, 1.3, 0.398, "2352b8", 1.1);
    smile(0.408, 1.14);
    cheeks(kit, 0.265, 1.19, 0.375);
    // Base de la máquina con manivela delante y ranura detrás.
    on("torso");
    block(kit, coat, 0, 0.3, 0.97, 0, 0.29, 0.23, 0.45, 32, 0.72);
    block(kit, "a81830", 0, 0.29, 0.37, 0, 0.31, 0.25, 0.45, 32);
    ball(kit, "d8e0ec", 0, 0.66, 0.205, 0.12, 0.12, 0.05, 24);
    stroke(colors.ink, 0.026, [-0.075, 0.66, 0.265], [0.075, 0.66, 0.265]);
    pad(colors.ink, 0, 0.47, 0.245, 0.09, 0.055, 0.025, 0.45);
    pad(colors.gold, 0, 0.62, -0.225, 0.13, 0.16, 0.03, 0.4, 20);
    stroke(colors.ink, 0.018, [0, 0.57, -0.262], [0, 0.69, -0.262]);
    arms(kit, { sleeve: "d8e0ec", hand: coat, cuff: coat });
    legs(kit, { leg: "d8e0ec", shoe: coat, sole: colors.milk });
  },
};

const cohete = {
  trim: "243a8f",
  draw(kit) {
    const { on, coat, loft, sweep, pad, stroke, star, eyes, smile, colors } = kit;
    on("head");
    const red = "f0353f";
    loft(coat, [
      [0.92, 0, 0],
      [0.95, 0.3, 0.27],
      [1.12, 0.41, 0.35],
      [1.34, 0.42, 0.36],
      [1.55, 0.35, 0.3],
      [1.68, 0.27, 0.23],
      [1.72, 0, 0],
    ], 0.95, 40);
    loft(red, [
      [1.6, 0, 0],
      [1.63, 0.335, 0.29],
      [1.76, 0.25, 0.215],
      [1.86, 0.145, 0.125],
      [1.93, 0.06, 0.052],
      [1.965, 0, 0],
    ], 0.95, 36);
    ball(kit, colors.gold, 0, 1.965, 0, 0.038, 0.045, 0.038, 12);
    // Ojo de buey alrededor de la cara.
    sweep("2f6bd8", arc((a) => [0.305 * Math.cos(a), 1.26 + 0.265 * Math.sin(a), 0.37 - 0.085 * Math.cos(a) ** 2 - 0.025 * Math.sin(a) ** 2], 0, TAU, 24, 0.035), 1, 12, false, 1);
    pad("ffd2b0", 0, 1.26, 0.29, 0.28, 0.245, 0.085, 0.95, 32);
    pad(colors.ink, 0, 1.33, -0.33, 0.13, 0.13, 0.035, 1, 24);
    pad("7fd8ff", 0, 1.33, -0.354, 0.09, 0.09, 0.025, 1, 20);
    eyes(0.115, 1.29, 0.368, "243a8f", 0.95);
    smile(0.378, 1.14);
    cheeks(kit, 0.2, 1.18, 0.352);
    body(kit, coat);
    loft(red, [[0.72, 0, 0], [0.74, 0.262, 0.215], [0.82, 0.236, 0.196], [0.84, 0, 0]], 0.85, 28);
    star(colors.gold, 0, 0.6, 0.232, 0.085);
    // Aletas grandes y dos propulsores con llama.
    for (const s of sides) {
      sweep(red, [
        [s * 0.22, 0.78, -0.12, 0.1, 0.028],
        [s * 0.42, 0.6, -0.25, 0.15, 0.033],
        [s * 0.57, 0.36, -0.34, 0.11, 0.028],
        [s * 0.63, 0.15, -0.37, 0.001, 0.001],
      ], 0.8, 16);
      const x = s * 0.15;
      loft("cbd5e6", [
        [0.46, 0, 0, -0.33, x],
        [0.48, 0.115, 0.11, -0.33, x],
        [0.88, 0.115, 0.11, -0.33, x],
        [0.98, 0.07, 0.07, -0.33, x],
        [1.0, 0, 0, -0.33, x],
      ], 0.9, 20);
      block(kit, red, x, 0.62, 0.69, -0.33, 0.124, 0.12, 0.9, 20);
      block(kit, "394a78", x, 0.41, 0.49, -0.33, 0.09, 0.09, 0.9, 16);
      loft("ff7a1e", [
        [0.12, 0, 0, -0.42, x * 1.1],
        [0.29, 0.075, 0.07, -0.36, x],
        [0.4, 0.085, 0.08, -0.33, x],
        [0.43, 0, 0, -0.33, x],
      ], 1, 16);
      pad("ffe14a", x, 0.33, -0.405, 0.045, 0.08, 0.025);
    }
    arms(kit, { sleeve: coat, hand: red, cuff: "2f6bd8" });
    legs(kit, { leg: coat, shoe: red, sole: "cbd5e6" });
  },
};

export const machines = { tele, tostada, chicle, cohete };
