// Fantasía, espacio y humor: cofre, momia, saturno, ovni, patito y cactus.
import { TAU, sides, ball, block, disc, arc, body, arms, legs, cheeks } from "./parts.mjs";

const cofre = {
  trim: "5b2a86",
  draw(kit) {
    const { on, coat, loft, pad, stroke, fin, eyes, star, colors } = kit;
    const iron = colors.gold,
      dark = "5e2f18";
    on("head");
    block(kit, coat, 0, 0.93, 1.3, 0, 0.5, 0.34, 0.25, 22);
    block(kit, "2a0f22", 0, 1.27, 1.45, -0.02, 0.45, 0.29, 0.3, 28);
    // Tapa abombada.
    loft(coat, [
      [1.41, 0, 0],
      [1.43, 0.5, 0.34],
      [1.56, 0.52, 0.36],
      [1.69, 0.5, 0.31],
      [1.79, 0.47, 0.21],
      [1.84, 0.4, 0.09],
      [1.85, 0, 0],
    ], 0.3, 20);
    block(kit, iron, 0, 1.275, 1.315, 0, 0.515, 0.355, 0.25, 24);
    block(kit, iron, 0, 1.415, 1.465, 0, 0.525, 0.365, 0.25, 24);
    for (const s of sides) {
      // Flejes de delante atrás pasando por la tapa.
      const x = s * 0.33;
      for (const f of sides) {
        stroke(iron, 0.042, [x, 0.95, f * 0.335], [x, 1.28, f * 0.342]);
        stroke(iron, 0.042, [x, 1.45, f * 0.35], [x, 1.62, f * 0.352], [x, 1.76, f * 0.255], [x, 1.845, f * 0.1], [x, 1.855, 0]);
        for (const y of [1.02, 1.19, 1.54])
          disc(kit, "fff0a6", x, y, f * (y > 1.4 ? 0.39 : 0.377), 0.018, 0.018, 0.012, 8);
      }
      stroke(dark, 0.012, [s * 0.5, 1.11, -0.25], [s * 0.5, 1.11, 0.25]);
    }
    for (let i = -3; i <= 3; i++) {
      fin("fff6e0", i * 0.11, 1.31, 0.3, 0, 0.085, 0.012, 0.038);
      if (i) fin("fff6e0", i * 0.11 - Math.sign(i) * 0.05, 1.425, 0.31, 0, -0.078, 0.012, 0.034);
    }
    // Lengua colgando y cerradura.
    stroke("ff5a86", 0.062, [0.08, 1.3, 0.24], [0.1, 1.3, 0.37], [0.13, 1.16, 0.4, 0.052]);
    pad(iron, -0.14, 1.14, 0.355, 0.085, 0.095, 0.03, 0.5, 20);
    pad(colors.ink, -0.14, 1.155, 0.385, 0.025, 0.025, 0.012);
    pad(colors.ink, -0.14, 1.115, 0.385, 0.012, 0.035, 0.012);
    eyes(0.17, 1.61, 0.355, "5b2a86", 1.12);
    // Bisagras y placa en la trasera; monedas y joya encima.
    for (const x of [-0.17, 0.17]) {
      block(kit, iron, x, 1.24, 1.5, -0.365, 0.055, 0.022, 0.3, 12);
      ball(kit, "c98512", x, 1.36, -0.39, 0.085, 0.035, 0.035, 14);
    }
    star("fff0a6", 0, 1.12, -0.35, 0.1);
    for (const [x, z] of [[-0.14, 0], [0.02, -0.06], [0.17, 0.04]])
      ball(kit, iron, x, 1.88, z, 0.1, 0.032, 0.1, 18);
    ball(kit, "2fd6ff", 0.01, 1.935, -0.04, 0.065, 0.075, 0.06, 6);
    body(kit, dark, null, 0.95);
    loft(iron, [[0.45, 0, 0], [0.47, 0.285, 0.232], [0.54, 0.28, 0.229], [0.56, 0, 0]], 0.85, 28);
    ball(kit, coat, 0, 0.66, -0.23, 0.17, 0.17, 0.11, 20);
    star(iron, 0, 0.66, -0.345, 0.09);
    arms(kit, { sleeve: coat, hand: iron, cuff: dark });
    legs(kit, { leg: dark, shoe: coat, sole: iron });
  },
};

