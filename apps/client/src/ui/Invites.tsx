import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { UserPlus } from "lucide-react";
import { social } from "../network/social.js";
import { inviteSound } from "../sound.js";

const useSocial = () => useSyncExternalStore(social.subscribe, social.get);

export function InvitePlayers({
  code,
  label = "Invitar jugadores",
  joined,
}: {
  joined: number;
  code: string;
  label?: string;
}) {
  const { me, players } = useSocial();
  const [open, show] = useState(false);
  const others = players.filter((p) => p.id !== me);
  // Se cierra solo cuando entra alguien.
  const before = useRef(joined);
  useEffect(() => {
    if (joined > before.current) show(false);
    before.current = joined;
  }, [joined]);
  return (
    <>
      <button
        className="invite"
        aria-expanded={open}
        onClick={() => show(!open)}
      >
        <UserPlus size={18} /> {label} ({others.length})
      </button>
      {open && <PlayerList code={code} />}
    </>
  );
}

export function PlayerList({ code }: { code: string }) {
  const { me, players } = useSocial();
  const [sent, mark] = useState<string[]>([]);
  const others = players.filter((p) => p.id !== me);
  return (
    <ul className="onlineList">
      {others.length === 0 && <li>Nadie más tiene el juego abierto.</li>}
      {others.map((p) => (
        <li key={p.id}>
          <span>🟢 {p.name}</span>
          <button
            disabled={sent.includes(p.id)}
            onClick={() => {
              social.invite(p.id, code);
              mark((list) => [...list, p.id]);
              setTimeout(
                () => mark((list) => list.filter((id) => id !== p.id)),
                5000,
              );
            }}
          >
            {sent.includes(p.id) ? "Enviada ✓" : "Invitar"}
          </button>
        </li>
      ))}
    </ul>
  );
}

export function InviteNotice() {
  const { invite } = useSocial();
  useEffect(() => {
    if (!invite) return;
    const title = document.title;
    function alert() {
      if (document.hidden) return;
      inviteSound();
      navigator.vibrate?.([250, 120, 250]);
    }
    document.title = "MB: " + invite.from + " te invitó";
    alert();
    // En segundo plano no suena: se repite al volver.
    document.addEventListener("visibilitychange", alert);
    return () => {
      document.title = title;
      document.removeEventListener("visibilitychange", alert);
    };
  }, [invite]);
  if (!invite) return null;
  return (
    <div className="inviteNotice" role="alertdialog" aria-label="Invitación">
      <strong>MB</strong>
      <b>{invite.from} te invitó</b>
      <button
        className="accept"
        onClick={() => {
          social.dismiss();
          // App sale de donde esté y entra en la sala.
          window.dispatchEvent(
            new CustomEvent("mb:invite", { detail: invite.code }),
          );
        }}
      >
        Aceptar
      </button>
      <button onClick={social.dismiss}>No</button>
    </div>
  );
}
