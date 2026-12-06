/* Lernentwicklungsgespräch BF · Ablage der Lehrkraft
   Alle Daten liegen verschlüsselt im Browser dieses Geräts (localStorage).
   Der Schlüssel entsteht aus dem Passwort und wird nie gespeichert,
   nur für die offene Sitzung im Arbeitsspeicher des Tabs gehalten (sessionStorage). */
(function () {
  "use strict";
  var LEG = window.LEG, K = LEG.krypto;
  var L = (LEG.lager = {});
  var P = "leg1.";
  var SPERRE_NACH_MS = 30 * 60 * 1000;

  L.keys = null;
  L.daten = null;

  function lies(name) { try { return window.localStorage.getItem(P + name); } catch (e) { return null; } }
  function schreib(name, wert) { window.localStorage.setItem(P + name, wert); }
  function json(name) { try { return JSON.parse(lies(name) || "null"); } catch (e) { return null; } }

  L.leer = function () { return { v: 1, klassen: [], aktuell: "", ts: 0 }; };
  L.oeffentlich = function () { return json("pub"); };          // { pk, kennung, seit }
  L.hatDaten = function () { return !!lies("blob"); };
  L.meta = function () { return json("meta") || { geaendert: 0, gesichert: 0 }; };
  L.offen = function () { return !!(L.keys && L.daten); };

  /* ---------- Entsperren ---------- */
  L.entsperren = function (passwort) {
    return K.ableiten(passwort).then(function (keys) {
      var pub = L.oeffentlich(), blob = lies("blob");
      if (blob) {
        var d = K.lagerAuf(keys.lager, blob);
        if (!d) return { ok: false };
        L.daten = d;
      } else {
        if (pub && pub.pk !== K.pkText(keys.pk)) return { ok: false };
        L.daten = L.leer();
      }
      L.keys = keys;
      if (!pub) schreib("pub", JSON.stringify({ pk: K.pkText(keys.pk), kennung: K.kennung(keys.pk), seit: LEG.heute() }));
      sitzungMerken();
      return { ok: true };
    });
  };

  function sitzungMerken() {
    try {
      window.sessionStorage.setItem(P + "sitzung", JSON.stringify({ k: K.hex(L.keys.sk) + K.hex(L.keys.lager), t: Date.now() }));
    } catch (e) { /* dann eben bei jedem Laden das Passwort */ }
  }
  L.sitzungLaden = function () {
    try {
      var s = JSON.parse(window.sessionStorage.getItem(P + "sitzung") || "null");
      if (!s || !s.k || Date.now() - s.t > SPERRE_NACH_MS) { window.sessionStorage.removeItem(P + "sitzung"); return false; }
      var roh = K.ausHex(s.k);
      var paar = window.nacl.box.keyPair.fromSecretKey(roh.slice(0, 32));
      var keys = { sk: paar.secretKey, pk: paar.publicKey, lager: roh.slice(32, 64) };
      var blob = lies("blob"), pub = L.oeffentlich();
      if (blob) {
        var d = K.lagerAuf(keys.lager, blob);
        if (!d) return false;
        L.daten = d;
      } else {
        if (!pub || pub.pk !== K.pkText(keys.pk)) return false;
        L.daten = L.leer();
      }
      L.keys = keys;
      return true;
    } catch (e) { return false; }
  };
  L.sperren = function () {
    L.jetztSpeichern();
    L.keys = null;
    L.daten = null;
    try { window.sessionStorage.removeItem(P + "sitzung"); } catch (e) { /* egal */ }
  };

  /* Nach 30 Minuten ohne Eingabe wird gesperrt */
  var letzteAktion = Date.now(), letzteNotiz = 0;
  function aktion() {
    letzteAktion = Date.now();
    if (L.offen() && letzteAktion - letzteNotiz > 20000) { letzteNotiz = letzteAktion; sitzungMerken(); }
  }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { window.addEventListener(ev, aktion, { passive: true }); });
  window.setInterval(function () {
    if (L.offen() && Date.now() - letzteAktion > SPERRE_NACH_MS) {
      L.sperren();
      if (L.beimSperren) L.beimSperren();
    }
  }, 20000);

  /* ---------- Speichern ---------- */
  var warte = null;
  L.jetztSpeichern = function () {
    if (warte) { window.clearTimeout(warte); warte = null; }
    if (!L.offen()) return true;
    try {
      L.daten.ts = Date.now();
      schreib("blob", K.lagerZu(L.keys.lager, L.daten));
      var m = L.meta();
      m.geaendert = L.daten.ts;
      schreib("meta", JSON.stringify(m));
      return true;
    } catch (e) {
      if (L.beimFehler) L.beimFehler(e);
      return false;
    }
  };
  L.speichern = function () {
    if (warte) window.clearTimeout(warte);
    warte = window.setTimeout(L.jetztSpeichern, 350);
  };
  window.addEventListener("pagehide", function () { L.jetztSpeichern(); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) L.jetztSpeichern(); });

  L.ungesichert = function () {
    var m = L.meta();
    return L.hatDaten() && m.geaendert > (m.gesichert || 0);
  };

  /* ---------- Sicherung (verschlüsselte Datei) ---------- */
  L.sicherungText = function () {
    L.jetztSpeichern();
    return JSON.stringify({
      app: "NaSch13-Lernentwicklungsgespraech", v: 1,
      kennung: K.kennung(L.keys.pk), erstellt: new Date().toISOString(),
      blob: K.lagerZu(L.keys.lager, L.daten)
    });
  };
  L.gesichertMerken = function () {
    var m = L.meta();
    m.gesichert = Date.now();
    schreib("meta", JSON.stringify(m));
  };
  /* → { ok, grund?, daten? }   grund: "format" | "schluessel" */
  L.sicherungLesen = function (text) {
    var o;
    try { o = JSON.parse(text); } catch (e) { return { ok: false, grund: "format" }; }
    if (!o || o.app !== "NaSch13-Lernentwicklungsgespraech" || !o.blob) return { ok: false, grund: "format" };
    var d = K.lagerAuf(L.keys.lager, o.blob);
    if (!d) return { ok: false, grund: "schluessel", kennung: o.kennung || "" };
    return { ok: true, daten: d, erstellt: o.erstellt || "" };
  };
  /* Zusammenführen: je Person gewinnt der neuere Stand jedes Teils */
  L.zusammenfuehren = function (fremd) {
    var neuP = 0, aktP = 0;
    (fremd.klassen || []).forEach(function (fk) {
      var kl = L.klasse(fk.name, true);
      (fk.sus || []).forEach(function (fs) {
        var eig = L.findeNachName(kl, fs.name);
        if (!eig) { kl.sus.push(JSON.parse(JSON.stringify(fs))); neuP++; return; }
        var geaendert = false;
        ["selbst", "lk", "gespraech", "rueck"].forEach(function (teil) {
          var f = fs[teil], e = eig[teil];
          if (f && (!e || (f.ts || 0) > (e.ts || 0))) {
            eig[teil] = JSON.parse(JSON.stringify(f));
            if (teil === "lk") eig.wahl = fs.wahl ? fs.wahl.slice() : null;
            geaendert = true;
          }
        });
        if (geaendert) aktP++;
      });
      sortiere(kl);
    });
    L.jetztSpeichern();
    return { neu: neuP, aktualisiert: aktP };
  };
  L.ersetzen = function (fremd) {
    L.daten = fremd;
    if (!L.daten.klassen) L.daten.klassen = [];
    L.jetztSpeichern();
  };
  L.allesLoeschen = function () {
    ["blob", "pub", "meta"].forEach(function (n) { try { window.localStorage.removeItem(P + n); } catch (e) { /* egal */ } });
    try { window.sessionStorage.removeItem(P + "sitzung"); } catch (e) { /* egal */ }
    L.keys = null;
    L.daten = null;
  };

  /* ---------- Klassen und Personen ---------- */
  function sortiere(kl) {
    kl.sus.sort(function (a, b) { return a.name.localeCompare(b.name, "de"); });
  }
  L.klasse = function (name, anlegen) {
    var d = L.daten, i;
    for (i = 0; i < d.klassen.length; i++) if (d.klassen[i].name === name) return d.klassen[i];
    if (!anlegen) return null;
    var kl = { name: name, sus: [] };
    d.klassen.push(kl);
    d.klassen.sort(function (a, b) { return a.name.localeCompare(b.name, "de"); });
    return kl;
  };
  L.findeNachName = function (kl, name) {
    var n = LEG.normName(name);
    for (var i = 0; i < kl.sus.length; i++) if (LEG.normName(kl.sus[i].name) === n) return kl.sus[i];
    return null;
  };
  L.neuePerson = function (kl, name) {
    var s = { id: LEG.id(), name: String(name).replace(/\s+/g, " ").trim(), selbst: null, lk: null, wahl: null, gespraech: null, rueck: null };
    kl.sus.push(s);
    sortiere(kl);
    return s;
  };
  L.person = function (id) {
    var d = L.daten;
    for (var i = 0; i < d.klassen.length; i++) {
      for (var j = 0; j < d.klassen[i].sus.length; j++) {
        if (d.klassen[i].sus[j].id === id) return { p: d.klassen[i].sus[j], kl: d.klassen[i], nr: j };
      }
    }
    return null;
  };
  L.personLoeschen = function (id) {
    var t = L.person(id);
    if (t) t.kl.sus.splice(t.nr, 1);
  };
  L.sortiere = sortiere;

  /* Bogen aus einem Code übernehmen. bogen = { d, k, n, a, s, z, t } */
  L.selbstAusCode = function (person, bogen) {
    person.selbst = { a: String(bogen.a || ""), s: (bogen.s || []).slice(0, 2), z: (bogen.z || []).slice(0, 2),
      t: String(bogen.t || ""), d: bogen.d || LEG.heute(), quelle: "code", ts: Date.now() };
    person.wahl = null;
  };
  L.bogenGueltig = function (b) {
    if (!b || typeof b.a !== "string" || !/^[1-4]{24}$/.test(b.a)) return false;
    function idx(l) { return Array.isArray(l) && l.length <= 2 && l.every(function (x) { return x === (x | 0) && x >= 0 && x < LEG.N; }); }
    return idx(b.s) && idx(b.z) && typeof b.n === "string" && b.n.length > 0 && b.n.length <= 80 && typeof b.k === "string" && b.k.length <= 40;
  };

  /* ---------- Vergleich Selbst – Lehrkraft ----------
     → { da, zeilen: [{ i, s, l, d }], gleich: [], strenger: [], staerker: [], themen: [] } */
  L.vergleich = function (person) {
    var S = person.selbst, T = person.lk, erg = { da: false, zeilen: [], gleich: [], strenger: [], staerker: [], themen: [] };
    if (!S || !T) return erg;
    for (var i = 0; i < LEG.N; i++) {
      var s = LEG.wertBei(S.a, i), l = LEG.wertBei(T.a, i);
      var z = { i: i, s: s, l: l, d: s && l ? s - l : 0, offen: !(s && l) };
      erg.zeilen.push(z);
      if (z.offen) continue;
      if (z.d === 0) erg.gleich.push(i);
      else if (z.d < 0) erg.strenger.push(i);
      else erg.staerker.push(i);
    }
    erg.da = LEG.anzahlBeantwortet(S.a) === LEG.N && LEG.anzahlBeantwortet(T.a) === LEG.N;
    // Vorschlag: bis zu drei Zeilen mit der deutlichsten Abweichung.
    // Bei Gleichstand zuerst markierte Zeilen, dann Zeilen, in denen sich die Person strenger sieht.
    var markiert = (S.s || []).concat(S.z || []);
    var kand = erg.zeilen.filter(function (z) { return !z.offen && z.d !== 0; }).sort(function (a, b) {
      return (Math.abs(b.d) - Math.abs(a.d)) ||
             ((markiert.indexOf(b.i) >= 0 ? 1 : 0) - (markiert.indexOf(a.i) >= 0 ? 1 : 0)) ||
             ((a.d < 0 ? 0 : 1) - (b.d < 0 ? 0 : 1)) || (a.i - b.i);
    });
    var auto = kand.slice(0, 3).map(function (z) { return z.i; });
    erg.auto = auto;
    erg.themen = (person.wahl ? person.wahl.slice() : auto).sort(function (a, b) { return a - b; });
    return erg;
  };

  L.statusSelbst = function (p) { return p.selbst && LEG.anzahlBeantwortet(p.selbst.a) === LEG.N; };
  L.statusLk = function (p) { return p.lk ? LEG.anzahlBeantwortet(p.lk.a) : 0; };
})();
