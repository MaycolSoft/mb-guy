import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  Color,
  MeshStandardMaterial,
  Object3D,
  type BufferGeometry,
  type InstancedMesh,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  layouts,
  tracksByMap,
  warningTicks,
  restoreTicks,
  type TrackId,
  type Block,
  type Track,
} from "shared/catalog";
import { matte, part, slab } from "./Stampede.js";
import { deck, surface } from "./Surfaces.js";
import { warnColor } from "./Foam.js";
import { Obstacles } from "./Obstacles.js";
import { Factory } from "./Factory.js";
import { Temple } from "./Temple.js";
import { Islands } from "./Islands.js";
import { theme } from "./themes/index.js";

const { structure, surface: white, warning } = theme.colors;

// Todo lo que se pinta sale de los bloques compartidos: color, medida y tipo por id.
const decked = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.82,
});
const rink = new MeshStandardMaterial({ vertexColors: true, roughness: 0.2 });

const box = (
  w: number,
  h: number,
  d: number,
  color: string,
  x: number,
  y: number,
  z: number,
  yaw = 0,
) => part(new BoxGeometry(w, h, d).rotateY(yaw), color, x, y, z);

/** Galón pintado en el suelo que apunta hacia la meta (-z). */
const chevron = (
  x: number,
  y: number,
  z: number,
  width: number,
  color: string,
) =>
  [-1, 1].map((s) =>
    box(width * 0.62, 0.014, 0.28, color, x + s * width * 0.25, y, z, -s * 0.55),
  );

function dressing(track: Track) {
  const [main, second, accent] = track.palette;
  const parts: BufferGeometry[] = [];
  for (const b of track.blocks) {
    const [w, h, d] = b.size;
    const [x, y, z] = b.center;
    const top = y + h / 2;
    if (b.id.startsWith("tile")) continue;
    if (b.id.startsWith("wall")) {
      // Muro macizo: la caja exacta de la colisión, con hiladas y remate.
      parts.push(part(slab(w, h, d, 0.07), b.color, x, y, z));
      parts.push(box(w + 0.03, 0.18, d + 0.03, accent, x, top - 0.1, z));
      for (let row = 1; row < 3; row++)
        parts.push(
          box(w + 0.02, 0.07, d + 0.02, structure, x, y - h / 2 + (row * h) / 3, z),
        );
      continue;
    }
    // Filo, canto y quilla bajo la cubierta.
    for (const s of [-1, 1])
      parts.push(
        box(0.14, 0.014, d, accent, x + s * (w / 2 - 0.12), top + 0.008, z),
        box(0.08, 0.3, d, white, x + s * (w / 2), top - 0.17, z),
      );
    parts.push(
      box(w * 0.55, 0.6, d * 0.82, main, x, y - h / 2 - 0.3, z),
      box(w * 0.3, 0.45, d * 0.55, second, x, y - h / 2 - 0.82, z),
    );
    if (b.id.startsWith("checkpoint")) {
      // Banda de retorno (se reaparece dos metros tras el centro) y banderas.
      for (let i = 0; i < Math.floor(w); i++)
        parts.push(
          box(
            0.5,
            0.016,
            0.5,
            i % 2 ? white : structure,
            x - w / 2 + 0.5 + i,
            top + 0.01,
            z + 2 + (i % 2) * 0.5,
          ),
        );
      for (const s of [-1, 1]) {
        const px = x + s * (w / 2 + 0.3);
        parts.push(
          box(0.18, 3.4, 0.18, white, px, top + 1.4, z + 2),
          box(0.9, 0.62, 0.08, warning, px + s * 0.5, top + 2.7, z + 2),
        );
      }
    }
    if (b.id.startsWith("boost"))
      for (let dz = d / 2 - 0.9; dz > -d / 2; dz -= 1.6)
        parts.push(...chevron(x, top + 0.012, z + dz, w - 0.4, structure));
    if (b.id.startsWith("pad")) {
      // Plataforma de lanzamiento: marco oscuro y galones.
      for (const s of [-1, 1])
        parts.push(
          box(w, 0.06, 0.24, structure, x, top + 0.02, z + s * (d / 2 - 0.12)),
          box(0.24, 0.06, d, structure, x + s * (w / 2 - 0.12), top + 0.02, z),
        );
      for (const dz of [1, 0, -1])
        parts.push(
          ...chevron(x, top + 0.016, z + dz, Math.min(w - 1, 5), dz ? white : second),
        );
    }
  }
  // Huella del recorrido de cada trampa, recortada a las cubiertas que pisa.
  for (const h of track.obstacles) {
    const reach =
      h.size[0] / 2 +
      (h.kind === "lift" || h.kind === "crusher" ? 0 : h.amplitude);
    const depth = h.kind === "rotor" ? h.size[0] : h.size[2];
    for (const b of track.blocks) {
      if (b.id.startsWith("tile") || b.id.startsWith("wall")) continue;
      if (Math.abs(h.z - b.center[2]) > b.size[2] / 2) continue;
      const from = Math.max(h.x - reach, b.center[0] - b.size[0] / 2),
        to = Math.min(h.x + reach, b.center[0] + b.size[0] / 2);
      if (to - from < 0.5) continue;
      const top = b.center[1] + b.size[1] / 2 + 0.02;
      // El giro barre un círculo: su aviso llega hasta los extremos del brazo.
      const near = Math.min(b.center[2] + b.size[2] / 2, h.z + depth / 2 + 0.15),
        far = Math.max(b.center[2] - b.size[2] / 2, h.z - depth / 2 - 0.15);
      for (const z of [near, far])
        for (let x = from; x < to - 0.1; x += 0.9)
          parts.push(
            box(Math.min(0.55, to - x), 0.012, 0.16, warning, x + Math.min(0.55, to - x) / 2, top, z),
          );
    }
  }
  return parts;
}

