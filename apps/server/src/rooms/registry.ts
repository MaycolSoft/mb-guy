import { randomInt } from "node:crypto";
export const rooms = new Map<string, string>();
export const airRooms = new Set<string>();
export function register(id: string, wanted?: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ23456789";
  let code = wanted ?? "";
  while (!code || rooms.has(code))
    code = Array.from(
      { length: 6 },
      () => alphabet[randomInt(alphabet.length)],
    ).join("");
  rooms.set(code, id);
  return code;
}
const attempts = new Map<string, number>();
setInterval(() => attempts.clear(), 60000).unref();
export function allow(ip: string) {
  const n = 1 + (attempts.get(ip) || 0);
  attempts.set(ip, n);
  return n <= 120;
}
