// The share box for a test: link, QR code, a picture to download, and a full-screen view for the classroom.
import { h, dialog, copy, linkTo, go, demo } from './lib.js';
let short = '';
const bare = u => u.replace(/^https?:\/\//, '').replace(/\/$/, '');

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
  g.fillText(short ? `Scan, or open ${bare(short)} and type` : 'Scan to open the test. Test code:', mid, 1155);
  g.font = '600 96px Fredoka, sans-serif'; g.fillText(t.code, mid, 1268);
  return c;
}
function bigScreen(t, m) {
  const d = h('dialog', { class: 'big-qr', 'aria-label': t.title }, h('div', { class: 'in' }, h('h2', {}, t.title), qrCanvas(m, 1200), h('p', {}, short ? ['Scan, or open ', h('strong', {}, bare(short)), ' and type'] : 'Scan to open the test. Test code:'), h('p', { class: 'code' }, t.code), h('button', { type: 'button', class: 'ghost', onclick: () => d.close() }, 'Close')));
  d.addEventListener('close', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => 0); d.remove(); });
  document.body.append(d); d.showModal(); d.requestFullscreen?.().catch(() => 0);
}
// Asks for the tutor's short link. One link to the start page works for every test.
function askShort(save) {
  const home = demo ? 'https://example.com/' : linkTo({}), inp = h('input', { id: 'short', value: short, placeholder: 'tinyurl.com/your-name', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  dialog(short ? 'Change the short link' : 'Add your short link', h('div', {}, h('ol', { class: 'howto' }, h('li', {}, 'Copy the address of your website. ', h('button', { type: 'button', class: 'link', onclick: e => copy(home, e.currentTarget) }, 'Copy address')), h('li', {}, 'Open ', h('a', { href: 'https://tinyurl.com', target: '_blank', rel: 'noopener' }, 'tinyurl.com'), ' or another link shortener, paste the address, and choose your own ending.'), h('li', {}, 'Paste the short link here.')), h('label', { for: 'short' }, 'Short link'), inp, h('p', { class: 'hint' }, 'You do this once. Students open it and type the test code, so it works for every test.')),
    [{ text: 'Cancel' }, { text: 'Save', cls: 'main', run: async () => { await save(inp.value); } }]);
}
export async function shareBox(t, saved, saveShort) {
  short = saved || String((window.PRACTICE || {}).short || '').trim();
  const buttons = [{ text: 'Try it as a student', run: () => { go({ t: t.code }); } }, { text: 'Done' }];
  const url = demo ? 'https://example.com/?t=' + t.code : linkTo({ t: t.code });
  const m = await matrix(url).catch(() => null);
  const msg = `${t.title}\n${url}` + (short ? `\n\nOr open ${bare(short)} and type the code ${t.code}` : '');
  const save = async e => { const b = e.currentTarget, c = await poster(t, m); c.toBlob(x => { const a = h('a', { href: URL.createObjectURL(x), download: `${t.title.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'test'}-${t.code}.png` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); b.textContent = 'Saved'; setTimeout(() => { b.textContent = 'Save QR picture'; }, 1800); }); };
  dialog(t.title, h('div', { class: 'share' },
    h('p', {}, 'For ', h('strong', {}, t.groups.join(', ')), demo && '. This is a preview, so the QR code does not open a real test.'),
    m ? qrCanvas(m, 720) : h('p', { class: 'err' }, 'The QR code could not load. The link still works.'),
    m && h('div', { class: 'row mid' }, h('button', { type: 'button', class: 'ghost', onclick: save }, 'Save QR picture'), h('button', { type: 'button', class: 'ghost', onclick: () => bigScreen(t, m) }, 'Show on full screen')),
    h('label', { for: 'share-url' }, 'Link'), h('input', { id: 'share-url', readonly: true, value: url, onfocus: e => e.target.select() }),
    h('div', { class: 'row' }, h('button', { type: 'button', class: 'main', onclick: e => copy(url, e.currentTarget) }, 'Copy link'), h('a', { class: 'btn ghost', target: '_blank', rel: 'noopener', href: 'https://wa.me/?text=' + encodeURIComponent(msg) }, 'Send by WhatsApp')),
    h('p', {}, short ? 'Or tell them to open ' : 'Or tell them to open the website and type ', short && [h('strong', {}, bare(short)), ' and type '], h('strong', {}, t.code), '.', saved !== undefined && [' ', h('button', { type: 'button', class: 'link', onclick: e => { e.currentTarget.closest('dialog').close(); askShort(saveShort); } }, short ? 'Change the short link' : 'Add a short link')])), buttons);
}
