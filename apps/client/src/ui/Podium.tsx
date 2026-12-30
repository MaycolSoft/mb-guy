import { Foam, palette } from "../scene/Foam.js";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";

function Island({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <group position={[x, y, z]}>
      <Foam size={[3.65, 0.6, 3.4]} at={[0, 0.6, 0]} tint={palette.purple} />
      <Foam size={[3.9, 0.42, 3.6]} at={[0, 1, 0]} tint={palette.blue} />
      {[-1, 1].map((d) => (
        <group key={d} position-x={d * 1.62}>
          <Foam
            size={[0.23, 0.64, 3.55]}
            at={[0, 1.41, 0]}
            tint={palette.gold}
          />
          <Foam
            size={[0.23, 1.83, 0.24]}
            at={[0, 2.04, -1.52]}
            tint={palette.pink}
          />
        </group>
      ))}
      <Foam size={[3.53, 0.4, 0.42]} at={[0, 2.9, -1.52]} tint={palette.pink} />
      <mesh position-y={1.22}>
        <cylinderGeometry args={[1.18, 1.3, 0.16, 40]} />
        <meshStandardMaterial color={palette.gold} />
      </mesh>
      <Spinner />
    </group>
  );
}
export function Podium() {
  const sky = useRef<Group>(null),
    halo = useRef<Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    sky.current!.position.y = Math.sin(t * 0.72) * 0.105;
    halo.current!.rotation.y = t * 0.32;
  });
  return (
    <>
      <group ref={sky}>
        <Island x={-3.75} y={-2.37} z={-4.4} />
        <Island x={4.35} y={-2.1} z={-5.5} />
        {[-1, 1].map((i) => (
          <group key={i} position={[i * 2.45, i * 0.55 + 0.32, -4.8]}>
            {[-1, 0, 1].map((n) => (
              <mesh
                key={n}
                position={[n * 0.52, n ? 0 : 0.16, 0]}
                scale={[1.35, 1, 1]}
              >
                <sphereGeometry args={[n ? 0.33 : 0.48, 16, 10]} />
                <meshBasicMaterial color="#efffff" toneMapped={false} />
              </mesh>
            ))}
          </group>
        ))}
        {Array.from({ length: 26 }, (_, i) => (
          <mesh
            key={i}
            position={[
              Math.sin(i * 17) * 4,
              Math.cos(i * 32) * 2,
              -2 - (i % 4),
            ]}
            rotation={[0.4, i, i * 7]}
          >
            <boxGeometry args={[0.044, 0.115, 0.03]} />
            <meshBasicMaterial
              color={["#ff4f84", "#ffed60", "#fff", "#61fff4"][i % 4]}
            />
          </mesh>
        ))}
      </group>
      <mesh position-y={-0.99}>
        <cylinderGeometry args={[1.03, 0.88, 0.32, 64]} />
        <meshStandardMaterial color="#4341cd" />
      </mesh>
      <mesh position-y={-0.89}>
        <cylinderGeometry args={[1.045, 1.04, 0.067, 64]} />
        <meshBasicMaterial color="#57fffa" />
      </mesh>
      <mesh position-y={-0.829}>
        <cylinderGeometry args={[1, 1.045, 0.058, 64]} />
        <meshStandardMaterial color="#64dfff" />
      </mesh>
      <mesh position-y={-0.797} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.82, 0.86, 64]} />
        <meshBasicMaterial color="white" />
      </mesh>
      <group ref={halo}>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            position-y={-0.97}
            rotation={[-Math.PI / 2, 0, i * 2.094]}
          >
            <torusGeometry args={[0.995, 0.025, 6, 32, 1.3]} />
            <meshBasicMaterial color="#ffdd49" />
          </mesh>
        ))}
      </group>
    </>
  );
}

function Spinner() {
  const ref = useRef<Group>(null);
  useFrame(({ clock }) => {
    ref.current!.rotation.y = clock.elapsedTime * 1.3;
  });
  return (
    <group ref={ref} position-y={1.56}>
      <Foam size={[2.85, 0.28, 0.29]} tint={palette.pink} />
      {[-1, 1].map((d) => (
        <Foam
          key={d}
          size={[0.32, 0.32, 0.33]}
          at={[d * 0.91, 0, 0]}
          tint={palette.white}
        />
      ))}
      <mesh>
        <cylinderGeometry args={[0.25, 0.3, 0.54, 24]} />
        <meshStandardMaterial color={palette.purple} />
      </mesh>
    </group>
  );
}
