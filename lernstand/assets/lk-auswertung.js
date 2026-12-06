/* Lernentwicklungsgespräch BF · Lehrkraft: Auswertung der Klasse
   Alles wird auf diesem Gerät berechnet. Es wird nichts übertragen. */
(function () {
  "use strict";
  var LEG = window.LEG, h = LEG.h, L = LEG.lager, LK = LEG.lk;
  var sortierung = "bogen";
  var zeigeMatrix = false;

  function komma(x) { return (Math.round(x * 10) / 10).toFixed(1).replace(".", ","); }
  function mittel(l) { var s = 0; l.forEach(function (x) { s += x; }); return l.length ? s / l.length : 0; }
  function pos(m) { return ((m - 1) / 3 * 100).toFixed(1) + "%"; }
  function wert(art, m) {
    return h("span", { class: "wer " + art, title: art === "ich" ? "Mittelwert der Selbsteinschätzungen" : "Mittelwert der Lehrkraft" },
      LEG.icon(art === "ich" ? "sonne" : "herz", 15), m ? komma(m) : "–");
  }

  /* Spur von 1 bis 4 mit Sonne (Ich, Kreis) und Herz (Lehrkraft, Raute) */
  function spur(mI, mL, name) {
    var s = h("div", { class: "spur", role: "img",
      "aria-label": name + ": Ich " + (mI ? komma(mI) : "ohne Wert") + ", Lehrkraft " + (mL ? komma(mL) : "ohne Wert") + ", Skala 1 bis 4",
      title: "Ich " + (mI ? komma(mI) : "–") + " · Lehrkraft " + (mL ? komma(mL) : "–") });
    [0, 1, 2, 3].forEach(function (k) { s.appendChild(h("span", { class: "teil", style: { left: (k / 3 * 100).toFixed(2) + "%" } })); });
    if (mI && mL) {
      var a = Math.min(mI, mL), b = Math.max(mI, mL);
      s.appendChild(h("span", { class: "band", style: { left: pos(a), width: ((b - a) / 3 * 100).toFixed(1) + "%" } }));
    }
    if (mL) s.appendChild(h("span", { class: "punkt lk", style: { left: pos(mL) } }));
    if (mI) s.appendChild(h("span", { class: "punkt ich", style: { left: pos(mI) } }));
    return h("div", { class: "spur-huelle" }, s);
  }
  function verteilung(c, n) {
    var b = h("div", { class: "verteil", role: "img",
      "aria-label": LEG.STUFEN.map(function (st, k) { return st.kurz + ": " + c[k]; }).join(", "),
      title: LEG.STUFEN.map(function (st, k) { return st.kurz + ": " + c[k]; }).join(" · ") });
    c.forEach(function (x, k) { if (x) b.appendChild(h("i", { class: "v" + (k + 1), style: { width: (x / n * 100).toFixed(1) + "%" } })); });
    return b;
  }

  LK.seiten.auswertung = function (teile) {
    if (teile && teile[0] && L.klasse(teile[0])) L.daten.aktuell = teile[0];
    var inhalt = LK.rahmen("auswertung");
    var kl = LK.aktuelleKlasse();
    if (!kl) {
      inhalt.appendChild(h("div", { class: "card creme" }, h("h1", null, "Auswertung"),
        h("p", null, "Lege zuerst unter „Klasse“ eine Klasse an."),
        h("div", { class: "btns" }, h("a", { class: "btn", href: "#/klasse" }, "Zur Klasse"))));
      return;
    }
    function male() { LK.zeige(); }

    var reiter = h("div", { class: "nav no-print", "aria-label": "Klassen" });
    L.daten.klassen.forEach(function (k) {
      reiter.appendChild(h("a", { href: "#/auswertung/" + encodeURIComponent(k.name), class: k.name === kl.name ? "an" : "" }, k.name + " (" + k.sus.length + ")"));
    });
    inhalt.appendChild(reiter);

    var sus = kl.sus, N = sus.length;
    var mitS = sus.filter(function (p) { return L.statusSelbst(p); });
    var mitL = sus.filter(function (p) { return L.statusLk(p) === LEG.N; });
    var beide = sus.filter(function (p) { return L.statusSelbst(p) && L.statusLk(p) === LEG.N; });
    var gespr = sus.filter(function (p) { return p.gespraech && p.gespraech.fertig; });
    var rOffen = gespr.filter(function (p) { return !p.rueck; });
    var heute = LEG.heute();

    inhalt.appendChild(h("div", { class: "card" },
      h("div", { class: "zeile auseinander" },
        h("h1", null, "Auswertung " + kl.name),
        h("button", { type: "button", class: "btn schmal leise no-print", onclick: function () { window.print(); } }, "Drucken oder als PDF sichern")),
      h("p", { class: "muted klein" }, "Stand " + LEG.datumDE(heute) + ". Die Auswertung entsteht auf diesem Gerät und wird nicht übertragen.")));

    function kachel(w, name) { return h("div", { class: "kachel" }, h("div", { class: "wert" }, w), h("div", { class: "name" }, name)); }
    inhalt.appendChild(h("div", { class: "kacheln" },
      kachel(mitS.length + " von " + N, "Bögen „Mein Lernstand“"),
      kachel(mitL.length + " von " + N, "Einschätzungen der Lehrkraft"),
      kachel(gespr.length + " von " + N, "Gespräche geführt"),
      kachel(String(rOffen.length), "Rückschauen offen")));

    if (!mitS.length && !mitL.length) {
      inhalt.appendChild(h("div", { class: "card creme" }, h("p", null, "Noch gibt es nichts auszuwerten. Lies unter „Klasse“ die Codes ein und trage deine Einschätzungen ein.")));
      return;
    }
    if (mitS.length < 3) {
      inhalt.appendChild(h("p", { class: "klein muted" }, "Bisher " + (mitS.length === 1 ? "ist 1 Bogen" : "sind " + mitS.length + " Bögen") + " da. Die Zahlen sagen noch wenig über die Klasse aus."));
    }

    /* ----- Bereiche im Überblick ----- */
    var bereichKarte = h("div", { class: "card" },
      h("h2", null, "Die acht Bereiche im Überblick"),
      h("p", { class: "klein muted" }, "Mittelwert auf der Skala von 1 (noch üben) über 2 (schon etwas) und 3 (meistens) bis 4 (sicher). Ich: " + mitS.length + (mitS.length === 1 ? " Bogen" : " Bögen") + ", Lehrkraft: " + mitL.length + (mitL.length === 1 ? " Einschätzung." : " Einschätzungen.")),
      h("div", { class: "legende-zeile" },
        h("span", null, h("span", { class: "punkt-l" }), "Ich (Selbsteinschätzung)"),
        h("span", null, h("span", { class: "punkt-l lk" }), "Lehrkraft")));
    LEG.BEREICHE.forEach(function (ber) {
      var wI = [], wL = [];
      for (var i = ber.von; i < ber.bis; i++) {
        mitS.forEach(function (p) { wI.push(LEG.wertBei(p.selbst.a, i)); });
        mitL.forEach(function (p) { wL.push(LEG.wertBei(p.lk.a, i)); });
      }
      var mI = mittel(wI), mL = mittel(wL);
      bereichKarte.appendChild(h("div", { class: "balkenzeile" },
        h("div", { class: "bname" }, ber.nr + " " + ber.titel),
        spur(mI, mL, ber.titel),
        h("div", { class: "werte" }, wert("ich", mI), wert("lk", mL))));
    });
    bereichKarte.appendChild(h("div", { class: "balkenzeile achsenzeile", "aria-hidden": "true" },
      h("div", { class: "bname" }), h("div", { class: "spur-huelle" }, h("div", { class: "achse" },
        LEG.STUFEN.map(function (st, k) { return h("span", { style: { left: (k / 3 * 100).toFixed(2) + "%" } }, String(st.w)); }))),
      h("div", { class: "werte", style: { visibility: "hidden" } }, wert("ich", 1), wert("lk", 1))));
    inhalt.appendChild(bereichKarte);

    /* ----- Alle 24 Aussagen ----- */
    if (mitS.length) {
      var zeilen = LEG.AUSSAGEN.map(function (au) {
        var c = [0, 0, 0, 0], wI = [], wL = [];
        mitS.forEach(function (p) { var w = LEG.wertBei(p.selbst.a, au.i); c[w - 1]++; wI.push(w); });
        mitL.forEach(function (p) { wL.push(LEG.wertBei(p.lk.a, au.i)); });
        return { i: au.i, bereich: au.bereich, t: au.t, c: c, unten: c[0] + c[1], mI: mittel(wI), mL: mittel(wL) };
      });
      if (sortierung === "bedarf") zeilen.sort(function (a, b) { return (b.unten - a.unten) || (a.mI - b.mI) || (a.i - b.i); });
      var tb = h("tbody", null), letzterBereich = -1;
      zeilen.forEach(function (z) {
        if (sortierung === "bogen" && z.bereich !== letzterBereich) {
          letzterBereich = z.bereich;
          tb.appendChild(h("tr", { class: "gruppe" }, h("td", { colspan: 5 }, LEG.BEREICHE[z.bereich].nr + " " + LEG.BEREICHE[z.bereich].titel)));
        }
        tb.appendChild(h("tr", null,
          h("td", null, z.t),
          h("td", { style: { minWidth: "120px" } }, verteilung(z.c, mitS.length), h("div", { class: "klein muted", style: { fontVariantNumeric: "tabular-nums" } }, z.c.join(" · "))),
          h("td", { class: "zahl schmal" }, z.unten + " von " + mitS.length),
          h("td", { class: "zahl schmal" }, komma(z.mI)),
          h("td", { class: "zahl schmal" }, z.mL ? komma(z.mL) : "–")));
      });
      inhalt.appendChild(h("div", { class: "card" },
        h("div", { class: "zeile auseinander" },
          h("h2", null, "Alle 24 Aussagen"),
          h("div", { class: "umschalter no-print" },
            h("button", { type: "button", class: "vgl-knopf" + (sortierung === "bogen" ? " an" : ""), "aria-pressed": sortierung === "bogen" ? "true" : "false",
              onclick: function () { sortierung = "bogen"; male(); } }, "Wie auf dem Bogen"),
            h("button", { type: "button", class: "vgl-knopf" + (sortierung === "bedarf" ? " an" : ""), "aria-pressed": sortierung === "bedarf" ? "true" : "false",
              onclick: function () { sortierung = "bedarf"; male(); } }, "Größter Übungsbedarf zuerst"))),
        h("p", { class: "klein muted" }, "So haben sich die Schülerinnen und Schüler selbst eingeschätzt. Die Zahlen unter dem Balken sind die Personen je Stufe."),
        h("div", { class: "legende-zeile" }, LEG.STUFEN.map(function (st) {
          return h("span", null, h("span", { class: "farbfeld v" + st.w }), st.w + " " + st.kurz);
        })),
        h("div", { class: "tw" }, h("table", { class: "t" },
          h("thead", null, h("tr", null,
            h("th", null, "Aussage"), h("th", null, "Verteilung"),
            h("th", { class: "zahl", title: "Stufe 1 oder 2" }, "Stufe 1–2"),
            h("th", { class: "zahl" }, "Ø Ich"), h("th", { class: "zahl" }, "Ø Lehrkraft"))),
          tb))));
    }

    /* ----- Stärken und Ziele der Klasse ----- */
    if (mitS.length) {
      var zS = {}, zZ = {};
      mitS.forEach(function (p) {
        (p.selbst.s || []).forEach(function (i) { zS[i] = (zS[i] || 0) + 1; });
        (p.selbst.z || []).forEach(function (i) { zZ[i] = (zZ[i] || 0) + 1; });
      });
      var rang = function (z, icon) {
        var l = Object.keys(z).map(function (k) { return { i: +k, n: z[k] }; }).sort(function (a, b) { return (b.n - a.n) || (a.i - b.i); }).slice(0, 5);
        if (!l.length) return h("p", { class: "muted" }, "Noch nichts markiert.");
        return h("ul", { class: "rangliste" }, l.map(function (e) {
          return h("li", null, h("span", { class: "n" }, e.n + "×"), h("span", null, LEG.AUSSAGEN[e.i].t));
        }));
      };
      inhalt.appendChild(h("div", { class: "zwei" },
        h("div", { class: "zielkarte staerken" }, h("h2", { class: "zeile" }, LEG.icon("stern", 22), "Häufigste Stärken"), rang(zS)),
        h("div", { class: "zielkarte" }, h("h2", { class: "zeile" }, LEG.icon("ziel", 22), "Häufigste Ziele"), rang(zZ))));
    }

    /* ----- Selbstbild und Lehrkraft je Person ----- */
    if (beide.length) {
      var tb2 = h("tbody", null);
      beide.forEach(function (p) {
        var v = L.vergleich(p), g = p.gespraech;
        tb2.appendChild(h("tr", null,
          h("td", null, h("b", null, p.name)),
          h("td", { class: "zahl" }, String(v.gleich.length)),
          h("td", { class: "zahl" }, String(v.strenger.length)),
          h("td", { class: "zahl" }, String(v.staerker.length)),
          h("td", { class: "no-print schmal" }, g && g.fertig
            ? h("a", { href: "#/blatt/" + p.id }, "Blatt")
            : h("a", { href: "#/gespraech/" + p.id }, "Gespräch"))));
      });
      inhalt.appendChild(h("div", { class: "card" },
        h("h2", null, "Selbstbild und Lehrkraft je Person"),
        h("p", { class: "klein muted" }, "Anzahl der 24 Aussagen. „Strenger“ heißt: Die Person schätzt sich niedriger ein als die Lehrkraft. „Stärker“ heißt: Sie schätzt sich höher ein."),
        h("div", { class: "tw" }, h("table", { class: "t" },
          h("thead", null, h("tr", null, h("th", null, "Person"), h("th", { class: "zahl" }, "gleich"),
            h("th", { class: "zahl" }, "strenger"), h("th", { class: "zahl" }, "stärker"), h("th", { class: "no-print" }, ""))),
          tb2))));
    }

    /* ----- Ziele und Rückschau ----- */
    var mitZiel = sus.filter(function (p) {
      return p.gespraech && (p.gespraech.ziele || []).some(function (z) { return z && z.ziel; });
    }).sort(function (a, b) {
      return String(a.gespraech.rueckschau || "9999").localeCompare(String(b.gespraech.rueckschau || "9999")) || a.name.localeCompare(b.name, "de");
    });
    if (mitZiel.length) {
      var wort = { ja: "erreicht", teil: "zum Teil", nein: "noch nicht" };
      var tb3 = h("tbody", null);
      mitZiel.forEach(function (p) {
        var g = p.gespraech, erg = p.rueck ? p.rueck.erg || [] : [];
        var ziele = g.ziele.filter(function (z) { return z && z.ziel; });
        var stand;
        if (p.rueck) stand = h("span", { class: "status ok" }, "Rückschau " + LEG.datumDE(p.rueck.d));
        else if (!g.fertig) stand = h("span", { class: "status teil" }, "Gespräch läuft");
        else if (g.rueckschau && g.rueckschau <= heute) stand = h("span", { class: "status teil" }, "fällig seit " + LEG.datumDE(g.rueckschau));
        else stand = h("span", { class: "status" }, g.rueckschau ? "am " + LEG.datumDE(g.rueckschau) : "kein Termin");
        tb3.appendChild(h("tr", null,
          h("td", null, h("b", null, p.name)),
          h("td", null, ziele.map(function (z, n) {
            return h("div", null, (ziele.length > 1 ? (n + 1) + ". " : "") + z.ziel,
              z.sicher ? h("span", { class: "muted klein" }, " (Sicherheit " + z.sicher + " von 10)") : null,
              erg[n] ? h("span", { class: "klein", style: { whiteSpace: "nowrap" } }, " · " + wort[erg[n]]) : null);
          })),
          h("td", { class: "schmal" }, stand),
          h("td", { class: "no-print schmal" }, g.fertig ? h("a", { href: "#/rueckschau/" + p.id }, "Rückschau") : h("a", { href: "#/gespraech/" + p.id }, "Gespräch"))));
      });
      inhalt.appendChild(h("div", { class: "card" },
        h("h2", null, "Ziele und Rückschau"),
        h("div", { class: "tw" }, h("table", { class: "t" },
          h("thead", null, h("tr", null, h("th", null, "Person"), h("th", null, "Ziele"), h("th", null, "Rückschau"), h("th", { class: "no-print" }, ""))),
          tb3))));
    }

    /* ----- Rückmeldungen zum Gespräch ----- */
    var mitFeed = gespr.filter(function (p) { return p.gespraech.feedback; });
    var zahlen = gespr.map(function (p) { return p.gespraech.zahl || 0; }).filter(function (x) { return x > 0; });
    if (mitFeed.length || zahlen.length) {
      inhalt.appendChild(h("div", { class: "card" },
        h("h2", null, "Rückmeldungen zum Gespräch"),
        zahlen.length ? h("p", null, "Zufriedenheit mit der eigenen Arbeit (Skala 1 bis 10): im Mittel ", h("b", null, komma(mittel(zahlen))),
          " aus " + zahlen.length + (zahlen.length === 1 ? " Gespräch." : " Gesprächen.")) : null,
        mitFeed.length ? h("ul", { class: "rangliste" }, mitFeed.map(function (p) {
          return h("li", null, h("span", { class: "n", style: { minWidth: "9rem" } }, p.name), h("span", null, p.gespraech.feedback));
        })) : null));
    }

    /* ----- Alle Antworten als Tabelle ----- */
    var mitEtwas = sus.filter(function (p) { return p.selbst || p.lk; });
    if (mitEtwas.length) {
      var karteM = h("div", { class: "card" },
        h("div", { class: "zeile auseinander" },
          h("h2", null, "Alle Antworten"),
          h("button", { type: "button", class: "btn schmal leise no-print", "aria-expanded": zeigeMatrix ? "true" : "false",
            onclick: function () { zeigeMatrix = !zeigeMatrix; male(); } }, zeigeMatrix ? "Tabelle ausblenden" : "Tabelle zeigen")));
      if (zeigeMatrix) {
        var kopf1 = h("tr", null, h("th", { class: "pn", rowspan: 2 }, "Person"));
        var kopf2 = h("tr", null);
        LEG.BEREICHE.forEach(function (ber) {
          kopf1.appendChild(h("th", { colspan: ber.bis - ber.von, title: ber.titel }, "Bereich " + ber.nr));
          for (var i = ber.von; i < ber.bis; i++) kopf2.appendChild(h("th", { title: LEG.AUSSAGEN[i].t }, ber.nr + "." + (i - ber.von + 1)));
        });
        var tb4 = h("tbody", null);
        mitEtwas.forEach(function (p) {
          var tr = h("tr", null, h("td", { class: "pn" }, p.name));
          for (var i = 0; i < LEG.N; i++) {
            var s = p.selbst ? LEG.wertBei(p.selbst.a, i) : 0, l = p.lk ? LEG.wertBei(p.lk.a, i) : 0;
            tr.appendChild(h("td", { class: s && l && Math.abs(s - l) >= 2 ? "ab" : "",
              title: LEG.AUSSAGEN[i].t + " · Ich: " + (s ? LEG.STUFEN[s - 1].kurz : "–") + " · Lehrkraft: " + (l ? LEG.STUFEN[l - 1].kurz : "–") },
              s ? String(s) : "–", h("span", { class: "l" }, " | " + (l ? String(l) : "–"))));
          }
          tb4.appendChild(tr);
        });
        karteM.appendChild(h("p", { class: "klein muted" }, "In jedem Feld steht links die Selbsteinschätzung und rechts die Einschätzung der Lehrkraft (1 = noch üben, 4 = sicher). Umrandet sind Felder mit zwei oder mehr Stufen Abstand. Die Spalten sind die Aussagen des Bogens, zum Beispiel 3.2 = Bereich 3, zweite Aussage."));
        karteM.appendChild(h("div", { class: "tw" }, h("table", { class: "matrix" }, h("thead", null, kopf1, kopf2), tb4)));
      } else {
        karteM.appendChild(h("p", { class: "klein muted" }, "Die Tabelle zeigt für jede Person alle 24 Werte: Selbsteinschätzung und Lehrkraft nebeneinander."));
      }
      inhalt.appendChild(karteM);
    }
  };
})();
