/* Lernentwicklungsgespräch BF · Schülerseite „Mein Lernstand“
   Alles bleibt auf dem Gerät. Am Ende entsteht ein verschlüsselter Code für die Lehrkraft. */
(function () {
  "use strict";
  var LEG = window.LEG, h = LEG.h, K = LEG.krypto, CFG = window.LEG_CONFIG || {};
  var app = document.getElementById("app");
  var SCHLUESSEL = "leg1.sus";
  var NB = LEG.BEREICHE.length;              // 8 Bereiche
  var S_START = 0, S_STAERKEN = NB + 1, S_ZIELE = NB + 2, S_ANLIEGEN = NB + 3, S_UEBERSICHT = NB + 4, S_FERTIG = NB + 5;
  var MAX_TEXT = 240;

  /* ---------- Zustand ---------- */
  function neu() {
    return { v: 1, schritt: 0, name: "", klasse: "", kw: false, a: LEG.leereAntworten(), s: [], z: [], t: "", nichts: false,
             fertig: false, code: "", d: "", pk: "", start: 0, gewarnt: {} };   // kw: Klasse selbst angetippt
  }
  var Z = neu();
  try {
    var alt = JSON.parse(window.localStorage.getItem(SCHLUESSEL) || "null");
    if (alt && alt.v === 1 && typeof alt.a === "string" && alt.a.length === LEG.N) Z = alt;
  } catch (e) { /* neu anfangen */ }
  if (!Z.gewarnt) Z.gewarnt = {};
  function merke() {
    try { window.localStorage.setItem(SCHLUESSEL, JSON.stringify(Z)); } catch (e) { /* privater Modus: dann ohne Merken */ }
  }

  /* ---------- Link der Lehrkraft lesen: #k=Schlüssel&c=Klasse&kl=Klasse1,Klasse2 ---------- */
  var par = {};
  window.location.hash.replace(/^#/, "").split("&").forEach(function (teil) {
    var p = teil.replace(/^amp;/, "").split("=");   // „&amp;“ entsteht, wenn ein Link aus einem Text kopiert wurde
    if (!p[0]) return;
    try { par[p[0]] = decodeURIComponent(p.slice(1).join("=") || ""); } catch (e) { par[p[0]] = p.slice(1).join("="); }
  });
  /* Schlüssel: zuerst der aus dem Link (#k=…), dann der fest eingebaute (config.js), dann der gemerkte.
     Der erste gültige gilt. So geht die Seite auch ohne #k=… und auch dann, wenn ein Link beschädigt ist. */
  var PK = null;
  [par.k, CFG.schluessel, Z.pk].some(function (t) { PK = t ? K.pkAusText(t) : null; return !!PK; });
  if (PK && Z.pk && Z.pk !== K.pkText(PK) && Z.fertig) {
    Z.fertig = false; Z.code = ""; Z.schritt = S_UEBERSICHT; // anderer Schlüssel: neuer Code nötig
  }
  if (PK) Z.pk = K.pkText(PK);
  var KLASSEN = (par.kl ? par.kl.split(",") : (CFG.klassen || [])).map(function (s) { return s.trim(); }).filter(Boolean);
  if (par.c) {
    // gleiche Klasse, anders geschrieben (bf26hw-2)? Dann gilt die Schreibweise aus der Liste.
    par.c = par.c.replace(/\s+/g, " ").trim().slice(0, 30);
    KLASSEN.forEach(function (k) { if (k.toLowerCase() === par.c.toLowerCase()) par.c = k; });
  }
  if (par.c && KLASSEN.indexOf(par.c) < 0) KLASSEN.unshift(par.c);
  /* Klasse aus dem Link (#c=…) vorwählen. Hat die Person ihre Klasse selbst angetippt, bleibt ihre Wahl. */
  if (par.c && !Z.fertig && (!Z.klasse || !Z.kw)) Z.klasse = par.c;

  /* ---------- Hilfen ---------- */
  function wert(i) { return LEG.wertBei(Z.a, i); }
  function nachOben() { window.scrollTo(0, 0); }
  function gehe(n) { LEG.still(); LEG.hinweisWeg(); Z.schritt = n; merke(); zeige(); nachOben(); }
  function leiste() {
    var innen = h("div", { class: "leiste-innen" });
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) innen.appendChild(arguments[i]);
    return h("div", { class: "leiste no-print" }, innen);
  }
  function knopf(text, art, beimKlick) {
    return h("button", { type: "button", class: "btn " + (art || ""), onclick: beimKlick }, text);
  }
  function fortschritt(text) {
    var n = LEG.anzahlBeantwortet(Z.a);
    var balken = h("div", { class: "fortschritt", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": LEG.N, "aria-valuenow": n },
      h("i", { style: { width: Math.round((n / LEG.N) * 100) + "%" } }));
    return h("div", null, balken, h("div", { class: "fortschritt-text" }, text));
  }
  function stufeText(w) { return w ? LEG.STUFEN[w - 1].lang : "noch offen"; }

  /* ---------- Bildschirm 0: Start ---------- */
  function start() {
    var lauf = LEG.anzahlBeantwortet(Z.a) > 0 || Z.name;
    var eingabeName = h("input", { type: "text", id: "name", autocomplete: "name", maxlength: 60, value: Z.name,
      placeholder: "Vorname Nachname", oninput: function () { Z.name = eingabeName.value; merke(); } });
    var klassenZeile = h("div", { class: "btns", role: "radiogroup", "aria-label": "Klasse" });
    function maleKlassen() {
      LEG.leeren(klassenZeile);
      KLASSEN.forEach(function (k) {
        klassenZeile.appendChild(h("button", { type: "button", class: "btn " + (Z.klasse === k ? "" : "leise"), role: "radio",
          "aria-checked": Z.klasse === k ? "true" : "false",
          onclick: function () { Z.klasse = k; Z.kw = true; merke(); maleKlassen(); } }, k));
      });
    }
    maleKlassen();
    var eingabeKlasse = null;
    if (!KLASSEN.length) {
      eingabeKlasse = h("input", { type: "text", maxlength: 20, value: Z.klasse, placeholder: "zum Beispiel BF26HW-1",
        oninput: function () { Z.klasse = eingabeKlasse.value.trim(); Z.kw = !!Z.klasse; merke(); } });
    }
    var einleitung = [
      "Hier schätzt du dich selbst ein. Das ist die Grundlage für dein Lernentwicklungsgespräch.",
      "Es gibt kein Richtig und kein Falsch. Sei ehrlich zu dir.",
      "Es gibt keine Note.",
      "Du brauchst etwa 10 Minuten.",
      "Dein Bogen wird verschlüsselt. Nur deine Lehrkraft kann ihn lesen."
    ];
    var meldung = h("p", { class: "meldung", role: "alert", hidden: true });
    function los() {
      var name = eingabeName.value.replace(/\s+/g, " ").trim();
      if (LEG.woerter(name) < 2 || name.length < 5) {
        meldung.textContent = "Schreib bitte deinen Vornamen und deinen Nachnamen.";
        meldung.hidden = false; eingabeName.classList.add("fehlt"); eingabeName.focus(); return;
      }
      if (!Z.klasse) { meldung.textContent = "Wähle bitte deine Klasse."; meldung.hidden = false; return; }
      Z.name = name;
      if (!Z.start) Z.start = Date.now();
      if (Z.fertig) { gehe(S_FERTIG); return; }
      if (vollstaendig()) { gehe(S_UEBERSICHT); return; }
      var luecke = LEG.anzahlBeantwortet(Z.a) ? ersteLuecke() : 1;
      gehe(luecke === S_START ? 1 : luecke);
    }
    LEG.leeren(app);
    app.appendChild(LEG.kopf("Mein Lernstand", "Selbsteinschätzung"));
    if (!PK) {
      app.appendChild(h("div", { class: "card warn", role: "alert" },
        h("h2", null, "Dieser Link ist nicht vollständig"),
        h("p", null, "Bitte scanne den QR-Code deiner Lehrkraft oder öffne den Link aus der Edumap noch einmal. Ohne diesen Link kann dein Bogen nicht verschlüsselt werden.")));
    }
    if (!K.verfuegbar()) {
      app.appendChild(h("div", { class: "card warn", role: "alert" },
        h("p", null, "Dieser Browser kann den Bogen nicht verschlüsseln. Bitte öffne die Seite in einem aktuellen Browser (Safari, Chrome, Firefox oder Edge).")));
    }
    app.appendChild(h("div", { class: "card creme" },
      h("div", { class: "zeile auseinander" },
        h("h1", null, "Mein Lernstand"),
        LEG.vorleseKnopf(function () { return einleitung.join(" "); }, "Vorlesen")),
      h("p", null, einleitung[0]),
      h("ul", { class: "schlicht" }, einleitung.slice(1).map(function (t) { return h("li", null, t); }))));
    app.appendChild(h("div", { class: "card" },
      h("h2", null, "So schätzt du dich ein"),
      h("p", { class: "klein muted" }, "Zu jeder Aussage wählst du eine von vier Stufen. Die Pflanze wächst mit."),
      h("div", { class: "legende" }, LEG.STUFEN.map(function (st) {
        return h("div", null, LEG.pflanze(st.w, 50), st.lang);
      }))));
    app.appendChild(h("div", { class: "card" },
      h("label", { class: "f", for: "name" }, "Dein Vorname und Nachname"),
      eingabeName,
      h("label", { class: "f" }, "Deine Klasse"),
      eingabeKlasse || klassenZeile,
      meldung));
    if (lauf && !Z.fertig) {
      app.appendChild(h("p", { class: "klein muted" }, "Du hast schon angefangen. Deine Antworten sind auf diesem Gerät gespeichert. ",
        h("a", { href: "#", onclick: function (ev) { ev.preventDefault(); neuAnfangen(); } }, "Neu anfangen")));
    }
    app.appendChild(leiste(h("button", { type: "button", class: "btn gross", disabled: !PK || !K.verfuegbar(), onclick: los },
      Z.fertig ? "Zu meinem Code" : lauf ? "Weitermachen" : "Los geht’s")));
  }
  function neuAnfangen() {
    LEG.frage("Neu anfangen?", "Alle Antworten auf diesem Gerät werden gelöscht.", "Ja, löschen", "Abbrechen").then(function (ja) {
      if (!ja) return;
      var pk = Z.pk;
      Z = neu(); Z.pk = pk;
      if (par.c) Z.klasse = par.c;
      merke(); zeige(); nachOben();
    });
  }

  /* ---------- Bildschirme 1–8: je ein Bereich ---------- */
  function bereich(bi) {
    var ber = LEG.BEREICHE[bi];
    LEG.leeren(app);
    app.appendChild(LEG.kopf("Mein Lernstand", Z.name));
    app.appendChild(fortschritt("Bereich " + (bi + 1) + " von " + NB));
    app.appendChild(h("div", { class: "bereich-kopf" },
      h("div", { class: "kicker" }, "Bereich " + ber.nr),
      h("h2", null, ber.titel)));
    var karten = [];
    for (var i = ber.von; i < ber.bis; i++) (function (i) {
      var au = LEG.AUSSAGEN[i];
      var karte = h("section", { class: "aussage", "data-i": i },
        h("div", { class: "aussage-kopf" },
          h("div", { class: "aussage-text" }, au.t),
          LEG.vorleseKnopf(au.t + " Zum Beispiel: " + au.b)),
        h("div", { class: "beispiel" }, h("b", null, "Zum Beispiel: "), au.b),
        LEG.stufenWahl({ wert: wert(i), name: au.t, beimWaehlen: function (w) {
          Z.a = LEG.setzeWert(Z.a, i, w);
          if (Z.fertig) { Z.fertig = false; Z.code = ""; }
          merke();
          karte.classList.remove("offen-fehlt");
          var n = LEG.anzahlBeantwortet(Z.a);
          var balken = app.querySelector(".fortschritt>i");
          if (balken) balken.style.width = Math.round((n / LEG.N) * 100) + "%";
        } }));
      karten.push(karte);
      app.appendChild(karte);
    })(i);
    function weiter() {
      var fehlt = null;
      karten.forEach(function (k) {
        var offen = wert(+k.getAttribute("data-i")) === 0;
        k.classList.toggle("offen-fehlt", offen);
        if (offen && !fehlt) fehlt = k;
      });
      if (fehlt) {
        fehlt.scrollIntoView({ behavior: "smooth", block: "center" });
        LEG.hinweis("Hier fehlt noch deine Antwort.");
        return;
      }
      if (bi < NB - 1) { gehe(bi + 2); return; }
      pruefeGanzenBogen().then(function (ok) { if (ok) gehe(S_STAERKEN); });
    }
    app.appendChild(leiste(
      knopf("Zurück", "ghost", function () { gehe(bi === 0 ? S_START : bi); }),
      knopf(bi < NB - 1 ? "Weiter" : "Weiter zu meinen Stärken", "", weiter)));
  }

  /* Ausfüllhilfe: überall dieselbe Stufe? sehr schnell fertig? (je einmal fragen) */
  function pruefeGanzenBogen() {
    var erster = wert(0), alleGleich = true;
    for (var i = 1; i < LEG.N; i++) if (wert(i) !== erster) { alleGleich = false; break; }
    var sekunden = Z.start ? (Date.now() - Z.start) / 1000 : 9999;
    if (alleGleich && !Z.gewarnt.gleich) {
      Z.gewarnt.gleich = true; merke();
      return LEG.dialog({ titel: "Überall dieselbe Stufe?",
        inhalt: "Du hast bei allen 24 Aussagen dieselbe Stufe gewählt. Schau noch einmal hin: Was kannst du schon gut? Was möchtest du üben?",
        knoepfe: [{ text: "Das passt so", wert: true }, { text: "Noch einmal ansehen", wert: false, art: "haupt" }] })
        .then(function (w) { if (w === true) return true; gehe(1); return false; });
    }
    if (sekunden < 75 && !Z.gewarnt.schnell) {
      Z.gewarnt.schnell = true; merke();
      return LEG.dialog({ titel: "Das ging schnell",
        inhalt: "Hast du jede Aussage in Ruhe gelesen? Dein Bogen ist die Grundlage für dein Gespräch.",
        knoepfe: [{ text: "Ja, das passt", wert: true }, { text: "Noch einmal ansehen", wert: false, art: "haupt" }] })
        .then(function (w) { if (w === true) return true; gehe(1); return false; });
    }
    return Promise.resolve(true);
  }

  /* ---------- Bildschirme 9 und 10: zwei Stärken, zwei Ziele ---------- */
  function auswahl(art) {
    var istS = art === "s";
    var liste = istS ? Z.s : Z.z, andere = istS ? Z.z : Z.s;
    var alle = !!Z["alle_" + art];
    // Vorschläge: bei Stärken die höchsten Stufen zuerst, bei Zielen die niedrigsten
    var werte = [];
    for (var i = 0; i < LEG.N; i++) werte.push(wert(i));
    var sortiert = LEG.AUSSAGEN.map(function (a) { return a.i; }).sort(function (x, y) {
      return istS ? (werte[y] - werte[x]) || (x - y) : (werte[x] - werte[y]) || (x - y);
    });
    var grenze = werte[sortiert[Math.min(3, LEG.N - 1)]];
    var vorschlag = sortiert.filter(function (i) { return istS ? werte[i] >= grenze : werte[i] <= grenze; });
    if (vorschlag.length > 12) vorschlag = vorschlag.slice(0, 12);
    liste.forEach(function (i) { if (vorschlag.indexOf(i) < 0) vorschlag.push(i); });
    var rest = sortiert.filter(function (i) { return vorschlag.indexOf(i) < 0; });

    var zaehler = h("span", { class: "status" });
    function maleZaehler() {
      zaehler.textContent = liste.length + " von 2 gewählt";
      zaehler.className = "status" + (liste.length === 2 ? " ok" : "");
    }
    function zeile(i) {
      var au = LEG.AUSSAGEN[i];
      var gesperrt = andere.indexOf(i) >= 0;
      var k = h("button", { type: "button", class: "wahl" + (liste.indexOf(i) >= 0 ? " an-" + art : ""), disabled: gesperrt,
        "aria-pressed": liste.indexOf(i) >= 0 ? "true" : "false" },
        LEG.pflanze(werte[i], 42),
        h("span", { class: "wahl-text" }, au.t,
          h("span", { class: "wahl-stufe" }, gesperrt ? (istS ? "Das ist schon eines deiner Ziele." : "Das ist schon eine deiner Stärken.") : "Deine Einschätzung: " + stufeText(werte[i]))),
        h("span", { class: "haken" }, LEG.icon("haken", 18)));
      k.addEventListener("click", function () {
        var pos = liste.indexOf(i);
        function setzen() {
          liste.push(i);
          if (Z.fertig) { Z.fertig = false; Z.code = ""; }
          merke();
          k.classList.add("an-" + art); k.setAttribute("aria-pressed", "true"); maleZaehler();
        }
        if (pos >= 0) {
          liste.splice(pos, 1);
          if (Z.fertig) { Z.fertig = false; Z.code = ""; }
          merke();
          k.classList.remove("an-" + art); k.setAttribute("aria-pressed", "false"); maleZaehler();
          return;
        }
        if (liste.length >= 2) { LEG.hinweis("Du kannst nur zwei wählen. Tippe eine andere noch einmal an, dann ist sie wieder frei."); return; }
        if (istS && werte[i] === 1) {
          LEG.dialog({ titel: "Ist das eine Stärke?",
            inhalt: "Bei dieser Aussage hast du „Das möchte ich noch üben“ gewählt. Möchtest du sie trotzdem als Stärke markieren?",
            knoepfe: [{ text: "Ja, das ist eine Stärke", wert: true }, { text: "Nein, andere wählen", wert: false, art: "haupt" }] })
            .then(function (w) { if (w === true) setzen(); });
          return;
        }
        if (!istS && werte[i] === 4) {
          LEG.dialog({ titel: "Daran arbeiten?",
            inhalt: "Bei dieser Aussage hast du „Das kann ich sicher“ gewählt. Möchtest du trotzdem daran arbeiten?",
            knoepfe: [{ text: "Ja, daran will ich arbeiten", wert: true }, { text: "Nein, andere wählen", wert: false, art: "haupt" }] })
            .then(function (w) { if (w === true) setzen(); });
          return;
        }
        setzen();
      });
      return k;
    }
    LEG.leeren(app);
    app.appendChild(LEG.kopf("Mein Lernstand", Z.name));
    var titel = istS ? "Meine Stärken" : "Meine Ziele";
    var auftrag = istS ? "Tippe auf zwei Aussagen, in denen du besonders stark bist."
                       : "Tippe auf zwei Aussagen, an denen du arbeiten möchtest.";
    app.appendChild(h("div", { class: "card creme" },
      h("div", { class: "zeile auseinander" },
        h("h1", { class: "zeile" }, LEG.icon(istS ? "stern" : "ziel", 28), titel),
        LEG.vorleseKnopf(titel + ". " + auftrag)),
      h("p", null, auftrag),
      zaehler));
    maleZaehler();
    app.appendChild(h("h3", null, istS ? "Hier hast du dich am höchsten eingeschätzt" : "Hier möchtest du am meisten üben"));
    vorschlag.forEach(function (i) { app.appendChild(zeile(i)); });
    if (rest.length) {
      if (alle) {
        app.appendChild(h("h3", null, "Alle anderen Aussagen"));
        rest.forEach(function (i) { app.appendChild(zeile(i)); });
      } else {
        app.appendChild(h("div", { class: "btns" }, knopf("Alle anderen Aussagen zeigen", "leise", function () {
          Z["alle_" + art] = true; merke(); zeige();
        })));
      }
    }
    app.appendChild(leiste(
      knopf("Zurück", "ghost", function () { gehe(istS ? NB : S_STAERKEN); }),
      knopf("Weiter", "", function () {
        if (liste.length !== 2) { LEG.hinweis("Wähle bitte genau zwei Aussagen."); return; }
        gehe(istS ? S_ZIELE : S_ANLIEGEN);
      })));
  }

  /* ---------- Bildschirm 11: Anliegen ---------- */
  function anliegen() {
    var zaehler = h("div", { class: "zaehler" });
    var feld = h("textarea", { id: "anliegen", maxlength: MAX_TEXT, rows: 4, placeholder: "Ich möchte besprechen, wie ich …" });
    feld.value = Z.t;
    var nichts = h("button", { type: "button", class: "btn " + (Z.nichts ? "" : "leise"), "aria-pressed": Z.nichts ? "true" : "false" },
      "Ich habe gerade nichts Bestimmtes");
    function male() {
      zaehler.textContent = feld.value.length + " von " + MAX_TEXT + " Zeichen";
      nichts.className = "btn " + (Z.nichts ? "" : "leise");
      nichts.setAttribute("aria-pressed", Z.nichts ? "true" : "false");
    }
    function geaendert() { if (Z.fertig) { Z.fertig = false; Z.code = ""; } }
    feld.addEventListener("input", function () {
      Z.t = feld.value; if (Z.t.trim()) Z.nichts = false; feld.classList.remove("fehlt"); geaendert(); merke(); male();
    });
    nichts.addEventListener("click", function () {
      Z.nichts = !Z.nichts; if (Z.nichts) { Z.t = ""; feld.value = ""; } geaendert(); merke(); male();
    });
    var starter = h("div", { class: "starter" }, LEG.STARTER_ANLIEGEN.map(function (s) {
      return h("button", { type: "button", onclick: function () {
        if (!feld.value.trim()) feld.value = s;
        feld.focus(); feld.setSelectionRange(feld.value.length, feld.value.length);
        Z.t = feld.value; Z.nichts = false; geaendert(); merke(); male();
      } }, s + "…");
    }));
    var auftrag = "Was möchtest du im Gespräch ansprechen? Schreib einen Satz. Du kannst auch einen Satzanfang antippen.";
    LEG.leeren(app);
    app.appendChild(LEG.kopf("Mein Lernstand", Z.name));
    app.appendChild(h("div", { class: "card creme" },
      h("div", { class: "zeile auseinander" }, h("h1", null, "Das möchte ich im Gespräch ansprechen"), LEG.vorleseKnopf(auftrag)),
      h("p", null, auftrag)));
    app.appendChild(h("div", { class: "card" },
      h("label", { class: "f", for: "anliegen" }, "Mein Anliegen"),
      starter, feld, zaehler,
      h("div", { class: "btns" }, nichts)));
    male();
    app.appendChild(leiste(
      knopf("Zurück", "ghost", function () { gehe(S_ZIELE); }),
      knopf("Weiter", "", function () {
        Z.t = feld.value.replace(/\s+/g, " ").trim(); merke();
        if (!Z.nichts && LEG.woerter(Z.t) < 3) {
          feld.classList.add("fehlt");
          LEG.hinweis("Schreib bitte einen ganzen Satz. Oder tippe auf „Ich habe gerade nichts Bestimmtes“.");
          return;
        }
        gehe(S_UEBERSICHT);
      })));
  }

  /* ---------- Bildschirm 12: Übersicht ---------- */
  function bogenListe(mitAendern) {
    var teile = [];
    LEG.BEREICHE.forEach(function (ber, bi) {
      teile.push(h("div", { class: "bogen-ber zeile auseinander" }, ber.nr + " " + ber.titel,
        mitAendern ? h("a", { href: "#", class: "klein no-print", onclick: function (ev) { ev.preventDefault(); gehe(bi + 1); } }, "Ändern") : null));
      for (var i = ber.von; i < ber.bis; i++) {
        teile.push(h("div", { class: "bogen-zeile" },
          LEG.pflanze(wert(i) || 1, 32),
          h("span", { class: "t" }, LEG.AUSSAGEN[i].t, h("span", { class: "st" }, stufeText(wert(i)))),
          Z.s.indexOf(i) >= 0 ? LEG.marke("s") : null,
          Z.z.indexOf(i) >= 0 ? LEG.marke("z") : null));
      }
    });
    return teile;
  }
  function vollstaendig() {
    return LEG.anzahlBeantwortet(Z.a) === LEG.N && Z.s.length === 2 && Z.z.length === 2 && (Z.nichts || LEG.woerter(Z.t) >= 3) && Z.name && Z.klasse;
  }
  function ersteLuecke() {
    for (var bi = 0; bi < NB; bi++) {
      for (var i = LEG.BEREICHE[bi].von; i < LEG.BEREICHE[bi].bis; i++) if (!wert(i)) return bi + 1;
    }
    if (Z.s.length !== 2) return S_STAERKEN;
    if (Z.z.length !== 2) return S_ZIELE;
    if (!(Z.nichts || LEG.woerter(Z.t) >= 3)) return S_ANLIEGEN;
    return S_START;
  }
  function uebersicht() {
    if (!vollstaendig()) { Z.schritt = ersteLuecke(); merke(); zeige(); return; }
    function kopfzeile(text, ziel) {
      return h("div", { class: "zeile auseinander" }, h("h2", null, text),
        h("a", { href: "#", class: "klein no-print", onclick: function (ev) { ev.preventDefault(); gehe(ziel); } }, "Ändern"));
    }
    function markiert(liste, art) {
      return liste.map(function (i) {
        return h("div", { class: "bogen-zeile" }, LEG.icon(art === "s" ? "stern" : "ziel", 24), h("span", { class: "t" }, LEG.AUSSAGEN[i].t));
      });
    }
    LEG.leeren(app);
    app.appendChild(LEG.kopf("Mein Lernstand", "Selbsteinschätzung"));
    app.appendChild(h("div", { class: "card creme no-print" },
      h("h1", null, "Stimmt alles?"),
      h("p", null, "Schau deinen Bogen noch einmal an. Du kannst alles ändern.")));
    app.appendChild(h("div", { class: "card" }, kopfzeile(Z.name, S_START),
      h("p", { class: "muted" }, "Klasse " + Z.klasse + " · " + LEG.datumDE(Z.d || LEG.heute()))));
    app.appendChild(h("div", { class: "card" }, kopfzeile("Meine Stärken", S_STAERKEN), markiert(Z.s, "s")));
    app.appendChild(h("div", { class: "card" }, kopfzeile("Meine Ziele", S_ZIELE), markiert(Z.z, "z")));
    app.appendChild(h("div", { class: "card" }, kopfzeile("Das möchte ich im Gespräch ansprechen", S_ANLIEGEN),
      h("p", null, Z.nichts ? "Ich habe gerade nichts Bestimmtes." : Z.t)));
    app.appendChild(h("div", { class: "card" }, h("h2", null, "Mein ganzer Bogen"), bogenListe(true)));
    app.appendChild(h("div", { class: "card no-print" },
      h("p", null, LEG.icon("schloss", 18), " Wenn du auf „Fertig“ tippst, wird dein Bogen verschlüsselt. Nur deine Lehrkraft kann ihn lesen.")));
    app.appendChild(leiste(
      knopf("Zurück", "ghost", function () { gehe(S_ANLIEGEN); }),
      knopf("Fertig", "", abschliessen)));
  }
  function abschliessen() {
    if (!PK) { LEG.hinweis("Der Link ist nicht vollständig. Bitte scanne den QR-Code deiner Lehrkraft."); return; }
    try {
      Z.d = LEG.heute();
      Z.code = K.versiegeln(PK, { v: 1, d: Z.d, k: Z.klasse, n: Z.name, a: Z.a, s: Z.s.slice().sort(function (x, y) { return x - y; }),
        z: Z.z.slice().sort(function (x, y) { return x - y; }), t: Z.nichts ? "" : Z.t });
      Z.fertig = true;
      gehe(S_FERTIG);
    } catch (e) {
      LEG.dialog({ titel: "Das hat nicht geklappt", inhalt: "Der Bogen konnte nicht verschlüsselt werden. Lade die Seite neu und versuche es noch einmal." });
    }
  }

  /* ---------- Bildschirm 13: Fertig, Code abgeben ---------- */
  function fertig() {
    if (!Z.fertig || !Z.code) { Z.schritt = S_UEBERSICHT; merke(); zeige(); return; }
    var iserv = String((CFG.iserv || {})[Z.klasse] || "");
    if (!/^https:\/\//.test(iserv)) iserv = "";
    var aufgabe = CFG.iservTitel ? "die Aufgabe „" + CFG.iservTitel + "“" : "die Aufgabe für das Lernentwicklungsgespräch";
    var codefeld = h("div", { class: "codefeld", id: "code", tabindex: 0, "aria-label": "Dein Code" }, Z.code);
    var kopierKnopf = knopf("Code kopieren", "gross", function () {
      LEG.kopieren(Z.code).then(function (ok) {
        LEG.hinweis(ok ? "Kopiert. Füge den Code jetzt in IServ ein." : "Das Kopieren hat nicht geklappt. Markiere den Code und kopiere ihn von Hand.");
      });
    });
    LEG.leeren(app);
    app.appendChild(LEG.kopf("Mein Lernstand", Z.name));
    app.appendChild(h("div", { class: "card gut" },
      h("div", { class: "zeile" }, LEG.pflanze(4, 56), h("div", { class: "luft" },
        h("h1", null, "Geschafft!"),
        h("p", null, "Dein Bogen ist fertig und verschlüsselt.")))));
    app.appendChild(h("div", { class: "card" },
      h("h2", null, "So gibst du deinen Bogen ab"),
      h("ol", { class: "schritte-liste" },
        h("li", null, h("span", null, "Tippe auf „Code kopieren“.")),
        h("li", null, h("span", null, iserv
          ? "Tippe auf „Zu IServ“. Dort öffnet sich " + aufgabe + ". Füge den Code als Text ein und gib ab."
          : "Öffne in IServ " + aufgabe + ". Füge den Code dort als Text ein und gib ab.")),
        h("li", null, h("span", null, "Im Gespräch kannst du auch den QR-Code unten zeigen."))),
      h("div", { class: "btns" }, kopierKnopf,
        iserv ? h("a", { class: "btn ghost gross", href: iserv, target: "_blank", rel: "noopener noreferrer" }, "Zu IServ") : null),
      h("label", { class: "f" }, "Dein Code"),
      codefeld));
    app.appendChild(h("div", { class: "card" },
      h("h2", null, "Dein QR-Code für das Gespräch"),
      h("div", { class: "qrbox" }, LEG.qr(Z.code, "M")),
      h("p", { class: "klein muted" }, "Der Code ist verschlüsselt. Niemand außer deiner Lehrkraft kann ihn lesen.")));
    app.appendChild(h("div", { class: "card" },
      h("h2", null, "Noch etwas?"),
      h("div", { class: "btns" },
        knopf("Meinen Bogen ansehen oder ändern", "leise", function () {
          LEG.dialog({ titel: "Bogen ansehen",
            inhalt: "Du kannst deinen Bogen ansehen. Wenn du etwas änderst, entsteht ein neuer Code. Gib dann den neuen Code ab.",
            knoepfe: [{ text: "Abbrechen", wert: false }, { text: "Bogen ansehen", wert: true, art: "haupt" }] })
            .then(function (w) { if (w === true) gehe(S_UEBERSICHT); });
        }),
        knopf("Alles auf diesem Gerät löschen", "leise", function () {
          LEG.frage("Wirklich löschen?", "Dein Bogen wird von diesem Gerät gelöscht. Hast du den Code schon abgegeben? Sonst ist er weg.", "Ja, löschen", "Abbrechen")
            .then(function (ja) {
              if (!ja) return;
              var pk = Z.pk;
              try { window.localStorage.removeItem(SCHLUESSEL); } catch (e) { /* egal */ }
              Z = neu(); Z.pk = pk;
              if (par.c) Z.klasse = par.c;
              zeige(); nachOben();
              LEG.hinweis("Gelöscht.");
            });
        })),
      h("p", { class: "klein muted" }, "Dein Bogen bleibt auf diesem Gerät gespeichert, bis du ihn löschst. Nutzt du ein Gerät der Schule? Dann lösche ihn nach der Abgabe.")));
  }

  /* ---------- Steuerung ---------- */
  function zeige() {
    var s = Z.schritt;
    document.title = "Mein Lernstand · Lernentwicklungsgespräch";
    if (s === S_START || !Z.name || !Z.klasse) return start();
    if (s >= 1 && s <= NB) return bereich(s - 1);
    if (s === S_STAERKEN) return auswahl("s");
    if (s === S_ZIELE) return auswahl("z");
    if (s === S_ANLIEGEN) return anliegen();
    if (s === S_UEBERSICHT) return uebersicht();
    if (s === S_FERTIG) return fertig();
    return start();
  }
  // Beim Öffnen immer mit dem Startbildschirm beginnen, damit Name und Klasse sichtbar sind
  Z.schritt = Z.fertig ? S_FERTIG : S_START;
  zeige();
  // Wird in der offenen Seite ein anderer Link aufgerufen (#k=… oder #c=…), neu laden, damit er gilt
  window.addEventListener("hashchange", function () { window.location.reload(); });

  // Für Tests
  LEG._sus = { zustand: function () { return Z; } };
})();