const momia = {
  trim: "6a3fb0",
  draw(kit) {
    const { on, coat, sweep, pad, stroke, loft, eyes, star, colors } = kit;
    const light = "f4ead0",
      shade = "a8916a";
    on("head");
    ball(kit, coat, 0, 1.29, 0, 0.42, 0.37, 0.35, 40);
    // Vendas inclinadas, cada una con su tono.
    const wrap = (c, y, tilt, pitch, w = 0.052) => {
      const k = Math.sqrt(Math.max(0.1, 1 - ((y - 1.29) / 0.385) ** 2));
      sweep(c, arc((a) => [0.425 * k * Math.cos(a), y + tilt * Math.cos(a) + pitch * Math.sin(a), 0.355 * k * Math.sin(a)], 0, TAU, 24, 0.018, w), 1, 10, false, 1);
    };
    wrap(light, 1.55, 0.04, -0.02);
    wrap(shade, 1.47, -0.05, 0.02, 0.022);
    wrap(light, 1.1, -0.04, 0);
    wrap(shade, 1.02, 0.03, -0.02, 0.022);
    wrap(light, 1.45, 0.07, 0.03, 0.04);
    wrap(light, 1.13, 0.02, 0.07, 0.035);
    pad("2b1c46", 0, 1.3, 0.268, 0.315, 0.12, 0.095, 0.65, 32);
    eyes(0.135, 1.3, 0.352, "ffd33d", 0.92);
    stroke(shade, 0.018, [-0.09, 1.11, 0.335], [0.02, 1.135, 0.355], [0.11, 1.115, 0.33]);
    // Mechón de vendas suelto en la coronilla y colgando atrás.
    sweep(light, [
      [0, 1.63, 0, 0.07, 0.018],
      [0.09, 1.85, -0.03, 0.065, 0.016],
      [0.25, 1.83, -0.08, 0.05, 0.014],
      [0.33, 1.72, -0.1, 0.001, 0.001],
    ], 0.4, 10);
    for (const s of sides)
      sweep(s > 0 ? light : coat, [
        [s * 0.1, 1.2, -0.32, 0.07, 0.02],
        [s * 0.27, 1.11, -0.53, 0.068, 0.018],
        [s * 0.33, 0.83, -0.56, 0.062, 0.016],
        [s * 0.53, 0.66, -0.63, 0.055, 0.015],
        [s * 0.62, 0.48 + s * 0.05, -0.64, 0.04, 0.012],
      ], 0.4, 10, false, 3);
    body(kit, coat);
    for (const [y, tilt, c, w, d] of [[0.42, 0.04, light, 0.283, 0.233], [0.57, -0.055, shade, 0.279, 0.229], [0.7, 0.05, light, 0.254, 0.209], [0.84, -0.04, light, 0.218, 0.182]])
      sweep(c, arc((a) => [w * Math.cos(a), y + tilt * Math.cos(a), d * Math.sin(a)], 0, TAU, 20, 0.014, 0.038), 1, 8, false, 1);
    // Escarabajo dorado a la espalda.
    ball(kit, "1fb5a8", 0, 0.66, -0.25, 0.1, 0.135, 0.06, 20);
    ball(kit, colors.gold, 0, 0.815, -0.245, 0.06, 0.05, 0.045, 16);
    stroke(colors.gold, 0.012, [0, 0.77, -0.305], [0, 0.55, -0.3]);
    for (const s of sides)
      sweep(colors.gold, [[s * 0.08, 0.72, -0.26, 0.04, 0.025], [s * 0.19, 0.77, -0.25, 0.06, 0.02], [s * 0.27, 0.9, -0.2, 0.001, 0.001]], 0.8, 10);
    const ring = (s, x, y, r) => sweep(light, arc((a) => [x + r * Math.cos(a), y + s * 0.025 * Math.cos(a), r * Math.sin(a)], 0, TAU, 14, 0.012, 0.028), 1, 8, false, 1);
    arms(kit, { sleeve: coat, hand: coat, extra: (s) => { ring(s, s * 0.34, 0.58, 0.097); ring(-s, s * 0.305, 0.72, 0.102); } });
    legs(kit, { leg: coat, shoe: shade, sole: light, extra: (s) => ring(s, s * 0.139, 0.29, 0.11) });
  },
};

