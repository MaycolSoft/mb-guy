import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { circuits } from "shared/catalog";
import { Matrix4, type Group } from "three";
import { Solid, type Piece } from "./Foam.js";
import { theme } from "./themes/index.js";
import { useLite } from "./GameScene.js";

const { structure, platform, energy, surface } = theme.colors;
// Señalización pintada en el suelo: nada sobresale ni parece sólido.
const turned = (yaw: number, x = 0, z = 0) =>
  new Matrix4().makeRotationY(yaw).setPosition(x, 0, z);
const spokes: Piece[] = [0, 1, 2, 3].map((i) => ({
  at: [2.05, 0.004, 0],
  size: [0.9, 0.012, 0.18],
  tint: energy,
  radius: 0.005,
  glow: true,
  base: turned((i * Math.PI) / 2),
}));
const track: Piece[] = [
  { size: [5.4, 0.014, 6], tint: structure, radius: 0.006 },
];
const arrows: Piece[] = [-2, -1, 0, 1, 2].flatMap((i) =>
  [-1, 1].map((d): Piece => ({
    size: [1.8, 0.012, 0.18],
    at: [0, 0.012, 0],
    tint: i % 2 ? energy : surface,
    radius: 0.005,
    base: turned(-d * 0.4, d * 0.82, i + 0.5),
  })),
);
function Strip({ tick }: { tick: () => number }) {
  const lite = useLite();
  const disk = useRef<Group>(null),
    belt = useRef<Group>(null);
  useFrame(() => {
    if (lite) return;
    disk.current!.rotation.y = tick() / 45;
    belt.current!.position.z = -(tick() % 30) / 30;
  });
  return (
    <>
      <group position={[0, 2.006, -12]}>
        <group ref={disk}>
          <mesh rotation-x={-Math.PI / 2}>
            <ringGeometry args={[2.35, 2.6, 32]} />
            <meshStandardMaterial color={platform} roughness={0.8} />
          </mesh>
          <Solid pieces={spokes} />
        </group>
      </group>
      <group position={[0, 2.008, -18]}>
        <Solid pieces={track} />
        <group ref={belt}>
          <Solid pieces={arrows} />
        </group>
      </group>
    </>
  );
}
export function Strips({ tick }: { tick: () => number }) {
  return (
    <>
      {circuits.fuga.turns.map((t) => (
        <group key={t.z} position={[t.to, 0, t.z]}>
          <Strip tick={tick} />
        </group>
      ))}
    </>
  );
}
