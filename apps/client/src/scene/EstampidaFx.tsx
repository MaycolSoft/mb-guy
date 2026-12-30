import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  CylinderGeometry,
  Euler,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  OctahedronGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type Group,
  type InstancedMesh,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { circuits, hazards } from "shared/catalog";
import { useLite } from "./GameScene.js";
import { theme } from "./themes/index.js";

// Adornos de Estampida sin colisión. Cada familia es una sola llamada de dibujo.
// La cámara apenas ve por encima de sí misma: todo queda por debajo de y = 6.
type Item = {
  p: [number, number, number];
  s?: [number, number, number];
  r?: [number, number, number];
  c: string;
};
const { colors, distant } = theme;

const matrix = new Matrix4(),
  turn = new Quaternion(),
  euler = new Euler(),
  at = new Vector3(),
  size = new Vector3(),
  paint = new Color();
function place(
  mesh: InstancedMesh,
  i: number,
  x: number,
  y: number,
  z: number,
  [rx, ry, rz]: [number, number, number] = [0, 0, 0],
  [sx, sy, sz]: [number, number, number] = [1, 1, 1],
) {
  turn.setFromEuler(euler.set(rx, ry, rz));
  mesh.setMatrixAt(
    i,
    matrix.compose(at.set(x, y, z), turn, size.set(sx, sy, sz)),
  );
}

function design() {
  const { start, turns, finish } = circuits.fuga;
  const pylons: Item[] = [],
    beacons: Item[] = [],
    lights: Item[] = [],
    stripes: Item[] = [],
    signs: Item[] = [],
    marks: Item[] = [];
  const pylon = (x: number, z: number, height = 1) => {
    pylons.push({ p: [x, 1.9, z], s: [1, height, 1], c: "#ffffff" });
    lights.push({
      p: [x, 1.9 + 2.75 * height, z],
      s: [1.6, 2.2, 1.6],
      c: colors.energy,
    });
  };

  // Tablero: balizas flotantes y mástiles de luz fuera de la pista.
  for (let i = 0; -9 - i * 14 > start; i++) {
    const z = -9 - i * 14,
      side = i % 2 ? -1 : 1;
    beacons.push({ p: [side * 30.5, 3, z], c: "#ffffff" });
    for (const dz of [-3.5, 3.5]) pylon(side * 27.6, z + dz);
  }
  // Rectas tras las curvas.
  turns.forEach((t) => {
    for (const side of [-1, 1]) {
      for (let j = 0; j < 4; j++) pylon(t.to + side * 8, t.z - 9 - j * 7, 0.7);
      beacons.push({ p: [t.to + side * 11.5, 2.4, t.z - 19], c: "#ffffff" });
      for (let j = 0; j < 18; j++)
        lights.push({
          p: [t.to + side * 5.16, 2.02, t.z - 6 - j * 1.55],
          c: colors.energy,
        });
    }
  });
  for (const side of [-1, 1])
    for (let z = -22; z > start + 1; z -= 3)
      lights.push({ p: [side * 24.14, 2.02, z], c: colors.energy });

  // Peligro: franjas en el suelo antes de cada trampa y señales fuera de la pista.
  const sign = (x: number, z: number) => {
    pylons.push({ p: [x, 2.1, z], s: [0.6, 0.45, 0.6], c: "#ffffff" });
    signs.push({ p: [x, 3.35, z], r: [Math.PI / 2, 0, 0], c: colors.warning });
    const c = colors.structure;
    marks.push({ p: [x, 3.55, z + 0.14], s: [0.17, 0.46, 0.06], c });
    marks.push({ p: [x, 3.13, z + 0.14], s: [0.17, 0.17, 0.06], c });
  };
  for (const h of hazards("fuga")) {
    const corner = turns.find((t) => Math.abs(t.z - h.z) < 1);
    const tint = (j: number) => (j % 2 ? colors.structure : colors.warning);
    if (corner) {
      // En la curva se avanza de lado: la franja cruza el ancho del bloque.
      const way = Math.sign(corner.to - corner.from);
      for (let j = 0; j < 12; j++)
        stripes.push({
          p: [h.x - way * 2.1, 2.055, h.z - 4.4 + j * 0.8],
          s: [0.55, 0.04, 0.8],
          c: tint(j),
        });
      sign(h.x, h.z + 5.6);
    } else {
      for (let j = 0; j < 12; j++)
        stripes.push({
          p: [h.x - 4.4 + j * 0.8, 2.03, h.z + 2.2],
          s: [0.8, 0.04, 0.55],
          c: tint(j),
        });
      for (const side of [-1, 1]) sign(h.x + side * 6.3, h.z + 3);
    }
  }

  // Meta: torres que enmarcan el portal de energía.
  for (const side of [-1, 1]) {
    pylon(side * 9.6, finish + 1, 1.7);
    pylon(side * 25.5, finish + 6);
    pylon(side * 12, finish - 3, 1.3);
  }

  return { pylons, beacons, lights, stripes, signs, marks };
}

