// The tutor's own questions: the list, the form to add or change one, and the live preview.
import { h, add, fill, R, rich, table, chart, dialog, addPics } from './lib.js';
import { importPage } from './import.js';

export const numText = n => String(Math.abs(n) >= 1 ? Math.round(n * 1000) / 1000 : Number(n.toPrecision(4)));
// One question with its answer and explanation, as the tutor sees it.
export function questionBody(q, passages) {
  const p = q.p && passages[q.p];
  return [p && h('details', {}, h('summary', {}, 'Passage: ' + p.title), R(p.text)), R(q.q), q.tb && table(q.tb), q.ch && chart(q.ch),
    q.t === 'mcq' && h('ul', { class: 'key' }, q.o.map((o, k) => h('li', { class: k === q.a ? 'right' : '' }, h('span', { class: 'rich', html: rich(o, true) }), k === q.a && h('small', {}, 'Correct answer'), q.w?.[k] && h('small', { class: 'note' }, h('span', { class: 'rich', html: rich(q.w[k], true) }))))),
    q.t === 'short' && h('p', {}, 'Answer: ', h('strong', {}, q.n !== undefined ? numText(q.n) + (q.unit ? ' ' + q.unit : '') : q.a.join(' / ')), q.tol >= 1e-4 && ` (anything within ${numText(q.tol)} is accepted)`),
    q.t === 'essay' && h('p', { class: 'hint' }, `Task ${q.task}, at least ${q.min} words. You mark this one yourself.`), q.note && h('details', {}, h('summary', {}, 'Marking notes (only you see these)'), R(q.note)), q.x && R(q.x, 'exp')];
}

let F = null, ctx = null, showForm = false, showImport = false;
const lessonsOf = s => s.topics.flatMap(t => t.lessons), subj = id => ctx.bank().subjects.find(s => s.id === id);
const emptyOptions = sid => Array.from({ length: ['chem', 'utbk'].includes(sid) ? 5 : 4 }, () => ({ text: '', why: '' }));
const fresh = sid => ({ id: null, subject: sid, lesson: '', newLesson: '', topic: '', skill: '', newSkill: '', tip: '', type: 'mcq', text: '', options: emptyOptions(sid), right: -1, keepOrder: false, notes: false, number: '', unit: '', tolerance: '', accept: '', task: 2, min: '', explanation: '', level: 2, passage: { id: '', title: '', text: '' }, keepFigure: true, more: sid === 'ier' });

export function editQuestion(c, id) {
  ctx = c; const q = ctx.bank().q[id], sid = q.l.split('.')[0], p = q.p ? ctx.bank().passages[q.p] : null;
  F = { ...fresh(sid), id, lesson: q.l, skill: q.s, type: q.t === 'short' ? (q.n !== undefined ? 'number' : 'words') : q.t, text: q.q, explanation: q.x || '', level: q.d || 1, keepOrder: !!q.fixed, passage: { id: q.p || '', title: p?.title || '', text: p?.text || '' }, figure: !!(q.tb || q.ch), tb: q.tb, ch: q.ch, more: !!q.p };
  if (q.t === 'mcq') Object.assign(F, { options: q.o.map((text, k) => ({ text, why: q.w?.[k] || '' })), right: q.a, notes: Object.keys(q.w || {}).length > 0 });
  if (q.n !== undefined) Object.assign(F, { number: String(q.n), unit: q.unit || '', tolerance: q.tol ? String(q.tol) : '' });
  if (Array.isArray(q.a)) F.accept = q.a.join('\n');
  if (q.t === 'essay') Object.assign(F, { task: q.task, min: q.min });
  showForm = true; showImport = false;
}
export const openList = () => { showForm = showImport = false; };

export function questionsTab(main, c) {
  ctx = c;
  if (!ctx.own()) return add(main, h('h1', {}, 'My questions'), updateSteps('One step left: update the code in your Google Sheet.'));
  if (showImport) return importPage(main, ctx, () => { showImport = false; ctx.draw(); });
  if (!ctx.pictures() && !showForm) add(main, updateSteps('To use pictures and your short link, update the code in your Google Sheet.'));
  showForm ? form(main) : list(main);
}

