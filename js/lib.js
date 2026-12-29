// Shared helpers: building elements, showing question text, charts, and talking to the backend.
export const $app = document.getElementById('app');
export function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'html') e.innerHTML = v;             // only ever used with rich(), which escapes its input
    else if (k === 'style') e.style.cssText = v;
    else if (['value', 'checked', 'disabled', 'selected'].includes(k)) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  return add(e, ...kids);
}
// Like append and replaceChildren, but lists are opened up and empty values are skipped.
export function add(e, ...kids) { e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false)); return e; }
export function fill(e, ...kids) { e.replaceChildren(); return add(e, ...kids); }
export const show = (...kids) => { fill($app, ...kids); scrollTo(0, 0); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Question text: $math$, \$ for a dollar sign, **bold**, *italic*, ______ for a gap.
// [[tag:67]] is a small label; New test can keep or leave out the questions that have it.
// [[pic:id|description]] is a picture. Student pages get their pictures with the questions; the tutor page fetches them when shown.
const pics = new Map(); let fetchPics = null, queue = new Set(), timer = 0;
export function addPics(o) { for (const [k, v] of Object.entries(o || {})) if (/^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(v)) { pics.set(k, v); document.querySelectorAll(`img[data-pic="${k}"]`).forEach(i => { i.src = v; }); } }
export function picSource(fn) { fetchPics = fn; }
function wantPic(id) { if (!fetchPics || pics.has(id)) return; queue.add(id); clearTimeout(timer); timer = setTimeout(async () => { const ids = [...queue]; queue = new Set(); for (let i = 0; i < ids.length; i += 8) try { addPics(await fetchPics(ids.slice(i, i + 8))); } catch { /* the description stays visible */ } }, 60); }
const TAG = /\[\[tag:([\p{L}\p{N}][\p{L}\p{N} -]{0,19})\]\]/gu;
export const tagsOf = s => [...String(s || '').matchAll(TAG)].map(m => m[1]), noTags = s => String(s ?? '').replace(TAG, '').trim();
export function rich(s, inline) {
  const math = [], pic = [];
  s = String(s).replace(TAG, (m, t) => { pic.push(`<span class="qtag">${esc(t)}</span>`); return '\u0003' + (pic.length - 1) + '\u0003'; });
  s = s.replace(/\[\[pic:([a-z0-9]+)(?:\|([^\]]*))?\]\]/g, (m, id, d) => { wantPic(id); pic.push(`<img class="pic" data-pic="${id}" alt="${esc(d || 'picture')}"${pics.has(id) ? ` src="${pics.get(id)}"` : ''}>`); return '\u0003' + (pic.length - 1) + '\u0003'; });
  let t = esc(String(s).replace(/\\\$/g, '\u0001').replace(/\$([^$]+)\$/g, (m, x) => { math.push(x); return '\u0002' + (math.length - 1) + '\u0002'; }));
  t = t.replace(/\*\*((?:[^*]|\*[^*]+\*(?!\*))+)\*\*/g, '<strong>$1</strong>').replace(/\*([^*\n]+)\*/g, '<em>$1</em>').replace(/_{4,}/g, '<span class="gap" role="img" aria-label="blank"></span>');
  t = inline ? t : t.split(/\n{2,}/).map(p => '<p>' + p.replace(/\n/g, '<br>') + '</p>').join('');
  return t.replace(/\u0002(\d+)\u0002/g, (m, i) => { try { return katex.renderToString(math[i], { throwOnError: false, strict: false }); } catch { return esc(math[i]); } }).replace(/\u0001/g, '$').replace(/\u0003(\d+)\u0003/g, (m, i) => pic[i] || '');
}
export const R = (s, cls, tag = 'div') => h(tag, { class: 'rich ' + (cls || ''), html: rich(s, tag === 'span') });

