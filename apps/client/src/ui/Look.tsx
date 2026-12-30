import { useRef, type PointerEvent } from "react";
import type { useControls } from "../input/useControls.js";
export function Look({
  controls,
  turned,
}: {
  controls: ReturnType<typeof useControls>;
  turned: boolean;
}) {
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  function move(e: PointerEvent<HTMLDivElement>) {
    const p = drag.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    controls.look(turned ? dy : dx, turned ? -dx : dy);
    p.x = e.clientX;
    p.y = e.clientY;
  }
  return (
    <div
      className="look"
      aria-label="Arrastra para girar la cámara"
      onPointerDown={(e) => {
        if (drag.current || e.button !== 0) return;
        drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={move}
      onLostPointerCapture={(e) => {
        if (e.pointerId === drag.current?.id) drag.current = null;
      }}
    >
      <button
        aria-label="Centrar cámara"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => controls.center()}
      >
        ◎
      </button>
    </div>
  );
}
