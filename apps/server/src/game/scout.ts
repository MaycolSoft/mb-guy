// A scout only receives the public board, nearby bodies and its own pose.
const profiles = [
  { name: "Valiente", pace: 1, wait: 0, risk: 0.35 },
  { name: "Precavido", pace: 0.88, wait: 35, risk: 0 },
  { name: "Competitivo", pace: 1, wait: 4, risk: 0.1 },
  { name: "Explorador", pace: 0.96, wait: 0, risk: 0.65 },
  { name: "Principiante", pace: 0.82, wait: 14, risk: 0.9 },
  { name: "Experto", pace: 1, wait: 7, risk: 0 },
];
type Point = { x: number; z: number };
export class Scout {
  private waiting = -2;
  private discovered = -1;
  private estimates: number[][] = [];
  private until = 0;
  private target = -1;
  private profile;
  private bias;
  readonly reaction: number;
  readonly line = (Math.random() - 0.5) * 4.4;
  readonly bend = (Math.random() - 0.5) * 3.4;
  private rhythm = 0.91 + Math.random() * 0.09;
  private gamble = false;
  constructor(slot: number) {
    this.profile = profiles[slot % 6];
    this.reaction =
      7 +
      Math.floor(
        Math.random() * 36 + this.profile.wait * (0.6 + Math.random()),
      );
    this.bias = (Math.random() - 0.5) * 1.5;
  }
  move(
    pos: Point,
    tick: number,
    board: Pick<ReadonlyMap<string, number>, "get" | "size">,
    others: Point[],
    width: number,
    level: number,
    columns: number,
  ) {
    const { x, z } = pos,
      row = Math.max(-1, Math.floor((-z - 24) / 3)),
      next = row + 1;
    const tile = (r: number, c: number) => board.get("tileGrid" + (columns * r + c));
    const center = (c: number) => (c - (columns - 1) / 2) * 3;
    const { pace, wait, risk } = this.profile;
    if (this.waiting !== row) {
      this.waiting = row;
      this.gamble = Math.random() < risk * 0.28;
      this.until = tick + Math.round(wait * (0.4 + Math.random()));
      this.target = -1;
    }
    // Infer possible bands from exposed tiles only. Unseen rows stay ambiguous.
    if (this.discovered !== board.size) {
      this.estimates = [];
      this.discovered = board.size;
    }
    for (let r = this.estimates.length; r <= next; r++) {
      const bands = this.estimates[r - 1];
      const possible: number[] = [];
      for (let left = 0; left <= columns - width; left++) {
        if (r && !bands.some((i) => Math.abs(i - left) <= 1)) continue;
        let fits = true;
        for (let c = 0; c < columns; c++) {
          const v = tile(r, c);
          if (
            v !== undefined &&
            (v === 0) !== (c >= left && c < left + width)
          ) {
            fits = false;
            break;
          }
        }
        if (fits) possible.push(left);
      }
      this.estimates.push(possible);
    }
    const bands = this.estimates[next];
    const idle = { x: 0, z: 0, jump: false };
    let best = -Infinity,
      lane = -1;
    for (let c = 0; c < columns; c++) {
      if ((tile(next, c) ?? 0) > 0 || (row >= 0 && (tile(row, c) ?? 0) > 0))
        continue;
      const green = tile(next, c) === 0;
      const chance =
        bands.filter((i) => c >= i && c < i + width).length /
        Math.max(1, bands.length);
      if (!chance) continue;
      const dx = center(c) - x;
      const crowd = others.filter(
        (q) =>
          Math.abs(q.x - center(c)) < 1.45 && q.z < z + 0.3 && q.z > z - 3.2,
      ).length;
      const score =
        (green ? 2.7 - risk * 2 : this.gamble ? 3.2 : 0) +
        chance * (this.gamble ? 0.8 : 4) -
        Math.abs(dx) * 0.24 -
        Math.min(3, crowd) * (0.55 + risk) +
        (this.target === c ? 1.2 : 0) +
        risk * Math.sin(c * 13 + row * 4 + this.bias * 6);
      if (score > best) {
        best = score;
        lane = c;
      }
    }
    if (lane < 0 || (tick < this.until && tile(next, lane) !== 0)) return idle;
    this.target = lane;
    let offset = this.bias;
    for (const q of others)
      if (Math.abs(q.z - z) < 1.1 && Math.abs(q.x - x) < 1)
        offset += Math.sign(x - q.x) * 0.36;
    const dx = center(lane) + Math.max(-0.91, Math.min(0.91, offset)) - x;
    const passing = others.some(
      (q) => q.z < z && q.z > z - 2.6 && Math.abs(q.x - x) < 1.5,
    );
    const speed = Math.min(
      1,
      pace * this.rhythm * (0.91 + 0.045 * level) + (passing ? 0.08 : 0),
    );
    return {
      x: Math.max(-1, Math.min(1, dx * 2)),
      z: Math.abs(dx) > 1 && (row < 0 || -z > 25 + row * 3) ? 0 : -speed,
      jump: false,
    };
  }
}
