import { useMemo, useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { launches } from "shared/catalog";
import { useLite } from "./GameScene.js";
import { theme } from "./themes/index.js";
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  TorusGeometry,
  type BufferGeometry,
  type Group,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Lotes estáticos para mantener pocas llamadas de dibujo en teléfonos.
function scenery() {
  const parts: BufferGeometry[] = [];
  function add(
    g: BufferGeometry,
    color: string,
    x: number,
    y: number,
    z: number,
  ) {
    parts.push(tinted(g, color).translate(x, y, z));
  }
  const { energy, structure, platform } = theme.colors,
    { trim } = theme.distant;
  launches.forEach((z, i) => {
    for (const x of [-3, 0, 3])
      for (const side of [-1, 1]) {
        add(
          new BoxGeometry(1.5, 0.04, 0.42).rotateY(-side * 0.6),
          "white",
          x + side * 0.58,
          2.03,
          z,
        );
      }
    // Aros finos que marcan la trayectoria del lanzamiento.
    for (const d of [6, 12, 18]) {
      const t = d / 15;
      add(
        new TorusGeometry(4, 0.13, 6, 36),
        d === 12 ? trim : energy,
        0,
        2.8 + 16 * t - 10 * t * t,
        z - d + 2,
      );
    }
    for (const sign of [-1, 1]) {
      // Torre de guía junto a cada plataforma, fuera de la zona pisable.
      const x = sign * 7.6;
      add(new CylinderGeometry(0.26, 0.45, 6.4, 6), trim, x, 2.6, z - 25);
      add(
        new CylinderGeometry(0.45, 0.05, 1.3, 6),
        structure,
        x,
        -1.25,
        z - 25,
      );
      for (const y of [1.4, 4.4])
        add(new CylinderGeometry(0.52, 0.52, 0.22, 6), platform, x, y, z - 25);
      add(new CylinderGeometry(0.34, 0.34, 0.3, 6), energy, x, 5.95, z - 25);
      // Estación baja y apartada: se lee como fondo, no como suelo.
      const bx = sign * (19 + i),
        bz = z + (sign === 1 ? 3 : -11);
      add(new CylinderGeometry(3, 2.4, 0.8, 6), trim, bx, -5, bz);
      add(new CylinderGeometry(2.4, 0.5, 3.4, 6), platform, bx, -7.1, bz);
      add(new CylinderGeometry(0.45, 0.8, 3.6, 6), structure, bx, -2.9, bz);
      add(
        new TorusGeometry(3.6, 0.12, 4, 24).rotateX(Math.PI / 2),
        energy,
        bx,
        -5,
        bz,
      );
    }
  });
  const result = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return result;
}
function tinted(g: BufferGeometry, color: string) {
  const c = new Color(color),
    values = [];
  for (let i = 0; i < g.attributes.position.count; i++)
    values.push(c.r, c.g, c.b);
  return g.setAttribute("color", new Float32BufferAttribute(values, 3));
}
// Turbina de guiado: aro y tres palas estrechas.
function turbine() {
  const { energy, structure } = theme.colors,
    { trim } = theme.distant;
  const parts: BufferGeometry[] = [0, 1, 2].map((i) =>
    tinted(
      new BoxGeometry(0.42, 2.5, 0.14)
        .translate(0, 1.55, 0)
        .rotateZ((i * 2 * Math.PI) / 3),
      trim,
    ),
  );
  parts.push(tinted(new TorusGeometry(3.1, 0.16, 6, 32), energy));
  parts.push(
    tinted(
      new CylinderGeometry(0.55, 0.55, 0.6, 8).rotateX(Math.PI / 2),
      structure,
    ),
  );
  const result = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return result;
}
export function SkyPark() {
  const lite = useLite();
  const geometry = useMemo(scenery, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const blades = useMemo(turbine, []);
  useEffect(() => () => blades.dispose(), [blades]);
  const rotors = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (lite) return;
    for (const child of rotors.current!.children)
      child.rotation.z = clock.elapsedTime * 0.7;
  });
  return (
    <>
      <mesh geometry={geometry}>
        <meshLambertMaterial vertexColors flatShading />
      </mesh>
      <group ref={rotors}>
        {launches.map((z) => (
          <mesh key={z} position={[11, 3, z - 4]} geometry={blades}>
            <meshLambertMaterial vertexColors flatShading />
          </mesh>
        ))}
      </group>
    </>
  );
}
