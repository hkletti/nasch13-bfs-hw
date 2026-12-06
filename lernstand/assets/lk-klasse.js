/* Lernentwicklungsgespräch BF · Lehrkraft: Klasse, Namen, Schüler-Link, Codes einlesen */
(function () {
  "use strict";
  var LEG = window.LEG, h = LEG.h, L = LEG.lager, K = LEG.krypto, LK = LEG.lk, CFG = window.LEG_CONFIG || {};

  function aktuelleKlasse() {
    var d = L.daten;
    if (!d.klassen.length) return null;
    return L.klasse(d.aktuell) || d.klassen[0];
  }
  LK.aktuelleKlasse = aktuelleKlasse;

  /* Link für Schülerinnen und Schüler: enthält nur den öffentlichen Schlüssel und die Klasse */
  LK.schuelerLink = function (klassenName) {
    var basis = window.location.href.split("#")[0].replace(/[^/]*$/, "");
    var namen = L.daten.klassen.map(function (k) { return k.name; });
    var standard = (CFG.klassen || []).join(",");
    var teile = ["k=" + K.pkText(L.keys.pk)];
    if (klassenName) teile.push("c=" + encodeURIComponent(klassenName));
    if (namen.join(",") !== standard) teile.push("kl=" + encodeURIComponent(namen.join(",")));
    return basis + "index.html#" + teile.join("&");
  };

  function linkDialog(kl) {
    var link = LK.schuelerLink(kl.name);
    LEG.dialog({ titel: "Schüler-Link für " + kl.name, breit: true,
      inhalt: [
        "Die Schülerinnen und Schüler scannen diesen QR-Code oder öffnen den Link. Der Link enthält nur das offene Schloss, keine Daten.",
        h("div", { class: "qrbox" }, LEG.qr(link, "L")),
        h("div", { class: "codefeld" }, link),
        h("div", { class: "btns" }, h("button", { type: "button", class: "btn", onclick: function () {
          LEG.kopieren(link).then(function (ok) { LEG.hinweis(ok ? "Link kopiert." : "Bitte den Link von Hand markieren und kopieren."); });
        } }, "Link kopieren"))],
      knoepfe: [{ text: "Schließen", wert: true, art: "haupt" }] });
  }

  /* Namen aus einer eingefügten Liste oder einer Datei übernehmen. Alles bleibt im Browser. */
  function namenDialog(kl) {
    var roh = "", dateiName = "", folge = "auto", neueNamen = [], knopf = null;
    var feld = h("textarea", { rows: 5, id: "namenfeld", placeholder: "Emma Beispiel\nFynn-Luca Muster\noder: Muster, Fynn-Luca" });
    var datei = h("input", { type: "file", id: "namendatei", accept: ".csv,.tsv,.txt,.json,text/csv,text/plain,application/json" });
    var dateiInfo = h("p", { class: "klein muted", hidden: true });
    var schalter = h("div", { class: "umschalter", role: "group", "aria-label": "Reihenfolge in der Liste" });
    var vorschau = h("div", { class: "namen-vorschau", "aria-live": "polite" });

    function male() {
      LEG.leeren(schalter);
      [["auto", "Automatisch"], ["vn", "Vorname Nachname"], ["nv", "Nachname Vorname"]].forEach(function (o) {
        schalter.appendChild(h("button", { type: "button", class: "vgl-knopf" + (folge === o[0] ? " an" : ""),
          "aria-pressed": folge === o[0] ? "true" : "false",
          onclick: function () { folge = o[0]; male(); var an = schalter.querySelector(".an"); if (an) an.focus(); } }, o[1]));
      });
      dateiInfo.hidden = !dateiName;
      dateiInfo.textContent = dateiName ? "Gelesen aus der Datei: " + dateiName : "";
      var erg = LEG.namenErkennen(roh, { reihenfolge: folge, klasse: kl.name });
      neueNamen = erg.namen.filter(function (n) { return !L.findeNachName(kl, n); });
      var schonDa = erg.namen.length - neueNamen.length;
      LEG.leeren(vorschau);
      if (roh.replace(/\s+/g, "") === "") {
        /* noch nichts da */
      } else if (!erg.namen.length) {
        vorschau.appendChild(h("p", { class: "namen-kopf" }, "Hier wurden keine Namen erkannt."));
        vorschau.appendChild(h("p", { class: "klein muted" }, "Am sichersten ist eine Zeile je Person, zum Beispiel „Emma Beispiel“ oder „Beispiel, Emma“."));
      } else {
        vorschau.appendChild(h("p", { class: "namen-kopf" },
          neueNamen.length === 1 ? "1 neuer Name erkannt" : neueNamen.length + " neue Namen erkannt",
          schonDa ? h("span", { class: "muted" }, " · " + schonDa + " gibt es schon") : null));
        if (erg.zweiteilig) vorschau.appendChild(h("p", { class: "klein namen-pruefen" },
          "Bitte kurz prüfen: Steht der Vorname vorn? Wenn nicht, stelle oben die Reihenfolge um."));
        if (erg.hinweis) vorschau.appendChild(h("p", { class: "klein muted" }, erg.hinweis));
        vorschau.appendChild(h("ol", { class: "namenliste" }, erg.namen.map(function (n) {
          var da = !!L.findeNachName(kl, n);
          return h("li", { class: da ? "da" : "" }, n, da ? " (schon da)" : null);
        })));
      }
      if (knopf) {
        knopf.disabled = !neueNamen.length;
        knopf.textContent = !neueNamen.length ? "Hinzufügen" : neueNamen.length === 1 ? "1 Namen hinzufügen" : neueNamen.length + " Namen hinzufügen";
      }
    }

    feld.addEventListener("input", function () {
      roh = feld.value; dateiName = ""; datei.value = "";
      male();
    });
    datei.addEventListener("change", function () {
      var f = datei.files && datei.files[0];
      if (!f) return;
      function geht_nicht(text) { datei.value = ""; LEG.dialog({ titel: "Diese Datei geht nicht", inhalt: text }); }
      if (/\.(xlsx?|xlsm|ods|numbers|pdf|docx?|pages|zip)$/i.test(f.name)) {
        geht_nicht("Diese Datei kann die Seite nicht lesen. Öffne sie, markiere die Namen, kopiere sie und füge sie hier ein. Das geht auch mit zwei Spalten.");
        return;
      }
      if (f.size > 30 * 1024 * 1024) { geht_nicht("Die Datei ist sehr groß. Kopiere lieber nur die Namen und füge sie hier ein."); return; }
      var zweiterVersuch = false;
      var leser = new FileReader();
      leser.onerror = function () { geht_nicht("Die Datei ließ sich nicht lesen."); };
      leser.onload = function () {
        var text = String(leser.result || "");
        /* Ältere Tabellenprogramme speichern Umlaute anders. Dann noch einmal in der alten Kodierung lesen. */
        if (!zweiterVersuch && text.indexOf("\uFFFD") >= 0) { zweiterVersuch = true; leser.readAsText(f, "windows-1252"); return; }
        if (text.indexOf("\u0000") >= 0) { geht_nicht("Diese Datei kann die Seite nicht lesen. Kopiere die Namen und füge sie hier ein."); return; }
        roh = text; dateiName = f.name; feld.value = "";
        male();
      };
      leser.readAsText(f);
    });

    LEG.dialog({ titel: "Namen hinzufügen", breit: true,
      inhalt: [
        "Füge die Namensliste ein, zum Beispiel aus dem Notentool, dem Klassenbuch oder aus einer Tabelle. Die Seite erkennt die Namen von selbst, auch „Nachname, Vorname“ und zwei Spalten.",
        h("label", { class: "f", for: "namenfeld" }, "Namensliste"),
        feld,
        h("label", { class: "f", for: "namendatei" }, "Oder eine Datei wählen (CSV, Text oder JSON)"),
        datei, dateiInfo,
        h("p", { class: "f-zeile" }, "So steht es in der Liste:"),
        schalter,
        vorschau,
        h("p", { class: "klein muted" }, "Die Liste bleibt auf diesem Gerät. Gelesen werden nur die Namen, keine Fotos und keine anderen Angaben.")],
      knoepfe: [{ text: "Abbrechen", wert: false }, { text: "Hinzufügen", wert: true, art: "haupt" }],
      beimOeffnen: function (kasten) {
        kasten.classList.add("fuss-fest");
        var alle = kasten.querySelectorAll(".dlg-knoepfe button");
        knopf = alle[alle.length - 1];
        male();
      } })
      .then(function (w) {
        if (w !== true || !neueNamen.length) return;
        var n = 0;
        neueNamen.forEach(function (name) {
          if (L.findeNachName(kl, name)) return;
          L.neuePerson(kl, name);
          n++;
        });
        L.jetztSpeichern();
        LEG.hinweis(n + (n === 1 ? " Person hinzugefügt." : " Personen hinzugefügt."));
        LK.zeige();
      });
  }

  function klasseAnlegen(vorgabe) {
    function anlegen(name) {
      name = String(name || "").replace(/\s+/g, " ").trim();
      if (!name) return;
      L.klasse(name, true);
      L.daten.aktuell = name;
      L.jetztSpeichern();
      LK.zeige();
    }
    if (vorgabe) { anlegen(vorgabe); return; }
    var feld = h("input", { type: "text", maxlength: 30, placeholder: "zum Beispiel BF26HW-1" });
    LEG.dialog({ titel: "Klasse anlegen", inhalt: [h("label", { class: "f" }, "Name der Klasse"), feld],
      knoepfe: [{ text: "Abbrechen", wert: false }, { text: "Anlegen", wert: true, art: "haupt" }] })
      .then(function (w) { if (w === true) anlegen(feld.value); });
  }

  /* ---------- Codes einlesen ---------- */
  function besterTreffer(kl, name) {
    var genau = L.findeNachName(kl, name);
    if (genau) return genau;
    var teile = LEG.normName(name).split(" ");
    var kandidaten = kl.sus.filter(function (p) {
      var pt = LEG.normName(p.name).split(" ");
      return pt[0] === teile[0] || (pt.length > 1 && pt[pt.length - 1] === teile[teile.length - 1]);
    });
    return kandidaten.length === 1 ? kandidaten[0] : null;
  }
  /* Ergebnis des Öffnens zeigen und zuordnen. codes = Liste von Code-Zeichenketten */
  LK.codesUebernehmen = function (codes, danach) {
    var zeilen = [], fehler = [];
    codes.forEach(function (code) {
      try {
        var b = K.oeffnen(code, L.keys);
        if (!L.bogenGueltig(b)) throw { grund: "defekt" };
        zeilen.push({ bogen: b });
      } catch (e) {
        fehler.push(e.grund === "schluessel" ? "Ein Code gehört zu einem anderen Schlüssel (anderer Link oder anderes Passwort)."
          : "Ein Code ist unvollständig oder beschädigt.");
      }
    });
    if (!zeilen.length) {
      LEG.dialog({ titel: "Kein Bogen gefunden", inhalt: fehler.length ? fehler : ["In diesem Text steckt kein Code. Ein Code beginnt mit LS1."] })
        .then(function () { if (danach) danach(0); });
      return;
    }
    var liste = h("div", null), neueKlassen = [];
    zeilen.forEach(function (z) {
      if (!L.klasse(z.bogen.k)) neueKlassen.push(z.bogen.k);
      var kl = L.klasse(z.bogen.k, true);
      z.kl = kl;
      var treffer = besterTreffer(kl, z.bogen.n);
      var wahl = h("select", { "aria-label": "Zuordnen zu" });
      wahl.appendChild(h("option", { value: "" }, "Neu anlegen: " + z.bogen.n));
      kl.sus.forEach(function (p) {
        var o = h("option", { value: p.id }, p.name + (p.selbst ? " (Bogen wird ersetzt)" : ""));
        if (treffer && treffer.id === p.id) o.selected = true;
        wahl.appendChild(o);
      });
      z.wahl = wahl;
      liste.appendChild(h("div", { class: "card" },
        h("div", { class: "zeile auseinander" }, h("b", null, z.bogen.n), h("span", { class: "status" }, z.bogen.k + " · " + LEG.datumDE(z.bogen.d))),
        h("label", { class: "f" }, "Zuordnen zu"), wahl));
    });
    LEG.dialog({ titel: zeilen.length === 1 ? "1 Bogen geöffnet" : zeilen.length + " Bögen geöffnet", breit: true,
      inhalt: [fehler.length ? h("p", { class: "meldung" }, fehler.join(" ")) : null,
        "Prüfe die Zuordnung. Der Name stammt aus dem Bogen.", liste],
      knoepfe: [{ text: "Abbrechen", wert: false }, { text: "Übernehmen", wert: true, art: "haupt" }] })
      .then(function (w) {
        if (w !== true) {
          // Klassen, die nur für diese Vorschau angelegt wurden, wieder entfernen
          L.daten.klassen = L.daten.klassen.filter(function (k) { return k.sus.length || neueKlassen.indexOf(k.name) < 0; });
          if (danach) danach(0);
          return;
        }
        var letzte = null;
        zeilen.forEach(function (z) {
          var t = z.wahl.value ? L.person(z.wahl.value) : null;
          var p = t ? t.p : L.neuePerson(z.kl, z.bogen.n);
          L.selbstAusCode(p, z.bogen);
          letzte = p;
          L.daten.aktuell = z.kl.name;
        });
        L.jetztSpeichern();
        LEG.hinweis(zeilen.length === 1 ? "Bogen übernommen." : zeilen.length + " Bögen übernommen.");
        if (danach) danach(zeilen.length, letzte); else LK.zeige();
      });
  };
  LK.codeScannen = function (danach) {
    LEG.scannen({ titel: "QR-Code vom Bogen scannen",
      text: "Die Schülerin oder der Schüler zeigt den QR-Code auf dem Handy. Halte ihn ruhig vor die Kamera.",
      pruefe: function (t) { return K.codesFinden(t).length > 0; } })
      .then(function (text) { if (text) LK.codesUebernehmen(K.codesFinden(text, L.keys), danach); });
  };
  function codesDialog() {
    var feld = h("textarea", { rows: 7, placeholder: "Codes aus IServ hier einfügen (LS1…). Mehrere Codes auf einmal sind möglich." });
    var iserv = /^https:\/\//.test(String(CFG.iservLehrkraft || "")) ? CFG.iservLehrkraft : "";
    LEG.dialog({ titel: "Codes einlesen", breit: true,
      inhalt: ["Füge einen oder mehrere Codes ein. Text davor oder dahinter stört nicht.", feld,
        h("div", { class: "btns" },
          iserv ? h("a", { class: "btn leise", href: iserv, target: "_blank", rel: "noopener noreferrer" }, "Abgaben in IServ öffnen") : null,
          h("button", { type: "button", class: "btn leise", onclick: function (ev) {
          var kasten = ev.target.closest(".dlg-kasten");
          if (kasten && kasten.zu) kasten.zu("scan");
        } }, LEG.icon("kamera", 18), "Stattdessen QR-Code scannen"))],
      knoepfe: [{ text: "Abbrechen", wert: false }, { text: "Einlesen", wert: true, art: "haupt" }] })
      .then(function (w) {
        if (w === "scan") { LK.codeScannen(); return; }
        if (w !== true) return;
        LK.codesUebernehmen(K.codesFinden(feld.value, L.keys));
      });
  }

  /* ---------- Menü „Mehr“ je Person ---------- */
  function mehrDialog(p, kl) {
    var knoepfe = h("div", { class: "btns" });
    function eintrag(text, tat, art) {
      knoepfe.appendChild(h("button", { type: "button", class: "btn " + (art || "leise"), onclick: function (ev) {
        var kasten = ev.target.closest(".dlg-kasten");
        if (kasten && kasten.zu) kasten.zu(null);
        tat();
      } }, text));
    }
    eintrag("Papierbogen übertragen", function () { LK.gehe("papier/" + p.id); });
    if (p.gespraech && p.gespraech.fertig) eintrag("Blatt „Meine Lernziele“ zeigen", function () { LK.gehe("blatt/" + p.id); });
    eintrag("Umbenennen", function () {
      var feld = h("input", { type: "text", maxlength: 60, value: p.name });
      LEG.dialog({ titel: "Umbenennen", inhalt: [feld], knoepfe: [{ text: "Abbrechen", wert: false }, { text: "Speichern", wert: true, art: "haupt" }] })
        .then(function (w) {
          var name = feld.value.replace(/\s+/g, " ").trim();
          if (w !== true || name.length < 2) return;
          p.name = name; L.sortiere(kl); L.jetztSpeichern(); LK.zeige();
        });
    });
    eintrag("Person löschen", function () {
      LEG.frage(p.name + " löschen?", "Alle Bögen und das Gespräch dieser Person werden von diesem Gerät gelöscht.", "Ja, löschen", "Abbrechen")
        .then(function (ja) { if (ja) { L.personLoeschen(p.id); L.jetztSpeichern(); LK.zeige(); } });
    }, "gefahr");
    LEG.dialog({ titel: p.name, inhalt: [knoepfe], knoepfe: [{ text: "Schließen", wert: null }] });
  }

  /* ---------- Seite „Klasse“ ---------- */
  LK.seiten.klasse = function (teile) {
    if (teile && teile[0] && L.klasse(teile[0])) { L.daten.aktuell = teile[0]; }
    var inhalt = LK.rahmen("klasse");
    var d = L.daten, kl = aktuelleKlasse();
    var fahne = LK.sicherungsFahne();
    if (fahne) inhalt.appendChild(fahne);
    var andererSchluessel = LK.schluesselFahne();
    if (andererSchluessel) inhalt.appendChild(andererSchluessel);

    if (!kl) {
      var vorschlaege = (CFG.klassen || []).map(function (n) {
        return h("button", { type: "button", class: "btn", onclick: function () { klasseAnlegen(n); } }, n);
      });
      inhalt.appendChild(h("div", { class: "card creme" },
        h("h1", null, "Willkommen"),
        h("p", null, "Lege zuerst eine Klasse an. Danach trägst du die Namen ein und teilst den Schüler-Link."),
        h("div", { class: "btns" }, vorschlaege,
          h("button", { type: "button", class: "btn leise", onclick: function () { klasseAnlegen(); } }, "Andere Klasse"))));
      return;
    }

    var reiter = h("div", { class: "nav no-print", "aria-label": "Klassen" });
    d.klassen.forEach(function (k) {
      reiter.appendChild(h("a", { href: "#/klasse/" + encodeURIComponent(k.name), class: k.name === kl.name ? "an" : "" }, k.name + " (" + k.sus.length + ")"));
    });
    var fehlende = (CFG.klassen || []).filter(function (n) { return !L.klasse(n); });
    fehlende.forEach(function (n) {
      reiter.appendChild(h("button", { type: "button", onclick: function () { klasseAnlegen(n); } }, "+ " + n));
    });
    reiter.appendChild(h("button", { type: "button", onclick: function () { klasseAnlegen(); } }, "+ Klasse"));
    inhalt.appendChild(reiter);

    inhalt.appendChild(h("div", { class: "card" },
      h("div", { class: "zeile auseinander" }, h("h1", null, kl.name),
        h("span", { class: "muted" }, kl.sus.length + (kl.sus.length === 1 ? " Person" : " Personen"))),
      h("div", { class: "btns" },
        h("button", { type: "button", class: "btn", onclick: function () { linkDialog(kl); } }, "Schüler-Link und QR-Code"),
        h("button", { type: "button", class: "btn ghost", onclick: codesDialog }, "Codes einlesen"),
        h("button", { type: "button", class: "btn ghost", onclick: function () { LK.codeScannen(); } }, LEG.icon("kamera", 18), "QR-Code scannen"),
        h("button", { type: "button", class: "btn leise", onclick: function () { namenDialog(kl); } }, "Namen hinzufügen"))));

    if (!kl.sus.length) {
      inhalt.appendChild(h("div", { class: "card creme" },
        h("h2", null, "Noch keine Namen"),
        h("p", null, "Füge die Namensliste ein, zum Beispiel aus dem Notentool oder dem Klassenbuch. Oder lies gleich Codes ein, dann werden die Personen von selbst angelegt."),
        h("div", { class: "btns" }, h("button", { type: "button", class: "btn", onclick: function () { namenDialog(kl); } }, "Namen hinzufügen"))));
      return;
    }

    var liste = h("div", { class: "card" });
    kl.sus.forEach(function (p) {
      var nLk = L.statusLk(p), hatSelbst = L.statusSelbst(p);
      var g = p.gespraech;
      var statusSelbst = hatSelbst
        ? h("span", { class: "status ok" }, LEG.icon("sonne", 14), "Bogen da")
        : h("span", { class: "status" }, LEG.icon("sonne", 14), "Bogen fehlt");
      var statusLk = nLk === LEG.N
        ? h("span", { class: "status ok" }, LEG.icon("herz", 14), "eingeschätzt")
        : h("span", { class: "status" + (nLk ? " teil" : "") }, LEG.icon("herz", 14), nLk ? nLk + " von " + LEG.N : "offen");
      var statusG = g && g.fertig
        ? h("span", { class: "status ok" }, "Gespräch " + LEG.datumDE(g.d))
        : g && g.schritt > 0 ? h("span", { class: "status teil" }, "Gespräch begonnen") : null;
      var statusR = g && g.fertig && g.rueckschau
        ? h("span", { class: "status" + (p.rueck ? " ok" : "") }, p.rueck ? "Rückschau " + LEG.datumDE(p.rueck.d) : "Rückschau am " + LEG.datumDE(g.rueckschau))
        : null;
      var bereit = hatSelbst && nLk === LEG.N;
      liste.appendChild(h("div", { class: "bogen-zeile", style: { flexWrap: "wrap" } },
        h("div", { class: "t", style: { minWidth: "180px" } }, h("b", null, p.name),
          h("div", { class: "zeile", style: { marginTop: "4px", gap: "6px" } }, statusSelbst, statusLk, statusG, statusR)),
        h("div", { class: "zeile no-print" },
          h("a", { class: "btn schmal " + (nLk === LEG.N ? "leise" : ""), href: "#/bogen/" + p.id }, "Einschätzen"),
          g && g.fertig
            ? h("a", { class: "btn schmal", href: "#/rueckschau/" + p.id }, "Rückschau")
            : h("a", { class: "btn schmal " + (bereit ? "" : "leise"), href: "#/gespraech/" + p.id }, "Gespräch"),
          h("button", { type: "button", class: "btn schmal leise", "aria-label": "Mehr zu " + p.name, onclick: function () { mehrDialog(p, kl); } }, "Mehr"))));
    });
    inhalt.appendChild(liste);
  };
})();
