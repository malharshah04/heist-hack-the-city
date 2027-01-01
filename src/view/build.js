// Turns floor-plan data into 3D meshes. Shared by the levels, the safehouse and the films.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { tex, FLOORS, WALLS, clueArt, sign, painting } from './art.js';

const M = {};
export const mat = (color, o = {}) => (M[color + JSON.stringify(o)] ||= new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.05, flatShading: true, ...o }));
export const glow = (color, k = 1.6) => mat('#111118', { emissive: color, emissiveIntensity: k });
// A box whose texture is measured in metres, so bricks are the same size everywhere.
export function worldBox(x0, y0, z0, x1, y1, z1, unit = 2) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = new THREE.BoxGeometry(w, h, d), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, X / unit, Z / unit); else if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, Z / unit, Y / 3); else uv.setXY(i, X / unit, Y / 3); }
  return g;
}
export class Bag {
  constructor() { this.m = new Map(); }
  add(g, m) { const k = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(k.attributes)) if (!['position', 'normal', 'uv'].includes(n)) k.deleteAttribute(n); (this.m.get(m) || this.m.set(m, []).get(m)).push(k); return this; }
  box(m, x, y, z, w, h, d, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y, z); return this.add(g, m); }
  cyl(m, x, y, z, r, h, r2 = r, n = 10) { const g = new THREE.CylinderGeometry(r2, r, h, n); g.translate(x, y, z); return this.add(g, m); }
  ball(m, x, y, z, r, sy = 1) { const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1, sy, 1); g.translate(x, y, z); return this.add(g, m); }
  build(shadow = true) { const o = new THREE.Group(); for (const [m, l] of this.m) { const k = new THREE.Mesh(mergeGeometries(l), m); k.castShadow = shadow && !m.transparent; k.receiveShadow = true; o.add(k); } return o; }
}
const GOODS = ['#ff6b6b', '#ffd25e', '#5ad1b5', '#6aa8ff', '#f59ad0', '#ff9f5a', '#c5e86c', '#fff1d6'];
const hash = (x, z, i) => { const v = Math.sin(x * 12.9 + z * 78.2 + i * 37.7) * 43758.5; return v - Math.floor(v); };

