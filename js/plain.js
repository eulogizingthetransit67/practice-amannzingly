// Question text as plain runs for slides: { t: text, b, i, v: 'sub' | 'sup' } and { br: true }. Formulas become readable text, such as (x + 1)/2.
const SYM = { times: '×', cdot: '·', div: '÷', pi: 'π', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', Delta: 'Δ', alpha: 'α', beta: 'β', theta: 'θ', lambda: 'λ', mu: 'μ', sigma: 'σ', circ: '°', degree: '°', ell: 'ℓ', pm: '±', infty: '∞', angle: '∠', rightarrow: '→', to: '→', Rightarrow: '→', leftarrow: '←', rightleftharpoons: '⇌', dots: '…', ldots: '…', cdots: '…', sum: 'Σ' };
const WIDE = new Set(['×', '·', '÷', '≤', '≥', '≠', '≈', '→', '←', '⇌', '±', '=', '<', '>', '+', '−']);
const LOW = '₀₁₂₃₄₅₆₇₈₉', HIGH = '⁰¹²³⁴⁵⁶⁷⁸⁹';
const small = (runs, v, inside) => runs.flatMap(r => inside ? [{ ...r, t: r.t.replace(/\d/g, d => (v === 'sub' ? LOW : HIGH)[d]), v: undefined }] : [{ ...r, v: r.v && r.v !== v ? r.v : v }]);
const textOf = runs => runs.map(r => r.br ? ' ' : r.t).join('');
function group(s, i) {                                               // the {…} or the single token that starts at i
  while (s[i] === ' ') i++;
  if (s[i] === '{') { let d = 0, j = i; do { if (s[j] === '{') d++; if (s[j] === '}') d--; j++; } while (d && j < s.length); return [s.slice(i + 1, j - 1), j]; }
  if (s[i] === '\\') { const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)); let j = i + m[0].length; if (/^(text|ce|sqrt|hat|overline|mathrm)$/.test(m[1])) j = group(s, j)[1]; return [s.slice(i, j), j]; }
  return [s[i] || '', i + 1];
}
function chem(s, inside) {
  const out = [], put = (t, v) => { out.push(...(v ? small([{ t }], v, inside) : [{ t }])); }; let i = 0;
  while (i < s.length) {
    const rest = s.slice(i), prev = s[i - 1] || ''; let m;
    if ((m = /^\s*(<=>|<->|->)\s*/.exec(rest))) { put({ '<=>': ' ⇌ ', '<->': ' ↔ ', '->': ' → ' }[m[1]]); i += m[0].length; }
    else if (rest[0] === '^' || rest[0] === '_') { const [g, j] = group(s, i + 1); put(g.replace(/-/g, '−'), rest[0] === '^' ? 'sup' : 'sub'); i = j; }
    else if ((m = /^\d+/.exec(rest))) { put(m[0], /[A-Za-z)\]]/.test(prev) ? 'sub' : ''); i += m[0].length; }
    else if (/[+-]/.test(rest[0]) && /[A-Za-z0-9)\]]/.test(prev) && /^.($|[\s,()\]])/.test(rest)) { put(rest[0] === '-' ? '−' : '+', 'sup'); i++; }
    else if (rest[0] === '-') { put('–'); i++; }
    else if (rest[0] === '#') { put('≡'); i++; }
    else if (/^[.*]/.test(rest) && /[A-Za-z0-9)]/.test(prev) && /^.[\dxnA-Z]/.test(rest)) { put('·'); i++; if ((m = /^\d+/.exec(s.slice(i)))) { put(m[0]); i += m[0].length; } }
    else if (rest[0] === '\\') { m = /^\\([a-zA-Z]+|.)/.exec(rest); put(SYM[m[1]] || ''); i += m[0].length; }
    else { put(rest[0] === '{' || rest[0] === '}' ? '' : rest[0]); i++; }
  }
  return out;
}
const needs = (runs, below) => { const t = runs.filter(r => !r.v).map(r => r.t).join('').trim(); return /[+−=]|\s/.test(t) || (below && (/[×·/]|\)\(|\d[a-zA-Zπθ]|[a-zA-Zπθ]\d|[a-zA-Zπθ]{2}/.test(t))); };
const wrap = (runs, below) => needs(runs, below) ? [{ t: '(' }, ...runs, { t: ')' }] : runs;
function tex(s, inside) {
  const out = [], put = (t, i) => out.push({ t, i }), last = () => (textOf(out).trimEnd().slice(-1)); let i = 0;
  const op = c => { const sign = c === '−' || c === '+' || c === '±'; if (inside || (sign && (!last() || WIDE.has(last()) || /[([,|]/.test(last())))) put(c); else put(` ${c} `); };
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') { i++; continue; }
    if (c === '\\') {
      const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)), k = m[1]; i += m[0].length; let a, b;
      if (/^[dt]?frac$/.test(k)) { [a, i] = group(s, i); [b, i] = group(s, i); out.push(...wrap(tex(a, inside)), { t: '/' }, ...wrap(tex(b, inside), true)); }
      else if (k === 'sqrt') { let n = ''; const o = /^\s*\[(\d)\]/.exec(s.slice(i)); if (o) { n = HIGH[o[1]]; i += o[0].length; } [a, i] = group(s, i); const r = tex(a, inside); out.push({ t: n + '√' }, ...(textOf(r).length > 1 && !/^\d+$/.test(textOf(r)) ? [{ t: '(' }, ...r, { t: ')' }] : r)); }
      else if (k === 'text' || k === 'mathrm') { [a, i] = group(s, i); put(a); }
      else if (k === 'ce') { [a, i] = group(s, i); out.push(...chem(a, inside)); }
      else if (k === 'hat') { [a, i] = group(s, i); out.push(...tex(a, inside).map((r, n, all) => n === all.length - 1 ? { ...r, t: (r.t + '\u0302').normalize('NFC') } : r)); }
      else if (k === 'overline') { [a, i] = group(s, i); out.push(...tex(a, inside).map(r => ({ ...r, i: false }))); }
      else if (/^(sin|cos|tan|log|ln)$/.test(k)) { put(k); if (!/^\s*(\^|_|\(|\\left)/.test(s.slice(i))) put(' '); }
      else if (k === 'left' || k === 'right' || k === '!') { /* only sizing */ }
      else if (SYM[k]) { if (WIDE.has(SYM[k])) op(SYM[k]); else put(SYM[k], /[a-zαβθλμσπ]/.test(SYM[k]) && k !== 'pi'); }
      else if (/^[,;: ]$/.test(k)) put(' ');
      else if (/^[$%{}&#_|]$/.test(k)) put(k);
      continue;
    }
    if (c === '^' || c === '_') { const [g, j] = group(s, i + 1); i = j; if (/^\\(circ|degree)$/.test(g.trim())) { put('°'); continue; } out.push(...small(tex(g, true), c === '^' ? 'sup' : 'sub', inside)); continue; }
    if (c === '{') { const [g, j] = group(s, i); i = j; out.push(...(/^[,.]$/.test(g) ? [{ t: g }] : tex(g, inside))); continue; }
    if (c === '-') { op('−'); i++; continue; }
    if (WIDE.has(c)) { op(c); i++; continue; }
    if (c === "'") { put('′'); i++; continue; }
    if (c === ',' || c === ';') { put(s[i + 1] === ' ' ? c + ' ' : c); i++; continue; }
    if (c !== '}') put(c, /[a-zA-Z]/.test(c));
    i++;
  }
  return out;
}
export function runs(src) {
  const math = [], pics = [];
  let s = String(src ?? '').replace(/\[\[tag:[^\]]*\]\]\s*/g, '').replace(/\[\[pic:([a-z0-9]+)(?:\|([^\]]*))?\]\]/g, (m, id, d) => { pics.push({ id, alt: d || 'picture' }); return ''; });
  s = s.replace(/\\\$/g, '\u0001').replace(/\$([^$]+)\$/g, (m, x) => { math.push(x); return `\u0002${math.length - 1}\u0002`; });
  s = s.replace(/\*\*((?:[^*]|\*[^*]+\*(?!\*))+)\*\*/g, '\u0004$1\u0005').replace(/\*([^*\n]+)\*/g, '\u0006$1\u0007').replace(/_{4,}/g, '______').replace(/\u0001/g, '$').trim();
  const out = []; let b = false, i = false;
  for (const part of s.split(/(\u0002\d+\u0002|[\u0004-\u0007]|\n+)/)) {
    if (!part) continue;
    if (part === '\u0004' || part === '\u0005') b = part === '\u0004';
    else if (part === '\u0006' || part === '\u0007') i = part === '\u0006';
    else if (part[0] === '\u0002') out.push(...tex(math[+part.slice(1, -1)]).filter(r => r.t).map(r => ({ ...r, b })));
    else if (part[0] === '\n') out.push({ br: true, gap: part.length > 1 });
    else out.push({ t: part, b, i });
  }
  return { runs: out, pics, text: textOf(out).replace(/ {2,}/g, ' ') };
}

// Lengths of time in words: 45 s, 1 min 14 s, 2 h 5 min.
export const dur = (sec, id) => { const [H, M, S] = id ? ['jam', 'menit', 'detik'] : ['h', 'min', 's'], n = Math.round(sec), m = Math.floor(n / 60); return n < 60 ? `${n} ${S}` : n < 3600 ? `${m} ${M}${n % 60 ? ` ${n % 60} ${S}` : ''}` : `${Math.floor(m / 60)} ${H}${m % 60 ? ` ${m % 60} ${M}` : ''}`; };
