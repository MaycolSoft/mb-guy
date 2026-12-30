import { useEffect, useRef, useState, type RefObject } from "react";

export type GyroMode = "off" | "look" | "fly";
export const gyroNames = { off: "Apagado", look: "Mirar", fly: "Pilotar" };
const key = "mb-air-gyro";
// Grados: zona muerta del pulso y recorrido hasta el máximo.
const dead = 2.5,
  turn = 28,
  climb = 22;

type Sensor = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<string>;
};

function saved(): GyroMode {
  try {
    const value = localStorage.getItem(key);
    return value === "look" || value === "fly" ? value : "off";
  } catch {
    return "off";
  }
}

const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v));
const axis = (degrees: number, full: number) =>
  Math.sign(degrees) *
  Math.min(1, Math.max(0, Math.abs(degrees) - dead) / (full - dead));

/**
 * Inclinación lateral (volante) y adelante/atrás respecto a la pantalla, en
 * grados. Sale del vector de gravedad: los ángulos beta/gamma sueltos saltan
 * al sostener el móvil en horizontal.
 */
function attitude(beta: number, gamma: number, angle: number) {
  const rad = Math.PI / 180,
    b = beta * rad,
    g = gamma * rad,
    a = angle * rad;
  const x = -Math.cos(b) * Math.sin(g),
    y = Math.sin(b),
    z = Math.cos(b) * Math.cos(g);
  const sx = x * Math.cos(a) - y * Math.sin(a),
    sy = x * Math.sin(a) + y * Math.cos(a);
  return {
    roll: Math.asin(clamp(-sx, 1)) / rad,
    pitch: Math.atan2(z, sy) / rad,
  };
}

const screenAngle = () =>
  screen.orientation?.angle ??
  Number(Reflect.get(window, "orientation") || 0);

export function useGyro(
  view: RefObject<{ tilt?: number }>,
  flying: boolean,
) {
  const available =
    isSecureContext &&
    typeof DeviceOrientationEvent !== "undefined" &&
    navigator.maxTouchPoints > 0;
  const [choice, choose] = useState(saved);
  // iOS pide permiso con un toque en cada carga; hasta entonces no hay lecturas.
  const [granted, grant] = useState(
    () => available && !(DeviceOrientationEvent as Sensor).requestPermission,
  );
  const [denied, deny] = useState(false);
  const stick = useRef({ x: 0, y: 0 });
  const center = useRef(() => {});
  const mode: GyroMode = available && granted ? choice : "off";

  async function allow() {
    if (granted) return true;
    try {
      const ok =
        (await (DeviceOrientationEvent as Sensor).requestPermission!()) ===
        "granted";
      grant(ok);
      deny(!ok);
      return ok;
    } catch {
      return false;
    }
  }

  function save(next: GyroMode) {
    choose(next);
    try {
      localStorage.setItem(key, next);
    } catch {
      // Sin almacenamiento solo dura esta visita.
    }
  }

  async function cycle() {
    // Con una elección guardada sin permiso, el primer toque la reactiva.
    const next: GyroMode =
      !granted && choice !== "off"
        ? choice
        : mode === "off"
          ? "look"
          : mode === "look"
            ? "fly"
            : "off";
    if (next !== "off" && !(await allow())) return;
    save(next);
  }

  useEffect(() => {
    if (mode === "off" || !flying) return;
    let zero: { roll: number; pitch: number } | undefined;
    let angle = screenAngle(),
      settle = 0;
    function neutral() {
      stick.current.x = stick.current.y = 0;
      view.current!.tilt = 0;
    }
    function calibrate() {
      zero = undefined;
      neutral();
    }
    // Tras girar la pantalla se espera a que el móvil quede quieto.
    function rotated() {
      angle = screenAngle();
      settle = performance.now() + 450;
      calibrate();
    }
    function orient(e: DeviceOrientationEvent) {
      if (e.beta === null || e.gamma === null || document.hidden) return;
      if (screenAngle() !== angle) rotated();
      if (performance.now() < settle) return;
      const now = attitude(e.beta, e.gamma, angle);
      zero ??= now;
      const roll = now.roll - zero.roll;
      // Diferencia de ángulos sin salto al cruzar ±180.
      const pitch = ((((now.pitch - zero.pitch) % 360) + 540) % 360) - 180;
      if (mode === "look") view.current!.tilt = clamp(roll * 0.035, 1.3);
      else {
        // Atraer el borde superior sube, como una palanca de vuelo.
        stick.current.x += (axis(roll, turn) - stick.current.x) * 0.5;
        stick.current.y += (axis(-pitch, climb) - stick.current.y) * 0.5;
      }
    }
    center.current = calibrate;
    window.addEventListener("deviceorientation", orient);
    window.addEventListener("orientationchange", rotated);
    window.addEventListener("blur", neutral);
    document.addEventListener("visibilitychange", neutral);
    return () => {
      window.removeEventListener("deviceorientation", orient);
      window.removeEventListener("orientationchange", rotated);
      window.removeEventListener("blur", neutral);
      document.removeEventListener("visibilitychange", neutral);
      neutral();
    };
  }, [mode, flying]);

  return {
    available,
    mode,
    denied,
    stick,
    cycle,
    recenter: () => center.current(),
    /** Llamar desde un toque para recuperar el permiso de la elección guardada. */
    unlock() {
      if (available && choice !== "off") void allow();
    },
  };
}
