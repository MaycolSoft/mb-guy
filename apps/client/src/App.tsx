import { Shows, Route } from "./ui/Shows.js";
import { music } from "./sound.js";
import { Plane } from "lucide-react";
import {
  ArrowLeft,
  Settings,
  MapPinned,
  Users,
  Shirt,
  Dices,
  RotateCcw,
  Swords,
  Flag,
  Play,
  Check,
  ChevronRight,
  Gamepad2,
} from "lucide-react";
import { useRef } from "react";
import { lazy, Suspense, useEffect, useState } from "react";
import { audio } from "./sound.js";
import { SoundToggles } from "./ui/SoundToggles.js";
// Estilos de la partida: aquí para que su orden no dependa de la carga diferida.
import "./ui/raceHud.css";
import "./ui/lobby.css";
import {
  resume,
  readSeat,
  saveSeat,
  clearSeat,
  type RaceSeat,
} from "./network/seat.js";
import { Client } from "@colyseus/sdk";
import { skins, roster, modes, war, type Mode } from "shared/catalog";
import { type SkinId, maps, type MapId, type Race } from "shared/catalog";
import { connect, type Session } from "./network/session.js";
import { MiniMap } from "./ui/MiniMap.js";
import { TrackPicker } from "./ui/TrackPicker.js";
const Air = lazy(() => import("./Air.js"));
// Three.js queda fuera del primer paquete: el menú aparece antes en móviles.
const loadPreview = () => import("./ui/SkinPicker.js");
const Preview = lazy(async () => ({ default: (await loadPreview()).Preview }));
const SkinPicker = lazy(async () => ({
  default: (await loadPreview()).SkinPicker,
}));
// La partida se descarga antes de entrar, para montar sin perder mensajes.
let Game: typeof import("./Game.js").Game;
async function loadGame() {
  Game = (await import("./Game.js")).Game;
}
const invitation = /^#sala=([A-Z2-9]{6})$/i
  .exec(location.hash)?.[1]
  ?.toUpperCase();

// Sufijo opcional .0/.1: equipo de quien invita.
const airInvitation = /^#air=([a-zA-Z0-9_-]{1,64}(?:\.[01])?)$/.exec(
  location.hash,
)?.[1];
// Plaza de antes de recargar; un enlace a otra partida tiene prioridad.
const stored = readSeat();
const seat =
  stored &&
  (!invitation || (stored.kind === "race" && stored.code === invitation)) &&
  (!airInvitation ||
    (stored.kind === "air" && airInvitation.startsWith(stored.roomId)))
    ? stored
    : undefined;

