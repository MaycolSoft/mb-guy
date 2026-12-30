import { useLayoutEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, Object3D, type InstancedMesh } from "three";
import { senda, templeGates, type Triple } from "shared/catalog";
import { useLite } from "./GameScene.js";

const [jade, sand, gold] = senda.palette;
const shadow = "#372044";
const stone = "#7e5161";
const mint = "#4ff5c1";
const coral = "#ff6543";
type Carving = { center: Triple; size: Triple; tint: string; tilt?: number };

function ruins(lite: boolean) {
  const pieces: Carving[] = [];
  function carve(center: Triple, size: Triple, tint: string, tilt = 0) {
    pieces.push({ center, size, tint, tilt });
  }
  for (const { z, halfWidth, height } of templeGates) {
    // Dintel elevado para que la cámara pueda pasar por debajo.
    const width = halfWidth * 2 + 4;
    carve([0, height + 0.45, z], [width, 0.9, 2], stone);
    carve([0, height + 1, z], [width + 0.5, 0.25, 2.2], gold);
    carve([0, height + 1.45, z], [5, 0.65, 1.8], jade);
    carve([0, height + 1.9, z], [3.4, 0.4, 1.6], sand);
    carve([0, height + 1.05, z + 1.25], [1.6, 1.6, 0.45], gold, Math.PI / 4);
    carve([0, height + 1.05, z + 1.55], [0.85, 0.85, 0.22], mint, Math.PI / 4);
    for (const side of [-1, 1]) {
      const x = side * (halfWidth + 1);
      carve([x, height / 2, z], [1.7, height + 2, 1.75], stone);
      carve([x, 2, z], [2, 0.85, 2], sand);
      carve([x, height - 0.55, z], [2.05, 0.7, 2.05], jade);
      carve([x, height - 0.95, z], [1.9, 0.18, 1.9], gold);
      carve([x, 4.6, z + 0.9], [0.44, 3.5, 0.16], jade);
      carve([x, 4.6, z + 1], [0.48, 0.48, 0.14], mint, Math.PI / 4);
      if (lite) continue;
      for (let i = 0; i < 4; i++) {
        const dx = side * (2.25 + i * 1.35);
        carve([dx, height + 0.45, z + 1.05], [0.65, 0.38, 0.16], i % 2 ? gold : mint);
      }
    }
  }
  // La cara de cada guardián encaja en la cara frontal del muro.
  for (const wall of senda.blocks) {
    if (wall.id !== "wallSun" && wall.id !== "wallIdol") continue;
    const [x, y, z] = wall.center;
    const front = z + wall.size[2] / 2;
    const width = wall.size[0];
    carve([x, y, front + 0.05], [width - 0.2, 2.4, 0.1], shadow);
    carve([x, y + 1, front + 0.16], [width - 0.3, 0.34, 0.12], gold);
    carve([x, y + 0.1, front + 0.21], [0.42, 1.25, 0.3], sand);
    carve([x, y - 0.75, front + 0.13], [1.5, 0.32, 0.15], coral);
    for (const side of [-1, 1]) {
      const eye = x + side * width * 0.24;
      carve([eye, y + 0.47, front + 0.18], [width * 0.26, 0.48, 0.2], gold, side * 0.2);
      carve([eye, y + 0.39, front + 0.31], [0.42, 0.36, 0.1], mint);
      carve([eye, y - 0.5, front + 0.13], [0.34, 0.5, 0.14], jade);
    }
  }
  // Pirámides escalonadas al fondo del barranco.
  for (const side of [-1, 1]) {
    for (const z of [-38, -85, -140]) {
      for (let tier = 0; tier < 6; tier++) {
        const size = 18 - tier * 2.5;
        carve([side * 23, tier * 1.8 - 1, z], [size, 1.82, size], tier % 2 ? stone : sand);
      }
      carve([side * 23, 10.8, z], [3.4, 2.2, 3.4], jade);
      carve([side * 23, 12, z], [4.6, 0.4, 4.6], gold);
    }
  }
  return pieces;
}
const detailed = ruins(false);
const simple = ruins(true);

export function Temple({ tick }: { tick: () => number }) {
  const pieces = useLite() ? simple : detailed;
  const masonry = useRef<InstancedMesh>(null);
  const torches = useRef<InstancedMesh>(null);
  const flame = useRef(new Object3D()).current;
  useLayoutEffect(() => {
    const mesh = masonry.current!;
    const block = new Object3D();
    const paint = new Color();
    pieces.forEach(({ center, size, tint, tilt }, index) => {
      block.position.set(...center);
      block.scale.set(...size);
      block.rotation.z = tilt ?? 0;
      block.updateMatrix();
      mesh.setMatrixAt(index, block.matrix);
      mesh.setColorAt(index, paint.set(tint));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [pieces]);
  useFrame(() => {
    const mesh = torches.current!;
    const t = tick() / 12;
    templeGates.forEach(({ z, halfWidth }, i) => {
      for (const side of [-1, 1]) {
        const pulse = Math.sin(t + i + side);
        flame.position.set(side * (halfWidth + 1), 5.3 + pulse * 0.08, z + 1.35);
        flame.rotation.y = t * 0.4;
        flame.scale.set(0.36, 0.57 + pulse * 0.1, 0.36);
        flame.updateMatrix();
        mesh.setMatrixAt(i * 2 + Number(side > 0), flame.matrix);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh key={pieces.length} ref={masonry} args={[undefined, undefined, pieces.length]}>
        <boxGeometry />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
      <instancedMesh ref={torches} args={[undefined, undefined, templeGates.length * 2]}>
        <octahedronGeometry />
        <meshBasicMaterial color="#ffbc31" />
      </instancedMesh>
    </>
  );
}
