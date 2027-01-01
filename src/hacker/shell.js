// The Hacker's pretend terminal. Every machine here is made up: nothing leaves the page.
import { caesar, vigenere } from '../data/levels.js';

const ALIAS = {
  ifconfig: 'ipconfig', dir: 'ls', ll: 'ls', type: 'cat', more: 'cat', less: 'cat', read: 'cat', cls: 'clear', ssh: 'connect', telnet: 'connect', login: 'connect', ftp: 'connect', rdp: 'connect', logout: 'exit', quit: 'exit', disconnect: 'exit',
  netdiscover: 'scan', masscan: 'scan', zenmap: 'scan', hydra: 'crack', john: 'crack', hashcat: 'crack', medusa: 'crack', bruteforce: 'crack', firefox: 'browse', chrome: 'browse', start: 'browse', wget: 'curl', tracert: 'traceroute', tasklist: 'ps', top: 'ps', taskkill: 'kill', ver: 'uname', systeminfo: 'uname', dig: 'nslookup', host: 'nslookup', man: 'help', commands: 'help', '?': 'help', unlock: 'open', lock: 'close', shut: 'close', rot: 'caesar', vig: 'vigenere', exploit: 'searchsploit', cve: 'searchsploit', setoolkit: 'phish', gophish: 'phish', email: 'phish', mail: 'phish', learn: 'guide', passwd: 'reset', recover: 'reset', laser: 'lasers', light: 'lights', call: 'phone', ring: 'phone', camera: 'cameras', cams: 'cameras', doors: 'status', ss: 'netstat', firewall: 'block', iptables: 'block', ufw: 'block', turnkey: 'turn', release: 'turn', sqlmap: 'sqlhelp', strings: 'cat', find: 'ls', tree: 'ls',
};
export const HELP = {
  Basics: [['ipconfig', 'Show your IP address. Also: ifconfig, ip a, hostname -I'], ['nmap <network>', 'Find every device on a network. Also: scan, netdiscover, arp -a'], ['ping <device>', 'Check that a device answers'], ['ls and cat <file>', 'List files, then read one. Also: dir, type'], ['help, hint, guide, clear', 'Get help or clean the screen']],
  'Getting in': [['connect <device>', 'Sign in to a device. Also: ssh user@ip, telnet'], ['crack <device> [word]', 'Try many common passwords, or a word with every year'], ['phish', 'Write a fake email to a made-up person'], ['browse <device>', 'Open a website'], ['searchsploit <software>', 'Look up known weaknesses']],
  'Secret codes': [['caesar <number> <file>', 'Move every letter back. caesar all tries them all'], ['vigenere <word> <file>', 'Decode a keyword cipher'], ['base64 <text or file>', 'Decode base64'], ['decode <words>', 'Check a hidden message from the letters']],
  'Helping the Thief': [['status', 'Show doors and cameras'], ['open <door>', 'Open a door you control'], ['loop <camera>', 'Play an old recording for 30 seconds'], ['lights off', 'Darkness for 25 seconds'], ['lasers off', 'Switch lasers off for 25 seconds'], ['phone', 'Ring a phone to pull a guard away'], ['turn key', 'Turn your key for a two-person lock']],
  'Fighting back': [['netstat', 'Show who is connected to you'], ['block <ip>', 'Throw an attacker out'], ['ps and kill <number>', 'Find and stop a bad program'], ['reset cameras', 'Take back a password that was changed']],
};
const KNOWN = [...new Set([...Object.keys(ALIAS), 'ipconfig', 'ip', 'iwconfig', 'hostname', 'arp', 'nmap', 'scan', 'ping', 'ls', 'cat', 'help', 'hint', 'guide', 'clear', 'connect', 'crack', 'phish', 'browse', 'curl', 'searchsploit', 'caesar', 'vigenere', 'base64', 'decode', 'status', 'open', 'close', 'loop', 'off', 'lights', 'lasers', 'phone', 'turn', 'netstat', 'block', 'ps', 'kill', 'reset', 'whoami', 'pwd', 'echo', 'date', 'history', 'uname', 'nslookup', 'traceroute', 'route', 'exit', 'print', 'select', 'cameras', 'sudo', 'say', 'netsh', 'getmac', 'uptime', 'df', 'free'])];
const near = (a, b) => { const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) m[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return m[a.length][b.length]; };
const pad = (v, n) => String(v).padEnd(n);

