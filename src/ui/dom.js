import { save } from '../core/save.js';
import { speak } from '../core/audio.js';
export function h(tag, props = {}, ...kids) {
  const [head, ...cls] = tag.split('.'), [name, id] = head.split('#'), e = document.createElement(name || 'div'); if (id) e.id = id; if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) { if (v === undefined || v === null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else if (k === 'class') e.className += ' ' + v; else if (k === 'style' && typeof v === 'object') for (const [a, b] of Object.entries(v)) a.startsWith('--') ? e.style.setProperty(a, b) : (e.style[a] = b); else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
  for (const c of kids.flat(9)) if (c !== null && c !== undefined && c !== false) e.append(c.nodeType ? c : String(c));
  // Some preview windows block form submission, so Enter and the button call the handler directly.
  if (name === 'form' && props?.onsubmit) { const go = (ev) => { ev.preventDefault(); props.onsubmit(ev); }; e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing && ev.target.tagName === 'INPUT') go(ev); }, true); e.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b && b.type === 'submit') go(ev); }); }
  return e;
}
export const $ = (s, r = document) => r.querySelector(s);
export const clock = (t) => { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
export const tr = (x) => (x && typeof x === 'object' ? x[save.settings.lang] || x.en : x || '');
const SAY_HI = { 'Hey! You! Stop right there!': 'अरे! तुम! वहीं रुको!', 'Where did they go?': 'कहाँ गया?', 'Must have been nothing.': 'शायद कुछ नहीं था।', 'Hm? What was that?': 'हम्म? यह क्या था?', 'Who is calling at this hour?': 'इस वक्त कौन फोन कर रहा है?', 'That camera just went dark.': 'वह कैमरा अभी बंद हो गया।', 'Woof! Grrr...': 'भौं! गुर्रर...' };
export const guardLine = (t) => ({ en: t, hi: SAY_HI[t] || t });
// One subtitle line for the whole game. The words light up as they are read.
let node, until = 0, words = [], started = 0, per = 0.3;
export const subs = {
  mount(root) { node = h('div.subs', { 'aria-live': 'polite' }); root.append(node); },
  show(text, who = '', { voice, hold = 0, say = true } = {}) { const t = tr(text); if (!t) return 0; words = t.split(' ').map((w) => h('span', {}, w + ' ')); per = save.settings.lang === 'hi' ? 0.42 : 0.33; const len = Math.max(2.2, words.length * per + 1.2, hold); started = performance.now(); until = started + len * 1000; node.replaceChildren(h('p', { lang: save.settings.lang }, who && h('b', {}, who + ': '), words)); node.classList.toggle('on', save.settings.subs); if (say) speak(t, save.settings.lang, voice); return len; },
  clear() { until = 0; node?.classList.remove('on'); },
  tick() { const n = performance.now(); if (!until) return; if (n > until) return this.clear(); const k = (n - started) / 1000 / per; words.forEach((w, i) => w.classList.toggle('read', i <= k)); },
};
let tray;
export const toast = Object.assign((text, c = '') => { const e = h('div.toast', { class: c, role: 'status' }, text); tray.append(e); while (tray.children.length > 4) tray.firstChild.remove(); setTimeout(() => e.classList.add('out'), 3400); setTimeout(() => e.remove(), 3900); }, { mount(r) { tray = h('div.toasts'); r.append(tray); } });
export const stars = (n, max = 3) => h('span.stars', { 'aria-label': `${n} of ${max} stars` }, Array.from({ length: max }, (_, i) => h('i', { class: i < n ? 'on' : '' }, '\u2605')));
// A panel over the game. Returns a close function.
export function modal(content, { cls = '', onclose, closable = true } = {}) { const back = h('div.modal', { class: cls }); const close = () => { back.remove(); removeEventListener('keydown', key, true); onclose?.(); }; const key = (e) => { if (e.key === 'Escape' && closable && back === [...document.querySelectorAll('.modal')].pop()) { e.stopPropagation(); e.preventDefault(); close(); } }; const c = typeof content === 'function' ? content(close) : content; back.append(h('div.sheet', { role: 'dialog', 'aria-modal': 'true' }, closable && h('button.x', { onclick: close, 'aria-label': 'Close' }, '\u00d7'), c)); document.querySelector('#ui').append(back); addEventListener('keydown', key, true); setTimeout(() => (back.querySelector('[autofocus]') || back.querySelector('button:not(.x), input'))?.focus({ preventScroll: true }), 30); return close; }
