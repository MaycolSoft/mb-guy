import { useState } from "react";
import { circuits, type MapId } from "shared/catalog";
import "./shows.css";
const shows = [
  ["Carrera", "Llega a la meta antes que tus rivales.", "#00cef0", "#2262e7"],
  ["MB WAR", "Lucha por el control de la arena.", "#ff7e36", "#c82164"],
  ["Práctica", "Domina cada salto a tu ritmo.", "#34e5bb", "#008498"],
  ["MB AIR WAR", "Pilota y combate sobre Bahía Coral.", "#938aff", "#4d26c2"],
];
function Art({ i }: { i: number }) {
  return (
    <svg viewBox="0 0 240 175" aria-hidden="true">
      <circle cx="124" cy="82" r="76" fill="#fff2" />
      <path
        d="M0 98L240 8 240 28ZM0 116L240 59 240 73ZM0 138L240 116 240 122Z"
        fill="#fff3"
      />
      {i === 3 ? (
        <g transform="rotate(-22 120 80)">
          <path d="M0 65L115 83 0 85M0 97L114 101 0 119" fill="#99ecff" />
          <path
            d="M46 104L71 82 54 38 78 39 113 74 208 90Q237 104 191 106Z"
            fill="#ffb22a"
            stroke="#322776"
            strokeWidth="6"
          />
          <path
            d="M104 80Q147 24 180 89"
            fill="#76edff"
            stroke="#292266"
            strokeWidth="8"
          />
          <path d="M36 85 Q166 73 213 96L170 107 43 98Z" fill="white" />
          <path
            d="M115 91L56 151 93 148 166 95"
            fill="#ff497c"
            stroke="#5c246e"
            strokeWidth="5"
          />
        </g>
      ) : i === 1 ? (
        <g transform="rotate(32 120 80)">
          <rect x="108" y="42" width="26" height="130" rx="13" fill="#39206a" />
          <rect x="50" y="17" width="140" height="83" rx="22" fill="#552063" />
          <rect x="52" y="10" width="136" height="76" rx="22" fill="#ffcd29" />
          {[43, 165].map((x) => (
            <g key={x}>
              <rect
                x={x}
                y="1"
                width="34"
                height="97"
                rx="13"
                fill="#fd3473"
                stroke="#532660"
                strokeWidth="6"
              />
              <path
                d={`M${x + 10} 16v38`}
                stroke="white"
                strokeWidth="6"
                strokeLinecap="round"
              />
            </g>
          ))}
          <path
            d="M121 20L94 55 116 53 110 76 146 40 125 42 136 20"
            fill="white"
          />
        </g>
      ) : (
        <g>
          {[0, 1, 2].map((j) => (
            <g
              key={j}
              transform={`translate(${[89, 150, 39][j]} ${26 + j * 43}) skewX(-19)`}
            >
              <rect width="82" height="45" rx="10" fill="#37279a" />
              <rect
                width="82"
                height="34"
                rx="10"
                fill={i === 2 ? "#ffd239" : "#ff3981"}
              />
              <path
                d="M24 23L41 12 58 23"
                fill="none"
                stroke="white"
                strokeWidth="7"
                strokeLinejoin="round"
              />
            </g>
          ))}
          {i === 0 ? (
            <path
              d="M97 137L162 22M162 22Q185 60 221 35L191 81Q152 81 142 56"
              fill="white"
              stroke="#232963"
              strokeWidth="7"
            />
          ) : (
            <g transform="rotate(14 125 80)">
              <circle
                cx="132"
                cy="74"
                r="49"
                fill="#fff"
                stroke="#193964"
                strokeWidth="8"
              />
              <path
                d="M132 43V77L155 92"
                fill="none"
                stroke="#ff397e"
                strokeWidth="12"
                strokeLinecap="round"
              />
            </g>
          )}
        </g>
      )}
    </svg>
  );
}
export function Route({ map }: { map: MapId }) {
  const { turns, start, finish } = circuits[map];
  const path =
    "M0 0V" +
    -start +
    turns.map((t) => "V" + -t.z + "H" + t.to).join("") +
    "V" +
    -finish;
  return (
    <svg viewBox="-50 -12 100 320" width="30" height="40" aria-hidden="true">
      <path
        d={path}
        stroke="#51e8ff"
        strokeWidth="15"
        fill="none"
        strokeLinejoin="round"
      />
      <circle r="12" fill="#ffd239" />
      <circle cy={-finish} r="12" fill="white" />
    </svg>
  );
}
export function Shows({
  go,
  back,
  busy,
  error,
}: {
  go: (n: number) => void;
  back: () => void;
  busy: boolean;
  error: string;
}) {
  const [picked, pick] = useState(0);
  return (
    <section className="hub shows">
      <h1>Elige un modo</h1>
      <div
        className="showCards"
        onKeyDown={(e) => {
          const d = (
            {
              ArrowRight: 1,
              ArrowLeft: -1,
              ArrowUp: -2,
              ArrowDown: 2,
            } as Record<string, number>
          )[e.key];
          if (d) {
            e.preventDefault();
            const n = (picked + d + 4) % 4;
            pick(n);
            (e.currentTarget.children[n] as HTMLElement).focus();
          }
        }}
      >
        {shows.map(([title, desc, top, base], i) => (
          <button
            key={title}
            disabled={busy}
            style={{
              background: "linear-gradient(150deg," + top + "," + base + ")",
            }}
            aria-pressed={picked === i}
            onClick={() => pick(i)}
          >
            <Art i={i} />
            <strong>{title}</strong>
            <span>{desc}</span>
          </button>
        ))}
      </div>
      <div className="showActions">
        <button onClick={back}>Volver</button>
        <button disabled={busy} className="gold" onClick={() => go(picked)}>
          {busy ? "Cargando…" : "Jugar · " + shows[picked][0]}
        </button>
      </div>
      {error && <small role="alert">{error}</small>}
    </section>
  );
}