const saturno = {
  trim: "5b2a86",
  draw(kit) {
    const { on, coat, sweep, loft, pad, stroke, star, eyes, smile, colors } = kit;
    on("head");
    const rx = 0.42, ry = 0.41, rz = 0.38, cy = 1.34;
    ball(kit, coat, 0, cy, 0, rx, ry, rz, 40);
    // Franjas del planeta.
    for (const [y, h, c] of [[1.64, 0.035, "ffd58a"], [1.53, 0.022, "d9642b"], [1.08, 0.04, "ffd58a"], [0.99, 0.022, "d9642b"]]) {
      const k = Math.sqrt(1 - ((y - cy) / ry) ** 2);
      sweep(c, arc((a) => [rx * k * Math.cos(a), y, rz * k * Math.sin(a)], 0, TAU, 24, 0.014, h), 1, 8, false, 1);
    }
    // Anillo inclinado: bajo por delante, alto por detrás.
    const tilted = (R) => (a) => [R * Math.cos(a), 1.27 - 0.24 * Math.sin(a) + 0.06 * Math.cos(a), R * 0.96 * Math.sin(a)];
    sweep("8a5cf0", arc(tilted(0.6), 0, TAU, 32, 0.045, 0.02), 1, 10, false, 1);
    sweep("ffd33d", arc(tilted(0.67), 0, TAU, 32, 0.028, 0.02), 1, 10, false, 1);
    sweep("46e0e8", arc(tilted(0.72), 0, TAU, 32, 0.014, 0.014), 1, 8, false, 1);
    ball(kit, "e8ecff", -0.66, 1.29, 0.06, 0.1, 0.1, 0.1, 20);
    pad("aab4dd", -0.69, 1.32, 0.15, 0.025, 0.025, 0.012);
    eyes(0.155, 1.36, 0.358, "5b2a86", 1.08);
    smile(0.372, 1.2);
    cheeks(kit, 0.28, 1.25, 0.31);
    stroke(colors.gold, 0.016, [0, 1.73, 0], [0, 1.83, 0]);
    star(colors.gold, 0, 1.89, 0, 0.1);
    body(kit, "3c2a78");
    for (const [x, y, z] of [[-0.12, 0.72, 0.205], [0.14, 0.47, 0.22], [0.02, 0.6, 0.232], [-0.15, 0.5, -0.215], [0.13, 0.73, -0.198], [0, 0.55, -0.232]])
      star(colors.gold, x, y, z, 0.05);
    // Capa corta de galaxia.
    loft("5b3fc4", [
      [0.34, 0, 0, -0.32],
      [0.36, 0.34, 0.04, -0.31],
      [0.62, 0.28, 0.04, -0.27],
      [0.9, 0.19, 0.035, -0.19],
      [0.93, 0, 0, -0.18],
    ], 0.6, 24);
    for (const [x, y] of [[-0.17, 0.45], [0.14, 0.56], [-0.02, 0.74], [0.21, 0.4]])
      star("fff0a6", x, y, -0.35 + (y - 0.36) * 0.13, 0.06);
    arms(kit, { sleeve: "3c2a78", hand: coat, cuff: "46e0e8" });
    legs(kit, { leg: "3c2a78", shoe: "8a5cf0", sole: "ffd33d" });
  },
};

