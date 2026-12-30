// Empaquetado de un personaje en GLB: esqueleto de seis huesos con pesos rígidos
// (un draw call), tres niveles de detalle que comparten vértices, atributos
// cuantizados y compresión EXT_meshopt_compression.
import * as T from "three";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
MeshoptSimplifier.useExperimentalFeatures = true;

/** El orden importa: el material del cliente reconoce Face por ser el hueso 1. */
const order = ["Chest", "Face", "ArmL", "ArmR", "LegL", "LegR"];
/** Triángulos objetivo de LOD1 y LOD2 (LOD0 es la malla completa). */
const targets = [3500, 1200];
/** Las posiciones van en int16 normalizado: ningún modelo pasa de este radio. */
const extent = 2.5;

/** Une las seis piezas en un único juego de vértices en espacio de modelo. */
function merge(parts) {
  const position = [],
    normal = [],
    color = [],
    uv = [],
    joint = [],
    indices = [];
  for (const [bone, part] of parts.entries()) {
    const base = joint.length,
      g = part.geometry;
    for (let i = 0; i < g.attributes.position.count; i++) {
      for (let k = 0; k < 3; k++) {
        position.push(
          g.attributes.position.array[i * 3 + k] + part.pivot.getComponent(k),
        );
        normal.push(g.attributes.normal.array[i * 3 + k]);
        color.push(g.attributes.color.array[i * 3 + k]);
      }
      uv.push(g.attributes.uv.array[i * 2], g.attributes.uv.array[i * 2 + 1]);
      joint.push(bone);
    }
    for (const i of g.index.array) indices.push(base + i);
  }
  return { position, normal, color, uv, joint, indices };
}

/** Descarta triángulos sin área y reparte un representante por punto repetido. */
function weld({ position, color, joint, indices }) {
  const seen = new Map(),
    rep = joint.map((bone, i) => {
      const key = [
        bone,
        ...position.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 2000)),
        ...color.slice(i * 3, i * 3 + 3).map((v) => Math.round(v * 24)),
      ].join();
      if (!seen.has(key)) seen.set(key, i);
      return seen.get(key);
    });
  const full = [],
    welded = [];
  for (let i = 0; i < indices.length; i += 3) {
    const tri = indices.slice(i, i + 3),
      [a, b, c] = tri.map((v) => rep[v]);
    if (a === b || b === c || a === c) continue;
    full.push(...tri);
    welded.push(a, b, c);
  }
  return { full: new Uint32Array(full), welded: new Uint32Array(welded) };
}

/** Todos los niveles reutilizan los vértices de LOD0: solo cambia el índice. */
function levels(mesh) {
  const { full, welded } = weld(mesh);
  const positions = new Float32Array(mesh.position),
    colors = new Float32Array(mesh.color);
  const simple = targets.map((target, level) => {
    const [out] = MeshoptSimplifier.simplifyWithAttributes(
      welded,
      positions,
      3,
      colors,
      3,
      [0.5, 0.5, 0.5],
      null,
      target * 3,
      // Error libre: manda el presupuesto. Prune retira motas invisibles de lejos.
      1,
      level ? ["Prune"] : [],
    );
    return out;
  });
  return [full, ...simple];
}

