// The rules of the heist. Runs on the host only and knows nothing about graphics or the network.
import { Nav, canSee, slide, pathLength, rng } from './nav.js';
import { makeLevel } from '../data/levels.js';

export const DIFFICULTY = {
  beginner: { time: 1, sight: 0.8, notice: 0.65, chase: 2.7, catches: 4, hints: 3, tries: 6 },
  expert: { time: 0.4, sight: 1.15, notice: 1.35, chase: 3.5, catches: 2, hints: 3, tries: 4 },
};
export const SPEED = { crouch: 1.35, walk: 2.5, run: 4.3 };
const REACH = 2.3, SYNC = 7;
const EARS = { guard: 1, sleepy: 0.5, chief: 1.1, dog: 1.5 };
const EYES = { guard: 1, sleepy: 0.55, chief: 1.15, dog: 0.6 };
const SAY = { dog: 'Woof! Grrr...' };
const turn = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d) < k ? b : a + Math.sign(d) * k; };
export const yawTo = (a, b) => Math.atan2(a.x - b.x, a.z - b.z);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class World {
  constructor({ level, seed, difficulty = 'beginner', timeScale = 1, noTimer = false, names = {}, perks = {}, trust = 0 }) {
    this.L = makeLevel(level, seed);
    this.D = DIFFICULTY[difficulty] || DIFFICULTY.beginner;
    this.R = rng(seed ^ 0x5a5a);
    this.listeners = [];
    this.navs = new Map();
    this.perks = perks;
    this.byId = Object.fromEntries(this.L.things.map((t) => [t.id, t]));
    this.paused = false;
    const L = this.L;
    this.s = {
      level, seed, difficulty, names, phase: 'play', t: 0,
      limit: noTimer || L.practice ? null : Math.round(L.minutes * 60 * this.D.time * timeScale),
      thief: { ...L.start, pitch: 0, crouch: false, run: false, hidden: null, light: false, uv: false, disguise: false, moving: false },
      guards: L.guards.map((g) => ({ id: g.id, kind: g.kind || 'guard', x: g.route[0][0], z: g.route[0][1], yaw: 0, mode: 'patrol', sus: 0, walking: false, calm: 0 })),
      doors: Object.fromEntries(L.doors.map((d) => [d.id, !!d.open])),
      cams: Object.fromEntries(L.cams.map((c) => [c.id, { loop: 0, off: 0, sus: 0 }])),
      lasers: Object.fromEntries(L.lasers.map((c) => [c.id, 0])),
      lights: 0, phone: 0, siren: 0, cool: { lights: 0, phone: 0, loop: 0, lasers: 0 },
      taken: {}, unlocked: {}, inv: L.startItems ? [...L.startItems] : [], coins: perks.coins ? 6 : 3, clues: {}, flags: {},
      hints: { thief: 0, hacker: 0 }, alarms: 0, caught: 0, loot: [], cash: 0, secret: false,
      rival: null, sync: { thief: -99, hacker: -99 }, call: null, calls: {}, trust, get: null, bonus: 0, choice: null, ending: null, obj: L.objectives[0].id,
    };
    this.g = L.guards.map(() => ({ path: null, i: 0, wp: 0, wait: 1, look: 0, lost: 0, goal: null, repath: 0 }));
    this.rivalAt = 150; this.rivalN = 0; this.stepNoise = 0; this.camCool = 0;
  }
  on(fn) { this.listeners.push(fn); return () => { this.listeners = this.listeners.filter((f) => f !== fn); }; }
  emit(type, data = {}) { for (const f of this.listeners) f({ type, ...data }); }

  // Boxes that block walking and sight right now.
  solids() {
    const key = this.L.doors.map((d) => (this.s.doors[d.id] ? 1 : 0)).join('');
    if (!this.navs.has(key)) {
      const boxes = [...this.L.solids, ...this.L.doors.filter((d) => !this.s.doors[d.id]).map((d) => ({ ...d, y0: 0, y1: 3 }))];
      this.navs.set(key, { boxes, nav: null });
    }
    return this.navs.get(key);
  }
  nav() { const s = this.solids(); return (s.nav ||= new Nav(this.L.bounds, s.boxes)); }

  // Where somebody should stand to use a thing.
  standFor(t) {
    if (t.stand) return { x: t.stand[0], z: t.stand[1] };
    const n = this.nav(), { boxes } = this.solids();
    let best = null, bd = 1e9;
    const [ci, cj] = n.cell(t.x, t.z);
    for (let j = cj - 8; j <= cj + 8; j++) for (let i = ci - 8; i <= ci + 8; i++) {
      if (i < 0 || j < 0 || i >= n.w || j >= n.h || n.solid[j * n.w + i]) continue;
      const p = n.pos(i, j), d = Math.hypot(p.x - t.x, p.z - t.z) + (n.near[j * n.w + i] ? 0.15 : 0);
      if (d < bd && d < 2.1 && this.reachable(p, t, boxes)) { bd = d; best = p; }
    }
    return best || { x: t.x, z: t.z };
  }
  reachable(p, t, boxes = this.solids().boxes) {
    const d = Math.hypot(t.x - p.x, t.z - p.z);
    if (d > REACH) return false;
    boxes = boxes.filter((k) => !(t.x > k.x0 && t.x < k.x1 && t.z > k.z0 && t.z < k.z1)); // the thing itself may be inside a locker
    const k = Math.max(0, 1 - 0.45 / Math.max(d, 0.45));
    return canSee({ x: p.x, y: 1.5, z: p.z }, { x: p.x + (t.x - p.x) * k, y: 1.5 + ((t.y ?? 1) - 1.5) * k, z: p.z + (t.z - p.z) * k }, boxes);
  }

  visible(t) {
    const s = this.s;
    if (s.taken[t.id]) return false;
    if (t.when && !s.flags[t.when]) return false;
    return true;
  }
  // What pressing the use key on this thing would do.
  offer(t) {
    const s = this.s;
    if (!this.visible(t)) return null;
    if (t.uv && !(s.thief.light && s.thief.uv)) return null;
    const lock = (t.needs && !s.inv.includes(t.needs)) ? { blocked: t.needsText || 'Locked' } : null;
    switch (t.type) {
      case 'clue': return { verb: 'Read', label: t.label };
      case 'item': return { verb: 'Pick up', label: t.label };
      case 'hide': return s.thief.hidden ? null : { verb: 'Hide in', label: t.label };
      case 'keypad': return s.doors[t.door] || s.unlocked[t.id] ? null : { verb: 'Use', label: t.label, pin: true };
      case 'reader': return s.doors[t.door] ? null : lock || { verb: 'Scan badge at', label: t.label };
      case 'picklock': return s.doors[t.door] ? null : { verb: 'Pick the lock of', label: t.label, pick: true };
      case 'sync': return s.flags[t.flag] ? null : lock || { verb: 'Turn', label: t.label };
      case 'plug': return s.flags[t.flag] ? null : lock || { verb: 'Plug in', label: t.label, hold: 2.5 };
      case 'loot': {
        if (t.code && !s.unlocked[t.id]) return { verb: 'Enter code for', label: t.label, pin: true };
        if (lock) return lock;
        if (t.pick && !s.unlocked[t.id]) return { verb: 'Pick the lock of', label: t.label, pick: true };
        return { verb: 'Steal', label: t.label, hold: t.main ? 3 : 1.2 };
      }
      case 'exit': return this.canLeave() ? { verb: 'Get in', label: t.label, hold: 1 } : { blocked: this.L.exitBlocked || 'You have not got what you came for yet' };
      default: return null;
    }
  }
  canLeave() { return this.L.practice ? true : this.s.loot.includes(this.L.main) && (!this.L.choice || this.s.choice); }

  act(a) {
    const s = this.s, T = s.thief;
    if (s.phase === 'getaway') return this.drive(a);
    if (s.phase !== 'play' && a.a !== 'chat') return;
    switch (a.a) {
      case 'move': {
        if (T.hidden) { T.yaw = a.yaw; T.pitch = a.pitch; T.moving = false; return; }
        const d = Math.hypot(a.x - T.x, a.z - T.z);
        if (d < 3) { T.x = a.x; T.z = a.z; }
        T.yaw = a.yaw; T.pitch = a.pitch; T.crouch = !!a.crouch; T.run = !!a.run; T.light = !!a.light; T.uv = !!a.uv; T.moving = !!a.moving;
        return;
      }
      case 'use': return this.use(a);
      case 'picked': {
        const t = this.byId[a.id];
        if (t && this.reachable(T, t)) { s.unlocked[t.id] = true; if (t.door) this.door(t.door, true); this.emit('unlock', { id: t.id, label: t.label }); }
        return;
      }
      case 'pin': {
        const t = this.byId[a.id];
        if (!t || !this.reachable(T, t)) return;
        if (String(a.code).trim().toUpperCase() !== String(t.code).toUpperCase()) { this.emit('pinwrong', { id: t.id }); this.noise(T.x, T.z, 4); return; }
        s.unlocked[t.id] = true;
        if (t.door) this.door(t.door, true); else this.emit('unlock', { id: t.id, label: t.label });
        this.emit('pinok', { id: t.id });
        return;
      }
      case 'unhide': {
        const h = this.byId[T.hidden];
        if (h) { T.hidden = null; const p = this.standFor(h); T.x = p.x; T.z = p.z; this.emit('unhide', { x: p.x, z: p.z }); }
        return;
      }
      case 'share': {
        const t = this.byId[a.id];
        if (!t || !s.clues[a.id]) return;
        s.clues[a.id] = 2; this.emit('shared', { id: a.id });
        return;
      }
      case 'treat': {
        const k = s.inv.indexOf('treat'), g = s.guards.filter((q) => q.kind === 'dog' && dist(q, T) < 6).sort((m, n) => dist(m, T) - dist(n, T))[0];
        if (k < 0) return;
        if (!g) { this.emit('blocked', { text: 'Save the treat until a dog is close' }); return; }
        s.inv.splice(k, 1); g.calm = 60; g.mode = 'patrol'; g.sus = 0; this.emit('treat', { x: g.x, z: g.z }); return;
      }
      case 'sync': this.turnKey('hacker'); return;
      case 'answer': {
        const c = s.call && this.L.calls.find((k) => k.id === s.call.id);
        if (!c) return;
        const o = c.options[a.i]; if (!o) return;
        s.calls[c.id] = a.i; s.trust += o.trust || 0; s.call = null; this.emit('callend', { reply: o.reply }); return;
      }
      case 'wear': if (s.inv.includes('uniform')) { T.disguise = !T.disguise; this.emit('wear', { on: T.disguise }); } return;
      case 'coin': {
        if (s.coins < 1) return;
        s.coins--; const d = Math.hypot(a.x - T.x, a.z - T.z), k = d > 12 ? 12 / d : 1;
        const x = T.x + (a.x - T.x) * k, z = T.z + (a.z - T.z) * k;
        this.emit('coin', { x0: T.x, z0: T.z, x, z }); this.noise(x, z, 9); return;
      }
      case 'hint': {
        const r = a.role;
        if (s.hints[r] >= this.D.hints) { this.emit('hint', { role: r, none: true }); return; }
        s.hints[r]++; const o = this.objective(), t = r === 'thief' ? this.targetOf(o) : null;
        this.emit('hint', { role: r, text: o.hints[r], left: this.D.hints - s.hints[r], target: t ? { x: t.x, y: t.y ?? 1, z: t.z } : null });
        return;
      }
      case 'chat': {
        const text = String(a.text).slice(0, 300);
        this.emit('chat', { from: a.from, text, auto: !!a.auto });
        this.trySecret(text); return;
      }
      case 'ping': this.emit('ping', { from: a.from, x: a.x, z: a.z }); return;
      case 'secret': if (!this.trySecret(a.text)) this.emit('secretwrong'); return;
      case 'flag': if (!s.flags[a.f]) { s.flags[a.f] = true; this.emit('flag', { f: a.f }); } return;
      case 'door': if (a.id in s.doors) this.door(a.id, a.open); return;
      case 'cam': {
        const c = s.cams[a.id]; if (!c) return;
        if (a.mode === 'loop') {
          if (s.cool.loop > 0) return;
          c.loop = this.perks.loop ? 50 : 30; c.sus = 0; s.cool.loop = 12; this.emit('help', { what: 'loop', id: a.id });
        } else { c.off = 45; c.sus = 0; this.emit('help', { what: 'off', id: a.id }); const k = this.L.cams.find((q) => q.id === a.id); this.send(k, 'camera'); }
        return;
      }
      case 'lasers': if (s.cool.lasers <= 0 && a.id in s.lasers) { s.lasers[a.id] = 25; s.cool.lasers = 15; this.emit('help', { what: 'lasers', id: a.id }); } return;
      case 'lights': if (s.cool.lights <= 0) { s.lights = 25; s.cool.lights = 50; this.emit('help', { what: 'lights' }); } return;
      case 'phone': if (this.L.phone && s.cool.phone <= 0) { s.phone = 9; s.cool.phone = 40; this.emit('help', { what: 'phone' }); this.send(this.L.phone, 'phone'); } return;
      case 'rivalclear': if (s.rival) { s.rival = null; this.rivalAt = s.t + 150; s.flags.beatRival = true; this.emit('rivalclear'); } return;
      case 'choose': if (this.L.choice && s.loot.includes(this.L.main) && !s.choice) { s.choice = a.pick; this.emit('choice', { pick: a.pick }); if (this.L.gate) this.door(this.L.gate, true); } return;
      case 'giveup': this.finish('lost', 'quit'); return;
      case 'done': if (this.L.practice) this.finish('won'); return;
      default:
    }
  }

  trySecret(text) {
    const clean = (v) => String(v).toLowerCase().replace(/[^a-z]/g, '');
    if (this.s.secret || !this.L.secret || !clean(text).includes(clean(this.L.secret.phrase))) return false;
    this.s.secret = true; this.emit('secret', { story: this.L.secret.story }); return true;
  }
  door(id, open) {
    if (this.s.doors[id] === open) return;
    if (!open) { const d = this.L.doors.find((k) => k.id === id); if (dist(this.s.thief, { x: (d.x0 + d.x1) / 2, z: (d.z0 + d.z1) / 2 }) < 1) return; }
    this.s.doors[id] = open; this.emit('door', { id, open });
  }

  use({ id }) {
    const s = this.s, t = this.byId[id];
    if (!t || !this.reachable(s.thief, t)) return;
    const o = this.offer(t);
    if (!o) return;
    if (o.blocked) { this.emit('blocked', { text: o.blocked }); return; }
    if (o.pin || o.pick) return;
    switch (t.type) {
      case 'clue': if (!s.clues[id]) s.clues[id] = 1; this.emit('clue', { id }); break;
      case 'item':
        s.taken[id] = true;
        if (t.item === 'coins') s.coins += 3; else s.inv.push(t.item);
        this.emit('item', { id, item: t.item, label: t.label }); break;
      case 'hide': {
        // A guard who is right behind you knows where you went.
        const seen = s.guards.some((g) => g.mode === 'chase' && dist(g, s.thief) < 3);
        if (seen) { this.emit('blocked', { text: 'The guard would see you hide. Get away first!' }); return; }
        s.thief.hidden = id; s.thief.x = t.x; s.thief.z = t.z; s.thief.moving = false; this.emit('hide', { id }); break;
      }
      case 'reader': this.door(t.door, true); this.emit('badge', { id }); break;
      case 'plug': s.flags[t.flag] = true; this.emit('plug', { id, label: t.label }); this.emit('flag', { f: t.flag }); break;
      case 'loot':
        s.taken[id] = true; s.loot.push(id); s.cash += t.value; this.emit('loot', { id, label: t.label, value: t.value, main: !!t.main });
        if (t.main && this.L.gateShut) this.door(this.L.gateShut, false);
        if (t.main && this.L.choice) this.emit('choose');
        break;
      case 'sync': this.turnKey('thief'); break;
      case 'exit': if (this.L.practice || this.L.noGetaway) this.finish('won'); else this.startGetaway(); break;
      default:
    }
  }

  // Two keys have to turn within a few seconds of each other.
  turnKey(who) {
    const s = this.s, t = this.L.things.find((k) => k.type === 'sync' && !s.flags[k.flag]);
    if (!t) return;
    if (t.after && !s.flags[t.after] && !s.unlocked[t.after]) { this.emit('blocked', { text: t.afterText || 'Not ready yet', role: who }); return; }
    s.sync[who] = s.t;
    this.emit('sync', { who, label: t.label });
    if (Math.abs(s.sync.thief - s.sync.hacker) <= SYNC) { s.flags[t.flag] = true; if (t.door) this.door(t.door, true); this.emit('syncok', { id: t.id }); this.emit('flag', { f: t.flag }); }
  }

  startGetaway() {
    const s = this.s, cars = [];
    for (let p = 50; p < 690; p += 24) if (p % 120 > 22 || p % 120 < 4) cars.push({ p, lane: this.R.int(0, 2) });
    s.phase = 'getaway'; s.thief.hidden = null; s.call = null;
    s.get = { p: 0, v: 15, lane: 1, x: 1, green: -1, junctions: [120, 240, 360, 480, 600], cars, gap: 50, slow: 0, len: 720, hits: 0, stops: 0 };
    this.emit('getaway');
  }
  drive(a) {
    const k = this.s.get;
    if (a.a === 'lane') k.lane = Math.max(0, Math.min(2, k.lane + Math.sign(a.d)));
    if (a.a === 'green' && a.i >= 0 && a.i < 5) { k.green = a.i; this.emit('green', { i: a.i }); }
    if (a.a === 'chat') this.emit('chat', { from: a.from, text: String(a.text).slice(0, 300), auto: !!a.auto });
  }
  tickGetaway(dt) {
    const s = this.s, k = s.get, j = k.junctions.findIndex((q) => q > k.p - 0.01);
    k.x += Math.max(-dt * 4, Math.min(dt * 4, k.lane - k.x));
    k.slow = Math.max(0, k.slow - dt);
    let v = k.slow ? 6 : 17;
    if (j >= 0 && k.green !== j && k.junctions[j] - k.p < 9) { v = Math.min(v, Math.max(0, (k.junctions[j] - k.p - 2) * 3)); if (v < 0.5 && k.lastStop !== j) { k.lastStop = j; k.stops++; this.emit('redlight', { i: j }); } }
    k.v += Math.max(-dt * 40, Math.min(dt * 14, v - k.v));
    k.p += k.v * dt; k.gap = Math.max(0, Math.min(60, k.gap + (k.v - 13.5) * dt));
    for (const c of k.cars) if (!c.hit && Math.abs(c.p - k.p) < 3 && Math.abs(c.lane - k.x) < 0.6) { c.hit = true; k.hits++; k.slow = 1.3; this.emit('crash'); }
    if (k.p >= k.len || k.gap <= 0) { s.bonus = k.gap <= 0 ? 0 : Math.round(k.gap) * 10; s.cash += s.bonus; this.finish('won', k.gap <= 0 ? 'close' : 'clean'); }
  }
  tickCalls() {
    const s = this.s;
    if (s.call) { if (s.t > s.call.until) { s.calls[s.call.id] = -1; s.call = null; this.emit('callend', { reply: null }); } return; }
    for (const c of this.L.calls || []) if (!(c.id in s.calls) && c.when(s) && !s.guards.some((g) => g.mode === 'chase')) { s.calls[c.id] = -2; s.call = { id: c.id, mood: s.trust > 0 ? 'warm' : s.trust < 0 ? 'cold' : '', until: s.t + 40 }; this.emit('call', { id: c.id }); return; }
  }

  objective() {
    return this.L.objectives.find((o) => !o.done(this.s)) || this.L.objectives.at(-1);
  }
  targetOf(o) {
    const id = (o.do || []).find((k) => { const t = this.byId[k]; return t && !(t.type === 'clue' ? this.s.clues[k] === 2 : this.s.taken[k] || this.s.flags[t.flag] || (t.type !== 'loot' && this.s.unlocked[k])); });
    return id ? this.byId[id] : null;
  }

  noise(x, z, r) {
    this.emit('noise', { x, z, r });
    for (let i = 0; i < this.g.length; i++) {
      const g = this.s.guards[i];
      if (g.mode !== 'chase' && !(g.calm > 0) && Math.hypot(g.x - x, g.z - z) < r * EARS[g.kind]) this.investigate(i, { x, z });
    }
  }
  send(p, why) {
    // The nearest guard with a clear way there goes to look.
    let best = -1, bl = 1e9;
    this.s.guards.forEach((g, i) => { const l = g.mode === 'chase' ? 1e9 : pathLength(this.nav().path(g, p)); if (l < bl) { bl = l; best = i; } });
    if (best >= 0 && bl < 200) this.investigate(best, p, why);
  }
  investigate(i, p, why) {
    const g = this.s.guards[i], m = this.g[i], path = this.nav().path(g, p);
    if (!path) return;
    if (g.mode !== 'look') this.emit('guard', { id: g.id, say: SAY[g.kind] || (why === 'phone' ? 'Who is calling at this hour?' : why === 'camera' ? 'That camera just went dark.' : 'Hm? What was that?'), x: g.x, z: g.z });
    g.mode = 'look'; m.path = path; m.i = 0; m.wait = 5;
  }
  alarm(p, why) {
    this.s.alarms++; this.s.siren = 8; this.emit('alarm', { why });
    this.s.guards.forEach((g, i) => { if (dist(g, p) < 18) this.investigate(i, { x: p.x, z: p.z }); });
  }

  tick(dt) {
    const s = this.s, T = s.thief;
    if (this.paused) return;
    if (s.phase === 'getaway') { this.tickGetaway(dt); return; }
    if (s.phase !== 'play') return;
    s.t += dt;
    for (const k of ['lights', 'phone', 'siren']) s[k] = Math.max(0, s[k] - dt);
    for (const k in s.cool) s.cool[k] = Math.max(0, s.cool[k] - dt);
    for (const k in s.lasers) s.lasers[k] = Math.max(0, s.lasers[k] - dt);
    this.camCool = Math.max(0, this.camCool - dt);
    if (T.moving && !T.hidden && !T.crouch) {
      this.stepNoise += dt;
      if (this.stepNoise > 0.45) { this.stepNoise = 0; this.noise(T.x, T.z, (T.run ? 7.5 : 1.6) * (this.perks.shoes ? 0.6 : 1)); }
    }
    s.guards.forEach((g, i) => this.tickGuard(g, this.g[i], this.L.guards[i], dt, i));
    this.tickCams(dt); this.tickLasers(); this.tickRival(dt); this.tickCalls();
    const o = this.objective();
    if (o.id !== s.obj) { s.obj = o.id; this.emit('objective', { id: o.id }); }
    if (s.limit && s.t >= s.limit) this.finish('lost', 'time');
  }

  tickGuard(g, m, spec, dt, i) {
    const s = this.s, T = s.thief, { boxes } = this.solids();
    const d = dist(g, T), head = T.crouch ? 0.95 : 1.6;
    let sees = false;
    if (g.calm > 0) { g.calm -= dt; g.walking = false; g.sus = 0; return; }
    if (!T.hidden) {
      const range = (s.lights > 0 && !T.light ? 3.2 : 9) * this.D.sight * EYES[g.kind] * (T.crouch ? 0.8 : 1);
      let a = Math.abs(((yawTo(g, T) - g.yaw) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
      if (d < range && (a < 0.95 || d < 0.9)) sees = canSee({ x: g.x, y: 1.65, z: g.z }, { x: T.x, y: head, z: T.z }, boxes);
      if (sees && T.disguise && g.kind !== 'chief' && g.kind !== 'dog' && g.mode !== 'chase' && !T.run && !T.crouch && d > 1.5) sees = false;
    }
    if (sees) g.sus = Math.min(1, g.sus + dt * this.D.notice * (T.crouch ? 0.7 : 1) * (T.bot ? 0.45 : 1) / (0.5 + d * 0.22));
    else g.sus = Math.max(0, g.sus - dt * (g.mode === 'chase' ? 0.22 : 0.35));
    if (g.sus >= 1 && g.mode !== 'chase') { g.mode = 'chase'; m.lost = 0; m.repath = 0; this.emit('spotted', { id: g.id }); this.emit('guard', { id: g.id, say: SAY[g.kind] || 'Hey! You! Stop right there!', x: g.x, z: g.z }); }
    else if (sees && g.sus > 0.55 && g.mode === 'patrol') this.investigate(i, { x: T.x, z: T.z });

    let speed = 1.15;
    g.walking = false;
    if (g.mode === 'chase') {
      speed = this.D.chase;
      if (sees) { m.lost = 0; m.goal = { x: T.x, z: T.z }; } else m.lost += dt;
      m.repath -= dt;
      if (m.repath <= 0 && m.goal) { m.path = this.nav().path(g, m.goal); m.i = 0; m.repath = 0.35; }
      if (sees && d < 0.95) { this.catchThief(); return; }
      if (m.lost > 5 || (m.lost > 1.5 && this.arrived(g, m))) { g.mode = 'look'; m.wait = 5; g.sus = 0.4; m.path = null; this.emit('guard', { id: g.id, say: SAY[g.kind] || 'Where did they go?', x: g.x, z: g.z }); }
    } else if (g.mode === 'look') {
      speed = 1.7;
      if (this.arrived(g, m)) {
        m.wait -= dt; m.look += dt; g.yaw += Math.sin(m.look * 1.6) * dt * 1.5;
        if (m.wait <= 0) { g.mode = 'patrol'; m.path = null; m.wait = 0; this.emit('guard', { id: g.id, say: SAY[g.kind] || 'Must have been nothing.', x: g.x, z: g.z }); }
      }
    } else if (this.arrived(g, m)) {
      m.wait -= dt; m.look += dt; g.yaw += Math.sin(m.look * 1.1) * dt * 0.8;
      if (m.wait <= 0) {
        m.wp = (m.wp + 1) % spec.route.length;
        const [x, z, w = 1.5] = spec.route[m.wp];
        m.path = this.nav().path(g, { x, z }); m.i = 0; m.wait = w;
      }
    }
    if (m.path && m.i < m.path.length) {
      let left = speed * dt;
      while (left > 0 && m.i < m.path.length) {
        const p = m.path[m.i], e = dist(g, p);
        if (e > 1e-4) g.yaw = turn(g.yaw, yawTo(g, p), dt * 7);
        if (e <= left) { g.x = p.x; g.z = p.z; m.i++; left -= e; } else { g.x += ((p.x - g.x) / e) * left; g.z += ((p.z - g.z) / e) * left; left = 0; }
      }
      g.walking = true;
    }
  }
  arrived(g, m) { return !m.path || m.i >= m.path.length; }

  camSees(c, p, y) {
    const d = dist(c, p);
    if (d > c.range) return false;
    const a = Math.abs(((yawTo(c, p) - c.yaw) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI);
    return a < c.fov / 2 && canSee({ x: c.x, y: c.y, z: c.z }, { x: p.x, y, z: p.z }, this.solids().boxes);
  }
  tickCams(dt) {
    const s = this.s, T = s.thief;
    for (const c of this.L.cams) {
      const k = s.cams[c.id];
      k.loop = Math.max(0, k.loop - dt); k.off = Math.max(0, k.off - dt);
      const on = !k.loop && !k.off && !T.hidden && !(s.lights > 0 && !T.light);
      if (on && this.camSees(c, T, T.crouch ? 0.9 : 1.5)) k.sus += dt * (this.D.notice * (T.bot ? 0.4 : 0.8));
      else k.sus = Math.max(0, k.sus - dt * 0.5);
      if (k.sus >= 1) { k.sus = 0.2; if (!this.camCool) { this.camCool = 12; this.alarm(T, `The ${c.name} camera saw the Thief`); } }
    }
  }
  tickLasers() {
    const T = this.s.thief, q = this.lastT || { x: T.x, z: T.z };
    for (const l of this.L.lasers) {
      if (this.s.lasers[l.id] > 0) continue;
      const a = { x: Math.min(q.x, T.x) - 0.15, z: Math.min(q.z, T.z) - 0.15, X: Math.max(q.x, T.x) + 0.15, Z: Math.max(q.z, T.z) + 0.15 };
      if (a.x < l.x1 && a.X > l.x0 && a.z < l.z1 && a.Z > l.z0 && !this.camCool) { this.camCool = 6; this.alarm(T, `The Thief crossed the ${l.name}`); }
    }
    this.lastT = { x: T.x, z: T.z };
  }
  tickRival(dt) {
    const s = this.s;
    if (!this.L.rival || s.loot.includes(this.L.main)) { s.rival = null; return; }
    if (!s.rival && s.t > this.rivalAt && s.flags.scan) {
      let kind = ['session', 'password', 'process'][this.rivalN++ % 3]; if (kind === 'password' && !s.flags['in:cameras']) kind = 'process';
      s.rival = { kind, ip: `10.66.${this.R.int(2, 250)}.${this.R.int(2, 250)}`, port: this.R.int(40000, 60000), pid: this.R.int(2000, 9000), code: String(this.R.int(1000, 9999)), t: 75 };
      this.emit('rival', { kind });
    }
    if (s.rival) { s.rival.t -= dt; if (s.rival.t <= 0) { s.rival.t = 75; this.emit('rivalhit'); this.send(s.thief, 'rival'); } }
  }

  catchThief() {
    const s = this.s, T = s.thief;
    s.caught++; s.siren = 4;
    if (s.limit) s.t += 30;
    T.x = this.L.start.x; T.z = this.L.start.z; T.yaw = this.L.start.yaw; T.hidden = null; T.run = false; T.moving = false; T.disguise = false; this.lastT = null;
    s.guards.forEach((g, i) => { const [x, z] = this.L.guards[i].route[0]; Object.assign(g, { x, z, mode: 'patrol', sus: 0, calm: 0 }); Object.assign(this.g[i], { path: null, wp: 0, wait: 2, goal: null }); });
    this.emit('caught', { n: s.caught, max: this.D.catches, x: T.x, z: T.z, yaw: T.yaw });
    if (s.caught >= this.D.catches) this.finish('lost', 'caught');
  }
  finish(how, why) {
    const s = this.s;
    if (s.phase !== 'play' && s.phase !== 'getaway') return;
    s.phase = how; s.why = why; s.ending = s.choice;
    s.stars = how === 'won' ? 1 + (s.caught + s.alarms === 0 ? 1 : 0) + (s.hints.thief + s.hints.hacker <= 2 ? 1 : 0) : 0;
    this.emit('end', { how, why });
  }
  slideThief(p) { return slide(p, 0.28, this.solids().boxes); }
}
