import { useEffect, useRef, useState } from "react";
import { Avatar, type Pose } from "./Avatar.js";
import { Course } from "./Course.js";
import { Ready } from "./Ready.js";
import { preload } from "./Character.js";
import type { Session } from "../network/session.js";
import type { useControls } from "../input/useControls.js";
import { jumpSound } from "../sound.js";
import { Arena, Effects } from "./Arena.js";
import { war, capacity, type SkinId, type MapId } from "shared/catalog";
type Snapshot = Pose & { time: number };
function interpolate(history: Snapshot[], delay: number) {
  const t = performance.now() - delay;
  const i = history.findIndex((p) => p.time >= t);
  if (i <= 0) return history[i === 0 ? 0 : history.length - 1];
  const a = history[i - 1],
    b = history[i],
    k = (t - a.time) / (b.time - a.time);
  return {
    ...b,
    x: a.x + k * (b.x - a.x),
    y: a.y + k * (b.y - a.y),
    z: a.z + k * (b.z - a.z),
  };
}
export function Online({
  onMap,
  room,
  controls,
  finish,
  info,
}: {
  onMap: (id: MapId) => void;
  room: Session;
  controls: ReturnType<typeof useControls>;
  finish: (v: boolean) => void;
  info: (s: string) => void;
}) {
  const [mapId, choose] = useState<MapId>();
  const [bots, setBots] = useState("");
  // Solo cambia lo que difiere: soltar toda la lista descargaría de nuevo.
  const held = useRef(new Map<SkinId, () => void>()).current;
  useEffect(() => {
    const next = new Set((bots ? bots.split(",") : []) as SkinId[]);
    for (const id of next) if (!held.has(id)) held.set(id, preload(id));
    for (const [id, release] of held)
      if (!next.has(id)) {
        held.delete(id);
        release();
      }
  }, [bots]);
  useEffect(
    () => () => {
      held.forEach((release) => release());
      held.clear();
    },
    [held],
  );
  // El servidor envía el tick a 20 Hz: se estima entre envíos para mover suave.
  const clock = useRef({ tick: -1, offset: 0 }).current;
  function smoothTick() {
    const tick: number = room.state?.tick || 0;
    const local = performance.now() * 0.06;
    if (tick !== clock.tick) {
      const offset = tick - local;
      const jump = tick < clock.tick || Math.abs(offset - clock.offset) > 12;
      clock.offset += (offset - clock.offset) * (jump ? 1 : 0.1);
      clock.tick = tick;
    }
    return Math.max(0, Math.min(tick + 6, local + clock.offset));
  }
  const tracks = useRef(new Map<string, Snapshot[]>()).current;
  const dancing = useRef(new Map<string, number>()).current;
  const [list, set] = useState<
    { id: string; skinId: SkinId; name: string; history: Snapshot[] }[]
  >([]);
  useEffect(() => {
    let jumps = 0,
      previousRound = -1,
      previousPhase = "";
    const stopDance = room.onMessage("dance", (id: string) =>
      dancing.set(id, performance.now() + 2500),
    );
    function receive() {
      const state = room.state;
      if (!state?.players) return;
      if (state.code) {
        choose(state.mapId);
        onMap(state.mapId);
      }
      if (state.target) setBots(state.botSkins);
      if (previousRound !== state.roundId) {
        tracks.clear();
        if (war(state.mode) && state.players.has(room.sessionId)) {
          controls.view.home =
            state.players.get(room.sessionId)!.x < 0
              ? -Math.PI / 2
              : Math.PI / 2;
          controls.center();
        }
        previousRound = state.roundId;
      }
      // La cámara girada en la cuenta atrás vuelve al frente al arrancar.
      if (state.phase !== previousPhase) {
        if (state.phase === "racing" && !war(state.mode)) controls.center();
        previousPhase = state.phase;
      }
      let changed = false;
      for (const id of tracks.keys())
        if (!state.players.has(id) || state.players.get(id)?.out) {
          tracks.delete(id);
          changed = true;
        }
      state.players.forEach((p, id) => {
        if (p.out) return;
        if (!tracks.has(id)) {
          tracks.set(id, []);
          changed = true;
        }
        const h = tracks.get(id)!;
        const { x, y, z, yaw, respawn, grounded, finish: done } = p;
        if (h.at(-1)?.respawn !== respawn) h.length = 0;
        h.push({
          x,
          y,
          z,
          yaw,
          respawn,
          grounded,
          diving: p.diving,
          landing: p.landing,
          stunned: p.stunned,
          finish: done,
          time: performance.now(),
        });
        if (h.length > 8) h.shift();
        if (id === room.sessionId) {
          controls.updateAction(p.landing, p.diving);
          if (p.jumps > jumps) jumpSound();
          jumps = p.jumps;
          finish(done);
        }
      });
      if (changed) {
        set(
          Array.from(tracks, ([id, history]) => ({
            id,
            history,
            skinId: state.players.get(id)!.skinId,
            name:
              ["", "Azul · ", "Rojo · "][state.players.get(id)!.team] +
              state.players.get(id)!.name,
          })),
        );
        info(state.code + " · " + state.players.size + "/" + capacity);
      }
    }
    receive();
    room.onStateChange(receive);
    let lastSend = -Infinity;
    const send = () => {
      const input = controls.input;
      if (!["free", "lobby", "racing"].includes(room.state?.phase)) return;
      const now = performance.now();
      if (!input.jump && now - lastSend < 32) return;
      lastSend = now;
      input.seq++;
      room.send("input", input);
      input.jump = false;
    };
    controls.send = send;
    const timer = setInterval(send, 50);
    return () => {
      clearInterval(timer);
      controls.send = undefined;
      stopDance();
      room.onStateChange.remove(receive);
    };
  }, [room, controls, finish, info, tracks, onMap, dancing]);
  return (
    <>
      <Ready
        room={room}
        mounted={() => list.length >= (room.state.players?.size ?? Infinity)}
      />
      {mapId &&
        (war(room.state.mode) ? (
          <Arena state={room.state} />
        ) : (
          <Course
            // Sin remontar al iniciar: reconstruir la pista congela el móvil.
            key={mapId}
            mapId={mapId}
            drop={(id) => room.state.drops.get(id)}
            tick={smoothTick}
          />
        ))}
      {list.map(({ id, name, history, skinId }) => (
        <Avatar
          combat={
            war(room.state.mode) && room.state.players.has(id)
              ? { player: room.state.players.get(id)!, state: room.state }
              : undefined
          }
          skinId={skinId}
          key={id}
          name={name}
          local={
            id === room.sessionId ||
            (room.state.players.get(room.sessionId)?.out === true &&
              id === list[0]?.id)
          }
          sample={() => ({
            ...interpolate(history, id === room.sessionId ? 50 : 100),
            dance: (dancing.get(id) ?? 0) > performance.now(),
          })}
        >
          {war(room.state.mode) && room.state.players.get(id) && (
            <Effects player={room.state.players.get(id)!} state={room.state} />
          )}
        </Avatar>
      ))}
    </>
  );
}
