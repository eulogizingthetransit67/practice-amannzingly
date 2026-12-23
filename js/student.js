import { h, addPics, add, fill, show, R, rich, table, chart, api, store, go, linkTo, dialog, wordmark, prism, RAINBOW, copy, demo, tutor } from './lib.js';

const S = {
  en: { q: 'questions', q1: 'question', min: 'minutes', notime: 'No time limit', name: 'Your name', nameHint: `So ${tutor} knows whose work this is. Use the same name every time.`, cls: 'Your class', pick: 'Choose your class', start: 'Start', resume: 'Continue where you stopped', closed: 'This test is closed', closedText: 'Ask your tutor if you still need to take it.', needName: 'Type your name first.', needCls: 'Choose your class first.',
    prev: 'Back', next: 'Next', finish: 'Finish', of: 'of', type: 'Type your answer', numHint: 'You can use a decimal point, a comma or a fraction such as 3/4.', essay: 'Write your answer here', words: 'words', atLeast: 'at least', passage: 'Reading passage', all: 'All questions', done: 'answered', undone: 'not answered', flag: 'Mark to check later', flagged: 'Marked to check',
    sureT: 'Send your answers?', sure: 'You cannot change them after this.', left: n => n === 1 ? '1 question has no answer yet.' : `${n} questions have no answer yet.`, back: 'Keep working', send: 'Send answers', sending: 'Marking your answers…', failT: 'Your answers have not been sent yet', fail: 'They are safe on this device. Check your internet, then try again.', again: 'Try again', up: 'Time is up. Sending your answers.',
    good: 'What you did well', improve: 'Room for improvement', watch: 'What happened', review: 'Your answers, one by one', yours: 'Your answer', right: 'Correct answer', noAns: 'No answer', correct: 'Correct', wrong: 'Not yet', onlyWrong: 'Only the ones to fix', copy: 'Copy the link to this result', checks: 'Quick checks', comment: 'Comments from your tutor', close: 'Close', correctOf: 'correct', toMark: 'With your tutor', took: 'minutes used', minUnit: 'min' },
  id: { q: 'soal', q1: 'soal', min: 'menit', notime: 'Tanpa batas waktu', name: 'Nama kamu', nameHint: `Supaya ${tutor} tahu ini pekerjaan siapa. Pakai nama yang sama setiap kali.`, cls: 'Kelas kamu', pick: 'Pilih kelas', start: 'Mulai', resume: 'Lanjutkan yang tadi', closed: 'Tes ini sudah ditutup', closedText: 'Hubungi tutor jika kamu masih perlu mengerjakannya.', needName: 'Isi nama kamu dulu.', needCls: 'Pilih kelas kamu dulu.',
    prev: 'Kembali', next: 'Lanjut', finish: 'Selesai', of: 'dari', type: 'Ketik jawabanmu', numHint: 'Boleh memakai koma, titik, atau pecahan seperti 3/4.', essay: 'Tulis jawabanmu di sini', words: 'kata', atLeast: 'minimal', passage: 'Bacaan', all: 'Semua soal', done: 'terjawab', undone: 'belum dijawab', flag: 'Tandai untuk dicek lagi', flagged: 'Ditandai',
    sureT: 'Kirim jawaban?', sure: 'Setelah dikirim, jawaban tidak bisa diubah.', left: n => `${n} soal belum dijawab.`, back: 'Lanjut mengerjakan', send: 'Kirim jawaban', sending: 'Memeriksa jawabanmu…', failT: 'Jawabanmu belum terkirim', fail: 'Jawabanmu aman di perangkat ini. Periksa internet, lalu coba lagi.', again: 'Coba lagi', up: 'Waktu habis. Jawabanmu sedang dikirim.',
    good: 'Yang sudah kamu kuasai', improve: 'Yang bisa ditingkatkan', watch: 'Yang terjadi', review: 'Pembahasan setiap soal', yours: 'Jawabanmu', right: 'Jawaban benar', noAns: 'Tidak dijawab', correct: 'Benar', wrong: 'Belum tepat', onlyWrong: 'Hanya yang perlu diperbaiki', copy: 'Salin tautan hasil ini', checks: 'Pemeriksaan cepat', comment: 'Komentar tutor', close: 'Tutup', correctOf: 'benar', toMark: 'Diperiksa tutor', took: 'menit dipakai', minUnit: 'menit' }
};
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const hero = (title, sub, extra) => h('header', { class: 'hero' }, prism(), h('div', { class: 'in' }, wordmark(), h('h1', {}, title), sub && h('p', {}, sub), extra));
export const errorPage = (msg, retry) => show(hero('Hmm, that did not open', msg), h('main', { class: 'narrow' }, h('div', { class: 'row' }, retry && h('button', { class: 'main', onclick: retry }, 'Try again'), h('button', { class: 'ghost', onclick: () => go({}) }, 'Go to the start page'))));
// Same seed, same order: a student who reloads the page sees the same test.
function mix(list, seed) { let s = 0; for (const c of seed) s = (Math.imul(s, 31) + c.charCodeAt(0)) >>> 0; const a = [...list]; for (let i = a.length - 1; i > 0; i--) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const j = (s >>> 10) % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const newId = () => { const b = new Uint8Array(14); crypto.getRandomValues(b); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); };