const ovni = {
  trim: "0f6e66",
  draw(kit) {
    const { on, coat, sweep, loft, pad, stroke, fin, eyes, smile, star, colors } = kit;
    const suit = "ff8a1e",
      hull = "b9c6e0";
    on("head");
    ball(kit, coat, 0, 1.25, 0, 0.39, 0.33, 0.33, 40);
    // El platillo hace de sombrero.
    loft(hull, [
      [1.47, 0, 0],
      [1.49, 0.3, 0.3],
      [1.55, 0.52, 0.5],
      [1.6, 0.68, 0.65],
      [1.65, 0.52, 0.5],
      [1.71, 0.33, 0.32],
      [1.73, 0, 0],
    ], 1, 44);
    sweep(suit, arc((a) => [0.665 * Math.cos(a), 1.6, 0.635 * Math.sin(a)], 0, TAU, 32, 0.026), 1, 10, false, 1);
    loft("46e0e8", [[1.69, 0, 0], [1.71, 0.3, 0.29], [1.82, 0.27, 0.26], [1.93, 0.17, 0.165], [1.97, 0, 0]], 1, 32);
    pad(colors.white, -0.13, 1.85, 0.19, 0.05, 0.035, 0.022);
    for (let i = 0; i < 10; i++) {
      const a = (i + 0.5) * TAU / 10;
      ball(kit, i % 2 ? "ffe14a" : "ff4f9a", 0.55 * Math.cos(a), 1.555, 0.53 * Math.sin(a), 0.055, 0.045, 0.055, 12);
    }
    eyes(0.2, 1.26, 0.29, "0f6e66", 1.05);
    eyes(0.0001, 1.38, 0.322, "0f6e66", 0.66);
    smile(0.333, 1.09);
    cheeks(kit, 0.29, 1.14, 0.233);
    body(kit, suit);
    loft(hull, [[0.45, 0, 0], [0.47, 0.287, 0.234], [0.55, 0.283, 0.231], [0.57, 0, 0]], 0.85, 28);
    star(colors.white, 0, 0.7, 0.215, 0.08);
    // Mochila antena con aros.
    block(kit, hull, 0, 0.56, 0.9, -0.25, 0.17, 0.09, 0.4, 20);
    stroke(colors.ink, 0.02, [0.1, 0.88, -0.29], [0.2, 1.1, -0.46], [0.24, 1.32, -0.52]);
    ball(kit, "ff4f9a", 0.24, 1.33, -0.52, 0.075, 0.075, 0.075, 16);
    for (const [i, c] of ["46e0e8", "ffe14a", "ff4f9a"].entries())
      ball(kit, c, -0.08 + i * 0.08, 0.72, -0.345, 0.03, 0.03, 0.02, 10);
    arms(kit, { sleeve: suit, hand: coat, cuff: hull });
    legs(kit, { leg: suit, shoe: hull, sole: colors.ink });
  },
};

