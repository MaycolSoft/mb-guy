import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { Session } from "../network/session.js";
import { pendingModels } from "./Character.js";

/** Avisa al servidor cuando la pista y los corredores ya se pueden pintar. */
export function Ready({
  room,
  mounted,
}: {
  room: Session;
  mounted: () => boolean;
}) {
  const { gl, scene, camera } = useThree();
  const wait = useRef({ round: -1, frames: 0, shaders: "", sent: 0 }).current;
  useFrame(() => {
    const state = room.state;
    if (state?.phase !== "loading") return;
    if (wait.round !== state.roundId)
      Object.assign(wait, {
        round: state.roundId,
        frames: 0,
        shaders: "",
        sent: 0,
      });
    if (!mounted() || pendingModels()) {
      wait.frames = 0;
      return;
    }
    // Unos fotogramas para montar modelos, compilar y pintar de verdad.
    if (++wait.frames < 3 || wait.shaders === "busy") return;
    if (!wait.shaders) {
      wait.shaders = "busy";
      const done = () => Object.assign(wait, { shaders: "done", frames: 0 });
      gl.compileAsync(scene, camera).then(done, done);
      return;
    }
    // Se repite por si el aviso se pierde en una reconexión.
    const now = performance.now();
    if (now - wait.sent < 500) return;
    wait.sent = now;
    room.send("ready", state.roundId);
  });
  return null;
}
