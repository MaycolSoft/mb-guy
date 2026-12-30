import { Trail } from "./Trail.js";
import { StunStars } from "./Stampede.js";
import { raceCue } from "../sound.js";
import { useEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  CircleGeometry,
  Group,
  MeshBasicMaterial,
  SRGBColorSpace,
} from "three";
import { useFrame } from "@react-three/fiber";
import { FollowCamera } from "./FollowCamera.js";
import { Character, type Motion } from "./Character.js";
import type { SkinId } from "shared/catalog";
export type Pose = {
  x: number;
  y: number;
  z: number;
  yaw: number;
  grounded: boolean;
  diving: boolean;
  respawn: number;
  finish: boolean;
  dance?: boolean;
  stunned?: boolean;
};
const blob = new CircleGeometry(0.49, 20);
const ink = new MeshBasicMaterial({
  color: "#1c1656",
  transparent: true,
  opacity: 0.27,
  depthWrite: false,
});
function Label({ name }: { name: string }) {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 80;
    const ctx = canvas.getContext("2d")!;
    ctx.font = "bold 44px sans-serif";
    ctx.textAlign = "center";
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#18204a";
    ctx.fillStyle = "white";
    ctx.strokeText(name, 256, 56, 480);
    ctx.fillText(name, 256, 56, 480);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, [name]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite position={[0, 1.42, 0]} scale={[2.45, 0.38, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  );
}
export function Avatar({
  skinId,
  local,
  name,
  children,
  combat,
  sample,
}: {
  skinId: SkinId;
  local: boolean;
  name: string;
  combat?: import("./Equipment.js").Combat;
  children?: import("react").ReactNode;
  sample: () => Pose;
}) {
  const lastStep = useRef(0),
    celebrated = useRef(false),
    dazed = useRef(false);
  const root = useRef<Group>(null),
    shadow = useRef<import("three").Mesh>(null),
    suit = useRef<Group>(null),
    motion = useRef<Motion>("Idle"),
    land = useRef(0),
    air = useRef(false);
  useFrame((_, dt) => {
    const g = root.current!,
      p = sample();
    g.visible = local || !p.finish;
    const dist = Math.hypot(p.x - g.position.x, p.z - g.position.z);
    if (air.current && p.grounded) land.current = 0.18;
    air.current = !p.grounded;
    land.current -= dt;
    const speed = dist / Math.max(0.001, dt);
    motion.current = p.finish
      ? "Victory"
      : !p.grounded
        ? p.y < g.position.y
          ? "Fall"
          : "Jump"
        : land.current > 0
          ? "Land"
          : speed > 3
            ? "Run"
            : speed > 0.06
              ? "Walk"
              : p.dance
                ? "Victory"
                : "Idle";
    if (local && p.stunned && !dazed.current) raceCue("stun");
    dazed.current = !!p.stunned;
    if (local) {
      lastStep.current -= dt;
      if (!celebrated.current && p.finish) raceCue("win");
      celebrated.current = p.finish;
      if (
        land.current > 0.18 - dt * 1.1 &&
        p.grounded &&
        lastStep.current < 0
      ) {
        raceCue("land");
        lastStep.current = 0.18;
      }
      if (p.grounded && speed > 2 && lastStep.current < 0) {
        raceCue("step");
        lastStep.current = 0.3;
      }
    }
    shadow.current!.visible = p.grounded;
    g.position.set(p.x, p.y, p.z);
    const body = suit.current!,
      k = 1 - Math.exp(-19 * dt);
    const hit = combat?.player.hit
      ? Math.max(0, 1 - (combat.state.tick - combat.player.hit) / 26)
      : 0;
    const turn = p.yaw - body.rotation.y;
    body.rotation.set(
      body.rotation.x +
        ((hit ? -0.96 * hit : p.diving ? 1.32 : 0) - body.rotation.x) * k,
      body.rotation.y + Math.atan2(Math.sin(turn), Math.cos(turn)) * k,
      p.stunned ? Math.sin(performance.now() / 55) * 0.35 : hit * 0.56,
      "YXZ",
    );
    body.scale.y =
      1 - 0.12 * Math.sin((Math.PI * Math.max(0, land.current)) / 0.18);
  });
  return (
    <>
      <group ref={root}>
        {children}
        <StunStars active={() => dazed.current} />
        {(local || !name.startsWith("◇")) && (
          <Label name={local ? "▼ " + name : name} />
        )}
        <mesh
          ref={shadow}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, -0.76, 0]}
          geometry={blob}
          material={ink}
        />
        <group ref={suit}>
          <Character
            combat={combat}
            id={skinId}
            motion={() => motion.current}
          />
        </group>
      </group>
      {local && !combat && <Trail target={root} motion={motion} />}
      {local && <FollowCamera battle={!!children} target={root} />}
    </>
  );
}