export const updateSteps = (lead, extra) => h('div', { class: 'suggest steps' }, h('div', {}, h('p', {}, h('strong', {}, lead)), h('ol', {}, ['Open your Google Sheet, then Extensions > Apps Script.', 'Replace all of the code with the new PracticeAmannzingly.gs, and save.', ...(extra || []), 'Choose Deploy > Manage deployments and press the pencil.', 'Under Version choose "New version", then press Deploy.', 'Come back here and refresh this page.'].map(t => h('li', {}, t))), h('p', {}, 'Your tests, students and results stay as they are.')));

/* ---------- List ---------- */
function list(main) {
  const bank = ctx.bank(), all = Object.entries(bank.q), mine = all.filter(([, q]) => q.own === 'active'), gone = all.filter(([, q]) => q.own === 'removed');
  const row = ([id, q]) => h('details', { class: 'prev' }, h('summary', {}, h('span', { class: 'rich', html: rich(q.q.replace(/\n+/g, ' '), true) }), q.from && h('small', {}, 'Your version')), h('div', {}, questionBody(q, bank.passages),
    h('div', { class: 'row' }, q.own === 'active' ? [h('button', { class: 'ghost small', onclick: () => { editQuestion(ctx, id); ctx.draw(); } }, 'Edit'), h('button', { class: 'ghost small danger', onclick: () => remove(id, q) }, 'Remove')] : h('button', { class: 'ghost small', onclick: () => status(id, 'active', 'Back in the pool.') }, 'Put back in the pool'))));
  add(main, h('div', { class: 'row between' }, h('h1', {}, 'My questions'), h('div', { class: 'row' }, h('button', { class: 'ghost', onclick: () => { showImport = true; ctx.draw(); } }, 'Import questions'), h('button', { class: 'main', onclick: () => { F ||= fresh('chem'); if (F.id) F = fresh(F.subject); showForm = true; ctx.draw(); } }, 'Add a question'))),
    h('p', { class: 'hint' }, 'Questions you add join the pool under New test straight away. To correct a built-in question, tick its lesson under New test, open the question and press Edit.'));
  if (!mine.length) add(main, h('p', { class: 'empty' }, 'You have not added any questions yet.'));
  bank.subjects.forEach(s => lessonsOf(s).forEach(l => { const its = mine.filter(([, q]) => q.l === l.id); if (its.length) add(main, h('section', { class: 'preview' }, h('h3', {}, l.name, ' ', h('small', {}, s.name)), its.map(row))); }));
  if (gone.length) add(main, h('details', { class: 'gone-list' }, h('summary', {}, `Removed (${gone.length})`), gone.map(row)));
}
async function status(id, st, msg) { const r = await ctx.call('setQuestionStatus', { id, status: st }); ctx.setBank(r.bank); ctx.draw(); ctx.toast(msg); }
const remove = (id, q) => dialog('Remove this question?', h('p', {}, 'It leaves the pool, so new tests cannot use it. Tests and results that already have it stay the same.', q.from && ' The original built-in question comes back.'), [{ text: 'Keep it' }, { text: 'Remove', cls: 'danger', run: () => status(id, 'removed', 'Removed from the pool.') }]);

