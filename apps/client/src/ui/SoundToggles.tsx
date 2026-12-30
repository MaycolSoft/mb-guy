import { useSyncExternalStore } from "react";
import { Music, Volume2, VolumeX } from "lucide-react";
import { channelOn, onChannels, toggleChannel } from "../sound.js";
import "./sound.css";

// Dos interruptores: compactos en partida, con texto en los menús.
export function SoundToggles({ text = false }: { text?: boolean }) {
  const music = useSyncExternalStore(onChannels, () => channelOn("music"));
  const sfx = useSyncExternalStore(onChannels, () => channelOn("sfx"));
  return (
    <>
      <button
        type="button"
        className={"audio" + (music ? "" : " muted")}
        aria-label={text ? undefined : "Música"}
        aria-pressed={music}
        title="Música"
        onClick={() => toggleChannel("music")}
      >
        <Music size={20} />
        {text && (music ? " Música activa" : " Música apagada")}
      </button>
      <button
        type="button"
        className="audio"
        aria-label={text ? undefined : "Efectos de sonido"}
        aria-pressed={sfx}
        title="Efectos"
        onClick={() => toggleChannel("sfx")}
      >
        {sfx ? <Volume2 size={20} /> : <VolumeX size={20} />}
        {text && (sfx ? " Efectos activos" : " Efectos apagados")}
      </button>
    </>
  );
}
