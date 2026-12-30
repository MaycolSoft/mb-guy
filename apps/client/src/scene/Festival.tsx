import { archipelago } from "./Archipelago.js";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  TorusGeometry,
  type BufferGeometry,
  type Group,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  circuits,
  gridRows,
  stampedeCheckpointInterval,
  hazards,
  pose,
  type Hazard,
  type MapId,
} from "shared/catalog";
import {
  bolts,
  byQuality,
  matte,
  metal,
  part,
  slab,
  tube,
} from "./Stampede.js";
import { useLite } from "./GameScene.js";
import { theme } from "./themes/index.js";

const { structure, platform, surface, energy, obstacle, warning } =
  theme.colors;
function build(map: MapId, lite: boolean) {
  const parts = new Map<number, BufferGeometry[]>();
  const { turns, start, finish } = circuits[map];
  function add(
    g: BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) {
    const rgb = new Color(color),
      data = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < data.length; i += 3) rgb.toArray(data, i);
    g.setAttribute("color", new Float32BufferAttribute(data, 3));
    if (!g.index)
      g.setIndex(Array.from({ length: data.length / 3 }, (_, i) => i));
    g.translate(x, y, z);
    g.computeBoundingSphere();
    const bucket = Math.floor(g.boundingSphere!.center.z / 38);
    if (!parts.has(bucket)) parts.set(bucket, []);
    parts.get(bucket)!.push(g);
  }
  const box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: string,
    angle = 0,
  ) => {
    const least = Math.min(w, h, d);
    add(
      (!lite && least > 0.14
        ? slab(w, h, d, Math.min(0.12, least * 0.3))
        : new BoxGeometry(w, h, d)
      ).rotateY(angle),
      tint,
      x,
      y,
      z,
    );
  };
  const disc = (
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    tint: string,
    bottom = r,
  ) => add(new CylinderGeometry(r, bottom, h, lite ? 6 : 10), tint, x, y, z);
  // Pórtico de salida de los circuitos.
  function arch(x: number, z: number, y: number) {
    for (const side of [-1, 1]) {
      const px = x + side * 5.36;
      disc(px, y + 3.9, z, 0.32, 7.8, structure, 0.52);
      disc(px, y + 0.3, z, 0.66, 0.6, metal);
      for (const k of [1.4, 7.1]) disc(px, y + k, z, 0.48, 0.2, energy);
      box(px, y + 7.8, z, 0.9, 0.95, 0.9, platform);
    }
    box(x, y + 7.8, z, 10.5, 0.64, 0.65, structure);
    box(x, y + 7.42, z, 9.6, 0.12, 0.5, energy);
    for (let i = -5; i < 6; i++)
      box(x + i * 0.85, y + 7.8, z + 0.34, 0.45, 0.3, 0.06, surface);
  }
  if (map === "fuga") {
    archipelago(add, lite);
    for (const d of [-1, 1]) {
      for (let j = 0; j < 8; j++) {
        const x = d * (1.8 + j * 0.37);
        box(x, 0.013, -3, 0.36, 0.025, 0.34, j % 2 ? surface : structure);
        box(x, 0.013, -3.34, 0.36, 0.025, 0.34, j % 2 ? structure : surface);
      }
      for (let j = 0; j < 5; j++) {
        const z = -10.9 - j * 1.48;
        add(
          new BoxGeometry(0.66, 0.045, 1.07).rotateX(Math.atan(0.25)),
          j % 2 ? surface : energy,
          d * 4.35,
          (-z - 10) * 0.25 + 0.025,
          z,
        );
      }
      for (let j = 0; j < 8; j++)
        box(
          d * 24.7,
          2.03,
          finish + 6 - j * 0.72,
          0.67,
          0.065,
          0.73,
          j % 2 ? energy : surface,
        );
    }
  } else arch(0, -6, 0);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -0.7 - i * 1.47;
      box(5.17 * s, 0.24, z, 0.52, 0.55, 1.4, structure);
      box(5.17 * s, 0.53, z, 0.2, 0.05, 1.1, i % 2 ? surface : energy);
    }
    if (map === "fuga") {
      for (
        let row = stampedeCheckpointInterval;
        row <= gridRows.fuga;
        row += stampedeCheckpointInterval
      ) {
        const x = s * 25.45,
          z = -22.5 - row * 3;
        // Balizas fuera de las colisiones. Cada luz marca un tramo completado.
        disc(x, 2.25, z, 0.35, 3.8, structure, 0.84);
        for (const y of lite ? [3.8] : [1.8, 2.15, 3.8])
          add(new CylinderGeometry(0.68, 0.72, 0.18, 8), metal, x, y, z);
        add(
          new CylinderGeometry(1.17, 1.17, 0.36, 8).rotateX(Math.PI / 2),
          structure,
          x,
          5,
          z,
        );
        add(new TorusGeometry(1.14, 0.12, 4, 8), energy, x, 5, z + 0.18);
        for (const d of [-1, 1])
          add(
            new BoxGeometry(d > 0 ? 1.19 : 0.68, 0.29, 0.14).rotateZ(d * 0.8),
            surface,
            x + (d > 0 ? 0.23 : -0.42),
            d > 0 ? 5.04 : 4.85,
            z + 0.26,
          );
        const n = row / stampedeCheckpointInterval;
        for (let i = 0; i < n; i++)
          box(x + (i - (n - 1) / 2) * 0.46, 6.65, z, 0.3, 0.3, 0.3, energy);
      }
    }
    for (let z = -23; z > start + 9; z -= 9) {
      const x = s * (map === "fuga" ? 24.56 : map === "senda" ? 12.56 : 6.5);
      if (map === "vuelo") continue;
      if (
        map === "fuga" &&
        Math.abs(-22.5 - z - Math.round((-22.5 - z) / 30) * 30) < 3
      )
        continue;
      // Bolardos de luz.
      disc(x, 1.6, z, 0.12, 3, structure, 0.2);
      if (!lite) box(x, 3.3, z, 0.34, 0.55, 0.34, metal);
      box(x, 3.65, z, 0.24, 0.18, 0.24, energy);
    }
  }
  for (const { from, to, z } of turns) {
    const sign = Math.sign(to - from);
    for (const side of [-1, 1]) {
      box(
        (from + to) / 2 + side * 5 * sign,
        1.56,
        z + side * 4.9,
        Math.abs(to - from),
        1,
        0.18,
        structure,
      );
      box(to + side * 4.88, 2.025, z - 19, 0.2, 0.055, 28, energy);
    }
    for (let x = from; Math.abs(x - to) > 3; x += sign * 3) {
      for (const d of [-1, 1])
        box(x, 2.04, z + d * 0.46, 1.56, 0.055, 0.34, surface, sign * d * 0.7);
    }
    for (const dz of [0, 3, 18, 21, 29])
      for (const d of [-1, 1])
        box(to + d * 0.46, 2.04, z - dz, 1.56, 0.05, 0.34, surface, -d * 0.7);
    if (map === "fuga") {
      for (const side of [-1, 1]) {
        const x = (from + to) / 2 + side * 5 * sign;
        const length = Math.abs(to - from);
        box(x, 2.3, z + side * 5.14, length, 0.33, 0.38, metal);
        box(x, 2.49, z + side * 5.14, length, 0.07, 0.2, energy);
        for (let j = 0; j < length; j += lite ? 6 : 3)
          box(
            x + j - length / 2 + 0.5,
            1.84,
            z + side * 5.14,
            0.36,
            1.35,
            0.48,
            structure,
          );
      }
      box(from, 3.36, z - 5.1, 5.6, 2.73, 0.54, metal);
      for (let j = -2; j <= 2 && !lite; j++)
        box(from + j, 4.6, z - 4.8, 0.3, 0.1, 0.1, energy);
    }
    // Señal alta visible desde la recta anterior.
    box(from, 3.36, z - 4.9, 5, 2.24, 0.19, structure);
    for (const offset of [-1, 1])
      for (const d of [-1, 1])
        add(
          new BoxGeometry(1.5, 0.39, 0.13).rotateZ(-sign * d * 0.66),
          energy,
          from + offset,
          3.36 + d * 0.43,
          z - 4.72,
        );
    for (const side of [-1, 1])
      box(from + side * 2, 2.25, z - 4.9, 0.2, 1, 0.19, metal);
    // Franjas que marcan la zona barrida por los obstáculos.
    for (const dz of [12, 25]) {
      box(to, 2.012, z - dz, 10, 0.012, 1.5, structure);
      for (const d of [-1, 1])
        box(to, 2.024, z - dz + d * 0.68, 10, 0.014, 0.12, obstacle);
    }
  }
  return [...parts.values()].map((batch) => mergeGeometries(batch));
}
// Trampas: geometrías fundidas, con la forma y medidas de su colisión.
const side = (r: number, h: number, sides = 16) =>
  tube(r, h, sides).rotateZ(Math.PI / 2);
