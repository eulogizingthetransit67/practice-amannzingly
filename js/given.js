// Which questions each class already had. A question counts as given when a test with it was made for the class, even if nobody has sent it yet.
// A deleted test only counts if students sent it before (data.past, from the Google script).
// A question that was edited or imported has a new id, so its original and every copy count as the same question.
export function given(bank, data) {
  const key = id => { const q = bank.q[id]; return q?.src ? '#' + q.src : q?.from && q.from !== id ? key(q.from) : id; };
  const sentBy = {}; data.attempts.forEach(a => (sentBy[a.code] ||= new Set()).add(a.group));
  const all = new Map();
  for (const t of [...data.tests, ...(data.past || [])]) {
    const groups = new Map([...t.groups, ...(t.off || []), ...(sentBy[t.code] || [])].map(g => [g.toLowerCase(), g]));
    for (const k of new Set(t.questions.map(key))) { all.has(k) || all.set(k, []); groups.forEach((group, low) => all.get(k).push({ group, low, title: t.title, code: t.code, when: t.created.slice(0, 10) })); }
  }
  // Every time a question was given: to any class, or only to the classes in `groups`.
  return (id, groups, except) => { const low = groups && new Set([...groups].map(g => g.toLowerCase())); return (all.get(key(id)) || []).filter(x => (!low || low.has(x.low)) && x.code !== except); };
}
export const classesIn = list => [...new Set(list.map(x => x.group))];
export const day = s => { const d = new Date(s + 'T00:00'); return isNaN(d) ? s : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
