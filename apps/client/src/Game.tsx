import { Suspense, lazy, useEffect, useState } from "react";
import { objectives, war, type SkinId, type MapId } from "shared/catalog";
import type { Session } from "./network/session.js";
import { audio } from "./sound.js";
import { GameScene } from "./scene/GameScene.js";
import { Online } from "./scene/Online.js";
import { View } from "./scene/FollowCamera.js";
import { useControls } from "./input/useControls.js";
import { SoundToggles } from "./ui/SoundToggles.js";
import { MatchHUD } from "./ui/MatchHUD.js";
import { Emotes } from "./ui/Emotes.js";
import { Guide } from "./ui/Guide.js";
import { Look } from "./ui/Look.js";
import { TouchControls } from "./ui/TouchControls.js";
const Practice = lazy(async () => ({
  default: (await import("./scene/Practice.js")).Practice,
}));
export function Game({
  skinId,
  mapId,
  session,
  exit,
  lite,
  rejoining,
}: {
  rejoining: boolean;
  lite: boolean;
  skinId: SkinId;
  session: Session | "solo";
  mapId: MapId;
  exit: () => void;
}) {
  const [active, onMap] = useState<MapId | undefined>(
    session === "solo" ? mapId : undefined,
  );
  const controls = useControls();
  const [turned, rotate] = useState(false);
  useEffect(() => {
    const portrait = matchMedia("(orientation: portrait)");
    function change() {
      controls.reset();
      rotate(false);
    }
    portrait.addEventListener("change", change);
    return () => portrait.removeEventListener("change", change);
  }, [controls]);
  const [done, finish] = useState(false),
    [title, info] = useState(
      session === "solo" ? "Práctica libre" : "Conectando…",
    );
  return (
    <main
      className={
        (turned ? "turned " : "") +
        (session !== "solo" && session.state && war(session.state.mode)
          ? "battle"
          : "")
      }
      onPointerDownCapture={() => audio()}
    >
      <GameScene lite={lite}>
        <View.Provider value={controls.view}>
          {session === "solo" ? (
            <Suspense fallback={null}>
              <Practice
                skinId={skinId}
                mapId={mapId}
                controls={controls}
                finish={finish}
              />
            </Suspense>
          ) : (
            <Online
              onMap={onMap}
              controls={controls}
              room={session}
              finish={finish}
              info={info}
            />
          )}
        </View.Provider>
      </GameScene>
      <Look key={"look" + turned} controls={controls} turned={turned} />
      <header>
        <strong>{title}</strong>
        <button
          className="rotate"
          aria-pressed={turned}
          aria-label={turned ? "Volver a vertical" : "Jugar en horizontal"}
          onClick={() => {
            controls.reset();
            rotate(!turned);
          }}
        >
          ↻
        </button>
        <SoundToggles />
        <button onClick={exit}>Salir</button>
      </header>
      {session !== "solo" && <MatchHUD room={session} exit={exit} />}
      {session !== "solo" && <Emotes room={session} />}
      {rejoining && (
        <div className="netNotice" role="status">
          Reconectando…
        </div>
      )}
      {active && !done && (session === "solo" || !war(session.state.mode)) && (
        <Guide map={active} view={controls.view} />
      )}
      {active &&
        !done &&
        (session === "solo" || session.state?.mode === "free") && (
          <div className="mission">
            <b>Objetivo</b> {objectives[active]}
          </div>
        )}
      {done && (session === "solo" || session.state?.mode === "free") && (
        <aside>¡Meta! Sigue adelante para volver al inicio.</aside>
      )}
      <TouchControls key={String(turned)} turned={turned} controls={controls} />
    </main>
  );
}
