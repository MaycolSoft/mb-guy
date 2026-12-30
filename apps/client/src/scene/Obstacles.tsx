import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  type Group,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { obstacleAt, type Obstacle } from "shared/catalog";
import { matte, metal, part, slab, tube } from "./Stampede.js";
import { useLite } from "./GameScene.js";
import { theme } from "./themes/index.js";

const { structure, surface: white, warning, energy } = theme.colors;

const box = (
  w: number,
  h: number,
  d: number,
  color: string,
  x = 0,
  y = 0,
  z = 0,
  roll = 0,
) => part(new BoxGeometry(w, h, d).rotateZ(roll), color, x, y, z);

/**
 * Cuerpo de cada trampa con la forma y medidas de su colisión (ver
 * simulation/world.ts). Los adornos solo sobresalen unos milímetros.
 */
function body({ kind, size: [w, h, d], color }: Obstacle) {
  const front = d / 2 + 0.01;
  if (kind === "rotor") {
    // Cápsula tumbada en X con anillos claros y núcleo de giro.
    const r = h / 2;
    const rings = [-0.42, -0.25, 0.25, 0.42].map((k) =>
      part(tube(r + 0.02, 0.3, 10).rotateZ(Math.PI / 2), white, k * w),
    );
    return mergeGeometries([
      part(
        new CapsuleGeometry(r, w - h, 3, 10).rotateZ(Math.PI / 2),
        color,
      ),
      ...rings,
      part(tube(r * 1.6, h + 0.08, 12), structure),
    ]);
  }
  if (kind === "roller") {
    // Rodillo tumbado a lo ancho (eje X): largo w y diámetro h.
    const r = h / 2;
    const along = (g: CylinderGeometry) => g.rotateZ(Math.PI / 2);
    return mergeGeometries([
      part(along(tube(r, w, 16)), color),
      ...Array.from({ length: 4 }, (_, i) =>
        part(
          new BoxGeometry(w - 0.5, 0.05, 0.16)
            .translate(0, r, 0)
            .rotateX((i * Math.PI) / 2),
          white,
        ),
      ),
      ...[-1, 1].map((s) =>
        part(along(tube(r + 0.02, 0.22, 16)), structure, s * (w / 2 - 0.1)),
      ),
    ]);
  }
  const parts = [part(slab(w, h, d, 0.1), color)];
  const faces = (make: (z: number) => ReturnType<typeof box>[]) =>
    parts.push(...make(front), ...make(-front));
  if (kind === "sweep") {
    // Barredora: flechas horizontales y topes oscuros.
    const n = Math.max(2, Math.floor(w / 1.1));
    faces((z) =>
      Array.from({ length: n }, (_, i) =>
        [-1, 1].map((s) =>
          box(0.16, h * 0.48, 0.02, white, ((i - (n - 1) / 2) * w) / (n + 0.5), s * h * 0.17, z, s * 0.6),
        ),
      ).flat(),
    );
    for (const s of [-1, 1])
      parts.push(box(0.24, h + 0.02, d + 0.02, structure, s * (w / 2 - 0.12)));
  } else if (kind === "gate") {
    // Compuerta: barrotes verticales entre dos travesaños.
    const n = Math.max(3, Math.floor(w / 0.65));
    faces((z) => [
      ...Array.from({ length: n }, (_, i) =>
        box(0.18, h * 0.7, 0.02, structure, (((i + 0.5) / n) - 0.5) * (w - 0.3), 0, z),
      ),
      box(w - 0.1, 0.14, 0.03, warning, 0, h * 0.4, z),
      box(w - 0.1, 0.14, 0.03, warning, 0, -h * 0.4, z),
    ]);
  } else if (kind === "lift") {
    // Elevador macizo: tablero superior pisable y flechas arriba/abajo.
    parts.push(box(w - 0.2, 0.03, d - 0.2, warning, 0, h / 2, 0));
    faces((z) =>
      [-1, 1].flatMap((col) =>
        [-1, 1].map((s) =>
          box(0.8, 0.16, 0.02, structure, col * w * 0.22 + s * 0.3, 0, z, -s * 0.7),
        ),
      ),
    );
  } else if (kind === "crusher") {
    // Prensa: franja de peligro y dientes bajo la cara inferior.
    const n = Math.max(3, Math.floor(w / 0.8));
    faces((z) =>
      Array.from({ length: n }, (_, i) =>
        box(0.26, h * 0.3, 0.02, warning, (((i + 0.5) / n) - 0.5) * (w - 0.5), -h * 0.3, z, -0.6),
      ),
    );
    parts.push(box(w + 0.02, 0.2, d + 0.02, structure, 0, h / 2 - 0.3));
    for (let i = 0; i < n; i++)
      parts.push(
        part(
          new CylinderGeometry(0.22, 0.02, 0.3, 4),
          metal,
          (((i + 0.5) / n) - 0.5) * w,
          -h / 2 - 0.1,
        ),
      );
  } else if (kind === "hammer") {
    // Martillo: dos bocas de golpeo claras.
    for (const s of [-1, 1])
      parts.push(
        box(w * 0.22, h + 0.03, d + 0.03, structure, s * w * 0.39),
        box(0.08, h * 0.8, d + 0.05, white, s * (w / 2 - 0.01)),
      );
    faces((z) => [box(w * 0.3, h * 0.25, 0.02, warning, 0, 0, z)]);
  } else {
    // Péndulo: bandas y diana.
    for (const s of [-1, 1])
      parts.push(box(w + 0.02, 0.16, d + 0.02, structure, 0, s * h * 0.3));
    faces((z) => [
      box(h * 0.34, h * 0.34, 0.02, white, 0, 0, z, Math.PI / 4),
      box(h * 0.16, h * 0.16, 0.04, structure, 0, 0, z, Math.PI / 4),
    ]);
  }
  return mergeGeometries(parts);
}