/** Barrera y prisma: caja exacta de la colisión con bisel corto. */
function block(length: number, height: number, depth: number, lite: boolean) {
  const front = depth / 2,
    stripes = Math.floor((length - 1.2) / 0.48);
  return mergeGeometries([
    part(slab(length, height, depth, 0.09), obstacle),
    ...[-1, 1].flatMap((s) => [
      part(
        slab(0.34, height + 0.02, depth + 0.02, 0.07),
        structure,
        s * (length / 2 - 0.17),
      ),
      ...(lite
        ? []
        : [
            part(
              slab(0.12, height * 0.45, 0.04, 0.015),
              energy,
              s * (length / 2 - 0.17),
              0,
              front + 0.01,
            ),
          ]),
    ]),
    // Franjas de aviso al frente y placa superior.
    part(
      new BoxGeometry(length - 1, height * 0.5, 0.04),
      structure,
      0,
      0,
      front + 0.005,
    ),
    ...Array.from({ length: stripes + 1 }, (_, i) =>
      part(
        new BoxGeometry(0.17, height * 0.42, 0.04).rotateZ(-0.6),
        warning,
        (i - stripes / 2) * 0.48,
        0,
        front + 0.025,
      ),
    ),
    ...(lite
      ? []
      : [
          part(
            slab(length - 0.9, 0.05, depth - 0.3, 0.02),
            metal,
            0,
            height / 2,
          ),
        ]),
  ]);
}
// Contrapeso y martillo llenan la caja de 1.8 × 1.42 × 1.1.
const studs = (x: number, y: number) =>
  [-1, 1].flatMap((sx) =>
    [-1, 1].map((sy) =>
      part(
        tube(0.07, 0.06, 6).rotateX(Math.PI / 2),
        metal,
        sx * x,
        sy * y,
        0.54,
      ),
    ),
  );
