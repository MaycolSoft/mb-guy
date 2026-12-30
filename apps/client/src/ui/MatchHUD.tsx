import { RaceHUD } from "./RaceHUD.js";
import { TrackPicker } from "./TrackPicker.js";
import { currentTrack, setTrack } from "../sound.js";
import { InvitePlayers } from "./Invites.js";
import { Finale, rank } from "./Finale.js";
import { music } from "../sound.js";
import { useEffect, useState } from "react";
import { emotes, maps, modes, powers, war } from "shared/catalog";
import type { Session } from "../network/session.js";
import { battleSound } from "../sound.js";
import { Bot, Crown, PartyPopper, Play, Share2 } from "lucide-react";
import "./lobby.css";

function Invite({
  code,
  compact = false,
}: {
  code: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  async function share() {
    const url = new URL(location.pathname, location.origin);
    url.hash = "sala=" + code;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "MB Guy",
          text: "Juega conmigo en MB Guy",
          url: url.href,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
    } catch {
      window.prompt("Copia el enlace de la sala", url.href);
    }
  }
  const label = copied ? "Enlace copiado" : "Compartir sala";
  return (
    <button
      className={compact ? "invite freeInvite" : "invite"}
      onClick={share}
      aria-label={label}
      title={label}
    >
      {compact && copied ? "✓" : <Share2 size={18} />} {!compact && label}
    </button>
  );
}

// Resumen de todo lo que muestran MatchHUD, RaceHUD y Finale.
function snapshot(room: Session) {
  const s = room.state;
  if (!s?.players) return "";
  // La posición solo se ve en carrera (puesto, barra y clasificación).
  const moving = s.mode === "race" && s.phase !== "lobby";
  const me = s.players.get(room.sessionId);
  let out = [
    room.sessionId,
    s.phase,
    s.seconds,
    s.host,
    s.code,
    s.track,
    currentTrack(),
    s.mode,
    s.mapId,
    s.target,
    s.outcome,
    // Los avisos de carrera dependen del tiempo transcurrido.
    s.tick < 55,
    Math.floor(s.tick / 30),
    me?.power && me.readyAt > s.tick ? Math.ceil((me.readyAt - s.tick) / 6) : 0,
  ].join();
  for (const list of [s.players, s.departed])
    list?.forEach((p, id) => {
      out += `|${id},${p.name},${p.skinId},${p.power},${p.place},${p.finishTick},${p.out},${p.finish},${p.team},${p.flag}`;
      if (moving) out += `,${Math.round(p.x * 2)},${Math.round(p.z * 2)}`;
    });
  return out;
}