const patito = {
  trim: "2a5aa8",
  draw(kit) {
    const { on, coat, sweep, loft, pad, stroke, fin, eyes, smile, colors } = kit;
    const skin = "e89a66",
      beak = "ff8a1e",
      cap = "2f9ee8";
    on("head");
    ball(kit, skin, 0, 1.27, 0, 0.39, 0.34, 0.33, 40);
    // Gorro de baño, gafas subidas y esnórquel.
    loft(cap, [
      [1.4, 0, 0, -0.02],
      [1.42, 0.385, 0.33, -0.015],
      [1.53, 0.34, 0.29, -0.015],
      [1.62, 0.23, 0.2, -0.01],
      [1.66, 0, 0],
    ], 0.95, 36);
    pad(cap, 0, 1.32, -0.16, 0.35, 0.19, 0.2, 0.9, 28);
    for (const y of [1.3, 1.45])
      stroke(colors.white, 0.02, [-0.3, y, -0.27], [0, y, -0.365 + (y - 1.3) * 0.25], [0.3, y, -0.27]);
    for (const s of sides) {
      ball(kit, colors.gold, s * 0.13, 1.5, 0.29, 0.11, 0.082, 0.05, 24);
      ball(kit, "8ff0ff", s * 0.13, 1.5, 0.33, 0.078, 0.056, 0.025, 20);
    }
    stroke(colors.gold, 0.022, [-0.35, 1.46, 0.1], [-0.23, 1.5, 0.27], [0, 1.5, 0.31], [0.23, 1.5, 0.27], [0.35, 1.46, 0.1]);
    stroke("ff4f5e", 0.04, [0.26, 1.09, 0.3], [0.44, 1.17, 0.18], [0.45, 1.5, 0.05], [0.43, 1.82, 0], [0.34, 1.92, 0]);
    block(kit, colors.gold, 0.34, 1.89, 1.95, 0, 0.055, 0.055, 0.8, 12);
    eyes(0.145, 1.27, 0.305, "2a5aa8");
    smile(0.33, 1.11);
    cheeks(kit, 0.25, 1.17, 0.26);
    body(kit, skin);
    loft("e8354a", [[0.24, 0, 0], [0.29, 0.21, 0.176], [0.4, 0.28, 0.232], [0.45, 0, 0]], 0.85, 28);
    // Flotador de pato: cabeza delante, cola y alas detrás.
    sweep(coat, arc((a) => [0.37 * Math.cos(a), 0.54, 0.33 * Math.sin(a)], 0, TAU, 28, 0.125, 0.12), 1, 20, false, 1);
    sweep(coat, [[0, 0.57, 0.36, 0.11, 0.09], [0, 0.66, 0.46, 0.085, 0.08], [0, 0.75, 0.47, 0.08, 0.08]], 1, 16);
    ball(kit, coat, 0, 0.77, 0.475, 0.14, 0.13, 0.13, 24);
    sweep(beak, [[0, 0.74, 0.58, 0.075, 0.038], [0, 0.73, 0.66, 0.06, 0.022], [0, 0.73, 0.7, 0.001, 0.001]], 0.85, 14);
    for (const s of sides) {
      ball(kit, colors.ink, s * 0.065, 0.81, 0.59, 0.025, 0.03, 0.018, 12);
      sweep("ffc21a", [[s * 0.43, 0.56, 0.08, 0.03, 0.06], [s * 0.49, 0.58, -0.1, 0.038, 0.09], [s * 0.47, 0.71, -0.3, 0.001, 0.001]], 0.9, 14);
    }
    for (const [x, y] of [[0, 0.95], [-0.1, 0.86], [0.1, 0.86]])
      sweep(coat, [[x * 0.4, 0.57, -0.38, 0.12, 0.085], [x * 0.7, 0.68, -0.55, 0.075, 0.055], [x, y - 0.07, -0.63, 0.001, 0.001]], 0.9, 14);
    arms(kit, { sleeve: skin, extra: (s) => ball(kit, "ff7a1e", s * 0.287, 0.71, 0, 0.14, 0.085, 0.14, 24) });
    legs(kit, {
      leg: skin,
      shoe: beak,
      extra: (s) => {
        for (const j of [-1, 0, 1])
          sweep(beak, [[s * 0.139, 0.05, 0.1, 0.06, 0.035], [s * 0.139 + j * 0.085, 0.035, 0.27, 0.06, 0.028], [s * 0.139 + j * 0.11, 0.03, 0.35, 0.001, 0.001]], 0.9, 10);
      },
    });
  },
};