/* ---------- Writing help ---------- */
// Shrinks a picture to fit in the Sheet and to load quickly on a phone.
async function shrink(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try { img.src = url; await img.decode(); } catch { throw new Error('This file cannot be opened as a picture. Save it as JPG or PNG and try again.'); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
  const w = img.naturalWidth || 800, ht = img.naturalHeight || 600, c = document.createElement('canvas'), g = c.getContext('2d');
  for (const max of [1100, 900, 700, 520]) {
    const k = Math.min(1, max / Math.max(w, ht)); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(ht * k));
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    for (const [type, q] of [['image/png'], ['image/webp', .85], ['image/jpeg', .85], ['image/webp', .65], ['image/jpeg', .65]]) { const d = c.toDataURL(type, q); if (d.startsWith('data:' + type) && d.length <= 120000) return d; }
  }
  throw new Error('This picture is too detailed to store. Crop it to the part students need.');
}
async function picture(file) {
  const e = field; if (!file || !e?.isConnected) return;
  if (!ctx.pictures()) return ctx.toast('Pictures need the newest code in your Google Sheet. The steps are on the Questions page.');
  ctx.toast('Adding the picture…');
  try {
    const data = await shrink(file), { id } = await ctx.call('savePicture', { data }); addPics({ [id]: data });
    const at = Math.min(e.selectionEnd, e.value.length), solo = e.rows > 1, before = solo && at > 0 && e.value[at - 1] !== '\n' ? '\n\n' : '', after = solo && e.value[at] && e.value[at] !== '\n' ? '\n\n' : '';
    if (!e.isConnected) return ctx.toast('The form changed while the picture was loading. Please add it again.');
    e.setRangeText(`${before}[[pic:${id}|picture]]${after}`, at, at, 'end'); e.dispatchEvent(new Event('input', { bubbles: true })); ctx.toast('Picture added. You can see it in the preview.');
  } catch (x) { ctx.toast(x.message); }
}
let field = null;                                                   // the text box the formula buttons write to
const inMath = (v, at) => (v.slice(0, at).replace(/\\\$/g, '  ').match(/\$/g) || []).length % 2 === 1;
function put(kind) {
  const e = field; if (!e?.isConnected) return;
  const a = e.selectionStart, b = e.selectionEnd, sel = e.value.slice(a, b), m = inMath(e.value, a), w = x => m ? x : `$${x}$`;
  const plain = { times: ['×', '\\times '], arrow: [' → ', ' -> '], eq: ['$\\ce{<=>}$', ' <=> '], delta: ['Δ', '\\Delta '], deg: ['°', '^\\circ '], dollar: ['\\$', '\\$'] };
  let text, mark;                                                   // mark: the part to select afterwards, so typing replaces it
  if (plain[kind]) { text = plain[kind][m ? 1 : 0]; }
  else if (kind === 'chem') { mark = sel || 'H2O'; text = w(`\\ce{${mark}}`); }
  else if (kind === 'sup') { mark = '2'; text = w((sel || (m ? '' : 'x')) + '^{2}'); }
  else if (kind === 'sub') { mark = '1'; text = w((sel || (m ? '' : 'x')) + '_{1}'); }
  else if (kind === 'frac') { mark = sel || 'a'; text = w(`\\frac{${mark}}{b}`); }
  else if (kind === 'root') { mark = sel || 'x'; text = w(`\\sqrt{${mark}}`); }
  else if (kind === 'bold') { mark = sel || 'bold'; text = `**${mark}**`; }
  e.focus(); e.setRangeText(text, a, b, 'end');
  if (mark) { const i = a + (kind === 'sup' || kind === 'sub' ? text.lastIndexOf(mark) : text.indexOf(mark)); e.setSelectionRange(i, i + mark.length); }
  e.dispatchEvent(new Event('input', { bubbles: true }));
}
const TOOLS = [['chem', 'H₂O', 'Chemical formula or equation'], ['sup', 'x²', 'Power'], ['sub', 'x₁', 'Subscript'], ['frac', 'a/b', 'Fraction'], ['root', '√', 'Square root'], ['times', '×', 'Times'], ['arrow', '→', 'Arrow'], ['eq', '⇌', 'Equilibrium arrow'], ['delta', 'Δ', 'Delta'], ['deg', '°', 'Degree'], ['dollar', '$', 'Dollar sign'], ['bold', 'B', 'Bold']];
const toolbar = () => h('div', { class: 'tools', role: 'toolbar', 'aria-label': 'Formulas and symbols' }, TOOLS.map(([k, t, n]) => h('button', { type: 'button', title: n, 'aria-label': n, onmousedown: e => e.preventDefault(), onclick: () => put(k) }, t)), pickPicture());
const pickPicture = () => { const f = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: () => { picture(f.files[0]); f.value = ''; } }); return [f, h('button', { type: 'button', onmousedown: e => e.preventDefault(), onclick: () => f.click() }, 'Picture')]; };
// Finds a formula that cannot be shown, before it reaches a student.
function badMath(s) {
  const parts = String(s || '').replace(/\[\[pic:[^\]]*\]\]/g, '').replace(/\\\$/g, '').split('$');
  if (parts.length % 2 === 0) return 'There is a single $ sign. $ starts and ends a formula. For money, use the $ button.';
  for (let i = 1; i < parts.length; i += 2) try { katex.renderToString(parts[i], { throwOnError: true, strict: false }); } catch { return `This formula cannot be shown: ${parts[i]}`; }
  return '';
}

