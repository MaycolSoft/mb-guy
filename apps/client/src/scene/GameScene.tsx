import { DirectionalLight, ACESFilmicToneMapping } from "three";
import { createContext, useContext, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ReactNode, RefObject } from "react";
import { Horizon } from "./Horizon.js";
import { theme } from "./themes/index.js";
const Lite = createContext(false);
/** Modo ligero: elegido al entrar o fijado al bajar la resolución. Solo dentro del Canvas. */
export const useLite = () => useContext(Lite);
function Quality({ lite, children }: { lite: boolean; children: ReactNode }) {
  const low = useThree(({ viewport }) => viewport.dpr < 1);
  const [dropped, latch] = useState(false);
  // Una sola dirección: no parpadea aunque la resolución se recupere.
  if (low && !dropped) latch(true);
  return (
    <Lite.Provider value={lite || dropped || low}>{children}</Lite.Provider>
  );
}
/** Quita las sombras si baja la resolución; solo las devuelve una vez. */
export function useShadowGate(light: RefObject<DirectionalLight | null>) {
  const gate = useRef({ on: true, drops: 0 }).current;
  useFrame(({ viewport }) => {
    if (gate.on && viewport.dpr < 1) {
      gate.on = false;
      gate.drops++;
    } else if (
      !gate.on &&
      gate.drops < 2 &&
      viewport.dpr >= viewport.initialDpr
    )
      gate.on = true;
    light.current!.castShadow = gate.on;
  });
}
function Budget() {
  const stats = useRef({ frames: 0, seconds: 0 });
  useFrame(({ viewport, setDpr }, dt) => {
    const sample = stats.current;
    sample.frames++;
    sample.seconds += dt;
    if (sample.seconds < 1.8) return;
    const fps = sample.frames / sample.seconds;
    if (!document.hidden) {
      if (fps < 44 && viewport.dpr > 0.75)
        setDpr(Math.max(0.75, viewport.dpr - 0.15));
      else if (fps > 57 && viewport.dpr < viewport.initialDpr)
        setDpr(Math.min(viewport.initialDpr, viewport.dpr + 0.05));
    }
    sample.frames = sample.seconds = 0;
  });
  return null;
}
function Sun() {
  const light = useRef<DirectionalLight>(null);
  useShadowGate(light);
  useFrame(({ camera }) => {
    const sun = light.current!;
    sun.target.position.copy(camera.position);
    sun.target.position.z -= 7;
    sun.target.updateMatrixWorld();
    sun.position.copy(sun.target.position);
    sun.position.x += 7;
    sun.position.y += 14;
    sun.position.z += 4;
  });
  return (
    <directionalLight
      ref={light}
      color={theme.light.sun}
      intensity={theme.light.sunIntensity}
      shadow-mapSize={[1024, 1024]}
      shadow-normalBias={0.045}
      shadow-camera-left={-15}
      shadow-camera-right={15}
      shadow-camera-top={15}
      shadow-camera-bottom={-15}
      shadow-camera-far={48}
    />
  );
}
export function GameScene({
  children,
  lite = false,
}: {
  children: ReactNode;
  lite?: boolean;
}) {
  return (
    <Canvas
      gl={{ antialias: !lite, toneMapping: ACESFilmicToneMapping }}
      shadows={!lite}
      resize={{ offsetSize: true }}
      dpr={
        lite ? 0.8 : [1, matchMedia("(pointer: coarse)").matches ? 1.2 : 1.25]
      }
      camera={{ position: [0, 5, 7], fov: 60 }}
      fallback={<p>Activa WebGL 2 para jugar</p>}
    >
      <fog
        attach="fog"
        args={[theme.fog.color, theme.fog.near, theme.fog.far]}
      />
      <hemisphereLight
        color={theme.light.ambient}
        groundColor={theme.light.ground}
        intensity={theme.light.ambientIntensity}
      />
      {lite ? (
        <directionalLight
          position={[6, 10, 5]}
          color={theme.light.sun}
          intensity={theme.light.sunIntensity}
        />
      ) : (
        <Sun />
      )}
      <Budget />
      <Quality lite={lite}>
        <Horizon />
        {children}
      </Quality>
    </Canvas>
  );
}
