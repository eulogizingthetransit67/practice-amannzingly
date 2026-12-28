// The share box for a test: link, QR code, a picture to download, and a full-screen view for the classroom.
import { h, dialog, copy, linkTo, go, demo, store } from './lib.js';
let short = '', direct = '';                                       // short: one link for the whole website. direct: a short link to this test.
const bare = u => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

// Makes a short link with is.gd, or with da.gd when this network or browser blocks is.gd (both free, no account).
// They only receive the address, which holds no names or answers.
export let service = 'is.gd';
const plain = s => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^[a-z]+\.[a-z]+\//, '').replace(/[\s-]+/g, '_');
const compact = s => { s = plain(s); return s.length > 10 ? s.replace(/_/g, '') : s; };                      // da.gd keeps only 10 characters
const ask = async (url, o) => { let r; try { r = await fetch(url + '?' + new URLSearchParams(o), { signal: AbortSignal.timeout(9000), referrerPolicy: 'no-referrer' }); return { status: r.status, text: (await r.text()).trim() }; } catch { return null; } };   // null: no answer at all
const TAKEN = 'That name is already taken. Try another one.', BUSY = 'Too many short links at once. Wait a few minutes and try again.', ODD = 'The link shortener could not make this link. The full link still works.';
async function isgd(url, name) {
  if (!/^[a-z0-9_]{5,30}$/.test(name)) throw new Error('Use 5 to 30 letters, numbers or _ for the name.');
  const get = async (page, o) => { const r = await ask(`https://is.gd/${page}.php`, { format: 'json', ...o }); try { return r && JSON.parse(r.text); } catch { return null; } };   // a "blocked" page is not JSON
  const r = await get('create', { url, shorturl: name });
  if (!r) return null;
  if (r.shorturl) return 'is.gd/' + name;
  if (r.errorcode === 2) { if ((await get('forward', { shorturl: name }))?.url === url) return 'is.gd/' + name; throw new Error(TAKEN); }   // made earlier for this same page: use it again
  throw new Error(r.errorcode === 3 ? BUSY : ODD);
}
async function dagd(url, name) {
  if (!/^[a-z0-9_]{4,10}$/.test(name)) throw new Error('With da.gd, use 4 to 10 letters, numbers or _ for the name.');
  const r = await ask('https://da.gd/s', { url, shorturl: name });
  if (!r) return null;
  if (r.status === 200 && r.text === 'https://da.gd/' + name) return 'da.gd/' + name;
  if (/taken/i.test(r.text)) { if ((await ask('https://da.gd/coshorten/' + name, {}))?.text === url) return 'da.gd/' + name; throw new Error(TAKEN); }
  if (r.status === 429) throw new Error(BUSY);
  if (r.status === 200) return null;                                                                          // someone else answered in its place
  throw new Error(ODD);
}
// onSwitch(name) runs when is.gd cannot be reached, so the box can show da.gd and the shorter name.
export async function shorten(url, typed, onSwitch = () => {}) {
  if (service === 'is.gd') {
    const made = await isgd(url, plain(typed)); if (made) return made;
    service = 'da.gd'; if (compact(typed).length <= 10) typed = compact(typed); onSwitch(typed);
    if (compact(typed).length > 10) throw new Error('is.gd cannot be reached from here, so this link will use da.gd. Its names have 10 characters at most. Shorten the name and press again.');
  }
  const made = await dagd(url, plain(typed)); if (made) return made;
  service = 'is.gd'; onSwitch(typed);
  throw new Error('Neither is.gd nor da.gd can be reached from here. An ad blocker or your internet provider may be blocking them. Use TinyURL below. The full link still works too.');
}
const pasted = s => { s = bare(s.trim()); if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+\/[^\s/]\S{0,90}$/i.test(s)) throw new Error('Paste the whole short link, such as tinyurl.com/kckp-xi1.'); return s; };
const caption = t => direct ? ['Scan, or open', direct] : short ? [`Scan, or open ${bare(short)} and type`, t.code] : ['Scan to open the test. Test code:', t.code];