const MAKE = {
  shelf(b, k, w, d, h, x, z) { const wood = mat('#4b4468'); b.box(wood, x, 0.05, z, w, 0.1, d); const back = mat('#373152'); w > d ? b.box(back, x, h / 2, z, w, h, 0.05) : b.box(back, x, h / 2, z, 0.05, h, d); for (const s of [-1, 1]) w > d ? b.box(wood, x + (s * (w - 0.05)) / 2, h / 2, z, 0.05, h, d) : b.box(wood, x, h / 2, z + (s * (d - 0.05)) / 2, w, h, 0.05); const L = Math.max(w, d), D = Math.min(w, d); for (let y = 0.1, r = 0; y < h - 0.2; y += 0.48, r++) { b.box(wood, x, y + 0.02, z, w, 0.04, d); for (const s of [-1, 1]) for (let t = -L / 2 + 0.14; t < L / 2 - 0.1; t += 0.21) { const q = hash(x + t, z + s, r); if (q < 0.18) continue; const gh = 0.16 + q * 0.2, off = s * D * 0.25, m = mat(GOODS[Math.floor(hash(z, x + Math.round(t / 0.63), r + s) * 8)]); w > d ? b.box(m, x + t, y + 0.04 + gh / 2, z + off, 0.15, gh, D * 0.36) : b.box(m, x + off, y + 0.04 + gh / 2, z + t, D * 0.36, gh, 0.15); } } },
  fridge(b, k, w, d, h, x, z) { const c = mat('#dfe6f5'); b.box(c, x, h / 2, z, w, h, d); const n = Math.round(Math.max(w, d) / 0.9), side = k.face || 1; for (let i = 0; i < n; i++) { const t = -d / 2 + ((i + 0.5) * d) / n; b.box(glow('#8fe8ff', 0.7), x + side * (w / 2 + 0.005), h * 0.52, z + t, 0.02, h * 0.76, d / n - 0.1); for (let r = 0; r < 4; r++) for (let j = -2; j < 3; j++) b.box(mat(GOODS[(i * 3 + r * 5 + j + 10) % 8]), x + side * (w / 2 + 0.03), 0.48 + r * 0.42, z + t + j * 0.13, 0.03, 0.2, 0.08); } },
  counter(b, k, w, d, h, x, z) { b.box(mat('#5b4a80'), x, h / 2 - 0.03, z, w - 0.06, h - 0.06, d - 0.06); b.box(mat('#e9dcc2'), x, h - 0.03, z, w + 0.06, 0.06, d + 0.06); w > d ? b.box(glow('#ff6f91', 1), x, 0.12, z + d / 2 - 0.01, w - 0.1, 0.03, 0.03) : b.box(glow('#ff6f91', 1), x + w / 2 - 0.01, 0.12, z, 0.03, 0.03, d - 0.1); },
  desk(b, k, w, d, h, x, z) { const t = mat('#8d6a4c'), l = mat('#37334f'); b.box(t, x, h - 0.03, z, w, 0.06, d); b.box(l, x - w / 2 + 0.22, (h - 0.06) / 2, z, 0.42, h - 0.06, d - 0.08); b.box(l, x + w / 2 - 0.05, (h - 0.06) / 2, z, 0.06, h - 0.06, d - 0.08); const sx = x + w * 0.22; b.box(mat('#1a1a28'), sx, h + 0.24, z - d * 0.3, 0.56, 0.34, 0.03); b.box(glow(k.screen || '#4fc7ff', 0.8), sx, h + 0.24, z - d * 0.3 + 0.018, 0.5, 0.28, 0.01); b.box(mat('#1a1a28'), sx, h + 0.04, z - d * 0.3, 0.06, 0.1, 0.06); b.box(mat('#2c2c40'), sx, h + 0.012, z + 0.02, 0.44, 0.02, 0.14); },
  table(b, k, w, d, h, x, z) { b.box(mat('#9a7350'), x, h - 0.03, z, w, 0.06, d); for (const i of [-1, 1]) for (const j of [-1, 1]) b.box(mat('#5f4532'), x + i * (w / 2 - 0.08), h / 2 - 0.03, z + j * (d / 2 - 0.08), 0.07, h - 0.06, 0.07); },
  sofa(b, k, w, d, h, x, z) { const c = mat(k.color || '#c8506b'), e = mat('#e77a8d'), wide = w > d; b.box(c, x, 0.2, z, w, 0.3, d); wide ? b.box(c, x, h / 2, z - d / 2 + 0.1, w, h, 0.2) : b.box(c, x - w / 2 + 0.1, h / 2, z, 0.2, h, d); for (const s of [-1, 1]) wide ? b.box(c, x + s * (w / 2 - 0.1), 0.3, z, 0.2, 0.55, d) : b.box(c, x, 0.3, z + s * (d / 2 - 0.1), w, 0.55, 0.2); wide ? b.box(e, x, 0.4, z + 0.08, w - 0.45, 0.12, d - 0.3) : b.box(e, x + 0.08, 0.4, z, w - 0.3, 0.12, d - 0.45); },
  locker(b, k, w, d, h, x, z) { const c = mat('#3f8f95'), q = mat('#2c686e'); b.box(c, x, h / 2, z, w, h, d); const f = k.open || [0, 1]; for (const s of [-1, 1]) { b.box(q, x, h / 2, z + s * (d / 2 + 0.005), w * 0.9, h * 0.93, 0.02); b.box(q, x + s * (w / 2 + 0.005), h / 2, z, 0.02, h * 0.93, d * 0.9); for (let i = 0; i < 4; i++) { b.box(mat('#16373b'), x, h * 0.8 - i * 0.07, z + s * (d / 2 + 0.016), w * 0.5, 0.025, 0.01); b.box(mat('#16373b'), x + s * (w / 2 + 0.016), h * 0.8 - i * 0.07, z, 0.01, 0.025, d * 0.5); } } },
  booth(b, k, w, d, h, x, z) { b.box(mat('#e0567c'), x, h / 2, z, w, h, d); b.box(mat('#3b1d3a'), x - w / 2 - 0.01, h * 0.48, z, 0.02, h * 0.8, d * 0.6); b.box(glow('#ffd25e', 1.3), x - w / 2 - 0.02, h - 0.14, z, 0.03, 0.16, d * 0.8); },
  sarcophagus(b, k, w, d, h, x, z) { b.box(mat('#c9a44c'), x, h / 2, z, w, h, d); for (let i = 0; i < 5; i++) b.box(mat(i % 2 ? '#2e6db0' : '#d8c690'), x, 0.25 + i * 0.3, z, w + 0.03, 0.09, d + 0.03); b.ball(mat('#e6c566'), x, h - 0.1, z, 0.34); },
  crates(b, k, w, d, h, x, z) { const c = mat('#b98a58'), e = mat('#8c6238'); const n = Math.max(1, Math.round(w / 0.6)), m = Math.max(1, Math.round(d / 0.6)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = h * (0.55 + 0.45 * hash(x + i, z + j, 1)); b.box(c, x - w / 2 + ((i + 0.5) * w) / n, q / 2, z - d / 2 + ((j + 0.5) * d) / m, w / n - 0.03, q, d / m - 0.03); b.box(e, x - w / 2 + ((i + 0.5) * w) / n, q + 0.004, z - d / 2 + ((j + 0.5) * d) / m, 0.07, 0.01, d / m - 0.03); } },
  dumpster(b, k, w, d, h, x, z) { b.box(mat('#2f7d5c'), x, h * 0.45, z, w, h * 0.8, d); b.box(mat('#24332f'), x, h * 0.9, z, w + 0.08, 0.1, d + 0.08); b.box(mat('#e9dcc2'), x, h * 0.5, z - d / 2 - 0.01, 0.7, 0.3, 0.02); },
  cooler(b, k, w, d, h, x, z) { b.box(mat('#e6ebf5'), x, 0.45, z, w, 0.9, d); b.cyl(mat('#7fc8ff', { transparent: true, opacity: 0.6 }), x, 1.07, z, 0.15, 0.36); },
  plant(b, k, w, d, h, x, z) { b.cyl(mat('#d97757'), x, 0.2, z, w * 0.34, 0.4, w * 0.45); for (let i = 0; i < 6; i++) b.ball(mat(i % 2 ? '#3f9f6b' : '#57bd7c'), x + Math.cos(i * 2.1) * w * 0.3, 0.55 + (i * (h - 0.6)) / 6, z + Math.sin(i * 2.1) * d * 0.3, w * 0.34); },
  cabinet(b, k, w, d, h, x, z) { b.box(mat('#8690ad'), x, h / 2, z, w, h, d); const wide = w > d, n = Math.max(1, Math.round(Math.max(w, d) / 0.5)); for (let i = 0; i < n; i++) for (let y = 0.2; y < h - 0.1; y += 0.36) for (const s of [-1, 1]) wide ? b.box(mat('#6f7894'), x - w / 2 + ((i + 0.5) * w) / n, y + 0.06, z + s * (d / 2 + 0.005), w / n - 0.05, 0.3, 0.01) : b.box(mat('#6f7894'), x + s * (w / 2 + 0.005), y + 0.06, z - d / 2 + ((i + 0.5) * d) / n, 0.01, 0.3, d / n - 0.05); },
  partition(b, k, w, d, h, x, z) { b.box(mat('#5f6fb0'), x, h / 2, z, w, h, d); },
  bench(b, k, w, d, h, x, z) { b.box(mat('#a57a4e'), x, h - 0.04, z, w, 0.08, d); for (const s of [-1, 1]) b.box(mat('#3a3650'), x + s * (w / 2 - 0.2), (h - 0.08) / 2, z, 0.1, h - 0.08, d - 0.08); },
  statue(b, k, w, d, h, x, z) { const c = mat('#e7e1d4'); b.box(mat('#bdb5a6'), x, 0.35, z, w, 0.7, d); b.cyl(c, x, 1.15, z, 0.24, 0.9, 0.3, 8); b.box(c, x - 0.3, 1.35, z, 0.13, 0.6, 0.15); b.box(c, x + 0.32, 1.5, z + 0.12, 0.13, 0.5, 0.15); b.ball(c, x, 1.84, z, 0.2, 1.2); b.cyl(mat('#d9b04c'), x, 1.97, z, 0.2, 0.05, 0.22); },
  display(b, k, w, d, h, x, z) { b.box(mat('#3b3350'), x, 0.45, z, w, 0.9, d); b.box(mat('#d9b04c'), x, 0.92, z, w + 0.04, 0.05, d + 0.04); b.box(mat('#a9dcff', { transparent: true, opacity: 0.16, roughness: 0.1 }), x, 1.22, z, w - 0.06, 0.55, d - 0.06); b.ball(mat(GOODS[Math.floor(hash(x, z, 3) * 8)], { metalness: 0.4, roughness: 0.3 }), x + 0.2, 1.05, z, 0.1); },
  rack(b, k, w, d, h, x, z) { b.box(mat('#1d2136'), x, h / 2, z, w, h, d); const wide = w > d, L = Math.max(w, d); for (let y = 0.15; y < h - 0.1; y += 0.16) for (let t = -L / 2 + 0.15; t < L / 2 - 0.1; t += 0.3) { const q = hash(x + t, z, y * 9); const m = q > 0.72 ? glow('#5cffb0', 1.8) : q > 0.6 ? glow('#4fb4ff', 2) : q > 0.55 ? glow('#ffb45e', 2) : mat('#2c3250'); for (const s of [-1, 1]) wide ? b.box(m, x + t, y, z + s * (d / 2 + 0.006), 0.05, 0.03, 0.01) : b.box(m, x + s * (w / 2 + 0.006), y, z + t, 0.01, 0.03, 0.05); } },
  generator(b, k, w, d, h, x, z) { b.box(mat('#d9a13c'), x, h / 2, z, w, h, d); for (let i = 0; i < 6; i++) b.box(mat('#3a3020'), x + w / 2 + 0.01, 0.4 + i * 0.18, z, 0.02, 0.08, d * 0.7); },
  pillar(b, k, w, d, h, x, z) { b.box(mat('#d9cfbd'), x, h / 2, z, w * 0.8, h, d * 0.8); b.box(mat('#c9a44c'), x, 0.12, z, w, 0.24, d); b.box(mat('#c9a44c'), x, h - 0.12, z, w, 0.24, d); },
  deposit(b, k, w, d, h, x, z) { b.box(mat('#8a7a4a', { metalness: 0.5, roughness: 0.4 }), x, h / 2, z, w, h, d); const wide = w > d, L = Math.max(w, d); for (let y = 0.2; y < h - 0.1; y += 0.3) for (let t = -L / 2 + 0.25; t < L / 2 - 0.1; t += 0.45) wide ? b.box(mat('#e0c069', { metalness: 0.6, roughness: 0.35 }), x + t, y, z + d / 2 + 0.01, 0.4, 0.25, 0.02) : b.box(mat('#e0c069', { metalness: 0.6, roughness: 0.35 }), x - w / 2 - 0.01, y, z + t, 0.02, 0.25, 0.4); },
  van(b, k, w, d, h, x, z) { const c = mat('#e7e9f2'), q = mat('#20233a'); b.box(c, x + w * 0.08, 1.15, z, w * 0.82, 1.5, d); b.box(c, x - w * 0.42, 0.8, z, w * 0.18, 0.8, d); b.box(q, x - w * 0.34, 1.5, z, 0.06, 0.55, d * 0.86, 0); b.box(mat('#ff6b5e'), x + w * 0.08, 0.95, z, w * 0.83, 0.16, d + 0.02); for (const i of [-0.3, 0.32]) for (const s of [-1, 1]) { const g = new THREE.CylinderGeometry(0.36, 0.36, 0.22, 14); g.rotateX(Math.PI / 2); g.translate(x + i * w, 0.36, z + s * (d / 2 - 0.08)); b.add(g, q); } for (const s of [-1, 1]) b.box(glow('#fff2c0', 2), x - w / 2 - 0.02, 0.8, z + s * d * 0.33, 0.04, 0.16, 0.26); },
  // Safehouse pieces
  tv(b, k, w, d, h, x, z) { b.box(mat('#5f4532'), x, 0.3, z, w, 0.6, d); b.box(mat('#17172a'), x, 1.25, z - 0.1, w * 0.86, 1.1, 0.1); },
  arcade(b, k, w, d, h, x, z) { b.box(mat('#5b2fb0'), x, 0.95, z, w, 1.9, d); b.box(glow('#ffd25e', 1.4), x - w / 2 - 0.01, 1.3, z, 0.02, 0.5, d * 0.8); b.box(glow('#ff6f91', 1.6), x - w / 2 - 0.01, 1.76, z, 0.03, 0.2, d * 0.9); },
  fish(b, k, w, d, h, x, z) { b.box(mat('#4b3a6a'), x, 0.35, z, w, 0.7, d); b.box(mat('#4fc7ff', { transparent: true, opacity: 0.35, emissive: '#1c79b8', emissiveIntensity: 0.9 }), x, 1, z, w, 0.6, d); [['#ff9f5a', -0.3], ['#ffd25e', 0.1], ['#ff6f91', 0.35]].forEach(([c, t], i) => b.ball(mat(c, { emissive: c, emissiveIntensity: 0.4 }), x, 0.9 + i * 0.1, z + t * d, 0.06)); },
  rug(b, k, w, d, h, x, z) { b.box(mat('#b0457a'), x, 0.012, z, w, 0.02, d); b.box(mat('#ffb45e'), x, 0.016, z, w - 0.4, 0.02, d - 0.4); b.box(mat('#3a2a6a'), x, 0.02, z, w - 0.7, 0.02, d - 0.7); },
  trophy(b, k, w, d, h, x, z) { b.box(mat('#3b3350'), x, h / 2, z, w, h, d); b.box(mat('#d9b04c'), x, h, z, w + 0.05, 0.05, d + 0.05); },
};
export function furniture(b, k) { (MAKE[k.kind] || MAKE.counter)(b, k, k.x1 - k.x0, k.z1 - k.z0, k.y1 - k.y0, (k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2); }

/* ---- people ---- */
const LOOK = { guard: ['#2f4a8f', '#1d2c57', '#e0a984'], sleepy: ['#6f86c9', '#3c4a78', '#c98f6b'], chief: ['#7d2436', '#2a1420', '#b9825f'], thief: ['#2b2740', '#1c1a2c', '#e3b18c'], kit: ['#2fa08f', '#2c3a5e', '#a8714f'], ash: ['#c8506b', '#26243a', '#e3b18c'], magpie: ['#15151f', '#0d0d15', '#c9a08a'] };
export function person(kind) {
  const [top, legs, skin] = LOOK[kind] || LOOK.guard, o = new THREE.Group(), body = new Bag();
  body.box(mat(top), 0, 1.12, 0, 0.46, 0.6, 0.26); body.box(mat(legs), 0, 0.84, 0, 0.42, 0.14, 0.25); body.ball(mat(skin), 0, 1.6, 0, 0.16, 1.15); body.box(mat('#16141f'), -0.06, 1.63, -0.15, 0.035, 0.035, 0.02); body.box(mat('#16141f'), 0.06, 1.63, -0.15, 0.035, 0.035, 0.02);
  if (['guard', 'sleepy', 'chief'].includes(kind)) { body.cyl(mat(legs), 0, 1.74, 0, 0.18, 0.09, 0.2, 10); body.box(mat(legs), 0, 1.7, -0.19, 0.24, 0.025, 0.14); body.box(glow('#ffd25e', 0.5), -0.12, 1.24, -0.135, 0.07, 0.09, 0.01); } else if (kind === 'magpie') { body.cyl(mat('#0d0d15'), 0, 1.74, 0, 0.26, 0.03, 0.26, 12); body.cyl(mat('#0d0d15'), 0, 1.82, 0, 0.16, 0.16, 0.15, 10); } else { body.ball(mat(kind === 'kit' ? '#201828' : '#46283c'), 0, 1.69, 0.03, 0.17, 0.75); if (kind === 'thief') body.box(mat('#111'), 0, 1.63, -0.12, 0.3, 0.07, 0.08); }
  o.add(body.build());
  const limb = (m, x, y, w, h, hand) => { const k = new THREE.Group(); k.position.set(x, y, 0); const b = new Bag().box(m, 0, -h / 2, 0, w, h, w); b.box(hand, 0, -h + 0.02, hand === mat(skin) ? 0 : -0.03, w * 1.05, 0.1, hand === mat(skin) ? w : 0.26); k.add(b.build()); o.add(k); return k; };
  o.userData = { legL: limb(mat(legs), -0.11, 0.8, 0.16, 0.8, mat('#0f0e18')), legR: limb(mat(legs), 0.11, 0.8, 0.16, 0.8, mat('#0f0e18')), armL: limb(mat(top), -0.3, 1.38, 0.13, 0.58, mat(skin)), armR: limb(mat(top), 0.3, 1.38, 0.13, 0.58, mat(skin)), t: 0 };
  return o;
}
export function dog() {
  const o = new THREE.Group(), b = new Bag(), c = mat('#8a8f9c'), q = mat('#555b6c');
  b.box(c, 0, 0.5, 0.05, 0.28, 0.3, 0.75); b.box(c, 0, 0.74, -0.42, 0.24, 0.24, 0.26); b.box(q, 0, 0.68, -0.62, 0.13, 0.12, 0.2); b.box(q, -0.1, 0.92, -0.38, 0.07, 0.15, 0.07); b.box(q, 0.1, 0.92, -0.38, 0.07, 0.15, 0.07); b.box(mat('#e04a5f'), 0, 0.6, -0.28, 0.27, 0.07, 0.1); b.box(q, 0, 0.7, 0.5, 0.06, 0.3, 0.06); o.add(b.build());
  const leg = (x, z) => { const k = new THREE.Group(); k.position.set(x, 0.38, z); k.add(new Bag().box(q, 0, -0.19, 0, 0.09, 0.38, 0.09).build()); o.add(k); return k; };
  o.userData = { dog: true, legL: leg(-0.1, -0.25), legR: leg(0.1, -0.25), armL: leg(-0.1, 0.35), armR: leg(0.1, 0.35), t: 0 }; return o;
}
export function walk(o, dt, speed) { const u = o.userData; u.t += dt * speed * 4.2; const k = speed > 0.05 ? Math.min(0.75, 0.25 + speed * 0.2) : 0, a = Math.sin(u.t) * k; u.legL.rotation.x += (a - u.legL.rotation.x) * 0.4; u.legR.rotation.x += (-a - u.legR.rotation.x) * 0.4; if (!u.pose) { u.armL.rotation.x += (-a * 0.8 - u.armL.rotation.x) * 0.4; u.armR.rotation.x += (a * 0.8 - u.armR.rotation.x) * 0.4; } }

/* ---- small things you can touch ---- */
export function prop(t) {
  const b = new Bag(), gold = mat('#ffcf4a', { metalness: 0.65, roughness: 0.3, emissive: '#6b4500', emissiveIntensity: 0.5 });
  switch (t.type === 'item' ? t.item : t.type === 'loot' ? t.model : t.type) {
    case 'brass': b.cyl(gold, 0, 0.02, 0, 0.05, 0.02); b.box(gold, 0.1, 0.02, 0, 0.14, 0.018, 0.025); b.box(gold, 0.15, 0.02, 0.025, 0.02, 0.018, 0.04); break;
    case 'coins': for (const [x, z, y] of [[0, 0, 0], [0.06, 0.03, 0], [0.02, 0.01, 0.02]]) b.cyl(gold, x, y + 0.01, z, 0.04, 0.016); break;
    case 'badge': b.box(mat('#f4f6ff'), 0, 0.01, 0, 0.14, 0.012, 0.2); b.box(glow('#45d6c0', 1), 0, 0.02, -0.05, 0.1, 0.008, 0.06); break;
    case 'uniform': b.box(mat('#3e7fb8'), 0, 0.05, 0, 0.42, 0.1, 0.32); b.box(mat('#ffd25e'), 0, 0.105, 0, 0.42, 0.01, 0.06); break;
    case 'treat': b.box(mat('#d99a56'), 0, 0.025, 0, 0.14, 0.04, 0.05); for (const s of [-1, 1]) for (const q of [-1, 1]) b.ball(mat('#d99a56'), s * 0.07, 0.025, q * 0.025, 0.035); break;
    case 'tap': b.box(mat('#23233a'), 0, 0.03, 0, 0.2, 0.06, 0.12); b.box(glow('#5cffb0', 2), 0.06, 0.065, 0, 0.02, 0.01, 0.02); b.cyl(mat('#ff9f5a'), -0.14, 0.02, 0, 0.02, 0.03); break;
    case 'keybox': b.box(mat('#8d2f45'), 0, 0, 0, 0.5, 0.6, 0.16); b.box(mat('#b24560'), 0, 0, 0.085, 0.42, 0.52, 0.02); b.cyl(gold, 0.14, 0, 0.1, 0.03, 0.03); break;
    case 'till': b.box(mat('#2b3050'), 0, 0.09, 0, 0.42, 0.18, 0.34); b.box(glow('#5cffb0', 1), 0, 0.22, -0.08, 0.22, 0.08, 0.02); b.box(mat('#8fd18a'), 0, 0.19, 0.08, 0.2, 0.02, 0.1); break;
    case 'cat': b.ball(gold, 0, 0.12, 0, 0.11, 1.1); b.ball(gold, 0, 0.28, 0, 0.085); b.box(gold, -0.05, 0.37, 0, 0.03, 0.05, 0.03); b.box(gold, 0.05, 0.37, 0, 0.03, 0.05, 0.03); b.box(gold, 0.11, 0.28, -0.02, 0.04, 0.14, 0.04); break;
    case 'radio': b.box(mat('#c96a3f'), 0, 0.12, 0, 0.36, 0.22, 0.14); b.box(mat('#2b2230'), -0.08, 0.12, 0.075, 0.14, 0.14, 0.01); b.box(glow('#ffd25e', 1), 0.09, 0.16, 0.075, 0.12, 0.05, 0.01); break;
    case 'wallet': b.box(mat('#7a4a2e'), 0, 0.025, 0, 0.16, 0.04, 0.11); b.box(gold, 0.03, 0.048, 0, 0.03, 0.008, 0.03); break;
    case 'laptop': b.box(mat('#c3c9dc'), 0, 0.015, 0, 0.36, 0.025, 0.25); b.box(mat('#c3c9dc'), 0, 0.13, -0.13, 0.36, 0.23, 0.015); b.box(glow('#4fc7ff', 0.9), 0, 0.13, -0.12, 0.32, 0.19, 0.01); break;
    case 'drawer': b.box(mat('#b0457a'), 0, 0.05, 0, 0.3, 0.1, 0.2); b.cyl(gold, 0, 0.06, 0.105, 0.025, 0.02); break;
    case 'drive': b.box(mat('#39405f'), 0, 0, 0, 0.34, 0.12, 0.3); b.box(glow('#ffd25e', 1.8), 0, 0, 0.155, 0.26, 0.04, 0.01); break;
    case 'file': b.box(mat('#e2b35c'), 0, 0.02, 0, 0.34, 0.035, 0.26); b.box(mat('#fff'), 0.01, 0.04, 0.005, 0.3, 0.01, 0.23); b.box(mat('#d8434e'), 0, 0.048, 0, 0.16, 0.006, 0.05, 0.3); break;
    case 'gold': b.box(gold, 0, 0.04, 0, 0.26, 0.08, 0.12); b.box(gold, 0.02, 0.12, 0.01, 0.26, 0.08, 0.12, 0.2); break;
    case 'keypad': b.box(mat('#23233a'), 0, 0, 0, 0.2, 0.3, 0.05); for (let i = 0; i < 9; i++) b.box(mat('#c3c9dc'), -0.05 + (i % 3) * 0.05, 0.02 - Math.floor(i / 3) * 0.05, 0.03, 0.035, 0.035, 0.01); b.box(glow('#ff6b5e', 2), 0, 0.1, 0.03, 0.13, 0.04, 0.01); break;
    case 'reader': b.box(mat('#23233a'), 0, 0, 0, 0.15, 0.24, 0.05); b.box(glow('#ff9f5a', 2), 0, 0.06, 0.03, 0.09, 0.02, 0.01); break;
    case 'picklock': b.box(mat('#c9a44c'), 0, 0, 0, 0.1, 0.18, 0.05); b.cyl(mat('#111'), 0, 0.02, 0.02, 0.018, 0.03); break;
    case 'sync': b.box(mat('#8d2f45'), 0, 0, 0, 0.22, 0.3, 0.06); { const g = new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12); g.rotateX(Math.PI / 2); g.translate(0, 0.02, 0.04); b.add(g, gold); } b.box(glow('#ffd25e', 2), 0, 0.11, 0.035, 0.1, 0.02, 0.01); break;
    case 'plug': b.box(mat('#e6ebf5'), 0, 0.05, 0, 0.16, 0.1, 0.1); b.box(glow('#4fb4ff', 2), 0, 0.105, 0.02, 0.06, 0.01, 0.03); break;
    case 'painting': { const o = new THREE.Group(), f = new Bag().box(gold, 0, 0, 0, 1.9, 1.45, 0.07).build(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.27), new THREE.MeshStandardMaterial({ map: tex('painting', painting), roughness: 0.5, emissive: '#fff', emissiveMap: tex('painting', painting), emissiveIntensity: 0.25 })); m.position.z = 0.04; o.add(f, m); return o; }
    default: return null;
  }
  return b.build();
}
export function clueMesh(t) {
  const m = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(clueArt(t.art)), roughness: 0.9, side: THREE.DoubleSide }); m.map.colorSpace = THREE.SRGBColorSpace;
  const wall = t.y > 1.15 && !t.flat, big = t.uv || wall, o = new THREE.Mesh(new THREE.PlaneGeometry(big ? 0.64 : 0.36, big ? 0.48 : 0.27), m);
  if (t.uv) { m.transparent = true; m.emissive = new THREE.Color('#9dffc4'); m.emissiveMap = m.map; m.emissiveIntensity = 1.1; m.blending = THREE.AdditiveBlending; m.depthWrite = false; }
  if (!wall && t.art.kind !== 'dog' && t.art.kind !== 'plaque') o.rotation.set(-Math.PI / 2, 0, t.ry || 0); else { o.rotation.y = t.ry || 0; if (!wall) o.position.y = 0.13; }
  const g = new THREE.Group(); g.add(o); g.userData.mat = m; return g;
}

