import { surface } from "./Surfaces.js";
import { useShadowGate } from "./GameScene.js";
import { useLayoutEffect, useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  BoxGeometry,
  ConeGeometry,
  OctahedronGeometry,
  SphereGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  type BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
  type DirectionalLight,
} from "three";
import {
  arena,
  base,
  crates,
  powers,
  sweepers,
  obstaclePose,
  type Race,
} from "shared/catalog";
const colors = ["#ffd444", "#2268ff", "#ff3659"];
function painted(geometry: BufferGeometry, color: string) {
  const c = new Color(color),
    values = new Float32Array(geometry.attributes.position.count * 3);
  for (let i = 0; i < values.length; i += 3) c.toArray(values, i);
  geometry.setAttribute("color", new Float32BufferAttribute(values, 3));
  return geometry;
}
// Torres, anillos y adornos no se mueven por separado: una malla por material.
const plain = new MeshStandardMaterial({ vertexColors: true });
const glow = new MeshBasicMaterial({ vertexColors: true });
const forts = mergeGeometries(
  [1, 2].flatMap((team) =>
    [-12, 0, 12].flatMap((z) => {
      const x = base(team) + (team === 1 ? -13 : 13);
      return [
        painted(new CylinderGeometry(1.4, 1.8, 6, 8), "#605090"),
        painted(
          new ConeGeometry(1.9, 2.6, 8).translate(0, 3.6, 0),
          colors[team],
        ),
        painted(new SphereGeometry(0.24).translate(0, 5, 0), "gold"),
        painted(
          new CylinderGeometry(0.44, 0.44, 2.8, 10)
            .rotateZ(Math.PI / 2)
            .translate(team === 1 ? 1 : -1, 1.7, 0),
          "#242451",
        ),
      ].map((g) => g.translate(x, 0, z));
    }),
  ),
);
const rings = mergeGeometries(
  [1, 2].map((team) =>
    painted(
      new RingGeometry(1.45, 1.7, 32)
        .rotateX(-Math.PI / 2)
        .translate(base(team), 0.02, 0),
      "white",
    ),
  ),
);
function Fort({ team, state }: { team: number; state: Race }) {
  const flag = useRef<Group>(null);
  useFrame(() => {
    let taken = false;
    if (state.mode === "flag")
      state.players.forEach((p) => {
        if (p.flag && p.team !== team) taken = true;
      });
    flag.current!.visible = state.mode === "flag" && !taken;
  });
  return (
    <group position-x={base(team)}>
      <group ref={flag}>
        <mesh position-y={1.4}>
          <cylinderGeometry args={[0.06, 0.06, 2.8]} />
          <meshStandardMaterial color="#ffdb35" />
        </mesh>
        <mesh position={[0.56, 2.4, 0]}>
          <boxGeometry args={[1.1, 0.68, 0.09]} />
          <meshStandardMaterial color={colors[team]} />
        </mesh>
      </group>
    </group>
  );
}
export function Arena({ state }: { state: Race }) {
  const tiles = useRef<InstancedMesh>(null);
  const last = useRef("");
  const light = useRef<DirectionalLight>(null);
  useShadowGate(light);
  useLayoutEffect(() => {
    last.current = "";
  }, [state]);
  useFrame(() => {
    const key = [
      state.roundId,
      state.drops.size,
      state.phase,
      state.mode === "floor" ? Math.floor(state.tick / 900) : 0,
    ].join("-");
    if (last.current === key) return;
    last.current = key;
    const mesh = tiles.current!;
    arena.forEach(({ center: [x, y, z], id, ring }, i) => {
      mesh.setMatrixAt(
        i,
        new Matrix4().makeTranslation(x, state.drops.has(id) ? -100 : y, z),
      );
      const color =
        state.mode === "floor" && ring === 5 - Math.floor(state.tick / 900)
          ? "#ff8937"
          : Math.abs(x) > 9
            ? colors[x < 0 ? 1 : 2]
            : Math.abs(x) === 9
              ? "#ffb340"
              : (x + z) % 2
                ? "#4265bd"
                : "#5478cd";
      mesh.setColorAt(i, new Color(color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh
        receiveShadow
        ref={tiles}
        args={[undefined, undefined, arena.length]}
        frustumCulled={false}
      >
        <boxGeometry args={[2.97, 1, 2.97]} />
        <meshStandardMaterial roughness={0.55} map={surface("track")} />
      </instancedMesh>
      <directionalLight
        ref={light}
        castShadow
        position={[-12, 24, -9]}
        intensity={1.15}
        color="#fff3cc"
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-23}
        shadow-camera-right={23}
        shadow-camera-top={23}
        shadow-camera-bottom={-23}
        shadow-normalBias={0.035}
      />
      <Loot state={state} />
      <Skyline />
      {sweepers.map((h) => (
        <Rotor key={h.z} h={h} state={state} />
      ))}
      <mesh geometry={forts} material={plain} dispose={null} />
      <mesh geometry={rings} material={glow} dispose={null} />
      <Fort state={state} team={1} />
      <Fort state={state} team={2} />
      <mesh position-y={-7} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[130, 130]} />
        <meshBasicMaterial color="#67cfee" />
      </mesh>
    </>
  );
}

function Skyline() {
  const geo = useMemo(() => {
    const parts: BufferGeometry[] = [];
    for (let i = 0; i < 26; i++) {
      const a = (i * Math.PI) / 13,
        x = 43 * Math.sin(a),
        z = 43 * Math.cos(a),
        y = 2 + Math.sin(i * 7) * 5,
        r = 3 + (i % 4);
      parts.push(
        painted(
          new CylinderGeometry(r, r + 4, 20, 10).translate(x, y - 10, z),
          i % 2 ? "#7351cb" : "#395bb8",
        ),
      );
      parts.push(
        painted(
          new CylinderGeometry(r + 0.25, r + 0.4, 1.3, 10).translate(x, y, z),
          "#45ebbc",
        ),
      );
      for (let j = -1; j <= 1; j++)
        parts.push(
          painted(
            new SphereGeometry(1.4 + j * 0.26, 10, 7).translate(
              x + j * 1.6,
              y + 1.2,
              z,
            ),
            j === 0 ? "#17b49a" : "#7bdf63",
          ),
        );
      if (i % 3 === 0)
        for (let j = -1; j <= 1; j++)
          parts.push(
            painted(
              new SphereGeometry(2.4, 10, 7)
                .scale(1.5, j === 0 ? 1 : 0.62, 1)
                .translate(x + j * 3.1, 10 + y * 0.5, z),
              "white",
            ),
          );
    }
    return mergeGeometries(parts);
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors />
    </mesh>
  );
}
function Loot({ state }: { state: Race }) {
  const ref = useRef<InstancedMesh>(null);
  const matrix = useMemo(() => new Matrix4(), []);
  const geo = useMemo(
    () =>
      mergeGeometries([
        painted(new BoxGeometry(0.94, 0.94, 0.94).toNonIndexed(), "white"),
        painted(new BoxGeometry(0.99, 0.16, 0.99).toNonIndexed(), "#282352"),
        painted(new BoxGeometry(0.16, 0.98, 0.98).toNonIndexed(), "#ffffec"),
        painted(new BoxGeometry(0.98, 0.98, 0.16).toNonIndexed(), "#ffffec"),
        painted(new OctahedronGeometry(0.25).translate(0, 0.84, 0), "white"),
      ]),
    [],
  );
  useLayoutEffect(() => {
    crates.forEach((b, i) =>
      ref.current!.setColorAt(i, new Color(powers[b.weapon].color)),
    );
    ref.current!.instanceColor!.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    crates.forEach(({ id, x, y, z }, i) => {
      const visible =
        !state.drops.has(id) && (state.boxes.get(id) ?? 0) <= state.tick;
      matrix
        .makeRotationY(t * 1.35)
        .setPosition(
          x,
          visible ? y + 0.84 + 0.1 * Math.sin(t * 3 + x) : -100,
          z,
        );
      ref.current!.setMatrixAt(i, matrix);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={ref}
      castShadow
      frustumCulled={false}
      args={[geo, undefined, crates.length]}
    >
      <meshStandardMaterial vertexColors roughness={0.35} />
    </instancedMesh>
  );
}
// Los dos molinetes miden lo mismo: piezas fundidas y compartidas.
const trim = mergeGeometries([
  ...[-3.7, -2.8, -1.9, 1.9, 2.8, 3.7].map((x) =>
    painted(new BoxGeometry(0.32, 0.5, 0.56).translate(x, 0, 0), "#ffe648"),
  ),
  painted(new CylinderGeometry(0.52, 0.56, 0.97, 16), "#272267"),
]);
const bar = new MeshStandardMaterial({ color: "#ff285a" });
const cap = new CylinderGeometry(0.32, 0.32, 0.08).translate(0, 0.5, 0);
const capPaint = new MeshBasicMaterial({ color: "#5afaff" });
function Rotor({ h, state }: { h: (typeof sweepers)[number]; state: Race }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    const g = ref.current!;
    g.visible = state.mode !== "floor" || state.tick < 3600;
    g.rotation.y = obstaclePose(h, state.tick, true).yaw;
  });
  return (
    <group ref={ref} position={[h.x, 0.52, h.z]}>
      <mesh castShadow material={bar}>
        <boxGeometry args={h.size} />
      </mesh>
      <mesh geometry={trim} material={plain} dispose={null} />
      <mesh geometry={cap} material={capPaint} dispose={null} />
    </group>
  );
}
// Compartidos entre los 32 corredores.
const ring = new RingGeometry(0.91, 1, 32);
const ringPaint = new MeshBasicMaterial({
  color: "#fff59c",
  transparent: true,
  opacity: 0.78,
  depthWrite: false,
});
const shards = Array.from({ length: 7 }, (_, i) =>
  new OctahedronGeometry(0.14).translate(
    Math.sin((i * 6.28) / 7),
    (i % 2) * 0.6,
    Math.cos((i * 6.28) / 7),
  ),
);
const sparks = mergeGeometries(shards);
shards.forEach((g) => g.dispose());
const sparkPaint = new MeshBasicMaterial({ color: "#ffce29" });
const banner = new BoxGeometry(1, 0.58, 0.09);
const banners = colors.map((color) => new MeshBasicMaterial({ color }));
export function Effects({ player, state }: import("./Equipment.js").Combat) {
  const pulse = useRef<Mesh>(null),
    flag = useRef<Group>(null),
    burst = useRef<Mesh>(null);
  useFrame(() => {
    const age = state.tick - player.cast,
      hit = state.tick - player.hit;
    pulse.current!.visible = !!player.cast && age < 18;
    pulse.current!.scale.setScalar(0.45 + age * 0.155);
    burst.current!.visible = !!player.hit && hit < 19;
    burst.current!.scale.setScalar(0.48 + hit * 0.067);
    burst.current!.rotation.y = hit * 0.08;
    flag.current!.visible = player.flag;
  });
  return (
    <>
      <mesh
        ref={pulse}
        rotation-x={-Math.PI / 2}
        geometry={ring}
        material={ringPaint}
      />
      <mesh ref={burst} geometry={sparks} material={sparkPaint} />
      <group ref={flag}>
        <mesh
          position={[0, 1.99, 0]}
          geometry={banner}
          material={banners[3 - player.team]}
        />
      </group>
    </>
  );
}