/** Pinta una geometría entera y la deja lista para fundir. */
function tinted(g: BufferGeometry, color: string) {
  const flat = g.index ? g.toNonIndexed() : g,
    rgb = new Color(color),
    data = new Float32Array(flat.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) rgb.toArray(data, i);
  if (flat !== g) g.dispose();
  return flat.setAttribute("color", new Float32BufferAttribute(data, 3));
}
function fuse(parts: BufferGeometry[]) {
  const result = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return result;
}

// Mástil flotante: punta inferior, fuste y dos collares.
const pylon = fuse([
  tinted(
    new CylinderGeometry(0.22, 0.02, 0.7, 6).translate(0, -2.35, 0),
    colors.structure,
  ),
  tinted(
    new CylinderGeometry(0.13, 0.22, 4.4, 6).translate(0, 0.2, 0),
    distant.trim,
  ),
  tinted(
    new CylinderGeometry(0.28, 0.28, 0.3, 6).translate(0, -1.9, 0),
    colors.platform,
  ),
  tinted(
    new CylinderGeometry(0.2, 0.15, 0.22, 6).translate(0, 2.4, 0),
    colors.structure,
  ),
]);
// Baliza: rombo azul con un aro claro.
const beacon = fuse([
  tinted(new OctahedronGeometry(0.85).scale(1, 1.5, 1), colors.platform),
  tinted(
    new TorusGeometry(1.25, 0.1, 4, 16).rotateX(Math.PI / 2),
    distant.trim,
  ),
  tinted(
    new CylinderGeometry(0.62, 0.62, 0.16, 4).rotateY(Math.PI / 4),
    colors.energy,
  ),
]);
// Portal de meta: aro claro con segmentos cian.
const portal = fuse([
  tinted(new TorusGeometry(6.5, 0.22, 6, 48), distant.trim),
  ...[0, 1, 2, 3].map((i) =>
    tinted(
      new TorusGeometry(5.85, 0.14, 4, 10, Math.PI / 3).rotateZ(
        (i * Math.PI) / 2,
      ),
      colors.energy,
    ),
  ),
]);
const gem = new OctahedronGeometry(0.14);

function Batch({
  items,
  into,
  children,
}: {
  items: Item[];
  into?: (mesh: InstancedMesh) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current!;
    items.forEach(({ p, r, s, c }, i) => {
      place(mesh, i, ...p, r, s);
      mesh.setColorAt(i, paint.set(c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    mesh.computeBoundingSphere();
    into?.(mesh);
  }, [items]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]}>
      {children}
    </instancedMesh>
  );
}

export function EstampidaFx() {
  const lite = useLite();
  const kit = useMemo(design, []);
  const { finish } = circuits.fuga;
  const beacons = useRef<InstancedMesh>(null!),
    lights = useRef<InstancedMesh>(null!),
    signs = useRef<InstancedMesh>(null!),
    halo = useRef<Group>(null!);
  const beat = useRef(-1);
  useFrame(({ camera, clock }) => {
    const now = clock.elapsedTime;
    halo.current.visible = camera.position.z < finish + 90;
    if (!lite) {
      halo.current.rotation.z = now * 0.12;
      kit.beacons.forEach(({ p: [x, y, z] }, i) =>
        place(beacons.current, i, x, y + Math.sin(now * 0.9 + i) * 0.25, z, [
          0,
          now * 0.25 + i,
          0,
        ]),
      );
      beacons.current.instanceMatrix.needsUpdate = true;
    }

    // Las señales avisan también en modo ligero.
    const next = Math.floor(now * 4);
    if (next === beat.current) return;
    beat.current = next;
    kit.signs.forEach((_, i) =>
      signs.current.setColorAt(
        i,
        paint.set(next % 4 < 2 ? colors.warning : colors.obstacle),
      ),
    );
    signs.current.instanceColor!.needsUpdate = true;
    if (lite) return;
    // Un pulso claro recorre las luces.
    kit.lights.forEach(({ c }, i) =>
      lights.current.setColorAt(i, paint.set((i + next) % 6 ? c : "#ffffff")),
    );
    lights.current.instanceColor!.needsUpdate = true;
  });
  return (
    <>
      <Batch items={kit.pylons}>
        <primitive object={pylon} attach="geometry" />
        <meshLambertMaterial vertexColors flatShading />
      </Batch>
      <Batch items={kit.beacons} into={(m) => (beacons.current = m)}>
        <primitive object={beacon} attach="geometry" />
        <meshLambertMaterial vertexColors flatShading />
      </Batch>
      <Batch items={kit.lights} into={(m) => (lights.current = m)}>
        <primitive object={gem} attach="geometry" />
        <meshBasicMaterial toneMapped={false} />
      </Batch>
      <Batch items={kit.stripes}>
        <boxGeometry />
        <meshBasicMaterial toneMapped={false} />
      </Batch>
      <Batch items={kit.signs} into={(m) => (signs.current = m)}>
        <cylinderGeometry args={[0.8, 0.8, 0.14, 3, 1, false, Math.PI]} />
        <meshBasicMaterial toneMapped={false} />
      </Batch>
      <Batch items={kit.marks}>
        <boxGeometry />
        <meshBasicMaterial />
      </Batch>
      <group ref={halo} position={[0, 3.4, finish - 8.2]}>
        <mesh geometry={portal}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}