/* ---- rooms ---- */
export function structure(L, { ceiling = true } = {}) {
  const root = new THREE.Group(), b = new Bag();
  const skin = (k) => { const key = k || 'plain'; return (M['w' + key] ||= new THREE.MeshStandardMaterial({ map: tex('w' + key, WALLS[key]), roughness: 0.9, emissive: '#fff', emissiveMap: key === 'front' ? tex('w' + key, WALLS[key]) : null, emissiveIntensity: key === 'front' ? 0.35 : 0 })); };
  for (const w of [...L.walls, ...L.lintels]) b.add(worldBox(w.x0, w.y0, w.z0, w.x1, w.y1, w.z1), skin(w.skin));
  for (const r of L.rooms) { const f = (M['f' + r.floor] ||= new THREE.MeshStandardMaterial({ map: tex('f' + r.floor, FLOORS[r.floor]), roughness: r.floor === 'asphalt' || r.floor === 'marble' ? 0.35 : 0.8, metalness: 0.05 })); b.add(worldBox(r.x0, -0.1, r.z0, r.x1, 0, r.z1, 2), f); if (!r.out && ceiling) b.add(worldBox(r.x0, 3, r.z0, r.x1, 3.1, r.z1), mat('#4a4666', { emissive: '#2a2444', emissiveIntensity: 0.8 })); }
  for (const k of L.boxes) furniture(b, k);
  root.add(b.build()); return root;
}
export function skyline(L, colors = ['#ff5c8a', '#3fd9c0', '#ffb454', '#8fa8ff']) {
  const g = new THREE.Group(), cx = (L.bounds.x0 + L.bounds.x1) / 2, cz = (L.bounds.z0 + L.bounds.z1) / 2, m = new THREE.MeshStandardMaterial({ map: tex('windows', WALLS.windows), emissive: '#fff', emissiveMap: tex('windows', WALLS.windows), emissiveIntensity: 0.75, roughness: 1, fog: false }), b = new Bag();
  for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2, r = 36 + hash(i, 1, 1) * 34, h = 9 + hash(i, 2, 2) * 28, w = 6 + hash(i, 3, 3) * 6, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; const q = worldBox(-w / 2, 0, -w / 2, w / 2, h, w / 2, 9); const uv = q.attributes.uv; for (let n = 0; n < uv.count; n++) uv.setY(n, uv.getY(n) / 3.6); q.rotateY(a); q.translate(x, -0.2, z); b.add(q, m); }
  g.add(b.build(false)); ['OPEN 24H', 'NIGHT MARKET', 'HOTEL', 'NOODLES', 'CINEMA', 'TAXI'].forEach((t, i) => { const a = i * 1.05 + 0.4, s = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshBasicMaterial({ map: sign(t, colors[i % 4]), transparent: true, fog: false, side: THREE.DoubleSide })); s.position.set(cx + Math.cos(a) * 32, 8 + (i % 3) * 3, cz + Math.sin(a) * 32); s.lookAt(cx, 6, cz); g.add(s); });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffe9c0', fog: false })); moon.position.set(cx - 40, 46, cz + 50); g.add(moon); const sky = new THREE.Mesh(new THREE.SphereGeometry(140, 20, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;void main(){vec3 a=vec3(.30,.10,.28),b=vec3(.045,.04,.14);gl_FragColor=vec4(mix(a,b,smoothstep(-.02,.45,h)),1.);\n#include <colorspace_fragment>\n}' })); sky.position.set(cx, 0, cz); g.add(sky); return g;
}
