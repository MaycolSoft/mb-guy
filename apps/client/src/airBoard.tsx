// Marcador en vivo de MB AIR WAR, solo cliente a partir del Frame.
import { useEffect, useState } from "react";
import { ListOrdered } from "lucide-react";
import type { Frame } from "shared/air";
import "./airBoard.css";

const teamNames = ["Azul", "Rojo"];

/** Botón (y tecla Tab) que muestra la clasificación sin pausar la partida. */
export function AirBoard({ frame, id }: { frame: Frame; id: number }) {
  const [open, show] = useState(false);
  const over = frame.time === 0;
  useEffect(() => {
    // En los resultados se cierra para no tapar la revancha.
    if (over) return show(false);
    function key(e: KeyboardEvent) {
      if (e.code === "Tab") {
        e.preventDefault();
        if (!e.repeat) show((v) => !v);
      } else if (e.code === "Escape") show(false);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [over]);
  if (over) return null;
  const ranking = [...frame.players].sort(
    (a, b) =>
      b.kills - a.kills || Number(!!b.human) - Number(!!a.human) || a.id - b.id,
  );
  // Empatados en bajas comparten puesto.
  const place = (kills: number) =>
    ranking.findIndex((p) => p.kills === kills) + 1;
  const me = frame.players[id];
  return (
    <>
      <button
        className="airBoardToggle"
        aria-label="Marcador"
        aria-expanded={open}
        // Sin foco, para que Espacio siga siendo solo disparar.
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => show(!open)}
      >
        <ListOrdered size={22} />
      </button>
      {open && (
        <section className="airBoard" aria-label="Marcador">
          <header>
            <b>
              Marcador
              {me && " · Vas " + place(me.kills) + "º de " + ranking.length}
            </b>
            <button aria-label="Cerrar marcador" onClick={() => show(false)}>
              ✕
            </button>
          </header>
          {frame.teams && (
            <div className="airBoardTeams">
              {teamNames.map((t, i) => (
                <b key={t} data-team={i}>
                  {t} {frame.scores[i]}
                  {me?.team === i && <small> (tu equipo)</small>}
                </b>
              ))}
            </div>
          )}
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Piloto</th>
                {frame.teams && <th>Equipo</th>}
                <th>Bajas</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map((p) => (
                <tr
                  key={p.id}
                  className={
                    p.id === id ? "mine" : p.human ? "human" : undefined
                  }
                >
                  <td>{place(p.kills)}</td>
                  <td>
                    {p.human ? "★ " : ""}
                    {p.name}
                    {p.id === id && " (tú)"}
                  </td>
                  {frame.teams && (
                    <td data-team={p.team}>{teamNames[p.team]}</td>
                  )}
                  <td>{p.kills}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <small>★ Persona · el resto son bots</small>
        </section>
      )}
    </>
  );
}
