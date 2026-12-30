import { useEffect, useRef } from "react";
import { circuits, type MapId } from "shared/catalog";
export function Guide({
  map,
  view,
}: {
  map: MapId;
  view: { x: number; z: number; yaw: number };
}) {
  const arrow = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const { turns, finish } = circuits[map];
    const total =
      -finish + turns.reduce((n, t) => n + Math.abs(t.to - t.from), 0);
    function paint() {
      const { x, z, yaw } = view;
      let distance = -z,
        heading = 0;
      for (const t of turns) {
        const sign = Math.sign(t.to - t.from),
          len = Math.abs(t.to - t.from);
        if (z > t.z + 4) break;
        distance +=
          z < t.z - 5 ? len : Math.min(len, Math.max(0, (x - t.from) * sign));
        if (z >= t.z - 5 && (t.to - x) * sign > 2)
          heading = (sign * Math.PI) / 2;
      }
      arrow.current!.style.transform = "rotate(" + (heading + yaw) + "rad)";
      bar.current!.style.width =
        Math.min(100, Math.max(0, (100 * distance) / total)) + "%";
    }
    paint();
    const timer = setInterval(paint, 80);
    return () => clearInterval(timer);
  }, [map, view]);
  return (
    <div className="guide">
      <span ref={arrow}>↑</span>
      <div>
        <div ref={bar} />
      </div>
      🏁
    </div>
  );
}
