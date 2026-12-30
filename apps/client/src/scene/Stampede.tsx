import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
  type Group,
  type InstancedMesh,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  crushers,
  crusherOpen,
  ballLanes,
  ballPose,
  ballRadius,
  zaps,
  zapPhase,
  zapOn,
  zapPeriod,
  zapWarning,
  rollers,
  rollersPerLane,
  rollerRadius,
  rollerX,
  spinners,
  spinnerArm,
  spinnerAngle,
} from "shared/catalog";
import { theme } from "./themes/index.js";
import { useLite } from "./GameScene.js";

// Piezas de una familia fundidas en una geometría con color por vértice: cada
// mecanismo es una sola llamada de dibujo y todos comparten material.
const { colors } = theme;
export const metal = "#8391a8";
export const matte = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.74,
  metalness: 0.08,
});
export function part(
  g: BufferGeometry,
  color: string,
  x = 0,
  y = 0,
  z = 0,
): BufferGeometry {
  const out = g.index ? g.toNonIndexed() : g;
  const rgb = new Color(color),
    data = new Float32Array(out.attributes.position.count * 3);
  for (let i = 0; i < data.length; i += 3) rgb.toArray(data, i);
  out.setAttribute("color", new Float32BufferAttribute(data, 3));
  return out.translate(x, y, z);
}
/** Caja biselada. */
export const slab = (w: number, h: number, d: number, r = 0.08) =>
  new RoundedBoxGeometry(w, h, d, 1, r);
export const tube = (r: number, h: number, sides = 12, bottom = r) =>
  new CylinderGeometry(r, bottom, h, sides);
/** Corona de tornillos alrededor del eje Y. */
export const bolts = (r: number, y: number, n = 6, color = metal) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * Math.PI * 2) / n;
    return part(
      tube(0.055, 0.07, 6),
      color,
      Math.cos(a) * r,
      y,
      Math.sin(a) * r,
    );
  });
/** Construye cada calidad una vez: la ligera omite tornillos y detalle fino. */
export function byQuality<T>(make: (lite: boolean) => T) {
  const cache: T[] = [];
  return (lite: boolean) => (cache[+lite] ??= make(lite));
}

const w = crushers.width - 0.2,
  d = crushers.depth;
const presses = crushers.gates.flatMap((gate) =>
  crushers.columns.map((x, column) => ({ x: gate.x + x, z: gate.z, column })),
);
const rolling = rollers.length * rollersPerLane,
  ballCount = rolling + ballLanes.length;

