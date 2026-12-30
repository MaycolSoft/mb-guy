import { useFrame } from "@react-three/fiber";
import { jumpSound } from "../sound.js";
import { Simulation, type SkinId, type MapId } from "shared";
import { useEffect, useMemo } from "react";
import type { useControls } from "../input/useControls.js";
import { Course } from "./Course.js";
import { Avatar } from "./Avatar.js";
let previousLane: number | undefined;
export function Practice({
  skinId,
  mapId,
  controls,
  finish,
}: {
  skinId: SkinId;
  mapId: MapId;
  controls: ReturnType<typeof useControls>;
  finish: (value: boolean) => void;
}) {
  const [sim, p] = useMemo(() => {
    const s = new Simulation(mapId, false, previousLane);
    return [s, s.add("me", 2)] as const;
  }, [mapId]);
  useEffect(() => {
    if (sim.mapId === "fuga") previousLane = sim.crossing(0)[0];
    return () => sim.dispose();
  }, [sim]);
  useFrame((_, dt) => {
    p.input = controls.input;
    const jumps = p.jumps;
    sim.advance(dt);
    controls.updateAction(p.landing, p.diving);
    if (p.jumps !== jumps) jumpSound();
    finish(p.finish);
  }, -1);
  return (
    <>
      <Course
        mapId={mapId}
        drop={(id) => sim.drops.get(id)}
        tick={() => sim.tick}
      />
      <Avatar
        skinId={skinId}
        local
        name="Tú"
        sample={() => ({
          ...p,
          ...p.body.translation(),
          stunned: p.stunUntil > sim.tick,
        })}
      />
    </>
  );
}
