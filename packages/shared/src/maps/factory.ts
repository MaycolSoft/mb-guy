import { slab, type Track } from "./track.js";

const steel = "#344779";
const orange = "#ff8526";
const yellow = "#ffdb46";
const red = "#f43a54";

export const pasarela: Track = {
  name: "Fundición",
  objective: "Esquiva las prensas y elige tu carril",
  palette: [steel, orange, yellow],
  blocks: [
    slab("intake", 0, -27, 14, 18, steel),
    // Dos cadenas de montaje. La vía izquierda tiene un corte y la derecha una prensa.
    slab("assembly", -4, -39, 6, 6, orange),
    slab("assemblyExit", -4, -48, 6, 8, orange),
    slab("pressLine", 4, -44, 6, 16, steel),
    slab("checkpointForge", 0, -60, 14, 16, yellow),
    slab("furnace", 0, -77, 14, 18, steel),
    slab("checkpointFoundry", 0, -91, 14, 10, yellow),
    // Una isla central estrecha permite recortar dos esquinas.
    slab("leftRail", -5, -105, 5, 18, steel),
    slab("rightRail", 5, -105, 5, 18, steel),
    slab("centerRail", 0, -100, 3, 8, orange),
    slab("centerExit", 0, -110, 3, 8, orange),
    slab("checkpointAssembly", 0, -120, 15, 12, yellow),
    slab("stamping", 0, -135, 15, 18, steel),
    slab("dispatch", 0, -153, 15, 18, orange),
  ],
  obstacles: [
    { kind: "gate", x: -3, y: 3, z: -26, size: [5, 2, 1], phase: 0, period: 210, amplitude: 2.8, color: red },
    { kind: "gate", x: 3, y: 3, z: -32, size: [5, 2, 1], phase: 0, period: 210, amplitude: 2.8, color: red },
    { kind: "crusher", x: 4, y: 5, z: -44, size: [6, 3, 2], phase: 0, period: 190, amplitude: 1.7, color: orange },
    { kind: "rotor", x: 0, y: 2.54, z: -62, size: [11, 0.7, 0.7], phase: 0, period: 240, amplitude: 0, color: red },
    { kind: "lift", x: -3.5, y: 2, z: -72, size: [7, 2, 1.5], phase: 0, period: 180, amplitude: 1.3, color: yellow },
    { kind: "lift", x: 3.5, y: 2, z: -72, size: [7, 2, 1.5], phase: Math.PI, period: 180, amplitude: 1.3, color: yellow },
    { kind: "sweep", x: 0, y: 3, z: -81, size: [5, 2, 1], phase: 0, period: 220, amplitude: 4.5, color: red },
    { kind: "hammer", x: -5, y: 3, z: -105, size: [3, 2, 1.5], phase: 0, period: 200, amplitude: 2.4, color: orange },
    { kind: "pendulum", x: 5, y: 3, z: -105, size: [3, 2, 1.5], phase: Math.PI, period: 200, amplitude: 2.4, color: orange },
    { kind: "crusher", x: 0, y: 5, z: -130, size: [15, 3, 2], phase: 0, period: 230, amplitude: 1.7, color: red },
    { kind: "crusher", x: 0, y: 5, z: -137, size: [15, 3, 2], phase: Math.PI, period: 230, amplitude: 1.7, color: red },
    { kind: "roller", x: 0, y: 2.65, z: -148, size: [6, 1.3, 1.3], phase: 0, period: 210, amplitude: 4.4, color: orange },
  ],
  route: [
    { x: 3.5, z: -23, wait: 0 }, { x: -3.5, z: -29, wait: 1 }, { x: -4, z: -41, jump: true },
    { x: -4, z: -52 }, { x: -6.3, z: -59 }, { x: -3.5, z: -69, wait: 4 },
    { x: -3.5, z: -78, wait: 6 }, { x: 0, z: -92 }, { x: 0, z: -103, jump: true },
    { x: 0, z: -116 }, { x: 0, z: -127, wait: 9 }, { x: 0, z: -134, wait: 10 },
    { x: 4, z: -145, wait: 11 }, { x: 4, z: -158 },
  ],
};

const blue = "#3768de";
const mint = "#37e4db";
const ice = "#86edff";
const violet = "#895cf3";

