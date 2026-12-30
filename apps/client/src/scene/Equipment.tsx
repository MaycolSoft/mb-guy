import { useRef } from "react";
import { useFrame, createPortal } from "@react-three/fiber";
import {
  CylinderGeometry,
  Group,
  MeshStandardMaterial,
  Object3D,
  SphereGeometry,
} from "three";
import { powers, type Race, type Runner } from "shared/catalog";
export type Combat = { player: Runner; state: Race };
// Compartidos entre los 32 corredores.
const cylinder0 = new CylinderGeometry(0.135, 0.044, 1.14, 12);
const sphere1 = new SphereGeometry(0.136, 12, 8);
const cylinder2 = new CylinderGeometry(0.066, 0.072, 0.36);
const cylinder3 = new CylinderGeometry(0.125, 0.12, 0.05);
const cylinder4 = new CylinderGeometry(0.062, 0.075, 0.95);
const cylinder5 = new CylinderGeometry(0.226, 0.226, 0.62, 16);
const cylinder6 = new CylinderGeometry(0.245, 0.245, 0.13, 16);
const sphere7 = new SphereGeometry(0.235, 16, 12);
const sphere8 = new SphereGeometry(0.11);
const cylinder9 = new CylinderGeometry(0.165, 0.146, 0.123);
const paint0 = new MeshStandardMaterial({ color: powers.bat.color });
const paint1 = new MeshStandardMaterial({ color: "#ecffff" });
const paint2 = new MeshStandardMaterial({ color: "#31246b" });
const paint3 = new MeshStandardMaterial({ color: "#1649bf" });
const paint4 = new MeshStandardMaterial({ color: "#642d88" });
const paint5 = new MeshStandardMaterial({ color: powers.hammer.color });
const paint6 = new MeshStandardMaterial({ color: "#f34880" });
const paint7 = new MeshStandardMaterial({
  color: powers.punch.color,
  roughness: 0.3,
});
const paint8 = new MeshStandardMaterial({ color: "#c4113d" });
const paint9 = new MeshStandardMaterial({ color: "white" });
export function Equipment({ arm, combat }: { arm: Object3D; combat: Combat }) {
  const grip = useRef<Group>(null),
    bat = useRef<Group>(null),
    hammer = useRef<Group>(null),
    glove = useRef<Group>(null);
  useFrame(() => {
    const { player: p, state } = combat;
    const t = p.cast ? Math.min(1, Math.max(0, (state.tick - p.cast) / 22)) : 1;
    const swing = Math.sin(Math.PI * Math.sqrt(t));
    const g = grip.current!;
    g.visible = !!p.power;
    bat.current!.visible = p.power === "bat";
    hammer.current!.visible = p.power === "hammer";
    glove.current!.visible = p.power === "punch";
    if (!g.visible) return;
    arm.rotation.x = -0.52 - swing * 1.25;
    arm.rotation.z = 0.42 + swing * 0.48;
    g.rotation.set(0.82 + swing * 0.42, -swing * 1.5, -0.76 + swing * 0.65);
    g.scale.setScalar(1 + 0.35 * swing);
  });
  return createPortal(
    <group ref={grip} position={[0.155, -0.39, 0.082]}>
      <group ref={bat}>
        <mesh
          position-y={0.38}
          castShadow
          geometry={cylinder0}
          material={paint0}
        />
        <mesh position-y={0.95} geometry={sphere1} material={paint1} />
        <mesh position-y={-0.05} geometry={cylinder2} material={paint2} />
        {[0.61, 0.73].map((y) => (
          <mesh key={y} position-y={y} geometry={cylinder3} material={paint3} />
        ))}
      </group>
      <group ref={hammer}>
        <mesh position-y={0.29} geometry={cylinder4} material={paint4} />
        <group position-y={0.76} rotation-x={Math.PI / 2}>
          <mesh castShadow geometry={cylinder5} material={paint5} />
          {[-1, 1].map((i) => (
            <mesh
              key={i}
              position-y={i * 0.31}
              geometry={cylinder6}
              material={paint6}
            />
          ))}
        </group>
      </group>
      <group ref={glove}>
        <mesh
          position-y={0.13}
          scale={[1, 1.1, 0.94]}
          castShadow
          geometry={sphere7}
          material={paint7}
        />
        <mesh
          position={[-0.15, 0.04, 0.12]}
          geometry={sphere8}
          material={paint8}
        />
        <mesh position-y={-0.095} geometry={cylinder9} material={paint9} />
      </group>
    </group>,
    arm,
  );
}
