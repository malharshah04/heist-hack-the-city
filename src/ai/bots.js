// The AI partner: it plays whichever role nobody has taken, with the same commands a person would use.
import { Shell } from '../hacker/shell.js';
import { dist, SPEED, yawTo } from '../core/world.js';
import { pathLength, canSee } from '../core/nav.js';

const SPOT = { item: 1, clue: 1 };
const pick = (l) => l[Math.floor(Math.random() * l.length)];

export class HackerBot {
  constructor(world) {
    this.w = world; this.q = []; this.t = 2; this.told = null; this.cool = 0; this.nag = 0; this.log = [];
    this.shell = new Shell({ level: world.L, act: (a) => world.act(a), state: () => world.s, print: (l) => l && this.log.push(l) });
    this.off = world.on((e) => this.hear(e));
    this.say('I am on the laptop. Give me a moment to get online.');
  }
  say(text) { setTimeout(() => this.w.act({ a: 'chat', from: 'hacker', text, auto: true }), 0); }
  stop() { this.off(); }
  hear(e) {
    const s = this.w.s;
    if (e.type === 'chat' && e.from === 'thief' && (!e.auto || /camera is watching|Switch them off/.test(e.text))) this.reply(e.text.toLowerCase().replace('switch them off', 'lasers'));
    if (e.type === 'chat' && e.auto) return;
    if (e.type === 'shared') this.say(pick(['Got it, thanks.', 'Perfect, that helps.', 'Received.']));
    if (e.type === 'spotted') { this.say('They saw you! Run and hide!'); if (!s.cool.lights) this.add(0.5, () => this.shell.run('lights off')); }
    if (e.type === 'alarm') this.say('Alarm! Get out of sight.');
    if (e.type === 'caught') this.say('You were caught, but I got you out. Start again from the van.');
    if (e.type === 'rival') { this.say('Someone is attacking my laptop. Give me a few seconds.'); this.add(6, () => { const r = this.w.s.rival; if (!r) return; if (r.kind === 'password') { this.shell.run('reset cameras'); this.shell.run(`reset cameras ${r.code}`); return this.say('They changed the camera password, but I took it back.'); } this.shell.run(r.kind === 'session' ? 'netstat' : 'ps'); this.shell.run(r.kind === 'session' ? `block ${r.ip}` : `kill ${r.pid}`); this.say('Got rid of them.'); }); }
    if (e.type === 'sync' && e.who === 'thief') this.add(1.2, () => this.shell.run('turn key'));
    if (e.type === 'getaway') this.say('Drive! I will take care of the lights.');
  }
  add(dt, f) { this.q.push({ at: this.w.s.t + dt, f }); }
  reply(m) {
    const s = this.w.s, o = this.w.objective(), cams = this.w.L.cams.filter((c) => m.includes(c.id));
    if (/camera is watching/.test(m) && !s.flags['in:cameras']) { this.shell.run('lights off'); return; }
    if (/light|dark/.test(m)) { const c = s.cool.lights; this.shell.run('lights off'); return this.say(c ? 'The lights need a little longer.' : 'Lights out. Move!'); }
    if (/laser|beam/.test(m)) { const c = s.cool.lasers; this.shell.run('lasers off'); return this.say(c ? 'Give me a few seconds for the lasers.' : 'Lasers are off for 25 seconds.'); }
    if (/distract|phone|ring|guard/.test(m)) { const c = s.cool.phone; this.shell.run('phone'); return this.say(c ? 'I just called. Wait a little.' : 'Ringing the phone now.'); }
    if (/cam|loop/.test(m)) { const c = cams[0] || this.nearCam() || this.w.L.cams[0]; if (!s.flags['in:cameras']) return this.say('I am not in the cameras yet. I can switch the lights off instead.'); this.shell.run('loop ' + c.id); return this.say(`The ${c.name} camera is looped.`); }
    if (/door|open/.test(m)) { const ids = this.w.L.hosts.filter((h) => h.doors && s.flags['in:' + h.name]).flatMap((h) => h.doors); if (!ids.length) return this.say('I cannot open doors yet. Help me get that login first.'); ids.forEach((d) => this.shell.run('open ' + d)); return this.say('Done, it is open.'); }
    if (/code|pin|number/.test(m)) { const t = this.w.L.objectives.filter((k) => k.tell && k.done(s)).pop(); return this.say(t ? t.tell : 'I do not have a code yet.'); }
    if (/key|now|turn|ready/.test(m) && o.id === 'sync') { this.shell.run('turn key'); return this.say('My key is turned. Turn yours now!'); }
    if (/where|what|next|help|hint|how|stuck/.test(m)) { const t = this.w.targetOf(o); if (t) this.w.act({ a: 'ping', from: 'hacker', x: t.x, z: t.z }); return this.say(o.thief); }
    if (/hi|hello|hey/.test(m)) return this.say('Hey. I am with you the whole way.');
    if (/thank|nice|good|great/.test(m)) return this.say('We make a good team.');
    this.say('Okay. You can ask me for the lights, the cameras, a distraction, a door, a code, or what to do next.');
  }
  nearCam() { const T = this.w.s.thief; return this.w.L.cams.filter((c) => dist(c, T) < c.range + 2.5).sort((a, b) => dist(a, T) - dist(b, T))[0]; }
  tick(dt) {
    const s = this.w.s, T = s.thief;
    if (s.phase === 'getaway') { const k = s.get, j = k.junctions.findIndex((q) => q > k.p); if (j >= 0 && k.green !== j && k.junctions[j] - k.p < 70) this.w.act({ a: 'green', i: j }); return; }
    if (s.phase !== 'play') return;
    for (const k of this.q.filter((k) => s.t >= k.at)) k.f();
    this.q = this.q.filter((k) => s.t < k.at);
    this.cool -= dt;
    if (this.cool <= 0 && !s.rival && s.flags.scan) {
      const c = this.nearCam(), k = c && s.cams[c.id];
      if (c && !T.hidden && !k.loop && !k.off && !s.lights && (k.sus > 0.05 || this.w.camSees({ ...c, range: c.range + 1.5, fov: c.fov + 0.5 }, T, 1.5))) {
        if (s.flags['in:cameras'] && !s.cool.loop) { this.shell.run('loop ' + c.id); this.say(`I looped the ${c.name} camera. You have 30 seconds.`); this.cool = 3; } else if (!s.cool.lights) { this.shell.run('lights off'); this.say('That camera is live, so I cut the lights. Torch off and go.'); this.cool = 3; }
      }
      for (const l of this.w.L.lasers) if (Math.hypot((l.x0 + l.x1) / 2 - T.x, (l.z0 + l.z1) / 2 - T.z) < 3.5 && !s.lasers[l.id] && !s.cool.lasers && this.w.L.hosts.some((h) => h.lasers && s.flags['in:' + h.name])) { this.shell.run('lasers off'); this.say('Lasers are off. Go now!'); }
      if (s.guards.some((g) => g.mode === 'look' && dist(g, T) < 5 && !T.hidden) && !s.cool.phone) { this.shell.run('phone'); this.say('A guard is close. I am ringing a phone to pull them away.'); this.cool = 4; }
    }
    this.t -= dt; this.nag += dt;
    if (this.t > 0 || s.rival) return;
    const o = this.w.objective();
    if (o.who === 'hacker' && o.cmds) {
      if (this.job !== o.id) { this.job = o.id; this.cmds = o.cmds(); }
      const c = this.cmds.shift();
      if (c) { this.shell.run(c); this.t = 1.6 + Math.random(); } else { this.job = null; this.t = 2; }
      if (o.done(s) && o.tell) this.say(o.tell);
      return;
    }
    if (this.told !== o.id) { this.told = o.id; this.nag = 0; this.say(o.id === 'sync' ? 'Two keys at once. Turn yours and I will match you.' : o.thief); this.t = 2; return; }
    if (this.nag > 25) { this.nag = 0; const unsent = (o.do || []).find((k) => s.clues[k] === 1); if (unsent) this.say('You read something useful. Send it to me so I can use it.'); }
    this.t = 0.5;
  }
}

