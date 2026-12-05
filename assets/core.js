/* NaSch13 Lerncheck – gemeinsamer Kern (Schülerseite und Auswertung).
   Zufall, Fragenauswahl, Codes. Enthält KEINE Lösungen. */
(function (root) {
  'use strict';
  const EPOCH = Date.UTC(2026, 7, 1); // 01.08.2026, Minutenzähler für Startzeit
  const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  /* Baut aus Seed + Test die Fragenfolge. Identisch auf Schülerseite und in der Auswertung. */
  function buildPaper(test, seed) {
    const rng = mulberry32(seed * 2654435761 >>> 0);
    const mc = [], num = [];
    test.questions.forEach((q, i) => (q.type === 'num' ? num : mc).push(i));
    const pick = shuffle(mc, rng).slice(0, test.nMc).concat(shuffle(num, rng).slice(0, test.nNum));
    const order = shuffle(pick, rng);
    return order.map((qi) => {
      const q = test.questions[qi];
      if (q.type === 'num') {
        const params = {};
        Object.keys(q.params).sort().forEach((k) => {
          const vals = q.params[k];
          params[k] = vals[Math.floor(rng() * vals.length)];
        });
        return { qi, type: 'num', params };
      }
      return { qi, type: 'mc', perm: shuffle(q.options.map((_, i) => i), rng) };
    });
  }
  function fillText(text, params) {
    return text.replace(/\{(\w+)\}/g, (_, k) => (params && k in params ? params[k] : '{' + k + '}'));
  }

  function normName(name) {
    const map = { 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' };
    return String(name || '').toLowerCase()
      .replace(/[äöüß]/g, (c) => map[c])
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .split(/[^a-z]+/).filter(Boolean).sort().join(' ');
  }
  function fnv(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return h >>> 0;
  }
  function nameHash(name) { return fnv(normName(name)) & 0xFFF; }

  /* Bit-Schreiber / -Leser */
  function BitW() { this.bits = []; }
  BitW.prototype.put = function (v, n) { for (let i = n - 1; i >= 0; i--) this.bits.push((v >>> i) & 1); };
  function BitR(bits) { this.bits = bits; this.p = 0; }
  BitR.prototype.get = function (n) {
    let v = 0;
    for (let i = 0; i < n; i++) { if (this.p >= this.bits.length) throw new Error('kurz'); v = v * 2 + this.bits[this.p++]; }
    return v;
  };
  function check(bits, n) { return fnv(bits.join('')) & ((1 << n) - 1); }
  function toB32(bits) {
    const b = bits.slice(); while (b.length % 5) b.push(0);
    let s = '';
    for (let i = 0; i < b.length; i += 5) s += B32[b[i] * 16 + b[i + 1] * 8 + b[i + 2] * 4 + b[i + 3] * 2 + b[i + 4]];
    return s;
  }
  function fromB32(s) {
    const bits = [];
    s.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').split('').forEach((c) => {
      const v = B32.indexOf(c); if (v < 0) throw new Error('Zeichen');
      for (let i = 4; i >= 0; i--) bits.push((v >>> i) & 1);
    });
    return bits;
  }
  function group(s) { return s.match(/.{1,4}/g).join('-'); }
  function cleanCode(code) { return String(code).toUpperCase().replace(/[^0-9A-Z]/g, ''); }

  const MC_BITS = 3, MC_NONE = 7, NUM_BITS = 12, NUM_NONE = 4095;

  /* Ergebniscode: Präfix-XXXX-… */
  function makeResult(test, r) {
    const w = new BitW();
    w.put(1, 2); w.put(r.seed, 20); w.put(nameHash(r.name), 12);
    w.put(Math.max(0, Math.min((1 << 20) - 1, Math.floor((r.start - EPOCH) / 60000))), 20);
    w.put(Math.min(63, r.minutes), 6); w.put(Math.min(15, r.leaves), 4);
    const paper = buildPaper(test, r.seed);
    paper.forEach((p, i) => {
      const a = r.answers[i];
      if (p.type === 'mc') w.put(a == null ? MC_NONE : a, MC_BITS);
      else w.put(a == null || a < 0 || a >= NUM_NONE ? NUM_NONE : a, NUM_BITS);
    });
    w.put(check(w.bits, 10), 10);
    return test.prefix + '-' + group(toB32(w.bits));
  }
  function readResult(tests, code) {
    const m = String(code).trim().toUpperCase().match(/^([A-Z]{2,5})-([0-9A-Z-]+)$/);
    if (!m) throw new Error('Kein gültiger Code');
    const test = tests[m[1]]; if (!test) throw new Error('Unbekannter Lerncheck ' + m[1]);
    const bits = fromB32(cleanCode(m[2]));
    const r = new BitR(bits);
    const ver = r.get(2); if (ver !== 1) throw new Error('Code ungültig');
    const seed = r.get(20), nh = r.get(12), startMin = r.get(20), minutes = r.get(6), leaves = r.get(4);
    const paper = buildPaper(test, seed);
    const answers = paper.map((p) => {
      if (p.type === 'mc') { const v = r.get(MC_BITS); return v === MC_NONE ? null : v; }
      const v = r.get(NUM_BITS); return v === NUM_NONE ? null : v;
    });
    const end = r.p, sum = r.get(10);
    if (check(bits.slice(0, end), 10) !== sum) throw new Error('Prüfsumme falsch (Tippfehler oder verändert)');
    return { test, seed, nameHash: nh, start: new Date(EPOCH + startMin * 60000), minutes, leaves, paper, answers };
  }

  /* Rückmeldecode: R-Präfix-…; enthält nur richtig/falsch je Frage, Prozent und Note */
  function makeFeedback(test, f) {
    const w = new BitW();
    w.put(1, 2); w.put(f.seed, 20); w.put(f.nameHash, 12);
    f.correct.forEach((c) => w.put(c ? 1 : 0, 1));
    w.put(Math.round(f.percent), 7); w.put(f.grade, 3); // 1–6, 7 = ungültig
    w.put(check(w.bits, 8), 8);
    return 'R-' + test.prefix + '-' + group(toB32(w.bits));
  }
  function readFeedback(tests, code) {
    const m = String(code).trim().toUpperCase().match(/^R-([A-Z]{2,5})-([0-9A-Z-]+)$/);
    if (!m) throw new Error('Kein gültiger Rückmeldecode');
    const test = tests[m[1]]; if (!test) throw new Error('Unbekannter Lerncheck');
    const bits = fromB32(cleanCode(m[2]));
    const r = new BitR(bits);
    if (r.get(2) !== 1) throw new Error('Code ungültig');
    const seed = r.get(20), nh = r.get(12);
    const n = test.nMc + test.nNum, correct = [];
    for (let i = 0; i < n; i++) correct.push(r.get(1) === 1);
    const percent = r.get(7), grade = r.get(3);
    const end = r.p, sum = r.get(8);
    if (check(bits.slice(0, end), 8) !== sum) throw new Error('Prüfsumme falsch (Tippfehler?)');
    return { test, seed, nameHash: nh, correct, percent, grade, paper: buildPaper(test, seed) };
  }

  /* Vortragscode: V-Präfix-…; Seed, Name, abgehakte Kernpunkte (Bitmaske), Tag */
  function makeTalk(prefix, v) {
    const w = new BitW();
    w.put(1, 2); w.put(v.seed, 20); w.put(v.nameHash, 12); w.put(v.mask & 255, 8);
    w.put(Math.max(0, Math.min(4095, Math.floor((v.date - EPOCH) / 86400000))), 12);
    w.put(check(w.bits, 10), 10);
    return 'V-' + prefix + '-' + group(toB32(w.bits));
  }
  function readTalk(code) {
    const m = String(code).trim().toUpperCase().match(/^V-([A-Z]{2,5})-([0-9A-Z-]+)$/);
    if (!m) throw new Error('Kein gültiger Vortragscode');
    const bits = fromB32(cleanCode(m[2]));
    const r = new BitR(bits);
    if (r.get(2) !== 1) throw new Error('Code ungültig');
    const seed = r.get(20), nh = r.get(12), mask = r.get(8), day = r.get(12);
    const end = r.p, sum = r.get(10);
    if (check(bits.slice(0, end), 10) !== sum) throw new Error('Prüfsumme falsch (Tippfehler?)');
    let n = 0; for (let i = 0; i < 8; i++) if (mask & (1 << i)) n++;
    return { prefix: m[1], seed, nameHash: nh, mask, checked: n, date: new Date(EPOCH + day * 86400000) };
  }

  root.NaschCore = { makeTalk, readTalk, EPOCH, buildPaper, fillText, normName, nameHash, makeResult, readResult, makeFeedback, readFeedback, mulberry32, shuffle };
})(typeof window !== 'undefined' ? window : globalThis);
