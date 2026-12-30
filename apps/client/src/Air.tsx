import { useEffect, useRef, useState } from "react";
import { Client, type Room } from "@colyseus/sdk";
import {
  ArrowLeft,
  Crosshair,
  Sparkles,
  Smartphone,
  Rocket,
  Scan,
  ChevronsUp,
  ChevronsDown,
  RefreshCw,
  RotateCw,
  Rotate3D,
  Plane,
  Share2,
  Users,
} from "lucide-react";
import { neutral, jets, paints, type Frame } from "shared/air";
import { scene, type Flight } from "./airScene.js";
import { audio, music } from "./sound.js";
import { Emotes } from "./ui/Emotes.js";
import {
  resume as recover,
  saveSeat,
  clearSeat,
  type AirSeat,
} from "./network/seat.js";
import { PlayerList } from "./ui/Invites.js";
import { SoundToggles } from "./ui/SoundToggles.js";
import "./air.css";
import { useGyro, gyroNames } from "./input/gyro.js";
import { useAirStats, AirStreak, AirMedals } from "./airStats.js";
import { AirBoard } from "./airBoard.js";
const paintKey = "mbair.paint";
function storedPaint() {
  try {
    const n = Number(localStorage.getItem(paintKey));
    return paints[n] ? n : 0;
  } catch {
    return 0;
  }
}
// La de fábrica se muestra como el blanco y el azul de los dos modelos.
const swatch = (color?: number) =>
  color === undefined
    ? "linear-gradient(135deg, #f2faff 50%, #455699 50%)"
    : "#" + color.toString(16).padStart(6, "0");
