/* NaSch13 Lerncheck – Schülerseite. Enthält keine Lösungen; wertet nicht aus. */
(function () {
  'use strict';
  const C = window.NaschCore, T = window.NASCH_TEST;
  const tests = {}; tests[T.prefix] = T;
  const KEY = 'nasch13:lc:' + T.prefix;
  const $ = (s) => document.querySelector(s);
  const show = (id) => document.querySelectorAll('[data-view]').forEach((v) => (v.hidden = v.dataset.view !== id));
  let st = null; try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  const save = () => localStorage.setItem(KEY, JSON.stringify(st));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function init() {
    if (st && st.code) return showCode();
    if (st && st.running) return startTest(true);
    show('start');
  }

  $('#start-btn').addEventListener('click', () => {
    const name = $('#name').value.trim(), klasse = $('#klasse').value.trim();
    if (C.normName(name).split(' ').length < 2) { $('#start-err').textContent = 'Bitte Vor- und Nachnamen eintragen.'; return; }
    if (!$('#rules').checked) { $('#start-err').textContent = 'Bitte bestätige die Regeln.'; return; }
    const rnd = new Uint32Array(1); crypto.getRandomValues(rnd);
    st = { name, klasse, seed: rnd[0] & 0xFFFFF, start: Date.now(), leaves: 0, answers: [], running: true };
    save(); startTest(false);
  });

  let timerId = null;
  function startTest() {
    const paper = C.buildPaper(T, st.seed);
    const box = $('#questions'); box.innerHTML = '';
    paper.forEach((p, i) => {
      const q = T.questions[p.qi];
      const card = document.createElement('div'); card.className = 'card';
      let html = '<div class="kicker">Frage ' + (i + 1) + ' von ' + paper.length + '</div><p><b>' + esc(C.fillText(q.q, p.params)) + '</b></p>';
      if (p.type === 'mc') {
        p.perm.forEach((oi) => {
          html += '<label class="opt"><input type="radio" name="q' + i + '" value="' + oi + '"' + (st.answers[i] === oi ? ' checked' : '') + '><span>' + esc(q.options[oi]) + '</span></label>';
        });
      } else {
        html += '<input type="number" inputmode="numeric" min="0" max="4094" step="1" id="q' + i + '" placeholder="Zahl" value="' + (st.answers[i] != null ? st.answers[i] : '') + '">';
      }
      card.innerHTML = html; box.appendChild(card);
    });
    box.querySelectorAll('input').forEach((inp) => inp.addEventListener('input', () => {
      if (inp.type === 'radio') st.answers[+inp.name.slice(1)] = +inp.value;
      else { const v = parseInt(inp.value, 10); st.answers[+inp.id.slice(1)] = isNaN(v) ? null : v; }
      save(); count();
    }));
    count(); show('test'); tick(); timerId = setInterval(tick, 1000);
    $('#leaves').hidden = !st.leaves; $('#leaves-n').textContent = st.leaves;
  }
  function count() {
    const n = C.buildPaper(T, st.seed).length;
    const a = st.answers.filter((x) => x != null).length;
    $('#answered').textContent = a + '/' + n + ' beantwortet';
  }
  function tick() {
    const left = T.minutes * 60 - Math.floor((Date.now() - st.start) / 1000);
    if (left <= 0) { finish(); return; }
    $('#clock').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && st && st.running) { st.leaves++; save(); $('#leaves').hidden = false; $('#leaves-n').textContent = st.leaves; }
  });

  const modal = $('#submit-modal');
  $('#submit-btn').addEventListener('click', () => {
    const n = C.buildPaper(T, st.seed).length, a = st.answers.filter((x) => x != null).length;
    $('#submit-info').textContent = a < n ? 'Du hast ' + (n - a) + ' Frage(n) noch nicht beantwortet.' : 'Alle Fragen sind beantwortet.';
    modal.classList.add('open');
  });
  $('#submit-no').addEventListener('click', () => modal.classList.remove('open'));
  $('#submit-yes').addEventListener('click', () => { modal.classList.remove('open'); finish(); });

  function finish() {
    if (!st.running) return;
    clearInterval(timerId);
    const paper = C.buildPaper(T, st.seed);
    const answers = paper.map((_, i) => (st.answers[i] == null ? null : st.answers[i]));
    st.code = C.makeResult(T, { seed: st.seed, name: st.name, start: st.start, minutes: Math.ceil((Date.now() - st.start) / 60000), leaves: st.leaves, answers });
    st.running = false; save(); showCode();
  }
  function showCode() {
    $('#code').textContent = st.code;
    $('#code-name').textContent = st.name + (st.klasse ? ' · ' + st.klasse : '');
    show('done');
  }
  $('#copy').addEventListener('click', () => {
    const txt = st.name + ' · ' + st.code;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(
      () => { $('#copy').textContent = 'Kopiert ✓'; },
      () => { $('#copy').textContent = 'Bitte Code abschreiben'; });
  });

  // Rückmeldung
  $('#fb-btn').addEventListener('click', () => {
    const out = $('#fb-out'); out.innerHTML = '';
    try {
      const f = C.readFeedback(tests, $('#fb-code').value);
      const gradeTxt = f.grade === 7 ? 'ungültig – sprich mit deiner Lehrkraft' : ['', 'sehr gut (1)', 'gut (2)', 'befriedigend (3)', 'ausreichend (4)', 'mangelhaft (5)', 'ungenügend (6)'][f.grade];
      let html = '<div class="card done"><div class="kicker">Deine Rückmeldung</div><p style="font-size:1.2rem"><b>' + f.percent + ' %</b> · Note: <b>' + gradeTxt + '</b></p>';
      const ok = f.correct.filter(Boolean).length;
      html += '<p>' + ok + ' von ' + f.correct.length + ' Fragen richtig.</p></div><div class="card">';
      const todo = new Set();
      f.paper.forEach((p, i) => {
        const q = T.questions[p.qi];
        html += '<div class="res ' + (f.correct[i] ? 'ok' : 'no') + '"><div class="mark">' + (f.correct[i] ? '✓' : '✗') + '</div><div>' + esc(C.fillText(q.q, p.params)) +
          (f.correct[i] ? '' : '<br><small>📖 Nacharbeiten: ' + esc(q.ref) + '</small>') + '</div></div>';
        if (!f.correct[i]) todo.add(q.ref);
      });
      html += '</div>';
      if (todo.size) html += '<div class="card proof"><div class="kicker">Dein Plan zum Nacharbeiten</div>' + [...todo].map((r) => '<div class="check"><input type="checkbox"><span>' + esc(r) + '</span></div>').join('') + '</div>';
      else html += '<div class="card eco"><b>Stark! Alles richtig.</b> Hilf jemandem aus deinem Team beim Nacharbeiten.</div>';
      out.innerHTML = html;
    } catch (e) { out.innerHTML = '<div class="warn">' + esc(e.message) + '</div>'; }
  });

  init();
})();