function glb(mesh, lods, parts, clips) {
  // Orden de vértices según LOD0: mejora la caché y la compresión.
  const [remap, unique] = MeshoptEncoder.reorderMesh(
    lods[0].slice(),
    true,
    true,
  );
  const first = lods[0].slice();
  MeshoptEncoder.reorderMesh(first, true, true);
  const indices = lods.map((list, level) =>
    level ? list.map((v) => remap[v]) : first,
  );
  if (indices.some((list) => list.some((v) => v >= unique)))
    throw Error("LOD con vértices ajenos a LOD0");

  const json = {
      asset: { version: "2.0", generator: "mbguy-rig" },
      extensionsUsed: ["EXT_meshopt_compression", "KHR_mesh_quantization"],
      extensionsRequired: ["EXT_meshopt_compression", "KHR_mesh_quantization"],
      scene: 0,
      scenes: [{ nodes: [] }],
      nodes: [],
      meshes: [],
      skins: [],
      materials: [{ pbrMetallicRoughness: { metallicFactor: 0 } }],
      accessors: [],
      bufferViews: [],
      animations: [],
    },
    chunks = [];
  let packed = 0,
    plain = 0;
  function view(data, stride, mode, target, filter) {
    const count = data.byteLength / stride;
    const bytes = MeshoptEncoder.encodeGltfBuffer(
      new Uint8Array(data.buffer, data.byteOffset, data.byteLength),
      count,
      stride,
      mode,
    );
    const def = {
      buffer: 1,
      byteOffset: plain,
      byteLength: data.byteLength,
      extensions: {
        EXT_meshopt_compression: {
          buffer: 0,
          byteOffset: packed,
          byteLength: bytes.length,
          byteStride: stride,
          count,
          mode,
          ...(filter && { filter }),
        },
      },
    };
    if (mode === "ATTRIBUTES" && target) def.byteStride = stride;
    if (target) def.target = target;
    const padded = new Uint8Array((bytes.length + 3) & ~3);
    padded.set(bytes);
    chunks.push(padded);
    packed += padded.length;
    plain += (data.byteLength + 3) & ~3;
    return json.bufferViews.push(def) - 1;
  }
  const accessor = (def) => json.accessors.push(def) - 1;

  // Atributos: int16 posición, int8 normal, uint8 color/huesos, uint16 UV.
  const moved = new Int32Array(unique);
  for (let i = 0; i < remap.length; i++)
    if (remap[i] !== 0xffffffff) moved[remap[i]] = i;
  function attribute(Type, size, componentType, type, normalized, value) {
    const stride = Math.ceil((size * Type.BYTES_PER_ELEMENT) / 4) * 4,
      step = stride / Type.BYTES_PER_ELEMENT,
      data = new Type(unique * step);
    for (let v = 0; v < unique; v++)
      for (let k = 0; k < size; k++) data[v * step + k] = value(moved[v], k);
    const def = {
      bufferView: view(data, stride, "ATTRIBUTES", 34962),
      componentType,
      count: unique,
      type,
      ...(normalized && { normalized }),
    };
    if (componentType === 5122) {
      def.min = [0, 1, 2].map((k) =>
        Math.min(...data.filter((_, i) => i % step === k)),
      );
      def.max = [0, 1, 2].map((k) =>
        Math.max(...data.filter((_, i) => i % step === k)),
      );
    }
    return accessor(def);
  }
  const attributes = {
    POSITION: attribute(Int16Array, 3, 5122, "VEC3", true, (i, k) =>
      Math.round((mesh.position[i * 3 + k] / extent) * 32767),
    ),
    NORMAL: attribute(Int8Array, 3, 5120, "VEC3", true, (i, k) =>
      Math.round(mesh.normal[i * 3 + k] * 127),
    ),
    COLOR_0: attribute(Uint8Array, 3, 5121, "VEC3", true, (i, k) =>
      Math.round(mesh.color[i * 3 + k] * 255),
    ),
    TEXCOORD_0: attribute(Uint16Array, 2, 5123, "VEC2", true, (i, k) =>
      Math.round(mesh.uv[i * 2 + k] * 65535),
    ),
    JOINTS_0: attribute(Uint8Array, 4, 5121, "VEC4", false, (i, k) =>
      k ? 0 : mesh.joint[i],
    ),
    WEIGHTS_0: attribute(Uint8Array, 4, 5121, "VEC4", true, (_, k) =>
      k ? 0 : 255,
    ),
  };

  // Nodos: los seis huesos conservan nombre y jerarquía; después los niveles.
  const nodes = new Map(parts.map((p, i) => [p.node, i]));
  for (const { node } of parts) {
    const def = { name: node.name, translation: node.position.toArray() };
    const children = node.children
      .filter((c) => nodes.has(c))
      .map((c) => nodes.get(c));
    if (children.length) def.children = children;
    json.nodes.push(def);
  }
  json.scenes[0].nodes = parts
    .map((p, i) => (nodes.has(p.node.parent) ? -1 : i))
    .filter((i) => i >= 0);
  const inverse = new Float32Array(16 * parts.length);
  for (const [i, { pivot }] of parts.entries())
    new T.Matrix4()
      .makeScale(extent, extent, extent)
      .setPosition(-pivot.x, -pivot.y, -pivot.z)
      .toArray(inverse, i * 16);
  json.skins.push({
    joints: parts.map((_, i) => i),
    inverseBindMatrices: accessor({
      bufferView: view(inverse, 64, "ATTRIBUTES"),
      componentType: 5126,
      count: parts.length,
      type: "MAT4",
    }),
  });
  for (const [level, list] of indices.entries()) {
    const data = Uint16Array.from(list);
    const id = accessor({
      bufferView: view(data, 2, "TRIANGLES", 34963),
      componentType: 5123,
      count: data.length,
      type: "SCALAR",
    });
    json.meshes.push({
      primitives: [{ attributes, indices: id, material: 0 }],
    });
    json.scenes[0].nodes.push(json.nodes.length);
    json.nodes.push({ name: "LOD" + level, mesh: level, skin: 0 });
  }

  // Animaciones: rotaciones en int16 con el filtro de cuaterniones.
  const times = new Map();
  for (const clip of clips) {
    const animation = { name: clip.name, channels: [], samplers: [] };
    for (const track of clip.tracks) {
      const [name, property] = track.name.split(".");
      const key = track.times.join();
      if (!times.has(key))
        times.set(
          key,
          accessor({
            bufferView: view(Float32Array.from(track.times), 4, "ATTRIBUTES"),
            componentType: 5126,
            count: track.times.length,
            type: "SCALAR",
            min: [track.times[0]],
            max: [track.times.at(-1)],
          }),
        );
      const count = track.times.length;
      let output;
      if (property === "quaternion") {
        const data = new Int16Array(
          MeshoptEncoder.encodeFilterQuat(
            Float32Array.from(track.values),
            count,
            8,
            12,
          ).buffer,
        );
        output = accessor({
          bufferView: view(data, 8, "ATTRIBUTES", undefined, "QUATERNION"),
          componentType: 5122,
          normalized: true,
          count,
          type: "VEC4",
        });
      } else
        output = accessor({
          bufferView: view(Float32Array.from(track.values), 12, "ATTRIBUTES"),
          componentType: 5126,
          count,
          type: "VEC3",
        });
      animation.channels.push({
        sampler: animation.samplers.length,
        target: {
          node: parts.findIndex((p) => p.node.name === name),
          path: property === "quaternion" ? "rotation" : "translation",
        },
      });
      animation.samplers.push({ input: times.get(key), output });
    }
    json.animations.push(animation);
  }
  json.buffers = [
    { byteLength: packed },
    {
      byteLength: plain,
      extensions: { EXT_meshopt_compression: { fallback: true } },
    },
  ];
  let text = JSON.stringify(json);
  text += " ".repeat((4 - (Buffer.byteLength(text) % 4)) % 4);
  const head = Buffer.alloc(20),
    bin = Buffer.alloc(8);
  head.write("glTF", 0);
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(28 + Buffer.byteLength(text) + packed, 8);
  head.writeUInt32LE(Buffer.byteLength(text), 12);
  head.write("JSON", 16);
  bin.writeUInt32LE(packed, 0);
  bin.write("BIN\0", 4);
  return Buffer.concat([head, Buffer.from(text), bin, ...chunks]);
}

/** `parts`: { node, pivot, geometry } por hueso; `clips`: AnimationClip[]. */
export function pack(parts, clips) {
  const sorted = order.map((name) => {
    const part = parts.find((p) => p.node.name === name);
    if (!part) throw Error("Falta el hueso " + name);
    return part;
  });
  const mesh = merge(sorted);
  const lods = levels(mesh);
  return {
    data: glb(mesh, lods, sorted, clips),
    triangles: lods.map((l) => l.length / 3),
  };
}
