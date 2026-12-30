import { Equipment, type Combat } from "./Equipment.js";
import { Soldier, pendingSoldier } from "./Soldier.js";
import { useEffect, useMemo, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AnimationMixer,
  Camera,
  Frustum,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  DataTexture,
  RepeatWrapping,
  LinearFilter,
  ShaderChunk,
  SkinnedMesh,
  Sphere,
  Vector3,
} from "three";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { skins, type SkinId } from "shared/catalog";
// Shared micrograin and packed occlusion / roughness, one allocation per module.
function surface(normal: boolean) {
  const data = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const u = i % 128,
      v = i >> 7;
    const weave =
      Math.sin(((u + v) * Math.PI) / 4) * Math.cos(((u - v) * Math.PI) / 4);
    const grain = Math.sin(i * 443.6);
    data.set(
      normal
        ? [128 + weave * 9, 128 + grain * 7, 255, 255]
        : [
            232 + 22 * Math.sin((Math.PI * v) / 128),
            212 + 20 * weave + 14 * grain,
            0,
            255,
          ],
      i * 4,
    );
  }
  const map = new DataTexture(data, 128, 128);
  map.wrapS = map.wrapT = RepeatWrapping;
  map.magFilter = LinearFilter;
  map.minFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}
const grain = surface(true),
  orm = surface(false);
// Un único material para todos los personajes rígidos. Cada pieza es un hueso
// (Face es el 1): la cara conserva su barniz, brillo y microrrelieve propios.
const paint = new MeshPhysicalMaterial({
  vertexColors: true,
  roughness: 1,
  clearcoat: 0.23,
  clearcoatRoughness: 0.32,
  normalMap: grain,
  roughnessMap: orm,
  aoMap: orm,
});
paint.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", "#include <common>\nvarying float vFace;")
    .replace(
      "#include <skinbase_vertex>",
      "#include <skinbase_vertex>\nvFace = step(0.5, skinIndex.x) * step(skinIndex.x, 1.5);",
    );
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", "#include <common>\nvarying float vFace;")
    .replace(
      "#include <roughnessmap_fragment>",
      "#include <roughnessmap_fragment>\nroughnessFactor *= mix(0.62, 0.45, vFace);",
    )
    .replace(
      "#include <normal_fragment_maps>",
      ShaderChunk.normal_fragment_maps.replace(
        "mapN.xy *= normalScale;",
        "mapN.xy *= mix(0.42, 0.1, vFace);",
      ),
    )
    .replace(
      "#include <lights_physical_fragment>",
      "#include <lights_physical_fragment>\nmaterial.clearcoat *= vFace;",
    );
};
// Cubre cualquier pose: evita recalcular el volumen de cada malla animada.
const bounds = new Sphere(new Vector3(0, 1, 0), 1.5);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
/** Distancias a la cámara donde empiezan LOD1 y LOD2, con margen para no oscilar. */
const lodAt = [15, 26],
  hysteresis = 1.5;
// Cono de visión para no animar a quien no se ve.
const frustum = new Frustum(),
  matrix = new Matrix4(),
  ball = new Sphere(new Vector3(), 2.5);