export function MatchHUD({ room, exit }: { room: Session; exit: () => void }) {
  const [, update] = useState(0);
  useEffect(() => {
    let last = 0,
      hit = 0,
      gear = "",
      drawn = "";
    const timer = setInterval(() => {
      const me = room.state?.players?.get(room.sessionId);
      if (me && me.power !== gear) {
        gear = me.power;
        if (gear) battleSound("pickup");
      }
      if (me?.hit && hit !== me.hit) {
        hit = me.hit;
        battleSound("hit");
      }
      if (me?.cast && me.cast !== last) {
        last = me.cast;
        battleSound(me.power);
      }
      // Solo se vuelve a pintar si cambia algo visible (ahorra CPU).
      const next = snapshot(room);
      if (next !== drawn) {
        drawn = next;
        update((i) => i + 1);
      }
    }, 100);
    const key = (e: KeyboardEvent) => {
      const k =
        e.code === "KeyE" && room.state?.players?.get(room.sessionId)?.power;
      if (k && !e.repeat && room.state?.phase === "racing")
        room.send("cast", k);
    };
    window.addEventListener("keydown", key);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", key);
    };
  }, [room]);
  const s = room.state,
    r = s?.players?.get(room.sessionId);
  // Música: último tramo (30 s o quedan 3 de un grupo) o el tema del modo.
  const theme =
    s?.phase === "racing"
      ? s.seconds <= 30 ||
        ((s.mode === "royale" || s.mode === "floor") &&
          s.players.size > 4 &&
          [...s.players.values()].filter((p) => !p.out).length <= 3)
        ? "final"
        : s.mode === "race"
          ? "race"
          : "survival"
      : s?.phase === "lobby" || s?.phase === "results"
        ? s.phase
        : undefined;
  const track = s?.track;
  useEffect(() => {
    if (track !== undefined) setTrack(track);
  }, [track]);
  useEffect(() => {
    if (theme) return music(theme);
  }, [theme]);
  if (!r) return null;
  if (s.phase === "free") return <Invite code={s.code} compact />;
  const host = s.host === room.sessionId;
  const players = [...s.players.values()];
  if (s.phase === "lobby")
    return (
      <div className="panel roomCard">
        <div className="roomHead">
          <h2>{s.mode === "race" ? maps[s.mapId] : modes[s.mode]}</h2>
          <div className="roomCode">
            <span>Código</span>
            <b>{s.code}</b>
          </div>
        </div>
        <div className="roomBody">
          <ul className="roomPlayers" aria-label="Jugadores">
            {[...s.players.entries()].map(([id, p]) => (
              <li key={id} className={id === room.sessionId ? "me" : undefined}>
                {id === s.host && <Crown size={14} aria-label="Anfitrión" />}
                {p.name}
              </li>
            ))}
            {s.target > players.length && (
              <li className="bots">
                <Bot size={14} /> +{s.target - players.length} bots
              </li>
            )}
          </ul>
          <div className="roomActions">
            <button onClick={() => room.send("dance")}>
              <PartyPopper size={18} /> Bailar
            </button>
            <TrackPicker change={(n) => room.send("track", n)} />
            <InvitePlayers
              code={s.code}
              label="Invitar"
              joined={players.length}
            />
            <Invite code={s.code} />
          </div>
          <div className="roomEmotes">
            {emotes.map((emote, n) => (
              <button
                key={emote}
                aria-label={"Enviar " + emote}
                onClick={() => room.send("emote", n)}
              >
                {emote}
              </button>
            ))}
          </div>
        </div>
        {host ? (
          <button
            className="roomStart"
            disabled={Math.max(s.target, players.length) < 2}
            onClick={() => room.send("start")}
          >
            {Math.max(s.target, players.length) < 2 ? (
              "Falta otro jugador"
            ) : (
              <>
                <Play size={24} fill="currentColor" /> Iniciar
              </>
            )}
          </button>
        ) : (
          <div className="roomWait" role="status">
            Esperando a <b>{s.players.get(s.host)?.name}</b>
          </div>
        )}
      </div>
    );
  if (s.phase === "loading")
    return (
      <div className="countPop preStart" role="status">
        Cargando…
        <small>Esperando a todos los jugadores</small>
      </div>
    );
  if (s.phase === "countdown")
    return (
      <div
        className="countPop countBig preStart"
        role="status"
        key={s.seconds}
      >
        <small>¡PREPARADOS!</small>
        {s.seconds || "¡YA!"}
        {!war(s.mode) && <small>👆 Arrastra para ver a tus amigos</small>}
      </div>
    );
  if (s.phase === "results") return <Finale room={room} exit={exit} />;
  if (s.mode === "race")
    return (
      <>
        {s.mapId === "fuga" ? (
          <RaceHUD room={room} />
        ) : (
          <div className="score raceBar">
            <span>🏁 Llega a meta</span>
            <b>{s.seconds} s</b> · {rank(players, s.mapId).indexOf(r) + 1}º /{" "}
            {players.length} · {players.filter((p) => p.place).length} en meta
          </div>
        )}
        {s.tick < 55 ? (
          <div className="countPop countBig">¡YA!</div>
        ) : r.place ? (
          <div className="countPop">
            <small>
              {r.place}º · {(r.finishTick / 60).toFixed(2)} s
            </small>
            ¡CLASIFICADO!
          </div>
        ) : null}
      </>
    );
  if (r.out) return <div className="countPop">¡ELIMINADO!</div>;
  const combat = war(s.mode),
    left = Math.max(0, (r.readyAt - s.tick) / 60),
    weapon = r.power;
  return (
    <>
      {s.tick < 55 && <div className="countPop countBig">¡YA!</div>}
      <div className="score">
        {s.seconds}s ·{" "}
        {r.out
          ? "Fuera"
          : r.finish
            ? "¡Meta!"
            : r.flag
              ? "¡Vuelve a tu base!"
              : r.team
                ? r.team === 1
                  ? "Azul ←"
                  : "Rojo →"
                : modes[s.mode]}{" "}
        · {players.filter((p) => !p.out && !p.finish).length}
      </div>
      {combat &&
        !r.out &&
        (weapon ? (
          <button
            className="strike"
            aria-label={powers[weapon].name}
            title="Atacar · E"
            disabled={left > 0}
            onPointerDown={() => room.send("cast", weapon)}
            onClick={(e) => {
              if (!e.detail) room.send("cast", weapon);
            }}
          >
            <svg
              width="35"
              height="35"
              viewBox="0 0 32 32"
              fill={powers[weapon].color}
              stroke="#19214a"
              strokeWidth="2"
              strokeLinejoin="round"
            >
              <path
                d={
                  weapon === "hammer"
                    ? "M5 26L17 12L21 16L9 30Z M10 9L17 2L30 15L23 22Z"
                    : weapon === "bat"
                      ? "M4 26L11 20L22 4Q29 -1 30 8L15 23L8 29Z"
                      : "M6 22Q1 12 6 6Q12 0 22 6Q26 9 23 14Q30 10 28 18L22 24Z M6 22L22 24L20 30L5 28Z"
                }
              />
            </svg>
            {left > 0 ? left.toFixed(1) + " s" : powers[weapon].name}
          </button>
        ) : (
          <small className="findBox">Recoge una caja</small>
        ))}
    </>
  );
}
