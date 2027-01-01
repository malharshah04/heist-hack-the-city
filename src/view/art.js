// Every picture in the game is drawn here in code: clue art, floors, walls and signs.
import * as THREE from 'three';
const FONT = 'Barlow, sans-serif', HAND = '"Segoe Print", "Bradley Hand", "Comic Sans MS", cursive', MONO = '"JetBrains Mono", monospace';
export const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const fit = (g, text, max, size, font, weight = '') => { do { g.font = `${weight} ${size}px ${font}`; size -= 2; } while (g.measureText(text).width > max && size > 10); };
const grain = (g, w, h, n, a) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,255,255' : '0,0,0'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
function dogFace(g, x, y, r, coat) {
  g.fillStyle = coat; g.beginPath(); g.ellipse(x, y, r, r * 0.95, 0, 0, 7); g.fill();
  g.fillStyle = '#4b2e1e'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + s * r * 0.95, y - r * 0.1, r * 0.32, r * 0.7, s * 0.35, 0, 7); g.fill(); }
  g.fillStyle = '#f5e3c8'; g.beginPath(); g.ellipse(x, y + r * 0.4, r * 0.5, r * 0.4, 0, 0, 7); g.fill();
  g.fillStyle = '#1a1014'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * 0.36, y - r * 0.12, r * 0.12, 0, 7); g.fill(); } g.beginPath(); g.ellipse(x, y + r * 0.2, r * 0.18, r * 0.13, 0, 0, 7); g.fill();
  g.fillStyle = '#ff7f93'; g.beginPath(); g.ellipse(x, y + r * 0.66, r * 0.14, r * 0.2, 0, 0, 7); g.fill();
}
export function clueArt(a) {
  const W = 640, H = 480, lines = a.lines || [];
  return canvas(W, H, (g) => {
    const text = (font, x, y, step, color, size = 40, align = 'left') => { g.fillStyle = color; g.textAlign = align; lines.forEach((l, i) => { fit(g, l, W - 110, size, font, '600'); g.fillText(l, x, y + i * step); }); };
    if (a.kind === 'dog') {
      g.fillStyle = '#6b4226'; g.fillRect(0, 0, W, H); g.fillStyle = '#a9d8e8'; g.fillRect(34, 34, W - 68, 340); g.fillStyle = '#7fb36a'; g.fillRect(34, 290, W - 68, 84); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(530, 100, 36, 0, 7); g.fill();
      dogFace(g, 310, 225, 105, a.name === 'Brutus' ? '#8a8f9c' : '#d99a56'); g.fillStyle = '#e04a5f'; g.fillRect(225, 322, 170, 18); g.fillStyle = '#ffd25e'; g.beginPath(); g.arc(310, 346, 15, 0, 7); g.fill();
      g.fillStyle = '#e8cf9a'; g.fillRect(170, 396, 300, 62); g.fillStyle = '#3b2413'; g.textAlign = 'center'; fit(g, a.name, 280, 44, HAND); g.fillText(a.name, 320, 442);
    } else if (a.kind === 'label') {
      g.fillStyle = '#b98a58'; g.fillRect(0, 0, W, H); grain(g, W, H, 2600, 0.08); g.strokeStyle = 'rgba(70,40,15,.35)'; g.lineWidth = 3; g.strokeRect(14, 14, W - 28, H - 28); g.fillStyle = '#fffdf4'; g.fillRect(50, 46, W - 100, H - 92); g.fillStyle = '#16213d'; g.fillRect(50, 46, W - 100, 92); g.fillStyle = '#fff'; g.textAlign = 'left'; fit(g, a.head, W - 160, 52, FONT, '700'); g.fillText(a.head, 80, 110);
      text(MONO, 80, 200, 62, '#1b1b22', 34); g.fillStyle = '#1b1b22'; for (let i = 0, x = 400; x < 560; i++) { const w = 2 + ((i * 7) % 6); g.fillRect(x, 392, w, 34); x += w + 4; }
    } else if (a.kind === 'calendar') {
      g.fillStyle = '#fbf7ec'; g.fillRect(0, 0, W, H); g.fillStyle = '#d8434e'; g.fillRect(0, 0, W, 90); g.fillStyle = '#fff'; g.font = `700 54px ${FONT}`; g.textAlign = 'center'; g.fillText('JANUARY', 320, 64); g.font = `500 22px ${FONT}`;
      for (let d = 0; d < 31; d++) { const x = 60 + (d % 7) * 86, y = 128 + Math.floor(d / 7) * 46; g.fillStyle = '#555'; g.fillText(d + 1, x, y); } g.strokeStyle = '#d8434e'; g.lineWidth = 5; g.beginPath(); g.arc(404, 212, 24, 0, 7); g.stroke(); g.beginPath(); g.moveTo(404, 236); g.lineTo(330, 356); g.stroke(); text(HAND, 320, 390, 54, '#1e3a8a', 42, 'center');
    } else if (a.kind === 'note') {
      g.fillStyle = '#f0e3c4'; g.fillRect(0, 0, W, H); grain(g, W, H, 2000, 0.05); g.strokeStyle = 'rgba(0,0,0,.08)'; g.beginPath(); g.moveTo(320, 0); g.lineTo(320, H); g.moveTo(0, 240); g.lineTo(W, 240); g.stroke(); const st = (H - 50) / lines.length; text(HAND, 66, 44, st, '#2b2340', Math.min(32, st * 0.72)); g.fillStyle = 'rgba(30,20,60,.5)'; g.font = '34px serif'; g.fillText('\u2767', 580, 455);
    } else if (a.kind === 'receipt') {
      g.fillStyle = '#3a3f55'; g.fillRect(0, 0, W, H); g.fillStyle = '#fdfdfb'; g.fillRect(140, 0, 360, H); g.fillStyle = '#222'; g.textAlign = 'center'; g.font = `600 34px ${MONO}`; g.fillText('RECEIPT', 320, 70); g.fillText('- - - - - -', 320, 110); lines.forEach((l, i) => { fit(g, l, 320, 24, MONO); g.fillText(l, 320, 170 + i * 48); }); g.fillText('- - - - - -', 320, 340); g.fillText('THANK YOU', 320, 400);
    } else if (a.kind === 'uv') {
      g.fillStyle = '#150a33'; g.fillRect(0, 0, W, H); const r = g.createRadialGradient(320, 240, 20, 320, 240, 340); r.addColorStop(0, '#4a1fb0'); r.addColorStop(1, '#0d0622'); g.fillStyle = r; g.fillRect(0, 0, W, H); g.shadowColor = '#7dffb0'; g.shadowBlur = 26; text(HAND, 320, 170, 92, '#b8ffd2', 66, 'center'); g.shadowBlur = 0;
    } else if (a.kind === 'plaque') {
      const r = g.createLinearGradient(0, 0, W, H); r.addColorStop(0, '#c9963f'); r.addColorStop(0.5, '#f1d287'); r.addColorStop(1, '#a87429'); g.fillStyle = r; g.fillRect(0, 0, W, H); g.strokeStyle = '#6b4714'; g.lineWidth = 8; g.strokeRect(22, 22, W - 44, H - 44); g.fillStyle = '#442a08'; for (const [x, y] of [[46, 46], [594, 46], [46, 434], [594, 434]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); } g.textAlign = 'center'; fit(g, a.head, 500, 58, 'Georgia, serif', '700'); g.fillText(a.head, 320, 140); text('Georgia, serif', 320, 230, 62, '#442a08', 40, 'center');
    } else if (a.kind === 'team') {
      g.fillStyle = '#d9cdb4'; g.fillRect(0, 0, W, H); g.fillStyle = '#8b8373'; g.fillRect(30, 30, W - 60, 300); ['#b99', '#a88', '#c9a98c', '#b38f7a', '#a98'].forEach((c, i) => { const x = 110 + i * 105; g.fillStyle = '#2c3350'; g.fillRect(x - 38, 200, 76, 130); g.fillStyle = c; g.beginPath(); g.arc(x, 165, 36, 0, 7); g.fill(); g.fillStyle = '#1d2238'; g.fillRect(x - 40, 124, 80, 22); }); g.strokeStyle = '#201818'; g.lineWidth = 6; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(282 + Math.random() * 20, 130 + i * 5); g.lineTo(346 + Math.random() * 14, 200 - i * 4); g.stroke(); } text(HAND, 320, 385, 50, '#33291a', 40, 'center');
    } else {
      g.fillStyle = a.kind === 'memo' ? '#fff3a8' : '#fff'; g.fillRect(0, 0, W, H); grain(g, W, H, 900, 0.04); g.fillStyle = '#d8434e'; g.beginPath(); g.arc(320, 30, 15, 0, 7); g.fill(); g.fillStyle = '#26221a'; g.textAlign = 'left'; fit(g, a.head || '', W - 110, 54, FONT, '700'); g.fillText(a.head || '', 54, 112); g.fillRect(54, 130, 220, 5); text(HAND, 54, 205, 66, '#26221a', 42);
    }
  });
}
const cache = {};
export function tex(key, f, rx = 1, ry = 1) { const t = (cache[key] ||= (() => { const k = new THREE.CanvasTexture(f()); k.wrapS = k.wrapT = THREE.RepeatWrapping; k.colorSpace = THREE.SRGBColorSpace; k.anisotropy = 4; return k; })()); if (rx !== 1 || ry !== 1) t.repeat.set(rx, ry); return t; }
const S = 256;
export const FLOORS = {
  tile: () => canvas(S, S, (g) => { g.fillStyle = '#6a6785'; g.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#8d8aa6' : '#a7a4bd'; g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); } grain(g, S, S, 700, 0.06); }),
  concrete: () => canvas(S, S, (g) => { g.fillStyle = '#7d7a86'; g.fillRect(0, 0, S, S); grain(g, S, S, 5000, 0.1); }),
  asphalt: () => canvas(S, S, (g) => { g.fillStyle = '#3e4057'; g.fillRect(0, 0, S, S); grain(g, S, S, 7000, 0.14); g.fillStyle = 'rgba(90,150,190,.14)'; g.beginPath(); g.ellipse(150, 130, 70, 36, 0.4, 0, 7); g.fill(); }),
  wood: () => canvas(S, S, (g) => { g.fillStyle = '#4a2f20'; g.fillRect(0, 0, S, S); for (let j = 0; j < 8; j++) { g.fillStyle = ['#8a5c3d', '#7c5136', '#946544', '#855839'][j % 4]; g.fillRect(0, j * 32, S, 31); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect((j * 97) % S, j * 32, 2, 31); } grain(g, S, S, 900, 0.07); }),
  carpet: () => canvas(S, S, (g) => { g.fillStyle = '#4d5480'; g.fillRect(0, 0, S, S); grain(g, S, S, 9000, 0.1); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 4; i++) g.fillRect(i * 64, 0, 2, S); }),
  marble: () => canvas(S, S, (g) => { g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, S, S); g.fillStyle = '#54506b'; g.fillRect(0, 0, 128, 128); g.fillRect(128, 128, 128, 128); g.strokeStyle = 'rgba(255,255,255,.22)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(Math.random() * S, Math.random() * S); g.bezierCurveTo(Math.random() * S, Math.random() * S, Math.random() * S, Math.random() * S, Math.random() * S, Math.random() * S); g.stroke(); } }),
  grass: () => canvas(S, S, (g) => { g.fillStyle = '#2f5a45'; g.fillRect(0, 0, S, S); for (let i = 0; i < 2600; i++) { g.fillStyle = ['#3c7355', '#264a3a', '#4b8a62'][i % 3]; g.fillRect(Math.random() * S, Math.random() * S, 2, 6); } }),
  vent: () => canvas(S, S, (g) => { g.fillStyle = '#5d6480'; g.fillRect(0, 0, S, S); g.fillStyle = '#3a4060'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 7; k++) g.fillRect(i * 128 + 14, j * 128 + 14 + k * 15, 100, 6); g.strokeStyle = '#7d85a6'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); }),
};
export const WALLS = {
  plain: () => canvas(S, S, (g) => { g.fillStyle = '#b3aecb'; g.fillRect(0, 0, S, S); g.fillStyle = '#6f6a92'; g.fillRect(0, 170, S, 86); g.fillStyle = '#d3cfe4'; g.fillRect(0, 164, S, 7); grain(g, S, S, 1500, 0.05); }),
  brick: () => canvas(S, S, (g) => { g.fillStyle = '#3c2a38'; g.fillRect(0, 0, S, S); for (let j = 0; j < 12; j++) for (let i = -1; i < 5; i++) { g.fillStyle = ['#8a4a4d', '#7c4147', '#975457', '#703b43'][(i * 3 + j * 5 + 20) % 4]; g.fillRect(i * 64 + (j % 2) * 32 + 2, j * 21.33 + 2, 60, 18); } grain(g, S, S, 1500, 0.09); }),
  stone: () => canvas(S, S, (g) => { g.fillStyle = '#6f6b80'; g.fillRect(0, 0, S, S); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { g.fillStyle = ['#a9a3b5', '#9c96aa', '#b5afc0'][(i + j + 3) % 3]; g.fillRect(i * 128 + (j % 2) * 64 + 2, j * 64 + 2, 124, 60); } grain(g, S, S, 1500, 0.07); }),
  panel: () => canvas(S, S, (g) => { g.fillStyle = '#56618a'; g.fillRect(0, 0, S, S); for (let i = 0; i < 4; i++) { g.fillStyle = '#66729f'; g.fillRect(i * 64 + 3, 3, 58, 250); } g.fillStyle = '#4fe0ff'; g.fillRect(0, 120, S, 4); }),
  hedge: () => canvas(S, S, (g) => { g.fillStyle = '#1f4434'; g.fillRect(0, 0, S, S); for (let i = 0; i < 1800; i++) { g.fillStyle = ['#2f6a4b', '#275a40', '#3d8059'][i % 3]; g.beginPath(); g.arc(Math.random() * S, Math.random() * S, 5, 0, 7); g.fill(); } }),
  fence: () => canvas(S, S, (g) => { g.fillStyle = '#343a58'; g.fillRect(0, 0, S, S); g.strokeStyle = '#77809f'; g.lineWidth = 3; for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + S, S); g.moveTo(i * 32 + S, 0); g.lineTo(i * 32, S); g.stroke(); } }),
  front: () => canvas(S, S, (g) => { g.fillStyle = '#3b3556'; g.fillRect(0, 0, S, S); const r = g.createLinearGradient(0, 30, 0, 180); r.addColorStop(0, '#2a3f7a'); r.addColorStop(1, '#b0457a'); g.fillStyle = r; g.fillRect(10, 40, 108, 130); g.fillRect(138, 40, 108, 130); g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(20, 170); g.lineTo(70, 40); g.lineTo(96, 40); g.lineTo(46, 170); g.fill(); }),
  windows: () => canvas(S, S, (g) => { g.fillStyle = '#171a33'; g.fillRect(0, 0, S, S); for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) if (Math.random() > 0.52) { g.fillStyle = ['#ffcf7a', '#ffe7b0', '#7fd8ff', '#ff9fb5'][Math.floor(Math.random() * 4)]; g.globalAlpha = 0.5 + Math.random() * 0.5; g.fillRect(i * 32 + 8, j * 21 + 5, 14, 11); } g.globalAlpha = 1; }),
};
export const sign = (text, color, w = 512, h = 128, font = 'Bungee') => { const t = new THREE.CanvasTexture(canvas(w, h, (g) => { g.textAlign = 'center'; g.textBaseline = 'middle'; fit(g, text, w - 50, h * 0.6, font); g.shadowColor = color; g.shadowBlur = 24; g.fillStyle = color; g.fillText(text, w / 2, h / 2); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.3)'; g.fillText(text, w / 2, h / 2); })); t.colorSpace = THREE.SRGBColorSpace; return t; };
export const painting = () => canvas(512, 384, (g, w, h) => { const r = g.createLinearGradient(0, 0, 0, h); r.addColorStop(0, '#1c1550'); r.addColorStop(0.6, '#e0567c'); r.addColorStop(1, '#ffb45e'); g.fillStyle = r; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = i * 21 - 10, k = 90 + ((i * 53) % 170); g.fillStyle = `hsla(${180 + ((i * 17) % 90)},70%,${45 + (i % 4) * 8}%,.55)`; g.beginPath(); g.moveTo(x, h); g.lineTo(x + 4, h - k); g.lineTo(x + 18, h - k - 24); g.lineTo(x + 34, h - k + 6); g.lineTo(x + 32, h); g.fill(); } g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(390, 92, 34, 0, 7); g.fill(); });