export class Shell {
  constructor({ level, act, state, print, open = () => {}, learn = () => {}, tries = 6 }) {
    Object.assign(this, { L: level, act, state, print, open, learn, tries });
    this.mine = new Set(); this.host = null; this.ask = null; this.fails = {}; this.wait = {}; this.history = []; this.clock = () => this.state().t;
  }
  get prompt() { if (this.ask) return this.ask.step === 'user' ? 'username: ' : 'password: '; return this.host ? `${this.host.login.user}@${this.host.name}> ` : 'you@laptop> '; }
  get secret() { return this.ask?.step === 'pass'; }
  out(text, c = '') { for (const l of String(text).split('\n')) this.print(l, c); }
  flag(f) { this.mine.add(f); this.act({ a: 'flag', f }); }
  has(f) { return this.mine.has(f) || !!this.state().flags[f]; }
  hosts() { return this.L.hosts.filter((h) => !h.needs || this.has(h.needs)); }
  me() { return this.L.hosts.find((h) => h.own); }
  net() { return this.me().ip.split('.').slice(0, 3).join('.'); }
  find(q) {
    if (!q) return null; q = String(q).toLowerCase().replace(/^https?:\/\//, '').replace(/[/,:].*$/, '').replace(/^.*@/, '');
    return this.hosts().find((h) => h.ip === q || h.name === q || h.ip.endsWith('.' + q)) || this.hosts().find((h) => q.length > 2 && !h.own && (h.name.startsWith(q) || h.title.toLowerCase().includes(q))) || null;
  }
  words() { return [...KNOWN, ...this.hosts().map((h) => h.name), ...this.L.cams.map((c) => c.id), ...this.L.doors.map((d) => d.id), ...Object.keys(this.host?.files || {})]; }
  complete(line) { const parts = line.split(' '), last = parts.pop().toLowerCase(); if (!last) return line; const hits = [...new Set(this.words())].filter((w) => w.toLowerCase().startsWith(last)).sort((a, b) => a.length - b.length); return hits.length ? [...parts, hits[0]].join(' ') : line; }

  run(raw) {
    const line = String(raw).trim();
    if (this.ask) return this.answer(line);
    if (!line) return;
    this.history.push(line);
    const s = this.state();
    let [cmd, ...args] = line.split(/\s+/); const typed = cmd.toLowerCase(); cmd = ALIAS[typed] || typed;
    if (s.rival?.kind === 'session' && !['netstat', 'block', 'help', 'hint', 'guide', 'clear', 'say', 'phone', 'turn'].includes(cmd)) return this.out('Somebody else is typing on your laptop! Type netstat to find the stranger, then block their IP.', 'bad');
    if (s.rival?.kind === 'process' && ['open', 'loop', 'lasers', 'connect', 'crack'].includes(cmd)) return this.out('That command is being blocked by a hidden program. Type ps to find it, then kill its number.', 'bad');
    if (s.rival?.kind === 'password' && ['cameras', 'loop', 'off', 'view'].includes(cmd) && !/light/.test(line)) return this.out('The camera password was changed, so you are locked out. Type reset cameras to take it back.', 'bad');
    const fn = this['$' + cmd];
    if (fn) { this.learn(cmd); return fn.call(this, args, line, typed); }
    const guess = KNOWN.map((k) => [near(typed, k), k]).sort((a, b) => a[0] - b[0])[0];
    this.out(`"${typed}" is not a command here.${guess[0] <= 2 ? ` Did you mean ${guess[1]}?` : ' Type help to see what you can do.'}`, 'bad');
  }

  /* ---- who am I, who else is here ---- */
  foundIp() { if (!this.has('ip')) { this.flag('ip'); this.out(`Your address is ${this.me().ip}. Everything on this network starts with ${this.net()}.`, 'good'); } }
  $ipconfig(a, line, typed) {
    const ip = this.me().ip;
    this.out(typed === 'ifconfig' ? `wlan0: flags=4163<UP,BROADCAST,RUNNING>  mtu 1500\n        inet ${ip}  netmask 255.255.255.0\n        ether 02:42:c0:a8:07:17` : `Wireless LAN adapter Wi-Fi:\n   IPv4 Address. . . . . : ${ip}\n   Subnet Mask . . . . . : 255.255.255.0\n   Default Gateway . . . : ${this.net()}.1`);
    this.foundIp();
  }
  $ip(a) { if (/^r/.test(a[0] || '')) return this.$route(); this.out(`2: wlan0: <UP,LOWER_UP> mtu 1500\n    inet ${this.me().ip}/24 scope global wlan0`); this.foundIp(); }
  $iwconfig() { this.out(`wlan0  IEEE 802.11  ESSID:"CityFreeWiFi"\n       Mode:Managed  Frequency:5.18 GHz  Signal level=-48 dBm`); this.out(`iwconfig describes the Wi-Fi link. The address on that link is ${this.me().ip}.`, 'dim'); this.foundIp(); }
  $netsh() { this.$iwconfig(); }
  $hostname(a) { this.out(a[0]?.toLowerCase() === '-i' ? this.me().ip : 'laptop'); if (a.length) this.foundIp(); }
  $getmac() { this.out('02-42-C0-A8-07-17   Wi-Fi'); }
  $route() { this.out(`default via ${this.net()}.1 dev wlan0\n${this.net()}.0/24 dev wlan0  src ${this.me().ip}`); this.foundIp(); }
  $whoami() { this.out(this.host ? this.host.login.user : 'you: a hacker with good intentions, mostly'); }
  $arp() { this.$scan([]); }
  $nmap(a) { this.$scan(a); }
  $scan(a) {
    const target = a.filter((x) => !x.startsWith('-')).pop(), one = target && !target.includes('/') ? this.find(target) : null;
    const nets = [...new Set(this.hosts().map((h) => h.ip.split('.').slice(0, 3).join('.')))];
    if (one) { this.out(`${one.ip}  ${one.name}: ${one.title}`); for (const [p, n] of one.ports || []) this.out(`  ${pad(p + '/tcp', 10)} open  ${n}`); return; }
    let net = target ? target.split('/')[0].split('.').slice(0, 3).join('.') : nets.at(-1);
    if (!nets.includes(net)) return this.out(`Nothing answers on ${net}.0/24. Your network is ${this.net()}.0/24.`, 'bad');
    const list = this.hosts().filter((h) => h.ip.startsWith(net + '.'));
    this.out(`Scanning ${net}.0/24 ...`, 'dim');
    for (const h of list) this.out(`${pad(h.ip, 16)}${pad(h.name, 12)}${h.title}${h.ports ? '  [' + h.ports.map((p) => p[1]).join(', ') + ']' : ''}`);
    this.out(`${list.length} devices found. Use connect and a name to sign in to one.`, 'good');
    this.flag('ip'); this.flag(net === this.net() ? 'scan' : 'scan2');
  }
  $ping(a) { const h = this.find(a[0]); if (!a[0]) return this.out('ping what? Try ping router.', 'bad'); if (!h) return this.out(`${a[0]} does not answer.`, 'bad'); for (let i = 1; i <= 3; i++) this.out(`Reply from ${h.ip}: time=${2 + i}ms`); }
  $nslookup(a) { const h = this.find(a[0]); this.out(h ? `${h.name} has address ${h.ip}` : 'No such name.', h ? '' : 'bad'); }
  $traceroute(a) { const h = this.find(a[0]); this.out(h ? `1  ${this.net()}.1  1 ms\n2  ${h.ip}  3 ms` : 'No such device.', h ? '' : 'bad'); }

  /* ---- signing in ---- */
  $connect(a, line) {
    const q = a.filter((x) => !x.startsWith('-')).pop() || '', h = this.find(q);
    if (!q) return this.out('Connect to what? Type connect and a device name from your scan.', 'bad');
    if (!h) return this.out(`Cannot find "${q}". Scan the network first and check the name.`, 'bad');
    if (h.own) return this.out('That is your own laptop.', 'dim');
    if (h.kind === 'web') return this.$browse([h.name]);
    if (h.kind === 'mail') return this.out('The mail server lets anyone send an email. Type phish to write one.', 'dim');
    if (!h.login) return this.out(`${h.title}: sign-in is switched off.`, 'bad');
    this.out(`Connected to ${h.title} (${h.ip}).`);
    if (this.has('in:' + h.name)) return this.enter(h);
    if ((this.wait[h.name] || 0) > this.clock()) return this.out(`Too many wrong tries. Wait ${Math.ceil(this.wait[h.name] - this.clock())} seconds.`, 'bad');
    this.out(h.login.help, 'dim');
    const user = q.includes('@') ? q.split('@')[0] : line.match(/-l\s+(\S+)/)?.[1];
    this.ask = user ? { h, step: 'pass', user } : { h, step: 'user' };
  }
  answer(line) {
    const k = this.ask;
    if (['cancel', 'exit'].includes(line.toLowerCase())) { this.ask = null; return this.out('Cancelled.', 'dim'); }
    if (k.step === 'user') { if (!line) return this.out('Type a user name, or cancel.', 'dim'); k.user = line; k.step = 'pass'; return; }
    this.ask = null;
    const { h } = k;
    if (k.user.toLowerCase() === h.login.user.toLowerCase() && line.toLowerCase() === h.login.pass.toLowerCase()) { this.fails[h.name] = 0; this.flag('in:' + h.name); this.out('Access granted.', 'good'); return this.enter(h); }
    const n = (this.fails[h.name] = (this.fails[h.name] || 0) + 1);
    if (n >= this.tries) { this.fails[h.name] = 0; this.wait[h.name] = this.clock() + 15; return this.out('Too many wrong tries. This device is locked for 15 seconds.', 'bad'); }
    this.out(k.user.toLowerCase() !== h.login.user.toLowerCase() ? `Access denied. "${k.user}" is not a user here.` : `Access denied. The user name is right, the password is not.`, 'bad');
    this.out(`${this.tries - n} tries left.`, 'dim');
  }
  enter(h) {
    this.host = h;
    const say = { doors: 'You control doors here. Type status, or open and a door name.', recorder: 'You can see the cameras now. Type cameras, or loop and a camera name.', files: 'Type ls to list the files and cat to read one.', badge: 'Type print badge to make a new staff badge.' }[h.kind];
    this.out(say, 'good'); if (h.files && h.kind !== 'files') this.out('There are files here too. Type ls.', 'dim'); this.out('Type exit to leave.', 'dim');
  }
  $exit() { if (!this.host) return this.out('You are already on your own laptop.', 'dim'); this.out(`Left ${this.host.name}.`, 'dim'); this.host = null; }
  $crack(a) {
    const h = a.map((x) => this.find(x)).find((x) => x && !x.own), words = a.filter((x) => !this.find(x) && !x.startsWith('-') && !x.includes('/')).map((x) => x.toLowerCase());
    if (!h?.login) return this.out('Crack what? Try crack and a device name, and a word if you have one.', 'bad');
    const real = h.login.pass.toLowerCase(), list = ['123456', 'password', 'admin', 'guest', 'qwerty', 'letmein', 'rackos'];
    for (let i = 100; i < 1000; i++) list.push('door' + i);
    for (const w of words) { list.push(w); for (let y = 1980; y <= 2030; y++) list.push(w + y); }
    this.out(`Trying ${list.length} passwords on ${h.name} ...`, 'dim');
    if (list.includes(real)) { this.out(`Match found: ${h.login.user} / ${h.login.pass}`, 'good'); this.out('Short, common passwords fall in seconds. That is the lesson.', 'dim'); } else this.out(words.length ? 'No match. That word is not part of the password.' : 'No match. Add a word that matters to the owner, like crack cameras biscuit.', 'bad');
  }

  /* ---- files and codes ---- */
  $pwd() { this.out(this.host ? `/home/${this.host.login.user}` : '/home/you'); }
  $cd() { this.out('There is only one folder here. Type ls.', 'dim'); }
  $ls(a) {
    if (!this.host) return this.out('notes.txt   toolkit/\nYour own files are safe. Connect to a device to see its files.');
    const f = Object.keys(this.host.files || {}), all = a.some((x) => /a/.test(x));
    if (!f.length) return this.out('No files on this device.', 'dim');
    const show = f.filter((n) => all || !n.startsWith('.')); this.out(show.join('\n'));
    if (show.length < f.length) this.out('Some files are hidden. ls -a shows them.', 'dim');
  }
  file(name) { for (const h of this.hosts()) if (h.files && this.has('in:' + h.name)) { const k = Object.keys(h.files).find((f) => f.toLowerCase() === String(name).toLowerCase()); if (k) return { name: k, text: h.files[k] }; } return null; }
  $cat(a) {
    if (!a[0]) return this.out('Read which file? Type ls first.', 'bad');
    if (a[0] === 'notes.txt' && !this.host) return this.out('Be kind. Be careful. Always type help when stuck.');
    const f = this.file(a[0]); if (!f) return this.out(`No file called ${a[0]}. Type ls to see the names.`, 'bad');
    this.out(f.text); this.flag('file:' + f.name);
  }
  cipherText(a) { const f = this.file(a[0]); return f ? f.text : a.join(' '); }
  solved(text) { const clean = (v) => v.toLowerCase().replace(/[^a-z]/g, ''); for (const [plain, f] of this.L.answers || []) if (clean(text).includes(clean(plain))) { this.flag('dec:' + f); this.out('That is real English. You cracked it!', 'good'); return true; } return false; }
  $caesar(a) {
    const n = a[0]; if (!n || a.length < 2) return this.out('Use caesar 3 file.txt, or caesar all file.txt.', 'bad');
    const txt = this.cipherText(a.slice(1)).split('\n').pop();
    if (n.toLowerCase() === 'all') { for (let i = 1; i < 26; i++) { const t = caesar(txt, -i); this.out(`${String(i).padStart(2)}  ${t}`); } for (let i = 1; i < 26; i++) if (this.solved(caesar(txt, -i))) return this.out(`The shift was ${i}.`, 'good'); return; }
    if (!Number.isFinite(+n)) return this.out('The first word must be a number, or all.', 'bad');
    const t = caesar(txt, -n); this.out(t); if (!this.solved(t)) this.out('Still nonsense? Try another number.', 'dim');
  }
  $vigenere(a) {
    if (a.length < 2) return this.out('Use vigenere keyword file.txt.', 'bad'); const key = a[0].replace(/[^a-z]/gi, ''); if (!key) return this.out('The keyword must be letters.', 'bad');
    const lines = this.cipherText(a.slice(1)).split('\n'), txt = lines.find((l, i) => i && !l.startsWith('(')) || lines[0], t = vigenere(txt, key, -1);
    this.out(t); if (!this.solved(t)) this.out('Still nonsense. The keyword is wrong.', 'dim');
  }
  $base64(a) { const t = this.cipherText(a.filter((x) => !x.startsWith('-'))); try { this.out(atob(t.trim())); this.out('Base64 is not secret. It is only another way to write things down.', 'dim'); } catch { this.out('That is not base64.', 'bad'); } }
  $decode(a) { if (!a.length) return this.out('Type decode and the words you found.', 'bad'); this.act({ a: 'secret', text: a.join(' ') }); }
  $searchsploit(a) { const q = a.join(' ').toLowerCase(), v = (this.L.vulns || [['doormate', 'DoorMate 200', 'Default login is never forced to change.']]).filter((k) => !q || q.includes(k[0]) || k[1].toLowerCase().includes(q.split(' ')[0])); if (!v.length) return this.out('No known weakness with that name.', 'bad'); for (const k of v) this.out(`${k[1]}: ${k[2]}`, 'good'); this.out('Updating old software closes holes like these.', 'dim'); }

  /* ---- websites and databases ---- */
  $browse(a) { const h = this.find(a[0]); if (!h) return this.out('Open which website? Type browse and a device name.', 'bad'); if (h.kind !== 'web') return this.out(`${h.title} has no public website.`, 'bad'); this.out(`Opening ${h.name} in the browser tab.`); this.open('web', h.name); }
  $curl(a) { const h = this.find(a.filter((x) => !x.startsWith('-')).pop()); if (!h) return this.out('Could not reach that address.', 'bad'); if (h.kind !== 'web') return this.out(`HTTP/1.1 403 Forbidden\n${h.title}`); this.out("<form> name, password </form>\n<!-- SELECT * FROM users WHERE name = '[name]' AND pass = '[password]' -->"); this.out('The comment shows the database question. Type browse to open the page.', 'dim'); }
  '$login-web'(a, line) { const h = this.find(a[0]); if (h?.kind === 'web') this.webLogin(line.split(/\s+/).slice(2).join(' '), ''); else this.out('That is not a website.', 'bad'); }
  webLogin(name, pass) {
    const q = `SELECT * FROM users WHERE name = '${name}' AND pass = '${pass}'`; this.out(q, 'dim');
    const inj = (v) => /'\s*(or|\|\|)\s+('?)(\w+)\2\s*=\s*\2?\3/i.test(v) || /^\s*(admin|priya|teller)\s*'\s*(--|#)/i.test(v);
    if (inj(name) || inj(pass)) { this.flag('sqli'); this.out('Signed in. Your text changed the question, so the database said yes to everyone.', 'good'); this.out('Now ask the database yourself: SELECT * FROM staff or SELECT * FROM logins.', 'dim'); return 'in'; }
    if ((name + pass).includes("'")) { this.out('Database error near the quote mark. Interesting: your text became part of the question.', 'bad'); return 'error'; }
    this.out('Wrong name or password.', 'bad'); return 'no';
  }
  $sqlhelp() { this.out("In a login box try ' OR '1'='1' -- . After that, type SELECT * FROM and a table name.", 'dim'); }
  $show() { if (!this.L.web || !this.has('sqli')) return this.out('You are not connected to a database.', 'bad'); this.out('Tables: ' + Object.keys(this.L.web.tables).join(', ')); }
  $select(a, line) {
    if (!this.L.web) return this.out('There is no database here.', 'bad'); if (!this.has('sqli')) return this.out('You have to get into the website first. Type browse and the website name.', 'bad');
    const name = line.match(/from\s+(\w+)/i)?.[1]?.toLowerCase(), t = this.L.web.tables[name]; if (!t) return this.out(`No table with that name. Tables: ${Object.keys(this.L.web.tables).join(', ')}`, 'bad');
    const w = t.cols.map((c, i) => Math.max(c.length, ...t.rows.map((r) => String(r[i]).length)) + 2); this.out(t.cols.map((c, i) => pad(c, w[i])).join(''), 'good'); for (const r of t.rows) this.out(r.map((c, i) => pad(c, w[i])).join('')); this.flag(this.L.web.flags[name]);
  }
  $phish(a) {
    const P = this.L.phish; if (!P) return this.out('Nobody here would read your email. Phishing comes up in the office and the bank.', 'dim'); if (!this.has('scan')) return this.out('Scan the network first to find the mail server.', 'bad');
    if (a.length < 3) { this.out(`${P.tip}\nOpening the email builder.`); return this.open('phish'); }
    const [who, from, why] = a.map((x) => x.toLowerCase());
    if (P.good.some((g) => g[0] === who && g[1] === from && g[2] === why)) { this.out('Sent. Waiting for a reply ...', 'dim'); this.out(`They believed it. Login received: ${P.got.user} / ${P.got.pass}`, 'good'); this.flag('phish'); return true; }
    this.out(P.good.some((g) => g[0] === who) ? 'They opened it, thought for a moment, and deleted it. The sender or the reason felt wrong.' : 'No reply. That person is asleep, or has no access to what you need.', 'bad'); return false;
  }