export function table(tb) {
  return h('figure', { class: 'fig' }, tb.cap && h('figcaption', {}, tb.cap), h('div', { class: 'scroll' }, h('table', { class: 'data' }, h('thead', {}, h('tr', {}, tb.head.map(c => h('th', { scope: 'col' }, c)))), h('tbody', {}, tb.rows.map(r => h('tr', {}, r.map((c, i) => h(i ? 'td' : 'th', i ? {} : { scope: 'row' }, String(c)))))))));
}
// Small line and bar charts for IELTS Task 1. Every value is printed, so nobody has to guess from the axis.
export function chart(c) {
  const W = 560, H = 300, L = 40, B = 34, T = 18, Rr = c.type === 'line' ? 92 : 12, top = Math.max(...c.s.flatMap(s => s[1])), tick = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500].find(v => top / v <= 5), ticks = Math.ceil(top / tick), max = tick * ticks, n = c.x.length;
  const y = v => T + (H - T - B) * (1 - v / max), step = (W - L - Rr) / (c.type === 'line' ? n - 1 : n), x = i => L + step * (c.type === 'line' ? i : i + .5);
  let g = ''; for (let i = 0; i <= ticks; i++) { const v = tick * i; g += `<line x1="${L}" x2="${W - Rr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="ax">${+v.toFixed(1)}</text>`; }
  c.x.forEach((l, i) => { g += `<text x="${x(i)}" y="${H - 10}" text-anchor="middle" class="ax">${esc(l)}</text>`; });
  if (c.type === 'line') {
    c.s.forEach(([name, v], k) => { g += `<polyline points="${v.map((p, i) => x(i) + ',' + y(p)).join(' ')}" class="ln s${k}"/>` + v.map((p, i) => `<circle cx="${x(i)}" cy="${y(p)}" r="4.5" class="dot s${k}"/>`).join(''); });
    // The highest value sits above its dot; a value close under another one goes below its own dot.
    c.x.forEach((_, i) => { const pts = c.s.map(([, v]) => v[i]).sort((a, b) => b - a); pts.forEach((v, r) => { const above = r === 0 || y(v) - y(pts[r - 1]) > 44 || y(v) > y(0) - 20, tight = !above && i > 0 && r < pts.length - 1 && y(pts[r + 1]) - y(v) < 30; g += tight ? `<text x="${x(i) - 9}" y="${y(v) + 5}" text-anchor="end" class="val">${v}</text>` : `<text x="${x(i) + (i === 0 ? 7 : 0)}" y="${y(v) + (above ? -9 : 20)}" text-anchor="${i === n - 1 ? 'end' : i ? 'middle' : 'start'}" class="val">${v}</text>`; }); });
    let last = -99; c.s.map(([name, v]) => ({ name, y: y(v[n - 1]) })).sort((a, b) => a.y - b.y).forEach(o => { const ty = Math.max(o.y + 4, last + 16); last = ty; g += `<text x="${W - Rr + 10}" y="${ty}" class="name">${esc(o.name)}</text>`; });
  } else {
    const bw = Math.min(54, step * .8 / c.s.length); c.s.forEach(([, v], k) => v.forEach((p, i) => { const X = x(i) - bw * c.s.length / 2 + k * bw + 1, Y = y(p), hh = y(0) - Y; g += `<path d="M${X},${y(0)}v${-Math.max(0, hh - 4)}q0,-4 4,-4h${bw - 10}q4,0 4,4v${Math.max(0, hh - 4)}z" class="bar s${k}"><title>${esc(c.s[k][0] + ', ' + c.x[i] + ': ' + p)}</title></path><text x="${X + bw / 2 - 1}" y="${Y - 6}" text-anchor="middle" class="val">${p}</text>`; }));
  }
  const label = c.cap + '. ' + c.s.map(([nm, v]) => nm + ': ' + v.map((p, i) => c.x[i] + ' ' + p).join(', ')).join('. ');
  return h('figure', { class: 'fig' }, h('figcaption', {}, c.cap), h('div', { class: 'legend' }, c.s.map(([nm], k) => h('span', {}, h('i', { class: 's' + k }), nm))), h('div', { html: `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" class="chart">${g}</svg>` }));
}