export class ThiefBot {
  constructor(world) {
    this.w = world; this.path = null; this.i = 0; this.goal = null; this.busy = 0; this.think = 0; this.codes = new Set(); this.hold = false; this.asked = {}; this.hide = 0; this.skip = {}; this.stuck = 0;
    world.s.thief.bot = true;
    this.off = world.on((e) => this.hear(e));
    this.say('I am by the van. Get online and tell me what you find.');
  }
  say(text, key) { if (key) { if (this.w.s.t - (this.asked[key] ?? -99) < 22) return; this.asked[key] = this.w.s.t; } setTimeout(() => this.w.act({ a: 'chat', from: 'thief', text, auto: true }), 0); }
  stop() { this.off(); this.w.s.thief.bot = false; }
  hear(e) {
    if (e.type === 'chat' && e.from === 'hacker') { for (const n of e.text.match(/\d{4}/g) || []) this.codes.add(n); if (!e.auto) this.reply(e.text.toLowerCase()); }
    if (e.type === 'caught') { this.path = null; this.goal = null; this.say('They got me. I am back at the van, starting again.'); }
    if (e.type === 'spotted') this.say('I have been seen! Help!');
    if (e.type === 'sync' && e.who === 'hacker') this.keyNow = true;
    if (e.type === 'item') this.say(`I have the ${e.label.toLowerCase()}.`);
    if (e.type === 'loot' && e.main) this.say(`Got it! The ${e.label.toLowerCase()} is ours.`);
    if (e.type === 'getaway') this.say('I am driving. Turn the lights green for me!');
  }
  reply(m) {
    const s = this.w.s, here = this.w.L.rooms.find((r) => s.thief.x >= r.x0 && s.thief.x < r.x1 && s.thief.z >= r.z0 && s.thief.z < r.z1)?.name || 'outside';
    if (/wait|stop|stay|hold/.test(m)) { this.hold = true; this.path = null; return this.say('Waiting here. Say go when it is clear.'); }
    if (/\bgo\b|move|continue|clear|now/.test(m)) { this.hold = false; this.keyNow = /now|turn/.test(m) || this.keyNow; return this.say('Moving.'); }
    if (/hide/.test(m)) { this.hold = false; this.startHide(); return this.say('Finding somewhere to hide.'); }
    if (/where/.test(m)) return this.say(`I am in the ${here.toLowerCase()}.`);
    if (/disguise|uniform|wear/.test(m)) { const ok = s.inv.includes('uniform'); if (ok) this.w.act({ a: 'wear' }); return this.say(ok ? 'How do I look?' : 'I have no disguise yet.'); }
    if (/\d{4}/.test(m)) return this.say('Got the code.');
    if (/what|next|need|help/.test(m)) return this.say(this.w.objective().who === 'hacker' ? `I think this part is yours: ${this.w.objective().hacker}` : `I am on it. ${this.w.objective().thief}`);
    if (/hi|hello|hey/.test(m)) return this.say('Hey, partner.');
    this.say('You can tell me to go, wait or hide, give me a code, or ask where I am.');
  }
  // A guard matters when he can turn and see us, or is walking our way. Waiting too long makes the bot braver.
  threat() {
    const s = this.w.s, T = s.thief, seen = this.seen || (this.seen = {}), { boxes } = this.w.solids(), brave = this.fear > 3;
    return s.guards.find((g) => {
      if (g.calm > 0) return false; const d = dist(g, T);
      if (T.disguise && g.kind !== 'chief' && g.kind !== 'dog' && g.mode !== 'chase') return false;
      if (g.mode === 'chase') return d < 12;
      const far = pathLength(this.w.nav().path(g, T)), closer = far < (seen[g.id] ?? far) - 0.05; seen[g.id] = far;
      if (d > (g.kind === 'sleepy' ? 3 : 7)) return false;
      if (this.fear > 7) return g.sus > 0.5;
      if (g.sus > 0.15) return true;
      const a = Math.abs(((yawTo(g, T) - g.yaw) % 6.2832 + 9.4248) % 6.2832 - 3.1416), view = a < 1.15 && canSee({ x: g.x, y: 1.6, z: g.z }, { x: T.x, y: 1.6, z: T.z }, boxes);
      return (view && d < (brave ? 4.5 : 7)) || (closer && far < (brave ? 2.5 : 5.5));
    });
  }
  startHide() {
    const s = this.w.s, n = this.w.nav(); let best = null, bd = 1e9;
    for (const h of this.w.L.things.filter((t) => t.type === 'hide')) {
      const p = this.w.standFor(h), path = n.path(s.thief, p); if (!path) continue;
      const l = pathLength(path), g = Math.min(99, ...s.guards.filter((k) => !(k.calm > 0)).map((k) => pathLength(n.path(k, p))));
      const cost = l + (g < l + 1 ? 25 : 0); if (cost < bd) { bd = cost; best = { h, path }; }
    }
    if (best) { this.goal = { hide: best.h.id }; this.path = best.path; this.i = 0; }
  }
  choose() {
    const s = this.w.s, now = this.w.objective(), L = this.w.L.objectives, n = this.w.nav();
    for (let k = L.indexOf(now); k < L.length; k++) {
      const o = L[k]; if (o.done(s) || !o.do) continue;
      for (const id of o.do) {
        const t = this.w.byId[id]; if (!t || !this.w.visible(t) || (t.type === 'clue' && s.clues[id] === 2) || s.flags[t.flag] || (s.unlocked[id] && t.type !== 'loot')) continue;
        if (o !== now && !SPOT[t.type]) continue; if (t.door && s.doors[t.door]) continue;
        if (o !== now && (this.skip[id] || 0) > s.t) continue;
        if ((t.type === 'keypad' || (t.code && !s.unlocked[id])) && !this.codes.has(String(t.code))) { if (o === now) this.say(`I need the code for the ${t.label.toLowerCase()}. What is it?`, 'code' + id); continue; }
        const to = this.w.standFor(t), path = n.path(s.thief, to); if (!path || dist(path.at(-1), to) > 0.6) continue;
        return { id, t, path };
      }
      if (o === now && o.who !== 'hacker') break;
    }
    return null;
  }
  // Something dangerous on the next few metres of the path?
  blocked() {
    const s = this.w.s, L = this.w.L, ahead = this.path.slice(this.i, this.i + 9), T = s.thief;
    for (const l of L.lasers) if (!(s.lasers[l.id] > 3) && ahead.some((p) => p.x > l.x0 - 0.5 && p.x < l.x1 + 0.5 && p.z > l.z0 - 0.5 && p.z < l.z1 + 0.5) && !(T.x > l.x0 - 0.3 && T.x < l.x1 + 0.3 && T.z > l.z0 - 0.3 && T.z < l.z1 + 0.3)) return [`I am at the ${l.name}. Switch them off for me.`, l.id];
    for (const c of L.cams) { const k = s.cams[c.id]; if (k.loop > 2 || k.off > 2 || s.lights > 2) continue; if (this.w.camSees(c, T, 1.5)) continue; if (ahead.some((p) => this.w.camSees(c, p, 1.5))) return [s.flags['in:cameras'] ? `The ${c.name} camera is watching. Can you loop it?` : `The ${c.name} camera is watching. Can you turn the lights off?`, c.id]; }
    return null;
  }
  tick(dt) {
    const w = this.w, s = w.s, T = s.thief;
    if (s.phase === 'getaway') { const k = s.get, c = k.cars.filter((q) => q.p > k.p - 2 && q.p < k.p + 24), bad = (l) => c.some((q) => q.lane === l); if (bad(k.lane)) { const to = [1, 0, 2].find((l) => !bad(l) && Math.abs(l - k.lane) <= 1) ?? [0, 1, 2].find((l) => !bad(l)); if (to !== undefined && (this.turnAt || 0) < k.p) { this.turnAt = k.p + 5; w.act({ a: 'lane', d: to - k.lane }); } } return; }
    if (s.phase !== 'play') return;
    if (s.call && !this.callAt) this.callAt = s.t + 9; if (!s.call) this.callAt = 0; if (this.callAt && s.t > this.callAt) w.act({ a: 'answer', i: 1 });
    if (this.busy > 0) { this.busy -= dt; if (this.busy <= 0 && this.then) { const f = this.then; this.then = null; f(); } return; }
    this.think -= dt;
    const danger = this.think <= 0 ? (this.danger = this.threat()) : this.danger;
    if (this.think <= 0) this.think = 0.3;
    if (T.hidden) { this.hide -= dt; if (!danger && this.hide <= 0) { w.act({ a: 'unhide' }); this.path = null; this.goal = null; } else if (danger && this.hide < -25) { w.act({ a: 'unhide' }); this.danger = null; this.think = 3; this.path = null; this.goal = null; } return; }
    if (danger?.kind === 'dog' && s.inv.includes('treat') && dist(danger, T) < 6) { w.act({ a: 'treat' }); this.danger = null; return; }
    if (danger && !this.goal?.hide) { this.startHide(); this.say('A guard is close. I am hiding.', 'hide'); }
    if (s.inv.includes('uniform') && !T.disguise) w.act({ a: 'wear' });
    if (this.hold && !this.goal?.hide) return this.stand();
    if (!this.path) {
      const k = this.choose(); if (!k) { if (w.objective().choose) { if (w.objective().id === 'choice' && !this.chosen) { this.chosen = s.t; this.say('What do we do? You decide: pick an ending.'); } } return this.stand(); }
      this.goal = k; this.path = k.path; this.i = 0; this.stuck = 0;
    }
    const wait = !this.goal.hide && this.blocked(); if (wait) { this.say(wait[0], 'b' + wait[1]); this.stuck += dt; return this.stand(); }
    if (this.i >= this.path.length) return this.arrive();
    const speed = this.goal.hide && danger?.mode === 'chase' ? SPEED.run : s.cams && SPEED.walk; let left = speed * dt, x = T.x, z = T.z;
    while (left > 0 && this.i < this.path.length) { const p = this.path[this.i], e = Math.hypot(p.x - x, p.z - z); if (e <= left) { x = p.x; z = p.z; this.i++; left -= e; } else { x += ((p.x - x) / e) * left; z += ((p.z - z) / e) * left; left = 0; } }
    const yaw = Math.hypot(x - T.x, z - T.z) > 1e-4 ? yawTo(T, { x, z }) : T.yaw;
    w.act({ a: 'move', x, z, yaw, pitch: 0, crouch: false, run: speed === SPEED.run, light: false, uv: false, moving: true });
  }
  stand() { const T = this.w.s.thief; this.w.act({ a: 'move', ...T, moving: false, run: false, light: false, uv: false }); }
  arrive() {
    const w = this.w, s = w.s, T = s.thief, g = this.goal; this.path = null; this.goal = null; this.stand();
    if (g.hide) { w.act({ a: 'use', id: g.hide }); this.hide = 2; this.fear = (this.fear || 0) + 1; return; }
    this.fear = 0; const { id, t } = g; T.yaw = yawTo(T, t); const use = () => w.act({ a: 'use', id });
    const wait = (sec, f) => { this.busy = sec; this.then = f; };
    if (t.type === 'clue') return wait(2.5, () => { if (t.uv) { T.light = true; T.uv = true; } use(); T.light = false; T.uv = false; w.act({ a: 'share', id }); this.say(`Found something: ${t.title}. I sent you a photo.`); });
    if (t.type === 'picklock' || (t.pick && !s.unlocked[id])) return wait(4, () => w.act({ a: 'picked', id }));
    if (t.type === 'keypad' || (t.code && !s.unlocked[id])) return wait(2, () => w.act({ a: 'pin', id, code: t.code }));
    if (t.type === 'sync') { if (this.keyNow) { this.keyNow = false; return use(); } if (s.t - (this.keyAt ?? -99) > 10) { this.keyAt = s.t; this.say('Turning my key now. Type turn key!'); return wait(1, use); } return wait(0.5, null); }
    if (t.type === 'plug' || t.type === 'loot') return wait(3, use);
    wait(0.6, use);
  }
}
