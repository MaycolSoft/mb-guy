import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Pickup, Point } from "shared/air";

// Vida, escudo y turbo: color y símbolo.
const colors = ["#ff4f6d", "#3df0ff", "#ffd21f"],
  icons = ["+", "◆", "»"];

/** Una malla instanciada por tipo: tres llamadas de dibujo en total. */
export function airPickups() {
  const shapes = [
    mergeGeometries([new T.BoxGeometry(18, 6, 6), new T.BoxGeometry(6, 18, 6)]),
    new T.OctahedronGeometry(11),
    mergeGeometries([
      new T.ConeGeometry(9, 12, 8).translate(0, 7, 0),
      new T.ConeGeometry(9, 12, 8).translate(0, -3, 0),
    ]),
  ];
  const materials = colors.map(
    (color) => new T.MeshBasicMaterial({ color, fog: false }),
  );
  const meshes = shapes.map((g, i) => {
    const m = new T.InstancedMesh(g, materials[i], 12);
    m.frustumCulled = false;
    m.count = 0;
    return m;
  });
  const group = new T.Group().add(...meshes);
  const item = new T.Object3D();
  return {
    group,
    update(list: Pickup[] | undefined, now: number) {
      for (const m of meshes) m.count = 0;
      for (const p of list ?? []) {
        const m = meshes[p.kind];
        item.position.set(p.x, p.y + Math.sin(now * 0.003 + p.id) * 3, p.z);
        item.rotation.y = now * 0.002 + p.id;
        item.updateMatrix();
        m.setMatrixAt(m.count++, item.matrix);
      }
      for (const m of meshes) m.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      for (const m of meshes) m.dispose();
      for (const x of [...shapes, ...materials]) x.dispose();
    },
  };
}

const screen = new T.Vector3();

/** Señal en pantalla para verlos de lejos. */
export function pickupMarkers(
  ctx: CanvasRenderingContext2D,
  cam: T.Camera,
  list: Pickup[] | undefined,
  focus: Point,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.font = "bold 12px system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const p of list ?? []) {
    const d = Math.hypot(p.x - focus.x, p.y - focus.y, p.z - focus.z);
    // De cerca basta con el objeto; muy lejos queda el radar.
    if (d < 220 || d > 1800) continue;
    screen.copy(p).project(cam);
    if (screen.z > 1 || Math.abs(screen.x) > 1 || Math.abs(screen.y) > 1)
      continue;
    const x = ((1 + screen.x) * w) / 2,
      y = ((1 - screen.y) * h) / 2;
    ctx.fillStyle = colors[p.kind];
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0b1238";
    ctx.fillText(icons[p.kind], x, y);
  }
  ctx.restore();
}

/** Cuadrados en el radar, ya en coordenadas del mundo. */
export function pickupDots(
  ctx: CanvasRenderingContext2D,
  list: Pickup[] | undefined,
  scale: number,
) {
  const size = 6 / scale;
  for (const p of list ?? []) {
    ctx.fillStyle = colors[p.kind];
    ctx.fillRect(p.x - size / 2, p.z - size / 2, size, size);
  }
}