/* ---------- Form ---------- */
function form(main) {
  const S = subj(F.subject), L = lessonsOf(S).find(l => l.id === F.lesson), isNew = F.lesson === 'new', skillNew = F.skill === 'new' || isNew || (L && !Object.keys(L.skills).length);
  const redraw = () => { const y = scrollY; ctx.draw(); scrollTo(0, y); };
  const view = h('div', {}), err = h('p', { class: 'err', role: 'alert' });
  const paint = () => {
    err.textContent = '';
    const opts = F.options.map((o, i) => ({ ...o, i })).filter(o => o.text.trim()), num = Number(String(F.number).replace(',', '.'));
    const q = { t: F.type === 'number' || F.type === 'words' ? 'short' : F.type, q: F.text || '*Your question appears here.*', x: F.explanation, o: opts.map(o => o.text), a: opts.findIndex(o => o.i === F.right), w: Object.fromEntries(opts.map((o, k) => [k, F.notes && o.i !== F.right ? o.why : ''])), tb: F.keepFigure && F.tb, ch: F.keepFigure && F.ch, task: F.task, min: F.min || (F.task === 1 ? 150 : 250) };
    const answer = F.type === 'number' ? h('p', {}, 'Answer: ', h('strong', {}, `${F.number && Number.isFinite(num) ? num : F.number || '…'} ${F.unit}`)) : F.type === 'words' ? h('p', {}, 'Accepted: ', h('strong', {}, F.accept.split('\n').filter(x => x.trim()).join(' / ') || '…')) : null;
    const passageText = F.passage.id && (F.passage.id === 'new' ? F.passage : { ...ctx.bank().passages[F.passage.id], ...(F.passage.text && { title: F.passage.title, text: F.passage.text }) });
    fill(view, passageText && h('details', {}, h('summary', {}, 'Passage: ' + (passageText.title || 'untitled')), R(passageText.text || '')), answer ? [questionBody({ ...q, t: '', x: '' }, {}), answer, F.explanation && R(F.explanation, 'exp')] : questionBody(q, {}));
  };
  const set = (k, again) => e => { F[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; again ? redraw() : paint(); };
  const box = (id, k, props = {}) => h('textarea', { id, rows: 3, value: F[k], oninput: set(k), onfocus: e => { field = e.target; }, ...props });
  const line = (id, k, props = {}) => h('input', { id, value: F[k], autocomplete: 'off', oninput: set(k), ...props });
  const sel = (id, value, items, onchange) => h('select', { id, onchange }, items.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t)));

  const lessonSel = h('select', { id: 'q-lesson', onchange: e => { F.lesson = e.target.value; F.skill = ''; redraw(); } }, h('option', { value: '', selected: !F.lesson }, 'Choose a lesson'), S.topics.map(t => h('optgroup', { label: t.name }, t.lessons.map(l => h('option', { value: l.id, selected: l.id === F.lesson }, l.name)))), h('option', { value: 'new', selected: isNew }, 'New lesson…'));
  const kinds = [['mcq', 'Multiple choice'], ['number', 'Number'], ['words', 'Word or phrase'], ...(F.subject === 'iew' ? [['essay', 'Essay']] : [])];

  const answers = {
    mcq: () => [h('p', { class: 'label' }, 'Options'), h('p', { class: 'hint' }, 'Mark the correct one. Leave boxes empty if you need fewer.'),
      F.options.map((o, i) => h('div', { class: 'opt-row' }, h('input', { type: 'radio', name: 'right', 'aria-label': `Option ${'ABCDEFGH'[i]} is correct`, checked: F.right === i, onchange: () => { F.right = i; F.notes ? redraw() : paint(); } }), h('b', {}, 'ABCDEFGH'[i]),
        h('div', {}, h('textarea', { rows: 1, 'aria-label': `Option ${'ABCDEFGH'[i]}`, value: o.text, onfocus: e => { field = e.target; }, oninput: e => { o.text = e.target.value; paint(); } }), F.notes && F.right !== i && h('textarea', { rows: 1, class: 'why-in', 'aria-label': `Note for option ${'ABCDEFGH'[i]}`, placeholder: 'Why a student might choose this (optional)', value: o.why, onfocus: e => { field = e.target; }, oninput: e => { o.why = e.target.value; paint(); } })))),
      h('div', { class: 'row' }, F.options.length < 8 && h('button', { type: 'button', class: 'link', onclick: () => { F.options.push({ text: '', why: '' }); redraw(); } }, 'Add an option'), F.subject === 'ier' && h('button', { type: 'button', class: 'link', onclick: () => { F.options = ['True', 'False', 'Not Given'].map(text => ({ text, why: '' })); F.right = -1; F.keepOrder = true; redraw(); } }, 'Use True / False / Not Given')),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: F.notes, onchange: set('notes', true) }), 'Explain the wrong options (students who choose one see its note)'),
      h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: F.keepOrder, onchange: set('keepOrder') }), 'Always show the options in this order')],
    number: () => [h('div', { class: 'grid3' }, h('div', {}, h('label', { for: 'q-num' }, 'Correct answer'), line('q-num', 'number', { placeholder: '0.25', maxlength: 40 })), h('div', {}, h('label', { for: 'q-unit' }, 'Unit (optional)'), line('q-unit', 'unit', { placeholder: 'mol/L', maxlength: 20 })), h('div', {}, h('label', { for: 'q-tol' }, 'Accept within (optional)'), line('q-tol', 'tolerance', { placeholder: '0.01', maxlength: 20 }))),
      h('p', { class: 'hint' }, 'Write 1250, not 1.250. Students can type 0.25, 0,25 or 1/4. "Accept within" is for rounding: 0.01 also accepts 0.24 to 0.26.')],
    words: () => [h('label', { for: 'q-acc' }, 'Accepted answers, one on each line'), h('textarea', { id: 'q-acc', rows: 3, value: F.accept, oninput: set('accept') }), h('p', { class: 'hint' }, 'The first one is shown as the correct answer. Capital letters and full stops do not matter.')],
    essay: () => [h('div', { class: 'grid3' }, h('div', {}, h('label', { for: 'q-task' }, 'Task'), sel('q-task', F.task, [[1, 'Task 1'], [2, 'Task 2']], e => { F.task = +e.target.value; paint(); })), h('div', {}, h('label', { for: 'q-min' }, 'Minimum words'), line('q-min', 'min', { type: 'number', min: 20, max: 1000, placeholder: F.task === 1 ? '150' : '250' })))]
  };
  const own = F.passage.id === 'new' || ctx.bank().passages[F.passage.id]?.own, choices = Object.entries(ctx.bank().passages).filter(([k, p]) => p.own ? p.own === F.subject : k.startsWith(F.subject + '-'));
  const save = async (e, again) => {
    const b = e.currentTarget; err.textContent = '';
    const say = m => { err.textContent = m; };
    if (!F.lesson) return say('Choose a lesson first.');
    if (isNew && !F.newLesson.trim()) return say('Type a name for the new lesson.');
    if (!F.skill && !skillNew) return say('Choose the skill it tests, or make a new one.');
    if (!F.text.trim()) return say('Type the question.');
    if (F.type === 'mcq' && !F.options[F.right]?.text.trim()) return say('Mark which option is correct.');
    for (const [n, t] of [['Question', F.text], ['Explanation', F.explanation], ...(F.type === 'mcq' ? F.options.flatMap((o, i) => [['Option ' + 'ABCDEFGH'[i], o.text], ['Note ' + 'ABCDEFGH'[i], F.notes ? o.why : '']]) : []), ...(own ? [['Passage', F.passage.text]] : [])]) { const m = badMath(t); if (m) return say(`${n}: ${m}`); }
    const all = main.querySelectorAll('.save button'); all.forEach(x => { x.disabled = true; }); const label = b.textContent; b.textContent = 'Saving…';
    try {
      const { tb, ch, figure, more, notes, id, ...q } = F; q.newSkill = skillNew ? F.newSkill : ''; if (!notes) q.options = q.options.map(o => ({ text: o.text }));
      const r = await ctx.call('saveQuestion', { id: id || undefined, question: q }), s = r.bank.q[r.id]; ctx.setBank(r.bank, id, r.id);
      const where = lessonsOf(subj(q.subject)).find(l => l.id === s.l).name;
      F = again ? { ...fresh(q.subject), lesson: s.l, skill: s.s, type: q.type, level: q.level, notes, more, passage: { id: s.p || '', title: '', text: '' } } : null;
      showForm = again; ctx.draw(); scrollTo(0, 0); ctx.toast(id ? 'Saved.' : `Added to ${where}.`); if (again) document.getElementById('q-text').focus();
    } catch (x) { say(x.code === 'network' ? 'No connection. Your question is still here. Check your internet and try again.' : x.message); b.textContent = label; all.forEach(y => { y.disabled = false; }); }
  };

  const files = e => [...((e.clipboardData || e.dataTransfer)?.files || [])].filter(f => f.type.startsWith('image/'));
  const drop = e => { const f = files(e)[0]; if (!f || e.clipboardData?.getData('text/plain')) return; e.preventDefault(); if (e.target.matches?.('textarea')) field = e.target; picture(f); };
  const left = h('section', { class: 'qform', onpaste: drop, ondrop: drop, ondragover: e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); } },
    h('div', { class: 'grid2' }, h('div', {}, h('label', { for: 'q-sub' }, 'Subject'), sel('q-sub', F.subject, ctx.bank().subjects.map(s => [s.id, s.name]), e => { const was = F.subject; F.subject = e.target.value; F.lesson = F.skill = ''; F.passage = { id: '', title: '', text: '' }; if (F.type === 'essay') F.type = 'mcq'; if (F.options.every(o => !o.text)) F.options = emptyOptions(F.subject); if (F.subject === 'ier' && was !== 'ier') F.more = true; redraw(); })), h('div', {}, h('label', { for: 'q-lesson' }, 'Lesson'), lessonSel)),
    isNew && h('div', { class: 'grid2' }, h('div', {}, h('label', { for: 'q-newl' }, 'Name of the new lesson'), line('q-newl', 'newLesson', { maxlength: 100 })), h('div', {}, h('label', { for: 'q-topic' }, 'Put it under'), sel('q-topic', F.topic, [['', S.lang === 'id' ? 'Materi tambahan' : 'My own lessons'], ...S.topics.filter(t => t.id !== 'own').map(t => [t.id, t.name])], set('topic')))),
    (L || isNew) && h('div', {}, !isNew && Object.keys(L.skills).length > 0 && [h('label', { for: 'q-skill' }, 'Skill it tests'), sel('q-skill', F.skill, [...(F.skill ? [] : [['', 'Choose a skill']]), ...Object.entries(L.skills).map(([k, v]) => [k, v[0]]), ['new', 'New skill…']], set('skill', true))],
      skillNew && h('div', { class: 'grid2' }, h('div', {}, h('label', { for: 'q-news' }, 'Name of the skill'), line('q-news', 'newSkill', { maxlength: 120, placeholder: S.lang === 'id' ? 'menghitung pH larutan' : 'using the past perfect' })), h('div', {}, h('label', { for: 'q-tip' }, 'Study tip for students who miss it'), line('q-tip', 'tip', { maxlength: 500 }))),
      h('p', { class: 'hint' }, 'The personal feedback groups a student\'s answers by skill.')),
    h('fieldset', { class: 'kinds' }, h('legend', { class: 'label' }, 'Type of answer'), h('div', { class: 'chips' }, kinds.map(([k, n]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(F.type === k), onclick: () => { F.type = k; redraw(); } }, n)))),
    toolbar(), h('label', { for: 'q-text' }, 'Question'), box('q-text', 'text', { rows: 5 }), h('p', { class: 'hint' }, 'Click in a box, then use the buttons above for formulas. For a chemical equation, press H₂O and type it plainly, such as N2 + 3H2 <=> 2NH3. To add a picture, press Picture or paste a screenshot (Ctrl+V). In [[pic:…|picture]] you can replace the last word with a short description. Start a question with [[tag:67]] to give it the tag 67.'),
    F.figure && h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: F.keepFigure, onchange: set('keepFigure') }), 'Keep the table or chart'),
    answers[F.type](),
    F.type !== 'essay' && [h('label', { for: 'q-exp' }, 'Explanation (students see it after sending)'), box('q-exp', 'explanation')],
    h('details', { open: F.more, ontoggle: e => { F.more = e.target.open; } }, h('summary', {}, 'Difficulty and reading passage'), h('label', { for: 'q-lev' }, 'Difficulty'), sel('q-lev', F.level, [[1, 'Easier'], [2, 'Medium'], [3, 'Harder']], e => { F.level = +e.target.value; }),
      h('label', { for: 'q-pas' }, 'Reading passage'), sel('q-pas', F.passage.id, [['', 'No passage'], ...choices.map(([k, p]) => [k, p.title]), ['new', 'New passage…']], e => { const p = ctx.bank().passages[e.target.value]; F.passage = { id: e.target.value, title: p?.title || '', text: p?.text || '' }; redraw(); }),
      own && [h('label', { for: 'q-ptt' }, 'Title of the passage'), h('input', { id: 'q-ptt', maxlength: 120, value: F.passage.title || ctx.bank().passages[F.passage.id]?.title || '', oninput: e => { F.passage.title = e.target.value; paint(); } }), h('label', { for: 'q-ptx' }, 'Text of the passage'), h('textarea', { id: 'q-ptx', rows: 9, value: F.passage.text || ctx.bank().passages[F.passage.id]?.text || '', onfocus: e => { field = e.target; }, oninput: e => { F.passage.text = e.target.value; paint(); } }), h('p', { class: 'hint' }, 'Leave an empty line between paragraphs. You can use the same passage for several questions.')]),
    err, h('div', { class: 'row save' }, h('button', { type: 'button', class: 'main', onclick: e => save(e, false) }, F.id ? 'Save changes' : 'Save question'), !F.id && h('button', { type: 'button', class: 'ghost', onclick: e => save(e, true) }, 'Save and add another')));
  if (own && F.passage.id !== 'new' && !F.passage.text) { const p = ctx.bank().passages[F.passage.id]; F.passage = { id: F.passage.id, title: p.title, text: p.text }; }
  const replacing = F.id && !ctx.bank().q[F.id].own;
  add(main, h('button', { class: 'link', onclick: () => { if (F.id) F = null; showForm = false; ctx.draw(); } }, 'My questions'), h('h1', {}, F.id ? 'Edit the question' : 'Add a question'),
    F.id && h('p', { class: 'hint' }, replacing ? 'Your version replaces the built-in one, in the pool and in tests that use it. ' : 'Tests that use it get the new version. ', 'Results students already sent keep their score.'),
    h('div', { class: 'build qbuild' }, left, h('section', { class: 'plan' }, h('h2', {}, 'Preview'), view)));
  field = left.querySelector('#q-text'); paint();
}
