import test from 'node:test'; import assert from 'node:assert';
import { World } from '../src/core/world.js';
for (let n = 1; n <= 5; n++) for (const seed of [1, 7, 42]) test(`level ${n} seed ${seed}: everything can be reached`, () => {
  const w = new World({ level: n, seed }); for (const d in w.s.doors) w.s.doors[d] = true;
  for (const t of w.L.things) { const p = w.standFor(t); assert(w.reachable(p, t), `${t.id} has no place to stand`); assert(w.nav().path(w.L.start, p), `${t.id} has no path`); }
  for (const g of w.L.guards) for (const [x, z] of g.route) { const c = w.nav().free(x, z), q = w.nav().pos(...c); assert(Math.hypot(q.x - x, q.z - z) < 0.5, `${g.id} route ${x},${z} blocked`); }
  const ids = w.L.things.map((t) => t.id); assert.equal(new Set(ids).size, ids.length);
  for (const o of w.L.objectives) for (const d of o.do || []) assert(ids.includes(d), d);
  for (const c of [w.L.things.find((t) => t.id === 'story')]) assert(c.art.lines.map((l) => l[0]).join('').toLowerCase() === w.L.secret.phrase.replace(/ /g, ''), c.art.lines.map((l) => l[0]).join(''));
});
