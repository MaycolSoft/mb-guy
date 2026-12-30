export const roomName = "race";
export * from "./simulation/player.js";

export * from "./maps/pasarela.js";
export * from "./maps/track.js";
export { templeGates } from "./maps/temple.js";
export * from "./maps/estampida.js";
export type { Race, Runner } from "./protocol.js";
export * from "./skins.js";
export * from "./arena.js";
export const emotes = ["👍", "😂", "🔥", "👋"] as const;
export const tracks = ["Fiesta", "Verbena", "Travesura", "Swing", "Turbo"] as const;