let ticking = 0;
export async function openTest(code) {
  clearInterval(ticking);
  show(h('p', { class: 'loading' }, 'Opening your test…'));
  let t; try { t = (await api('test', { code }, 3)).test; } catch (e) { return errorPage(e.message, () => openTest(code)); }
  addPics(t.pictures);
  const L = S[t.lang], key = 'draft:' + t.code; document.documentElement.lang = t.lang; document.title = t.title;
  const facts = [`${t.count} ${t.count === 1 ? L.q1 : L.q}`, t.options.minutes ? `${t.options.minutes} ${L.min}` : L.notime].join(' · ');
  const draft = store.get(key);
  if (t.closed && !draft?.pending) return show(hero(t.title, L.closed), h('main', { class: 'narrow' }, h('div', { class: 'card' }, h('p', {}, L.closedText))));
  if (draft?.pending) return send(t, L, draft);
  const name = h('input', { id: 'name', autocomplete: 'name', maxlength: 60, value: draft?.name || store.get('name', '') });
  const cls = t.groups.length > 1 && h('select', { id: 'cls' }, h('option', { value: '' }, L.pick), t.groups.map(g => h('option', { value: g, selected: g === (draft?.group || store.get('group', '')) }, g)));
  const err = h('p', { class: 'err', role: 'alert' });
  show(hero(t.title, facts, t.groups.length === 1 && h('p', {}, t.groups[0])), h('main', { class: 'narrow' }, h('form', { class: 'card', onsubmit: e => {
    e.preventDefault(); const n = name.value.trim(), g = cls ? cls.value : t.groups[0];
    if (!/[\p{L}\p{N}]/u.test(n)) { err.textContent = L.needName; return name.focus(); }
    if (!g) { err.textContent = L.needCls; return cls.focus(); }
    store.set('name', n); store.set('group', g);
    const d = draft && draft.name === n ? { ...draft, group: g } : { id: newId(), name: n, group: g, answers: {}, times: {}, flags: {}, at: 0, started: Date.now() };
    store.set(key, d); run(t, L, d, key);
  } }, h('label', { for: 'name' }, L.name), name, h('p', { class: 'hint' }, L.nameHint), cls && [h('label', { for: 'cls' }, L.cls), cls], err, h('button', { class: 'main' }, draft ? L.resume : L.start))));
}

export const optionsOf = (q, seed) => { const o = q.o.map((text, i) => ({ text, i })); return seed && !q.fixed ? mix(o, seed + q.id) : o; };
export const passage = (p, L) => h('section', { class: 'passage', 'aria-label': L?.passage || 'Reading passage', tabindex: 0 }, h('h2', {}, p.title), R(p.text));
const figure = q => [q.tb && table(q.tb), q.ch && chart(q.ch)];

