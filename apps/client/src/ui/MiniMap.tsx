import { circuits, type MapId } from "shared/catalog";

// Color propio de cada pista en el selector.
const colors: Record<MapId, string> = {
  senda: "#b98cff",
  fuga: "#ff62b0",
  vuelo: "#33e6a6",
  pasarela: "#ffc12e",
  hielo: "#7fe3ff",
  coral: "#ff8566",
};

/** Vista cenital del recorrido real: salida a la izquierda, meta a la derecha. */
export function MiniMap({ map }: { map: MapId }) {
  const blocks = circuits[map].blocks.filter(
    (b) => !["goal", "moving", "block"].includes(b.id) && !/^gate/.test(b.id),
  );
  const left = Math.min(...blocks.map((b) => b.center[0] - b.size[0] / 2)),
    right = Math.max(...blocks.map((b) => b.center[0] + b.size[0] / 2));
  // Distancia desde el borde trasero de la salida (z = 5).
  const along = (z: number) => 5 - z;
  const end = Math.max(...blocks.map((b) => along(b.center[2] - b.size[2] / 2)));
  const start = along(-3),
    finish = along(circuits[map].finish);
  return (
    <svg
      className="miniMap"
      viewBox={`-6 ${left - 6} ${end + 12} ${right - left + 12}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g fill={colors[map]} stroke={colors[map]}>
        {blocks.map((b) => (
          <rect
            key={b.id}
            x={along(b.center[2]) - b.size[2] / 2}
            y={b.center[0] - b.size[0] / 2}
            width={b.size[2]}
            height={b.size[0]}
          />
        ))}
      </g>
      <path
        d={`M${start} -10V10`}
        stroke="#fff"
        strokeWidth="4"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={`M${finish} -13V13`}
        stroke="#fff"
        strokeWidth="7"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d={`M${finish} -13V13`}
        stroke="#111"
        strokeWidth="7"
        strokeDasharray="4 4"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
