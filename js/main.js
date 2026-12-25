import { h, startRouter, ready, go, demo } from './lib.js';
import { openTest, openResult, sheet } from './student.js';
import { openTeacher } from './teacher.js';

function home() {
  const code = h('input', { id: 'code', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'For example K7QP2X', maxlength: 12 });
  sheet('Practice Aman(n)zing.ly', 'Post-tests and practice for Belajar ngan Aman students',
    h('form', { class: 'card', onsubmit: e => { e.preventDefault(); if (code.value.trim()) go({ t: code.value.trim().toUpperCase() }); } }, h('label', { for: 'code' }, 'Test code from your tutor'), code, h('button', { class: 'main' }, 'Open the test')),
    h('p', { class: 'foot' }, h('button', { class: 'link', type: 'button', onclick: () => go({ teacher: '1' }) }, 'Tutor page')));
}
if (demo) document.body.append(h('button', { class: 'demo main small', type: 'button', onclick: () => go({ teacher: '1' }) }, 'Preview: back to the tutor page'));
startRouter(p => {
  document.title = 'Practice Aman(n)zing.ly';
  document.documentElement.lang = 'en';
  document.body.classList.toggle('stu', !!(p.t || p.r || !('teacher' in p || demo)));   // student pages have their own look (student.css)
  if (!ready) return sheet('Almost there', null, h('div', { class: 'card' }, h('p', {}, 'The website works, but it is not connected to your Google Sheet yet. Paste your Web app URL into config.js. SETUP.md shows how.')));
  if (p.t) return openTest(p.t);
  if (p.r) return openResult(p.r);
  if ('teacher' in p || demo) return openTeacher();
  home();
});
