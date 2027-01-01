// Collision, line of sight and path finding on a flat floor plan. No rendering in here.
export const CELL = 0.25;

export function segmentHitsBox(a, b, k) {
  let t0 = 0, t1 = 1;
  for (const [p, q, lo, hi] of [[a.x, b.x, k.x0, k.x1], [a.y, b.y, k.y0, k.y1], [a.z, b.z, k.z0, k.z1]]) {
    const d = q - p;
    if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; }
    let u = (lo - p) / d, v = (hi - p) / d;
    if (u > v) [u, v] = [v, u];
    t0 = Math.max(t0, u); t1 = Math.min(t1, v);
    if (t0 > t1) return false;
  }
  return true;
}

export const canSee = (a, b, boxes) => !boxes.some((k) => segmentHitsBox(a, b, k));

// Push a circle out of every box it overlaps.
export function slide(p, r, boxes) {
  for (let pass = 0; pass < 3; pass++) {
    for (const k of boxes) {
      if (k.y0 > 1.5) continue;
      const cx = Math.max(k.x0, Math.min(p.x, k.x1)), cz = Math.max(k.z0, Math.min(p.z, k.z1));
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 1e-6) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; continue; }
      const out = [[p.x - k.x0 + r, -1, 0], [k.x1 - p.x + r, 1, 0], [p.z - k.z0 + r, 0, -1], [k.z1 - p.z + r, 0, 1]];
      out.sort((m, n) => m[0] - n[0]);
      p.x += out[0][1] * out[0][0]; p.z += out[0][2] * out[0][0];
    }
  }
  return p;
}

export class Nav {
  constructor(bounds, boxes, radius = 0.3) {
    this.b = bounds;
    this.w = Math.ceil((bounds.x1 - bounds.x0) / CELL);
    this.h = Math.ceil((bounds.z1 - bounds.z0) / CELL);
    this.solid = new Uint8Array(this.w * this.h);
    this.near = new Uint8Array(this.w * this.h);
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) {
      const { x, z } = this.pos(i, j);
      let best = 9;
      for (const k of boxes) {
        if (k.y0 > 1.5) continue;
        best = Math.min(best, Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1)));
      }
      if (best < radius) this.solid[j * this.w + i] = 1;
      else if (best < radius + 0.25) this.near[j * this.w + i] = 1;
    }
  }
  pos(i, j) { return { x: this.b.x0 + (i + 0.5) * CELL, z: this.b.z0 + (j + 0.5) * CELL }; }
  cell(x, z) {
    const i = Math.max(0, Math.min(this.w - 1, Math.floor((x - this.b.x0) / CELL)));
    const j = Math.max(0, Math.min(this.h - 1, Math.floor((z - this.b.z0) / CELL)));
    return [i, j];
  }
  free(x, z) {
    const [ci, cj] = this.cell(x, z);
    for (let r = 0; r < 10; r++) {
      let best = null, bd = 1e9;
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= this.w || j >= this.h || this.solid[j * this.w + i]) continue;
        const p = this.pos(i, j), d = Math.hypot(p.x - x, p.z - z);
        if (d < bd) { bd = d; best = [i, j]; }
      }
      if (best) return best;
    }
    return null;
  }
  // A* over 8 neighbours. Returns a list of points, or null when there is no way through.
  path(from, to) {
    const s = this.free(from.x, from.z), g = this.free(to.x, to.z);
    if (!s || !g) return null;
    const W = this.w, id = (i, j) => j * W + i, goal = id(...g), start = id(...s);
    const cost = new Float32Array(W * this.h).fill(Infinity), prev = new Int32Array(W * this.h).fill(-1);
    const heap = [[0, start]];
    const push = (n) => {
      let c = heap.push(n) - 1;
      while (c) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; }
    };
    const pop = () => {
      const top = heap[0], last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let p = 0; ;) {
          let c = 2 * p + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[p][0] <= heap[c][0]) break;
          [heap[p], heap[c]] = [heap[c], heap[p]]; p = c;
        }
      }
      return top;
    };
    cost[start] = 0;
    const est = (n) => Math.hypot((n % W) - g[0], Math.floor(n / W) - g[1]);
    while (heap.length) {
      const [, n] = pop();
      if (n === goal) break;
      const i = n % W, j = (n / W) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= W || b >= this.h || this.solid[id(a, b)]) continue;
        if (di && dj && (this.solid[id(i, b)] || this.solid[id(a, j)])) continue;
        const m = id(a, b), c = cost[n] + (di && dj ? 1.414 : 1) * (this.near[m] ? 1.6 : 1);
        if (c < cost[m] - 1e-5) { cost[m] = c; prev[m] = n; push([c + est(m), m]); }
      }
    }
    if (cost[goal] === Infinity) return null;
    const out = [];
    for (let n = goal; n !== -1; n = prev[n]) out.push(this.pos(n % W, (n / W) | 0));
    return out.reverse();
  }
}

export const pathLength = (p) => { let s = 0; for (let i = 1; p && i < p.length; i++) s += Math.hypot(p[i].x - p[i - 1].x, p[i].z - p[i - 1].z); return p ? s : Infinity; };

// A small seeded random generator, so both players build the same level from the same seed.
export function rng(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.pick = (l) => l[Math.floor(r() * l.length)];
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  return r;
}
