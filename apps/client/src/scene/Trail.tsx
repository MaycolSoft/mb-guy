import { useFrame } from "@react-three/fiber";
import { Color, Matrix4, Vector3, type Group, type InstancedMesh } from "three";
import { useMemo, useRef, type RefObject } from "react";
import type { Motion } from "./Character.js";

export function Trail({
  target,
  motion,
}: {
  target: RefObject<Group | null>;
  motion: RefObject<Motion>;
}) {
  const ref = useRef<InstancedMesh>(null);
  const pool = useMemo(
    () => ({
      parts: Array.from({ length: 96 }, () => ({
        p: new Vector3(),
        v: new Vector3(),
        age: 0,
        life: 0,
        color: new Color(),
      })),
      m: new Matrix4(),
      size: new Vector3(),
      next: 0,
      delay: 0,
      last: "Idle",
    }),
    [],
  );
  useFrame((_, dt) => {
    const mesh = ref.current!,
      g = target.current;
    if (!g) return;
    const win = motion.current === "Victory",
      land = motion.current === "Land";
    pool.delay -= dt;
    const count =
      pool.last !== motion.current && win
        ? 88
        : pool.last !== motion.current && land
          ? 11
          : motion.current === "Run" && pool.delay < 0
            ? 2
            : 0;
    pool.last = motion.current;
    if (count) pool.delay = 0.08;
    for (let i = 0; i < count; i++) {
      const part = pool.parts[pool.next++ % pool.parts.length];
      part.age = 0;
      part.life = win ? 2 : 0.35;
      const a = Math.random() * 6.28,
        speed = win ? 4 : land ? 2.4 : 0.9;
      part.p.copy(g.position);
      part.p.y += win ? 0.25 : -0.72;
      part.v.set(
        Math.sin(a) * speed,
        win ? 4 + Math.random() * 4 : 1.1,
        Math.cos(a) * speed,
      );
      part.color.set(
        win ? ["#ff3981", "#46cde9", "#ffd239", "#f5faff"][i % 4] : "#e3faff",
      );
    }
    let n = 0;
    for (const p of pool.parts) {
      if (p.age >= p.life) continue;
      p.age += dt;
      p.v.y -= dt * 8;
      p.p.addScaledVector(p.v, dt);
      const k = Math.max(0, 1 - p.age / p.life);
      mesh.setMatrixAt(
        n,
        pool.m
          .makeRotationZ(p.age * 8 + n)
          .scale(pool.size.set(k, k * (win ? 2.5 : 1), k))
          .setPosition(p.p),
      );
      mesh.setColorAt(n++, p.color);
    }
    mesh.count = n;
    if (n) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  });
  return (
    <instancedMesh
      ref={ref}
      frustumCulled={false}
      args={[undefined, undefined, 96]}
    >
      <boxGeometry args={[0.11, 0.11, 0.04]} />
      <meshBasicMaterial transparent opacity={0.8} depthWrite={false} />
    </instancedMesh>
  );
}
