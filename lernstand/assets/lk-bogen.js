/* Lernentwicklungsgespräch BF · Lehrkraft: Einschätzungsbogen und Übertragen eines Papierbogens */
(function () {
  "use strict";
  var LEG = window.LEG, h = LEG.h, L = LEG.lager, LK = LEG.lk;
  var zeigeSelbst = false;

  function nachbarn(t) {
    var liste = t.kl.sus;
    return { vor: t.nr > 0 ? liste[t.nr - 1] : null, nach: t.nr < liste.length - 1 ? liste[t.nr + 1] : null };
  }
  function zurueckLink(kl) {
    return h("a", { href: "#/klasse/" + encodeURIComponent(kl.name), class: "klein no-print" }, "← Klasse " + kl.name);
  }

  /* ---------- Einschätzungsbogen der Lehrkraft ---------- */
  LK.seiten.bogen = function (teile) {
    var t = L.person(teile[0]);
    if (!t) { LK.gehe("klasse"); return; }
    var p = t.p, kl = t.kl, nb = nachbarn(t);
    var a = p.lk ? p.lk.a : LEG.leereAntworten();
    var notizText = p.lk ? p.lk.notiz || "" : "";
    var inhalt = LK.rahmen("klasse");
    var stand = h("span", { class: "status" });
    function maleStand() {
      var n = LEG.anzahlBeantwortet(a);
      stand.textContent = n + " von " + LEG.N;
      stand.className = "status" + (n === LEG.N ? " ok" : n ? " teil" : "");
    }
    function sichern() {
      p.lk = { a: a, notiz: notizText, ts: Date.now() };
      p.wahl = null;
      L.speichern();
      maleStand();
    }
    var S = L.statusSelbst(p) ? p.selbst : null;
    var kopf = h("div", { class: "card" },
      zurueckLink(kl),
      h("div", { class: "zeile auseinander" },
        h("h1", { class: "zeile" }, LEG.icon("herz", 26), "Einschätzung: " + p.name), stand),
      h("p", { class: "muted" }, "Wähle zu jeder Aussage deine Stufe. Bei mehreren Lehrkräften einigt ihr euch auf einen Wert. Es wird sofort gespeichert."),
      S ? h("div", { class: "btns no-print" }, h("button", { type: "button", class: "btn schmal " + (zeigeSelbst ? "" : "leise"), "aria-pressed": zeigeSelbst ? "true" : "false",
        onclick: function () { zeigeSelbst = !zeigeSelbst; LK.zeige(); } },
        LEG.icon("sonne", 16), zeigeSelbst ? "Selbsteinschätzung ausblenden" : "Selbsteinschätzung einblenden")) : null);
    inhalt.appendChild(kopf);
    maleStand();

    LEG.BEREICHE.forEach(function (ber) {
      var karte = h("div", { class: "card lk" }, h("h2", null, ber.nr + " " + ber.titel));
      for (var i = ber.von; i < ber.bis; i++) (function (i) {
        var links = h("div", { class: "t" }, LEG.AUSSAGEN[i].t);
        if (S && zeigeSelbst) {
          var sw = LEG.wertBei(S.a, i);
          links.appendChild(h("div", { class: "selbst" },
            h("span", { class: "wer ich" }, LEG.icon("sonne", 14), "Ich: " + LEG.STUFEN[sw - 1].kurz),
            S.s.indexOf(i) >= 0 ? LEG.marke("s") : null,
            S.z.indexOf(i) >= 0 ? LEG.marke("z") : null));
        }
        karte.appendChild(h("div", { class: "lkz" }, links,
          LEG.stufenWahl({ wert: LEG.wertBei(a, i), klein: true, name: LEG.AUSSAGEN[i].t,
            beimWaehlen: function (w) { a = LEG.setzeWert(a, i, w); sichern(); } })));
      })(i);
      inhalt.appendChild(karte);
    });

    var notiz = h("textarea", { rows: 4, id: "notiz", maxlength: 1500, placeholder: "Beobachtungen und Beispiele, die du im Gespräch ansprechen möchtest" });
    notiz.value = notizText;
    notiz.addEventListener("input", function () { notizText = notiz.value; sichern(); });
    inhalt.appendChild(h("div", { class: "card" },
      h("label", { class: "f", for: "notiz" }, "Weitere Bemerkungen und Beispiele für das Gespräch"),
      notiz,
      h("p", { class: "klein muted" }, "Die Bemerkungen siehst nur du. In der Beamer-Ansicht sind sie ausgeblendet.")));

    inhalt.appendChild(h("div", { class: "leiste no-print" }, h("div", { class: "leiste-innen" },
      nb.vor ? h("a", { class: "btn ghost", href: "#/bogen/" + nb.vor.id, "aria-label": "Vorherige Person: " + nb.vor.name }, "←") : null,
      h("a", { class: "btn ghost", href: "#/gespraech/" + p.id }, "Zum Gespräch"),
      nb.nach ? h("a", { class: "btn", href: "#/bogen/" + nb.nach.id }, "Weiter: " + nb.nach.name)
              : h("a", { class: "btn", href: "#/klasse/" + encodeURIComponent(kl.name) }, "Fertig"))));
  };

  /* ---------- Papierbogen der Schülerin / des Schülers übertragen ---------- */
  LK.seiten.papier = function (teile) {
    var t = L.person(teile[0]);
    if (!t) { LK.gehe("klasse"); return; }
    var p = t.p, kl = t.kl;
    var alt = p.selbst;
    var a = alt ? alt.a : LEG.leereAntworten();
    var s = alt ? alt.s.slice() : [], z = alt ? alt.z.slice() : [];
    var text = alt ? alt.t || "" : "";
    var datum = alt ? alt.d : LEG.heute();
    var inhalt = LK.rahmen("klasse");
    var stand = h("span", { class: "status" });
    function maleStand() {
      var n = LEG.anzahlBeantwortet(a);
      stand.textContent = n + " von " + LEG.N + " · " + s.length + " Stärken · " + z.length + " Ziele";
      stand.className = "status" + (n === LEG.N && s.length === 2 && z.length === 2 ? " ok" : n ? " teil" : "");
    }
    function sichern() {
      p.selbst = { a: a, s: s.slice().sort(function (x, y) { return x - y; }), z: z.slice().sort(function (x, y) { return x - y; }),
        t: text, d: datum, quelle: "papier", ts: Date.now() };
      p.wahl = null;
      L.speichern();
      maleStand();
    }
    inhalt.appendChild(h("div", { class: "card" },
      zurueckLink(kl),
      h("div", { class: "zeile auseinander" }, h("h1", { class: "zeile" }, LEG.icon("sonne", 26), "Papierbogen: " + p.name), stand),
      h("p", { class: "muted" }, "Übertrage hier die Kreuze vom Papierbogen „Mein Lernstand“. Markiere dazu die zwei Stärken (blau) und die zwei Ziele (grün)."),
      alt && alt.quelle === "code" ? h("p", { class: "meldung" }, "Für diese Person gibt es schon einen digitalen Bogen vom " + LEG.datumDE(alt.d) + ". Änderungen hier überschreiben ihn.") : null));
    maleStand();

    LEG.BEREICHE.forEach(function (ber) {
      var karte = h("div", { class: "card" }, h("h2", null, ber.nr + " " + ber.titel));
      for (var i = ber.von; i < ber.bis; i++) (function (i) {
        function schalter(art) {
          var liste = art === "s" ? s : z, andere = art === "s" ? z : s;
          var k = h("button", { type: "button", class: "vgl-knopf" + (liste.indexOf(i) >= 0 ? " an" : ""), "aria-pressed": liste.indexOf(i) >= 0 ? "true" : "false" },
            LEG.icon(art === "s" ? "stern" : "ziel", 14), art === "s" ? " Stärke" : " Ziel");
          k.addEventListener("click", function () {
            var pos = liste.indexOf(i);
            if (pos >= 0) liste.splice(pos, 1);
            else {
              if (liste.length >= 2) { LEG.hinweis("Es sind schon zwei markiert."); return; }
              var pa = andere.indexOf(i);
              if (pa >= 0) andere.splice(pa, 1);
              liste.push(i);
            }
            sichern();
            LK.zeige();
          });
          return k;
        }
        karte.appendChild(h("div", { class: "lkz" },
          h("div", { class: "t" }, LEG.AUSSAGEN[i].t, h("div", { class: "selbst" }, schalter("s"), schalter("z"))),
          LEG.stufenWahl({ wert: LEG.wertBei(a, i), klein: true, name: LEG.AUSSAGEN[i].t,
            beimWaehlen: function (w) { a = LEG.setzeWert(a, i, w); sichern(); } })));
      })(i);
      inhalt.appendChild(karte);
    });

    var feld = h("textarea", { rows: 3, id: "anl", maxlength: 240 });
    feld.value = text;
    feld.addEventListener("input", function () { text = feld.value; sichern(); });
    var dat = h("input", { type: "date", id: "dat", value: datum });
    dat.addEventListener("change", function () { if (dat.value) { datum = dat.value; sichern(); } });
    inhalt.appendChild(h("div", { class: "card" },
      h("label", { class: "f", for: "anl" }, "Das möchte ich im Gespräch ansprechen"), feld,
      h("label", { class: "f", for: "dat" }, "Datum des Bogens"), dat));
    inhalt.appendChild(h("div", { class: "leiste no-print" }, h("div", { class: "leiste-innen" },
      h("a", { class: "btn ghost", href: "#/klasse/" + encodeURIComponent(kl.name) }, "Zur Klasse"),
      h("a", { class: "btn", href: "#/bogen/" + p.id }, "Weiter zur Einschätzung"))));
  };
})();
