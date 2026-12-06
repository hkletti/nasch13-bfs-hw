/* Lernentwicklungsgespräch BF · Lehrkraft: Rahmen, Sperre, Sicherung, Hilfe */
(function () {
  "use strict";
  var LEG = window.LEG, h = LEG.h, L = LEG.lager, K = LEG.krypto, CFG = window.LEG_CONFIG || {};
  var app = document.getElementById("app");
  var LK = (LEG.lk = { seiten: {} });

  LK.route = function () {
    return window.location.hash.replace(/^#\/?/, "").split("/").map(function (t) {
      try { return decodeURIComponent(t); } catch (e) { return t; }
    });
  };
  LK.gehe = function (route) {
    if (window.location.hash === "#/" + route) LK.zeige();
    else window.location.hash = "#/" + route;
  };
  /* Aufräumen beim Wechsel der Ansicht (Uhr anhalten, Größen-Beobachter lösen) */
  LK.beimWechsel = [];
  LK.raeumeAuf = function () {
    LK.beimWechsel.slice().forEach(function (f) { try { f(); } catch (e) { /* egal */ } });
  };
  LK.zeige = function () {
    LK.raeumeAuf();
    LEG.still();
    LEG.hinweisWeg();
    document.body.classList.remove("gs", "beamer", "druck-blatt");
    if (!L.offen()) { LK.sperrbild(); return; }
    var r = LK.route();
    var seite = LK.seiten[r[0]] || LK.seiten.klasse;
    seite(r.slice(1));
  };
  window.addEventListener("hashchange", function () { window.scrollTo(0, 0); LK.zeige(); });
  L.beimSperren = function () { LK.zeige(); };
  L.beimFehler = function () {
    LEG.dialog({ titel: "Speichern nicht möglich",
      inhalt: "Der Browser konnte die Daten nicht speichern. Vielleicht ist der Speicher voll oder der private Modus ist an. Speichere jetzt eine Sicherung." });
  };

  LK.kennung = function () { return K.kennungSchoen(L.keys.pk); };

  /* Schlüssel, der fest in der Schülerseite steht (config.js). null = keiner eingebaut */
  LK.sollPk = function () { return K.pkAusText(CFG.schluessel || ""); };
  /* true = angemeldet mit einem anderen Schlüssel als dem der Schülerseite */
  LK.andererSchluessel = function () {
    var soll = LK.sollPk();
    return !!(soll && L.keys && K.pkText(soll) !== K.pkText(L.keys.pk));
  };
  LK.schluesselFahne = function () {
    if (!LK.andererSchluessel()) return null;
    return h("div", { class: "card warn no-print", role: "alert" },
      h("h2", null, "Dein Schlüssel passt nicht zur Schülerseite"),
      h("p", null, "Die Schülerseite gehört zur Kennung ", h("b", { class: "kennung" }, K.kennungSchoen(LK.sollPk())),
        ". Du bist mit der Kennung ", h("b", { class: "kennung" }, LK.kennung()), " angemeldet."),
      h("p", null, "Bögen, die über die Edumap ausgefüllt wurden, kannst du so nicht öffnen. Mit deinem eigenen Schüler-Link oder QR-Code von dieser Seite klappt es."),
      h("p", { class: "klein" }, "Hast du auf diesem Gerät ein anderes Passwort gewählt als auf deinem ersten Gerät? Dann richte dieses Gerät neu ein: unter „Sicherung“ alles auf diesem Gerät löschen und danach dasselbe Passwort wie auf dem ersten Gerät eingeben. Einträge von diesem Gerät gehen dabei verloren."));
  };

  /* Rahmen mit Kopf und Navigation */
  LK.rahmen = function (aktiv) {
    LEG.leeren(app);
    app.appendChild(LEG.kopf("Lernentwicklungs\u00ADgespräch", "Lehrkraft"));
    function punkt(name, text) {
      return h("a", { href: "#/" + name, class: aktiv === name ? "an" : "" }, text);
    }
    app.appendChild(h("nav", { class: "nav no-print", "aria-label": "Bereiche" },
      punkt("klasse", "Klasse"), punkt("auswertung", "Auswertung"), punkt("sicherung", "Sicherung"), punkt("hilfe", "Hilfe"),
      h("span", { class: "luft" }),
      h("span", { class: "kennung", title: "Kennung deines Schlüssels" }, LK.kennung()),
      h("button", { type: "button", onclick: function () { L.sperren(); LK.zeige(); } }, LEG.icon("schloss", 16), "Sperren")));
    var inhalt = h("main", null);
    app.appendChild(inhalt);
    return inhalt;
  };

  /* ---------- Sperrbild / Passwort ---------- */
  function staerke(pw) {
    var n = pw.length, klassen = 0;
    if (/[a-zäöüß]/.test(pw)) klassen++;
    if (/[A-ZÄÖÜ]/.test(pw)) klassen++;
    if (/[0-9]/.test(pw)) klassen++;
    if (/[^A-Za-zÄÖÜäöüß0-9]/.test(pw)) klassen++;
    var punkte = Math.min(100, Math.round(n * 4 + klassen * 6 + (LEG.woerter(pw) >= 4 ? 14 : 0)));
    if (n < 12) punkte = Math.min(punkte, 40);
    return punkte;
  }
  LK.sperrbild = function () {
    var pub = L.oeffentlich();
    var neu = !pub;
    LEG.leeren(app);
    app.appendChild(LEG.kopf("Lernentwicklungs\u00ADgespräch", "Lehrkraft"));
    if (!K.verfuegbar()) {
      app.appendChild(h("div", { class: "card warn sperre" }, h("p", null,
        "Dieser Browser kann nicht verschlüsseln. Öffne die Seite über https in einem aktuellen Browser (Safari, Chrome, Firefox oder Edge).")));
      return;
    }
    var pw1 = h("input", { type: "password", id: "pw1", autocomplete: neu ? "new-password" : "current-password", maxlength: 200 });
    var pw2 = h("input", { type: "password", id: "pw2", autocomplete: "new-password", maxlength: 200 });
    var balken = h("i");
    var meldung = h("p", { class: "meldung", role: "alert", hidden: true });
    var knopf = h("button", { type: "submit", class: "btn gross" }, neu ? "Passwort festlegen" : "Entsperren");
    var zeigen = h("button", { type: "button", class: "btn leise schmal" }, "Passwort anzeigen");
    zeigen.addEventListener("click", function () {
      var klar = pw1.type === "password";
      pw1.type = pw2.type = klar ? "text" : "password";
      zeigen.textContent = klar ? "Passwort verbergen" : "Passwort anzeigen";
    });
    pw1.addEventListener("input", function () {
      var p = staerke(pw1.value);
      balken.style.width = p + "%";
      balken.style.background = p < 45 ? "#c53030" : p < 75 ? "#d28e05" : "#008a17";
    });
    function fehler(t) { meldung.textContent = t; meldung.hidden = false; knopf.disabled = false; knopf.textContent = neu ? "Passwort festlegen" : "Entsperren"; }
    var form = h("form", { class: "card sperre", novalidate: true });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      meldung.hidden = true;
      var p = pw1.value;
      if (neu) {
        if (p.length < 12) { fehler("Das Passwort braucht mindestens 12 Zeichen. Am besten nimmst du einen Satz oder vier Wörter."); return; }
        if (p !== pw2.value) { fehler("Die beiden Eingaben sind nicht gleich."); return; }
      } else if (!p) { fehler("Gib dein Passwort ein."); return; }
      knopf.disabled = true;
      knopf.textContent = "Einen Moment …";
      var soll = LK.sollPk();
      function oeffnen() {
        return L.entsperren(p).then(function (erg) {
          if (!erg.ok) { fehler("Das Passwort passt nicht zu den Daten auf diesem Gerät."); pw1.select(); return; }
          if (neu) {
            LEG.dialog({ titel: "Eingerichtet",
              inhalt: [h("p", null, "Die Kennung deines Schlüssels ist ", h("b", { class: "kennung" }, LK.kennung()), "."),
                soll && !LK.andererSchluessel() ? h("p", { class: "passt" }, LEG.icon("haken", 18), " Sie passt zur Schülerseite.") : null,
                "Richtest du später ein zweites Gerät ein, gib dort dasselbe Passwort ein. Dann steht dort dieselbe Kennung.",
                "Merke dir das Passwort gut. Ohne Passwort kann niemand die Bögen öffnen."],
              knoepfe: [{ text: "Weiter", wert: true, art: "haupt" }] }).then(function () { LK.zeige(); });
          } else LK.zeige();
        });
      }
      /* Neues Gerät: Gehört das Passwort zum Schlüssel der Schülerseite? Erst prüfen, dann erst etwas speichern. */
      function pruefenUndOeffnen() {
        return K.ableiten(p).then(function (keys) {
          if (K.pkText(keys.pk) === K.pkText(soll)) return oeffnen();
          return LEG.dialog({ titel: "Anderes Passwort?",
            inhalt: [h("p", null, "Die Schülerseite gehört zur Kennung ", h("b", { class: "kennung" }, K.kennungSchoen(soll)),
                ". Dieses Passwort ergibt die Kennung ", h("b", { class: "kennung" }, K.kennungSchoen(keys.pk)), "."),
              "Mit diesem Passwort kannst du die Bögen aus der Edumap nicht öffnen.",
              "Hast du schon auf einem anderen Gerät ein Passwort festgelegt? Dann gib hier genau dasselbe ein. Achte auf Groß- und Kleinschreibung und auf Leerzeichen."],
            knoepfe: [{ text: "Trotzdem weiter", wert: true }, { text: "Noch einmal eingeben", wert: false, art: "haupt" }] })
            .then(function (w) {
              if (w === true) return oeffnen();
              knopf.disabled = false;
              knopf.textContent = "Passwort festlegen";
              pw1.focus(); pw1.select();
            });
        });
      }
      (neu && soll && !L.hatDaten() ? pruefenUndOeffnen() : oeffnen())
        .catch(function () { fehler("Das hat nicht geklappt. Lade die Seite neu und versuche es noch einmal."); });
    });
    if (neu) {
      form.appendChild(h("h1", null, "Lehrkraft-Passwort festlegen"));
      form.appendChild(h("p", null, "Aus deinem Passwort entsteht der Schlüssel für alle Bögen. Nur mit diesem Passwort lassen sich die Codes der Schülerinnen und Schüler öffnen."));
      form.appendChild(h("ul", { class: "schlicht" },
        h("li", null, "Mindestens 12 Zeichen. Am besten ein Satz oder vier Wörter."),
        h("li", null, "Nimm nicht dein IServ-Passwort."),
        h("li", null, "Schreib es auf und verwahre es sicher. Geht es verloren, kann niemand die Bögen öffnen."),
        h("li", null, "Hast du schon ein anderes Gerät eingerichtet? Dann gib hier dasselbe Passwort ein.")));
      form.appendChild(h("label", { class: "f", for: "pw1" }, "Passwort"));
      form.appendChild(pw1);
      form.appendChild(h("div", { class: "staerke-anzeige", "aria-hidden": "true" }, balken));
      form.appendChild(h("label", { class: "f", for: "pw2" }, "Passwort wiederholen"));
      form.appendChild(pw2);
    } else {
      form.appendChild(h("h1", { class: "zeile" }, LEG.icon("schloss", 26), "Gesperrt"));
      form.appendChild(h("p", null, "Gib dein Lehrkraft-Passwort ein. Kennung auf diesem Gerät: ",
        h("span", { class: "kennung" }, String(pub.kennung || "").replace(/^(.{4})/, "$1-"))));
      form.appendChild(h("label", { class: "f", for: "pw1" }, "Passwort"));
      form.appendChild(pw1);
    }
    form.appendChild(meldung);
    form.appendChild(h("div", { class: "btns" }, knopf, zeigen));
    if (!neu) {
      form.appendChild(h("p", { class: "klein" }, h("a", { href: "#", onclick: function (ev) {
        ev.preventDefault();
        LEG.dialog({ titel: "Passwort vergessen?",
          inhalt: ["Ohne das Passwort lassen sich die Daten auf diesem Gerät nicht öffnen. Das ist so gewollt und schützt die Bögen.",
            "Du kannst alles auf diesem Gerät löschen und neu einrichten. Bögen, die mit dem alten Passwort verschlossen wurden, sind dann nicht mehr lesbar."],
          knoepfe: [{ text: "Abbrechen", wert: false, art: "haupt" }, { text: "Alles löschen und neu einrichten", wert: true, art: "gefahr" }] })
          .then(function (w) {
            if (w !== true) return;
            LEG.frage("Wirklich alles löschen?", "Alle Klassen, Bögen und Gespräche auf diesem Gerät werden gelöscht.", "Ja, alles löschen", "Abbrechen")
              .then(function (ja) { if (ja) { L.allesLoeschen(); LK.zeige(); } });
          });
      } }, "Passwort vergessen?")));
    }
    app.appendChild(form);
    pw1.focus();
  };

  /* ---------- Sicherung ---------- */
  LK.sicherungSpeichern = function () {
    var text = L.sicherungText();
    var blob = new Blob([text], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = h("a", { href: url, download: "Lernentwicklungsgespraech-Sicherung-" + LEG.heute() + ".json" });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    L.gesichertMerken();
    LEG.hinweis("Sicherung gespeichert. Die Datei ist verschlüsselt.");
  };
  LK.sicherungsFahne = function () {
    if (!L.ungesichert() || !L.daten.klassen.length) return null;
    return h("div", { class: "sicherung-fahne no-print" },
      h("span", { class: "luft" }, "Seit der letzten Sicherung hat sich etwas geändert."),
      h("button", { type: "button", class: "btn schmal", onclick: function () { LK.sicherungSpeichern(); LK.zeige(); } }, "Sicherung speichern"));
  };
  LK.seiten.sicherung = function () {
    var inhalt = LK.rahmen("sicherung");
    var m = L.meta();
    var datei = h("input", { type: "file", accept: ".json,application/json", id: "datei" });
    function laden(modus) {
      var f = datei.files && datei.files[0];
      if (!f) { LEG.hinweis("Wähle zuerst eine Sicherungsdatei aus."); return; }
      var leser = new FileReader();
      leser.onload = function () {
        var erg = L.sicherungLesen(String(leser.result || ""));
        if (!erg.ok) {
          LEG.dialog({ titel: "Sicherung nicht lesbar", inhalt: erg.grund === "schluessel"
            ? "Diese Sicherung gehört zu einem anderen Passwort" + (erg.kennung ? " (Kennung " + erg.kennung.replace(/^(.{4})/, "$1-") + ")." : ".")
            : "Das ist keine Sicherungsdatei dieser Anwendung." });
          return;
        }
        if (modus === "ersetzen") {
          LEG.frage("Alles ersetzen?", "Die Daten auf diesem Gerät werden durch die Sicherung ersetzt.", "Ja, ersetzen", "Abbrechen").then(function (ja) {
            if (!ja) return;
            L.ersetzen(erg.daten);
            LEG.hinweis("Sicherung geladen.");
            LK.gehe("klasse");
          });
        } else {
          var r = L.zusammenfuehren(erg.daten);
          LEG.dialog({ titel: "Zusammengeführt", inhalt: r.neu + " Personen neu, " + r.aktualisiert + " Personen aktualisiert. Je Person gilt der neuere Stand." })
            .then(function () { LK.gehe("klasse"); });
        }
      };
      leser.readAsText(f);
    }
    inhalt.appendChild(h("div", { class: "card" },
      h("h1", null, "Sicherung"),
      h("p", null, "Alle Daten liegen verschlüsselt im Browser dieses Geräts. Sie werden nicht ins Internet übertragen. Löschst du die Browserdaten, sind sie weg. Speichere deshalb nach jedem Arbeitstag eine Sicherung."),
      h("p", { class: "muted" }, m.gesichert ? "Letzte Sicherung: " + new Date(m.gesichert).toLocaleString("de-DE") : "Bisher gibt es keine Sicherung."),
      h("div", { class: "btns" }, h("button", { type: "button", class: "btn", onclick: function () { LK.sicherungSpeichern(); LK.zeige(); } }, "Sicherung speichern")),
      h("p", { class: "klein muted" }, "Die Datei ist mit deinem Passwort verschlüsselt. Du kannst sie auf einem anderen Gerät wieder laden, zum Beispiel vom PC auf das iPad.")));
    inhalt.appendChild(h("div", { class: "card" },
      h("h2", null, "Sicherung laden"),
      h("label", { class: "f", for: "datei" }, "Sicherungsdatei"),
      datei,
      h("div", { class: "btns" },
        h("button", { type: "button", class: "btn", onclick: function () { laden("mischen"); } }, "Zusammenführen"),
        h("button", { type: "button", class: "btn leise", onclick: function () { laden("ersetzen"); } }, "Alles ersetzen")),
      h("p", { class: "klein muted" }, "Zusammenführen ist richtig, wenn zwei Geräte oder zwei Lehrkräfte Einträge gemacht haben. Je Person gilt der neuere Stand.")));
    inhalt.appendChild(h("div", { class: "card" },
      h("h2", null, "Schlüssel"),
      h("p", null, "Kennung deines Schlüssels: ", h("span", { class: "kennung" }, LK.kennung())),
      LK.sollPk() ? (LK.andererSchluessel()
        ? h("p", { class: "meldung" }, "Die Schülerseite gehört zu einer anderen Kennung: " + K.kennungSchoen(LK.sollPk()) + ".")
        : h("p", { class: "passt" }, LEG.icon("haken", 18), " Sie passt zur Schülerseite.")) : null,
      h("p", { class: "klein muted" }, "Die Kennung ist nicht geheim. Sie zeigt nur, ob zwei Geräte dasselbe Passwort nutzen. Das Passwort lässt sich nicht ändern, weil die Codes der Schülerinnen und Schüler zu diesem Schlüssel gehören."),
      h("div", { class: "btns" }, h("button", { type: "button", class: "btn gefahr", onclick: function () {
        LEG.frage("Alles auf diesem Gerät löschen?", "Alle Klassen, Bögen und Gespräche auf diesem Gerät werden gelöscht. Hast du eine Sicherung?", "Ja, alles löschen", "Abbrechen")
          .then(function (ja) { if (ja) { L.allesLoeschen(); LK.zeige(); } });
      } }, "Alles auf diesem Gerät löschen"))));
  };

  /* ---------- Hilfe ---------- */
  LK.seiten.hilfe = function () {
    var inhalt = LK.rahmen("hilfe");
    function schritt(titel, text) { return h("li", null, h("span", null, h("b", null, titel + " "), text)); }
    inhalt.appendChild(h("div", { class: "card" },
      h("h1", null, "So geht es"),
      h("ol", { class: "schritte-liste" },
        schritt("Klasse anlegen.", "Lege unter „Klasse“ deine Klasse an und trage die Namen ein."),
        schritt("Schüler-Link teilen.", "Zeige den QR-Code am Beamer oder gib den Link weiter. Die Schülerinnen und Schüler füllen „Mein Lernstand“ am Handy aus."),
        schritt("Codes einlesen.", "Am Ende erhält jede Person einen verschlüsselten Code. Füge die Codes aus IServ ein oder scanne im Gespräch den QR-Code vom Handy."),
        schritt("Einschätzen.", "Tippe bei jeder Person auf „Einschätzen“ und wähle für die 24 Aussagen deine Stufe. Mehrere Lehrkräfte einigen sich auf einen Wert."),
        schritt("Gespräch führen.", "„Gespräch“ zeigt den Ablauf in fünf Schritten mit Karten, Vergleich und Lernzielen. Die Beamer-Ansicht blendet deine Hinweise aus."),
        schritt("Sichern.", "Speichere am Ende eine Sicherung. Für die Rückschau öffnest du die Person wieder."))));
    inhalt.appendChild(h("div", { class: "card" },
      h("h2", null, "Datenschutz in Kürze"),
      h("ul", { class: "schlicht" },
        h("li", null, "Die Seiten speichern nichts auf einem Server. Sie können technisch keine Daten ins Internet senden."),
        h("li", null, "Die Codes der Schülerinnen und Schüler sind verschlüsselt. Öffnen kann sie nur dein Passwort."),
        h("li", null, "Deine Einschätzungen und die Gespräche liegen verschlüsselt im Browser dieses Geräts."),
        h("li", null, "Nach 30 Minuten ohne Eingabe sperrt sich die Seite von selbst."),
        h("li", null, "Vorgelesen werden nur die festen Texte der Seite, mit der Stimme des Geräts."))));
    inhalt.appendChild(h("div", { class: "card" },
      h("h2", null, "Tipps"),
      h("ul", { class: "schlicht" },
        h("li", null, "Arbeite am besten auf dem Gerät, das du im Gespräch nutzt. Zwischen Geräten wechselst du mit der Sicherung."),
        h("li", null, "Speichere nach jedem Arbeitstag eine Sicherung. Ein Browser kann die Daten einer Seite löschen, zum Beispiel wenn sie länger nicht benutzt wurde oder der Verlauf geleert wird."),
        h("li", null, "Auf dem iPad findest du die Seite schnell wieder, wenn du sie über „Teilen“ und „Zum Home-Bildschirm“ ablegst."),
        h("li", null, "Gibt es einen Bogen nur auf Papier? Unter „Mehr“ kannst du ihn bei der Person übertragen."))));
  };
})();
