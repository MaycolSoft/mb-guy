import {
  CatmullRomCurve3,
  TubeGeometry,
  Vector3,
  type BufferGeometry,
} from "three";
import { circuits, type Triple } from "shared/catalog";
import { slab, metal } from "./Stampede.js";
import { theme } from "./themes/index.js";

const { structure, energy } = theme.colors;
type Place = (
  g: BufferGeometry,
  tint: string,
  x: number,
  y: number,
  z: number,
) => void;
/** Barandillas de Estampida: rampa y curvas, por fuera de la zona jugable. */
export function archipelago(add: Place, lite: boolean) {
  const pipe = (points: Triple[], r: number, color: string) =>
    add(
      new TubeGeometry(
        new CatmullRomCurve3(
          points.map((p) => new Vector3(...p)),
          false,
          "catmullrom",
          0.1,
        ),
        lite ? 8 : 14,
        r,
        lite ? 4 : 6,
        false,
      ),
      color,
      0,
      0,
      0,
    );
  for (const side of [-1, 1]) {
    for (const y of [0.24, 0.78])
      pipe(
        [
          [side * 5.26, y, 4],
          [side * 5.26, y, -8],
          [side * 5.26, y + 0.1, -10],
          [side * 5.26, y + 2, -18],
          [side * 7, y + 2, -18.8],
          [side * 23.9, y + 2, -18.8],
        ],
        y > 0.5 ? 0.11 : 0.14,
        y > 0.5 ? energy : structure,
      );
    for (let j = 0; j <= 7; j++) {
      const z = 3 - j * 3;
      const y = Math.max(0, (-z - 10) * 0.25);
      add(slab(0.24, 1.35, 0.34), structure, side * 5.26, y + 0.17, z);
    }
    for (const { to, z } of circuits.fuga.turns) {
      const x = to + side * 5.26;
      for (const y of [1.65, 2.56])
        pipe(
          [
            [x, 1, z - 4],
            [x, y, z - 6],
            [x, y, z - 30],
            [x, 1, z - 33],
          ],
          0.12,
          y > 2 ? energy : metal,
        );
      for (let j = 5; j <= 32; j += lite ? 9 : 3)
        add(slab(0.2, 1.7, 0.26), structure, x, 1.8, z - j);
    }
  }
}