export default function Air({
  invite,
  auto,
  resume,
  name,
  exit,
}: {
  invite: string;
  auto: boolean;
  resume?: AirSeat;
  name: string;
  exit: () => void;
}) {
  const [paint, setPaint] = useState(storedPaint);
  const canvas = useRef<HTMLCanvasElement>(null),
    state = useRef<Flight>({ jet: 0, paint, id: -1, angle: -0.68 }),
    room = useRef<Room | undefined>(undefined),
    finger = useRef<number | null>(null),
    sensitivity = useRef(100),
    input = useRef(neutral()),
    seat = useRef<AirSeat | undefined>(resume),
    alive = useRef(true);
  const [jet, pick] = useState(0),
    [size, count] = useState(10),
    [teams, mode] = useState(true),
    [busy, wait] = useState(false),
    [error, notify] = useState(""),
    [frame, show] = useState<Frame>();
  const me = frame?.players[state.current.id];
  const gyro = useGyro(state, !!me);
  const stats = useAirStats(frame, state.current.id);
  // Hangar, combate, últimos 30 s y celebración.
  const theme = !frame
    ? "air"
    : frame.time === 0
      ? "results"
      : frame.time <= 30
        ? "final"
        : "air";
  useEffect(() => {
    return music(theme);
  }, [theme]);
  useEffect(() => {
    const dispose = scene(canvas.current!, state.current);
    const keys = new Set<string>();
    function key(e: KeyboardEvent) {
      if (!room.current) return;
      if (e.type === "keydown") keys.add(e.code);
      else keys.delete(e.code);
      const u = input.current;
      u.x =
        Number(keys.has("KeyD") || keys.has("ArrowRight")) -
        Number(keys.has("KeyA") || keys.has("ArrowLeft"));
      u.y =
        Number(keys.has("KeyW") || keys.has("ArrowUp")) -
        Number(keys.has("KeyS") || keys.has("ArrowDown"));

      u.gun = keys.has("Space");
      u.flap = keys.has("KeyC");
      if (e.code === "Space") e.preventDefault();
      if (e.type === "keydown" && !e.repeat) {
        if (e.code === "ShiftLeft") u.boost = true;
        if (e.code === "KeyF") u.flare = true;
        if (e.code === "KeyE") u.seek = true;
        if (e.code === "KeyQ") u.rocket = true;
        if (e.code === "KeyR") u.loop = true;
        if (e.code === "KeyT") u.roll = true;
      }
    }
    function reset() {
      keys.clear();
      finger.current = null;
      state.current.look = 0;
      canvas.current?.parentElement
        ?.querySelector(".airStick b")
        ?.removeAttribute("style");
      input.current = neutral();
    }
    window.addEventListener("orientationchange", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("keydown", key);
    window.addEventListener("keyup", key);
    const timer = setInterval(() => {
      if (room.current && state.current.frame?.time) {
        const u = input.current;
        const curve = (v: number) =>
          Math.sign(v) *
          Math.min(
            1,
            (Math.pow(Math.max(0, (Math.abs(v) - 0.055) / 0.945), 1.3) *
              sensitivity.current) /
              100,
          );
        // La palanca tocada o el teclado mandan sobre la inclinación.
        const pilot =
          finger.current === null && !u.x && !u.y ? gyro.stick.current : u;
        room.current.send("fly", {
          ...u,
          x: curve(pilot.x),
          y: curve(pilot.y),
        });
        input.current.flare =
          input.current.boost =
          input.current.seek =
          input.current.rocket =
          input.current.loop =
          input.current.roll =
            false;
      }
    }, 40);
    return () => {
      alive.current = false;
      clearInterval(timer);
      dispose();
      void room.current?.leave();
      // Desmontar es salir a propósito: no se vuelve al recargar.
      clearSeat();
      window.removeEventListener("orientationchange", reset);
      window.removeEventListener("blur", reset);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", key);
    };
  }, []);
  const [copied, setCopied] = useState(false),
    [inviting, setInviting] = useState(false),
    [rejoining, setRejoining] = useState(false);
  function flightCode() {
    const team = frame?.teams && me ? "." + me.team : "";
    return "air=" + room.current!.roomId + team;
  }
  async function shareFlight() {
    if (!room.current) return;
    const link = new URL(location.pathname, location.origin);
    link.hash = flightCode();
    const url = link.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "MB AIR WAR", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      window.prompt("Copia el enlace de vuelo", url);
    }
  }
  function attach(client: Client, r: Room) {
    r.reconnection.enabled = false;
    room.current = r;
    r.onMessage("pilot", (id: number) => (state.current.id = id));
    // Los escucha Emotes; aquí evita avisos antes de que se monte.
    r.onMessage("notice", () => {});
    let group = seat.current?.group,
      saved = 0;
    r.onMessage("group", (id: string) => (group = id));
    r.send("hello");
    let lastHud = 0;
    r.onMessage("frame", (f: Frame) => {
      state.current.frame = f;
      const now = performance.now();
      state.current.received = now;
      // Nada pulsado durante los resultados pasa a la revancha.
      if (!f.time) input.current = neutral();
      const mine = f.players[state.current.id];
      if (mine?.human && group && now - saved > 2000) {
        saved = now;
        seat.current = {
          kind: "air",
          token: r.reconnectionToken,
          roomId: r.roomId,
          name: mine.name,
          group,
          size: f.players.length,
          teams: f.teams,
          team: mine.team,
          jet: mine.jet,
        };
        saveSeat(seat.current);
        // Al recargar manda la plaza guardada, no el enlace antiguo.
        if (location.hash.startsWith("#air="))
          history.replaceState(null, "", location.pathname + location.search);
      }
      if (now - lastHud >= 100 || !lastHud || !f.time) {
        lastHud = now;
        show(f);
      }
    });
    r.onLeave(async (code) => {
      room.current = undefined;
      if (!alive.current) return;
      // 4000 es una salida voluntaria; lo demás es un corte.
      if (code !== 4000 && seat.current) return void comeBack(client);
      lost("Conexión perdida");
    });
  }
  function lost(message: string) {
    clearSeat();
    seat.current = undefined;
    notify(message);
    wait(false);
    state.current.frame = undefined;
    show(undefined);
  }
  async function comeBack(client: Client) {
    setRejoining(true);
    input.current = neutral();
    const next = await recover(client, seat.current!, () => !alive.current);
    // Si mientras tanto salió, se libera la plaza.
    if (!alive.current) return void next?.leave();
    setRejoining(false);
    if (!next) return lost("No se pudo volver a tu partida");
    // En una sala nueva el avión puede ser otro.
    if (next.roomId !== seat.current!.roomId) state.current.id = -1;
    attach(client, next);
  }
  async function start() {
    gyro.unlock();
    wait(true);
    notify("");
    audio();
    try {
      const client = new Client(location.origin + "/game");
      const pilot = { jet, paint, name: name.trim() };
      const [roomId, team] = invite.split(".");
      const r = invite
        ? await client.joinById(roomId, {
            ...pilot,
            friend: true,
            team: team ? Number(team) : undefined,
          })
        : await client.joinOrCreate("air", { size, teams, ...pilot });
      if (!alive.current) {
        void r.leave();
        return;
      }
      attach(client, r);
    } catch {
      notify(
        invite
          ? "No se pudo entrar. La sala puede estar llena o haber terminado."
          : "No se pudo conectar",
      );
      wait(false);
    }
  }
  // El panel se cierra solo cuando entra alguien.
  const before = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (!inviting) before.current = undefined;
    else if (frame) {
      if (before.current !== undefined && frame.humans > before.current)
        setInviting(false);
      before.current = frame.humans;
    }
  }, [inviting, frame]);
  useEffect(() => {
    if (resume) {
      wait(true);
      pick(resume.jet);
      state.current.jet = resume.jet;
      void comeBack(new Client(location.origin + "/game"));
    }
    if (auto) void start();
  }, []);
  const drag = useRef(0);

  return (
    <main className="air">
      <canvas
        ref={canvas}
        onPointerDown={(e) => {
          drag.current = e.clientX;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            if (frame)
              state.current.look = Math.max(
                -Math.PI,
                Math.min(
                  Math.PI,
                  (state.current.look || 0) +
                    (e.clientX - drag.current) * 0.014,
                ),
              );
            else state.current.angle += (e.clientX - drag.current) * 0.014;
            drag.current = e.clientX;
          }
        }}
        onLostPointerCapture={() => (state.current.look = 0)}
      />
      <div className="airActions">
        <button className="airBack" onClick={exit}>
          <ArrowLeft size={20} /> Salir
        </button>
        {me && frame && (
          <button
            className="airShare"
            aria-expanded={inviting}
            aria-label={
              "Invitar a la partida. Pilotos humanos: " + frame.humans
            }
            onClick={() => setInviting(!inviting)}
          >
            <Users size={16} />
            {"Invitar · " + frame.humans}
          </button>
        )}
      </div>
      {inviting && me && room.current && (
        <div className="airInvite" role="dialog" aria-label="Invitar">
          <div className="airInviteTitle">
            <b>Invita a tu vuelo</b>
            <button aria-label="Cerrar" onClick={() => setInviting(false)}>
              ✕
            </button>
          </div>
          <PlayerList code={flightCode()} />
          <button onClick={shareFlight}>
            <Share2 size={16} />
            {copied ? "Copiado" : "Compartir enlace"}
          </button>
        </div>
      )}
      <canvas className="radar" />
      {room.current && me && <Emotes room={room.current} />}
      <AirStreak banner={stats.banner} />
      {me && frame && <AirBoard frame={frame} id={me.id} />}
      {rejoining && (
        <div className="netNotice" role="status">
          Reconectando…
        </div>
      )}
      {!me || !frame ? (
        <>
          <div className="airSpin">
            <Rotate3D /> Arrastra para girar
          </div>
          <div className="hangar">
            <small>ESCUADRÓN 01　/　BAHÍA CORAL</small>
            <strong>
              MB AIR <i>WAR</i>
            </strong>
            <div>
              {jets.map((j, i) => (
                <button
                  key={j}
                  disabled={busy}
                  aria-pressed={jet === i}
                  onClick={() => {
                    pick(i);
                    state.current.jet = i;
                    state.current.angle = -0.68;
                  }}
                >
                  {j}
                </button>
              ))}
            </div>
            <span>
              {jet
                ? "Giro ágil · Turbina única"
                : "Alta velocidad · Doble turbina"}
            </span>
            <div
              className="airPaints"
              role="group"
              aria-label="Color del avión"
            >
              {paints.map((c, i) => (
                <button
                  key={c.name}
                  disabled={busy}
                  aria-label={"Color " + c.name}
                  aria-pressed={paint === i}
                  style={{ background: swatch(c.color) }}
                  onClick={() => {
                    setPaint(i);
                    state.current.paint = i;
                    try {
                      localStorage.setItem(paintKey, String(i));
                    } catch {
                      /* Sin almacenamiento solo dura la visita. */
                    }
                  }}
                >
                  {paint === i ? "✓" : ""}
                </button>
              ))}
            </div>
            {invite ? (
              <b>Invitación de vuelo · Elige tu avión</b>
            ) : (
              <>
                <div>
                  {["Todos contra todos", "Equipos"].map((t, i) => (
                    <button
                      key={t}
                      disabled={busy}
                      aria-pressed={teams === !!i}
                      onClick={() => mode(!!i)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div>
                  {[10, 20, 32].map((n) => (
                    <button
                      disabled={busy}
                      key={n}
                      aria-pressed={n === size}
                      onClick={() => count(n)}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </>
            )}
            <label className="airGain">
              Sensibilidad
              <input
                type="range"
                min="55"
                max="145"
                step="5"
                defaultValue={100}
                onChange={(e) => {
                  sensitivity.current = e.target.valueAsNumber;
                  e.target.nextElementSibling!.textContent =
                    e.target.value + "%";
                }}
              />
              <output>100%</output>
            </label>
            <div className="airGo">
              <button className="takeoff" disabled={busy} onClick={start}>
                <Plane />
                {busy ? "CONECTANDO" : invite ? "UNIRME" : "DESPEGAR"}
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  // Para compartir sala hay que estar dentro: despega y abre la lista.
                  setInviting(true);
                  void start();
                }}
              >
                <Users size={18} /> Invitar
              </button>
            </div>
            <div className="airHangarSound">
              <SoundToggles text />
            </div>
            {error && <b role="alert">{error}</b>}
          </div>
        </>
      ) : (
        <>
          {gyro.available && (
            <div className="airGyro">
              <button
                aria-pressed={gyro.mode !== "off"}
                aria-label={"Inclinar el móvil: " + gyroNames[gyro.mode]}
                onClick={gyro.cycle}
              >
                <Smartphone size={18} />
                {gyro.denied ? "Sin permiso" : gyroNames[gyro.mode]}
              </button>
              {gyro.mode !== "off" && (
                <button aria-label="Recalibrar" onClick={gyro.recenter}>
                  Centrar
                </button>
              )}
            </div>
          )}
          {frame.time > 0 && me.hp > 0 && (
            <div className={"airNotice " + (me.incoming ? "danger" : "")}>
              {me.incoming
                ? me.flareCd > 0
                  ? "¡MISIL! Usa turbo"
                  : "¡MISIL! Lanza bengalas"
                : me.guard
                  ? "Escudo · " + Math.ceil(me.guard) + " s"
                  : me.grace > 0
                    ? "Protección IA · " + Math.ceil(me.grace) + " s"
                    : me.turbo > 3
                      ? "TURBO"
                      : me.lock >= 0
                        ? "Objetivo fijado"
                        : ""}
            </div>
          )}
          <button
            className={
              "airFlare " + (me.incoming && !me.flareCd ? "danger" : "")
            }
            aria-label="Bengalas"
            disabled={me.flareCd > 0 || me.hp <= 0}
            onPointerDown={() => (input.current.flare = true)}
          >
            <Sparkles size={20} />
            {me.flareCd > 0 ? me.flareCd.toFixed(1) + " s" : "Bengalas"}
          </button>
          <div className="airMoves">
            <button
              aria-label="Flaps"
              aria-pressed={me.flap}
              disabled={me.hp <= 0}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                input.current.flap = true;
              }}
              onLostPointerCapture={() => (input.current.flap = false)}
            >
              <ChevronsDown size={18} />
              Flaps
            </button>
            {(["loop", "roll"] as const).map((k, i) => {
              const Icon = [RefreshCw, RotateCw][i];
              const wait = k === "loop" ? me.loopCd : me.rollCd;
              const label = ["Loop", "Tonel"][i];
              return (
                <button
                  key={k}
                  aria-label={label}
                  disabled={wait > 0 || me.trick > 0 || me.hp <= 0}
                  onPointerDown={() => (input.current[k] = true)}
                >
                  <Icon size={18} />
                  {wait > 0 ? Math.ceil(wait) + " s" : label}
                </button>
              );
            })}
          </div>
          <div className="airSound">
            <SoundToggles />
          </div>
          <div className="airScore">
            <span>{frame.time}s</span> ·
            {frame.teams
              ? (me.team ? "Rojo " : "Azul ") + frame.scores.join(" : ")
              : "Individual"}
            · <span>{me.kills} bajas</span>
          </div>
          <div className="airLife">
            {me.hp} PV · {Math.round(me.y)} m
            <small>{Math.round(me.speed * 3.6)} km/h</small>
            <progress value={me.hp} max={100} />
          </div>
          {frame.time === 0 ? (
            <div className="airResult">
              {frame.teams
                ? "Azul " + frame.scores[0] + " · Rojo " + frame.scores[1]
                : "Resultados"}
              {[...frame.players]
                .sort((a, b) => b.kills - a.kills)
                .slice(0, 4)
                .map((p) => (
                  <div key={p.id}>
                    {p.name} · {p.kills}
                  </div>
                ))}
              <AirMedals summary={stats.summary} />
              {frame.next !== undefined && (
                <b role="timer">Revancha en {frame.next} s</b>
              )}
              <button onClick={exit}>Menú</button>
            </div>
          ) : me.hp <= 0 ? (
            <div className="airResult">Reaparición · {Math.ceil(me.wait)}</div>
          ) : null}
          <div
            className="airStick"
            onPointerDown={(e) => {
              if (finger.current !== null) return;
              finger.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              steer(e);
            }}
            onPointerMove={(e) => {
              if (
                finger.current === e.pointerId &&
                e.currentTarget.hasPointerCapture(e.pointerId)
              )
                steer(e);
            }}
            onLostPointerCapture={(e) => {
              if (finger.current !== e.pointerId) return;
              finger.current = null;
              input.current.x = input.current.y = 0;
              e.currentTarget.firstElementChild!.removeAttribute("style");
            }}
          >
            <b />
          </div>
          <div className="airFire">
            {(["boost", "rocket", "seek", "gun"] as const).map((k, i) => {
              const Icon = [ChevronsUp, Rocket, Scan, Crosshair][i];
              return (
                <button
                  key={k}
                  aria-label={["Turbo", "Cohete", "Guiado", "Disparar"][i]}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    input.current[k] = true;
                  }}
                  onLostPointerCapture={() => {
                    if (k === "gun") input.current[k] = false;
                  }}
                >
                  <Icon />
                  {i === 0 && me.turbo > 0
                    ? me.turbo > 3
                      ? "Turbo!"
                      : me.turbo.toFixed(1)
                    : (i === 1 || i === 2) && me.cd > 0
                      ? me.cd.toFixed(1)
                      : ["Turbo", "Cohete", "Guiado", "Fuego"][i]}
                </button>
              );
            })}
          </div>
          <div className="airKeys">
            WASD · Mayús turbo · Espacio fuego · Q cohete · E guiado · F
            bengalas · C flaps · R loop · T tonel
          </div>
        </>
      )}
    </main>
  );
  function steer(e: React.PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect(),
      r = rect.width / 2,
      x = e.clientX - rect.left - r,
      y = e.clientY - rect.top - r,
      d = Math.max(r * 0.68, Math.hypot(x, y));
    input.current.x = x / d;
    input.current.y = -y / d;
    (e.currentTarget.firstElementChild as HTMLElement).style.transform =
      "translate(" + (x / d) * r * 0.61 + "px," + (y / d) * r * 0.61 + "px)";
  }
}
