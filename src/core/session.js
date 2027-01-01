// One game in progress. The host runs the rules; a guest sends actions and receives the state.
import { World } from './world.js';
import { HackerBot, ThiefBot } from '../ai/bots.js';
export class Session {
  constructor({ opts, role, link = null, host = true, bot = true }) {
    this.opts = opts; this.role = role; this.link = link; this.host = host; this.world = new World(opts); this.L = this.world.L; this.subs = []; this.dead = false; this.solo = !link;
    if (host) {
      this.off = this.world.on((e) => { this.tell(e); this.link?.send({ t: 'e', e }); });
      if (!link && bot && !this.L.practice) this.addBot(role === 'thief' ? 'hacker' : 'thief');
      let last = performance.now(), n = 0; this.timer = setInterval(() => { const now = performance.now(); let dt = Math.min(1.5, (now - last) / 1000); last = now; while (dt > 0) { const k = Math.min(0.05, dt); this.world.tick(k); if (!this.world.paused) this.bot?.tick(k); dt -= k; } if (this.link && ++n % 3 === 0) this.link.send({ t: 's', s: this.world.s }); }, 33);
    }
  }
  get s() { return this.world.s; }
  addBot(role) { this.bot = role === 'hacker' ? new HackerBot(this.world) : new ThiefBot(this.world); }
  on(f) { this.subs.push(f); return () => { this.subs = this.subs.filter((k) => k !== f); }; }
  tell(e) { for (const f of [...this.subs]) f(e); }
  act(a) { if (this.dead) return; if (this.host) this.world.act(a); else this.link.send({ t: 'a', a }); }
  pause(v) { if (this.solo) this.world.paused = v; }
  hear(m) { if (m.t === 'a' && this.host) this.world.act(m.a); else if (m.t === 's' && !this.host) this.world.s = m.s; else if (m.t === 'e' && !this.host) this.tell(m.e); }
  // The other player left: the AI partner takes the empty seat.
  lost() { this.link = null; if (this.host && !this.dead) { this.solo = true; if (!this.bot) this.addBot(this.role === 'thief' ? 'hacker' : 'thief'); } }
  end() { this.dead = true; clearInterval(this.timer); this.off?.(); this.bot?.stop(); this.subs = []; }
}