function fused(parts: BufferGeometry[]) {
  if (!parts.length) return null;
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

function Static({ track }: { track: Track }) {
  const meshes = useMemo(() => {
    const decks = track.blocks.filter(
      (b) => !b.id.startsWith("tile") && !b.id.startsWith("wall"),
    );
    // La salida y la rampa son comunes a todas las pistas.
    const common = layouts.pasarela.filter(
      (b) => b.id === "start" || b.id === "ramp",
    );
    const solid = [
      ...common.map((b) => deck(b, track.palette[0])),
      ...decks.filter((b) => !b.id.startsWith("ice")).map((b) => deck(b, b.color)),
    ];
    const ice = decks
      .filter((b) => b.id.startsWith("ice"))
      .map((b) => deck(b, b.color));
    decked.map = surface("track");
    rink.map = surface("ice");
    return [
      { geometry: fused(solid), material: decked },
      { geometry: fused(ice), material: rink },
      {
        geometry: fused([
          ...dressing(track),
          // Línea de salida.
          box(10, 0.016, 0.34, structure, 0, 0.008, -3),
          box(10, 0.018, 0.14, white, 0, 0.012, -3),
        ]),
        material: matte,
      },
    ];
  }, [track]);
  useEffect(
    () => () => meshes.forEach((m) => m.geometry?.dispose()),
    [meshes],
  );
  return (
    <>
      {meshes.map(
        ({ geometry, material }) =>
          geometry && (
            <mesh
              key={geometry.uuid}
              geometry={geometry}
              material={material}
              receiveShadow
            />
          ),
      )}
    </>
  );
}

/** Tablones que ceden: cuatro tablas y dos vigas, con la cara superior en la colisión. */
function plank([w, h, d]: Block["size"]) {
  const top = h / 2;
  return mergeGeometries([
    ...[0, 1, 2, 3].map((i) =>
      box(w - 0.08, 0.2, d / 4 - 0.1, "white", 0, top - 0.1, ((i - 1.5) * d) / 4),
    ),
    ...[-1, 1].map((s) =>
      box(0.22, 0.26, d, "#8a7f86", s * (w / 2 - 0.5), top - 0.33, 0),
    ),
  ]);
}

function Planks({
  tiles,
  tick,
  drop,
}: {
  tiles: Block[];
  tick: () => number;
  drop: (id: string) => number | undefined;
}) {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => plank(tiles[0].size), [tiles]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const kit = useMemo(
    () => ({ node: new Object3D(), color: new Color(), last: [] as number[] }),
    [tiles],
  );
  useLayoutEffect(() => {
    kit.last.length = 0;
  }, [kit, geometry]);
  useFrame(() => {
    const mesh = ref.current!,
      { node, color, last } = kit,
      now = tick();
    let dirty = false;
    tiles.forEach((b, i) => {
      const start = drop(b.id);
      let age =
        start === undefined ? -1 : Math.floor(Math.max(0, now - start));
      if (age >= restoreTicks) age = -1;
      if (last[i] === age) return;
      last[i] = age;
      dirty = true;
      const falling = Math.max(0, age - warningTicks);
      const [x, y, z] = b.center;
      node.position.set(x, y - 0.018 * falling * falling, z);
      node.rotation.set(
        falling * 0.02,
        0,
        age >= 0 && age < warningTicks ? Math.sin(age * 0.8) * 0.05 : 0,
      );
      node.scale.setScalar(falling >= 30 ? 0 : 1);
      node.updateMatrix();
      mesh.setMatrixAt(i, node.matrix);
      if (age < 0) color.set(b.color);
      else warnColor(color, age);
      mesh.setColorAt(i, color);
    });
    if (!dirty) return;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, matte, tiles.length]}
      frustumCulled={false}
      receiveShadow
    />
  );
}

export function TrackCourse({
  mapId,
  tick,
  drop,
}: {
  mapId: TrackId;
  tick: () => number;
  drop: (id: string) => number | undefined;
}) {
  const track: Track = tracksByMap[mapId];
  const tiles = useMemo(
    () => track.blocks.filter((b) => b.id.startsWith("tile")),
    [track],
  );
  return (
    <>
      <Static track={track} />
      {tiles.length > 0 && <Planks tiles={tiles} tick={tick} drop={drop} />}
      <Obstacles obstacles={track.obstacles} tick={tick} />
      {mapId === "senda" ? (
        <Temple tick={tick} />
      ) : mapId === "pasarela" || mapId === "hielo" ? (
        <Factory mapId={mapId} />
      ) : (
        <Islands mapId={mapId} />
      )}
    </>
  );
}
