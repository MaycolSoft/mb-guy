import { useEffect, useMemo } from "react";
import { canRoll, direction, idle } from "shared/catalog";
export function useControls() {
  const controls = useMemo(() => {
    const keys = new Set<string>();
    let stick = { x: 0, z: 0 };
    const input = idle();
    const pressed = (a: string, b: string) =>
      Number(keys.has(a) || keys.has(b));
    const view = { home: 0, yaw: 0, pitch: 0, x: 0, z: 0 };
    function update() {
      Object.assign(
        input,
        direction(
          stick.x +
            pressed("KeyD", "ArrowRight") -
            pressed("KeyA", "ArrowLeft"),
          stick.z + pressed("KeyS", "ArrowDown") - pressed("KeyW", "ArrowUp"),
        ),
      );
      const { x, z } = input,
        s = Math.sin(view.yaw),
        c = Math.cos(view.yaw);
      input.x = x * c + z * s;
      input.z = z * c - x * s;
      controls.send?.();
    }
    function reset() {
      keys.clear();
      input.jump = false;
      stick = { x: 0, z: 0 };
      update();
    }
    const controls = {
      input,
      view,
      look(dx: number, dy: number) {
        view.yaw -= dx * 0.008;
        view.pitch = Math.min(0.47, Math.max(-0.3, view.pitch + dy * 0.005));
        update();
      },
      center() {
        view.yaw = view.home;
        view.pitch = 0;
        update();
      },
      send: undefined as undefined | (() => void),
      showAction: undefined as undefined | ((action: string) => void),
      updateAction(landing: number, diving: boolean) {
        const next = canRoll(landing) ? "Rodar"
          : landing < 0 ? "Rueda"
          : landing > 0 ? "De pie"
          : diving ? "En vuelo"
          : "Saltar";
        controls.showAction?.(next);
      },
      reset,
      move(x: number, z: number) {
        stick = { x, z };
        update();
      },
      jump() {
        input.jump = true;
        controls.send?.();
      },
      key(e: KeyboardEvent) {
        if (e.code === "KeyC" && e.type === "keydown") return controls.center();
        if (!/^(Key[WASD]|Arrow(Up|Down|Right|Left)|Space)$/.test(e.code))
          return;
        e.preventDefault();
        if (e.repeat) return;
        if (e.type === "keydown") {
          keys.add(e.code);
          if (e.code === "Space") return controls.jump();
        } else keys.delete(e.code);
        update();
      },
    };
    return controls;
  }, []);
  useEffect(() => {
    window.addEventListener("keydown", controls.key);
    window.addEventListener("keyup", controls.key);
    window.addEventListener("blur", controls.reset);
    document.addEventListener("visibilitychange", controls.reset);
    return () => {
      window.removeEventListener("keydown", controls.key);
      window.removeEventListener("keyup", controls.key);
      window.removeEventListener("blur", controls.reset);
      document.removeEventListener("visibilitychange", controls.reset);
    };
  }, [controls]);
  return controls;
}
