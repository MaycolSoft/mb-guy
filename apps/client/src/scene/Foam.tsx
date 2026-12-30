import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  BoxGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  SRGBColorSpace,
  Matrix4,
  Color,
  Vector3,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  type InstancedMesh,
  type BufferGeometry,
  type Material,
} from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { layouts, type Triple } from "shared/catalog";
import { raceCue } from "../sound.js";
import { theme } from "./themes/index.js";
import { useLite } from "./GameScene.js";
import { mark } from "./Surfaces.js";

const { structure, platform, surface, energy, safe, warning, danger } =
  theme.colors;
/** Colores que aún usa la ceremonia del podio (ui/Podium). */
export const palette = {
  blue: "#2479ED",
  gold: "#FFD239",
  pink: "#FF3981",
  purple: "#7046E8",
  white: "#F5FAFF",
};
// Piezas estructurales mates con bisel corto. Las que se mueven juntas se funden
// en una malla por tipo de sombra y brillo, con el color en los vértices.
export type Piece = {
  size: Triple;
  tint: string;
  at?: Triple;
  radius?: number;
  glow?: boolean;
  /** Transformación del grupo que contiene la pieza. */
  base?: Matrix4;
};
const paints = new Map<string, MeshStandardMaterial>();
const solids = new Map<string, MeshStandardMaterial>();
const boxes = new Map<string, RoundedBoxGeometry>();
function material(emissive: string) {
  let paint = paints.get(emissive);
  if (!paint)
    paints.set(
      emissive,
      (paint = new MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.75,
        emissive,
        emissiveIntensity: 0.55,
      })),
    );
  return paint;
}
/** Pieza suelta, para lo que se anima por separado (podio). */
export function Foam({ size, tint, at = [0, 0, 0], radius = 0.08 }: Piece) {
  const [w, h, d] = size;
  const key = `${w},${h},${d},${radius}`;
  let geo = boxes.get(key);
  if (!geo) boxes.set(key, (geo = new RoundedBoxGeometry(w, h, d, 1, radius)));
  let paint = solids.get(tint);
  if (!paint)
    solids.set(
      tint,
      (paint = new MeshStandardMaterial({ color: tint, roughness: 0.75 })),
    );
  return (
    <mesh
      position={at}
      geometry={geo}
      material={paint}
      castShadow={h > 0.1}
      receiveShadow
    />
  );
}
function bake(pieces: Piece[]) {
  const batches = new Map<
    string,
    { cast: boolean; paint: MeshStandardMaterial; parts: BufferGeometry[] }
  >();
  const rgb = new Color();
  for (const { size, tint, at, radius = 0.08, glow, base } of pieces) {
    const [w, h, d] = size;
    const g = new RoundedBoxGeometry(w, h, d, 1, radius);
    g.deleteAttribute("uv");
    rgb.set(tint);
    const data = new Float32Array(g.attributes.position!.count * 3);
    for (let i = 0; i < data.length; i += 3) rgb.toArray(data, i);
    g.setAttribute("color", new Float32BufferAttribute(data, 3));
    if (at) g.translate(...at);
    if (base) g.applyMatrix4(base);
    // Las calcomanías planas no proyectan sombra visible.
    const cast = h > 0.1,
      emissive = glow ? tint : "#000000",
      key = emissive + cast;
    let batch = batches.get(key);
    if (!batch)
      batches.set(
        key,
        (batch = { cast, paint: material(emissive), parts: [] }),
      );
    batch.parts.push(g);
  }
  return [...batches.values()].map(({ parts, ...batch }) => {
    const geometry = mergeGeometries(parts);
    parts.forEach((p) => p.dispose());
    return { ...batch, geometry };
  });
}
/** Conjunto rígido de piezas. */
export function Solid({ pieces }: { pieces: Piece[] }) {
  const batches = useMemo(() => bake(pieces), [pieces]);
  useEffect(
    () => () => batches.forEach((b) => b.geometry.dispose()),
    [batches],
  );
  return (
    <>
      {batches.map((b) => (
        <mesh
          key={b.geometry.uuid}
          geometry={b.geometry}
          material={b.paint}
          castShadow={b.cast}
          receiveShadow
        />
      ))}
    </>
  );
}
export function lettering(text: string, color: string, w = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  ctx.font = "italic 800 190px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, 138, w * 0.9);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

export type TileState = 0 | 1 | 2;
const hidden = new Matrix4().makeScale(0, 0, 0);
/**
 * Paneles de energía instanciados. La cara superior coincide con la de la
 * colisión (centro + 0,5): cuerpo, placa de estado, símbolo y bastidor inferior.
 */
export function tilePanels(width: number, depth: number, count: number) {
  const body = new RoundedBoxGeometry(width, 0.6, depth, 1, 0.06);
  body.translate(0, 0.2, 0);
  const cap = new BoxGeometry(width - 0.26, 0.012, depth - 0.26);
  cap.translate(0, 0.501, 0);
  const side = Math.min(width, depth) * 0.6;
  const sign = new PlaneGeometry(side, side);
  sign.rotateX(-Math.PI / 2).translate(0, 0.513, 0);
  const under = new BoxGeometry(width * 0.6, 0.36, depth * 0.6);
  under.translate(0, -0.27, 0);
  const matte = () => new MeshStandardMaterial({ roughness: 0.8 });
  const parts: [BufferGeometry, Material][] = [
    [body, matte()],
    [cap, matte()],
    ...([0, 1, 2] as const).map((k): [BufferGeometry, Material] => [
      sign,
      new MeshBasicMaterial({
        map: mark(k),
        alphaTest: 0.4,
        toneMapped: false,
      }),
    ]),
    [under, new MeshStandardMaterial({ color: structure, roughness: 0.8 })],
  ];
  const paint = new Color();
  const meshes: (InstancedMesh | null)[] = [];
  return {
    parts,
    count,
    meshes,
    /** Primer mesh: si cambia, hay que volver a escribir todas las casillas. */
    ready: () =>
      parts.every((_, i) => meshes[i]) ? (meshes[0] as InstancedMesh) : null,
    /** matrix sitúa el centro de la casilla. */
    set(i: number, matrix: Matrix4, state: TileState, color: Color) {
      const [frame, top, a, b, c, base] = meshes as InstancedMesh[];
      frame.setMatrixAt(i, matrix);
      frame.setColorAt(i, paint.set(state === 2 ? danger : platform));
      top.setMatrixAt(i, matrix);
      top.setColorAt(i, color);
      [a, b, c].forEach((m, k) =>
        m.setMatrixAt(i, k === state ? matrix : hidden),
      );
      base.setMatrixAt(i, matrix);
    },
    flush() {
      for (const mesh of meshes as InstancedMesh[]) {
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    },
  };
}
export function TilePanels({ kit }: { kit: ReturnType<typeof tilePanels> }) {
  const lite = useLite();
  useEffect(
    () => () =>
      kit.parts.forEach(([g, m]) => {
        g.dispose();
        m.dispose();
      }),
    [kit],
  );
  return (
    <>
      {kit.parts.map(([geometry, material], i) => (
        <instancedMesh
          key={material.uuid}
          ref={(m) => {
            kit.meshes[i] = m;
          }}
          args={[geometry, material, kit.count]}
          frustumCulled={false}
          receiveShadow={i < 2}
          // El bastidor inferior es adorno: fuera en modo ligero.
          visible={!(lite && i === 5)}
        />
      ))}
    </>
  );
}
/** Color de la placa: ajedrez suave sin descubrir, verde o rojo. */
export function capColor(out: Color, state: TileState, odd: boolean) {
  if (state) return out.set(state === 1 ? safe : danger);
  out.set(surface);
  return odd ? out.multiplyScalar(0.8) : out;
}
/** Aviso antes de desprenderse: parpadeo ámbar y rojo. */
export const warnColor = (out: Color, age: number) =>
  out.set(age % 12 < 6 ? warning : danger);

const tiles = layouts.fuga.filter((b) => b.id.startsWith("tileGrid"));
const sparkCount = 192;
export function Mystery({
  tick,
  drop,
}: {
  tick: () => number;
  drop: (id: string) => number | undefined;
}) {
  const lite = useLite();
  const sparks = useRef<InstancedMesh>(null);
  const kit = useMemo(
    () => ({
      panels: tilePanels(2.96, 2.96, tiles.length),
      mesh: null as InstancedMesh | null,
      last: new Int8Array(tiles.length),
      seen: new Float64Array(tiles.length),
      matrix: new Matrix4(),
      paint: new Color(),
      eye: new Vector3(),
      local: new Matrix4(),
    }),
    [],
  );
  useFrame(({ camera }) => {
    const { panels, last, seen, matrix, paint, eye, local } = kit,
      now = tick();
    const dots = sparks.current,
      mesh = panels.ready();
    if (!mesh || !dots) return;
    // Los meshes nuevos empiezan vacíos: nada de lo anterior vale.
    if (kit.mesh !== mesh) {
      kit.mesh = mesh;
      last.fill(-1);
    }
    let dirty = false,
      n = 0,
      sound = 0;
    for (let i = 0; i < tiles.length; i++) {
      const b = tiles[i],
        value = drop(b.id),
        state: TileState = value === undefined ? 0 : value === 0 ? 1 : 2;
      const [x, y, z] = b.center;
      const changed = last[i] !== state;
      if (changed) {
        seen[i] = state === 2 ? value! : last[i] === -1 ? now - 60 : now;
        if (
          last[i] === 0 &&
          state &&
          eye.set(x, y, z).distanceToSquared(camera.position) < 240
        )
          sound = state;
        last[i] = state;
      }
      const age = Math.max(0, now - seen[i]);
      if (!changed && (!state || seen[i] < 0)) continue;
      dirty = true;
      const dy =
        state === 1
          ? 0.13 * Math.sin(Math.PI * Math.min(1, age / 18))
          : state === 2
            ? -(Math.max(0, age - 5) ** 2) / 96
            : 0;
      matrix
        .makeRotationZ(
          state === 2
            ? Math.sin(age * 2) * 0.06 + Math.max(0, age - 7) * 0.025
            : 0,
        )
        .setPosition(x, y + dy, z);
      if (state === 2 && age >= 48) matrix.makeScale(0, 0, 0);
      const odd = (Math.round(x / 3 + 7.5) + Math.round(z / 3)) % 2 !== 0;
      panels.set(i, matrix, state, capColor(paint, state, odd));
      if (state && age < 25 && !lite)
        for (let j = 0; j < 8 && n < sparkCount; j++) {
          const t = age / 25,
            a = (j * Math.PI) / 4;
          dots.setMatrixAt(
            n,
            local
              .makeRotationZ(a + t * 5)
              .scale(eye.setScalar(1 - t))
              .setPosition(
                x + Math.cos(a) * t * 1.65,
                2.04 + 4 * t * (1 - t),
                z + Math.sin(a) * t * 1.65,
              ),
          );
          dots.setColorAt(
            n++,
            paint.set(j % 3 ? (state === 1 ? safe : danger) : energy),
          );
        }
      if (age >= 48) seen[i] = -1;
    }
    dots.count = n;
    if (sound) raceCue(sound === 1 ? "safe" : "drop");
    if (dirty) panels.flush();
    if (n) {
      dots.instanceMatrix.needsUpdate = true;
      dots.instanceColor!.needsUpdate = true;
    }
  });
  return (
    <>
      <TilePanels kit={kit.panels} />
      <instancedMesh
        ref={sparks}
        args={[undefined, undefined, sparkCount]}
        frustumCulled={false}
      >
        <boxGeometry args={[0.14, 0.24, 0.055]} />
        <meshBasicMaterial />
      </instancedMesh>
    </>
  );
}
function Label({
  text,
  size,
  at,
  color = "#ffffff",
}: {
  text: string;
  size: [number, number];
  at: Triple;
  color?: string;
}) {
  const map = useMemo(() => lettering(text, color, 900), [text, color]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={at}>
      <planeGeometry args={size} />
      <meshBasicMaterial map={map} transparent toneMapped={false} />
    </mesh>
  );
}
/** Pórtico de salida o meta. Los pilares quedan fuera del ancho de pista. */
export function Gateway({
  z,
  x = 0,
  y,
  width = 10,
  finish = false,
}: {
  z: number;
  x?: number;
  /** Altura de la cubierta bajo el pórtico. */
  y?: number;
  width?: number;
  finish?: boolean;
}) {
  const lite = useLite();
  const pieces = useMemo(
    () => gatewayPieces(finish, lite, width),
    [finish, lite, width],
  );
  return (
    <group position={[x, y ?? (finish ? 2 : 0), z]}>
      <Solid pieces={pieces} />
      <Label
        text={finish ? "META" : "MB GUY"}
        size={[5.6, 1.6]}
        at={[0, 6.96, 0.83]}
      />
    </group>
  );
}
function gatewayPieces(finish: boolean, lite: boolean, width: number) {
  const list: Piece[] = [];
  const add = (
    size: Triple,
    at: Triple,
    tint: string,
    glow = false,
    radius?: number,
  ) => list.push({ size, at, tint, glow, radius });
  for (const s of [-1, 1]) {
    const x = s * (width / 2 + 0.67);
    add([0.8, 7, 1], [x, 3.5, 0], structure);
    add([1.3, 0.9, 1.5], [x, 0.45, 0], platform);
    add([0.16, 5, 0.06], [x, 3.6, 0.51], energy, true);
    if (!lite) {
      add([1, 0.28, 1.2], [x, 1.15, 0], surface);
      add([1, 0.28, 1.2], [x, 5.9, 0], surface);
      add([0.3, 1.9, 0.5], [x + s * 0.5, 6.4, -0.1], platform);
    }
  }
  add([width + 2.4, 0.95, 0.9], [0, 6.75, 0], structure);
  add([width + 1, 0.12, 0.06], [0, 6.35, 0.47], energy, true);
  add([6.6, 1.9, 0.5], [0, 6.95, 0.5], surface);
  add([6.2, 1.56, 0.1], [0, 6.95, 0.76], structure);
  // Banderines de cuadros integrados en la viga.
  if (finish)
    for (const s of [-1, 1])
      for (let i = 0; i < 6; i++)
        add(
          [0.34, 0.34, 0.04],
          [
            s * (width / 2 - 0.6) + (i % 3) * 0.34 - 0.34,
            6.75 + (i < 3 ? 0.17 : -0.17),
            0.48,
          ],
          i % 2 ? structure : surface,
          false,
          0.01,
        );
  return list;
}
const stage: Piece[] = [
  { size: [16, 2.3, 1.1], at: [0, 1.15, 0], tint: structure },
  { size: [9.6, 2.8, 0.8], at: [0, 1.7, 0.4], tint: surface },
  { size: [9, 2.3, 0.2], at: [0, 1.7, 0.82], tint: structure },
  { size: [15.4, 0.14, 0.06], at: [0, 0.3, 0.57], tint: energy, glow: true },
  ...[-1, 1].flatMap((d): Piece[] => [
    { size: [1.3, 4.4, 0.8], at: [d * 6.6, 2.2, 0.2], tint: platform },
    ...[0, 1, 2].map((i): Piece => ({
      size: [0.9, 0.16, 0.06],
      at: [d * 6.6, 2.8 + i * 0.5, 0.62],
      tint: energy,
      glow: true,
    })),
  ]),
];
/** Fondo del podio de Estampida: pantalla y torres de luz. */
export function FinishStage({ z }: { z: number }) {
  return (
    <group position={[0, 2, z - 6.2]}>
      <Solid pieces={stage} />
      <Label
        text="MB GUY"
        size={[7, 1.83]}
        at={[0, 1.72, 0.93]}
        color={energy}
      />
    </group>
  );
}