  /* ---- helping ---- */
  need(kind, text) { const h = this.hosts().find((k) => k.kind === kind && this.has('in:' + k.name)); if (!h) this.out(text, 'bad'); return h; }
  $status() {
    const s = this.state(); for (const d of this.L.doors) this.out(`door    ${pad(d.id, 11)}${s.doors[d.id] ? 'open' : 'closed'}`);
    for (const c of this.L.cams) { const k = s.cams[c.id]; this.out(`camera  ${pad(c.id, 11)}${k.off > 0 ? 'off' : k.loop > 0 ? `looped, ${Math.ceil(k.loop)}s left` : 'watching'}`); }
    for (const l of this.L.lasers) this.out(`lasers  ${pad(l.id, 11)}${s.lasers[l.id] > 0 ? `off, ${Math.ceil(s.lasers[l.id])}s left` : 'on'}`);
  }
  doorCmd(a, open) {
    const q = a.filter((x) => !['door', 'the'].includes(x.toLowerCase())).join(' ').toLowerCase(), hs = this.hosts().filter((h) => h.doors && this.has('in:' + h.name));
    if (/laser/.test(q)) return this.$lasers(['off']);
    if (!hs.length) return this.out('You do not control any doors yet. Connect to a door system first.', 'bad');
    const ids = hs.flatMap((h) => h.doors), d = this.L.doors.find((k) => ids.includes(k.id) && (k.id === q || k.name.includes(q)));
    if (!q || !d) return this.out(`Which door? You control: ${ids.join(', ')}.`, 'bad');
    this.act({ a: 'door', id: d.id, open }); this.out(`The ${d.name} is ${open ? 'open' : 'closed'}.`, 'good');
  }
  $open(a) { this.doorCmd(a, true); }
  $close(a) { this.doorCmd(a, false); }
  cam(a) { const q = a.join(' ').toLowerCase().replace(/camera|cam\b/g, '').trim(); return this.L.cams.find((c) => c.id === q || (q && c.name.includes(q))) || (this.L.cams.length === 1 ? this.L.cams[0] : null); }
  $cameras(a) { if (!this.need('recorder', 'You are not signed in to the cameras yet.')) return; if (/loop|off/.test(a[0] || '')) return this['$' + a[0]](a.slice(1)); for (const c of this.L.cams) this.out(`${pad(c.id, 11)}${c.name} camera`); this.out('Opening the camera tab. loop and a name hides the Thief from one.', 'dim'); this.open('cams'); }
  $view(a) { this.$cameras(a); }
  $loop(a) { if (!this.need('recorder', 'You are not signed in to the cameras yet.')) return; const c = this.cam(a); if (!c) return this.out(`Which camera? ${this.L.cams.map((k) => k.id).join(', ')}.`, 'bad'); if (this.state().cool.loop > 0) return this.out(`The recorder is busy for ${Math.ceil(this.state().cool.loop)} more seconds.`, 'bad'); this.act({ a: 'cam', id: c.id, mode: 'loop' }); this.out(`The ${c.name} camera is showing an old recording.`, 'good'); }
  $off(a) { if (/light/.test(a.join())) return this.$lights(['off']); if (!this.need('recorder', 'You are not signed in to the cameras yet.')) return; const c = this.cam(a); if (!c) return this.out('Which camera?', 'bad'); this.act({ a: 'cam', id: c.id, mode: 'off' }); this.out(`The ${c.name} camera is off for 45 seconds. A guard will come to check it.`, 'good'); }
  $lights() { const s = this.state(); if (!this.has('scan')) return this.out('Scan the network first to find the light switch.', 'bad'); if (s.cool.lights > 0) return this.out(`The lights need ${Math.ceil(s.cool.lights)} more seconds.`, 'bad'); this.act({ a: 'lights' }); this.out('Lights out for 25 seconds. Cameras are blind too, unless the torch is on.', 'good'); }
  $lasers() { if (!this.L.lasers.length) return this.out('There are no lasers in this building.', 'dim'); const h = this.hosts().find((k) => k.lasers && this.has('in:' + k.name)); if (!h) return this.out('The lasers belong to the building system. Sign in there first.', 'bad'); if (this.state().cool.lasers > 0) return this.out(`Wait ${Math.ceil(this.state().cool.lasers)} seconds.`, 'bad'); for (const l of this.L.lasers) this.act({ a: 'lasers', id: l.id }); this.out('Lasers off for 25 seconds. Go!', 'good'); }
  $phone() { const s = this.state(); if (!this.L.phone) return this.out('There is no phone here.', 'dim'); if (s.cool.phone > 0) return this.out(`Wait ${Math.ceil(s.cool.phone)} seconds before you call again.`, 'bad'); this.act({ a: 'phone' }); this.out(`The ${this.L.phone.name} is ringing. The nearest guard will go and look.`, 'good'); }
  $turn() { const t = this.L.things.find((k) => k.type === 'sync'); if (!t) return this.out('There is no two-person lock here.', 'dim'); if (this.has(t.flag)) return this.out('That lock is already open.', 'dim'); this.act({ a: 'sync' }); this.out('You turned your key. The Thief has seven seconds.', 'good'); }
  $print(a) { const h = this.need('badge', 'You need to be signed in to a badge system.'); if (!h) return; this.flag('badge'); this.out('Printing a staff badge in reception.', 'good'); }
  $badge(a) { this.$print(a); }