function run(t, L, d, key) {
  // Questions that share a passage stay together; otherwise the order is mixed.
  let blocks = []; t.questions.forEach(q => { const b = q.p && blocks.find(x => x.p === q.p); b ? b.q.push(q) : blocks.push({ p: q.p, q: [q] }); });
  if (t.options.shuffle) blocks = mix(blocks, d.id).map(b => b);
  const qs = blocks.flatMap(b => b.q), seed = t.options.shuffle ? d.id : '';
  const save = () => store.set(key, d), has = q => d.answers[q.id] !== undefined && String(d.answers[q.id]).trim() !== '';
  let since = Date.now(), finished = false;
  const lap = () => { const q = qs[d.at], n = Date.now(); if (q && !document.hidden) d.times[q.id] = (d.times[q.id] || 0) + Math.min(1800, (n - since) / 1000); since = n; };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { const q = qs[d.at]; if (q && !finished) { d.times[q.id] = (d.times[q.id] || 0) + (Date.now() - since) / 1000; save(); } } since = Date.now(); });
  const clock = h('span', { class: 'clock', role: 'timer' }), bar = h('div', { class: 'spectrum', role: 'navigation', 'aria-label': L.all }), body = h('div', { class: 'stage' });
  const end = t.options.minutes ? d.started + t.options.minutes * 60e3 : 0;
  const finish = () => { if (finished) return; lap(); finished = true; clearInterval(ticking); document.querySelectorAll('dialog').forEach(x => x.close()); d.pending = true; d.seconds = Math.round((Date.now() - d.started) / 1000); if (end) d.seconds = Math.min(d.seconds, t.options.minutes * 60); save(); send(t, L, d); };
  const tick = () => { if (!clock.isConnected && !finished) return clearInterval(ticking); if (!end) return; const s = Math.max(0, Math.round((end - Date.now()) / 1000)); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; clock.classList.toggle('low', s < 60); if (!s) finish(); };
  const paint = () => fill(bar, ...qs.map((q, i) => h('button', { type: 'button', class: (has(q) ? 'on ' : '') + (d.flags[q.id] ? 'flag ' : '') + (i === d.at ? 'now' : ''), style: `--c:${RAINBOW[Math.floor(i / qs.length * 6)]}`, 'aria-label': `${i + 1}, ${has(q) ? L.done : L.undone}${d.flags[q.id] ? ', ' + L.flagged : ''}`, 'aria-current': i === d.at ? 'step' : null, onclick: () => move(i) }, String(i + 1))));
  const move = i => { lap(); d.at = Math.max(0, Math.min(qs.length - 1, i)); save(); question(); };
  const ask = () => { lap(); const n = qs.filter(q => !has(q)).length; dialog(L.sureT, h('div', {}, n > 0 && h('p', {}, h('strong', {}, L.left(n))), h('p', {}, L.sure)), [{ text: L.back }, { text: L.send, cls: 'main', run: () => { finish(); } }]); };
  function question() {
    const q = qs[d.at], set = v => { d.answers[q.id] = v; save(); paint(); };
    let input;
    if (q.t === 'mcq') input = h('fieldset', { class: 'options' }, h('legend', { class: 'sr' }, `${d.at + 1}`), optionsOf(q, seed).map((o, k) => h('label', { class: 'opt' }, h('input', { type: 'radio', name: 'opt', value: String(o.i), checked: String(d.answers[q.id]) === String(o.i), onchange: () => set(String(o.i)) }), h('b', {}, 'ABCDEFGH'[k]), R(o.text, '', 'span'))));
    else if (q.t === 'essay') { const wc = h('p', { class: 'hint', 'aria-live': 'off' }), cnt = v => { wc.textContent = `${(v.match(/\S+/g) || []).length} ${L.words} (${L.atLeast} ${q.min})`; }; input = h('div', {}, h('textarea', { id: 'ans', rows: 14, maxlength: 12000, 'aria-label': L.essay, placeholder: L.essay, value: d.answers[q.id] || '', oninput: e => { set(e.target.value); cnt(e.target.value); } }), wc); cnt(d.answers[q.id] || ''); }
    else input = h('div', { class: 'short' }, h('label', { for: 'ans' }, L.type), h('div', { class: 'row' }, h('input', { id: 'ans', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: 80, inputmode: q.num ? 'text' : null, value: d.answers[q.id] || '', oninput: e => set(e.target.value), onkeydown: e => { if (e.key === 'Enter' && d.at < qs.length - 1) move(d.at + 1); } }), q.unit && h('span', {}, q.unit)), q.num && h('p', { class: 'hint' }, L.numHint));
    const last = d.at === qs.length - 1, p = q.p && t.passages[q.p];
    const card = h('section', { class: 'question' }, h('p', { class: 'count', tabindex: -1 }, `${d.at + 1} ${L.of} ${qs.length}`), h('div', { class: 'prompt' }, R(q.q), figure(q)), input,
      h('div', { class: 'row nav' }, h('button', { type: 'button', class: 'ghost', disabled: d.at === 0, onclick: () => move(d.at - 1) }, L.prev), h('button', { type: 'button', class: 'link', 'aria-pressed': String(!!d.flags[q.id]), onclick: () => { d.flags[q.id] = !d.flags[q.id]; save(); question(); } }, d.flags[q.id] ? L.flagged : L.flag), last ? h('button', { type: 'button', class: 'main', onclick: ask }, L.finish) : h('button', { type: 'button', class: 'main', onclick: () => move(d.at + 1) }, L.next)));
    const old = body.querySelector('.passage'), keep = old && old.dataset.p === q.p ? old.scrollTop : 0;
    const ps = p && passage(p, L); if (ps) ps.dataset.p = q.p;
    body.className = 'stage' + (p ? ' split' : ''); fill(body, ...[ps, card].filter(Boolean)); if (ps) ps.scrollTop = keep;
    paint(); bar.querySelector('.now')?.scrollIntoView({ block: 'nearest', inline: 'center' }); if (!p || innerWidth > 860) scrollTo(0, 0); else if (keep || old) card.scrollIntoView(); card.querySelector('.count').focus({ preventScroll: true });
  }
  show(h('header', { class: 'bar' }, h('div', { class: 'in' }, h('strong', {}, t.title), end > 0 && clock, h('button', { type: 'button', class: 'ghost small', onclick: ask }, L.finish)), bar), h('main', { class: 'wide' }, body));
  question(); tick(); ticking = setInterval(tick, 500);
}

