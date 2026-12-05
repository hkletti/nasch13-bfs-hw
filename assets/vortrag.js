/* NaSch13 Kurzvortrag: Vortragskarte (Schülerin/Schüler) und Bewertung (Lehrkraft) */
(function () {
  'use strict';
  const C = window.NaschCore, $ = (s) => document.querySelector(s);
  const q = new URLSearchParams(location.hash.slice(1));
  const P = { p: q.get('p'), t: q.get('t'), n: q.get('n') || '', s: +q.get('s'), h: +q.get('h') };
  const esc = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (!P.p || !/^[A-Z]{2,5}$/.test(P.p)) { $('#v-empty').hidden = false; return; }
  const sc = document.createElement('script');
  sc.src = 'assets/tests/' + P.p + '.js';
  sc.onload = start; sc.onerror = () => { $('#v-empty').hidden = false; };
  document.head.appendChild(sc);

  function start() {
    const T = window.NASCH_TEST;
    const a = (T.talks || {})[P.t] || Object.values(T.talks || {})[0];
    const b = T.praxis;
    if (!a || !b) { $('#v-empty').hidden = false; return; }
    const topics = [a, b];
    $('#v-card').hidden = false;
    $('#v-name').textContent = P.n;
    $('#v-test').textContent = T.title;
    $('#v-t1').textContent = a.t; $('#v-t2').textContent = b.t;
    // Timer
    let left = 120, iv = null;
    const show = () => { $('#v-timer').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0'); };
    show();
    $('#v-go').addEventListener('click', () => {
      if (iv) { clearInterval(iv); iv = null; $('#v-go').textContent = 'Weiter'; return; }
      $('#v-go').textContent = 'Pause';
      iv = setInterval(() => { left = Math.max(0, left - 1); show(); if (!left) { clearInterval(iv); iv = null; $('#v-timer').classList.add('over'); $('#v-go').textContent = 'Zeit ist um'; } }, 1000);
    });
    // Lehrkraft
    let i = 0;
    $('#v-checks').innerHTML = topics.map((tp, j) => `<p><b>Thema ${j + 1}: ${esc(tp.t)}</b></p>` +
      tp.k.slice(0, 4).map((k) => `<label class="check"><input type="checkbox" data-bit="${i++}"><span>${esc(k)}</span></label>`).join('')).join('');
    const total = i, need = Math.ceil(total / 2);
    const boxes = [...document.querySelectorAll('[data-bit]')];
    const count = () => {
      const n = boxes.filter((x) => x.checked).length;
      $('#v-count').innerHTML = `<b>${n} von ${total}</b> Kernpunkten genannt · ab ${need} gilt der Vortrag als <b>bestätigt</b> → ` + (n >= need ? '<span class="ok">bestätigt</span>' : '<span class="no">nicht bestätigt</span>');
    };
    boxes.forEach((x) => x.addEventListener('change', count)); count();
    $('#v-teach').addEventListener('click', () => { $('#v-rate').hidden = false; $('#v-teach').hidden = true; $('#v-rate').scrollIntoView({ behavior: 'smooth' }); });
    // Unterschrift
    const cv = $('#v-sign'), ctx = cv.getContext('2d');
    let drawing = false, signed = false;
    const fit = () => { const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; const img = signed ? cv.toDataURL() : null; cv.width = r.width * d; cv.height = r.height * d; ctx.scale(d, d); ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = '#0f1222'; if (img) { const im = new Image(); im.onload = () => ctx.drawImage(im, 0, 0, r.width, r.height); im.src = img; } };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', (e) => { drawing = true; signed = true; cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); e.preventDefault(); });
    cv.addEventListener('pointermove', (e) => { if (!drawing) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); e.preventDefault(); });
    ['pointerup', 'pointercancel'].forEach((ev) => cv.addEventListener(ev, () => { drawing = false; }));
    $('#v-clear').addEventListener('click', () => { ctx.clearRect(0, 0, cv.width, cv.height); signed = false; });
    $('#v-rate').hidden = true; fit(); $('#v-rate').hidden = !!$('#v-rate').hidden;
    // Fertig
    $('#v-done').addEventListener('click', () => {
      const kz = $('#v-kz').value.trim();
      if (!kz) { $('#v-msg').textContent = 'Bitte dein Kürzel eintragen.'; return; }
      if (!signed) { $('#v-msg').textContent = 'Bitte mit dem Finger unterschreiben.'; return; }
      $('#v-msg').textContent = '';
      let mask = 0; boxes.forEach((x) => { if (x.checked) mask |= 1 << +x.dataset.bit; });
      const n = boxes.filter((x) => x.checked).length;
      const now = new Date();
      const code = C.makeTalk(P.p, { seed: P.s, nameHash: P.h, mask, date: now });
      $('#v-code').textContent = code;
      $('#v-res').innerHTML = `${esc(P.n)} · ${esc(T.title)} · ${now.toLocaleDateString('de-DE')} · ${n} von ${total} Kernpunkten · ` + (n >= need ? '<b class="ok">bestätigt</b>' : '<b class="no">nicht bestätigt</b>') + ` · Lehrkraft: ${esc(kz)}`;
      $('#v-sigimg').src = cv.toDataURL('image/png');
      $('#v-out').hidden = false;
      boxes.forEach((x) => { x.disabled = true; }); $('#v-kz').disabled = true;
      $('#v-out').scrollIntoView({ behavior: 'smooth' });
    });
    $('#v-print').addEventListener('click', () => window.print());
    window.addEventListener('resize', () => { if (!$('#v-rate').hidden) fit(); });
    $('#v-teach').addEventListener('click', fit);
  }
})();