export const hielo: Track = {
  name: "Glaciar Boreal",
  objective: "Anticipa las curvas y salta las grietas",
  palette: [blue, mint, violet],
  blocks: [
    // Horquillas escalonadas: las secciones oscuras devuelven la tracción.
    slab("iceEntry", 0, -23, 14, 10, ice),
    slab("iceCurve1", -3, -32, 12, 8, mint),
    slab("iceCurve2", -7, -40, 12, 8, ice),
    slab("iceCurve3", -11, -48, 12, 8, mint),
    slab("brake1", -11, -56, 14, 8, blue),
    slab("checkpointGlacier", -11, -68, 14, 12, violet),
    slab("iceBank1", -7, -78, 12, 8, ice),
    slab("iceBank2", -3, -86, 12, 8, mint),
    slab("iceBank3", 1, -94, 12, 8, ice),
    slab("iceBank4", 5, -102, 12, 8, mint),
    slab("iceBank5", 9, -110, 12, 8, ice),
    slab("brake2", 9, -118, 14, 8, blue),
    slab("checkpointAurora", 9, -131, 16, 12, violet),
    // Dos lenguas de hielo separadas por una grieta y con obstáculos distintos.
    slab("iceInner", 4, -145, 6, 16, mint),
    slab("iceOuter", 14, -145, 6, 16, ice),
    slab("checkpointSummit", 9, -159, 16, 12, violet),
    slab("iceReturn1", 6, -169, 12, 8, ice),
    slab("iceReturn2", 2, -177, 12, 8, mint),
    slab("iceReturn3", -2, -185, 12, 8, ice),
    slab("brake3", -2, -193, 14, 8, blue),
    slab("summit", -2, -209, 16, 18, violet),
  ],
  obstacles: [
    { kind: "sweep", x: -6, y: 3, z: -38, size: [3.6, 2, 1], phase: 0, period: 250, amplitude: 4, color: "#ff534c" },
    { kind: "pendulum", x: -11, y: 3, z: -70, size: [2.8, 2, 1.5], phase: 0, period: 200, amplitude: 5, color: violet },
    { kind: "gate", x: -3, y: 3, z: -87, size: [3.5, 2, 1], phase: 0, period: 220, amplitude: 4, color: "#ff534c" },
    { kind: "gate", x: 5, y: 3, z: -102, size: [3.5, 2, 1], phase: Math.PI, period: 220, amplitude: 4, color: "#ff534c" },
    { kind: "rotor", x: 9, y: 2.5, z: -132, size: [10, 0.6, 0.6], phase: 0, period: 240, amplitude: 0, color: "#ff534c" },
    { kind: "roller", x: 4, y: 2.65, z: -145, size: [3.4, 1.3, 1.3], phase: 0, period: 180, amplitude: 2, color: violet },
    { kind: "sweep", x: 14, y: 3, z: -145, size: [3.5, 2, 1], phase: 0, period: 220, amplitude: 3, color: "#ff534c" },
    { kind: "hammer", x: 2, y: 3, z: -177, size: [3, 2, 1.5], phase: 0, period: 200, amplitude: 4.5, color: "#ff534c" },
    { kind: "rotor", x: -2, y: 2.46, z: -207, size: [10, 0.65, 0.65], phase: 0, period: 210, amplitude: 0, color: "#ff534c" },
  ],
  route: [
    { x: 0, z: -22 }, { x: -3, z: -30 }, { x: -7, z: -35, wait: 0 },
    { x: -11, z: -48 }, { x: -11, z: -59, jump: true }, { x: -11, z: -67, wait: 1 },
    { x: -7, z: -78 }, { x: -3, z: -84, wait: 2 }, { x: 1, z: -94 },
    { x: 5, z: -99, wait: 3 }, { x: 9, z: -110 }, { x: 9, z: -121, jump: true },
    { x: 15, z: -129 }, { x: 14, z: -142, wait: 6 }, { x: 14, z: -154 },
    { x: 7, z: -164 }, { x: 2, z: -174, wait: 7 }, { x: -2, z: -185 },
    { x: -2, z: -196, jump: true }, { x: 4, z: -207 }, { x: 4, z: -214 },
  ],
};