// The QR code always holds the full link, so it works whether or not there is a short link.
async function matrix(text) {
  const { qrcode } = await import('../vendor/qrcode.js');
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return { n: q.getModuleCount(), dark: (r, c) => q.isDark(r, c) };
}
const paint = (g, m, x, y, size) => { const s = size / m.n; for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) if (m.dark(r, c)) { const a = Math.round(x + c * s), b = Math.round(y + r * s); g.fillRect(a, b, Math.round(x + (c + 1) * s) - a, Math.round(y + (r + 1) * s) - b); } };
function qrCanvas(m, px) {
  const cell = Math.floor(px / (m.n + 8)), size = cell * (m.n + 8), c = h('canvas', { width: size, height: size, class: 'qr', role: 'img', 'aria-label': 'QR code that opens the test' }), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.fillStyle = '#14264A'; paint(g, m, cell * 4, cell * 4, cell * m.n);
  return c;
}
function wrap(g, text, width, most) {
  const lines = ['']; for (const w of text.split(/\s+/)) { const t = (lines.at(-1) + ' ' + w).trim(); if (g.measureText(t).width <= width || !lines.at(-1)) lines[lines.length - 1] = t; else lines.push(w); }
  if (lines.length > most) { lines.length = most; while (g.measureText(lines[most - 1] + '…').width > width) lines[most - 1] = lines[most - 1].slice(0, -1); lines[most - 1] += '…'; }
  return lines;
}
// A picture for WhatsApp, slides or paper.
async function poster(t, m) {
  await Promise.all(['600 60px Fredoka', '400 34px "PT Sans"'].map(f => document.fonts.load(f).catch(() => 0)));
  const W = 1080, c = h('canvas', { width: W, height: 1350 }), g = c.getContext('2d'), mid = W / 2;
  g.fillStyle = '#1E468E'; g.fillRect(0, 0, W, 1350); g.textAlign = 'center'; g.fillStyle = '#fff';
  g.font = '600 40px Fredoka, sans-serif'; g.fillText('Practice Aman(n)zing.ly', mid, 92);
  g.font = '600 60px Fredoka, sans-serif'; const ls = wrap(g, t.title, 920, 2); ls.forEach((l, i) => g.fillText(l, mid, (ls.length > 1 ? 188 : 222) + i * 70));
  g.beginPath(); g.roundRect(mid - 380, 310, 760, 760, 40); g.fill();
  g.fillStyle = '#14264A'; const size = 760 * m.n / (m.n + 8); paint(g, m, mid - size / 2, 690 - size / 2, size);
  g.fillStyle = '#fff'; g.font = '400 38px "PT Sans", sans-serif';
  const [small, big] = caption(t); g.fillText(small, mid, 1155);
  let px = 96; do g.font = `600 ${px}px Fredoka, sans-serif`; while (g.measureText(big).width > 980 && (px -= 4) > 30); g.fillText(big, mid, 1262);
  return c;
}
function bigScreen(t, m) {
  const d = h('dialog', { class: 'big-qr', 'aria-label': t.title }, h('div', { class: 'in' }, h('h2', {}, t.title), qrCanvas(m, 1200), h('p', {}, caption(t)[0]), h('p', { class: 'code' + (direct ? ' long' : '') }, caption(t)[1]), h('button', { type: 'button', class: 'ghost', onclick: () => d.close() }, 'Close')));
  d.addEventListener('close', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => 0); d.remove(); });
  document.body.append(d); d.showModal(); d.requestFullscreen?.().catch(() => 0);
}
// "is.gd/ [name] [Make short link]", and TinyURL by hand for when the automatic ones are blocked. TinyURL does not let a website read its answer, so that link is pasted.
function maker(url, name, done, paste) {
  const inp = h('input', { id: 'short-name', value: name, maxlength: 60, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); btn.click(); } } }), err = h('p', { class: 'err', role: 'alert' }), site = h('span', {}, service + '/');
  const fit = n => { site.textContent = service + '/'; if (n) inp.value = n; };
  if (service === 'da.gd') fit(compact(name).slice(0, 10));
  const run = async (b, busy, work) => { const t = b.textContent, box = b.closest('dialog'); b.disabled = true; b.textContent = busy; err.textContent = ''; try { await done(await work(), box); } catch (e) { err.textContent = e.message; if (/TinyURL below/.test(e.message)) other.open = true; } b.disabled = false; b.textContent = t; };
  const btn = h('button', { type: 'button', class: 'ghost', onclick: () => run(btn, 'Making it…', () => shorten(url, inp.value, fit)) }, 'Make short link');
  const got = paste && h('input', { id: 'short-paste', placeholder: 'tinyurl.com/kckp-xi1', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), use = paste && h('button', { type: 'button', class: 'ghost', onclick: () => run(use, 'Saving…', async () => pasted(got.value)) }, 'Use this link');
  const tiny = h('a', { class: 'btn ghost', target: '_blank', rel: 'noopener noreferrer', href: '#', onclick: e => { const n = plain(inp.value).replace(/_/g, '-').slice(0, 30); e.currentTarget.href = 'https://tinyurl.com/api-create.php?' + new URLSearchParams({ url, ...(n.length >= 5 && { alias: n }) }); } }, 'Make it on TinyURL');
  const other = h('details', { class: 'other' }, h('summary', {}, 'Use TinyURL instead'), h('p', {}, 'A new tab shows your link. Copy it and paste it ' + (paste ? 'here.' : 'in the box below.') + ' If the tab says “Error”, change the name above and try again.'), tiny, paste && h('label', { for: 'short-paste' }, 'Paste the short link'), paste && h('div', { class: 'maker two' }, got, use));
  return h('div', {}, h('label', { for: 'short-name' }, 'Short link (you can change the name)'), h('div', { class: 'maker' }, site, inp, btn), err, other);
}
// Asks for the tutor's short link. One link to the start page works for every test.
function askShort(save) {
  const home = demo ? 'https://example.com/' : linkTo({}), inp = h('input', { id: 'short', value: short, placeholder: 'tinyurl.com/your-name', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  dialog(short ? 'Change the short link' : 'Add your short link', h('div', {}, h('p', {}, 'You do this once. Students open it and type the test code, so it works for every test.'), !demo && maker(home, 'amannzingly', async (made, box) => { await save(made); box.close(); }), h('label', { for: 'short' }, 'Or paste one you already have'), inp),
    [{ text: 'Cancel' }, { text: 'Save pasted link', run: async () => { await save(inp.value); } }]);
}
export async function shareBox(t, saved, saveShort) {
  short = saved || String((window.PRACTICE || {}).short || '').trim();
  const buttons = [{ text: 'Try it as a student', run: () => { go({ t: t.code }); } }, { text: 'Done' }];
  const url = demo ? 'https://example.com/?t=' + t.code : linkTo({ t: t.code });
  direct = demo ? '' : store.get('short:' + t.code, ''); const link = direct ? 'https://' + direct : url;
  const m = await matrix(url).catch(() => null);
  const msg = `${t.title}\n${link}` + (short && !direct ? `\n\nOr open ${bare(short)} and type the code ${t.code}` : '');
  const save = async e => { const b = e.currentTarget, c = await poster(t, m); c.toBlob(x => { const a = h('a', { href: URL.createObjectURL(x), download: `${t.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'test'}-${t.code}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); b.textContent = 'Saved'; setTimeout(() => { b.textContent = 'Save QR picture'; }, 1800); }); };
  dialog(t.title, h('div', { class: 'share' },
    h('p', {}, 'For ', h('strong', {}, t.groups.join(', ')), demo && '. This is a preview, so the QR code does not open a real test.'),
    m ? qrCanvas(m, 720) : h('p', { class: 'err' }, 'The QR code could not load. The link still works.'),
    m && h('div', { class: 'row mid' }, h('button', { type: 'button', class: 'ghost', onclick: save }, 'Save QR picture'), h('button', { type: 'button', class: 'ghost', onclick: () => bigScreen(t, m) }, 'Show on full screen')),
    h('label', { for: 'share-url' }, 'Link'), h('input', { id: 'share-url', readonly: true, value: link, onfocus: e => e.target.select() }),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'main', onclick: e => copy(link, e.currentTarget) }, 'Copy link'), h('a', { class: 'btn ghost', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + encodeURIComponent(msg) }, 'Send by WhatsApp')),
    direct ? h('p', {}, 'The full link works too. ', h('button', { type: 'button', class: 'link', onclick: e => copy(url, e.currentTarget) }, 'Copy full link'), ' ', h('button', { type: 'button', class: 'link', onclick: e => { store.set('short:' + t.code); e.currentTarget.closest('dialog').close(); shareBox(t, saved, saveShort); } }, 'Make a different one')) : !demo && maker(url, 'aman_' + t.code.toLowerCase(), (made, box) => { store.set('short:' + t.code, made); box.close(); shareBox(t, saved, saveShort); }, true),
    !direct && h('p', {}, short ? 'Or tell them to open ' : 'Or tell them to open the website and type ', short && [h('strong', {}, bare(short)), ' and type '], h('strong', {}, t.code), '.', saved !== undefined && [' ', h('button', { type: 'button', class: 'link', onclick: e => { e.currentTarget.closest('dialog').close(); askShort(saveShort); } }, short ? 'Change' : 'Make a short link for the website')])), buttons);
}
