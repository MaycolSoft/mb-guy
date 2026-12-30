import type { Pickup, Pilot } from "shared/air";

const count = 12,
  reach = 40,
  again = 15,
  shieldTime = 6;

type Slot = Pickup & { wait: number };

/** Cada hueco tiene su sector; lejos del centro y por encima de los montes. */
function place(s: Slot) {
  const a = ((s.id + Math.random() * 0.8) / count) * Math.PI * 2,
    r = 500 + Math.random() * 1300;
  s.x = Math.sin(a) * r;
  s.z = Math.cos(a) * r;
  s.y = 440 + Math.random() * 260;
  s.wait = 0;
}

/** Aplica el poder y devuelve el aviso; nada si no hace falta. */
function apply(kind: number, p: Pilot & { shield: number }) {
  if (kind === 0) {
    if (p.hp >= 100) return;
    p.hp = Math.min(100, p.hp + 50);
    return "Vida +50";
  }
  if (kind === 1) {
    p.shield = Math.max(p.shield, shieldTime);
    p.guard = shieldTime;
    return "Escudo " + shieldTime + " s";
  }
  p.turbo = 5;
  p.cd = p.loopCd = p.rollCd = 0;
  // Por encima de 3,4 la bengala aún está desviando misiles.
  if (p.flareCd <= 3.4) p.flareCd = 0;
  return "Turbo y recarga";
}

export class Pickups {
  slots: Slot[] = Array.from({ length: count }, (_, id) => ({
    id,
    kind: id % 3,
    x: 0,
    y: 0,
    z: 0,
    wait: 0,
  }));
  constructor() {
    this.reset();
  }
  reset() {
    this.slots.forEach(place);
  }
  step(dt: number) {
    for (const s of this.slots)
      if (s.wait > 0 && (s.wait -= dt) <= 0) place(s);
  }
  collect(p: Pilot & { shield: number }) {
    for (const s of this.slots) {
      if (s.wait > 0 || Math.hypot(s.x - p.x, s.y - p.y, s.z - p.z) > reach)
        continue;
      const text = apply(s.kind, p);
      if (!text) continue;
      s.wait = again;
      return text;
    }
  }
  list(): Pickup[] {
    return this.slots
      .filter((s) => s.wait <= 0)
      .map(({ id, kind, x, y, z }) => ({
        id,
        kind,
        x: Math.round(x),
        y: Math.round(y),
        z: Math.round(z),
      }));
  }
}