// Bola mecánica de radio 1: dos aros cruzados que delatan el giro.
function sphere(lite: boolean) {
  const g = new SphereGeometry(1, lite ? 12 : 16, lite ? 8 : 12).toNonIndexed();
  const p = g.attributes.position,
    data = new Float32Array(p.count * 3),
    rgb = new Color();
  for (let i = 0; i < p.count; i += 3) {
    const mid = (get: (j: number) => number) =>
      (get(i) + get(i + 1) + get(i + 2)) / 3;
    const x = mid((j) => p.getX(j)),
      y = mid((j) => p.getY(j)),
      z = mid((j) => p.getZ(j));
    rgb.set(
      Math.abs(y) < 0.27
        ? colors.obstacle
        : Math.abs(x) < 0.25
          ? colors.energy
          : Math.abs(z) > 0.84
            ? metal
            : x * y > 0
              ? colors.structure
              : "#344a6c",
    );
    for (let k = 0; k < 3; k++) rgb.toArray(data, (i + k) * 3);
  }
  g.setAttribute("color", new Float32BufferAttribute(data, 3));
  return g;
}
const shapes = byQuality((lite) => ({
  // Prensa: cuerpo, zapata naranja y franjas de aviso al frente.
  head: mergeGeometries([
    part(slab(w, 1.2, d, 0.16), colors.structure),
    part(slab(w + 0.1, 0.24, d + 0.1, 0.07), colors.obstacle, 0, -0.5),
    part(slab(w - 0.5, 0.14, d - 0.5, 0.05), metal, 0, 0.62),
    part(tube(0.42, 0.22, lite ? 8 : 12), colors.obstacle, 0, 0.72),
    part(slab(w - 0.7, 0.5, 0.06, 0.02), metal, 0, 0.08, d / 2),
    ...[-0.75, -0.25, 0.25, 0.75].map((x) =>
      part(
        new BoxGeometry(0.2, 0.42, 0.05).rotateZ(-0.6),
        colors.warning,
        x,
        0.08,
        d / 2 + 0.04,
      ),
    ),
    ...(lite ? [] : [-1, 1]).flatMap((sx) =>
      [-0.25, 0.42].map((y) =>
        part(
          tube(0.07, 0.08, 6).rotateX(Math.PI / 2),
          metal,
          sx * (w / 2 - 0.18),
          y,
          d / 2,
        ),
      ),
    ),
  ]),
  // Pistón hidráulico que viaja con la prensa. Sin pórtico fijo: la cámara
  // pasa por aquí al recorrer el cruce siguiente.
  piston: mergeGeometries([
    part(tube(0.19, 2.4, lite ? 6 : 10), "#c9d3e2"),
    part(tube(0.34, 0.9, lite ? 6 : 12), metal, 0, 0.75),
    part(tube(0.4, 0.16, lite ? 6 : 12), colors.structure, 0, 1.2),
    ...(lite ? [] : [part(tube(0.38, 0.12, 12), colors.structure, 0, 0.32)]),
  ]),
  floor: new BoxGeometry(w, 0.02, d + 0.7),
  // Emisor de energía: peana, columna y bobinas.
  emitter: mergeGeometries([
    part(slab(0.62, 0.2, 0.72), colors.structure, 0, -0.4),
    part(tube(0.17, 0.95, lite ? 6 : 10, 0.24), metal, 0, 0.05),
    ...(lite ? [0.04] : [-0.14, 0.04, 0.22]).map((y) =>
      part(
        new TorusGeometry(0.25, 0.05, lite ? 4 : 6, lite ? 8 : 14).rotateX(
          Math.PI / 2,
        ),
        colors.energy,
        0,
        y,
      ),
    ),
    part(
      new SphereGeometry(0.19, lite ? 6 : 10, lite ? 4 : 8),
      colors.energy,
      0,
      0.55,
    ),
  ]),
  ball: sphere(lite),
  // Brazo del molinete (mismo volumen que antes) y su collar giratorio.
  arm: mergeGeometries([
    part(slab(spinnerArm * 2 - 0.1, 0.4, 0.4, 0.09), colors.obstacle),
    ...[-1, 1].flatMap((s) => [
      part(slab(0.36, 0.5, 0.5), colors.structure, s * (spinnerArm - 0.18)),
      part(slab(0.5, 0.48, 0.48), metal, s * 0.68),
    ]),
    part(tube(0.5, 0.62, lite ? 8 : 12), metal),
    ...(lite
      ? []
      : [
          ...[-2.4, 2.4].map((x) =>
            part(slab(0.16, 0.46, 0.46, 0.04), colors.structure, x),
          ),
          ...bolts(0.37, 0.33, 6, colors.structure),
        ]),
  ]),
  hub: mergeGeometries([
    part(tube(0.66, 0.16, lite ? 8 : 12, 0.72), colors.structure, 0, -0.37),
    ...(lite ? [] : bolts(0.58, -0.27, 8)),
    part(tube(0.38, 0.34, lite ? 8 : 12), colors.structure, 0, -0.14),
    part(tube(0.24, 0.16, 10), colors.structure, 0, 0.53),
    part(tube(0.13, 0.08, 8), colors.energy, 0, 0.65),
  ]),
  lane: new BoxGeometry(10, 0.02, 1.5),
}));
const white = new MeshStandardMaterial({ roughness: 0.7 });
const materials = {
  lane: new MeshStandardMaterial({ color: colors.structure, roughness: 0.8 }),
  strip: new MeshBasicMaterial({
    transparent: true,
    opacity: 0.75,
    toneMapped: false,
  }),
};
const unit = new BoxGeometry();
const flat = new MeshBasicMaterial({ toneMapped: false });
const dummy = new Object3D();
const tint = {
  down: new Color(colors.danger),
  open: new Color(colors.energy),
  warn: new Color(colors.warning),
  zap: new Color("#8ffcff"),
};

function put(
  mesh: InstancedMesh,
  i: number,
  x: number,
  y: number,
  z: number,
  ry = 0,
  rz = 0,
  sx = 1,
  sy = sx,
  sz = sx,
) {
  dummy.position.set(x, y, z);
  dummy.rotation.set(0, ry, rz);
  dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix();
  mesh.setMatrixAt(i, dummy.matrix);
}

