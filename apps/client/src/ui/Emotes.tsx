import { useEffect, useState } from "react";
import type { Room } from "@colyseus/sdk";
import { emotes } from "shared/catalog";

let serial = 0;
/** Emotes rápidos y avisos breves de la sala. */
export function Emotes({ room }: { room: Room<any> }) {
  const [feed, set] = useState<{ id: number; text: string }[]>([]);
  const [open, show] = useState(false);
  useEffect(() => {
    function add(text: string) {
      const id = ++serial;
      set((list) => [...list.slice(-2), { id, text }]);
      setTimeout(
        () => set((list) => list.filter((item) => item.id !== id)),
        2800,
      );
    }
    const stopNotice = room.onMessage("notice", add);
    const stopEmote = room.onMessage(
      "emote",
      (m: { name: string; n: number }) => add(m.name + " " + emotes[m.n]),
    );
    return () => {
      stopNotice();
      stopEmote();
    };
  }, [room]);
  return (
    <>
      <div className="feed" aria-live="polite">
        {feed.map((item) => (
          <div key={item.id}>{item.text}</div>
        ))}
      </div>
      <div className="emotes">
        <button
          aria-label="Emotes"
          aria-expanded={open}
          onClick={() => show(!open)}
        >
          😀
        </button>
        {open &&
          emotes.map((emote, n) => (
            <button
              key={emote}
              aria-label={"Enviar " + emote}
              onClick={() => {
                room.send("emote", n);
                show(false);
              }}
            >
              {emote}
            </button>
          ))}
      </div>
    </>
  );
}
