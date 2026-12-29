// The Difficulty tab: how hard each question turned out to be, which tags to change, and a log of the changes.
import { h, add, fill, rich, meter, badge } from './lib.js';
import { questionBody, updateSteps } from './questions.js';
import { dur } from './plain.js';

export const LEVELS = ['', 'Easier', 'Medium', 'Harder'], MIN = 5;
const LOW = [0, .7, .4, 0], HIGH = [0, 1, .7, .4];                                    // share of students who get it right, for each tag
export const fits = rate => rate >= .7 ? 1 : rate >= .4 ? 2 : 3;
// What the answers say about a tag. A change is suggested only when the whole likely range (80% Wilson interval) lies outside the tag's own range.
// After the tutor decides, the question comes back only when it has twice as many answers.
export function judge({ n, right }, level, last) {
  if (n < MIN) return { state: 'wait' };
  const p = right / n, z = 1.28, k = 1 + z * z / n, mid = (p + z * z / (2 * n)) / k, half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / k, to = fits(p);
  if (to === level) return { state: 'fits' };
  if (last && last.to === LEVELS[level] && last.answers && n < 2 * last.answers) return { state: 'fits', kept: true };
  return mid + half < LOW[level] || mid - half >= HIGH[level] ? { state: 'change', to } : { state: 'wait', close: true };
}

let got = null, pick = { subject: '', show: 'change' }, shown = 40;
export function levelsTab(main, ctx) {
  add(main, h('h1', {}, 'Difficulty'));
  if (!ctx.levels()) return add(main, updateSteps('To see how hard each question really is, update the code in your Google Sheet once:'));
  const box = h('div', {}, h('p', { class: 'hint', role: 'status' }, 'Counting answers…')); add(main, box); shown = 40;
  if (got) drawLevels(box, ctx);
  ctx.call('difficulty').then(r => { got = r; drawLevels(box, ctx); }).catch(e => fill(box, h('p', { class: 'err', role: 'alert' }, e.message)));
}
function drawLevels(box, ctx) {
  const bank = ctx.bank(), sub = id => bank.q[id].l.split('.')[0], names = {}, last = {}; bank.subjects.forEach(s => s.topics.forEach(t => t.lessons.forEach(l => { names[l.id] = l.name; })));
  got.log.forEach(r => { last[r.id] = r; });                                          // oldest first, so the newest stays
  const rows = got.items.filter(i => bank.q[i.id]).map(i => { const level = bank.q[i.id].d || 1; return { ...i, level, rate: i.right / i.n, ...judge(i, level, last[i.id]) }; });
  const here = rows.filter(r => !pick.subject || sub(r.id) === pick.subject), is = k => here.filter(r => k === 'all' || r.state === k), views = [['change', 'Suggested changes'], ['wait', 'Waiting for more answers'], ['fits', 'Tag fits'], ['all', 'All answered questions']];
  const set = async (id, level, keep) => { const y = scrollY; try { got = await ctx.call('setLevel', { id, level, keep }); bank.q[id].d = level; drawLevels(box, ctx); scrollTo(0, y); ctx.toast(keep ? `Kept as ${LEVELS[level]}.` : `Changed to ${LEVELS[level]}.`); } catch (e) { ctx.toast(e.message); drawLevels(box, ctx); } };
  const press = fn => async e => { e.target.closest('.lv').querySelectorAll('button,select').forEach(b => { b.disabled = true; }); await fn(e); };
  const subject = h('select', { 'aria-label': 'Subject', onchange: e => { pick.subject = e.target.value; shown = 40; drawLevels(box, ctx); } }, h('option', { value: '' }, 'All subjects'), bank.subjects.filter(s => rows.some(r => sub(r.id) === s.id)).map(s => h('option', { value: s.id, selected: pick.subject === s.id }, s.name)));
  const show = h('select', { 'aria-label': 'Show', onchange: e => { pick.show = e.target.value; shown = 40; drawLevels(box, ctx); } }, views.map(([k, n]) => h('option', { value: k, selected: pick.show === k }, `${n} (${is(k).length})`)));
  const text = q => h('span', { class: 'rich', html: rich(q.q.replace(/\n+/g, ' '), true) });
  const row = r => { const q = bank.q[r.id], p = Math.round(r.rate * 100); return h('article', { class: 'lv' }, h('details', { class: 'prev' }, h('summary', {}, badge(q), text(q)), h('div', {}, questionBody(q, bank.passages))),
    h('div', { class: 'row between' }, h('div', {}, h('span', { class: 'bar-cell' }, meter(p, `${p}% correct`), h('b', {}, `${r.right} of ${r.n} right (${p}%)`)), h('small', {}, [`Tag: ${LEVELS[r.level]}`, names[q.l], r.secs > 0 && `${dur(r.secs)} on average`, r.blank > 0 && `${r.blank} left blank`, r.kept && 'you decided this tag'].filter(Boolean).join(' · '))),
      r.state === 'change' ? h('div', { class: 'row' }, h('button', { type: 'button', class: 'main small', onclick: press(() => set(r.id, r.to)) }, `Change to ${LEVELS[r.to]}`), h('button', { type: 'button', class: 'ghost small', onclick: press(() => set(r.id, r.level, true)) }, `Keep ${LEVELS[r.level]}`))
        : h('select', { 'aria-label': 'Difficulty tag', onchange: press(e => set(r.id, Number(e.target.value))) }, [1, 2, 3].map(d => h('option', { value: d, selected: d === r.level }, LEVELS[d]))))); };
  const list = is(pick.show).sort((a, b) => b.n - a.n || a.rate - b.rate), none = { change: 'No tag needs changing right now.', wait: 'Nothing is waiting for more answers.', fits: 'No tag has been confirmed yet.', all: '' }[pick.show];
  const log = [...got.log].reverse();
  fill(box, h('p', { class: 'hint' }, `Only each student’s first answer to a question counts. Easier means 70% or more get it right, Medium 40–69%, and Harder under 40%. You see a suggestion when at least ${MIN} students have answered and the difference is clear.`),
    rows.length ? [h('div', { class: 'row filters' }, subject, show), list.length ? list.slice(0, shown).map(row) : h('p', { class: 'empty' }, none), list.length > shown && h('button', { type: 'button', class: 'ghost', onclick: () => { shown += 40; drawLevels(box, ctx); } }, `Show more (${list.length - shown})`)] : h('p', { class: 'empty' }, 'No answers yet. Questions appear here after students send their first tests.'),
    log.length > 0 && [h('h2', {}, 'Your decisions'), h('p', { class: 'hint' }, 'New tags count for every test and report from now on. Scores do not change.'), h('div', { class: 'scroll' }, h('table', { class: 'data' }, h('thead', {}, h('tr', {}, ['Date', 'Question', 'Tag', 'Right at that time', ''].map(t => h('th', { scope: 'col' }, t)))), h('tbody', {}, log.slice(0, 200).map(r => { const from = LEVELS.indexOf(r.from), q = bank.q[r.id];
      return h('tr', { class: 'lv' }, h('td', {}, r.when.slice(0, 10)), h('td', { class: 'what' }, r.question.length > 110 ? r.question.slice(0, 108) + '…' : r.question), h('td', {}, r.decision === 'kept' ? `Kept ${r.to}` : `${r.from} → ${r.to}`), h('td', {}, r.answers ? `${r.right} of ${r.answers}` : '–'), h('td', {}, last[r.id] === r && r.decision !== 'kept' && q && LEVELS[q.d || 1] === r.to && from > 0 && h('button', { type: 'button', class: 'ghost small', onclick: press(() => set(r.id, from)) }, 'Undo'))); }))))]);
}