export function StampedeToys({ tick }: { tick: () => number }) {
  const parts = useRef<Record<string, InstancedMesh>>({}).current;
  const lite = useLite(),
    geo = shapes(lite);
  useLayoutEffect(() => {
    const { emitters, hubs, lanes, floors } = parts;
    presses.forEach(({ x, z }, i) => put(floors, i, x, 2.025, z));
    zaps.forEach((s, i) => {
      put(emitters, i * 2, -s.half, 2.5, s.z);
      put(emitters, i * 2 + 1, s.half, 2.5, s.z);
    });
    spinners.forEach((s, i) => put(hubs, i, s.x, 2.45, s.z));
    ballLanes.forEach((z, i) => put(lanes, i, 0, 2.02, z));
    for (const mesh of [emitters, hubs, lanes, floors])
      mesh.instanceMatrix.needsUpdate = true;
  }, [parts]);
  useFrame(() => {
    const now = tick();
    const { heads, rods, floors, strips, balls, arms } = parts;
    for (let i = 0; i < presses.length; i++) {
      const { x, z, column } = presses[i],
        left = crusherOpen(column, now),
        warn = left > 0 && left <= crushers.warning;
      // Sube al abrirse; abajo mientras aturde. Tiembla antes de caer.
      const lift = left ? Math.min(1, (crushers.open - left) / 6) : 0;
      const px = x + (warn ? Math.sin(now * 2) * 0.09 : 0),
        y = 2.65 + 3 * lift;
      put(heads, i, px, y, z);
      put(rods, i, px, y + 1.7, z);
      floors.setColorAt(
        i,
        !left
          ? tint.down
          : warn && Math.floor(now / 5) % 2
            ? tint.warn
            : tint.open,
      );
    }
    for (let i = 0; i < zaps.length; i++) {
      const phase = zapPhase(i, now),
        on = phase < zapOn,
        s = zaps[i];
      const size = on || phase > zapPeriod - zapWarning ? s.half * 2 : 0;
      // Siempre en el aire y solo al avisar o descargar: nunca parece suelo.
      put(
        strips,
        i,
        0,
        on ? 2.45 : 2.9,
        s.z,
        0,
        0,
        size,
        on ? 0.55 + (lite ? 0 : 0.2 * Math.sin(now)) : 0.08,
        on ? 0.3 : 0.08,
      );
      strips.setColorAt(i, on ? tint.zap : tint.warn);
    }
    for (let lane = 0; lane < rollers.length; lane++)
      for (let k = 0; k < rollersPerLane; k++) {
        const x = rollerX(lane, k, now);
        put(
          balls,
          lane * rollersPerLane + k,
          x,
          2 + rollerRadius,
          rollers[lane],
          0,
          -x / rollerRadius,
          rollerRadius,
        );
      }
    for (let i = 0; i < ballLanes.length; i++) {
      const { x, y, z } = ballPose(i, now);
      put(balls, rolling + i, x, y, z, 0, -x / ballRadius, ballRadius);
    }
    for (let i = 0; i < spinners.length; i++)
      put(arms, i, spinners[i].x, 2.6, spinners[i].z, spinnerAngle(i, now));
    floors.instanceColor!.needsUpdate = true;
    strips.instanceColor!.needsUpdate = true;
    for (const mesh of [heads, rods, strips, balls, arms])
      mesh.instanceMatrix.needsUpdate = true;
  });
  const batch = (
    name: string,
    shape: BufferGeometry,
    material: MeshStandardMaterial | MeshBasicMaterial,
    count: number,
  ) => (
    <instancedMesh
      ref={(m) => {
        if (m) parts[name] = m;
      }}
      // La geometría va como propiedad: cambiar de calidad no recrea la malla.
      args={[undefined, undefined, count]}
      geometry={shape}
      material={material}
      frustumCulled={false}
      // La geometría y el material son del módulo: no liberarlos al salir.
      dispose={null}
    />
  );
  return (
    <>
      {batch("heads", geo.head, matte, presses.length)}
      {batch("rods", geo.piston, matte, presses.length)}
      {batch("floors", geo.floor, white, presses.length)}
      {batch("strips", unit, materials.strip, zaps.length)}
      {batch("emitters", geo.emitter, matte, zaps.length * 2)}
      {batch("balls", geo.ball, matte, ballCount)}
      {batch("arms", geo.arm, matte, spinners.length)}
      {batch("hubs", geo.hub, matte, spinners.length)}
      {batch("lanes", geo.lane, materials.lane, ballLanes.length)}
    </>
  );
}

// Tres estrellas en una sola malla compartida por todos los corredores.
const stars = mergeGeometries(
  [0, 1, 2].map((i) => {
    const a = (i * Math.PI * 2) / 3;
    return new OctahedronGeometry(0.19).translate(
      Math.cos(a) * 0.55,
      0,
      Math.sin(a) * 0.55,
    );
  }),
);
flat.color.set(colors.warning);

/** Estrellas que giran sobre un corredor aturdido. */
export function StunStars({ active }: { active: () => boolean }) {
  const root = useRef<Group>(null);
  useFrame(({ clock }) => {
    root.current!.visible = active();
    root.current!.rotation.y = clock.elapsedTime * 7;
  });
  return (
    <group ref={root} position-y={1.02} visible={false}>
      <mesh geometry={stars} material={flat} dispose={null} />
    </group>
  );
}
