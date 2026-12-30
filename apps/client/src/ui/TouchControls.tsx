import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { useControls } from "../input/useControls.js";
export function TouchControls({
  turned,
  controls: c,
}: {
  turned: boolean;
  controls: ReturnType<typeof useControls>;
}) {
  const owner = useRef<number | null>(null);
  const knob = useRef<HTMLElement>(null);
  const [action, setAction] = useState("Saltar");
  useEffect(() => {
    let current = "Saltar";
    c.showAction = (next) => {
      if (next === current) return;
      current = next;
      setAction(next);
    };
    return () => {
      c.showAction = undefined;
    };
  }, [c]);
  function reset() {
    owner.current = null;
    if (knob.current) knob.current.style.transform = "";
    c.move(0, 0);
  }
  useEffect(() => {
    function cancel() {
      if (owner.current !== null) reset();
    }
    window.addEventListener("blur", cancel);
    window.addEventListener("resize", cancel);
    document.addEventListener("visibilitychange", cancel);
    return () => {
      window.removeEventListener("blur", cancel);
      window.removeEventListener("resize", cancel);
      document.removeEventListener("visibilitychange", cancel);
    };
  }, [c]);
  function drag(e: PointerEvent<HTMLDivElement>) {
    if (owner.current !== e.pointerId) return;
    const b = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - b.left - b.width / 2,
      dy = e.clientY - b.top - b.height / 2;
    const x = turned ? dy : dx,
      z = turned ? -dx : dy;
    const radius = (b.width - knob.current!.offsetWidth) / 2 - 3;
    const distance = Math.hypot(x, z);
    const scale = Math.max(radius, distance);
    if (distance < radius * 0.17) c.move(0, 0);
    else c.move(x / scale, z / scale);
    knob.current!.style.transform = `translate(${(radius * x) / scale}px,${(radius * z) / scale}px)`;
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    if (owner.current === e.pointerId) reset();
  }
  return (
    <div className="touch">
      <div
        className="stick"
        onPointerDown={(e) => {
          if (owner.current !== null) return;
          owner.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          drag(e);
        }}
        onPointerMove={drag}
        onPointerCancel={release}
        onPointerUp={release}
        onLostPointerCapture={release}
      >
        <i ref={knob} />
      </div>
      <button data-action={action} onPointerDown={() => c.jump()}>{action}</button>
    </div>
  );
}
