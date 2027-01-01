// First-person walking and looking, shared by the levels and the safehouse.
import { save } from '../core/save.js'; import { slide } from '../core/nav.js'; import { SPEED } from '../core/world.js'; import { sfx } from '../core/audio.js';
// Some preview windows forbid game controllers and throw when asked, so ask once and then leave it.
let padsOff = false;
export function pads() { if (padsOff) return []; try { return [...(navigator.getGamepads?.() || [])]; } catch { padsOff = true; return []; } }
export class Walker {
  constructor({ el, start, solids, busy, onkey, onunlock }) {
    Object.assign(this, { el, solids, busy, onkey, onunlock }); this.p = { x: start.x, z: start.z }; this.yaw = start.yaw; this.pitch = 0; this.keys = new Set(); this.y = 1.6; this.bob = 0; this.step = 0; this.moving = false; this.pad = {}; this.frozen = false;
    const on = (t, n, f, o) => { t.addEventListener(n, f, o); this.offs.push(() => t.removeEventListener(n, f, o)); }; this.offs = [];
    on(window, 'keydown', (e) => { if (this.busy() || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const a = this.action(e.code); if (a || e.code === 'Escape' || /^Digit/.test(e.code)) { e.preventDefault(); this.keys.add(a); if (!e.repeat) this.onkey(a, e.code); } });
    on(window, 'keyup', (e) => { const a = this.action(e.code); this.keys.delete(a); if (a === 'use') this.onkey('useup'); }); on(window, 'blur', () => this.keys.clear());
    on(el, 'mousedown', (e) => { if (this.busy()) return; if (document.pointerLockElement === el || this.noLock) { if (e.button === 0) { this.keys.add('use'); this.onkey('use'); } return; } this.drag = [e.clientX, e.clientY]; this.lock(); });
    on(window, 'mouseup', () => { this.drag = null; if (this.keys.delete('use')) this.onkey('useup'); });
    on(window, 'mousemove', (e) => { if (this.busy()) return; if (document.pointerLockElement === el) this.look(e.movementX, e.movementY); else if (this.noLock) { this.look(e.movementX * 1.4, e.movementY * 1.4); const m = e.clientX / innerWidth; this.edge = m < 0.07 ? -1 : m > 0.93 ? 1 : 0; } else if (this.drag) { this.look((this.drag[0] - e.clientX) * -2, (this.drag[1] - e.clientY) * -2); this.drag = [e.clientX, e.clientY]; } });
    on(document, 'pointerlockerror', () => { this.noLock = true; }); on(document, 'mouseleave', () => { this.edge = 0; });
    on(document, 'pointerlockchange', () => { if (document.pointerLockElement === el) this.locked = true; else if (this.locked) { this.locked = false; this.keys.clear(); this.onunlock?.(); } });
  }
  action(code) { const k = save.settings.keys.thief; return Object.keys(k).find((a) => k[a] === code) || ({ ArrowUp: 'forward', ArrowDown: 'back', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'use' })[code]; }
  lock() { try { const p = this.el.requestPointerLock?.(); p?.catch?.((e) => { if (e.name === 'SecurityError' || e.name === 'NotSupportedError') this.noLock = true; }); } catch { this.noLock = true; } }
  free() { if (document.pointerLockElement) { this.locked = false; document.exitPointerLock(); } this.keys.clear(); }
  look(dx, dy) { const k = 0.0021 * save.settings.sens; this.yaw -= Math.max(-200, Math.min(200, dx)) * k; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - Math.max(-200, Math.min(200, dy)) * k * (save.settings.invert ? -1 : 1))); }
  gamepad(dt) { const g = pads().find((q) => q?.connected && q.mapping === 'standard'); this.gp = { x: 0, z: 0 }; if (!g) return; const d = (v) => (Math.abs(v) < 0.16 ? 0 : v), map = ['use', 'crouch', 'torch', 'bag', 'uv', 'coin', 'treat', 'send', 'hint', 'pause', 'run', 'ping', 'disguise']; map.forEach((a, i) => { const on = g.buttons[i]?.pressed; if (on && !this.pad[i]) { if (this.busy()) this.onpad?.(i); else { this.keys.add(a); this.onkey(a); } } if (!on && this.pad[i]) { this.keys.delete(a); if (a === 'use') this.onkey('useup'); } this.pad[i] = on; }); if (this.busy()) return; this.gp = { x: d(g.axes[0]), z: d(g.axes[1]) }; this.look(d(g.axes[2]) * dt * 1100, d(g.axes[3]) * dt * 800); }
  update(dt, { crouch = false } = {}) {
    this.gamepad(dt); if (this.noLock && this.edge && !this.busy()) this.yaw -= this.edge * dt * 1.9 * save.settings.sens; const k = this.keys; let f = 0, s = 0; this.moving = false; this.run = false;
    if (!this.busy() && !this.frozen) { f = (k.has('forward') ? 1 : 0) - (k.has('back') ? 1 : 0) - this.gp.z; s = (k.has('right') ? 1 : 0) - (k.has('left') ? 1 : 0) + this.gp.x; const n = Math.hypot(f, s); if (n > 0.05) { const m = Math.max(1, n); this.run = k.has('run') && !crouch && f > 0; const v = (crouch ? SPEED.crouch : this.run ? SPEED.run : SPEED.walk) * dt; const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw); this.p.x += ((-sin * f + cos * s) / m) * v; this.p.z += ((-cos * f - sin * s) / m) * v; slide(this.p, 0.28, this.solids()); this.moving = true; this.bob += v * 2.6; this.step += v; if (this.step > (this.run ? 1.5 : 1.05)) { this.step = 0; if (!crouch) sfx(this.run ? 'run' : 'step'); } } }
    this.y += ((crouch ? 0.95 : 1.6) - this.y) * Math.min(1, dt * 10);
  }
  place(cam) { const b = this.moving && !save.settings.calm ? Math.sin(this.bob * 2) * 0.022 : 0; cam.position.set(this.p.x, this.y + b, this.p.z); cam.rotation.order = 'YXZ'; cam.rotation.set(this.pitch, this.yaw, 0); }
  stop() { this.offs.forEach((f) => f()); this.free(); }
}
