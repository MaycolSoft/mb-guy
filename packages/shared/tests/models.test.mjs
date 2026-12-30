import { readFile } from "node:fs/promises";
import test from "node:test";
import assert from "node:assert/strict";
import { skins, roster } from "shared/catalog";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { AnimationMixer, Box3 } from "three";
test("Catálogo · recursos, escala y ocho animaciones por personaje", async () => {
  const unique = new Set();
  for (const id of roster) {
    const { model } = skins[id];
    const url = new URL(
      "../../../apps/client/public/models/" + model,
      import.meta.url,
    );
    const glb = await readFile(new URL(url.href + ".glb"));
    const thumb = await readFile(new URL(url.href + ".webp"));
    assert.equal(thumb.toString("ascii", 8, 12), "WEBP", id);
    assert(!unique.has(model));
    unique.add(model);
    const { scene, animations } = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .parseAsync(
        glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length),
        "",
      );
    // Un esqueleto y tres niveles (un draw call cada uno) sobre los mismos vértices.
    const lods = [0, 1, 2].map((i) => scene.getObjectByName("LOD" + i));
    const triangles = lods.map((m) => m.geometry.index.count / 3);
    assert(lods.every((m) => m.isSkinnedMesh && m.skeleton.bones.length === 6));
    assert(triangles[1] >= 3000 && triangles[1] <= 4000, id + " " + triangles);
    assert(triangles[2] >= 800 && triangles[2] <= 1500, id + " " + triangles);
    assert.equal(
      lods[2].geometry.attributes.position,
      lods[0].geometry.attributes.position,
    );
    scene.updateMatrixWorld();
    const box = new Box3().setFromObject(scene, true);
    assert(
      Math.abs(box.min.y) < 0.055 && box.max.y > 1.55 && box.max.y < 2.1,
      id,
    );
    const mixer = new AnimationMixer(scene);
    for (const name of [
      "Idle",
      "Walk",
      "Run",
      "Jump",
      "Fall",
      "Land",
      "Victory",
      "Emote",
    ]) {
      const clip = animations.find((c) => c.name === name);
      assert(clip?.validate(), id + " " + name);
      for (const t of clip.tracks)
        assert(scene.getObjectByName(t.name.split(".")[0]), t.name);
      mixer.clipAction(clip).play();
      mixer.update(clip.duration * 0.38);
      scene.updateMatrixWorld();
      scene.traverse((o) =>
        assert(o.matrixWorld.elements.every(Number.isFinite), id),
      );
      mixer.stopAllAction();
    }
    mixer.uncacheRoot(scene);
  }
});
test("Project X · secreta, con esqueleto y sus animaciones", async () => {
  assert(!roster.includes("projectx") && Object.hasOwn(skins, "projectx"));
  const url = "../../../apps/client/public/models/projectx.";
  const glb = await readFile(new URL(url + "glb", import.meta.url));
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
  assert(json.skins.length);
  for (const name of ["Idle", "Walk", "Run"])
    assert(
      json.animations.some((a) => a.name === name),
      name,
    );
  const thumb = await readFile(new URL(url + "webp", import.meta.url));
  assert.equal(thumb.toString("ascii", 8, 12), "WEBP");
});
