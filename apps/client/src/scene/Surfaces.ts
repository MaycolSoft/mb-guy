import {
  BoxGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Matrix4,
  RepeatWrapping,
  SRGBColorSpace,
} from "three";
import type { Block } from "shared/catalog";
import { theme } from "./themes/index.js";

const cache = new Map<string, CanvasTexture>();
function paint(
  key: string,
  size: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  let texture = cache.get(key);
  if (texture) return texture;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d")!);
  texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  cache.set(key, texture);
  return texture;
}

/** Paneles estructurales en gris claro; el material pone el color. */
export function surface(pattern: "track" | "ice" | "hazard") {
  const map = paint(pattern, 256, (ctx) => {
    if (pattern === "hazard") {
      ctx.fillStyle = theme.colors.obstacle;
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = theme.colors.structure;
      ctx.lineWidth = 46;
      for (let x = -256; x < 512; x += 128) {
        ctx.beginPath();
        ctx.moveTo(x, 280);
        ctx.lineTo(x + 304, -24);
        ctx.stroke();
      }
      return;
    }
    ctx.fillStyle = "#eef2f8";
    ctx.fillRect(0, 0, 256, 256);
    // Junta del panel y bisel interior.
    ctx.strokeStyle = "#a9b4c8";
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, 256, 256);
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.strokeRect(9, 9, 238, 238);
    if (pattern === "ice") {
      ctx.lineWidth = 9;
      for (const x of [20, 70, 190]) {
        ctx.beginPath();
        ctx.moveTo(x, 236);
        ctx.lineTo(x + 60, 176);
        ctx.stroke();
      }
      return;
    }
    ctx.fillStyle = "#bcc6d8";
    for (const x of [26, 230])
      for (const y of [26, 230]) ctx.fillRect(x - 5, y - 5, 10, 10);
    // Rejilla integrada.
    for (let i = 0; i < 4; i++) ctx.fillRect(100 + i * 15, 214, 7, 22);
  });
  map.wrapS = map.wrapT = RepeatWrapping;
  return map;
}

/** Símbolo de casilla: sin descubrir, segura o caída. */
export function mark(state: 0 | 1 | 2) {
  return paint("mark" + state, 128, (ctx) => {
    ctx.strokeStyle = state ? "#ffffff" : theme.colors.structure;
    ctx.lineWidth = state ? 17 : 9;
    const line = (...p: number[]) => {
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
      ctx.stroke();
    };
    if (state === 1) {
      // Doble galón hacia delante.
      line(26, 68, 64, 32, 102, 68);
      line(26, 104, 64, 68, 102, 104);
    } else if (state === 2) {
      line(28, 28, 100, 100);
      line(100, 28, 28, 100);
    } else {
      line(64, 34, 94, 64, 64, 94, 34, 64, 64, 34, 80, 50);
      for (const x of [12, 116])
        for (const y of [12, 116])
          line(x, y + (y < 64 ? 20 : -20), x, y, x + (x < 64 ? 20 : -20), y);
    }
  });
}

/** Matriz de un bloque: centro e inclinación de la colisión. */
export const placed = (b: Block) =>
  new Matrix4().makeRotationX(b.rotation).setPosition(...b.center);
/** Cubierta de panel con la medida exacta de la colisión, teñida en los vértices. */
export function deck(b: Block, color: string) {
  const [x, y, z] = b.size;
  const g = new BoxGeometry(x, y, z),
    uv = g.attributes.uv!;
  const repeats = (distance: number) => Math.max(1, Math.round(distance / 2.5));
  for (let i = 0; i < uv.count; i++) {
    const face = Math.floor(i / 4);
    uv.setXY(
      i,
      uv.getX(i) * repeats(face < 2 ? z : x),
      uv.getY(i) * repeats(face === 2 || face === 3 ? z : y),
    );
  }
  const tint = new Color(color),
    data = new Float32Array(g.attributes.position!.count * 3);
  for (let i = 0; i < data.length; i += 3) tint.toArray(data, i);
  g.setAttribute("color", new Float32BufferAttribute(data, 3));
  return g.applyMatrix4(placed(b));
}
