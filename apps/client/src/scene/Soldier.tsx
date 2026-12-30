import { useEffect, useMemo, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AnimationClip,
  AnimationMixer,
  Box3,
  Group,
  LoopRepeat,
  Mesh,
  Object3D,
  Quaternion,
  QuaternionKeyframeTrack,
  SkinnedMesh,
  Vector3,
  VectorKeyframeTrack,
  type MeshStandardMaterial,
} from "three";
import {
  GLTFLoader,
  type GLTF,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Equipment, type Combat } from "./Equipment.js";
import type { Motion } from "./Character.js";

// Skin secreta «Project X»: Soldier.glb oficial de three.js, con su esqueleto y
// sus texturas. Va aparte de los personajes rígidos y solo se descarga al usarlo.
const height = 1.75;
type Aim = [bone: string, child: string, x: number, y: number, z: number];
// Los clips que el modelo no trae se construyen apuntando huesos desde Idle.
// En el archivo mira hacia -Z y su derecha es +X.
const arm = (
  side: "Left" | "Right",
  upper: number[],
  fore: number[],
): Aim[] => {
  const x = side === "Right" ? 1 : -1;
  return [
    [side + "Arm", side + "ForeArm", x * upper[0], upper[1], upper[2]],
    [side + "ForeArm", side + "Hand", x * fore[0], fore[1], fore[2]],
  ];
};
const leg = (
  side: "Left" | "Right",
  thigh: number[],
  shin: number[],
): Aim[] => [
  [side + "UpLeg", side + "Leg", thigh[0], thigh[1], thigh[2]],
  [side + "Leg", side + "Foot", shin[0], shin[1], shin[2]],
];
const up = arm("Right", [0.5, 1, 0], [0.1, 1, 0]);
const poses: Record<string, [duration: number, frames: Aim[][]]> = {
  Jump: [
    0.5,
    [
      [
        ...up,
        ...arm("Left", [0.5, 1, 0], [0.1, 1, 0]),
        ...leg("Left", [0, -0.35, -1], [0, -1, 0.35]),
        ...leg("Right", [0, -1, 0.45], [0, -0.3, 1]),
      ],
    ],
  ],
  Fall: [
    0.44,
    [
      [
        ...arm("Right", [1, 0.9, 0], [0.4, 1, -0.3]),
        ...arm("Left", [1, -0.2, 0], [1, 0.5, -0.3]),
        ...leg("Left", [0, -0.6, -0.8], [0, -1, 0.3]),
        ...leg("Right", [0, -1, 0.5], [0, -0.6, 0.8]),
      ],
      [
        ...arm("Right", [1, -0.2, 0], [1, 0.5, -0.3]),
        ...arm("Left", [1, 0.9, 0], [0.4, 1, -0.3]),
        ...leg("Left", [0, -1, 0.5], [0, -0.6, 0.8]),
        ...leg("Right", [0, -0.6, -0.8], [0, -1, 0.3]),
      ],
    ],
  ],
  Victory: [
    0.6,
    [
      [
        ...arm("Right", [1, 0.7, 0], [0.7, 0.7, 0]),
        ...arm("Left", [1, 0.7, 0], [0.7, 0.7, 0]),
      ],
      [
        ...arm("Right", [0.35, 1, 0], [-0.25, 1, 0]),
        ...arm("Left", [0.35, 1, 0], [-0.25, 1, 0]),
      ],
    ],
  ],
  // Saludo militar.
  Emote: [1, [arm("Right", [1, -0.05, -0.25], [-0.8, 0.55, -0.2])]],
};
function extraClips(file: GLTF) {
  const root = clone(file.scene);
  const idle = AnimationClip.findByName(file.animations, "Idle")!;
  const mixer = new AnimationMixer(root);
  mixer.clipAction(idle).play();
  mixer.update(0);
  const bones: Object3D[] = [];
  root.traverse((o) => {
    if ((o as { isBone?: boolean }).isBone) bones.push(o);
  });
  const rest = bones.map((b) => b.quaternion.clone());
  const bone = (name: string) => root.getObjectByName("mixamorig" + name)!;
  const hips = bone("Hips").position.clone();
  mixer.stopAllAction();
  const made = Object.entries(poses).map(([name, [duration, frames]]) => {
    // La última clave repite la primera para que el bucle no salte.
    const keys = [...frames, frames[0]];
    const values = bones.map(() => [] as number[]);
    for (const aims of keys) {
      bones.forEach((b, i) => b.quaternion.copy(rest[i]));
      bone("Hips").position.copy(hips);
      for (const [from, to, x, y, z] of aims) {
        const a = bone(from);
        root.updateMatrixWorld(true);
        const now = bone(to)
          .getWorldPosition(new Vector3())
          .sub(a.getWorldPosition(new Vector3()))
          .normalize();
        const world = new Quaternion()
          .setFromUnitVectors(now, new Vector3(x, y, z).normalize())
          .multiply(a.getWorldQuaternion(new Quaternion()));
        a.quaternion.copy(
          a
            .parent!.getWorldQuaternion(new Quaternion())
            .invert()
            .multiply(world),
        );
      }
      bones.forEach((b, i) =>
        b.quaternion.toArray(values[i], values[i].length),
      );
    }
    const times = keys.map((_, i) => (duration * i) / (keys.length - 1));
    return new AnimationClip(name, duration, [
      ...bones.map(
        (b, i) =>
          new QuaternionKeyframeTrack(b.name + ".quaternion", times, values[i]),
      ),
      new VectorKeyframeTrack(
        bone("Hips").name + ".position",
        times,
        keys.flatMap(() => hips.toArray()),
      ),
    ]);
  });
  return made;
}
type Loaded = { file: GLTF; clips: AnimationClip[]; scale: number; y: number };
let cache: Promise<Loaded> | undefined;
let users = 0;
let waiting = 0;
export const pendingSoldier = () => waiting;
function load() {
  users++;
  return (cache ??= new GLTFLoader()
    .loadAsync("/models/projectx.glb")
    .then((file) => {
      file.scene.traverse((o) => {
        if (o instanceof Mesh) o.castShadow = true;
      });
      // Se mide en reposo para igualar la altura y apoyar los pies.
      const probe = clone(file.scene),
        mixer = new AnimationMixer(probe);
      mixer
        .clipAction(AnimationClip.findByName(file.animations, "Idle")!)
        .play();
      mixer.update(0);
      probe.updateMatrixWorld(true);
      const box = new Box3().setFromObject(probe, true);
      const scale = height / (box.max.y - box.min.y);
      return { file, clips: extraClips(file), scale, y: -box.min.y * scale };
    })
    .catch((error) => {
      cache = undefined;
      throw error;
    }));
}
function release() {
  if (--users) return;
  const old = cache;
  cache = undefined;
  old?.then(
    ({ file }) =>
      file.scene.traverse((o) => {
        if (!(o instanceof SkinnedMesh)) return;
        const m = o.material as MeshStandardMaterial;
        for (const map of [m.map, m.normalMap]) {
          map?.dispose();
          (map?.source.data as ImageBitmap | undefined)?.close?.();
        }
        m.dispose();
        o.geometry.dispose();
        o.skeleton.dispose();
      }),
    () => {},
  );
}
function Model({
  loaded: { file, clips, scale, y },
  motion,
  combat,
}: {
  loaded: Loaded;
  motion?: () => Motion;
  combat?: Combat;
}) {
  const rig = useMemo(() => {
    const root = clone(file.scene),
      mixer = new AnimationMixer(root),
      body = new Group(),
      // Punto de agarre de las armas, que sigue a la mano derecha.
      grip = new Object3D();
    body.add(root, grip);
    root.rotation.y = Math.PI;
    root.scale.setScalar(scale);
    root.position.y = y;
    const actions = new Map(
      [...file.animations, ...clips].map((c) => [
        c.name,
        mixer.clipAction(c).setLoop(LoopRepeat, Infinity),
      ]),
    );
    const meshes: SkinnedMesh[] = [];
    root.traverse((o) => {
      if (o instanceof SkinnedMesh) meshes.push(o);
    });
    return {
      body,
      root,
      grip,
      mixer,
      actions,
      meshes,
      hand: root.getObjectByName("mixamorigRightHand")!,
      current: "",
      time: 0,
      near: true,
      skipped: 0,
      pending: 0,
    };
  }, [file, clips, scale, y]);
  useEffect(
    () => () => {
      rig.mixer.stopAllAction();
      rig.mixer.uncacheRoot(rig.root);
      // Cada copia crea su textura de huesos.
      for (const mesh of rig.meshes) mesh.skeleton.dispose();
      rig.current = "";
    },
    [rig],
  );
  useFrame(({ camera }, dt) => {
    const next = motion?.() ?? "Idle";
    if (rig.current !== next) {
      // El aterrizaje es Idle: la compresión la pone Avatar.
      const action = rig.actions.get(next === "Land" ? "Idle" : next)!;
      const last = rig.actions.get(
        rig.current === "Land" ? "Idle" : rig.current,
      );
      if (action !== last) {
        last?.fadeOut(0.16);
        action
          .reset()
          .setEffectiveTimeScale(
            next === "Run" ? 1.25 : next === "Walk" ? 1.4 : 1,
          )
          .fadeIn(rig.current ? 0.16 : 0)
          .play();
      }
      rig.current = next;
      rig.time = 0;
    }
    // Victoria: saltitos girando sobre sí mismo.
    rig.time += dt;
    const party = next === "Victory";
    rig.body.position.y = party ? Math.abs(Math.sin(rig.time * 6)) * 0.28 : 0;
    rig.body.rotation.y = party ? Math.sin(rig.time * 3) * 0.9 : 0;
    const at = rig.root.matrixWorld.elements;
    const dx = at[12] - camera.position.x,
      dz = at[14] - camera.position.z,
      far = dx * dx + dz * dz;
    const near = far < 18 * 18;
    if (near !== rig.near) {
      rig.near = near;
      for (const mesh of rig.meshes) mesh.castShadow = near;
    }
    rig.pending += dt;
    if (++rig.skipped < (near ? 1 : far < 30 * 30 ? 2 : 3)) return;
    rig.mixer.update(rig.pending);
    rig.pending = rig.skipped = 0;
    if (combat) {
      rig.body.updateWorldMatrix(true, true);
      rig.body.worldToLocal(rig.hand.getWorldPosition(rig.grip.position));
      // Equipment sitúa el arma a este desfase del «brazo».
      rig.grip.position.sub(
        offset.set(0.155, -0.39, 0.082).applyQuaternion(rig.grip.quaternion),
      );
    }
  });
  return (
    <>
      <primitive object={rig.body} dispose={null} />
      {combat && <Equipment arm={rig.grip} combat={combat} />}
    </>
  );
}
const offset = new Vector3();
export function Soldier({
  motion,
  combat,
}: {
  motion?: () => Motion;
  combat?: Combat;
}) {
  const [loaded, set] = useState<Loaded | null>();
  useEffect(() => {
    let live = true;
    waiting++;
    load()
      .then((f) => {
        if (live) set(f);
      })
      .catch(() => {
        if (live) set(null);
      })
      .finally(() => waiting--);
    return () => {
      live = false;
      release();
    };
  }, []);
  return (
    <group position-y={-0.8}>
      {loaded ? (
        <Model loaded={loaded} motion={motion} combat={combat} />
      ) : (
        loaded === null && (
          <mesh position-y={0.85}>
            <capsuleGeometry args={[0.3, 1.1]} />
            <meshStandardMaterial color="#5b6b3a" />
          </mesh>
        )
      )}
    </group>
  );
}