const shapes = byQuality((lite) => {
  const sides = lite ? 8 : 12;
  const bodies: Record<Hazard["kind"], BufferGeometry> = {
    rotor: mergeGeometries([
      part(
        new CapsuleGeometry(0.25, 8.1, lite ? 2 : 3, lite ? 8 : 10).rotateZ(
          Math.PI / 2,
        ),
        obstacle,
      ),
      ...(lite ? [-3.9, 3.9] : [-3.9, -2.1, 2.1, 3.9]).map((x) =>
        part(side(0.262, 0.2, 10), structure, x),
      ),
      // Collar de giro y mordazas: la articulación visible.
      part(tube(0.42, 0.56, sides), metal),
      ...(lite ? [] : bolts(0.3, 0.3, 6, structure)),
      ...[-1, 1].map((s) => part(slab(0.34, 0.56, 0.56), structure, s * 0.55)),
    ]),
    // Cilindro industrial a lo largo de X: radio 0.5 y 6 m, como su colisión.
    roller: mergeGeometries([
      part(side(0.45, 5.6, sides), metal),
      ...Array.from({ length: lite ? 4 : 8 }, (_, i) =>
        part(
          new BoxGeometry(5.2, 0.09, 0.16)
            .translate(0, 0.45, 0)
            .rotateX((i * Math.PI * 2) / (lite ? 4 : 8)),
          structure,
        ),
      ),
      ...[-1, 1].flatMap((s) => [
        part(side(0.5, 0.24, sides), obstacle, s * 2.82),
        part(side(0.3, 0.1, sides), structure, s * 2.95),
        part(side(0.11, 0.02, 8), energy, s * 3.0),
        ...(lite
          ? []
          : [
              part(side(0.5, 0.12), structure, s * 1),
              ...[0, 1, 2, 3].map((i) =>
                part(
                  new BoxGeometry(0.08, 0.09, 0.09)
                    .translate(0, 0.37, 0)
                    .rotateX((i * Math.PI) / 2),
                  metal,
                  s * 2.94,
                ),
              ),
            ]),
      ]),
    ]),
    pendulum: mergeGeometries([
      part(slab(1.8, 1.42, 1.04, 0.22), obstacle),
      ...[-0.34, 0.34].map((y) =>
        part(slab(1.82, 0.14, 1.08, 0.04), structure, 0, y),
      ),
      part(tube(0.3, 0.08, sides).rotateX(Math.PI / 2), structure, 0, 0, 0.51),
      part(tube(0.17, 0.1, sides).rotateX(Math.PI / 2), energy, 0, 0, 0.52),
      ...(lite ? [] : studs(0.66, 0.54)),
    ]),
    hammer: mergeGeometries([
      part(slab(1.3, 1.16, 0.94, 0.2), structure),
      ...[-1, 1].flatMap((s) => [
        part(slab(0.4, 1.42, 1.1, 0.12), obstacle, s * 0.7),
        part(slab(0.1, 1.2, 1.08, 0.03), metal, s * 0.44),
      ]),
      part(slab(0.6, 0.2, 0.06, 0.02), warning, 0, 0, 0.48),
      ...(lite ? [] : studs(0.7, 0.54)),
    ]),
    gate: block(3.6, 1.12, 1, lite),
    piston: block(6, 1.1, 1, lite).rotateY(Math.PI / 2),
  };
  // Ranura del pistón y raíles del cilindro y la barrera: fijos en el suelo.
  const floors: Partial<Record<Hazard["kind"], BufferGeometry>> = {
    rotor: mergeGeometries([
      part(tube(1.65, 0.05, lite ? 16 : 24, 1.7), structure, 0, 0.005),
      part(
        new TorusGeometry(1.45, 0.07, 4, lite ? 16 : 24).rotateX(Math.PI / 2),
        obstacle,
        0,
        0.03,
      ),
      part(tube(0.52, 0.14, sides, 0.62), metal, 0, 0.09),
      ...(lite ? [] : bolts(0.47, 0.18, 8, structure)),
      part(tube(0.3, 0.3, sides, 0.36), structure, 0, 0.17),
      part(tube(0.24, 0.2, 10), structure, 0, 0.84),
      part(tube(0.12, 0.09, 8), energy, 0, 0.98),
    ]),
    piston: mergeGeometries(
      [-1, 1].flatMap((s) => [
        part(new BoxGeometry(0.18, 0.04, 6.4), structure, s * 0.62),
        part(new BoxGeometry(1.42, 0.04, 0.18), structure, 0, 0, s * 3.11),
      ]),
    ),
    roller: mergeGeometries(
      [-1, 1].map((s) =>
        part(new BoxGeometry(3.6, 0.04, 0.22), structure, 0, 0, s * 2.8),
      ),
    ),
    gate: mergeGeometries([
      part(new BoxGeometry(10.2, 0.04, 0.34), structure),
      ...[-1, 1].map((s) =>
        part(new BoxGeometry(0.22, 0.14, 0.5), metal, s * 5.05, 0.04),
      ),
    ]),
  };
  // Pórtico del péndulo, relativo al eje de giro.
  const frame = mergeGeometries([
    part(slab(11, 0.44, 0.52), structure),
    ...[-5.35, 5.35].flatMap((x) => [
      part(slab(0.44, 5, 0.52), structure, x, -2.32),
      part(slab(0.7, 0.3, 0.8), metal, x, -4.65),
      ...(lite ? [] : [part(new BoxGeometry(0.1, 3.4, 0.54), energy, x, -2.2)]),
    ]),
    ...(lite ? [] : [part(new BoxGeometry(10, 0.08, 0.54), energy, 0, -0.2)]),
    part(tube(0.44, 0.76, sides).rotateX(Math.PI / 2), metal),
    part(tube(0.18, 0.86, 8).rotateX(Math.PI / 2), structure),
  ]);
  const rod = mergeGeometries([
    part(tube(0.13, 3.3, lite ? 6 : 8), metal, 0, -1.65),
    part(tube(0.21, 0.7, lite ? 6 : 8), structure, 0, -0.55),
    part(slab(0.46, 0.36, 0.4), structure, 0, -3.22),
    part(tube(0.11, 0.5, 8).rotateX(Math.PI / 2), energy, 0, -3.22),
  ]);
  return { bodies, floors, frame, rod };
});

