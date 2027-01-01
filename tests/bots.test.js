import test from 'node:test'; import assert from 'node:assert';
import { World } from '../src/core/world.js'; import { HackerBot, ThiefBot } from '../src/ai/bots.js';
const LOG = process.env.LOG;
for (let n = 1; n <= 5; n++) for (const seed of LOG ? [Number(LOG)] : (process.env.SEEDS || "3,11,29").split(",").map(Number)) test(`two AI partners finish level ${n}, seed ${seed}`, async () => {
  if (process.env.LEVEL && +process.env.LEVEL !== n) return;
  const w = new World({ level: n, seed }); w.on((e) => { if (LOG && !['noise'].includes(e.type)) console.log(w.s.t.toFixed(0), JSON.stringify(e)); if (e.type === 'choose') w.act({ a: 'choose', pick: 'deal' }); });
  const bots = [new HackerBot(w), new ThiefBot(w)];
  for (let i = 0; i < (+process.env.STEPS || 24000) && ['play', 'getaway'].includes(w.s.phase); i++) { w.tick(0.05); bots.forEach((b) => b.tick(0.05)); if (i % 5 === 0) await new Promise((r) => setImmediate(r)); }
  const s = w.s, info = `phase ${s.phase} ${s.why} t=${s.t.toFixed(0)} obj=${s.obj} caught=${s.caught} alarms=${s.alarms}`;
  console.log(n, seed, info); assert.equal(s.phase, 'won', info);
});
