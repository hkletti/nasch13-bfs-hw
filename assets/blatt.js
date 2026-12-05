/* NaSch13 Arbeitsblatt: speichert Eingaben nur auf diesem Gerät, Sprint-Leiste, Vorlesen, Drucken/PDF */
(function () {
  'use strict';
  const KEY = 'nasch13:' + document.body.dataset.sheet;
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { data = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} };

  // Felder
  document.querySelectorAll('[data-k]').forEach((el) => {
    const k = el.dataset.k;
    if (el.type === 'checkbox') { el.checked = !!data[k]; el.addEventListener('change', () => { data[k] = el.checked; save(); progress(); }); }
    else if (el.type === 'radio') { el.checked = data[k] === el.value; el.addEventListener('change', () => { if (el.checked) { data[k] = el.value; save(); progress(); } }); }
    else { if (data[k] != null) el.value = data[k]; el.addEventListener('input', () => { data[k] = el.value; save(); progress(); }); }
  });

  // Sprint-Leiste: 0 = Aufgabe, 1 = In Arbeit, 2 = Erledigt
  document.querySelectorAll('.sprint .task').forEach((t) => {
    const k = 'task:' + t.dataset.task;
    const btns = t.querySelectorAll('.state button');
    const set = (s) => { btns.forEach((b) => b.classList.toggle('on', +b.dataset.s === s)); };
    set(data[k] || 0);
    btns.forEach((b) => b.addEventListener('click', () => { data[k] = +b.dataset.s; save(); set(data[k]); progress(); }));
  });

  function progress() {
    let done = 0, all = 0;
    document.querySelectorAll('.sprint .task').forEach((t) => {
      const p = +t.dataset.pts || 1; all += p;
      if ((data['task:' + t.dataset.task] || 0) === 2) done += p;
    });
    const bar = document.querySelector('#bar'); const lbl = document.querySelector('#barlbl');
    if (bar && all) { bar.style.width = Math.round(100 * done / all) + '%'; }
    if (lbl) lbl.textContent = done + ' von ' + all + ' Punkten erledigt';
  }
  progress();

  // Vorlesen
  document.querySelectorAll('.speak').forEach((b) => {
    if (!('speechSynthesis' in window)) { b.remove(); return; }
    b.addEventListener('click', () => {
      const card = b.closest('.card');
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(card.innerText.replace(/🔊.*\n?/, ''));
      u.lang = 'de-DE'; u.rate = 0.95; speechSynthesis.speak(u);
    });
  });

  // Drucken / PDF
  document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));

  // Zurücksetzen (eigenes Fenster statt confirm())
  const modal = document.querySelector('#reset-modal');
  document.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => modal && modal.classList.add('open')));
  if (modal) {
    modal.querySelector('[data-no]').addEventListener('click', () => modal.classList.remove('open'));
    modal.querySelector('[data-yes]').addEventListener('click', () => { localStorage.removeItem(KEY); location.reload(); });
  }
})();
