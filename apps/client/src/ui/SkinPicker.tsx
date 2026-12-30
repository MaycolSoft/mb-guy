import { ArrowLeft, RotateCcw, Play, Check, Diamond } from "lucide-react";
import { Podium } from "./Podium.js";
import { useState, useRef, useEffect, type MutableRefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ACESFilmicToneMapping, Group, PMREMGenerator, MathUtils } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { skins, roster, type SkinId } from "shared/catalog";
import { Character, motions, type Motion } from "../scene/Character.js";

const rarity = ["Especial", "Épico", "Legendario"];
const colors = ["#65f5ec", "#dc9dff", "#ffd65e"];
const level = (id: SkinId) =>
  [
    "roca",
    "fenix",
    "samurai",
    "unicornio",
    "cristal",
    "nova",
    "cofre",
    "pavo",
    "saturno",
    "projectx",
  ].includes(id)
    ? 2
    : roster.indexOf(id) % 2;
function Studio() {
  const { scene, gl } = useThree();
  useEffect(() => {
    const room = new RoomEnvironment(),
      gen = new PMREMGenerator(gl);
    const env = gen.fromScene(room, 0.03, 0.1, 100, { size: 64 });
    scene.environment = env.texture;
    scene.environmentIntensity = 0.38;
    room.dispose();
    gen.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [scene, gl]);
  return (
    <>
      <directionalLight
        castShadow
        position={[-2, 5, 4]}
        intensity={2.35}
        shadow-mapSize={[512, 512]}
        shadow-normalBias={0.015}
        shadow-camera-left={-1.7}
        shadow-camera-right={1.7}
        shadow-camera-top={1.7}
        shadow-camera-bottom={-1.7}
      />
      <mesh receiveShadow rotation-x={-Math.PI / 2} position-y={-0.799}>
        <circleGeometry args={[1, 64]} />
        <shadowMaterial opacity={0.26} />
      </mesh>
    </>
  );
}
type Props = { id: SkinId; motion?: Motion; angle?: MutableRefObject<number> };
function Turntable({ id, motion, angle }: Props) {
  const ref = useRef<Group>(null);
  useFrame((_, dt) => {
    const g = ref.current!;
    g.rotation.y = MathUtils.damp(g.rotation.y, angle?.current ?? 0, 16, dt);
    g.scale.setScalar(MathUtils.damp(g.scale.x, 1, 14, dt));
  });
  return (
    <group ref={ref} scale={0.8}>
      <Character id={id} motion={() => motion ?? "Idle"} />
    </group>
  );
}
export function Preview({ id, angle, motion }: Props) {
  const drag = useRef<number | undefined>(undefined);
  return (
    <div
      className="world"
      onPointerDown={(e) => {
        if (!angle) return;
        drag.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (
          angle &&
          drag.current !== undefined &&
          e.currentTarget.hasPointerCapture(e.pointerId)
        ) {
          angle.current += (e.clientX - drag.current) * 0.021;
          drag.current = e.clientX;
        }
      }}
      onLostPointerCapture={() => (drag.current = undefined)}
    >
      <Canvas
        shadows={!!angle}
        dpr={[1, 1.75]}
        gl={{ antialias: true, toneMapping: ACESFilmicToneMapping }}
        camera={{ position: [0, 0.73, 4.5], rotation: [-0.175, 0, 0], fov: 34 }}
      >
        <hemisphereLight
          color="#fffaff"
          groundColor="#d9ccff"
          intensity={1.65}
        />
        <directionalLight position={[3, 3, -3]} color="#80edff" intensity={4} />
        <directionalLight position={[3, 1, 4]} color="#b0ceff" intensity={1} />
        {angle ? (
          <Studio />
        ) : (
          <directionalLight position={[-3, 5, 4]} intensity={2.6} />
        )}
        <Podium />
        <Turntable key={id} id={id} angle={angle} motion={motion} />
      </Canvas>
    </div>
  );
}
export function SkinPicker({
  id,
  select,
}: {
  id: SkinId;
  select: (k: SkinId) => void;
}) {
  const [current, pick] = useState(id),
    [action, act] = useState(0);
  const angle = useRef(0);
  // Cinco toques seguidos en el contador equipan la skin secreta.
  const taps = useRef({ n: 0, at: 0 }).current;
  function knock() {
    const now = performance.now();
    taps.n = now - taps.at < 1500 ? taps.n + 1 : 1;
    taps.at = now;
    if (taps.n === 5) select("projectx");
  }
  useEffect(() => {
    document
      .querySelector(".collection [aria-pressed=true]")
      ?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <section className="hub wardrobe">
      <div className="model">
        <Preview id={current} angle={angle} motion={motions[action]} />
        <div className="caption">
          <span style={{ color: colors[level(current)] }}>
            <Diamond size={14} /> {rarity[level(current)]}
          </span>
          {skins[current].name}
        </div>
        <div className="spin">
          <button
            onClick={() =>
              (angle.current =
                Math.round(angle.current / (2 * Math.PI)) * 2 * Math.PI)
            }
          >
            <RotateCcw /> Frente
          </button>
          <button onClick={() => act((action + 1) % motions.length)}>
            <Play />{" "}
            {
              [
                "Reposo",
                "Caminar",
                "Correr",
                "Saltar",
                "Caer",
                "Aterrizar",
                "Victoria",
                "Gesto",
              ][action]
            }
          </button>
        </div>
      </div>
      <div className="collection">
        <div className="bar">
          <button aria-label="Volver" onClick={() => select(id)}>
            <ArrowLeft />
          </button>
          Personajes
          <button className="tally" onClick={knock}>
            {roster.length}
          </button>
        </div>
        <div className="cards">
          {roster.map((k) => (
            <button
              key={k}
              aria-pressed={k === current}
              aria-label={skins[k].name + " · " + rarity[level(k)]}
              style={{ borderBottomColor: colors[level(k)] }}
              onClick={() => {
                angle.current = 0;
                act(0);
                pick(k);
              }}
            >
              <img loading="lazy" src={"/models/" + k + ".webp"} alt="" />
              {k === id && <Check />}
              {skins[k].name}
            </button>
          ))}
        </div>
        <button className="gold" onClick={() => select(current)}>
          {current === id ? (
            <>
              <Check /> Equipado
            </>
          ) : (
            "Equipar " + skins[current].name
          )}
        </button>
      </div>
    </section>
  );
}