/* ---------- Backend ---------- */
const cfg = window.PRACTICE || {};
export const demo = !!cfg.demo, tutor = cfg.tutor || 'your tutor';
export const ready = demo || /^https:\/\//.test(cfg.api || '');
export async function api(action, data = {}, tries = 1) {
  const body = JSON.stringify({ action, ...data });
  for (let i = 1; ; i++) {
    let r;
    try {
      if (demo) { await new Promise(z => setTimeout(z, 120)); r = JSON.parse(window.doPost({ postData: { contents: body } }).text); }
      else { const res = await fetch(cfg.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, redirect: 'follow' }); r = await res.json(); }
    } catch (e) { r = { ok: false, code: 'network', error: 'No connection to the server. Check your internet and try again.' }; }
    if (r.ok) return r;
    if (i < tries && ['network', 'busy', 'error'].includes(r.code)) { await new Promise(z => setTimeout(z, 900 * i + Math.random() * 1500)); continue; }
    throw Object.assign(new Error(r.error), { code: r.code });
  }
}
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('practice:' + k)) ?? d; } catch { return d; } }, set(k, v) { try { v === undefined ? localStorage.removeItem('practice:' + k) : localStorage.setItem('practice:' + k, JSON.stringify(v)); } catch { /* private window: carry on without it */ } } };

/* ---------- Moving between pages ---------- */
let route = null, render = () => {};
export const linkTo = p => demo ? '#' : location.origin + location.pathname + (Object.keys(p).length ? '?' + new URLSearchParams(p) : '');
export function go(p) { if (demo) route = p; else history.pushState(null, '', linkTo(p)); render(p); }
export function startRouter(fn) { render = fn; const cur = () => demo ? (route || {}) : Object.fromEntries(new URLSearchParams(location.search)); if (!demo) addEventListener('popstate', () => fn(cur())); fn(cur()); }
export async function copy(text, btn) { const old = btn.textContent; let ok = true; try { await navigator.clipboard.writeText(text); } catch { ok = false; const t = h('textarea', { value: text, style: 'position:fixed;opacity:0' }); document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch { /* shown below */ } t.remove(); } btn.textContent = ok ? 'Copied' : 'Press and hold the link to copy'; setTimeout(() => { btn.textContent = old; }, 1800); }
export function dialog(title, body, buttons) {
  const d = h('dialog', { 'aria-labelledby': 'dlg-title' }, h('h2', { id: 'dlg-title' }, title), body, h('div', { class: 'row end' }, buttons.map(b => h('button', { type: 'button', class: b.cls || 'ghost', onclick: async ev => { if (!b.run) return d.close(); const t = ev.currentTarget; t.disabled = true; try { if (await b.run(d) !== false) d.close(); } catch (e) { d.querySelector('.err')?.remove(); d.querySelector('.row.end').before(h('p', { class: 'err', role: 'alert' }, e.message)); } t.disabled = false; } }, b.text))));
  d.addEventListener('close', () => d.remove()); document.body.append(d); d.showModal(); return d;
}

/* ---------- Brand ---------- */
export const wordmark = (tag = 'span') => h(tag, { class: 'wordmark' }, 'Practice Aman(n)zing.ly');
// The BnA logo files, never redrawn or recoloured. The reversed version is for Biru Aman and dark backgrounds.
export const logo = (kind = 'logo', onBlue) => h('picture', { class: 'brand-' + kind }, !onBlue && h('source', { srcset: `brand/${kind}-reversed.png`, media: '(prefers-color-scheme: dark)' }), h('img', { src: `brand/${kind}${onBlue ? '-reversed' : ''}.png`, alt: 'Belajar ngan Aman', width: kind === 'logo' ? 900 : 340, height: kind === 'logo' ? 168 : 192 }));
// The rainbow bands from the brand's social posts.
export const bands = () => h('div', { class: 'bands-art', 'aria-hidden': 'true', html: `<svg viewBox="0 0 760 300" preserveAspectRatio="none">${['#FF6B6B', '#FFB84D', '#FFE066', '#6BCB77', '#85B3DB', '#B28DFF'].map((c, i) => `<polygon points="0,${153 + 24 * i} 760,${36 * i} 760,${36 * i + 24} 0,${177 + 24 * i}" fill="${c}"/>`).join('')}</svg>` });
export const meter = (pct, label) => h('div', { class: 'meter', role: 'img', 'aria-label': label || pct + '%' }, h('i', { style: `width:${Math.max(0, Math.min(100, pct))}%` }));