function Trap({ h, tick }: { h: Hazard; tick: () => number }) {
  const root = useRef<Group>(null);
  const roll = useRef<Group>(null);
  const lite = useLite(),
    { bodies } = shapes(lite);
  useFrame(() => {
    const now = tick(),
      { x, y, z, yaw } = pose(h, now);
    root.current!.position.set(x, y, z);
    root.current!.rotation.y = yaw;
    // El giro del cilindro es solo adorno.
    if (roll.current && !lite) roll.current.rotation.x = now / 18;
  });
  const mesh = (
    <mesh
      geometry={bodies[h.kind]}
      material={matte}
      castShadow={!lite}
      dispose={null}
    />
  );
  return (
    <>
      <group ref={root}>
        {h.kind === "roller" ? (
          <group rotation-y={Math.PI / 2}>
            <group ref={roll}>{mesh}</group>
          </group>
        ) : (
          mesh
        )}
      </group>
      {(h.kind === "pendulum" || h.kind === "hammer") && (
        <Swing h={h} tick={tick} />
      )}
    </>
  );
}
export function Festival({ map, tick }: { map: MapId; tick: () => number }) {
  const lite = useLite();
  const mesh = useMemo(() => build(map, lite), [map, lite]);
  const traps = useMemo(() => hazards(map), [map]);
  // Ranuras y raíles de las trampas: no se mueven, una sola malla.
  const rails = useMemo(() => {
    const { floors } = shapes(lite);
    const placed = traps.flatMap(
      (h) => floors[h.kind]?.clone().translate(h.x, 2.02, h.z) ?? [],
    );
    const merged = placed.length ? mergeGeometries(placed) : null;
    placed.forEach((g) => g.dispose());
    return merged;
  }, [traps, lite]);
  useEffect(() => () => rails?.dispose(), [rails]);
  useEffect(() => () => mesh.forEach((g) => g.dispose()), [mesh]);
  return (
    <>
      {mesh.map((g, i) => (
        <mesh key={i} geometry={g} material={matte} receiveShadow />
      ))}
      {rails && <mesh geometry={rails} material={matte} />}
      {traps.map((h, i) => (
        <Trap key={i} h={h} tick={tick} />
      ))}
    </>
  );
}
function Swing({ h, tick }: { h: Hazard; tick: () => number }) {
  const arm = useRef<Group>(null);
  const lite = useLite(),
    { frame, rod } = shapes(lite);
  useFrame(() => {
    arm.current!.rotation.z = Math.asin((pose(h, tick()).x - h.x) / 4);
  });
  return (
    <group position={[h.x, 6.71, h.z]}>
      <mesh
        geometry={frame}
        material={matte}
        castShadow={!lite}
        dispose={null}
      />
      <group ref={arm}>
        <mesh
          geometry={rod}
          material={matte}
          castShadow={!lite}
          dispose={null}
        />
      </group>
    </group>
  );
}
