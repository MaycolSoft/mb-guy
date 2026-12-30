import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BackSide,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
  type Mesh,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { useLite } from "./GameScene.js";
import { theme } from "./themes/index.js";

// Cielo, nubes y estructuras lejanas. Solo ambiente: nada de esto se pisa.
// Todo acompaña a la cámara y reaparece donde la niebla ya lo tapa.

const span = 360; // más del doble del alcance de la niebla
const near = 52; // las pistas no pasan de |x| = 30
/** Azar fijo por índice. */
const rand = (i: number, salt: number) => {
  const v = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const wrap = (value: number, center: number) =>
  center + ((((value - center + span / 2) % span) + span) % span) - span / 2;

const matrix = new Matrix4(),
  turn = new Quaternion(),
  at = new Vector3(),
  size = new Vector3(),
  up = new Vector3(0, 1, 0);
function place(
  mesh: InstancedMesh,
  i: number,
  x: number,
  y: number,
  z: number,
  yaw: number,
  s: number,
) {
  turn.setFromAxisAngle(up, yaw);
  mesh.setMatrixAt(i, matrix.compose(at.set(x, y, z), turn, size.setScalar(s)));
}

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

/** Nube facetada: lóbulos aplanados con la sombra pintada en los vértices. */
function cloud() {
  const lobes = [
    [0, 0, 0, 4],
    [3.8, -0.5, 0.6, 2.8],
    [-3.9, -0.6, -0.4, 3],
    [1.4, 0.9, -1.6, 2.6],
    [-1.6, -0.4, 2.2, 2.4],
    [6.3, -1, -0.5, 1.7],
  ] as const;
  const geometry = fuse(
    lobes.map(([x, y, z, r]) =>
      tinted(
        new IcosahedronGeometry(r, 1).scale(1, 0.55, 1).translate(x, y, z),
        "white",
      ),
    ),
  );
  const position = geometry.attributes.position!,
    color = geometry.attributes.color!,
    top = new Color(theme.clouds.top),
    shade = new Color(theme.clouds.shade),
    mix = new Color();
  for (let i = 0; i < position.count; i++) {
    const t = Math.min(1, Math.max(0, (position.getY(i) + 1.4) / 3.2));
    mix.lerpColors(shade, top, t);
    color.setXYZ(i, mix.r, mix.g, mix.b);
  }
  return geometry;
}
/** Cilindro pintado, para montar las estructuras. */
function part(
  sides: number,
  top: number,
  bottom: number,
  h: number,
  color: string,
  y: number,
  x = 0,
) {
  return tinted(
    new CylinderGeometry(top, bottom, h, sides).translate(x, y, 0),
    color,
  );
}
/** Estación: cubierta hexagonal, quilla invertida y torres. */
function station() {
  const { body, trim, glow } = theme.distant;
  return fuse([
    part(6, 7, 7.6, 0.7, trim, 0.35),
    part(6, 7.6, 6, 1.1, body, -0.55),
    part(6, 6.05, 5.9, 0.35, glow, -1.25),
    part(6, 5.6, 0.8, 7, body, -4.9),
    part(6, 1, 1.5, 7, trim, 4.2),
    part(6, 1.9, 1.9, 0.5, body, 6.2),
    part(6, 0.18, 0.3, 4, trim, 9.6),
    part(6, 1.1, 1.3, 3, body, 2.2, 3.6),
    part(6, 1.15, 1.15, 0.3, glow, 3.2, 3.6),
    part(6, 0.9, 1.1, 2, trim, 1.7, -3.4),
  ]);
}
/** Aguja delgada con collares de luz. */
function spire() {
  const { body, trim, glow } = theme.distant;
  return fuse([
    part(8, 1.4, 0.1, 9, body, -8),
    part(8, 2.6, 1.4, 1.2, trim, -2.9),
    part(8, 0.9, 1.8, 14, body, 4.7),
    part(8, 1.9, 1.9, 0.45, glow, 1),
    part(8, 1.5, 1.5, 0.45, glow, 6),
    part(8, 1.8, 1, 1, trim, 12.2),
    part(8, 0.08, 0.2, 5, trim, 15.2),
  ]);
}

// Claros arriba, velo en el horizonte y azul profundo bajo la pista.
function dome() {
  const { sky, fog, abyss } = theme;
  return new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      top: { value: new Color(sky.top) },
      middle: { value: new Color(sky.middle) },
      haze: { value: new Color(fog.color) },
      bottom: { value: new Color(sky.bottom) },
      abyss: { value: new Color(abyss) },
    },
    vertexShader: `
      varying vec3 dir;
      void main() {
        dir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 top, middle, haze, bottom, abyss;
      varying vec3 dir;
      void main() {
        float h = normalize(dir).y;
        vec3 up = mix(mix(haze, middle, smoothstep(0.0, 0.12, h)), top, smoothstep(0.08, 0.7, h));
        vec3 down = mix(mix(haze, bottom, smoothstep(0.08, 0.6, -h)), abyss, smoothstep(0.55, 1.0, -h));
        gl_FragColor = vec4(h > 0.0 ? up : down, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

const clouds = Array.from({ length: 44 }, (_, i) => ({
  // Rejilla irregular: reparte las nubes sin amontonarlas.
  x: (i % 6) * 60 + rand(i, 1) * 40,
  y: -20 - rand(i, 2) * 18,
  z: Math.floor(i / 6) * 45 + rand(i, 3) * 30,
  s: 0.8 + rand(i, 4) * 1.1,
  yaw: rand(i, 5) * 6.3,
}));
const beside = (count: number, salt: number) =>
  Array.from({ length: count }, (_, i) => ({
    x: (i % 2 ? 1 : -1) * (near + rand(i, salt) * 55),
    y: -22 + rand(i, salt + 1) * 16,
    z: (i + rand(i, salt + 2) * 0.6) * (span / count),
    s: 0.7 + rand(i, salt + 3) * 0.7,
    yaw: rand(i, salt + 4) * 6.3,
  }));
const full = { clouds, stations: beside(11, 10), spires: beside(14, 20) };
// Móvil modesto: menos de la mitad de piezas y todo quieto.
const light = {
  clouds: clouds.filter((_, i) => i % 2 === 0),
  stations: full.stations.filter((_, i) => i % 3 === 0),
  spires: full.spires.filter((_, i) => i % 3 === 0),
};

export function Horizon() {
  const lite = useLite();
  const kit = useMemo(
    () => ({
      sphere: new SphereGeometry(400, 24, 16),
      sky: dome(),
      cloud: cloud(),
      station: station(),
      spire: spire(),
      ring: tinted(
        new TorusGeometry(10.5, 0.3, 4, 40).rotateX(Math.PI / 2),
        theme.distant.glow,
      ),
      soft: new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      matte: new MeshLambertMaterial({
        vertexColors: true,
        flatShading: true,
      }),
    }),
    [],
  );
  useEffect(
    () => () => Object.values(kit).forEach((item) => item.dispose()),
    [kit],
  );
  const sky = useRef<Mesh>(null!),
    puffs = useRef<InstancedMesh>(null!),
    bases = useRef<InstancedMesh>(null!),
    rings = useRef<InstancedMesh>(null!),
    needles = useRef<InstancedMesh>(null!);
  const last = useRef<Vector3 | null>(null);
  useEffect(() => {
    last.current = null;
  }, [lite]);
  useFrame(({ camera, clock }) => {
    const { x, z } = camera.position;
    sky.current.position.copy(camera.position);
    // Sin animación solo hay que recolocar cuando la cámara avanza.
    if (lite && last.current && last.current.distanceTo(camera.position) < 4)
      return;
    (last.current ??= new Vector3()).copy(camera.position);
    const now = lite ? 0 : clock.elapsedTime,
      shown = lite ? light : full;
    shown.clouds.forEach((c, i) =>
      place(
        puffs.current,
        i,
        wrap(c.x + now * 0.7, x),
        c.y,
        wrap(c.z, z),
        c.yaw,
        c.s,
      ),
    );
    shown.stations.forEach((o, i) => {
      const y = o.y + Math.sin(now * 0.25 + i * 2) * 0.8,
        oz = wrap(o.z, z);
      place(bases.current, i, o.x, y, oz, o.yaw, o.s);
      place(rings.current, i, o.x, y - 2 * o.s, oz, o.yaw + now * 0.08, o.s);
    });
    shown.spires.forEach((o, i) =>
      place(
        needles.current,
        i,
        o.x,
        o.y + Math.sin(now * 0.3 + i) * 0.6,
        wrap(o.z, z),
        o.yaw,
        o.s,
      ),
    );
    puffs.current.count = shown.clouds.length;
    bases.current.count = shown.stations.length;
    rings.current.count = lite ? 0 : shown.stations.length;
    needles.current.count = shown.spires.length;
    for (const mesh of [puffs, bases, rings, needles])
      mesh.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <mesh
        ref={sky}
        geometry={kit.sphere}
        material={kit.sky}
        renderOrder={-1}
        frustumCulled={false}
      />
      <instancedMesh
        ref={puffs}
        args={[kit.cloud, kit.soft, full.clouds.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={bases}
        args={[kit.station, kit.matte, full.stations.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={rings}
        args={[kit.ring, kit.soft, full.stations.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={needles}
        args={[kit.spire, kit.matte, full.spires.length]}
        frustumCulled={false}
      />
    </>
  );
}
