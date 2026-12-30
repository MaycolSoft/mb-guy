import { Strips } from "./Strips.js";
import { StampedeToys } from "./Stampede.js";
import { EstampidaFx } from "./EstampidaFx.js";
import {
  Solid,
  type Piece,
  Gateway,
  FinishStage,
  Mystery,
} from "./Foam.js";
import { Festival } from "./Festival.js";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  Color,
  Euler,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type Group,
  type InstancedMesh,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TrackCourse } from "./TrackCourse.js";
import { surface, deck, placed } from "./Surfaces.js";
import { useLite } from "./GameScene.js";
import { theme } from "./themes/index.js";
import {
  layouts,
  circuits,
  type MapId,
  barrierX,
  type Triple,
} from "shared/catalog";

const { structure, platform, energy, safe, obstacle, warning } = theme.colors,
  white = theme.colors.surface;
type Block = (typeof layouts.fuga)[number];
type CourseProps = {
  mapId: MapId;
  tick: () => number;
  drop: (id: string) => number | undefined;
};
// --- Cajas instanciadas: cubiertas, soportes y señales sobre el suelo.
type Item = { matrix: Matrix4; color: string };
const unit = new BoxGeometry(1, 1, 1);
const matte = new MeshStandardMaterial({ roughness: 0.8 });
const lit = new MeshStandardMaterial({
  roughness: 0.6,
  emissive: energy,
  emissiveIntensity: 0.35,
});
/** Caja en coordenadas de un bloque (o del mundo si no se da base). */
function item(
  at: Triple,
  size: Triple,
  color: string,
  base?: Matrix4,
  yaw = 0,
): Item {
  const matrix = new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(0, yaw, 0)),
    new Vector3(...size),
  );
  if (base) matrix.premultiply(base);
  return { matrix, color };
}
function Boxes({
  items,
  material = matte,
  visible = true,
}: {
  items: Item[];
  material?: MeshStandardMaterial;
  visible?: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const color = new Color();
    items.forEach((it, i) => {
      mesh.setMatrixAt(i, it.matrix);
      mesh.setColorAt(i, color.set(it.color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[unit, material, items.length]}
      visible={visible}
      receiveShadow
    />
  );
}

const isDeck = (b: Block) =>
  b.id !== "goal" && b.id !== "moving" && !b.id.startsWith("tile");
function deckColor(id: string) {
  if (id.startsWith("run") || id === "sweep") return "#8AA3CE";
  if (id === "ramp") return "#6E9CC9";
  return platform;
}
// Todas las cubiertas comparten malla: el tinte va en los vértices.
const tracks = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.82,
});
function Decks() {
  const geometry = useMemo(() => {
    const parts = layouts.fuga
      .filter(isDeck)
      .map((b) => deck(b, deckColor(b.id)));
    const merged = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    tracks.map = surface("track");
    return merged;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={tracks} receiveShadow />;
}

/** Bordes, faldones y estructura bajo cada plataforma, y señales pintadas. */
function dressing() {
  const trim: Item[] = [],
    frame: Item[] = [],
    detail: Item[] = [],
    signs: Item[] = [],
    extra: Item[] = [];
  for (const b of layouts.fuga.filter(isDeck)) {
    const [w, h, d] = b.size;
    const base = placed(b);
    const top = h / 2 + 0.006;
    for (const s of [-1, 1]) {
      // Filo luminoso y canto claro, dentro de la huella.
      trim.push(
        item([s * (w / 2 - 0.13), top, 0], [0.12, 0.012, d], energy, base),
      );
      frame.push(
        item(
          [s * (w / 2 - 0.02), h / 2 - 0.11, 0],
          [0.08, 0.2, d],
          white,
          base,
        ),
        item(
          [s * (w / 2 - 0.01), -h / 2 + 0.16, 0],
          [0.06, 0.32, d],
          structure,
          base,
        ),
      );
    }
    frame.push(
      item([0, -h / 2 - 0.3, 0], [w * 0.5, 0.6, d * 0.82], structure, base),
    );
    const ribs = Math.max(1, Math.floor(d / 4.5));
    for (let i = 0; i < ribs; i++) {
      const z = ((i + 0.5) / ribs - 0.5) * d;
      detail.push(
        item([0, -h / 2 - 0.14, z], [w * 0.92, 0.24, 0.4], structure, base),
      );
      for (const s of [-1, 1])
        detail.push(
          item(
            [s * w * 0.36, -h / 2 - 0.45, z],
            [0.3, 0.5, 0.3],
            platform,
            base,
          ),
          item(
            [s * w * 0.36, -h / 2 - 0.73, z],
            [0.42, 0.07, 0.42],
            energy,
            base,
          ),
        );
    }
    // Junta transversal en las cubiertas largas.
    for (let z = -d / 2 + 5; z < d / 2 - 2; z += 5)
      extra.push(
        item([0, top - 0.002, z], [w - 0.5, 0.008, 0.07], structure, base),
      );
  }
  // Línea de salida.
  signs.push(
    item([0, 0.008, -3], [10, 0.016, 0.34], structure),
    item([0, 0.012, -3], [10, 0.014, 0.14], white),
  );
  const chevron = (
    list: Item[],
    at: Triple,
    color: string,
    pitch = 0,
    yaw = 0,
  ) => {
    const base = new Matrix4()
      .makeRotationFromEuler(new Euler(pitch, yaw, 0, "YXZ"))
      .setPosition(...at);
    for (const d of [-1, 1])
      list.push(
        item([d * 0.46, 0, 0], [1.2, 0.015, 0.24], color, base, -d * 0.55),
      );
  };
  [-6, -14, -21].forEach((z, i) => {
    const y = i === 0 ? 0.025 : i === 1 ? 1.025 : 2.025,
      pitch = i === 1 ? Math.atan(0.25) : 0;
    chevron(signs, [0, y, z], white, pitch);
    chevron(extra, [0, y - Math.tan(pitch) * 0.55, z + 0.55], energy, pitch);
  });
  // Cada curva: banda de control al entrar y flechas hacia el lado del giro.
  for (const { from, to, z } of circuits.fuga.turns) {
    signs.push(
      item([from, 2.008, z + 4.5], [9.4, 0.014, 0.36], safe),
      item([from, 2.012, z + 4.5], [9.4, 0.014, 0.08], white),
    );
    const way = Math.sign(to - from);
    for (let i = 0; i < 3; i++)
      chevron(
        signs,
        [from + way * (1.5 + i * 1.4), 2.012, z],
        i === 2 ? energy : white,
        0,
        (-way * Math.PI) / 2,
      );
  }
  return { trim, frame, detail, signs, extra };
}
function Dressing() {
  const lite = useLite();
  const parts = useMemo(dressing, []);
  return (
    <>
      <Boxes items={parts.trim} material={lit} />
      <Boxes items={parts.signs} />
      <Boxes items={parts.frame} />
      <Boxes items={parts.detail} visible={!lite} />
      <Boxes items={parts.extra} visible={!lite} />
    </>
  );
}

type Box = Pick<Block, "size" | "center" | "rotation">;
/** Mecanismo industrial: carcasa oscura y caras de aviso, sin salir de la caja. */
function machine(b: Box, lite: boolean) {
  const [w, h, d] = b.size,
    base = new Matrix4().makeRotationX(b.rotation).setPosition(...b.center);
  const pieces: Piece[] = [
    { size: b.size, tint: structure, radius: 0.07, base },
    {
      size: [w - 0.6, 0.03, d * 0.5],
      at: [0, h / 2, 0],
      tint: obstacle,
      radius: 0.01,
      base,
    },
  ];
  const faces = [-1, 1].map((s) => {
    // Cabezales del mecanismo.
    pieces.push({
      size: [0.2, h + 0.02, d + 0.02],
      at: [s * (w / 2 - 0.1), 0, 0],
      tint: platform,
      base,
    });
    if (!lite)
      pieces.push({
        size: [0.06, h * 0.55, 0.02],
        at: [s * (w / 2 - 0.1), 0, d / 2 + 0.012],
        tint: energy,
        glow: true,
        base,
      });
    const face = new PlaneGeometry(w - 0.5, h * 0.64),
      uv = face.attributes.uv!,
      repeats = Math.max(1, Math.round((w - 0.5) / (h * 0.8)));
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * repeats);
    return face
      .rotateY(s < 0 ? Math.PI : 0)
      .translate(0, 0, s * (d / 2 + 0.006))
      .applyMatrix4(base);
  });
  return { pieces, faces };
}
const hazard = new MeshStandardMaterial({ roughness: 0.75 });
function Machines({ blocks }: { blocks: Box[] }) {
  const lite = useLite();
  const { pieces, faces } = useMemo(() => {
    const parts = blocks.map((b) => machine(b, lite));
    const flat = parts.flatMap((p) => p.faces);
    const faces = flat.length ? mergeGeometries(flat) : null;
    flat.forEach((g) => g.dispose());
    return { pieces: parts.flatMap((p) => p.pieces), faces };
  }, [blocks, lite]);
  useEffect(() => () => faces?.dispose(), [faces]);
  hazard.map = surface("hazard");
  return (
    <>
      <Solid pieces={pieces} />
      {faces && <mesh geometry={faces} material={hazard} />}
    </>
  );
}
/** Barrera móvil sobre su riel empotrado en el suelo. */
function Slider({ b, tick }: { b: Block; tick: () => number }) {
  const body = useRef<Group>(null);
  useFrame(() => {
    body.current!.position.x = barrierX(tick());
  });
  const { rail, blocks } = useMemo(() => {
    const floor = -b.size[1] / 2;
    return {
      rail: [
        {
          size: [8.4, 0.024, 0.5],
          at: [0, floor + 0.012, 0],
          tint: structure,
          radius: 0.01,
        },
        ...[-1, 1].map((s) => ({
          size: [0.24, 0.05, 0.9],
          at: [s * 4.25, floor + 0.025, 0],
          tint: warning,
          radius: 0.01,
        })),
      ] as Piece[],
      blocks: [{ size: b.size, center: [0, 0, 0], rotation: 0 }] as Box[],
    };
  }, [b]);
  return (
    <group position={b.center} rotation-x={b.rotation}>
      <Solid pieces={rail} />
      <group ref={body}>
        <Machines blocks={blocks} />
      </group>
    </group>
  );
}
export function Course({ tick, mapId, drop }: CourseProps) {
  const goal = layouts[mapId].find((b) => b.id === "goal")!;
  const [x, y, z] = goal.center;
  const width = goal.size[0];
  // El bloque de meta flota: su centro queda 3 m sobre la cubierta.
  const top = y - 3;
  return (
    <>
      {mapId === "fuga" ? (
        <>
          <Festival tick={tick} />
          <Gateway finish z={z} />
          <Gateway z={-6} />
          <FinishStage z={z} />
          <Strips tick={tick} />
          <StampedeToys tick={tick} />
          <EstampidaFx />
          <Mystery tick={tick} drop={drop} />
          <Decks />
          {layouts.fuga
            .filter((b) => b.id === "moving")
            .map((b) => (
              <Slider key={b.id} b={b} tick={tick} />
            ))}
          <Dressing />
        </>
      ) : (
        <>
          <Gateway finish x={x} y={top} z={z} width={width} />
          <Gateway z={-6} />
          <TrackCourse key={mapId} mapId={mapId} tick={tick} drop={drop} />
        </>
      )}
      <group position={[x, top, z]} scale-x={width / 10}>
        <FinishLine />
      </group>
    </>
  );
}

/** Damero de 10 m centrado en el grupo; se escala al ancho real de la meta. */
function FinishLine() {
  const tiles = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = tiles.current!;
    const matrix = new Matrix4();
    const color = new Color();
    for (let i = 0; i < 40; i++) {
      const row = Math.floor(i / 20);
      mesh.setMatrixAt(
        i,
        matrix.makeTranslation(
          -4.75 + (i % 20) * 0.5,
          0.01,
          -0.25 + row * 0.5,
        ),
      );
      mesh.setColorAt(i, color.set((i + row) % 2 ? white : structure));
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={tiles} args={[undefined, undefined, 40]}>
      <boxGeometry args={[0.5, 0.02, 0.5]} />
      <meshStandardMaterial roughness={0.8} />
    </instancedMesh>
  );
}