// El vaivén sube 0,16·x²: equivale a colgar de un eje a 1/(2·0,16) metros.
const arm = 3.125;
/** Brazo colgante, relativo al centro del peso. */
function rod({ kind, size: [, h] }: Obstacle) {
  const length = arm + 0.6 - h / 2;
  return mergeGeometries([
    part(
      tube(kind === "hammer" ? 0.17 : 0.09, length, 8),
      kind === "hammer" ? structure : metal,
      0,
      h / 2 + length / 2,
    ),
    part(tube(0.24, 0.3, 8).rotateX(Math.PI / 2), energy, 0, arm),
  ]);
}

function Trap({ h, tick }: { h: Obstacle; tick: () => number }) {
  const lite = useLite();
  const root = useRef<Group>(null);
  const hanger = useRef<Group>(null);
  const swing = h.kind === "pendulum" || h.kind === "hammer";
  const geometry = useMemo(() => body(h), [h]);
  const shaft = useMemo(() => (swing ? rod(h) : null), [h, swing]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => shaft?.dispose(), [shaft]);
  useFrame(() => {
    const { x, y, z, yaw } = obstacleAt(h, tick());
    root.current!.position.set(x, y, z);
    root.current!.rotation.y = yaw;
    // El giro del rodillo es solo adorno.
    if (h.kind === "roller") root.current!.rotation.x = tick() / 18;
    if (hanger.current)
      hanger.current.rotation.z = Math.atan2(x - h.x, h.y + arm - y);
  });
  return (
    <group ref={root}>
      <mesh geometry={geometry} material={matte} castShadow={!lite} />
      {shaft && (
        <group ref={hanger}>
          <mesh geometry={shaft} material={matte} />
        </group>
      )}
    </group>
  );
}

export function Obstacles({
  obstacles,
  tick,
}: {
  obstacles: Obstacle[];
  tick: () => number;
}) {
  return (
    <>
      {obstacles.map((h, i) => (
        <Trap key={i} h={h} tick={tick} />
      ))}
    </>
  );
}
