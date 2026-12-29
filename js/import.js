// Import questions: reads a question file on this device and saves its questions one by one, exactly like the Add a question form.
import { h, add, fill, tagsOf } from './lib.js';
import { flat, sign } from './sign.js';

const FORMAT = 'practice-amannzingly-pool', plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const KEYS = ['lesson', 'skill', 'type', 'text', 'right', 'keepOrder', 'number', 'unit', 'tolerance', 'accept', 'task', 'min', 'explanation', 'level'];
const BLANK = { newLesson: '', topic: '', newSkill: '', tip: '', right: -1, keepOrder: false, number: '', unit: '', tolerance: '', accept: '', task: 2, min: '', explanation: '', level: 2, keepFigure: true };
// Questions the tutor removed count as added, so a second import does not bring them back.
// Two questions are the same when their lesson, text and options match. Pictures get a new id when they are saved, so they do not count, and neither do tags.
const mark = x => sign(x.q.lesson, x.q.text, x.q.type === 'mcq' && x.options.map(o => o.text).filter(o => o.trim()));
const picsIn = s => [...String(s || '').matchAll(/\[\[pic:([a-z0-9]+)/g)].map(m => m[1]);

let J = null;                                                       // the file and how far it is; stays while the tutor looks at another tab
const stay = e => { e.preventDefault(); e.returnValue = ''; };

function read(text) {
  let d; try { d = JSON.parse(text); } catch { throw new Error('This file cannot be read. Choose a question file that ends in .json.'); }
  if (d?.format !== FORMAT || !Array.isArray(d.questions)) throw new Error('This is not a question file for this website.');
  const own = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : null);
  const list = d.questions.map((x, i) => {
    const q = x?.question || {}, p = x?.passage ? own(d.passages, x.passage) : null, options = Array.isArray(q.options) ? q.options.map(o => ({ text: String(o?.text || ''), ...(o?.why && { why: String(o.why) }) })) : [];
    const ok = typeof q.text === 'string' && q.text.trim() && ['mcq', 'number', 'words', 'essay'].includes(q.type) && (q.type !== 'mcq' || options[q.right]?.text.trim()) && (!x.passage || (p?.title && p?.text)) && picsIn(q.text).every(k => own(d.pictures, k));
    return { n: i + 1, bad: !ok, options, passage: p && { title: String(p.title), text: String(p.text) }, q: Object.fromEntries(KEYS.filter(k => q[k] !== undefined).map(k => [k, q[k]])) };
  });
  return { list, pictures: d.pictures || {}, sent: {} };
}

const lessons = bank => new Map(bank.subjects.flatMap(s => s.topics.flatMap(t => t.lessons.map(l => [l.id, { ...l, sid: s.id, subject: s.name }]))));
// Built-in questions that came from a file keep its code in q.src, because their text may have been tidied since.
const have = bank => { const all = Object.entries(bank.q); return new Map([...all.filter(([, q]) => q.src).map(([id, q]) => [q.src, id]), ...all.map(([id, q]) => [sign(q.l, q.q, q.o), id])]); };
const untagged = (x, q) => tagsOf(x.q.text).filter(t => !tagsOf(q.q).includes(t));
// Sorts the file into questions that are new, already there, or impossible to add, with the reason.
function sort(ctx) {
  const L = lessons(ctx.bank()), there = have(ctx.bank());
  for (const x of J.list) {
    const l = L.get(x.q.lesson); x.l = l; x.why = '';
    if (x.bad) x.why = 'something is missing in the file'; else if (!l) x.why = 'your site has no lesson for it'; else if (!l.skills[x.q.skill]) x.why = `its skill is not in ${l.name}`; else if (picsIn(x.q.text).length && !ctx.pictures()) x.why = 'pictures need the newest code in your Google Sheet';
    const id = there.get(mark(x)), q = ctx.bank().q[id];
    x.state = x.why ? 'no' : !q ? 'new' : q.own === 'active' && untagged(x, q).length ? 'tag' : 'there';
  }
}

// A question that was added before without the tag gets it now. Everything else stays as the tutor has it.
async function tagOne(x, ctx) {
  const id = have(ctx.bank()).get(mark(x)), q = ctx.bank().q[id], p = ctx.bank().passages[q.p], short = q.t === 'short', num = short && q.n !== undefined;
  const r = await ctx.call('saveQuestion', { id, question: { ...BLANK, subject: x.l.sid, lesson: q.l, skill: q.s, type: num ? 'number' : short ? 'words' : q.t, text: untagged(x, q).map(t => `[[tag:${t}]]\n\n`).join('') + q.q, explanation: q.x || '', level: q.d || 1, keepOrder: !!q.fixed,
    options: q.t === 'mcq' ? q.o.map((text, k) => ({ text, ...(q.w?.[k] && { why: q.w[k] }) })) : Array.from({ length: 4 }, () => ({ text: '' })), right: q.t === 'mcq' ? q.a : -1, accept: Array.isArray(q.a) ? q.a.join('\n') : '', ...(num && { number: String(q.n), unit: q.unit || '', tolerance: q.tol ? String(q.tol) : '' }), ...(q.t === 'essay' && { task: q.task, min: q.min }), passage: q.p ? { id: q.p, title: p?.title || '', text: p?.text || '' } : { id: '', title: '', text: '' } } });
  ctx.setBank(r.bank, id, r.id);
}
async function saveOne(x, ctx) {
  if (x.state === 'tag') return tagOne(x, ctx);
  const sid = x.l.sid; let text = x.q.text;
  for (const k of picsIn(text)) { J.sent[k] ||= (await ctx.call('savePicture', { data: J.pictures[k] })).id; text = text.replaceAll(`[[pic:${k}`, `[[pic:${J.sent[k]}`); }
  const p = x.passage, old = p && Object.entries(ctx.bank().passages).find(([, v]) => v.own === sid && v.title === p.title && flat(v.text) === flat(p.text));
  const options = x.options.length ? x.options : Array.from({ length: 4 }, () => ({ text: '' }));
  const r = await ctx.call('saveQuestion', { question: { ...BLANK, ...x.q, subject: sid, text, options, passage: p ? { id: old ? old[0] : 'new', ...p } : { id: '', title: '', text: '' } } });
  ctx.setBank(r.bank);
}
const TODO = ['new', 'tag'];
async function run(ctx) {
  const todo = J.list.filter(x => TODO.includes(x.state) && J.on.has(x.q.lesson)), saved = x => { const q = ctx.bank().q[have(ctx.bank()).get(mark(x))]; return q && !untagged(x, q).length; };
  Object.assign(J, { running: true, stop: false, done: 0, total: todo.length, added: 0, tagged: 0, failed: [], halt: '' }); addEventListener('beforeunload', stay); J.paint();
  for (const x of todo) {
    if (J.stop) break;
    for (let go = 1; ; go++) {
      try { await saveOne(x, ctx); J[x.state === 'tag' ? 'tagged' : 'added']++; break; }
      catch (e) {
        if (!['network', 'busy', 'error'].includes(e.code)) { if (e.code === 'auth') J.halt = 'Your passcode was not accepted. Sign in again, then choose the file again.'; else J.failed.push([x.n, e.message]); break; }
        // The question may have been saved although the answer got lost, so look before trying again.
        await new Promise(z => setTimeout(z, 1500 * go));
        try { ctx.setBank((await ctx.call('bank')).bank); if (saved(x)) { J[x.state === 'tag' ? 'tagged' : 'added']++; break; } } catch { /* still no connection */ }
        if (go === 3) { if (e.code === 'network') J.halt = 'The connection was lost. Check your internet, then press the button again. Questions that are already saved are skipped.'; else J.failed.push([x.n, e.message]); break; }
      }
    }
    if (J.halt) break;
    J.done++; J.paint();
  }
  removeEventListener('beforeunload', stay); J.running = false; J.finished = true; sort(ctx); J.paint(); ctx.toast(result());
}

const result = () => [(J.added > 0 || !J.tagged) && `${plural(J.added, 'question')} added to the pool.`, J.tagged > 0 && `${plural(J.tagged, 'question')} got the tag.`].filter(Boolean).join(' ');
export function importPage(main, ctx, back) {
  const box = h('div', { style: 'margin-top:18px' }), err = h('p', { class: 'err', role: 'alert' });
  const file = h('input', { type: 'file', id: 'imp', accept: '.json,application/json', onchange: async () => {
    const f = file.files[0]; if (!f) return; err.textContent = '';
    try { if (f.size > 2e7) throw new Error('This file is too large.'); J = read(await f.text()); J.name = f.name; sort(ctx); J.on = new Set(J.list.filter(x => TODO.includes(x.state)).map(x => x.q.lesson)); }
    catch (e) { J = null; err.textContent = e.message; }
    paint();
  } });
  const paint = () => {
    if (!box.isConnected && box.dataset.live) return; box.dataset.live = '1';
    file.disabled = !!J?.running; if (!J) return fill(box); J.paint = paint;
    if (J.running) return fill(box, h('p', { role: 'status' }, `Adding question ${Math.min(J.done + 1, J.total)} of ${J.total}. Keep this page open.`), h('progress', { max: J.total, value: J.done, 'aria-label': 'Questions added', style: 'width:100%' }), h('div', { class: 'row' }, h('button', { type: 'button', class: 'ghost', disabled: J.stop, onclick: () => { J.stop = true; paint(); } }, J.stop ? 'Stopping…' : 'Stop')));
    const fresh = J.list.filter(x => TODO.includes(x.state)), tag = fresh.filter(x => x.state === 'tag').length, there = J.list.filter(x => x.state === 'there').length, no = J.list.filter(x => x.state === 'no'), by = new Map(), picked = () => fresh.filter(x => J.on.has(x.q.lesson));
    J.list.filter(x => x.l).forEach(x => { by.has(x.l.subject) || by.set(x.l.subject, new Map()); const m = by.get(x.l.subject), o = m.get(x.q.lesson) || { name: x.l.name, n: 0, all: 0 }; o.all++; if (TODO.includes(x.state)) o.n++; m.set(x.q.lesson, o); });
    const go = h('button', { type: 'button', class: 'main', onclick: () => run(ctx) }), label = () => { const all = picked(), t = all.filter(x => x.state === 'tag').length, n = all.length - t; go.textContent = t ? (n ? `Add ${plural(n, 'question')} and tag ${t}` : `Tag ${plural(t, 'question')}`) : `Add ${plural(n, 'question')}`; go.disabled = !all.length; }; label();
    const reasons = {}; no.forEach(x => { (reasons[x.why] ||= []).push(x.n); });
    fill(box,
      J.finished && h('div', { class: 'suggest', role: 'status' }, h('div', {}, h('strong', {}, result()), J.halt && h('p', {}, J.halt), J.failed.length > 0 && [h('p', {}, `${plural(J.failed.length, 'question')} could not be saved:`), h('ul', {}, J.failed.slice(0, 20).map(([n, m]) => h('li', {}, `Question ${n} in the file: ${m}`)))])),
      h('p', {}, h('strong', {}, J.name), `: ${fresh.length - tag} new`, tag > 0 && `, ${tag} added before without the tag`, there > 0 && `, ${there} added before`, no.length > 0 && `, ${no.length} cannot be added`, '.'),
      no.length > 0 && h('ul', { class: 'hint' }, Object.entries(reasons).map(([w, n]) => h('li', {}, `Question ${n.slice(0, 12).join(', ')}${n.length > 12 ? '…' : ''}: ${w}.`))),
      fresh.length > 0 && [[...by].map(([s, m]) => h('section', {}, h('h2', {}, s), [...m].map(([id, o]) => h('label', { class: 'check lesson' }, h('input', { type: 'checkbox', checked: o.n > 0 && J.on.has(id), disabled: !o.n, onchange: e => { e.target.checked ? J.on.add(id) : J.on.delete(id); label(); } }), h('span', {}, o.name), h('small', {}, o.n ? plural(o.n, 'question') : 'added before'))))),
        h('p', { class: 'hint' }, 'The questions join the lessons above. You can edit or remove each one later under My questions. Saving takes a few seconds for each question.'), h('div', { class: 'row save' }, go)]);
  };
  add(main, h('button', { type: 'button', class: 'link', onclick: back }, 'My questions'), h('h1', {}, 'Import questions'), h('p', { class: 'hint' }, 'Choose a question file from this device. It goes straight to your Google Sheet, never to the public website files.'),
    h('label', { for: 'imp' }, 'Question file (.json)'), file, err, box);
  paint();
}
