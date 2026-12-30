import * as T from "three";
import type { Pilot } from "shared/air";

type Part = {
  kind: "flap" | "aileron" | "elevator";
  side: number;
  at: T.Vector3;
  sweep: number;
  size: T.Vector3;
};
// Bisagras medidas sobre el borde trasero de cada modelo de airScene.
const parts: Part[][] = [0, 1].map((jet) => {
  const slope = jet ? (2.1 - 3.9) / 6 : (3.2 - 3.9) / 7.5;
  return [-1, 1].flatMap((side) => {
    const wing = (kind: Part["kind"], x: number, width: number): Part => ({
      kind,
      side,
      at: new T.Vector3(side * x, 0.09, 3.35 + slope * x),
      sweep: Math.atan(-side * slope),
      size: new T.Vector3(width, 0.16, 1.25),
    });
    return [
      wing("flap", jet ? 2.6 : 3.1, jet ? 1.8 : 2.3),
      wing("aileron", jet ? 4.6 : 5.7, jet ? 1.7 : 2.2),
      {
        kind: "elevator" as const,
        side,
        at: new T.Vector3(side * 1.8, 0, 5.7),
        sweep: -side * 0.34,
        size: new T.Vector3(3.1, 0.18, 1),
      },
    ];
  });
});

/** Superficies móviles de varios aviones en una sola llamada de dibujo. */
export function surfaces(planes: number) {
  const geometry = new T.BoxGeometry(1, 1, 1).translate(0, 0, 0.5),
    material = new T.MeshLambertMaterial(),
    mesh = new T.InstancedMesh(geometry, material, planes * 6);
  mesh.frustumCulled = false;
  const colors = [new T.Color(0xff5028), new T.Color(0x00f6df)];
  // El color por instancia debe existir antes de compilar el material.
  for (let i = 0; i < planes * 6; i++) mesh.setColorAt(i, colors[0]!);
  const eased = new Map<number, { flap: number; roll: number; lift: number }>();
  const base = new T.Matrix4(),
    local = new T.Matrix4(),
    rotation = new T.Quaternion(),
    euler = new T.Euler(),
    one = new T.Vector3(1, 1, 1);
  let count = 0;
  return {
    mesh,
    begin() {
      count = 0;
    },
    add(p: Pilot, position: T.Vector3, facing: T.Quaternion, dt: number) {
      let now = eased.get(p.id);
      if (!now) eased.set(p.id, (now = { flap: 0, roll: 0, lift: 0 }));
      const k = 1 - Math.exp(-dt * 12);
      now.flap += (Number(p.flap) - now.flap) * k;
      now.roll += ((p.trick === 2 ? p.rollDir : p.bank) - now.roll) * k;
      now.lift += (p.climbRate - now.lift) * k;
      base.compose(position, facing, one);
      for (const part of parts[p.jet]!) {
        // Ángulo positivo: el borde trasero baja.
        const angle =
          part.kind === "flap"
            ? now.flap * 0.7
            : part.kind === "aileron"
              ? -part.side * now.roll * 0.5
              : -Math.max(-1, Math.min(1, now.lift)) * 0.5;
        rotation.setFromEuler(euler.set(angle, part.sweep, 0, "YXZ"));
        local.compose(part.at, rotation, part.size);
        mesh.setMatrixAt(count, local.premultiply(base));
        mesh.setColorAt(count++, colors[p.jet]!);
      }
    },
    end() {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
      mesh.dispose();
    },
  };
}
