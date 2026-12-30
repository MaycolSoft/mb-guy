import { useEffect, useMemo } from "react";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { vuelo } from "shared/catalog";

// Un solo lote por pista. Las velas, los globos y los aros quedan fuera
// del espacio de carrera, salvo los aros que enmarcan el vuelo.
function scenery(mapId: "coral" | "vuelo") {
  const pieces: BufferGeometry[] = [];
  function place(
    mesh: BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) {
    const tint = new Color(color);
    const colors = new Float32Array(mesh.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    mesh.setAttribute("color", new Float32BufferAttribute(colors, 3));
    pieces.push(mesh.translate(x, y, z));
  }

  if (mapId === "coral") {
    const timber = "#60304c",
      ivory = "#fff6d9",
      scarlet = "#ff4453";
    for (const [x, z] of [
      [-15, -29],
      [16, -65],
      [-16, -108],
      [14, -149],
      [-14, -179],
    ]) {
      const side = Math.sign(x);
      // Quilla en forma de huso, mástil y vela a rayas.
      place(
        new CylinderGeometry(3.1, 1.8, 2.6, 8).scale(1, 1, 2),
        timber,
        x,
        0,
        z,
      );
      place(
        new CylinderGeometry(3.3, 3.1, 0.5, 8).scale(1, 1, 2),
        "#fca62a",
        x,
        1.5,
        z,
      );
      place(new CylinderGeometry(0.17, 0.24, 11, 8), timber, x, 7, z);
      for (let band = 0; band < 5; band++) {
        const width = 6 - Math.abs(2 - band) * 0.55;
        place(
          new BoxGeometry(width, 1.25, 0.15).rotateY(side * 0.42),
          band % 2 ? ivory : scarlet,
          x,
          4.5 + 1.25 * band,
          z,
        );
      }
      place(
        new BoxGeometry(2.5, 0.85, 0.12),
        "#20244f",
        x - side * 1.25,
        12,
        z,
      );
      for (const dz of [-3, 0, 3]) {
        place(
          new TorusGeometry(0.55, 0.16, 6, 12).rotateY(Math.PI / 2),
          ivory,
          x - side * 2.9,
          0.6,
          z + dz,
        );
      }
    }
    for (const z of [-32, -50, -64, -94, -108, -138, -154, -174]) {
      for (const x of [-10, 10]) {
        place(new CylinderGeometry(0.38, 0.66, 2, 8), scarlet, x, 0.7, z);
        place(new CylinderGeometry(0.48, 0.55, 0.44, 8), ivory, x, 0.8, z);
        place(new SphereGeometry(0.32, 8, 5), "#ffda36", x, 1.85, z);
      }
    }
  } else {
    const cream = "#fff7d4",
      gold = "#ffaa18",
      fuchsia = "#ff3788";
    for (const {
      center: [x, , z],
    } of vuelo.blocks.filter((b) => b.id.startsWith("pad"))) {
      // Centros sobre la parábola de un lanzamiento de 16 m/s y 15 m/s.
      for (const d of [6, 12, 18]) {
        const t = d / 15;
        const height = 2.8 + 16 * t - 10 * t * t;
        place(
          new TorusGeometry(5.1, 0.18, 6, 32),
          d === 12 ? fuchsia : gold,
          x,
          height,
          z + 2 - d,
        );
        for (const side of [-1, 1]) {
          place(
            new SphereGeometry(0.38, 8, 5),
            cream,
            x + 5.1 * side,
            height,
            z + 2 - d,
          );
        }
      }
    }
    for (const [x, z] of [
      [-13, -25],
      [15, -50],
      [-18, -75],
      [12, -107],
      [-17, -123],
      [14, -149],
      [-14, -176],
      [17, -207],
      [-14, -225],
    ]) {
      const height = 8 + Math.abs(z % 6);
      const color = x > 0 ? fuchsia : "#14d8bf";
      place(
        new SphereGeometry(3.4, 12, 8).scale(1, 1.28, 1),
        color,
        x,
        height,
        z,
      );
      place(
        new TorusGeometry(3.4, 0.24, 6, 18).rotateX(Math.PI / 2),
        cream,
        x,
        height,
        z,
      );
      place(new CylinderGeometry(2.1, 0.8, 1.8, 10), color, x, height - 4, z);
      for (const side of [-1, 1]) {
        place(
          new CylinderGeometry(0.055, 0.055, 1.8, 5),
          cream,
          x + side * 0.64,
          height - 5.6,
          z,
        );
      }
      place(new BoxGeometry(1.6, 1.2, 1.6), "#923f44", x, height - 6.8, z);
      place(new BoxGeometry(1.8, 0.25, 1.8), gold, x, height - 6.2, z);
    }
  }
  const merged = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  return merged;
}

export function Islands({ mapId }: { mapId: "coral" | "vuelo" }) {
  const geometry = useMemo(() => scenery(mapId), [mapId]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial vertexColors roughness={0.7} />
    </mesh>
  );
}