async function send(t, L, d) {
  show(hero(L.sending, t.title));
  try {
    const { result } = await api('submit', { attemptId: d.id, code: t.code, name: d.name, group: d.group, answers: d.answers, times: d.times, seconds: d.seconds }, 6);
    store.set('draft:' + t.code); go({ r: result.id });
  } catch (e) {
    show(hero(L.failT, e.code === 'closed' ? e.message : L.fail), h('main', { class: 'narrow' }, h('button', { class: 'main', onclick: () => send(t, L, d) }, L.again)));
  }
}

export async function openResult(id) {
  show(h('p', { class: 'loading' }, 'Opening your result…'));
  let r; try { r = (await api('result', { id }, 3)).result; } catch (e) { return errorPage(e.message, () => openResult(id)); }
  addPics(r.pictures); document.documentElement.lang = r.lang; document.title = r.title;
  const L = S[r.lang], f = r.feedback, link = linkTo({ r: r.id });
  const num = r.total ? h('div', { class: 'score' }, h('b', {}, `${r.percent}%`), h('span', {}, `${r.right} ${L.of} ${r.total} ${L.correctOf}`)) : r.band !== '' ? h('div', { class: 'score' }, h('b', {}, `Band ${r.band}`)) : null;
  const nb = r.total && r.band !== '' ? h('p', {}, `Writing: Band ${r.band}`) : null;
  show(h('header', { class: 'hero result' }, prism(), h('div', { class: 'in' }, wordmark(), num, h('h1', {}, f.headline), h('p', {}, f.summary), nb, h('p', { class: 'dim' }, [r.title, r.group, `${r.minutes} ${L.minUnit}`].join(' · ')))),
    h('main', { class: 'wide' }, report(r, L), items(r, L), !demo && h('p', { class: 'foot' }, h('button', { class: 'ghost', onclick: e => copy(link, e.currentTarget) }, L.copy))));
}
const inlineCap = s => h('strong', {}, cap(s));
export function report(r, L = S[r.lang]) {
  const f = r.feedback, goodN = f.notes.filter(n => n.good), badN = f.notes.filter(n => !n.good); if (!r.total) return null;
  const many = new Set([...f.strengths, ...f.improve].map(s => s.lesson)).size > 1;
  const pips = s => h('span', { class: 'pips', role: 'img', 'aria-label': `${s.right} ${L.of} ${s.total}` }, s.total <= 10 ? Array.from({ length: s.total }, (_, i) => h('i', { class: i < s.right ? 'y' : '' })) : `${s.right}/${s.total}`);
  return h('div', { class: 'report' },
    h('section', { class: 'good' }, h('h2', {}, L.good), f.strengths.map(s => h('article', {}, inlineCap(s.skill), pips(s), many && h('small', {}, s.lesson), h('p', {}, s.text))), goodN.map(n => h('p', {}, n.text))),
    h('section', { class: 'fix' }, h('h2', {}, L.improve), f.improve.map(s => h('article', {}, inlineCap(s.skill), pips(s), many && h('small', {}, s.lesson), h('p', {}, s.tip), s.why.length > 0 && h('ul', {}, s.why.map(w => h('li', { html: rich(w, true) }))))), badN.map(n => h('p', {}, n.text)), f.next && h('p', { class: 'next' }, f.next)));
}
export function items(r, L = S[r.lang], teacher) {
  const auto = r.items.filter(i => i.t), box = h('div', { class: 'items' }); if (!auto.length) return null;
  const only = h('input', { type: 'checkbox', id: 'only', onchange: () => box.classList.toggle('only', only.checked) }), seen = {};
  auto.forEach((i) => {
    const n = r.items.indexOf(i) + 1, state = i.ok === null ? 'mark' : i.ok ? 'ok' : 'no', P = i.p && !seen[i.p] && r.passages[i.p]; if (i.p) seen[i.p] = 1;
    if (P) add(box, h('details', { class: 'pass' }, h('summary', {}, `${L.passage}: ${P.title}`), R(P.text)));
    add(box, h('article', { class: 'item ' + state },
      h('header', {}, h('b', {}, String(n)), h('span', { class: 'tag' }, i.ok === null ? (i.mark ? `Band ${i.mark.band}` : L.toMark) : i.blank ? L.noAns : i.ok ? L.correct : L.wrong), h('small', {}, cap(i.skill), teacher && i.s ? ` · ${i.s} s` : '')),
      R(i.q), figure(i),
      i.t === 'mcq' && h('ul', { class: 'key' }, i.o.map((o, k) => h('li', { class: (k === i.key ? 'right ' : '') + (String(k) === String(i.a) && k !== i.key ? 'mine' : '') }, h('span', { class: 'rich', html: rich(o, true) }), (k === i.key || String(k) === String(i.a)) && h('small', {}, [k === i.key && L.right, String(k) === String(i.a) && L.yours].filter(Boolean).join(' · '))))),
      i.t === 'short' && h('dl', {}, h('dt', {}, L.yours), h('dd', {}, i.blank ? L.noAns : i.a), h('dt', {}, L.right), h('dd', {}, i.key)),
      i.t === 'essay' && [h('div', { class: 'essay' }, i.a || L.noAns), i.checks && h('div', { class: 'checks' }, h('strong', {}, L.checks), h('ul', {}, i.checks.map(c => h('li', { class: c.ok ? 'y' : 'n' }, c.text)))), i.mark && h('div', { class: 'mark' }, h('p', { class: 'bands' }, ['Task', 'Coherence', 'Vocabulary', 'Grammar'].map((c, k) => h('span', {}, c + ' ', h('b', {}, String(i.mark.bands[k]))))), i.mark.comment && h('div', {}, h('strong', {}, L.comment), h('p', { class: 'essay' }, i.mark.comment))), teacher && teacher(i)],
      i.why && h('p', { class: 'why', html: rich(i.why, true) }), i.x && R(i.x, 'exp')));
  });
  return h('section', { class: 'review' }, h('div', { class: 'row between' }, h('h2', {}, L.review), auto.some(i => i.ok === false) && auto.some(i => i.ok) && h('label', { class: 'check', for: 'only' }, only, L.onlyWrong)), box);
}
