import { useEffect, useRef, useState } from "react";
import { circuits, type Runner } from "shared/catalog";
import type { Session } from "../network/session.js";
import { distance, rank } from "./Finale.js";
import "./raceHud.css";

/** Puesto, avance hasta la meta y avisos de carrera. Lo refresca MatchHUD. */
export function RaceHUD({ room }: { room: Session }) {
  const s = room.state,
    me = s.players.get(room.sessionId)!;
  const players = rank([...s.players.values()], s.mapId);
  const position = players.indexOf(me) + 1;
  const { turns, finish } = circuits[s.mapId];
  const total =
    -finish + turns.reduce((n, t) => n + Math.abs(t.to - t.from), 0);
  const progress = (p: Runner) =>
    p.place ? 1 : Math.min(1, Math.max(0, distance(p, s.mapId) / total));
  const mine = progress(me);

  const [alert, show] = useState<{ id: number; text: string; kind: string }>();
  // Primera lectura sin avisos: al recargar o reconectar no repite nada.
  const last = useRef({ position, mine, tick: 0 });
  useEffect(() => {
    const before = last.current;
    if (me.place) return show(undefined);
    // En la salida no cuenta el orden de la parrilla.
    if (s.tick <= 180) before.position = 0;
    let text = "",
      kind = "";
    const crossed = (mark: number) => before.mine < mark && mine >= mark;
    if (crossed(0.82)) [text, kind] = ["¡Meta cerca!", "goal"];
    else if (crossed(0.5)) [text, kind] = ["¡Mitad de camino!", "half"];
    // Margen entre avisos de puesto para que no parpadeen en un empate.
    else if (
      players.length > 1 &&
      s.tick > 180 &&
      s.tick - before.tick > 240 &&
      (before.position === 1) !== (position === 1)
    )
      [text, kind] =
        position === 1
          ? ["¡Vas primero!", "first"]
          : ["¡Te adelantan!", "lost"];
    // Una caída no repite los avisos de avance.
    before.mine = Math.max(before.mine, mine);
    if (text) {
      before.tick = s.tick;
      show({ id: s.tick, text, kind });
    }
    // El puesto anterior solo avanza al avisar o al terminar el margen.
    if (text || s.tick - before.tick > 240) before.position = position;
  });
  useEffect(() => {
    if (!alert) return;
    const timer = setTimeout(() => show(undefined), 1800);
    return () => clearTimeout(timer);
  }, [alert]);

  const arrived = players.filter((p) => p.place).length;
  return (
    <>
      <div className="raceHud">
        <div className="raceHudTop">
          <b className={position === 1 ? "lead" : ""} key={position}>
            {position}º <small>de {players.length}</small>
          </b>
          <span>⏱ {s.seconds} s</span>
          <span>🏁 {arrived} en meta</span>
        </div>
        <div
          className="raceTrack"
          role="progressbar"
          aria-label="Avance hasta la meta"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(mine * 100)}
        >
          <div className="raceLine">
            <div style={{ width: mine * 100 + "%" }} />
            {players.map(
              (p, i) =>
                p !== me && (
                  <i key={i} style={{ left: progress(p) * 100 + "%" }} />
                ),
            )}
            <i className="me" style={{ left: mine * 100 + "%" }} />
          </div>
          <span aria-hidden="true">🏁</span>
        </div>
      </div>
      {alert && (
        <div className={"raceAlert " + alert.kind} key={alert.id} role="status">
          {alert.text}
        </div>
      )}
    </>
  );
}