function visible(camera: Camera, x: number, y: number, z: number) {
  matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(matrix);
  ball.center.set(x, y + 1, z);
  return frustum.intersectsSphere(ball);
}
const files = new Map<SkinId, Promise<GLTF>>();
const users = new Map<SkinId, number>();
function release(id: SkinId) {
  const n = (users.get(id) ?? 1) - 1;
  if (n) users.set(id, n);
  else users.delete(id);
  for (const [key, loaded] of files) {
    if (files.size <= Math.max(8, users.size + 2)) break;
    if (users.has(key)) continue;
    files.delete(key);
    loaded.then(
      ({ scene }) =>
        scene.traverse((o) => {
          // El material es compartido: solo se libera la geometría.
          if (o instanceof Mesh) o.geometry.dispose();
        }),
      () => {},
    );
  }
}
function load(id: SkinId) {
  users.set(id, (users.get(id) ?? 0) + 1);
  if (!files.has(id))
    files.set(
      id,
      loader
        .loadAsync("/models/" + skins[id].model + ".glb?v=4")
        .then((file) => {
          file.scene.traverse((o) => {
            if (!(o instanceof SkinnedMesh)) return;
            o.material.dispose();
            o.material = paint;
            o.boundingSphere = bounds.clone();
            o.castShadow = true;
          });
          return file;
        })
        .catch((error) => {
          if (users.has(id)) files.delete(id);
          throw error;
        }),
    );
  return files.get(id)!;
}
let waiting = 0;
/** Personajes montados cuyo modelo aún no llegó. */
export const pendingModels = () => waiting + pendingSoldier();
/** Descarga un modelo por adelantado; devuelve cómo soltarlo. */
export function preload(id: SkinId) {
  load(id).catch(() => {});
  return () => release(id);
}
export const motions = [
  "Idle",
  "Walk",
  "Run",
  "Jump",
  "Fall",
  "Land",
  "Victory",
  "Emote",
] as const;
export type Motion = (typeof motions)[number];
function Model({
  file,
  motion,
  combat,
}: {
  combat?: Combat;
  file: GLTF;
  motion?: () => Motion;
}) {
  const rig = useMemo(() => {
    const root = clone(file.scene),
      mixer = new AnimationMixer(root);
    const clips = new Map(
      file.animations.map((c) => [c.name, mixer.clipAction(c)]),
    );
    const lods = [0, 1, 2].map(
      (i) => root.getObjectByName("LOD" + i) as SkinnedMesh,
    );
    // Los tres niveles comparten esqueleto: una sola textura de huesos.
    for (const [i, mesh] of lods.entries()) {
      if (i) mesh.bind(lods[0].skeleton, mesh.bindMatrix);
      mesh.visible = !i;
    }
    return {
      root,
      mixer,
      clips,
      lods,
      current: "",
      level: 0,
      near: true,
      posed: false,
      skipped: 0,
      pending: 0,
    };
  }, [file]);
  useEffect(
    () => () => {
      rig.mixer.stopAllAction();
      rig.mixer.uncacheRoot(rig.root);
      rig.lods[0].skeleton.dispose();
      rig.current = "";
      rig.posed = false;
    },
    [rig],
  );
  useFrame(({ camera }, dt) => {
    const next = motion?.() ?? "Idle";
    if (rig.current !== next) {
      rig.clips.get(rig.current)?.fadeOut(0.09);
      (rig.clips.get(next) ?? rig.clips.get("Idle"))
        ?.reset()
        .fadeIn(0.09)
        .play();
      rig.current = next;
    }
    // Lejos de la cámara: menos triángulos, sin sombra y animación más lenta.
    const at = rig.root.matrixWorld.elements;
    const dx = at[12] - camera.position.x,
      dz = at[14] - camera.position.z,
      far = dx * dx + dz * dz;
    let level = rig.level;
    while (level < 2 && far > (lodAt[level] + hysteresis) ** 2) level++;
    while (level > 0 && far < (lodAt[level - 1] - hysteresis) ** 2) level--;
    const near = far < 18 * 18;
    if (level !== rig.level || near !== rig.near) {
      rig.level = level;
      rig.near = near;
      for (const [i, mesh] of rig.lods.entries()) {
        mesh.visible = i === level;
        mesh.castShadow = near;
      }
    }
    rig.pending += dt;
    // Fuera de cuadro no se anima; al volver se avanza el tiempo acumulado.
    if (rig.posed && !visible(camera, at[12], at[13], at[14])) return;
    if (++rig.skipped < (near ? 1 : far < 30 * 30 ? 2 : 3)) return;
    rig.mixer.update(rig.pending);
    rig.pending = rig.skipped = 0;
    rig.posed = true;
  });
  const arm = rig.root.getObjectByName("ArmR");
  return (
    <>
      <primitive object={rig.root} dispose={null} />
      {arm && combat && <Equipment arm={arm} combat={combat} />}
    </>
  );
}
type Props = { id: SkinId; combat?: Combat; motion?: () => Motion };
export function Character(props: Props) {
  return props.id === "projectx" ? (
    <Soldier combat={props.combat} motion={props.motion} />
  ) : (
    <Rigid key="rigid" {...props} />
  );
}
function Rigid({ id, combat, motion }: Props) {
  const [file, set] = useState<GLTF | null>();
  useEffect(() => {
    let live = true;
    set(undefined);
    waiting++;
    load(id)
      .then((f) => {
        if (live) set(f);
      })
      .catch(() => {
        if (live) set(null);
      })
      .finally(() => waiting--);
    return () => {
      live = false;
      release(id);
    };
  }, [id]);
  return (
    <group position-y={-0.8}>
      {file ? (
        <Model combat={combat} file={file} motion={motion} />
      ) : (
        file === null && (
          <group>
            <mesh position-y={0.64}>
              <boxGeometry args={[0.5, 0.95, 0.45]} />
              <meshStandardMaterial color={skins[id].color} />
            </mesh>
            <mesh position-y={1.29}>
              <octahedronGeometry args={[0.45]} />
              <meshStandardMaterial color={skins[id].color} />
            </mesh>
          </group>
        )
      )}
    </group>
  );
}
