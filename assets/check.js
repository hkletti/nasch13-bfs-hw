/* NaSch13 Selbstkontrolle für Arbeitsblätter.
   Feste Antworten: data-h = SHA-256(slug|feld|antwort) gekürzt, die Lösung steht nicht im Klartext auf der Seite.
   Nach 2 Fehlversuchen: data-tip. Freitext: Unsinn-Filter, data-min (Wörter), data-terms (Fachbegriffe), data-need. */
(function () {
  'use strict';
  const slug = document.body.dataset.sheet;
  const TKEY = 'nasch13:' + slug + ':try';
  let tries = {};
  try { tries = JSON.parse(localStorage.getItem(TKEY) || '{}'); } catch (e) { tries = {}; }
  const saveTries = () => { try { localStorage.setItem(TKEY, JSON.stringify(tries)); } catch (e) {} };

  const norm = (x) => x.normalize('NFC').replace(/’/g, "'").trim().toLowerCase().replace(/\s+/g, ' ').replace(/[.!?;:,]+$/, '').trim();
  async function sha(t) {
    if (!(window.crypto && crypto.subtle)) return null;
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
  }

  function box(el) {
    let fb = el.nextElementSibling;
    if (!fb || !fb.classList.contains('fb')) { fb = document.createElement('div'); fb.className = 'fb'; fb.setAttribute('aria-live', 'polite'); el.after(fb); }
    return fb;
  }
  function show(el, cls, html) {
    const fb = box(el);
    el.classList.remove('is-ok', 'is-no', 'is-hint'); fb.className = 'fb';
    if (!cls) { fb.innerHTML = ''; return; }
    el.classList.add('is-' + cls); fb.classList.add(cls); fb.innerHTML = html;
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- feste Antworten ----------
  async function checkFixed(el, count) {
    const k = el.dataset.k, v = el.value;
    if (!v) { show(el, null); return; }
    const h = await sha(slug + '|' + k + '|' + norm(v));
    if (h === null) return;
    const ok = el.dataset.h.split(' ').includes(h);
    if (ok) { show(el, 'ok', '✓ Richtig'); return; }
    if (count) { tries[k] = (tries[k] || 0) + 1; saveTries(); }
    const n = tries[k] || 0;
    show(el, 'no', '✗ Noch nicht richtig. Versuch es noch einmal.' + (n >= 2 && el.dataset.tip ? '<br><b>Tipp:</b> ' + esc(el.dataset.tip) : ''));
  }

  // ---------- Freitext ----------
  const FW = new Set('der die das den dem des ein eine einen einem einer und oder aber weil dass wenn als wie so auch nur noch nicht kein keine ist sind war hat haben wird werden kann muss soll mit von zu zum zur im in an am auf aus bei für nach vor über unter um es er sie wir ich du man mich mir sich dann da hier was wer wo sehr mehr viel gut immer schon'.split(' '));
  const KB = ['qwert', 'werty', 'asdf', 'sdfg', 'dfgh', 'fghj', 'ghjk', 'hjkl', 'yxcv', 'xcvb', 'cvbn', 'vbnm', 'zxcv', 'qwer', 'uiop', 'jklö', 'wasd', 'abcd', 'bcde', '1234'];
  const words = (t) => (t.toLowerCase().match(/[a-zäöüß0-9°%]+/g) || []);
  function badWord(w) {
    if (/^[0-9°%]+$/.test(w)) return false;
    if (/(.)\1\1/.test(w)) return true;                 // aaa, zzzz
    if (w.length >= 4 && !/[aeiouyäöü]/.test(w)) return true; // ohne Vokal
    if (KB.some((s) => w.includes(s))) return true;     // Tastaturfolgen
    if (w.length >= 6 && /^(..?)\1+$/.test(w)) return true;  // ababab
    return false;
  }
  function nonsense(t) {
    const w = words(t);
    if (!w.length) return true;
    const bad = w.filter(badWord).length;
    if (bad / w.length >= 0.34) return true;
    if (w.length >= 4 && new Set(w).size / w.length < 0.45) return true;
    if (w.length >= 3 && w.filter((x) => x.length === 1 && !/[0-9]/.test(x)).length / w.length > 0.5) return true;
    if (w.length >= 6 && !w.some((x) => FW.has(x)) && w.filter((x) => x.length <= 2).length === 0 && !/[,\n]/.test(t)) {
      // lange Wortkette ohne ein einziges Funktionswort und ohne Aufzählung: wahrscheinlich Unsinn
      if (new Set(w).size < w.length) return true;
    }
    return false;
  }
  function hasTerm(text, alt) {
    const a = alt.toLowerCase().trim();
    if (!a) return false;
    if (/[ °%]/.test(a) || a.length <= 2) {
      if (a.length <= 2 && !/[ °%]/.test(a)) return words(text).includes(a);
      return text.toLowerCase().includes(a);
    }
    return words(text).some((w) => w.startsWith(a)) || text.toLowerCase().includes(a);
  }
  function checkText(el) {
    const t = el.value.trim();
    if (!t) { show(el, null); return; }
    const isArea = el.tagName === 'TEXTAREA';
    if (nonsense(t)) { show(el, 'no', '✗ Das sieht nicht nach einer echten Antwort aus. Schreib in richtigen Wörtern, was du denkst.'); return; }
    if (!isArea && !el.dataset.terms) { show(el, null); return; }
    const min = +(el.dataset.min || 2), n = words(t).length;
    if (n < min) { show(el, 'hint', `✎ Schreib etwas mehr: mindestens ${min} Wörter (jetzt ${n}).`); return; }
    if (!el.dataset.terms) { show(el, 'ok', '✓ Gut, du hast eine Antwort geschrieben.'); return; }
    const groups = el.dataset.terms.split(';').map((g) => g.split('|'));
    const hit = groups.filter((g) => g.some((a) => hasTerm(t, a)));
    const need = +(el.dataset.need || groups.length);
    if (hit.length >= need) { show(el, 'ok', '✓ Gut, die wichtigen Punkte sind drin. Vergleiche trotzdem mit dem Fachbuch.'); return; }
    const k = el.dataset.k; tries['t:' + k] = (tries['t:' + k] || 0) + 1; saveTries();
    const missing = groups.filter((g) => !g.some((a) => hasTerm(t, a)));
    let list = '';
    if (need >= groups.length || groups.length <= 4) list = '<ul class="think">' + missing.map((g) => `<li>Hast du an „${esc(g[0])}“ gedacht?</li>`).join('') + '</ul>';
    else list = `<p>Du hast ${hit.length} von ${need} wichtigen Punkten. Ergänze noch ${need - hit.length}.</p>`;
    show(el, 'hint', '✎ Fast. Prüf noch einmal:' + list + (tries['t:' + k] >= 2 && el.dataset.tip ? '<b>Tipp:</b> ' + esc(el.dataset.tip) : ''));
  }

  const skip = (el) => /^(kz|pass|p\d|bd|ziel|freu)/.test(el.dataset.k) || el.type === 'number' || el.type === 'checkbox' || el.type === 'radio' || el.classList.contains('pp');
  document.querySelectorAll('select[data-h]').forEach((el) => {
    el.addEventListener('change', () => checkFixed(el, true));
    if (el.value) checkFixed(el, false);
  });
  document.querySelectorAll('textarea[data-k], input[type=text][data-k]').forEach((el) => {
    if (skip(el)) return;
    let tm;
    el.addEventListener('blur', () => checkText(el));
    el.addEventListener('input', () => { clearTimeout(tm); if (el.classList.contains('is-no') || el.classList.contains('is-hint') || el.classList.contains('is-ok')) tm = setTimeout(() => checkText(el), 900); });
    if (el.value.trim()) checkText(el);
  });

  // Zurücksetzen löscht auch die Versuche
  const yes = document.querySelector('#reset-modal [data-yes]');
  if (yes) yes.addEventListener('click', () => localStorage.removeItem(TKEY), true);
})();