  /* ---- fighting back ---- */
  $netstat() { const r = this.state().rival; this.out('Address              State         Program'); this.out(`${pad(this.net() + '.1:443', 21)}connected     your browser`); if (r?.kind === 'session') { this.out(`${pad(r.ip + ':' + r.port, 21)}connected     UNKNOWN`, 'bad'); this.out(`That one is not yours. Type block ${r.ip}`, 'dim'); } else this.out('Nobody here who should not be.', 'dim'); }
  $block(a) { const r = this.state().rival; if (r?.kind === 'session' && a.some((x) => x.split(':')[0] === r.ip)) { this.act({ a: 'rivalclear' }); return this.out('Blocked. The stranger is gone.', 'good'); } this.out(r ? 'Wrong address. Type netstat and copy the unknown one.' : 'Nobody to block right now.', 'bad'); }
  $reset(a) {
    const r = this.state().rival; if (r?.kind !== 'password') return this.out('No password needs a reset right now.', 'dim');
    if (!/cam/i.test(a[0] || '')) return this.out('Reset which device? Type reset cameras.', 'bad');
    if (!a[1]) { this.out(`A recovery code was sent to your phone: ${r.code}`, 'good'); return this.out('Type reset cameras and the code. Only the person with the phone can do this, which is why two-step sign-in works.', 'dim'); }
    if (a[1] !== r.code) return this.out('Wrong recovery code. Type reset cameras to see it again.', 'bad');
    this.act({ a: 'rivalclear' }); this.out('New password saved. The cameras are yours again.', 'good');
  }
  $ps() { const r = this.state().rival; this.out('Number   Program'); this.out('1204     terminal\n1310     music player'); if (r?.kind === 'process') { this.out(`${pad(r.pid, 9)}totally_not_magpie`, 'bad'); this.out(`Stop it with kill ${r.pid}`, 'dim'); } }
  $kill(a) { const r = this.state().rival; if (r?.kind === 'process' && a.includes(String(r.pid))) { this.act({ a: 'rivalclear' }); return this.out('Stopped. Your commands work again.', 'good'); } this.out(r ? 'Wrong number. Type ps and look again.' : 'Nothing bad is running.', 'bad'); }

