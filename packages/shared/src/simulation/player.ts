export type Input = { x: number; z: number; jump: boolean; seq: number };
export const recoveryTicks = 36;
export const rollTicks = 12;
export function canRoll(landing: number) {
  return landing >= 1 && landing <= recoveryTicks - rollTicks;
}
export function idle(): Input {
  return { x: 0, z: 0, jump: false, seq: 0 };
}
export function direction(x: number, z: number) {
  const length = Math.max(1, Math.hypot(x, z));
  return { x: x / length, z: z / length };
}
export function spawn(slot: number) {
  const columns = [-3, -1, 1, 3, -4, -2, 0, 2];
  return { x: columns[slot % 8], y: 0.85, z: Math.floor(slot / 8) * 1.25 };
}
