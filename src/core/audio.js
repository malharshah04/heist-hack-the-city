// All sound is made by the browser: no audio files.
import { save } from './save.js';
let ctx, master, music, noiseBuf, mode = 'off', beat = 0, timer;
export function startAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new AudioContext(); } catch { return; }
  master = ctx.createGain(); music = ctx.createGain(); master.connect(ctx.destination); music.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  levels(); timer = setInterval(play, 230);
}
export function levels() { if (!ctx) return; master.gain.value = save.settings.volume * 0.5; music.gain.value = save.settings.music * save.settings.volume * 0.28; }
const tone = (f, t, len, type = 'sine', vol = 0.3, to = master, slide = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, f + slide), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + 0.05); };
const hiss = (t, len, freq, vol = 0.3, q = 1) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + len); };
const FX = {
  step: (t) => hiss(t, 0.09, 240 + Math.random() * 120, 0.16), run: (t) => hiss(t, 0.1, 380, 0.3), click: (t) => tone(620, t, 0.05, 'square', 0.06), key: (t) => hiss(t, 0.03, 2600 + Math.random() * 900, 0.1, 3), good: (t) => [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.07, 0.22, 'triangle', 0.22)), bad: (t) => { tone(190, t, 0.16, 'square', 0.1); tone(140, t + 0.12, 0.2, 'square', 0.1); },
  paper: (t) => { hiss(t, 0.16, 3200, 0.16); hiss(t + 0.1, 0.12, 2400, 0.1); }, pick: (t) => tone(880, t, 0.12, 'triangle', 0.22, master, 420), steal: (t) => [392, 523, 659, 1046].forEach((f, i) => tone(f, t + i * 0.09, 0.35, 'triangle', 0.25)), door: (t) => { hiss(t, 0.5, 320, 0.3); tone(90, t, 0.4, 'sine', 0.3, master, -40); }, alarm: (t) => { for (let i = 0; i < 6; i++) tone(i % 2 ? 620 : 830, t + i * 0.22, 0.22, 'sawtooth', 0.12); },
  spotted: (t) => { tone(220, t, 0.5, 'sawtooth', 0.22, master, 260); hiss(t, 0.3, 900, 0.2); }, caught: (t) => [330, 262, 196].forEach((f, i) => tone(f, t + i * 0.16, 0.34, 'sawtooth', 0.15)), coin: (t) => [0, 0.5, 0.64].forEach((d, i) => tone(2100 + i * 200, t + d, 0.16, 'sine', 0.14)), phone: (t) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 7; j++) tone(j % 2 ? 980 : 780, t + i * 0.9 + j * 0.055, 0.06, 'square', 0.07); }, ping: (t) => { tone(1180, t, 0.16, 'sine', 0.2); tone(1570, t + 0.09, 0.2, 'sine', 0.18); },
  msg: (t) => tone(740, t, 0.1, 'sine', 0.13, master, 200), bark: (t) => { tone(300, t, 0.12, 'sawtooth', 0.22, master, -140); tone(280, t + 0.22, 0.13, 'sawtooth', 0.22, master, -140); }, lights: (t) => { hiss(t, 0.06, 900, 0.3); tone(110, t, 0.7, 'sine', 0.2, master, -70); }, pin: (t) => tone(1400, t, 0.05, 'sine', 0.16), crash: (t) => { hiss(t, 0.45, 500, 0.5); tone(70, t, 0.3, 'square', 0.25); }, turn: (t) => { hiss(t, 0.08, 1500, 0.24); tone(260, t + 0.08, 0.14, 'triangle', 0.24); },
};
export function sfx(n) { if (ctx && ctx.state === 'running' && FX[n]) FX[n](ctx.currentTime + 0.001); }
export const setMusic = (m) => { mode = m; };
const BASS = [41.2, 41.2, 49, 36.7], LEAD = [329.6, 392, 440, 493.9, 587.3];
function play() {
  if (!ctx || ctx.state !== 'running' || mode === 'off' || document.hidden) return;
  const t = ctx.currentTime + 0.02, bar = Math.floor(beat / 16) % 4, k = beat % 16; beat++;
  if (mode === 'chase') { tone(BASS[bar] * 2, t, 0.16, 'sawtooth', 0.5, music); if (k % 4 === 0) tone(60, t, 0.15, 'sine', 1, music, -25); if (k % 4 === 2) tone(LEAD[(k + bar) % 5] * 1.06, t, 0.1, 'square', 0.16, music); return; }
  if ([0, 3, 6, 10].includes(k)) tone(BASS[bar] * 2, t, 0.34, 'triangle', 0.75, music);
  if (k % 8 === 0) for (const m of [4, 4.76, 6]) tone(BASS[bar] * m, t, 2, 'sine', 0.12, music);
  if (mode === 'menu' ? k % 3 === 0 : k === 5 || k === 13) tone(LEAD[(beat * 7 + bar) % 5] * (mode === 'menu' ? 1 : 0.5), t, 0.5, 'triangle', 0.18, music);
}
/* ---- reading aloud ---- */
export function speak(text, lang, who) {
  if (!save.settings.voice || !('speechSynthesis' in window)) return;
  const code = lang === 'hi' ? 'hi' : 'en', list = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith(code)); if (!list.length) return;
  speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = lang === 'hi' ? 'hi-IN' : 'en-US'; u.voice = list[({ magpie: 1, kit: 2 }[who] || 0) % list.length]; u.volume = save.settings.volume; u.rate = who === 'magpie' ? 0.88 : 1.02; u.pitch = { magpie: 0.55, kit: 1.25, guard: 0.8 }[who] || 1; speechSynthesis.speak(u);
}
export const hush = () => { try { speechSynthesis.cancel(); } catch { /* no voice here */ } };