export function App() {
  const [invited, setInvited] = useState(Boolean(invitation) && !seat);
  const angle = useRef(0);
  const [page, open] = useState(invitation ? "rooms" : "home");
  const [mode, modeSet] = useState<Mode>("race");
  const [target, fill] = useState(8),
    [difficulty, level] = useState(1);
  const [skinId, select] = useState<SkinId>(() => {
    let previous = "";
    try {
      previous = localStorage.getItem("mb.skin") || "";
    } catch {}
    const pool = roster.filter((k) => k !== previous);
    return pool[Math.floor(Math.random() * pool.length)];
  });
  const [mapId, choose] = useState<MapId>("fuga");
  const [session, set] = useState<Session | "solo">(),
    [name, rename] = useState(() => {
      try {
        return localStorage.getItem("mb.name") || "";
      } catch {
        return "";
      }
    }),
    [code, change] = useState(invitation || ""),
    [error, show] = useState(""),
    [busy, wait] = useState(false);
  const [welcome, setWelcome] = useState(
    () => !seat && !invitation && !name.trim(),
  );
  useEffect(() => {
    try {
      localStorage.setItem("mb.name", name.trim());
    } catch {}
  }, [name]);
  useEffect(() => {
    try {
      localStorage.setItem("mb.skin", skinId);
    } catch {}
  }, [skinId]);
  useEffect(() => {
    if (invitation)
      history.replaceState(null, "", location.pathname + location.search);
  }, []);
  // Sala en la que se quiere seguir; salir a propósito la borra.
  const active = useRef<Session | undefined>(undefined);
  const [rejoining, setRejoining] = useState(false);
  function leave() {
    void active.current?.leave();
    active.current = undefined;
    clearSeat();
    setRejoining(false);
  }
  function watch(room: Session) {
    room.reconnection.enabled = false;
    active.current = room;
    // Los escucha Emotes; aquí evita avisos antes de que se monte.
    room.onMessage("notice", () => {});
    let difficulty = 1,
      saved: RaceSeat | undefined;
    room.onMessage("difficulty", (d: number) => (difficulty = d));
    room.send("hello");
    function keep() {
      const s = room.state,
        me = s?.players?.get(room.sessionId);
      if (!me || active.current !== room) return;
      saved = {
        kind: "race",
        token: room.reconnectionToken,
        roomId: room.roomId,
        name: me.name,
        skinId: me.skinId,
        code: s.code,
        mapId: s.mapId,
        mode: s.mode,
        target: s.target,
        difficulty,
        track: s.track,
      };
      saveSeat(saved);
    }
    const timer = setInterval(keep, 1000);
    room.onLeave(async (status) => {
      clearInterval(timer);
      if (active.current !== room) return;
      if (status !== 4000 && saved) {
        setRejoining(true);
        const next = await resume<Race>(
          new Client(location.origin + "/game"),
          saved,
          () => active.current !== room,
        );
        // Si mientras tanto salió, se libera la plaza.
        if (active.current !== room) return void next?.leave();
        setRejoining(false);
        if (next) {
          watch(next);
          set(next);
          return;
        }
      }
      if (status !== 4000) show("Conexión perdida. Vuelve a entrar.");
      clearSeat();
      active.current = undefined;
      set((current) => (current === room ? undefined : current));
    });
  }
  // Vuelta a la carrera o MB WAR tras recargar.
  const [returning, setReturning] = useState(seat?.kind === "race");
  const cancelled = useRef(false);
  function stopReturning() {
    cancelled.current = true;
    setReturning(false);
  }
  useEffect(() => {
    if (seat?.kind !== "race") return;
    void loadGame()
      .then(() =>
        resume<Race>(
          new Client(location.origin + "/game"),
          seat,
          () => cancelled.current,
        ),
      )
      .catch(() => undefined)
      .then((room) => {
        if (cancelled.current) return void room?.leave();
        setReturning(false);
        if (room) {
          watch(room);
          set(room);
        } else {
          clearSeat();
          show("No se pudo volver: la partida ya empezó o terminó.");
        }
      });
  }, []);
  async function enter(
    mode: "solo" | "join" | "create",
    gameMode: Mode = "free",
    joinCode = code,
  ) {
    if (busy) return;
    show("");
    if (!document.createElement("canvas").getContext("webgl2"))
      return show("Activa WebGL 2 para jugar.");

    if (mode === "join" && !/^[A-Z2-9]{6}$/.test(joinCode))
      return show("El código tiene seis letras o números del 2 al 9.");
    audio(true);
    wait(true);
    try {
      await loadGame();
      if (mode === "solo") {
        await (
          await import("shared")
        ).ready;
        set("solo");
        return;
      }
      const room = await connect(
        name.trim() || "Jugador",
        mapId,
        skinId,
        { mode: gameMode, target, difficulty },
        mode === "join" ? joinCode : undefined,
      );
      watch(room);
      setInvited(false);
      set(room);
    } catch {
      show(
        mode === "join"
          ? "Revisa el código y si hay plazas libres."
          : "No se pudo iniciar. Reintenta.",
      );
    } finally {
      wait(false);
    }
  }
  function navigate(next: string) {
    angle.current = 0;
    show("");
    open(next);
  }
  function equip(k: SkinId) {
    select(k);
    navigate("home");
  }
  function roll() {
    const pool = roster.filter((k) => k !== skinId);
    equip(pool[Math.floor(Math.random() * pool.length)]);
  }
  const [lite, setLite] = useState(false);
  const [air, setAir] = useState<string | undefined>(
    seat?.kind === "air" ? "" : airInvitation,
  );
  const [airSeat, setAirSeat] = useState(
    seat?.kind === "air" ? seat : undefined,
  );
  // Cada invitación aceptada remonta el hangar y despega sola.
  const [flight, setFlight] = useState(0);
  useEffect(() => {
    function accept(e: Event) {
      const invite = (e as CustomEvent<string>).detail;
      stopReturning();
      leave();
      setAirSeat(undefined);
      set(undefined);
      setWelcome(false);
      setInvited(false);
      navigate("home");
      if (invite.startsWith("air=")) {
        setFlight((n) => n + 1);
        setAir(invite.slice(4));
      } else {
        setFlight(0);
        setAir(undefined);
        change(invite);
        void enter("join", "free", invite);
      }
    }
    window.addEventListener("mb:invite", accept);
    return () => window.removeEventListener("mb:invite", accept);
  });
  // Adelanta la descarga de la partida cuando el menú ya se ve.
  useEffect(() => {
    const timer = setTimeout(() => void loadGame().catch(() => {}), 1500);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (air === undefined && !session) return music("lobby");
  }, [air, session]);
  if (air !== undefined)
    return (
      <Suspense fallback="Preparando hangar…">
        <Air
          key={flight}
          auto={flight > 0}
          resume={airSeat}
          name={name}
          invite={air}
          exit={() => {
            if (air)
              history.replaceState(
                null,
                "",
                location.pathname + location.search,
              );
            setFlight(0);
            setAirSeat(undefined);
            setAir(undefined);
          }}
        />
      </Suspense>
    );
  if (session)
    return (
      <Game
        lite={lite}
        skinId={skinId}
        mapId={mapId}
        session={session}
        rejoining={rejoining}
        exit={() => {
          leave();
          navigate("home");
          set(undefined);
        }}
      />
    );

  if (returning)
    return (
      <section className="hub overlay">
        <div className="sheet">
          <h2>Volviendo a tu partida…</h2>
          <button
            onClick={() => {
              stopReturning();
              clearSeat();
            }}
          >
            Cancelar
          </button>
        </div>
      </section>
    );
  if (page === "skins")
    return (
      <Suspense fallback={<section className="hub wardrobe" />}>
        <SkinPicker id={skinId} select={equip} />
      </Suspense>
    );
  const back = (
    <button aria-label="Volver" onClick={() => navigate("home")}>
      <ArrowLeft /> Volver
    </button>
  );
  if (page === "maps")
    return (
      <section className="hub overlay">
        <div className="sheet trackSheet">
          <h2>Pistas</h2>
          <div className="tracks">
            {(Object.keys(maps) as MapId[]).map((k) => (
              <button
                key={k}
                aria-pressed={mapId === k}
                onClick={() => {
                  choose(k);
                  navigate("home");
                }}
              >
                <MiniMap map={k} />
                <span>
                  {maps[k]}
                  {mapId === k && <Check />}
                </span>
              </button>
            ))}
          </div>
          {back}
        </div>
      </section>
    );
  const battle = page === "war";
  const status = (busy || error) && (
    <p role="status">{busy ? "Cargando…" : error}</p>
  );
  const nameField = (
    <label>
      Tu nombre
      <input
        placeholder="Escribe aquí"
        maxLength={16}
        autoComplete="nickname"
        enterKeyHint="go"
        value={name}
        onChange={(e) => rename(e.target.value)}
      />
    </label>
  );
  if (invited)
    return (
      <section className="hub overlay">
        <form
          className="sheet nameSheet"
          onSubmit={(e) => {
            e.preventDefault();
            void enter("join");
          }}
        >
          <h2>Te invitaron a jugar</h2>
          {nameField}
          <button
            type="submit"
            className="gold"
            disabled={busy || !name.trim()}
          >
            Entrar
          </button>
          {status}
          <button type="button" onClick={() => setInvited(false)}>
            <ArrowLeft /> Volver
          </button>
        </form>
      </section>
    );
  if (welcome)
    return (
      <section className="hub overlay">
        <form
          className="sheet nameSheet"
          onSubmit={(e) => {
            e.preventDefault();
            setWelcome(false);
          }}
        >
          <h2>¿Cómo te llamas?</h2>
          <p className="rule">Así te verán los demás en la partida.</p>
          {nameField}
          <button type="submit" className="gold" disabled={!name.trim()}>
            Continuar
          </button>
        </form>
      </section>
    );
  if (battle || page === "race")
    return (
      <section className="hub overlay">
        <article className="setup sheet">
          <div>
            <h1>
              {battle ? (
                <>
                  MB <em>WAR</em>
                </>
              ) : (
                "Carrera"
              )}
            </h1>
            {battle ? (
              <div className="choices">
                {(Object.keys(modes) as Mode[]).filter(war).map((k) => (
                  <button
                    key={k}
                    aria-pressed={k === mode}
                    onClick={() => modeSet(k)}
                  >
                    {modes[k]}
                  </button>
                ))}
              </div>
            ) : (
              <b>{maps[mapId]}</b>
            )}
            <p className="rule">
              {
                {
                  royale:
                    "Empuja a tus rivales al vacío. Solo puede quedar uno.",
                  teams: "Azul contra Rojo. Elimina al equipo rival.",
                  flag: "Roba la bandera rival y llévala a tu base. Si caes, la pierdes.",
                  floor:
                    "Cada 15 s desaparece un anillo. Mantente en el centro.",
                  race: "Comparte la sala y espera a tus amigos. Los bots ocupan las plazas libres al iniciar.",
                  free: "",
                }[mode]
              }
            </p>
          </div>
          <div>
            <b>
              {battle
                ? "Completar con bots"
                : "Corredores en total · tú, amigos y bots"}
            </b>
            <div className="choices sizes">
              {[0, 8, 16, 32].map((n) => (
                <button
                  key={n}
                  aria-pressed={n === target}
                  onClick={() => fill(n)}
                >
                  {n || (battle ? "No" : "Sin bots")}
                </button>
              ))}
            </div>
            {target > 0 && (
              <div className="choices levels">
                {["Fácil", "Normal", "Difícil"].map((n, i) => (
                  <button
                    key={n}
                    aria-pressed={difficulty === i}
                    onClick={() => level(i)}
                  >
                    {n}
                  </button>
                ))}
              </div>
            )}
            <div className="pages">
              {back}
              <button
                className="gold"
                disabled={busy}
                onClick={() => enter("create", mode)}
              >
                {battle ? "Crear sala" : "Crear carrera"}
              </button>
            </div>
            {status}
          </div>
        </article>
      </section>
    );
  if (page === "modes")
    return (
      <Shows
        busy={busy}
        error={error}
        back={() => navigate("home")}
        go={(i) => {
          audio();
          if (i === 3) setAir("");
          else if (i === 2) void enter("solo");
          else {
            modeSet(i ? "royale" : "race");
            navigate(i ? "war" : "race");
          }
        }}
      />
    );
  if (page !== "home")
    return (
      <section className="hub overlay">
        <div className="sheet">
          {page === "settings" ? (
            <>
              <h2>Ajustes</h2>
              <button aria-pressed={lite} onClick={() => setLite(!lite)}>
                Gráficos de pista · {lite ? "Ahorro" : "Adaptativos"}
              </button>
              <SoundToggles text />
              <TrackPicker />
            </>
          ) : page === "rooms" ? (
            <>
              <h2>Salas privadas</h2>
              <button
                disabled={busy}
                onClick={() => {
                  modeSet("race");
                  navigate("race");
                }}
              >
                <Flag /> Carrera con amigos
              </button>
              <button
                className="gold"
                disabled={busy}
                onClick={() => enter("create")}
              >
                <Users /> Crear sala privada
              </button>
              <div className="row">
                <input
                  aria-label="Código de sala"
                  placeholder="Código"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  maxLength={6}
                  value={code}
                  onChange={(e) => change(e.target.value.trim().toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void enter("join");
                  }}
                />
                <button disabled={busy} onClick={() => enter("join")}>
                  Entrar
                </button>
              </div>
            </>
          ) : null}
          {status}
          {back}
        </div>
      </section>
    );
  return (
    <section className="hub lobby">
      <Suspense fallback={<div className="world" />}>
        <Preview id={skinId} angle={angle} />
      </Suspense>
      <div className="brand">
        MB <em>GUY</em>
      </div>
      <label className="nameTag">
        <span aria-hidden="true">✏️</span>
        <input
          aria-label="Tu nombre"
          placeholder="Jugador"
          maxLength={16}
          value={name}
          onChange={(e) => rename(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
      </label>
      <button
        className="config"
        aria-label="Ajustes"
        onClick={() => navigate("settings")}
      >
        <Settings />
      </button>
      <nav>
        <button className="airLaunch" onClick={() => setAir("")}>
          <Plane />
          MB AIR WAR
        </button>
        <button onClick={() => navigate("skins")}>
          <Shirt />
          Personajes
        </button>
        <button onClick={() => navigate("maps")}>
          <MapPinned />
          Mapas
        </button>
        <button onClick={() => navigate("rooms")}>
          <Users />
          Salas
        </button>
      </nav>
      <div className="quick">
        <button className="dice" aria-label="Personaje al azar" onClick={roll}>
          <Dices />
        </button>
        <button onClick={() => navigate("skins")}>
          {skins[skinId].name}
          <ChevronRight size={17} />
        </button>
        <button
          aria-label="Frente"
          onClick={() =>
            (angle.current =
              Math.round(angle.current / (2 * Math.PI)) * 2 * Math.PI)
          }
        >
          <RotateCcw />
        </button>
      </div>
      <div className="launch">
        <button onClick={() => navigate("maps")}>
          <Route map={mapId} />
          {maps[mapId]}
          <ChevronRight size={18} />
        </button>
        <button className="gold" onClick={() => navigate("modes")}>
          <Play fill="currentColor" />
          JUGAR
        </button>
      </div>
      {status}
    </section>
  );
}
