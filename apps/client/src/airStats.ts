// Rachas, medallas y récord personal de MB AIR WAR, derivados del Frame.
import { createElement as h, useEffect, useRef, useState } from "react";
import type { Frame } from "shared/air";
import { streakSound } from "./sound.js";
import "./airStats.css";

const key = "mbair.record";
/** Ventana para encadenar derribos (doble, triple). */
const chainMs = 8000;
const bannerMs = 2400;
/** Vibración por nivel de aviso (1 a 4). */
const buzz = [[40], [50, 40, 80], [70, 40, 70, 40, 140], [90, 50, 90, 50, 250]];

type Record = { kills: number; streak: number };
type Summary = { medals: string[]; record: Record; fresh: boolean };

function load(): Record {
  try {
    const r = JSON.parse(localStorage.getItem(key) || "{}");
    return { kills: Number(r.kills) || 0, streak: Number(r.streak) || 0 };
  } catch {
    return { kills: 0, streak: 0 };
  }
}
function save(r: Record) {
  try {
    localStorage.setItem(key, JSON.stringify(r));
  } catch {
    /* Sin almacenamiento: el récord dura lo que la página. */
  }
}
function begin(kills: number, record: Record) {
  return {
    kills,
    start: record.kills,
    streak: 0,
    best: 0,
    chain: 0,
    last: 0,
    deaths: 0,
    dead: false,
    over: false,
  };
}
/** Texto y nivel del aviso: cuanto más alto, más intenso. */
function title(streak: number, chain: number): [string, number] | undefined {
  if (streak === 8) return ["¡Leyenda del cielo!", 4];
  if (streak === 5) return ["¡Imparable!", 3];
  if (chain === 2) return ["¡Doble derribo!", 1];
  if (chain === 3) return ["¡Triple derribo!", 2];
  if (chain > 3) return ["¡Lluvia de derribos!", 3];
  if (streak === 3) return ["¡En racha!", 2];
}
function celebrate(level: number) {
  streakSound(level);
  try {
    navigator.vibrate?.(buzz[level - 1]!);
  } catch {
    /* Sin vibración. */
  }
}
type Banner = { text: string; level: number; serial: number };

export function useAirStats(frame: Frame | undefined, id: number) {
  const [banner, setBanner] = useState<Banner>();
  const serial = useRef(0);
  const [summary, setSummary] = useState<Summary>();
  const record = useRef<Record | undefined>(undefined);
  const round = useRef<ReturnType<typeof begin> | undefined>(undefined);
  useEffect(() => {
    const me = frame?.players[id];
    if (!frame || !me) {
      round.current = undefined;
      setBanner(undefined);
      setSummary(undefined);
      return;
    }
    const best = (record.current ??= load());
    let r = round.current;
    // Primer frame o revancha.
    if (!r || me.kills < r.kills || (r.over && frame.time > 0)) {
      r = round.current = begin(me.kills, best);
      setBanner(undefined);
      setSummary(undefined);
    }
    const gained = me.kills - r.kills;
    if (gained > 0) {
      const now = performance.now();
      r.kills = me.kills;
      r.streak += gained;
      r.chain = (now - r.last < chainMs ? r.chain : 0) + gained;
      r.last = now;
      r.best = Math.max(r.best, r.streak);
      const text = title(r.streak, r.chain);
      if (text) {
        const [label, level] = text;
        setBanner({ text: label, level, serial: ++serial.current });
        celebrate(level);
      }
    }
    if (me.kills > best.kills || r.best > best.streak) {
      best.kills = Math.max(best.kills, me.kills);
      best.streak = Math.max(best.streak, r.best);
      save(best);
    }
    const dead = me.hp <= 0;
    if (dead && !r.dead) {
      r.deaths++;
      r.streak = r.chain = 0;
    }
    r.dead = dead;
    if (frame.time === 0 && !r.over) {
      r.over = true;
      const medals: string[] = [];
      const top = Math.max(...frame.players.map((p) => p.kills));
      if (me.kills > 0 && me.kills === top) medals.push("🏆 As del aire");
      if (me.kills >= 5) medals.push("🎯 Artillero");
      if (r.best >= 3) medals.push("🔥 Racha de " + r.best);
      if (me.kills >= 2 && !r.deaths) medals.push("🛡️ Intocable");
      setBanner(undefined);
      const fresh = me.kills > r.start;
      if (fresh) celebrate(4);
      setSummary({ medals, record: { ...best }, fresh });
    }
  }, [frame, id]);
  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanner(undefined), bannerMs);
    return () => clearTimeout(timer);
  }, [banner]);
  return { banner, summary };
}

/** Chispas repartidas en círculo; el CSS las anima. */
function sparks(count: number) {
  return Array.from({ length: count }, (_, i) =>
    h("i", {
      key: i,
      className: "airSpark",
      style: {
        "--a": (360 / count) * i + "deg",
        "--d": 80 + (i % 3) * 34 + "px",
      },
    }),
  );
}

export function AirStreak({ banner }: { banner?: Banner }) {
  if (!banner) return null;
  const { text, level, serial } = banner;
  return h(
    "div",
    { className: "airStreak level" + level, role: "status", key: serial },
    h("span", { className: "airRays", "aria-hidden": true }),
    h("span", { className: "airFlash", "aria-hidden": true }),
    h("span", { "aria-hidden": true }, ...sparks(6 + level * 4)),
    h("b", null, h("span", null, text)),
  );
}

export function AirMedals({ summary }: { summary?: Summary }) {
  if (!summary) return null;
  const { medals, record, fresh } = summary;
  /** Las medallas entran de una en una y el récord al final. */
  const delay = (i: number) => ({ animationDelay: 0.25 + i * 0.4 + "s" });
  const line = record.kills + " bajas · racha " + record.streak;
  return h(
    "div",
    { className: "airMedals" },
    medals.length > 0 &&
      h(
        "ul",
        null,
        ...medals.map((m, i) => h("li", { key: m, style: delay(i) }, m)),
      ),
    fresh
      ? h(
          "div",
          {
            className: "airRecord",
            role: "status",
            style: delay(medals.length),
          },
          h("span", { "aria-hidden": true }, ...sparks(12)),
          h("b", null, "¡NUEVO RÉCORD!"),
          h("small", null, line),
        )
      : h("small", null, "Récord: " + line),
  );
}
