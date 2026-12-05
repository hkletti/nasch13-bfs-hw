/* Burndown-Chart und Punktsumme für Scrum-Start 4 */
(function () {
  'use strict';
  const sumEl = document.getElementById('psum');
  function sum() {
    if (!sumEl) return;
    let s = 0;
    document.querySelectorAll('select.pp').forEach((x) => { s += +x.value || 0; });
    sumEl.textContent = s;
  }
  document.querySelectorAll('select.pp').forEach((x) => x.addEventListener('change', sum));
  sum();

  const box = document.getElementById('bd-chart');
  if (!box) return;
  const inputs = [...document.querySelectorAll('[data-bd]')];
  function draw() {
    const v = inputs.map((i) => (i.value === '' ? null : Math.max(0, +i.value)));
    const max = Math.max(5, ...v.filter((x) => x != null));
    const W = 350, H = 200, L = 40, R = 325, T = 20, B = 180;
    const n = inputs.length - 1;
    const x = (i) => L + (R - L) * i / n, y = (val) => B - (B - T) * val / max;
    let g = '';
    for (let k = 0; k <= 4; k++) { const val = Math.round(max * k / 4); g += `<line x1="${L}" y1="${y(val)}" x2="${R}" y2="${y(val)}" stroke="#e3e6ec"/><text x="34" y="${y(val) + 4}" text-anchor="end">${val}</text>`; }
    const days = inputs.map((inp) => { const l = inp.parentNode.querySelector('label'); return l ? l.textContent.replace('Wo ', 'W') : ''; });
    days.forEach((d, i) => { g += `<text x="${x(i)}" y="197" text-anchor="middle">${d}</text>`; });
    if (v[0] != null) g += `<line x1="${x(0)}" y1="${y(v[0])}" x2="${x(n)}" y2="${y(0)}" stroke="#5b6270" stroke-dasharray="5 4" stroke-width="2"/>`;
    const pts = v.map((val, i) => (val == null ? null : [x(i), y(val)])).filter(Boolean);
    if (pts.length > 1) g += `<polyline fill="none" stroke="#3563c9" stroke-width="3" points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
    pts.forEach((p) => { g += `<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#3563c9"/>`; });
    box.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mein Burndown-Chart">${g}</svg>` +
      (v[0] == null ? '<p class="muted">Trag bei „Start“ deine Punktsumme ein. Dann erscheint die Ideallinie.</p>' : '');
  }
  inputs.forEach((i) => i.addEventListener('input', draw));
  draw();
})();
