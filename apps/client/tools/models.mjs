import * as T from "three";
import { writeFile } from "node:fs/promises";
import { skins } from "../../../packages/shared/src/skins.ts";
import { pack } from "./rig.mjs";
import { recipes } from "./recipes.mjs";
const ink = "171330",
  milk = "fff1d3",
  gold = "ffb22b",
  rose = "ff6d78",
  white = "ffffff",
  blue = "1962ce",
  mint = "32edf1",
  sides = [-1, 1];
const vec = (...a) => new T.Vector3(...a);
const signed = (v, e) => Math.sign(v) * Math.abs(v) ** e;
for (const [id, skin] of Object.entries(skins)) {
  // Los secretos traen su propio GLB.
  if (skin.secret || (process.argv[2] && id !== process.argv[2])) continue;
  const root = new T.Group(),
    bones = [],
    coat = skin.color.slice(1);
  function joint(name, x, y, z, parent = root) {
    const node = new T.Group();
    node.name = name;
    parent.add(node);
    const origin = vec(x, y, z);
    node.position.copy(origin).sub(parent.userData.pivot ?? vec());
    node.userData.pivot = origin;
    bones.push({ node, p: [], indices: [], colors: [], uv: [] });
    return bones.at(-1);
  }
  const torso = joint("Chest", 0, 0.4, 0),
    head = joint("Face", 0, 1, 0, torso.node);
  let target = head;
  // Sweep a superelliptical section along a sculpted spine. Vertical lofts use fixed horizontal sections.
  function sweep(color, path, e = 0.85, n = 16, vertical = false, quality = 2) {
    const { p, indices, colors, uv, node } = target;
    const c = new T.Color("#" + color),
      steps = (path.length - 1) * quality;
    const at = (t) =>
      path[0].map((_, k) => {
        const i = Math.floor(t),
          u = t - i,
          get = (j) => {
            const a = path[Math.max(0, Math.min(path.length - 1, j))];
            return a[k] ?? a[3];
          };
        const a = get(i - 1),
          b = get(i),
          d = get(i + 1),
          f = get(i + 2);
        return (
          b +
          0.5 *
            u *
            (d -
              a +
              u * (2 * a - 5 * b + 4 * d - f + u * (3 * (b - d) + f - a)))
        );
      });
    let axis = vec(1, 0, 0);
    for (let i = 0; i <= steps; i++) {
      const t = i / quality,
        [x, y, z, w, h = w] = at(t);
      const dir = vertical
        ? vec(0, 1, 0)
        : vec(...at(Math.min(path.length - 1, t + 0.01)))
            .sub(vec(...at(Math.max(0, t - 0.01))))
            .normalize();
      if (Math.abs(axis.dot(dir)) > 0.999) axis = vec(0, 1, 0);
      const depth = vec().crossVectors(axis, dir).normalize();
      axis = vec().crossVectors(dir, depth).normalize();
      for (let j = 0; j < n; j++) {
        const a = (j * Math.PI * 2) / n,
          v = vec(x, y, z)
            .addScaledVector(axis, Math.max(0.0001, w) * signed(Math.cos(a), e))
            .addScaledVector(
              depth,
              Math.max(0.0001, h) * signed(Math.sin(a), e),
            )
            .sub(node.userData.pivot);
        const k = p.length / 3,
          l = j === n - 1 ? k - n + 1 : k + 1;
        p.push(...v.toArray());
        colors.push(c.r, c.g, c.b);
        uv.push(j / n, i / steps);
        if (i) indices.push(k - n, k, l, l, l - n, k - n);
      }
    }
  }
  function loft(c, rows, e = 0.8, n = 20) {
    sweep(
      c,
      rows.map(([y, w, d, z = 0, x = 0]) => [x, y, z, w, d]),
      e,
      n,
      true,
    );
  }
  function pad(c, x, y, z, w, h, d, e = 0.76, n = 12) {
    loft(
      c,
      [
        [y - h, 0, 0, z, x],
        [y - h * 0.76, w * 0.74, d * 0.74, z, x],
        [y, w, d, z, x],
        [y + h * 0.76, w * 0.74, d * 0.74, z, x],
        [y + h, 0, 0, z, x],
      ],
      e,
      n,
    );
  }
  function stroke(c, r, ...points) {
    sweep(
      c,
      points.map(([x, y, z, w = r]) => [x, y, z, w, w]),
      1,
      8,
    );
  }
  function star(c, x, y, z, r) {
    loft(
      c,
      [
        [y - r, 0, 0, z, x],
        [y - r * 0.24, r * 0.24, r * 0.14, z, x],
        [y, r, r * 0.24, z, x],
        [y + r * 0.24, r * 0.24, r * 0.14, z, x],
        [y + r, 0, 0, z, x],
      ],
      0.9,
      8,
    );
  }
  function eyes(x, y, z, iris = "2482be", size = 1) {
    for (const s of sides) {
      const X = x * s;
      pad(ink, X, y, z, 0.065 * size, 0.094 * size, 0.035, 0.92, 20);
      pad(
        iris,
        X,
        y - 0.017 * size,
        z + 0.016,
        0.055 * size,
        0.07 * size,
        0.024,
        1,
        16,
      );
      pad(
        "0c0b22",
        X,
        y + 0.009 * size,
        z + 0.025,
        0.049 * size,
        0.065 * size,
        0.021,
        1,
        16,
      );
      pad(
        white,
        X - 0.021 * size,
        y + 0.041 * size,
        z + 0.046,
        0.019 * size,
        0.021 * size,
        0.007,
        1,
      );
      pad(
        white,
        X + 0.024 * size,
        y - 0.036 * size,
        z + 0.042,
        0.009,
        0.009,
        0.004,
      );
    }
  }
  function fox() {
    loft(
      coat,
      [
        [0.94, 0, 0],
        [0.98, 0.235, 0.19],
        [1.09, 0.411, 0.31],
        [1.2, 0.451, 0.35],
        [1.37, 0.416, 0.342],
        [1.53, 0.323, 0.27],
        [1.61, 0.185, 0.16],
        [1.63, 0, 0],
      ],
      0.81,
      36,
    );
    for (const s of sides) {
      const ear = (c, z, r) =>
        loft(
          c,
          [
            [1.395, 0, 0, z, 0.25 * s],
            [1.475, 0.151 * r, 0.092 * r, z, 0.28 * s],
            [1.64, 0.119 * r, 0.082 * r, z, 0.323 * s],
            [1.8, 0.055 * r, 0.048 * r, z, 0.378 * s],
            [1.86, 0.018 * r, 0.02 * r, z, 0.391 * s],
            [1.868, 0, 0, z, 0.39 * s],
          ],
          0.88,
        );
      ear("853331", 0, 1);
      ear(coat, 0.033, 0.92);
      loft("542135", [
        [1.52, 0, 0, 0.137, s * 0.28],
        [1.586, 0.078, 0.022, 0.132, s * 0.317],
        [1.742, 0.025, 0.012, 0.108, s * 0.37],
        [1.785, 0, 0, 0.09, s * 0.38],
      ]);
      loft(milk, [
        [0.976, 0, 0, 0.21, 0.117 * s],
        [1.02, 0.142, 0.094, 0.218, 0.142 * s],
        [1.114, 0.205, 0.102, 0.233, 0.19 * s],
        [1.18, 0.113, 0.07, 0.226, 0.302 * s],
        [1.227, 0, 0, 0.178, 0.437 * s],
      ]);
      for (const j of [0, 1])
        sweep(j ? milk : coat, [
          [s * 0.315, 1.19 - j * 0.064, 0.09, 0.092, 0.11],
          [s * 0.423, 1.187 - j * 0.062, 0.097, 0.065, 0.071],
          [s * (0.517 - j * 0.034), 1.24 - j * 0.098, 0.101, 0, 0],
        ]);
      stroke(
        "632036",
        0.017,
        [s * 0.108, 1.402, 0.342, 0],
        [s * 0.155, 1.437, 0.326, 0.021],
        [s * 0.221, 1.428, 0.304, 0],
      );
      pad(rose, s * 0.268, 1.16, 0.32, 0.052, 0.021, 0.015);
    }
    eyes(0.164, 1.263, 0.334);
    pad(milk, 0, 1.117, 0.336, 0.153, 0.103, 0.092, 0.93, 24);
    loft(ink, [
      [1.118, 0, 0, 0.426],
      [1.147, 0.049, 0.037, 0.425],
      [1.177, 0.068, 0.038, 0.42],
      [1.199, 0.049, 0.024, 0.412],
      [1.203, 0, 0, 0.411],
    ]);
    stroke(
      ink,
      0.009,
      [-0.079, 1.101, 0.416, 0],
      [-0.048, 1.079, 0.423],
      [0, 1.096, 0.43],
      [0.048, 1.079, 0.423],
      [0.079, 1.101, 0.416, 0],
    );
    for (const s of sides)
      stroke(
        coat,
        0.04,
        [s * 0.07, 1.54, 0.121, 0.085],
        [s * 0.046, 1.606, 0.115, 0.063],
        [s * 0.13, 1.7, 0.108, 0],
      );
    target = torso;
    sweep(coat, [
      [0, 0.5, -0.13, 0.085, 0.07],
      [0.155, 0.49, -0.367, 0.129, 0.124],
      [0.362, 0.57, -0.424, 0.159, 0.16],
      [0.482, 0.725, -0.429, 0.137, 0.141],
    ]);
    sweep(milk, [
      [0.473, 0.71, -0.43, 0.14, 0.142],
      [0.521, 0.837, -0.437, 0.106, 0.115],
      [0.506, 0.988, -0.409, 0, 0],
    ]);
  }
  // `style` (armored | wild | work | royal | sport | casual) lo fijan las recetas
  // nuevas; los personajes originales lo deducen de su identificador.
  function outfit(c, a, b, style) {
    const fits = (name, fallback) => (style ? style === name : fallback);
    target = torso;
    const armored = fits("armored", machine || is("samurai", "alien", "max"));
    const wild = fits(
      "wild",
      is(
        "roca",
        "rex",
        "tiburon",
        "koko",
        "pingu",
        "fenix",
        "tiko",
        "buzzy",
        "unicornio",
        "slime",
        "fantasmin",
      ),
    );
    const royal = fits(
      "royal",
      is(
        "nova",
        "goldy",
        "dracula",
        "merlin",
        "lava",
        "capitan",
        "cristal",
        "pixie",
        "santa",
        "ninja",
      ),
    );
    const work = fits(
      "work",
      is(
        "oso",
        "seta",
        "chef",
        "banana",
        "goblin",
        "fresa",
        "calabazo",
        "luna",
      ),
    );
    const hand =
      wild || (work && animal)
        ? coat
        : is("golazo", "disco", "chef", "pepito")
          ? skinTone
          : armored
            ? a
            : ink;
    if (armored) {
      loft(
        a,
        [
          [0.296, 0, 0],
          [0.36, 0.192, 0.154],
          [0.5, 0.223, 0.174],
          [0.759, 0.282, 0.218],
          [0.879, 0.25, 0.181],
          [0.975, 0.152, 0.142],
          [0.99, 0, 0],
        ],
        0.57,
      );
      loft(
        c,
        [
          [0.517, 0, 0],
          [0.609, 0.242, 0.206],
          [0.736, 0.291, 0.245],
          [0.841, 0.293, 0.221],
          [0.891, 0.241, 0.201],
          [0.916, 0, 0],
        ],
        0.53,
      );
      band(ink, 0.938, 0.234, 0.197, 0.049);
      for (const s of sides) {
        pad(a, s * 0.166, 0.691, -0.233, 0.102, 0.252, 0.122, 0.47);
        pad(b, s * 0.166, 0.51, -0.24, 0.109, 0.032, 0.122, 0.48);
        stroke(
          b,
          0.022,
          [s * 0.236, 0.802, 0.201],
          [s * 0.162, 0.753, 0.241],
          [s * 0.073, 0.746, 0.252],
        );
      }
      if (id === "samurai")
        for (const j of [0, 1, 2])
          band(j === 1 ? ink : c, 0.393 + j * 0.084, 0.282, 0.228, 0.061);
      else {
        band(c, 0.473, 0.247, 0.189, 0.034);
        gem(b, 0, 0.714, 0.25, 0.084, 0.098);
      }
    } else if (wild) {
      loft(
        coat,
        [
          [0.24, 0, 0],
          [0.291, 0.198, 0.171],
          [0.434, 0.298, 0.247],
          [0.559, 0.288, 0.239],
          [0.765, 0.224, 0.192],
          [0.943, 0.18, 0.161],
          [0.989, 0, 0],
        ],
        0.92,
      );
      if (id === "buzzy") {
        for (const j of [0, 1])
          band(
            ink,
            0.442 + j * 0.197,
            0.31 - j * 0.041,
            0.256 - j * 0.03,
            0.068,
          );
      } else if (id !== "slime")
        loft(
          is("rex", "roca") ? gold : milk,
          [
            [0.323, 0, 0, 0.187],
            [0.392, 0.163, 0.062, 0.192],
            [0.563, 0.185, 0.076, 0.18],
            [0.739, 0.128, 0.065, 0.14],
            [0.868, 0, 0, 0.154],
          ],
          0.95,
        );
      if (is("roca", "rex"))
        for (let j = 0; j < 3; j++)
          stroke(
            trim,
            0.012,
            [-0.124, 0.427 + j * 0.09, 0.233 - j * 0.006],
            [0, 0.416 + j * 0.09, 0.257 - j * 0.002],
            [0.124, 0.427 + j * 0.09, 0.233 - j * 0.006],
          );
      if (is("pingu", "tiko", "koko", "unicornio")) {
        band(trim, 0.91, 0.258, 0.224, 0.074);
        fin(trim, 0.145, 0.905, 0.144, 0.219, -0.329, 0.071, 0.081);
        star(gold, 0.119, 0.908, 0.198, 0.062);
      }
      if (id === "slime")
        for (let j = 0; j < 3; j++)
          pad(
            white,
            0.153 - j * 0.064,
            0.647 + j * 0.058,
            0.184,
            0.029,
            0.033,
            0.031,
          );
    } else if (work) {
      loft(a, [
        [0.271, 0, 0],
        [0.334, 0.23, 0.178],
        [0.498, 0.274, 0.221],
        [0.764, 0.217, 0.174],
        [0.874, 0.244, 0.186],
        [0.98, 0.178, 0.129],
        [1, 0, 0],
      ]);
      const bib = id === "chef" ? milk : c;
      band(bib, 0.434, 0.281, 0.23, 0.114);
      pad(bib, 0, 0.579, 0.168, 0.196, 0.188, 0.064, 0.52);
      pad(a, 0, 0.535, 0.227, 0.112, 0.08, 0.02, 0.54);
      for (const s of sides) {
        sweep(bib, [
          [s * 0.141, 0.614, 0.216, 0.048, 0.024],
          [s * 0.146, 0.793, 0.153, 0.045, 0.032],
          [s * 0.176, 0.887, 0.091, 0.047, 0.047],
          [s * 0.173, 0.861, -0.124, 0.045, 0.046],
          [s * 0.132, 0.468, -0.206, 0.045, 0.026],
        ]);
        pad(gold, s * 0.141, 0.698, 0.223, 0.036, 0.035, 0.016);
      }
      if (id === "oso" || id === "goblin")
        band("66332a", 0.915, 0.241, 0.196, 0.06);
      if (id === "seta")
        for (const s of sides)
          fin("44be5b", 0, 0.848, 0.189, 0.234 * s, 0.068, -0.013, 0.086);
      if (id === "luna")
        for (const s of sides)
          pad(rose, 0.088 * s, 0.906, 0.199, 0.089, 0.063, 0.042);
    } else if (royal) {
      loft(c, [
        [0.247, 0, 0],
        [0.291, 0.307, 0.243],
        [0.391, 0.289, 0.22],
        [0.543, 0.218, 0.183],
        [0.779, 0.242, 0.184],
        [0.877, 0.273, 0.186],
        [0.966, 0.183, 0.138],
        [0.985, 0, 0],
      ]);
      band(id === "santa" ? ink : a, 0.523, 0.248, 0.207, 0.054);
      pad(gold, 0, 0.523, 0.21, 0.069, 0.055, 0.024, 0.38);
      pad(ink, 0, 0.523, 0.235, 0.042, 0.029, 0.009, 0.41);
      for (const s of sides) {
        fin(a, 0.232 * s, 0.919, 0.061, -0.222 * s, -0.262, 0.147, 0.091);
        if (id === "dracula" || id === "nova")
          fin(a, 0.131 * s, 0.806, -0.153, 0.339 * s, 0.407, -0.043, 0.139);
        for (let j = 0; j < 3; j++)
          pad(gold, s * 0.094, 0.608 + j * 0.068, 0.182, 0.017, 0.019, 0.017);
      }
      if (id === "santa") band(milk, 0.319, 0.31, 0.254, 0.046);
      else gem(b, 0, 0.763, 0.203, 0.044, 0.075);
    } else if (fits("sport", is("golazo", "disco"))) {
      loft(c, [
        [0.341, 0, 0],
        [0.422, 0.257, 0.2],
        [0.735, 0.244, 0.191],
        [0.843, 0.282, 0.184],
        [0.964, 0.17, 0.147],
        [0.983, 0, 0],
      ]);
      band(a, 0.917, 0.204, 0.179, 0.034);
      band(ink, 0.388, 0.252, 0.203, 0.062);
      if (id === "golazo") {
        for (const s of sides)
          stroke(
            milk,
            0.024,
            [s * 0.156, 0.421, 0.177],
            [s * 0.156, 0.73, 0.162],
            [s * 0.174, 0.863, 0.152],
          );
        stroke(
          milk,
          0.022,
          [-0.061, 0.781, 0.201],
          [0.053, 0.781, 0.203],
          [-0.037, 0.598, 0.21],
        );
      } else {
        for (const s of sides)
          fin(gold, 0.176 * s, 0.915, 0.129, -0.15 * s, -0.2, 0.084, 0.079);
        star(gold, 0, 0.649, 0.206, 0.074);
      }
    } else {
      loft(c, [
        [0.29, 0, 0],
        [0.344, 0.198, 0.147],
        [0.423, 0.254, 0.19],
        [0.58, 0.262, 0.202],
        [0.777, 0.227, 0.175],
        [0.859, 0.249, 0.154],
        [0.926, 0.155, 0.119],
        [0.948, 0, 0],
      ]);
      loft(a, [
        [0.42, 0, 0],
        [0.427, 0.261, 0.199],
        [0.473, 0.266, 0.207],
        [0.49, 0.249, 0.188],
      ]);
      stroke(b, 0.012, [0, 0.475, 0.211], [0, 0.607, 0.206], [0, 0.814, 0.174]);
      for (const s of sides) {
        stroke(
          a,
          0.025,
          [s * 0.194, 0.536, 0.172, 0],
          [s * 0.153, 0.59, 0.195],
          [s * 0.109, 0.617, 0.199, 0],
        );
        sweep(a, [
          [s * 0.176, 0.87, -0.094, 0.047, 0.053],
          [s * 0.149, 0.757, -0.171, 0.037, 0.034],
          [s * 0.156, 0.547, -0.17, 0.029, 0.04],
        ]);
      }
      pad(a, 0, 0.684, -0.194, 0.18, 0.173, 0.092);
      pad(c, 0, 0.752, -0.257, 0.164, 0.067, 0.044);
      pad(b, 0, 0.689, -0.296, 0.041, 0.044, 0.015);
      loft(a, [
        [0.785, 0, 0],
        [0.818, 0.242, 0.203],
        [0.89, 0.312, 0.257],
        [0.965, 0.305, 0.233],
        [0.994, 0.186, 0.149],
      ]);
      sweep(b, [
        [-0.26, 0.926, 0.156, 0.02, 0.017],
        [-0.155, 0.89, 0.241, 0.026, 0.017],
        [0.026, 0.857, 0.257, 0.021, 0.016],
        [0.235, 0.883, 0.186, 0, 0],
      ]);
      star(b, 0, 0.825, 0.259, 0.068);
    }
    for (const s of sides) {
      target = joint(s > 0 ? "ArmR" : "ArmL", s * 0.211, 0.812, 0, torso.node);
      loft(c, [
        [0.481, 0, 0, 0.065, s * 0.359],
        [0.542, 0.09, 0.096, 0.043, s * 0.342],
        [0.651, 0.094, 0.099, 0, s * 0.322],
        [0.805, 0.103, 0.114, 0, s * 0.257],
        [0.87, 0.071, 0.075, 0, s * 0.235],
        [0.884, 0, 0, 0, s * 0.224],
      ]);
      if (armored) {
        pad(c, s * 0.289, 0.789, 0, 0.148, 0.139, 0.168, 0.49);
        pad(b, s * 0.373, 0.802, 0.125, 0.042, 0.036, 0.027);
        pad(a, s * 0.346, 0.566, 0.051, 0.117, 0.105, 0.124, 0.55);
      } else if (wild) {
        if (is("roca", "rex", "tiburon"))
          for (let j = -1; j <= 1; j++)
            fin(
              milk,
              s * 0.376 + j * 0.046,
              0.397,
              0.143,
              0,
              -0.093,
              0.047,
              0.03,
            );
      } else {
        pad(a, s * 0.351, 0.538, 0.048, 0.099, 0.063, 0.102);
        pad(b, s * 0.356, 0.521, 0.057, 0.107, 0.033, 0.115);
      }
      pad(hand, s * 0.366, 0.421, 0.082, 0.094, 0.096, 0.101);
      pad(hand, s * 0.305, 0.46, 0.147, 0.051, 0.069, 0.061);
      target = joint(s > 0 ? "LegR" : "LegL", s * 0.135, 0.396, 0);
      const X = s * 0.139;
      loft(wild ? coat : ink, [
        [0.09, 0, 0, 0, X],
        [0.187, 0.086, 0.099, 0, X],
        [0.347, 0.114, 0.119, 0, X],
        [0.41, 0.087, 0.09, 0, X],
        [0.427, 0, 0, 0, X],
      ]);
      if (wild) {
        const foot = is("pingu", "tiko", "fenix") ? gold : coat;
        pad(foot, X, 0.102, 0.055, 0.132, 0.102, 0.195, 0.79);
        for (const j of [-1, 0, 1])
          pad(
            is("rex", "roca") ? milk : foot,
            X + j * 0.075,
            0.075,
            0.183,
            0.049,
            0.058,
            0.086,
            0.95,
          );
      } else if (armored || royal) {
        loft(
          armored ? c : ink,
          [
            [0.009, 0, 0, 0, X],
            [0.022, 0.131, 0.188, 0.041, X],
            [0.11, 0.124, 0.179, 0.048, X],
            [0.175, 0.106, 0.118, 0, X],
            [0.274, 0.109, 0.111, 0, X],
            [0.285, 0, 0, 0, X],
          ],
          0.53,
        );
        pad(a, X, 0.27, 0, 0.119, 0.039, 0.121, 0.54);
        pad(b, X, 0.18, 0.114, 0.061, 0.019, 0.021);
      } else {
        loft(a, [
          [0.03, 0, 0, 0.05, X],
          [0.057, 0.13, 0.185, 0.045, X],
          [0.125, 0.13, 0.18, 0.044, X],
          [0.163, 0.119, 0.127, 0, X],
          [0.23, 0.116, 0.112, 0, X],
          [0.24, 0, 0, 0, X],
        ]);
        pad(milk, X, 0.049, 0.047, 0.137, 0.046, 0.19, 0.55);
        pad(b, X, 0.212, 0, 0.125, 0.045, 0.122);
        for (const j of [0, 1])
          stroke(
            milk,
            0.012,
            [X - 0.065, 0.158 + j * 0.02, 0.133 - j * 0.033],
            [X, 0.171 + j * 0.02, 0.136 - j * 0.033],
            [X + 0.065, 0.158 + j * 0.02, 0.133 - j * 0.033],
          );
      }
    }
  }
  // Character-specific profiles, masks, headwear and equipment.
  const is = (...names) => names.includes(id);
  const animal = is(
    "oso",
    "koko",
    "luna",
    "roca",
    "rex",
    "unicornio",
    "pingu",
    "tiko",
    "tiburon",
    "fenix",
    "buzzy",
  );
  const machine = is(
    "robot",
    "cyber",
    "mecha",
    "astro",
    "turbo",
    "brillo",
    "bola",
  );
  const fruit = is("banana", "fresa", "calabazo", "seta");
  const spirit = is(
    "nube",
    "slime",
    "fantasmin",
    "cristal",
    "goldy",
    "nova",
    "alien",
  );
  const person = !machine && !animal && !fruit && !spirit;
  const dark = is("lava", "ninja", "samurai");
  const skinTone = is("dracula")
    ? "ede0ff"
    : id === "goblin"
      ? coat
      : dark
        ? ink
        : id === "disco"
          ? "a95735"
          : is("pepito", "golazo")
            ? "cf7943"
            : "ffb487";
  const face = person ? skinTone : fruit ? milk : coat;
  const trim =
    {
      roca: "682bb9",
      oso: "12656d",
      luna: "f47297",
      pingu: "ed3543",
      santa: "fcf4ea",
      seta: "9f152f",
      alien: "462491",
      robot: "173459",
      pepito: "132476",
      bola: "fa4d88",
      lava: "511646",
      koko: "f84b29",
      tiko: "ff7424",
      nube: "6aadff",
      astro: "3449aa",
      cyber: "1fe4fb",
      slime: "256273",
      goldy: "a42347",
      nova: "ee43c4",
      mecha: "35344f",
      merlin: "2b1857",
      fenix: "8c1829",
      brillo: "0866a5",
      pixie: "8e45cf",
      dracula: "c61233",
      goblin: "6f3829",
      cristal: "613bdd",
      calabazo: "43245d",
      max: "df1635",
      capitan: "994423",
      tiburon: "1c2741",
      buzzy: "362541",
      chef: "c92536",
      ninja: "e12b4b",
      turbo: "222442",
      banana: "5c362d",
      fresa: "138449",
      rex: "213d46",
      disco: "232055",
      fantasmin: "8536af",
      golazo: "f5ffff",
      samurai: "26203d",
      unicornio: "7961f2",
    }[id] ??
    recipes[id]?.trim ??
    coat;
  const accent =
    machine || is("alien", "ninja", "nova", "slime", "lava")
      ? mint
      : is("pingu", "fresa", "tiburon", "golazo", "rex", "koko")
        ? milk
        : gold;
  function fin(c, x, y, z, dx, dy, dz, r) {
    sweep(
      c,
      [
        [x, y, z, r * 0.45, r * 0.35],
        [x + dx * 0.23, y + dy * 0.25, z + dz * 0.23, r, r * 0.56],
        [x + dx * 0.65, y + dy * 0.65, z + dz * 0.65, r * 0.55, r * 0.36],
        [x + dx, y + dy, z + dz, 0, 0],
      ],
      0.75,
      14,
    );
  }
  function band(c, y, r, d, h = 0.05) {
    loft(
      c,
      [
        [y - h, 0, 0],
        [y - h * 0.8, r * 0.98, d * 0.98],
        [y, r, d],
        [y + h * 0.8, r * 0.98, d * 0.98],
        [y + h, 0, 0],
      ],
      0.76,
      32,
    );
  }
  function gem(c, x, y, z, w, h) {
    loft(
      c,
      [
        [y - h, 0, 0, z, x],
        [y, w, w * 0.57, z, x],
        [y + h, 0, 0, z, x],
      ],
      1,
      5,
    );
  }
  function smile(z = 0.354, y = 1.13) {
    stroke(
      ink,
      0.012,
      [-0.092, y + 0.029, z - 0.015, 0],
      [-0.045, y, z],
      [0.015, y - 0.006, z + 0.006],
      [0.066, y + 0.008, z],
      [0.092, y + 0.035, z - 0.015, 0],
    );
  }
  function visor(c, y = 1.28) {
    pad("17203d", 0, y, 0.237, 0.382, 0.171, 0.153, 0.56, 28);
    pad("0a102b", 0, y, 0.267, 0.355, 0.148, 0.139, 0.58, 28);
    for (const s of sides) {
      stroke(
        c,
        0.023,
        [s * 0.085, y - 0.013, 0.407],
        [s * 0.154, y + 0.032, 0.405],
        [s * 0.214, y + 0.015, 0.397],
      );
      pad(white, s * 0.143, y + 0.04, 0.419, 0.014, 0.015, 0.007);
    }
  }
  function crown() {
    band(gold, 1.56, 0.325, 0.286, 0.06);
    for (let j = -2; j <= 2; j++) {
      const a = j * 0.72;
      fin(
        gold,
        0.27 * Math.sin(a),
        1.567,
        0.24 * Math.cos(a),
        0.08 * Math.sin(a),
        0.296 - 0.048 * Math.abs(j),
        0.038 * Math.cos(a),
        0.096,
      );
    }
    gem(rose, 0, 1.62, 0.286, 0.058, 0.087);
  }
  function headwear() {
    if (is("pepito", "golazo", "capitan")) {
      const c = id === "golazo" ? milk : coat;
      loft(c, [
        [1.431, 0, 0],
        [1.448, 0.445, 0.377],
        [1.565, 0.436, 0.359],
        [1.687, 0.297, 0.261],
        [1.734, 0, 0],
      ]);
      pad(trim, 0, 1.453, 0.282, 0.407, 0.041, 0.248, 0.76, 24);
      star(gold, 0, 1.573, 0.37, 0.083);
      if (id === "capitan") {
        band(gold, 1.483, 0.45, 0.39, 0.025);
        pad(ink, -0.155, 1.269, 0.349, 0.102, 0.103, 0.045);
        stroke(
          ink,
          0.017,
          [-0.383, 1.411, 0.16],
          [-0.22, 1.31, 0.353],
          [-0.11, 1.243, 0.359],
          [0.28, 1.407, 0.29],
        );
      }
      if (id === "pepito") pad(gold, 0, 1.727, 0, 0.04, 0.033, 0.04);
    }
    if (is("merlin", "lava", "santa")) {
      if (id !== "santa") band(trim, 1.484, 0.541, 0.466, 0.056);
      loft(coat, [
        [1.449, 0, 0],
        [1.483, 0.412, 0.352],
        [1.643, 0.308, 0.255, 0, -0.03],
        [1.786, 0.198, 0.156, 0, -0.105],
        [1.849, 0.103, 0.088, 0, -0.235],
        [1.872, 0.038, 0.046, 0.016, -0.381],
        [1.88, 0, 0, 0.029, -0.444],
      ]);
      band(id === "santa" ? milk : gold, 1.518, 0.426, 0.361, 0.067);
      if (id === "santa")
        pad(milk, -0.434, 1.838, 0.05, 0.104, 0.107, 0.098, 0.94);
      else star(accent, 0.062, 1.65, 0.262, 0.094);
    }
    if (is("santa", "merlin")) {
      const c = id === "santa" ? milk : "c3caee";
      loft(c, [
        [0.787, 0, 0, 0.277, 0.099],
        [0.945, 0.216, 0.103, 0.284],
        [1.104, 0.327, 0.118, 0.235],
        [1.179, 0.301, 0.116, 0.22],
        [1.199, 0, 0, 0.209],
      ]);
      for (const s of sides)
        fin(white, 0, 1.172, 0.38, s * 0.273, -0.068, -0.052, 0.082);
      pad("ee8269", 0, 1.192, 0.39, 0.076, 0.057, 0.058);
    }
    if (id === "chef") {
      band(milk, 1.512, 0.425, 0.369, 0.096);
      for (let j = -2; j <= 2; j++)
        pad(
          white,
          j * 0.15,
          1.737 - 0.034 * Math.abs(j),
          0,
          0.19,
          0.19,
          0.319,
          0.88,
        );
      for (const s of sides)
        fin("592532", 0, 1.151, 0.355, 0.213 * s, 0.02, -0.043, 0.048);
    }
    if (id === "samurai") {
      band(ink, 1.465, 0.49, 0.42, 0.053);
      loft(coat, [
        [1.45, 0, 0],
        [1.51, 0.44, 0.368],
        [1.66, 0.379, 0.321],
        [1.77, 0.192, 0.18],
        [1.78, 0, 0],
      ]);
      for (const s of sides) {
        sweep(gold, [
          [0, 1.495, 0.405, 0.041, 0.03],
          [s * 0.171, 1.584, 0.389, 0.062, 0.028],
          [s * 0.313, 1.741, 0.31, 0.042, 0.024],
          [s * 0.389, 1.9, 0.248, 0, 0],
        ]);
        for (let j = 0; j < 3; j++)
          pad(
            coat,
            s * (0.398 + j * 0.017),
            1.362 - j * 0.125,
            0,
            0.079,
            0.094,
            0.29,
            0.49,
          );
      }
      gem(gold, 0, 1.557, 0.419, 0.081, 0.109);
    }
    if (id === "ninja") {
      band(trim, 1.465, 0.423, 0.362, 0.056);
      for (const j of [0, 1])
        fin(
          trim,
          -0.286,
          1.453,
          -0.184,
          -0.45,
          0.215 - j * 0.284,
          -0.032,
          0.074,
        );
      pad(coat, 0, 1.104, 0.233, 0.329, 0.137, 0.149);
    }
    if (is("dracula", "max", "pixie", "disco", "goblin")) {
      const hair = id === "pixie" ? "f992c2" : id === "goblin" ? "592644" : ink;
      pad(hair, 0, 1.474, -0.07, 0.438, 0.249, 0.39);
      for (const s of sides)
        pad(hair, 0.37 * s, 1.366, 0.033, 0.067, 0.195, 0.21);
      if (id === "disco") {
        for (let i = 0; i < 12; i++)
          pad(
            ink,
            0.399 * Math.cos(i * 0.524),
            1.59 + 0.197 * Math.sin(i * 0.524),
            0,
            0.16,
            0.173,
            0.327,
            0.95,
          );
        for (const s of sides)
          pad("452073", s * 0.169, 1.278, 0.356, 0.151, 0.11, 0.039, 0.54);
        stroke(
          gold,
          0.018,
          [-0.319, 1.369, 0.37],
          [0, 1.35, 0.401],
          [0.319, 1.369, 0.37],
        );
      } else {
        for (const s of sides)
          fin(hair, 0.24 * s, 1.591, 0.216, -0.239 * s, -0.183, 0.135, 0.123);
        if (id === "pixie") {
          crown();
          for (const s of sides)
            pad(rose, s * 0.388, 1.574, -0.158, 0.173, 0.19, 0.179);
        }
        if (id === "max") fin(ink, 0, 1.61, 0.295, 0.145, -0.254, 0.064, 0.082);
      }
    }
    if (is("dracula", "goblin", "pixie"))
      for (const s of sides) {
        fin(skinTone, 0.319 * s, 1.257, 0, 0.289 * s, 0.167, -0.034, 0.121);
        if (id !== "pixie")
          fin(
            milk,
            s * 0.065,
            1.131,
            0.363,
            0.012 * s,
            id === "goblin" ? 0.081 : -0.076,
            0,
            0.029,
          );
      }
  }
  function bots() {
    const metal = is("astro", "brillo") ? milk : coat;
    loft(
      metal,
      [
        [0.932, 0, 0],
        [0.983, 0.318, 0.243],
        [1.154, 0.435, 0.354],
        [1.428, 0.45, 0.356],
        [1.601, 0.352, 0.274],
        [1.661, 0, 0],
      ],
      id === "astro" ? 0.95 : 0.5,
      32,
    );
    visor(id === "mecha" ? gold : accent);
    for (const s of sides) {
      pad(trim, 0.431 * s, 1.29, 0, 0.084, 0.168, 0.169, 0.51);
      pad(accent, 0.493 * s, 1.286, 0, 0.035, 0.091, 0.093);
      if (is("mecha", "cyber"))
        fin(
          id === "mecha" ? gold : trim,
          0.294 * s,
          1.468,
          0.218,
          0.268 * s,
          id === "mecha" ? 0.38 : 0.078,
          -0.26,
          0.099,
        );
      if (id === "turbo")
        fin(ink, 0.338 * s, 1.514, -0.136, 0.153 * s, 0.135, -0.341, 0.092);
    }
    if (id === "brillo") {
      sweep(trim, [
        [0, 1.594, 0, 0.124, 0.097],
        [0, 1.801, 0, 0.093, 0.121],
        [0.069, 1.828, -0.298, 0.067, 0.105],
        [0.12, 1.607, -0.484, 0, 0],
      ]);
      for (let j = -2; j <= 2; j++)
        pad(ink, j * 0.048, 1.062, 0.339, 0.012, 0.051, 0.009);
    }
    if (id === "astro") {
      band(trim, 0.998, 0.38, 0.352);
      star(gold, 0, 1.562, 0.325, 0.065);
    }
    if (id === "robot") {
      stroke(ink, 0.024, [0, 1.602, 0], [0, 1.821, 0]);
      pad(gold, 0, 1.827, 0, 0.069, 0.074, 0.069);
      for (let i = -1; i <= 1; i++)
        pad(milk, i * 0.062, 1.063, 0.341, 0.024, 0.019, 0.01);
    }
    if (id === "bola") {
      const ring = [];
      for (let j = 0; j <= 32; j++) {
        const a = (j * Math.PI) / 16;
        ring.push([
          0.637 * Math.cos(a),
          1.06 + 0.106 * Math.cos(a),
          0.502 * Math.sin(a),
          0.041,
          0.066,
        ]);
      }
      sweep(gold, ring);
      star(milk, 0.261, 1.591, 0.245, 0.102);
    }
    if (id === "turbo")
      for (const s of sides)
        stroke(
          milk,
          0.024,
          [s * 0.109, 1.448, 0.362],
          [s * 0.109, 1.622, 0.25],
          [s * 0.109, 1.66, 0],
          [s * 0.109, 1.59, -0.287],
        );
    if (id === "mecha") gem(milk, 0, 1.49, 0.373, 0.092, 0.113);
  }
  function nature() {
    if (id === "seta") {
      loft(
        coat,
        [
          [1.398, 0, 0],
          [1.445, 0.476, 0.404],
          [1.509, 0.548, 0.484],
          [1.641, 0.485, 0.437],
          [1.794, 0.321, 0.291],
          [1.854, 0, 0],
        ],
        0.95,
        36,
      );
      band(milk, 1.455, 0.523, 0.461, 0.036);
      for (let i = 0; i < 9; i++) {
        const a = (i * 2 * Math.PI) / 9;
        pad(
          milk,
          0.441 * Math.sin(a),
          1.658,
          0.395 * Math.cos(a),
          0.081,
          0.077,
          0.071,
          1,
        );
      }
      fin("38b960", 0.058, 1.812, 0, 0.289, 0.113, 0, 0.085);
    }
    if (id === "banana") {
      loft(coat, [
        [1.355, 0, 0],
        [1.442, 0.401, 0.342],
        [1.62, 0.232, 0.239, 0, 0.033],
        [1.788, 0.084, 0.11, 0, 0.166],
        [1.898, 0.051, 0.073, 0, 0.144],
      ]);
      pad(trim, 0.144, 1.886, 0, 0.063, 0.051, 0.08);
      for (const s of sides)
        sweep(coat, [
          [s * 0.24, 1.512, 0, 0.122, 0.166],
          [s * 0.431, 1.369, 0, 0.1, 0.145],
          [s * 0.485, 1.189, 0, 0.068, 0.121],
          [s * 0.638, 1.158, 0, 0, 0],
        ]);
    }
    if (id === "fresa") {
      for (let i = 0; i < 7; i++) {
        const a = (i * 2 * Math.PI) / 7;
        fin(
          trim,
          0,
          1.693,
          0,
          0.419 * Math.sin(a),
          -0.171,
          0.349 * Math.cos(a),
          0.117,
        );
      }
      fin(trim, 0, 1.609, 0, 0.124, 0.22, 0, 0.055);
      for (let i = -2; i <= 2; i++)
        pad(gold, i * 0.119, 1.41, 0.351 - 0.014 * i * i, 0.018, 0.029, 0.012);
    }
    if (id === "calabazo") {
      for (let j = 0; j < 9; j++) {
        const a = (j * Math.PI * 2) / 9;
        pad(
          j % 2 ? coat : "ff9523",
          0.304 * Math.sin(a),
          1.313,
          0.189 * Math.cos(a),
          0.162,
          0.329,
          0.157,
          0.94,
        );
      }
      fin("527037", 0, 1.552, 0, -0.135, 0.295, 0, 0.095);
      stroke(
        ink,
        0.025,
        [-0.199, 1.184, 0.312],
        [-0.084, 1.107, 0.344],
        [0, 1.151, 0.362],
        [0.078, 1.11, 0.344],
        [0.214, 1.205, 0.312],
      );
    }
    if (id === "nube") {
      for (let j = 0; j < 9; j++) {
        const a = (j * 2 * Math.PI) / 9;
        pad(
          white,
          0.373 * Math.cos(a),
          1.336 + 0.274 * Math.sin(a),
          -0.08,
          0.165,
          0.163,
          0.231,
          0.92,
        );
      }
      star(gold, 0.323, 1.532, 0.228, 0.122);
    }
    if (is("slime", "fantasmin")) {
      fin(
        coat,
        0.017,
        1.531,
        -0.014,
        id === "slime" ? -0.249 : 0.315,
        0.317,
        -0.124,
        0.138,
      );
      if (id === "slime") pad(coat, -0.41, 1.128, 0, 0.09, 0.18, 0.145);
      else
        for (const s of sides)
          fin(milk, 0.324 * s, 1.157, 0, 0.215 * s, -0.205, -0.145, 0.107);
      pad(white, -0.21, 1.474, 0.285, 0.071, 0.04, 0.027);
    }
    if (id === "goldy") crown();
    if (id === "nova") {
      for (const s of sides)
        fin(rose, s * 0.234, 1.521, -0.129, s * 0.337, 0.296, -0.097, 0.122);
      star(gold, 0, 1.508, 0.33, 0.106);
    }
    if (id === "cristal")
      for (let i = -2; i <= 2; i++)
        gem(
          i % 2 ? accent : coat,
          i * 0.166,
          1.601 - 0.053 * Math.abs(i),
          0,
          0.122,
          0.308 - 0.044 * Math.abs(i),
        );
    if (is("alien", "buzzy"))
      for (const s of sides) {
        stroke(
          id === "alien" ? coat : ink,
          0.024,
          [s * 0.165, 1.529, 0],
          [s * 0.244, 1.732, 0],
          [s * 0.344, 1.807, 0],
        );
        pad(accent, s * 0.344, 1.807, 0, 0.071, 0.074, 0.076);
      }
  }
  function fauna() {
    for (const s of sides) {
      if (is("koko", "oso")) {
        const x = id === "koko" ? 0.427 : 0.308,
          y = id === "koko" ? 1.285 : 1.566;
        pad(coat, x * s, y, 0, 0.158, 0.167, 0.116, 0.94);
        pad("ffad85", x * s, y, 0.083, 0.095, 0.107, 0.051, 0.94);
        if (id === "koko")
          pad(milk, 0.133 * s, 1.289, 0.27, 0.184, 0.181, 0.096, 0.95);
      }
      if (is("luna", "unicornio")) {
        const dx = id === "luna" ? 0.128 : 0.197,
          dy = id === "luna" ? 0.527 : 0.281;
        fin(face, s * 0.186, 1.454, 0, dx * s, dy, 0, 0.118);
        fin(rose, s * 0.194, 1.49, 0.051, dx * s * 0.82, dy * 0.76, 0, 0.067);
      }
      if (is("roca", "rex")) {
        fin(
          id === "roca" ? gold : trim,
          s * 0.219,
          1.51,
          -0.083,
          0.187 * s,
          id === "roca" ? 0.372 : 0.192,
          -0.109,
          0.11,
        );
        fin(trim, s * 0.352, 1.286, 0, 0.198 * s, 0.141, -0.184, 0.122);
      }
      if (id === "tiburon")
        fin(coat, s * 0.31, 1.27, 0, 0.26 * s, -0.144, -0.195, 0.082);
      if (is("pingu", "fenix", "tiko"))
        pad(milk, s * 0.109, 1.215, 0.258, 0.188, 0.21, 0.107, 0.89);
    }
    if (id === "unicornio") {
      fin(gold, 0, 1.546, 0.146, 0, 0.413, 0.127, 0.091);
      for (let i = 0; i < 4; i++)
        fin(
          [rose, trim, mint, gold][i],
          -0.14,
          1.61 - i * 0.041,
          0.111 - i * 0.088,
          -0.192,
          -0.184,
          -0.095,
          0.092,
        );
    }
    if (id === "tiburon") fin(coat, 0, 1.554, -0.074, 0, 0.32, -0.283, 0.164);
    if (is("fenix", "tiko", "pingu", "koko", "rex")) {
      for (let i = -1; i <= 1; i++)
        fin(
          id === "fenix" ? gold : id === "rex" ? trim : coat,
          i * 0.094,
          1.57,
          0,
          0.071,
          0.235 - 0.072 * Math.abs(i),
          -0.126,
          0.083,
        );
    }
    if (is("pingu", "fenix", "tiko")) {
      const z = id === "tiko" ? 0.661 : 0.502;
      sweep(id === "tiko" ? trim : gold, [
        [0, 1.189, 0.326, 0.071, 0.045],
        [0, 1.179, 0.408, 0.113, 0.065],
        [0, 1.13, z, 0, 0],
      ]);
    } else if (is("tiburon", "rex", "roca")) {
      pad(id === "tiburon" ? milk : face, 0, 1.131, 0.313, 0.284, 0.139, 0.178);
      for (const s of sides) {
        pad(ink, s * 0.089, 1.177, 0.484, 0.022, 0.019, 0.013);
        fin(white, s * 0.139, 1.105, 0.47, 0, -0.078, -0.026, 0.03);
      }
      stroke(
        ink,
        0.01,
        [-0.202, 1.121, 0.437],
        [0, 1.084, 0.491],
        [0.202, 1.121, 0.437],
      );
    } else if (id !== "buzzy") {
      pad(milk, 0, 1.128, 0.304, 0.185, 0.122, 0.102, 0.94);
      pad(id === "luna" ? rose : ink, 0, 1.177, 0.404, 0.059, 0.037, 0.027);
      smile(0.406, 1.09);
    }
  }
  function costume() {
    target = head;
    if (machine) bots();
    else {
      const c = is("fresa", "calabazo") ? coat : face;
      const scale =
        id === "alien"
          ? 1.14
          : id === "seta"
            ? 0.81
            : id === "banana"
              ? 0.84
              : 1;
      loft(
        c,
        [
          [0.922, 0, 0],
          [0.964, 0.221 * scale, 0.202],
          [1.112, 0.393 * scale, 0.313],
          [1.274, 0.417 * scale, 0.353],
          [1.478, 0.385 * scale, 0.32],
          [1.593, 0.261 * scale, 0.229],
          [1.656, 0, 0],
        ],
        id === "cristal" ? 0.49 : 0.84,
        id === "cristal" ? 10 : 32,
      );
      if (animal) fauna();
      if (fruit || spirit || id === "buzzy") nature();
      if (person) headwear();
      const z = is("koko", "pingu", "fenix", "tiko", "calabazo")
        ? 0.365
        : 0.341;
      const large =
        id === "alien"
          ? 1.43
          : id === "seta"
            ? 0.83
            : is("rex", "roca")
              ? 0.85
              : 1;
      if (id !== "disco") {
        eyes(
          0.158 * scale,
          id === "seta" ? 1.226 : is("rex", "roca", "tiburon") ? 1.318 : 1.269,
          z,
          dark || id === "calabazo" ? gold : trim,
          large,
        );
        if (dark)
          for (const s of sides)
            stroke(
              accent,
              0.014,
              [s * 0.089, 1.297, 0.38],
              [s * 0.206, 1.343, 0.365],
              [s * 0.247, 1.356, 0.334, 0],
            );
      }
      if (
        (!animal && !dark && !is("chef", "calabazo", "santa", "merlin")) ||
        id === "buzzy"
      )
        smile(0.326, 1.106);
      if (!dark && !is("rex", "roca", "tiburon", "calabazo", "merlin", "santa"))
        for (const s of sides)
          pad(
            rose,
            0.242 * scale * s,
            1.177,
            is("pingu", "fenix", "tiko", "koko") ? 0.348 : 0.295,
            0.045,
            0.021,
            0.016,
          );
    }
    outfit(
      is("koko", "oso", "seta", "alien", "luna", "pingu", "goblin")
        ? trim
        : coat,
      is("koko", "oso", "seta", "alien", "luna", "pingu", "goblin")
        ? coat
        : trim,
      accent,
    );
    target = torso;
    if (
      is("max", "dracula", "merlin", "brillo", "nova", "samurai", "fantasmin")
    ) {
      loft(trim, [
        [0.148, 0, 0, -0.392],
        [0.179, 0.421, 0.068, -0.39],
        [0.54, 0.36, 0.082, -0.331],
        [0.914, 0.284, 0.042, -0.219],
        [0.933, 0, 0, -0.203],
      ]);
      star(accent, 0, 0.541, -0.42, 0.131);
    }
    if (is("roca", "tiko", "fenix", "pixie", "buzzy", "mecha", "nube")) {
      for (const s of sides) {
        for (let j = 0; j < 3; j++)
          fin(
            j === 1 ? accent : trim,
            s * 0.113,
            0.714,
            -0.244,
            (0.592 - j * 0.073) * s,
            0.398 - j * 0.228,
            -0.162,
            0.117,
          );
      }
    }
    if (is("roca", "rex", "tiburon", "unicornio", "koko")) {
      const c = id === "unicornio" ? rose : coat;
      sweep(c, [
        [0, 0.42, -0.101, 0.093, 0.121],
        [0.118, 0.433, -0.404, 0.127, 0.135],
        [0.315, 0.483, -0.568, 0.093, 0.091],
        [0.503, 0.653, -0.617, 0.066, 0.071],
        [0.53, 0.841, -0.563, 0, 0],
      ]);
      if (id === "tiburon")
        for (const s of sides)
          fin(c, 0.488, 0.64, -0.61, 0.08 * s, 0.147 * s, -0.17, 0.074);
    }
    if (is("merlin", "lava", "ninja", "samurai", "capitan")) {
      stroke(ink, 0.038, [-0.427, 0.263, -0.322], [0.36, 1.121, -0.322]);
      stroke(gold, 0.029, [0.107, 1.025, -0.322], [0.318, 0.841, -0.322]);
    }
    if (id === "max") {
      pad(trim, 0, 0.649, 0.245, 0.133, 0.122, 0.021, 0.54);
      star(accent, 0, 0.648, 0.272, 0.081);
    }
    if (is("fantasmin", "pixie", "lava", "merlin", "fresa", "nube")) {
      loft(coat, [
        [0.279, 0, 0],
        [0.298, 0.361, 0.291],
        [0.373, 0.328, 0.273],
        [0.544, 0.245, 0.203],
        [0.562, 0, 0],
      ]);
      band(trim, 0.326, 0.359, 0.043 + 0.253, 0.029);
    }
  }
  // Extremidades propias de una receta: crea el hueso y dibuja en él.
  function limb(kind, s, x, y) {
    const arm = kind === "Arm";
    target = joint(
      kind + (s > 0 ? "R" : "L"),
      s * (x ?? (arm ? 0.211 : 0.135)),
      y ?? (arm ? 0.812 : 0.396),
      0,
      arm ? torso.node : root,
    );
  }
  // Piezas que recibe una receta de recipes.mjs; `on` elige dónde se dibuja.
  const kit = {
    id,
    coat,
    colors: { ink, milk, gold, rose, white, blue, mint },
    on: (part) => (target = part === "head" ? head : torso),
    ...{ loft, sweep, pad, stroke, star, fin, band, gem },
    ...{ eyes, smile, visor, crown, outfit, limb },
  };
  if (recipes[id]) recipes[id].draw(kit);
  else if (id === "brisa") {
    fox();
    outfit("183775", blue, gold);
  } else costume();

  // Bake directional occlusion from the assembled rest pose into linear vertex colours.
  const samples = [],
    parts = [];
  for (const { node, p, indices, colors, uv } of bones) {
    const g = new T.BufferGeometry();
    g.setIndex(indices);
    g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const attr = new T.Float32BufferAttribute(colors, 3);
    g.setAttribute("color", attr);
    parts.push({ node, pivot: node.userData.pivot, geometry: g });
    for (let i = 0; i < p.length; i += 3)
      samples.push({
        v: vec().fromArray(p, i).add(node.userData.pivot),
        n: vec().fromBufferAttribute(g.attributes.normal, i / 3),
        attr,
        i: i / 3,
        hit: 0,
        total: 0,
      });
  }
  for (let k = 0; k < 24; k++) {
    const y = (k + 0.5) / 12 - 1,
      r = Math.sqrt(1 - y * y),
      d = vec(Math.cos(k * 2.4) * r, y, Math.sin(k * 2.4) * r);
    const u = vec()
        .crossVectors(d, vec(0, 1, 0))
        .normalize(),
      v = vec().crossVectors(u, d);
    const depths = new Float32Array(144 * 144).fill(-10);
    for (const s of samples) {
      const index =
        Math.round(s.v.dot(u) * 47) +
        72 +
        144 * (Math.round(s.v.dot(v) * 47) + 107);
      s.index = index;
      s.z = s.v.dot(d);
      for (let j = -1; j <= 1; j++)
        for (let h = -1; h <= 1; h++) {
          const f = index + j * 144 + h;
          depths[f] = Math.max(depths[f], s.z);
        }
    }
    for (const s of samples) {
      const w = Math.max(0, s.n.dot(d));
      s.total += w;
      if (depths[s.index] - s.z > 0.055) s.hit += w;
    }
  }
  for (const { attr, i, hit, total } of samples) {
    const f = 1 - (0.82 * hit) / (total || 1);
    attr.setXYZ(
      i,
      attr.getX(i) * f,
      attr.getY(i) * f,
      attr.getZ(i) * Math.sqrt(f),
    );
  }
  const clips = [];
  for (const [name, duration, stride] of [
    ["Idle", 2.8, 0],
    ["Walk", 0.82, 0.44],
    ["Run", 0.46, 0.89],
    ["Jump", 0.54, 0],
    ["Fall", 0.68, 0],
    ["Land", 0.24, 0],
    ["Victory", 1.24, 0],
    ["Emote", 1.6, 0],
  ]) {
    const times = Array.from({ length: 17 }, (_, i) => (i * duration) / 16),
      tracks = [];
    for (const { node } of bones) {
      const rotations = [],
        positions = [];
      for (let i = 0; i < 17; i++) {
        const t = (i * Math.PI) / 8,
          a = Math.sin(t),
          b = Math.cos(t),
          hop = Math.sin(t) ** 2,
          s = node.name.endsWith("R") ? 1 : -1;
        let arm = -stride * a * s,
          leg = stride * a * s,
          lift = 0.105,
          lean = stride * 0.18,
          tilt = 0.036 * a,
          bounce = stride ? 0.055 * stride * hop : 0.012 * (1 - b),
          yaw = 0.08 * b;
        switch (name) {
          case "Jump":
            arm = -0.64;
            leg = s * 0.6;
            lift = 0.75 + 0.16 * b;
            lean = -0.14;
            break;
          case "Fall":
            lift = 1.22 + 0.16 * a;
            leg = 0.37 * s;
            lean = 0.18;
            break;
          case "Land":
            lean = 0.38 * Math.sin(t / 2);
            bounce = -lean * 0.27;
            lift = 0.37;
            break;
          case "Victory":
            lift = 2.32 + 0.25 * a;
            bounce = 0.17 * hop;
            leg = 0.32 * s * a;
            tilt = 0.12 * a;
            break;
          case "Emote":
            if (s > 0) lift = 2.37 + 0.42 * Math.sin(t * 3);
            else arm = -0.53;
            tilt = 0.13;
            yaw = 0.25 * a;
            break;
        }
        const rot =
          node === torso.node
            ? [lean, -stride * 0.13 * a, tilt * 0.42]
            : node === head.node
              ? [-lean * 0.61 + 0.025 * a, yaw, tilt]
              : node.name.startsWith("Leg")
                ? [leg, 0, 0]
                : [arm, 0, lift * s];
        rotations.push(
          ...new T.Quaternion().setFromEuler(new T.Euler(...rot)).toArray(),
        );
        positions.push(
          node.position.x,
          node.position.y +
            (node === torso.node
              ? bounce
              : name === "Victory" && node.name.startsWith("Leg")
                ? bounce
                : 0),
          node.position.z,
        );
      }
      tracks.push(
        new T.QuaternionKeyframeTrack(
          node.name + ".quaternion",
          times,
          rotations,
        ),
      );
      if (node === torso.node || name === "Victory")
        tracks.push(
          new T.VectorKeyframeTrack(node.name + ".position", times, positions),
        );
    }
    clips.push(new T.AnimationClip(name, duration, tracks));
  }
  const { data, triangles } = pack(parts, clips);
  await writeFile(
    new URL("../public/models/" + id + ".glb", import.meta.url),
    data,
  );
  console.log(id, triangles.join(" / "), data.byteLength);
}
