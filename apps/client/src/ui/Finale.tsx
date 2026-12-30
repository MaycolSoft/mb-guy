import { Canvas } from "@react-three/fiber";
import { useEffect } from "react";
import { circuits, skins, type MapId, type Runner } from "shared/catalog";
import type { Session } from "../network/session.js";
import { Character } from "../scene/Character.js";
import { Foam } from "../scene/Foam.js";
import { raceCue } from "../sound.js";
export function distance(r: Runner, map: MapId) {
  let n = -r.z;
  for (const t of circuits[map].turns) {
    if (r.z > t.z + 5) break;
    const len = Math.abs(t.to - t.from);
    n +=
      r.z < t.z - 5
        ? len
        : Math.max(0, Math.min(len, (r.x - t.from) * Math.sign(t.to - t.from)));
  }
  return n;
}
export function rank(players: Runner[], map: MapId) {
  return players.sort(
    (a, b) =>
      (a.place || 99) - (b.place || 99) ||
      Number(a.out) - Number(b.out) ||
      distance(b, map) - distance(a, map),
  );
}
const medals = ["#FFD239", "#c3e1fa", "#ff9254"];
const time = (r: Runner) =>
  r.place
    ? (r.finishTick / 60).toFixed(2) + " s"
    : r.out
      ? "Abandono"
      : "Sin meta";
export function Finale({ room, exit }: { room: Session; exit: () => void }) {
  const s = room.state,
    me = s.players.get(room.sessionId)!,
    race = s.mode === "race";
  const list = rank([...s.players.values(), ...s.departed.values()], s.mapId);
  const title = s.outcome.split("\n")[0];
  const wins = (p: Runner) =>
    p.team
      ? title === "Gana " + (p.team === 1 ? "Azul" : "Rojo") ||
        title.startsWith((p.team === 1 ? "Azul" : "Rojo") + " gana · ")
      : !p.out && title === "Gana " + p.name;
  const top = race
    ? list.filter((p) => p.place).slice(0, 3)
    : list.filter(wins).slice(0, 3);
  useEffect(() => {
    raceCue((race ? me.place : wins(me)) ? "win" : "lose");
  }, []);
  return (
    <div className="finale">
      <div className="confetti" aria-hidden="true">
        {Array.from({ length: 40 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 100) + "%",
              background: ["#ff4f9a", "#ffe34d", "#4dffb8", "#fff"][i % 4],
              animationDelay: -((i * 7) % 40) / 10 + "s",
              animationDuration: 3 + (i % 5) * 0.5 + "s",
            }}
          />
        ))}
      </div>
      <h1>
        {race
          ? me.place === 1
            ? "¡VICTORIA!"
            : me.place
              ? "¡CLASIFICADO!"
              : "¡ELIMINADO!"
          : s.outcome.split("\n")[0]}
      </h1>
      <div className="awards">
        {top.length > 0 ? (
          <Canvas dpr={1} camera={{ position: [0, 0.28, 8.25], fov: 30 }}>
            <hemisphereLight intensity={2.4} groundColor="#c3baff" />
            <directionalLight position={[2, 5, 4]} intensity={2.6} />
            {top.map((p, i) => (
              <group
                key={i}
                position={[[0, -1.5, 1.5][i], [0.64, 0.22, 0.02][i], 0]}
              >
                <Foam
                  size={[1.49, 1.65, 1.3]}
                  at={[0, -1.625, 0]}
                  tint={medals[i]}
                />
                <Character id={p.skinId} motion={() => "Victory"} />
              </group>
            ))}
          </Canvas>
        ) : (
          <strong>{race ? "Tiempo agotado" : title}</strong>
        )}
      </div>
      <div className="standings">
        <b>
          {race
            ? (me.place
                ? "Puesto " + me.place + " · " + time(me)
                : "Sin clasificar") +
              "  /  " +
              list.length +
              " corredores"
            : "Resultados"}
        </b>
        <div className="rows" tabIndex={0}>
          {list.map((p, i) => (
            <div className={p === me ? "mine" : ""} key={i}>
              <span>
                {race
                  ? p.place > 0 && p.place <= 3
                    ? ["🥇", "🥈", "🥉"][p.place - 1]
                    : p.place || "—"
                  : p.team === 1
                    ? "🔵"
                    : p.team === 2
                      ? "🔴"
                      : "•"}
              </span>
              <img
                src={"/models/" + p.skinId + ".webp"}
                alt={skins[p.skinId].name}
              />
              <span>{p.name}</span>
              <small>{race ? time(p) : p.out ? "Fuera" : "En pie"}</small>
            </div>
          ))}
        </div>
      </div>
      <div className="showActions">
        <button onClick={exit}>Menú principal</button>
        {s.host === room.sessionId ? (
          <button onClick={() => room.send("restart")}>Volver a jugar</button>
        ) : (
          <small>Esperando al anfitrión</small>
        )}
      </div>
    </div>
  );
}
