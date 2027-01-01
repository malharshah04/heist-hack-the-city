// Room codes. The two browsers talk straight to each other; PeerJS only introduces them.
import { Peer } from 'peerjs';
const PREFIX = 'heist-hack-the-city-', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const options = () => { const q = new URLSearchParams(location.search).get('peer'); if (!q) return {}; const [host, port] = q.split(':'); return { host, port: +port, path: '/', secure: false }; };
const WHY = { 'peer-unavailable': 'No room with that code. Check the letters and try again.', network: 'Could not reach the room service. Check your internet connection.', 'server-error': 'The room service is busy. Try again in a minute.', 'browser-incompatible': 'This browser cannot connect to other players.' };
export class Link {
  constructor() { this.onmsg = () => {}; this.onopen = () => {}; this.onclose = () => {}; this.onerror = () => {}; this.heard = 0; }
  // A closed tab does not always say goodbye, so both sides send a small heartbeat.
  beat(c) { this.heard = Date.now(); clearInterval(this.pulse); this.pulse = setInterval(() => { if (this.c !== c) return clearInterval(this.pulse); this.send({ t: 'hb' }); if (Date.now() - this.heard > 12000) { clearInterval(this.pulse); c.close(); if (this.c === c) { this.c = null; this.onclose(); } } }, 1000); }
  send(m) { if (this.c?.open) this.c.send(m); }
  wire(c) { this.c = c; c.on('open', () => { this.beat(c); this.onopen(); }); c.on('data', (m) => { this.heard = Date.now(); if (m.t !== 'hb') this.onmsg(m); }); c.on('close', () => { if (this.c === c) { this.c = null; this.onclose(); } }); c.on('iceStateChanged', (s) => { if (s === 'failed' || s === 'closed') c.close(); }); }
  fail(e) { this.onerror(WHY[e.type] || 'The connection failed. Please try again.'); }
  host(oncode, n = 0) { const code = Array.from(crypto.getRandomValues(new Uint8Array(5)), (v) => ABC[v % ABC.length]).join(''); this.p = new Peer(PREFIX + code, options()); this.p.on('open', () => oncode(code)); this.p.on('connection', (c) => { if (this.c) { c.on('open', () => { c.send({ t: 'full' }); setTimeout(() => c.close(), 300); }); return; } this.wire(c); }); this.p.on('error', (e) => { if (e.type === 'unavailable-id' && n < 4) { this.p.destroy(); this.host(oncode, n + 1); } else this.fail(e); }); this.p.on('disconnected', () => { if (!this.p.destroyed) this.p.reconnect(); }); }
  join(code) { this.p = new Peer(options()); this.p.on('open', () => this.wire(this.p.connect(PREFIX + code.trim().toUpperCase(), { reliable: true }))); this.p.on('error', (e) => this.fail(e)); }
  close() { const p = this.p; this.onclose = () => {}; this.c = null; p?.destroy(); }
}
