import { useEffect, useMemo } from "react";
import { BoxGeometry, OctahedronGeometry, type BufferGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hielo, pasarela } from "shared/catalog";
import { matte, part, tube } from "./Stampede.js";

// La decoración se queda fuera del recorrido y comparte una malla por pista.
function foundry() {
  const parts: BufferGeometry[] = [];
  const iron = "#243360";
  const copper = "#ec6627";
  const light = "#fff286";
  for (const [i, block] of pasarela.blocks.entries()) {
    if (block.size[0] < 12) continue;
    const z = block.center[2];
    const height = 10 + (i % 3) * 2;
    for (const side of [-1, 1]) {
      const x = side * 11;
      parts.push(
        part(tube(1.2, height, 10, 1.65), iron, x, height / 2, z),
        part(tube(1.42, 0.6, 10), copper, x, height, z),
        part(tube(1.28, 0.08, 10), light, x, height + 0.3, z),
        part(new BoxGeometry(3.5, 4, 4), iron, x, 1, z),
      );
      for (const y of [4, 6, 8]) {
        parts.push(part(tube(1.6, 0.45, 10), copper, x, y, z));
      }
      // Una hilera de luces de horno da una referencia de velocidad.
      for (const offset of [-1, 0, 1]) {
        parts.push(part(new BoxGeometry(0.24, 1.2, 0.48), light, x - side * 1.76, 2, z + offset));
      }
    }
  }
  for (const h of pasarela.obstacles) {
    if (h.kind !== "crusher") continue;
    const width = h.size[0] + 2;
    parts.push(
      part(new BoxGeometry(width, 0.8, 1.8), iron, h.x, 9.2, h.z),
      part(new BoxGeometry(width, 0.25, 1.85), light, h.x, 8.7, h.z),
    );
    for (const side of [-1, 1]) {
      const x = h.x + side * (width / 2 - 0.4);
      parts.push(part(new BoxGeometry(0.8, 9, 1.7), iron, x, 4.5, h.z));
      parts.push(part(new BoxGeometry(0.85, 2.5, 1.75), copper, x, 6.5, h.z));
    }
  }
  return parts;
}

function glacier() {
  const parts: BufferGeometry[] = [];
  const colors = ["#5e78ef", "#67f8ef", "#be9fff", "#ebffff"];
  for (const [i, block] of hielo.blocks.entries()) {
    if (block.size[0] < 12) continue;
    for (const side of [-1, 1]) {
      const x = block.center[0] + side * (block.size[0] / 2 + 4);
      const z = block.center[2];
      for (let j = 0; j < 3; j++) {
        // Sin cristales atravesando las cubiertas vecinas del zigzag.
        const cx = x + side * j,
          cz = z + 3 * (j - 1);
        if (
          hielo.blocks.some(
            (b) =>
              Math.abs(cx - b.center[0]) < b.size[0] / 2 + 1.7 &&
              Math.abs(cz - b.center[2]) < b.size[2] / 2 + 1.8,
          )
        )
          continue;
        const height = 4 + ((i + j) % 4) * 1.6;
        const crystal = new OctahedronGeometry(1)
          .scale(1.65, height, 1.8)
          .rotateZ(side * (j - 1) * 0.24);
        parts.push(part(crystal, colors[(i + j) % colors.length], cx, 1, cz));
      }
    }
  }
  return parts;
}

export function Factory({ mapId }: { mapId: "pasarela" | "hielo" }) {
  const geometry = useMemo(() => {
    const parts = mapId === "pasarela" ? foundry() : glacier();
    const merged = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    return merged;
  }, [mapId]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={matte} />;
}
