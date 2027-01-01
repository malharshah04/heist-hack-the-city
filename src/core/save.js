// Settings and progress, kept in this browser only.
const KEY = 'heist-hack-the-city';
export const DEFAULT_KEYS = {
  thief: { forward: 'KeyW', back: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft', crouch: 'KeyC', use: 'KeyE', torch: 'KeyF', uv: 'KeyU', bag: 'Tab', send: 'KeyG', coin: 'KeyX', treat: 'KeyZ', disguise: 'KeyR', ping: 'KeyQ', chat: 'KeyT', hint: 'KeyH', pause: 'KeyP' },
  hacker: { terminal: 'Alt+Digit1', cameras: 'Alt+Digit2', clues: 'Alt+Digit3', web: 'Alt+Digit4', chat: 'Alt+KeyC', ping: 'Alt+KeyM', hint: 'Alt+KeyH', guide: 'Alt+KeyG', lean: 'Alt+KeyB', lights: 'Alt+KeyL', phone: 'Alt+KeyP', pause: 'Escape' },
};
export const KEY_NAMES = {
  thief: { forward: 'Walk forward', back: 'Walk back', left: 'Step left', right: 'Step right', run: 'Run', crouch: 'Crouch', use: 'Use, read, pick up, steal', torch: 'Torch', uv: 'UV light', bag: 'Inventory', send: 'Send a clue to the Hacker', coin: 'Throw a coin', treat: 'Give a dog treat', disguise: 'Put on or take off the disguise', ping: 'Ping a spot', chat: 'Chat', hint: 'Use a hint', pause: 'Pause' },
  hacker: { terminal: 'Terminal tab', cameras: 'Cameras tab', clues: 'Clues tab', web: 'Websites and email tab', chat: 'Chat', ping: 'Ping next to the Thief', hint: 'Use a hint', guide: 'Show or hide the guide', lean: 'Lean back from the laptop', lights: 'Lights off', phone: 'Ring a phone', pause: 'Pause' },
};
const fresh = () => ({
  settings: { name: '', keys: structuredClone(DEFAULT_KEYS), sens: 1, invert: false, fov: 75, volume: 0.8, music: 0.45, voice: true, subs: true, lang: 'en', text: 1, quality: 'medium', safe: false, calm: false, timer: '1', difficulty: 'beginner' },
  stars: {}, best: {}, cash: 0, owned: [], on: {}, trust: 0, trophies: [], secrets: [], commands: [], badges: [], quiz: {}, daily: {}, endings: [], films: [], practice: {},
});
const load = () => { const f = fresh(); try { const d = JSON.parse(localStorage.getItem(KEY)); if (d) { Object.assign(f, d, { settings: { ...f.settings, ...d.settings } }); for (const r of ['thief', 'hacker']) f.settings.keys[r] = { ...DEFAULT_KEYS[r], ...d.settings?.keys?.[r] }; } } catch { /* a private window has nothing saved */ } return f; };
export const save = load();
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* playing still works */ } };
export const wipe = () => { const keep = save.settings; Object.assign(save, fresh(), { settings: keep }); store(); };
export const badge = (id) => { if (save.badges.includes(id)) return false; save.badges.push(id); store(); return true; };
export const unlockedLevel = (n) => import.meta.env.VITE_OPEN === '1' || n <= 1 || !!save.stars[n - 1];
export const comboOf = (e) => (e.altKey && !e.code.startsWith('Alt') ? 'Alt+' : '') + e.code;
export const keyName = (k) => k.replace('Alt+', 'Alt ').replace('Key', '').replace('Digit', '').replace('ShiftLeft', 'Shift').replace('ShiftRight', 'Right Shift').replace('ControlLeft', 'Ctrl').replace('Escape', 'Esc').replace('Arrow', '');