const cactus = {
  trim: "7a2a1a",
  draw(kit) {
    const { on, coat, sweep, loft, pad, stroke, star, eyes, smile, colors } = kit;
    const rib = "2c8a46",
      straw = "f2c14e",
      red = "e8354a";
    on("head");
    loft(coat, [
      [0.92, 0, 0],
      [0.95, 0.27, 0.25],
      [1.1, 0.36, 0.32],
      [1.45, 0.36, 0.32],
      [1.65, 0.3, 0.27],
      [1.74, 0, 0],
    ], 0.95, 40);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.94 + i * 0.14),
        x = 0.355 * Math.cos(a),
        z = 0.315 * Math.sin(a);
      stroke(rib, 0.028, [x * 0.85, 1.0, z * 0.85], [x, 1.2, z], [x, 1.44, z], [x * 0.88, 1.6, z * 0.88]);
      for (const y of [1.12, 1.38]) disc(kit, colors.milk, x * 1.09, y + (i % 2) * 0.07, z * 1.09, 0.022, 0.022, 0.022, 6);
    }
    // Sombrero de ala ancha.
    loft(straw, [[1.55, 0, 0], [1.56, 0.56, 0.52], [1.6, 0.66, 0.62], [1.645, 0.63, 0.59], [1.66, 0, 0]], 1, 40);
    sweep(red, arc((a) => [0.635 * Math.cos(a), 1.645, 0.595 * Math.sin(a)], 0, TAU, 32, 0.028), 1, 10, false, 1);
    loft(straw, [[1.63, 0, 0], [1.65, 0.32, 0.3], [1.8, 0.26, 0.25], [1.92, 0.19, 0.18], [1.96, 0, 0]], 0.95, 32);
    sweep("1f9e8f", arc((a) => [0.295 * Math.cos(a), 1.72, 0.278 * Math.sin(a)], 0, TAU, 24, 0.022, 0.045), 1, 10, false, 1);
    // Flor en el ala.
    for (let i = 0; i < 6; i++) {
      const a = (i * TAU) / 6;
      ball(kit, "ff5fa8", -0.4 + 0.085 * Math.cos(a), 1.7 + 0.03 * Math.sin(a), 0.33 + 0.075 * Math.sin(a), 0.065, 0.045, 0.06, 12);
    }
    ball(kit, "ffe14a", -0.4, 1.74, 0.33, 0.055, 0.05, 0.055, 12);
    eyes(0.145, 1.31, 0.3, "7a2a1a");
    for (const s of sides)
      stroke("3b2015", 0.038, [s * 0.012, 1.17, 0.345], [s * 0.11, 1.14, 0.34], [s * 0.21, 1.18, 0.29, 0]);
    stroke(colors.ink, 0.012, [-0.06, 1.095, 0.33], [0, 1.075, 0.34], [0.06, 1.095, 0.33]);
    cheeks(kit, 0.25, 1.22, 0.245);
    body(kit, coat);
    loft(red, [[0.6, 0, 0], [0.62, 0.31, 0.25], [0.78, 0.27, 0.215], [0.94, 0.2, 0.17], [0.97, 0, 0]], 0.9, 32);
    loft(colors.milk, [[0.66, 0, 0], [0.675, 0.306, 0.249], [0.715, 0.296, 0.24], [0.73, 0, 0]], 0.9, 32);
    // Guitarra a la espalda.
    const wood = "c4702c";
    ball(kit, wood, -0.07, 0.48, -0.31, 0.23, 0.2, 0.08, 28);
    ball(kit, wood, 0.05, 0.71, -0.31, 0.16, 0.15, 0.072, 24);
    ball(kit, "4a2412", -0.02, 0.58, -0.385, 0.072, 0.072, 0.02, 20);
    block(kit, "4a2412", -0.1, 0.39, 0.43, -0.39, 0.085, 0.015, 0.4, 12);
    stroke("6b3418", 0.04, [0.08, 0.77, -0.34], [0.34, 1.22, -0.4]);
    block(kit, wood, 0.37, 1.2, 1.36, -0.41, 0.062, 0.035, 0.4, 12);
    for (const d of [-0.018, 0.018])
      stroke(colors.milk, 0.006, [-0.1 + d, 0.42, -0.41], [0.35 + d, 1.25, -0.45]);
    for (const s of sides)
      for (const y of [1.25, 1.31]) ball(kit, straw, 0.37 + s * 0.08, y, -0.41, 0.024, 0.02, 0.02, 8);
    arms(kit, {
      sleeve: coat,
      extra: (s) => {
        for (const y of [0.66, 0.56]) ball(kit, colors.milk, s * 0.43, y, 0.03, 0.022, 0.022, 0.022, 8);
      },
    });
    legs(kit, { leg: coat, shoe: "8a4a26", sole: straw });
  },
};

export const wonders = { cofre, momia, saturno, ovni, patito, cactus };
