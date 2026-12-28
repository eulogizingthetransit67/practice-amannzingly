// Short names for the skills inside each SAT lesson, following College Board's own list where it has a name for them.
const NAMES = {
  'satrw.info.central': { main: 'Central ideas', detail: 'Details' },
  'satrw.info.evidence': { text: 'Textual evidence', quant: 'Quantitative evidence (tables and graphs)' },
  'satrw.craft.words': { precise: 'Completing a text with a word', meaning: 'Meaning of a word in a text' },
  'satrw.craft.structure': { purpose: 'Text structure and purpose', cross: 'Cross-text connections' },
  'satrw.conventions.boundaries': { join: 'Linking clauses and sentences', extra: 'Supplements, lists and colons' },
  'satrw.conventions.form': { agree: 'Subject-verb and pronoun agreement', verb: 'Verb tense and form', modifier: 'Modifiers, possessives and comparisons' },
  'satm.algebra.lineq': { solve: 'Solving equations', count: 'Number of solutions', model: 'Word problems' },
  'satm.algebra.linfn': { slope: 'Slope and equation of a line', interpret: 'Slope and intercept in context', ineq: 'Linear inequalities in one variable' },
  'satm.algebra.system': { solve: 'Solving a system', count: 'Number of solutions', model: 'Word problems' },
  'satm.algebra.twovar': { line: 'Slope and equation of a line', context: 'Ax + By = C in context', points: 'Points and tables' },
  'satm.algebra.linineq': { check: 'Testing points', write: 'Writing inequalities from a context', bound: 'Greatest and least values' },
  'satm.advanced.quad': { roots: 'Solving quadratics', vertex: 'Vertex, maximum and minimum', disc: 'Discriminant' },
  'satm.advanced.expo': { growth: 'Growth and decay', rules: 'Exponent and radical rules' },
  'satm.advanced.poly': { equiv: 'Equivalent expressions', factor: 'Zeros and factors', func: 'Function notation' },
  'satm.advanced.nonlin': { radical: 'Radical and rational equations', abs: 'Absolute value equations', nsys: 'Systems with a line and a curve' },
  'satm.psda.percent': { ratio: 'Ratios, rates, proportions and units', percent: 'Percentages' },
  'satm.psda.stats': { center: 'One-variable data: center and spread', prob: 'Probability and conditional probability', infer: 'Samples, margin of error and claims' },
  'satm.psda.twodata': { fit: 'Scatterplots and line of best fit', type: 'Linear and exponential models' },
  'satm.geo.area': { area: 'Area and volume', tri: 'Lines, angles and triangles' },
  'satm.geo.trig': { trig: 'Right triangles and trigonometry', circle: 'Circles' }
};
export const skillName = (l, k) => NAMES[l.id]?.[k] || (n => n.charAt(0).toUpperCase() + n.slice(1))(l.skills[k]?.[0] || k);
// The skills of an SAT lesson that have questions, in order: [key, name, how many]. Empty when there is nothing to choose between.
export function skillsOf(l, bank) {
  if (!/^sat/.test(l.id)) return [];
  const n = {}; l.q.forEach(i => { const k = bank.q[i].s; n[k] = (n[k] || 0) + 1; });
  const keys = [...Object.keys(l.skills).filter(k => n[k]), ...Object.keys(n).filter(k => !l.skills[k])];
  return keys.length > 1 ? keys.map(k => [k, skillName(l, k), n[k]]) : [];
}
