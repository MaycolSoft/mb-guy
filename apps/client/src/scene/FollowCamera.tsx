import { useFrame } from "@react-three/fiber";
import { Vector3, type Group } from "three";
import { createContext, useContext, useMemo, type RefObject } from "react";
export const View = createContext({ yaw: 0, pitch: 0, x: 0, z: 0 });
export function FollowCamera({
  target,
  battle,
}: {
  battle?: boolean;
  target: RefObject<Group | null>;
}) {
  const pivot = useMemo(() => new Vector3(), []);
  const view = useContext(View);
  useFrame(({ camera, size }, dt) => {
    if (!target.current) return;
    const p = target.current.position;
    view.x = p.x;
    view.z = p.z;
    const zoom = Math.min(1.45, Math.max(1, size.height / size.width));
    const angle = (battle ? 0.36 : 0.565) + view.pitch;
    const radius = (battle ? 7.2 : 8.06) * zoom;
    const horizontal = radius * Math.cos(angle);
    const sin = Math.sin(view.yaw),
      cos = Math.cos(view.yaw);
    const y = pivot.y;
    const smooth = pivot.distanceTo(p) < 9;
    pivot.lerp(p, pivot.distanceTo(p) > 9 ? 1 : 1 - Math.exp(-14 * dt));
    if (smooth) pivot.y = y + (p.y - y) * (1 - Math.exp(-6 * dt));
    camera.position.set(
      pivot.x + horizontal * sin,
      pivot.y + radius * Math.sin(angle),
      pivot.z + horizontal * cos,
    );
    const lead = battle ? 2.4 : 2.25;
    camera.lookAt(
      pivot.x - lead * sin,
      pivot.y + (battle ? 0.48 : 0),
      pivot.z - lead * cos,
    );
  });
  return null;
}
