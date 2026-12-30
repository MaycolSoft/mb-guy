import { slab, trap as hazard, wall as pillar, type Track } from "./track.js";

const jade = "#079c83";
const sandstone = "#edb064";
const gold = "#ffcf41";
const stone = "#6a4160";
const trap = "#ff4259";

// Altura libre de los pórticos y distancia de sus soportes al centro.
export const templeGates = [
  { z: -18, halfWidth: 7, height: 7.6 },
  { z: -62, halfWidth: 8, height: 8.4 },
  { z: -96, halfWidth: 8, height: 8.4 },
  { z: -129, halfWidth: 8, height: 8.4 },
  { z: -162, halfWidth: 6.5, height: 7.6 },
];

// Muros altos para obligar a escoger un paso sin ocultar las salidas a la cámara.
const wall = (id: string, x: number, z: number, width: number, depth: number) =>
  pillar(id, x, z, width, depth, stone);

export const senda: Track = {
  name: "Templo del Sol",
  objective: "Elige una puerta · Cruza los puentes y esquiva al ídolo",
  palette: [jade, sandstone, gold],
  blocks: [
    // Patio de entrada y dos pasillos en zigzag.
    slab("court", 0, -27, 14, 18, sandstone),
    wall("Sun", 0, -30, 5, 3),
    slab("maze", 0, -47, 16, 22, jade),
    wall("West", -6.5, -38, 3, 1.4),
    wall("East", 6.5, -38, 3, 1.4),
    wall("Heart", 0, -43, 4, 5),
    wall("Left", -4.75, -50, 5.5, 1.5),
    wall("Right", 4.75, -50, 5.5, 1.5),
    slab("checkpointCourt", 0, -63, 16, 10, sandstone),
    // Tres vanos. El centro es más rápido, pero solo admite una fila.
    slab("bridgeWest", -5.5, -79, 3.6, 22, jade),
    slab("boostSun", 0, -74, 2.6, 12, gold),
    slab("bridgeSun", 0, -85, 2.6, 10, sandstone),
    slab("bridgeEast", 5.5, -79, 3.6, 22, jade),
    slab("checkpointVault", 0, -96, 16, 12, sandstone),
    // El atajo central exige dos saltos. Los laterales tienen péndulos.
    slab("westGallery", -5.5, -112, 4, 20, jade),
    slab("eastGallery", 5.5, -112, 4, 20, jade),
    slab("sunStep", 0, -107, 3.8, 10, gold),
    slab("sunStep2", 0, -117, 3.8, 6, gold),
    slab("checkpointIdol", 0, -128, 16, 12, sandstone),
    slab("idolHall", 0, -147, 14, 26, jade),
    wall("Idol", 0, -146, 3, 4),
    slab("sunGate", 0, -169, 12, 18, sandstone),
    // Pilares sueltos que rompen cada tramo recto.
    wall("ColumnA", -3.5, -21.5, 1.6, 1.6),
    wall("ColumnB", 3, -34, 1.6, 1.6),
    wall("ColumnC", -3.5, -34, 1.6, 1.6),
    wall("VaultA", -4, -95, 2, 2),
    wall("VaultB", 4, -95, 2, 2),
    wall("Altar", 0, -128, 2.4, 1.6),
    wall("GateA", -3.5, -165, 2, 1.6),
    wall("GateB", 3.5, -165, 2, 1.6),
  ],
  obstacles: [
    { kind: "sweep", x: 0, y: 2.55, z: -24, size: [3.5, 1.1, 1], phase: 0, period: 190, amplitude: 4.5, color: trap },
    { kind: "gate", x: 0, y: 2.65, z: -54, size: [2.4, 1.3, 1], phase: 1, period: 150, amplitude: 4.4, color: trap },
    { kind: "crusher", x: -5.5, y: 4.3, z: -73, size: [3.6, 2.4, 1.6], phase: 0, period: 180, amplitude: 1.2, color: trap },
    { kind: "crusher", x: 5.5, y: 4.3, z: -73, size: [3.6, 2.4, 1.6], phase: Math.PI, period: 180, amplitude: 1.2, color: trap },
    { kind: "hammer", x: 0, y: 2.7, z: -84, size: [1.9, 1.4, 1.3], phase: 0.5, period: 185, amplitude: 3.4, color: trap },
    { kind: "pendulum", x: -5.5, y: 2.9, z: -112, size: [2, 1.8, 1.5], phase: 0, period: 210, amplitude: 3.2, color: trap },
    { kind: "pendulum", x: 5.5, y: 2.9, z: -112, size: [2, 1.8, 1.5], phase: Math.PI, period: 210, amplitude: 3.2, color: trap },
    { kind: "rotor", x: 0, y: 2.52, z: -138, size: [12.4, 0.56, 0.58], phase: 0, period: 190, amplitude: 0, color: gold },
    { kind: "gate", x: 0, y: 2.7, z: -154, size: [4.2, 1.4, 1.1], phase: 2, period: 190, amplitude: 4.3, color: trap },
    hazard("gate", 0, -36, [2.6, 1.3, 1], 140, 4.5, 0, trap),
    hazard("crusher", -4.8, -45, [3, 2.4, 1.4], 170, 1.2, 1, trap),
    hazard("crusher", 4.8, -45, [3, 2.4, 1.4], 170, 1.2, 4, trap),
    hazard("rotor", 0, -65.5, [6, 0.56, 0.58], 200, 0, 0, gold),
    hazard("hammer", 0, -76, [1.4, 1.4, 1.2], 160, 2, 2, trap),
    hazard("sweep", -5.5, -81, [1.6, 1.2, 1], 150, 1.2, 0, trap),
    hazard("sweep", 5.5, -81, [1.6, 1.2, 1], 150, 1.2, 3.14, trap),
    hazard("crusher", -5.5, -87, [3.6, 2.4, 1.4], 150, 1.2, 2, trap),
    hazard("crusher", 5.5, -87, [3.6, 2.4, 1.4], 150, 1.2, 5, trap),
    hazard("gate", 0, -99.5, [3, 1.3, 1], 160, 5, 1, trap),
    hazard("crusher", -5.5, -106, [4, 2.4, 1.4], 190, 1.2, 0, trap),
    hazard("crusher", 5.5, -106, [4, 2.4, 1.4], 190, 1.2, 3.14, trap),
    hazard("crusher", -5.5, -118, [4, 2.4, 1.4], 190, 1.2, 3.14, trap),
    hazard("crusher", 5.5, -118, [4, 2.4, 1.4], 190, 1.2, 0, trap),
    hazard("gate", 0, -132, [2.6, 1.3, 1], 150, 5, 0, trap),
    hazard("crusher", -4.5, -148, [3, 2.4, 1.4], 160, 1.2, 0, trap),
    hazard("crusher", 4.5, -143, [3, 2.4, 1.4], 160, 1.2, 2, trap),
    hazard("sweep", 0, -161.5, [3, 1.2, 1], 170, 4, 0, trap),
    hazard("pendulum", 0, -169, [2.2, 1.6, 1.3], 180, 4, 2, trap),
  ],
  route: [
    { x: 4.3, z: -21 },
    { x: 4.3, z: -25 },
    { x: 4.3, z: -40 },
    { x: 4.3, z: -46 },
    { x: 0, z: -49 },
    { x: 0, z: -55 },
    { x: 0, z: -85 },
    { x: 0, z: -111 },
    { x: 0, z: -119 },
    { x: 4.2, z: -135 },
    { x: 4.2, z: -136 },
    { x: 4.2, z: -150 },
    { x: 4.2, z: -155 },
    { x: 0, z: -174 },
  ],
};
