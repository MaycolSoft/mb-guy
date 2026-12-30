import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { skins, roster } from "shared/catalog";
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
renderer.setSize(480, 480);
renderer.toneMapping = T.ACESFilmicToneMapping;
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(34, 1, 0.1, 10);
camera.position.set(0, 1.34, 3.52);
camera.lookAt(0, 0.97, 0);
scene.add(new T.HemisphereLight(0xfffaff, 0xd9ccff, 1.75));
for (const [x, y, z, c, i] of [
  [-3, 5, 4, 0xfff2d9, 2.6],
  [3, 3, -3, 0x80edff, 4],
  [3, 1, 4, 0xb0ceff, 1],
]) {
  const l = new T.DirectionalLight(c, i);
  l.position.set(x, y, z);
  scene.add(l);
}
const draw = async (id) => {
  const { scene: obj, animations } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync("/models/" + id + ".glb");
  if (animations.length !== 8) throw Error(id);
  for (const level of [1, 2])
    obj.getObjectByName("LOD" + level).visible = false;
  scene.add(obj);
  obj.rotation.y = -0.32;
  renderer.render(scene, camera);
  scene.remove(obj);
  obj.traverse((o) => {
    o.geometry?.dispose();
    o.material?.dispose();
  });
  return renderer.domElement.toDataURL("image/webp", 0.94).split(",")[1];
};

for (const id of roster) {
  const skin = skins[id];
  const link = document.createElement("a");
  link.href = "data:image/webp;base64," + (await draw(id));
  link.download = id + ".webp";
  const img = new Image(140, 140);
  img.src = link.href;
  link.append(img, skin.name);
  document.body.append(link);
}
renderer.dispose();