  /* ---- comfort ---- */
  $help() { for (const [g, list] of Object.entries(HELP)) { this.out(g, 'good'); for (const [c, t] of list) this.out(`  ${pad(c, 26)}${t}`); } }
  $hint() { this.act({ a: 'hint', role: 'hacker' }); }
  $guide() { this.out('The guide is on the left side of the screen.', 'dim'); this.open('guide'); }
  $clear() { this.print(null); }
  $say(a) { this.act({ a: 'chat', from: 'hacker', text: a.join(' ') }); }
  $echo(a) { this.out(a.join(' ')); }
  $date() { this.out('Friday, 2:07 in the morning'); }
  $history() { this.out(this.history.map((h, i) => `${i + 1}  ${h}`).join('\n')); }
  $uname() { this.out('NightOS 5.1, built in a basement'); }
  $uptime() { this.out(`up ${Math.floor(this.clock() / 60)} minutes, no sleep`); }
  $df() { this.out('disk: 71% full, mostly screenshots'); }
  $free() { this.out('memory: enough'); }
  $sudo(a, line) { if (!a.length) return this.out('sudo runs a command as the boss. You already are the boss here.', 'dim'); this.run(a.join(' ')); }
  $rm() { this.out('Good thieves leave things as they found them.', 'bad'); }
  $matrix() { this.out('01001000 01001001', 'good'); }
  $coffee() { this.out('Error 418: this laptop is a teapot.', 'bad'); }
}
