import { useState } from "react";
import { Music2 } from "lucide-react";
import { tracks } from "shared/catalog";
import { currentTrack, setTrack } from "../sound.js";

export function TrackPicker({ change }: { change?: (n: number) => void }) {
  const [, update] = useState(0);
  return (
    <button
      className="trackButton"
      title="Cambiar música"
      onClick={() => {
        const next = (currentTrack() + 1) % tracks.length;
        setTrack(next);
        change?.(next);
        update((i) => i + 1);
      }}
    >
      <Music2 size={18} /> {tracks[currentTrack()]}
    </button>
  );
}
