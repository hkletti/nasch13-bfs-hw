/* Lernentwicklungsgespräch BF · Lehrkraft: Gesprächsansicht (Beamer oder iPad)
   Ablauf „Unser Gespräch“: fünf Schritte, Gesprächskarten, Vergleich, Lernziele, Abschluss. */
(function () {
  "use strict";
  var LEG = window.LEG, h = LEG.h, L = LEG.lager, K = LEG.krypto, LK = LEG.lk;
  var app = document.getElementById("app");
  var beamer = false;
  var alle24 = false;
  var ganzerBogen = false;
  var uhr = null;

  LK.beimWechsel.push(function () { if (uhr) { window.clearInterval(uhr); uhr = null; } });

  function leeresZiel() { return { ziel: "", schritt: "", hilfe: "", sicher: 0 }; }
  function neuesGespraech() {
    return { d: LEG.heute(), schritt: 0, karten: {}, gezogen: {}, zahl: 0, staerken: null, ziele: [leeresZiel(), leeresZiel()],
      mitnehmen: "", feedback: "", rueckschau: "", uS: [], uL: [], fertig: false, beginn: 0, ende: 0, ts: 0 };
  }
  function mische(liste) {
    var a = liste.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function karte(id) { for (var i = 0; i < LEG.KARTEN.length; i++) if (LEG.KARTEN[i].id === id) return LEG.KARTEN[i]; return null; }

  /* Zwei Karten des Schritts ziehen. In Schritt 2 bevorzugt Karten zu den markierten Bereichen. */
  function zieheKarten(p, G, nr, neu) {
    if (G.gezogen[nr] && !neu) return G.gezogen[nr];
    var alle = LEG.KARTEN.filter(function (k) { return k.schritt === nr; });
    var topf = alle;
    if (nr === 2 && p.selbst) {
      var ber = {};
      (p.selbst.s || []).concat(p.selbst.z || []).forEach(function (i) { ber[LEG.AUSSAGEN[i].bereich + 1] = true; });
      var passend = alle.filter(function (k) { return k.bereich ? ber[k.bereich] : true; });
      if (passend.length >= 2) topf = passend;
    }
    var vorher = neu && G.gezogen[nr] ? G.gezogen[nr] : [];
    var frisch = topf.filter(function (k) { return vorher.indexOf(k.id) < 0; });
    if (frisch.length >= 2) topf = frisch;
    else {
      var frischAlle = alle.filter(function (k) { return vorher.indexOf(k.id) < 0; });
      if (frischAlle.length >= 2) topf = frischAlle;
    }
    G.gezogen[nr] = mische(topf).slice(0, 2).map(function (k) { return k.id; });
    delete G.karten[nr];
    return G.gezogen[nr];
  }

  function zeit(ms) {
    var s = Math.max(0, Math.floor(ms / 1000));
    var m = Math.floor(s / 60);
    s = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function planBis(nr) {
    var sum = 0;
    for (var i = 0; i < nr; i++) sum += LEG.SCHRITTE[i].min;
    return sum;
  }

  /* ---------- Bausteine ---------- */
  function wer(art) {
    return art === "ich"
      ? h("span", { class: "wer ich" }, LEG.icon("sonne", 18), "Ich")
      : h("span", { class: "wer lk" }, LEG.icon("herz", 18), h("span", { class: "wer-lang" }, "Lehrkraft"), h("span", { class: "wer-kurz" }, "LK"));
  }
  function stufenKopf() {
    return h("div", { class: "vgl-kopf", "aria-hidden": "true" }, LEG.STUFEN.map(function (st) {
      return h("div", null, LEG.pflanze(st.w, 34), st.kurz);
    }));
  }
  function kartenElement(k, o) {
    o = o || {};
    var e = h(o.knopf ? "button" : "div", { type: o.knopf ? "button" : null, class: "karte" + (o.gross ? " gross" : "") },
      h("div", { class: "karte-kopf" }, h("span", null, LEG.ebeneText(k.schritt)), h("span", { class: "kat" }, k.kat)),
      h("div", { class: "karte-frage" }, k.frage),
      LEG.pflanze(3, 30));
    return e;
  }

  /* Unterschrift mit Finger oder Stift */
  function unterschrift(text, striche, beimAendern) {
    var canvas = h("canvas", { "aria-label": "Unterschrift " + text });
    var kasten = h("div", { class: "unterschrift" }, canvas, h("div", { class: "linie" }), h("div", { class: "wer-u" }, text));
    var ctx = canvas.getContext("2d");
    var aktiv = null;
    function masse() {
      var r = canvas.getBoundingClientRect();
      var dpr = window.devicePixelRatio || 1;
      if (!r.width) return;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      male(r.width);
    }
    function male(w) {
      var f = w / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 2.4; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#111";
      striche.forEach(function (st) {
        ctx.beginPath();
        st.forEach(function (pt, n) { if (n) ctx.lineTo(pt[0] * f, pt[1] * f); else ctx.moveTo(pt[0] * f, pt[1] * f); });
        if (st.length === 1) ctx.lineTo(st[0][0] * f + 0.5, st[0][1] * f + 0.5);
        ctx.stroke();
      });
    }
    function punkt(ev) {
      var r = canvas.getBoundingClientRect();
      var f = 1000 / r.width;
      return [Math.round((ev.clientX - r.left) * f), Math.round((ev.clientY - r.top) * f)];
    }
    canvas.addEventListener("pointerdown", function (ev) {
      ev.preventDefault();
      try { canvas.setPointerCapture(ev.pointerId); } catch (e) { /* egal */ }
      aktiv = [punkt(ev)];
      striche.push(aktiv);
      male(canvas.getBoundingClientRect().width);
    });
    canvas.addEventListener("pointermove", function (ev) {
      if (!aktiv) return;
      ev.preventDefault();
      var pt = punkt(ev), letzter = aktiv[aktiv.length - 1];
      if (Math.abs(pt[0] - letzter[0]) + Math.abs(pt[1] - letzter[1]) < 3) return;
      aktiv.push(pt);
      male(canvas.getBoundingClientRect().width);
    });
    function ende() { if (aktiv) { aktiv = null; beimAendern(); } }
    canvas.addEventListener("pointerup", ende);
    canvas.addEventListener("pointercancel", ende);
    canvas.addEventListener("pointerleave", ende);
    kasten.appendChild(h("button", { type: "button", class: "btn schmal leise u-neu", onclick: function () {
      striche.length = 0; male(canvas.getBoundingClientRect().width); beimAendern();
    } }, "Löschen"));
    window.setTimeout(masse, 0);
    window.addEventListener("resize", masse);
    LK.beimWechsel.push(function einmal() {
      window.removeEventListener("resize", masse);
      var n = LK.beimWechsel.indexOf(einmal);
      if (n >= 0) LK.beimWechsel.splice(n, 1);
    });
    return kasten;
  }

  /* ---------- Vergleich: eine Zeile ---------- */
  function vergleichZeile(p, z, v, bearbeitbar, beimSchalten) {
    var S = p.selbst;
    var istThema = v.themen.indexOf(z.i) >= 0;
    var feld = h("div", { class: "vgl-feld" });
    for (var c = 1; c <= 4; c++) feld.appendChild(h("div", { class: "vgl-zelle", style: { gridColumn: String(c) } }));
    if (z.d !== 0) {
      var von = Math.min(z.s, z.l), bis = Math.max(z.s, z.l), n = bis - von + 1;
      feld.appendChild(h("div", { class: "vgl-band", style: { gridColumn: von + " / " + (bis + 1), marginLeft: (50 / n) + "%", marginRight: (50 / n) + "%" } }));
      feld.appendChild(h("div", { class: "vgl-marken", style: { gridColumn: String(z.s) } }, wer("ich")));
      feld.appendChild(h("div", { class: "vgl-marken", style: { gridColumn: String(z.l) } }, wer("lk")));
    } else {
      feld.appendChild(h("div", { class: "vgl-marken", style: { gridColumn: String(z.s) } }, wer("ich"), wer("lk")));
    }
    var urteil = z.d === 0
      ? "Gleich: " + LEG.STUFEN[z.s - 1].lang
      : "Ich: " + LEG.STUFEN[z.s - 1].kurz + " · Lehrkraft: " + LEG.STUFEN[z.l - 1].kurz;
    var schalter = null;
    if (bearbeitbar) {
      schalter = h("button", { type: "button", class: "vgl-knopf nur-lk" + (istThema ? " an" : ""), "aria-pressed": istThema ? "true" : "false" },
        istThema ? "✓ Darüber sprechen wir" : "Besprechen");
      schalter.addEventListener("click", function () { beimSchalten(z.i); });
    }
    return h("div", { class: "vgl" + (istThema ? " thema" : "") },
      h("div", { class: "vgl-text" },
        h("span", { class: "t" }, LEG.AUSSAGEN[z.i].t),
        S.s.indexOf(z.i) >= 0 ? LEG.marke("s") : null,
        S.z.indexOf(z.i) >= 0 ? LEG.marke("z") : null,
        istThema && !bearbeitbar ? h("span", { class: "thema-fahne" }, "Darüber sprechen wir") : null,
        istThema && bearbeitbar ? h("span", { class: "thema-fahne nur-beamer" }, "Darüber sprechen wir") : null),
      feld,
      h("div", { class: "zeile auseinander" }, h("div", { class: "vgl-urteil" }, urteil), schalter));
  }

  /* Gesamter Vergleich in drei Gruppen */
  function vergleichBlock(p, male) {
    var v = L.vergleich(p);
    var S = p.selbst;
    var block = h("div", null);
    if (!v.da) {
      block.appendChild(h("div", { class: "card warn" }, h("p", null, "Für den Vergleich fehlt noch etwas: " +
        (L.statusSelbst(p) ? "" : "der Bogen der Schülerin oder des Schülers. ") +
        (L.statusLk(p) === LEG.N ? "" : "deine Einschätzung (" + L.statusLk(p) + " von " + LEG.N + ")."))));
      if (!v.zeilen.length) return block;
    }
    function schalten(i) {
      var liste = (p.wahl ? p.wahl : v.auto).slice();
      var pos = liste.indexOf(i);
      if (pos >= 0) liste.splice(pos, 1); else liste.push(i);
      p.wahl = liste;
      L.speichern();
      male();
    }
    block.appendChild(h("div", { class: "zahl-kacheln" },
      h("div", { class: "zahl-kachel" }, h("div", { class: "wert" }, String(v.gleich.length)), h("div", { class: "name" }, "sehen wir gleich")),
      h("div", { class: "zahl-kachel" }, h("div", { class: "wert" }, String(v.strenger.length)), h("div", { class: "name" }, "siehst du strenger als die Lehrkraft")),
      h("div", { class: "zahl-kachel" }, h("div", { class: "wert" }, String(v.staerker.length)), h("div", { class: "name" }, "siehst du stärker als die Lehrkraft"))));
    block.appendChild(h("div", { class: "zeile auseinander" },
      h("div", { class: "wer-legende" }, wer("ich"), h("span", { class: "klein" }, "deine Einschätzung"), wer("lk"), h("span", { class: "klein" }, "Einschätzung der Lehrkraft")),
      h("div", { class: "zeile no-print" },
        h("button", { type: "button", class: "vgl-knopf" + (alle24 ? "" : " an"), "aria-pressed": alle24 ? "false" : "true", onclick: function () { alle24 = false; male(); } }, "Auswahl"),
        h("button", { type: "button", class: "vgl-knopf" + (alle24 ? " an" : ""), "aria-pressed": alle24 ? "true" : "false", onclick: function () { alle24 = true; male(); } }, "Alle 24"))));
    var markiert = S.s.concat(S.z);
    function sichtbar(i) { return alle24 || markiert.indexOf(i) >= 0 || v.themen.indexOf(i) >= 0; }
    var gruppen = [
      { zeichen: "=", titel: "Das sehen wir gleich", liste: v.gleich },
      { zeichen: "‹", titel: "Hier bist du strenger mit dir", liste: v.strenger },
      { zeichen: "›", titel: "Hier siehst du dich stärker", liste: v.staerker }
    ];
    gruppen.forEach(function (g) {
      var zeigen = g.liste.filter(sichtbar);
      var kopf = h("div", { class: "vgl-gruppe" },
        h("div", { class: "vgl-titel" }, h("span", { class: "vgl-zeichen", "aria-hidden": "true" }, g.zeichen), g.titel,
          h("span", { class: "anz" }, g.liste.length + " von " + LEG.N)));
      block.appendChild(kopf);
      if (!zeigen.length) {
        block.appendChild(h("p", { class: "klein muted" }, g.liste.length ? "In der Auswahl ist davon keine Aussage. „Alle 24“ zeigt sie." : "Keine Aussage."));
        return;
      }
      block.appendChild(stufenKopf());
      zeigen.forEach(function (i) { block.appendChild(vergleichZeile(p, v.zeilen[i], v, true, schalten)); });
    });
    return block;
  }

  /* ---------- Seite ---------- */
  LK.seiten.gespraech = function (teile) {
    var t = L.person(teile[0]);
    if (!t) { LK.gehe("klasse"); return; }
    var p = t.p, kl = t.kl;
    var G = p.gespraech || neuesGespraech();
    if (G.fertig && teile[1] !== "offen") { LK.gehe("blatt/" + p.id); return; }
    document.body.classList.add("gs");
    document.body.classList.toggle("beamer", beamer);

    function sichern() { G.ts = Date.now(); p.gespraech = G; L.speichern(); }
    function gehe(nr) {
      LEG.still();
      G.schritt = nr;
      if (nr >= 1 && !G.beginn) G.beginn = Date.now();
      sichern();
      male();
      window.scrollTo(0, 0);
    }
    function beamerKnopf() {
      return h("button", { type: "button", class: "btn schmal " + (beamer ? "" : "leise") + " no-print", "aria-pressed": beamer ? "true" : "false",
        onclick: function () { beamer = !beamer; document.body.classList.toggle("beamer", beamer); male(); } },
        beamer ? "Beamer-Ansicht ist an" : "Beamer-Ansicht");
    }

    /* ----- Vorbereitung (nur Lehrkraft) ----- */
    function vorbereitung() {
      LEG.leeren(app);
      var hatS = L.statusSelbst(p), nLk = L.statusLk(p);
      app.appendChild(h("div", { class: "gs-kopf no-print" },
        h("a", { href: "#/klasse/" + encodeURIComponent(kl.name), class: "btn schmal leise" }, "← Klasse"),
        h("span", { class: "gs-name" }, p.name), h("span", { class: "muted" }, kl.name)));
      var karteV = h("div", { class: "tafel" },
        h("div", { class: "kicker" }, "Vorbereitung"),
        h("h1", null, "Gespräch mit " + p.name),
        h("div", { class: "zeile", style: { margin: ".6rem 0" } },
          h("span", { class: "status" + (hatS ? " ok" : "") }, LEG.icon("sonne", 14), hatS ? "Bogen vom " + LEG.datumDE(p.selbst.d) : "Bogen fehlt"),
          h("span", { class: "status" + (nLk === LEG.N ? " ok" : nLk ? " teil" : "") }, LEG.icon("herz", 14), nLk === LEG.N ? "Einschätzung fertig" : "Einschätzung " + nLk + " von " + LEG.N)));
      if (!hatS) {
        karteV.appendChild(h("p", null, "Der Bogen „Mein Lernstand“ fehlt noch. Scanne den QR-Code vom Handy oder übertrage den Papierbogen."));
        karteV.appendChild(h("div", { class: "btns" },
          h("button", { type: "button", class: "btn", onclick: function () { LK.codeScannen(function () { LK.zeige(); }); } }, LEG.icon("kamera", 18), "QR-Code scannen"),
          h("button", { type: "button", class: "btn ghost", onclick: function () {
            var feld = h("textarea", { rows: 5, placeholder: "Code hier einfügen (LS1…)" });
            LEG.dialog({ titel: "Code einfügen", inhalt: [feld], knoepfe: [{ text: "Abbrechen", wert: false }, { text: "Einlesen", wert: true, art: "haupt" }] })
              .then(function (w) { if (w === true) LK.codesUebernehmen(K.codesFinden(feld.value, L.keys), function () { LK.zeige(); }); });
          } }, "Code einfügen"),
          h("a", { class: "btn leise", href: "#/papier/" + p.id }, "Papierbogen übertragen")));
      }
      if (nLk < LEG.N) {
        karteV.appendChild(h("p", null, "Deine Einschätzung ist noch nicht vollständig."));
        karteV.appendChild(h("div", { class: "btns" }, h("a", { class: "btn", href: "#/bogen/" + p.id }, "Einschätzen")));
      }
      if (hatS && nLk === LEG.N) {
        karteV.appendChild(h("p", null, "Beide Einschätzungen sind da. Unten siehst du den Vergleich. Drei Zeilen mit der deutlichsten Abweichung sind als Gesprächsthemen vorgeschlagen. Du kannst sie ändern."));
        karteV.appendChild(h("div", { class: "btns" },
          h("button", { type: "button", class: "btn gross", onclick: function () { gehe(Math.max(1, G.letzter || 1)); } }, G.beginn ? "Gespräch fortsetzen" : "Gespräch starten"),
          beamerKnopf()));
        karteV.appendChild(h("p", { class: "klein muted" }, "Tipp: Schalte die Beamer-Ansicht ein, wenn die Schülerin oder der Schüler mitschaut. Dann sind deine Hinweise und Bemerkungen ausgeblendet."));
      }
      if (!(hatS && nLk === LEG.N)) {
        karteV.appendChild(h("p", { class: "klein muted" }, "Das Gespräch geht auch ohne vollständigen Vergleich. Dann fehlt in Schritt 3 die Gegenüberstellung."));
        karteV.appendChild(h("div", { class: "btns" },
          h("button", { type: "button", class: "btn leise", onclick: function () { gehe(Math.max(1, G.letzter || 1)); } }, G.beginn ? "Gespräch fortsetzen" : "Trotzdem starten"),
          beamerKnopf()));
      }
      app.appendChild(karteV);
      if (hatS && p.selbst.t) {
        app.appendChild(h("div", { class: "card" }, h("h3", null, "Das möchte " + p.name + " ansprechen"), h("p", null, "„" + p.selbst.t + "“")));
      }
      if (p.lk && p.lk.notiz) {
        app.appendChild(h("div", { class: "card" }, h("h3", null, "Deine Bemerkungen"), h("div", { class: "notiz" }, p.lk.notiz)));
      }
      if (hatS && p.lk) app.appendChild(h("div", { class: "card creme" }, h("h2", null, "Vergleich"), vergleichBlock(p, male)));
    }

    /* ----- Karten eines Schritts ----- */
    function kartenBlock(nr) {
      var block = h("div", null);
      var gewaehlt = G.karten[nr] ? karte(G.karten[nr]) : null;
      if (gewaehlt) {
        var gross = kartenElement(gewaehlt, { gross: true });
        if (gewaehlt.skala) {
          var frage13 = gewaehlt.id !== 13 ? h("div", { class: "klein", style: { padding: "0 .85rem" } },
            G.zahl ? "Deine Zahl auf der Skala von 1 bis 10:" : "Wähle zuerst deine Zahl: Wie zufrieden bist du gerade mit deiner Arbeit? 1 = gar nicht, 10 = voll.") : null;
          var zahlen = h("div", { class: "zahlen", role: "radiogroup", "aria-label": "Skala von 1 bis 10" });
          for (var n = 1; n <= 10; n++) (function (n) {
            zahlen.appendChild(h("button", { type: "button", class: G.zahl === n ? "an" : "", role: "radio", "aria-checked": G.zahl === n ? "true" : "false",
              onclick: function () { G.zahl = G.zahl === n ? 0 : n; sichern(); male(); } }, String(n)));
          })(n);
          if (frage13) gross.appendChild(frage13);
          gross.appendChild(zahlen);
        }
        block.appendChild(h("div", { class: "karten" }, gross));
        block.appendChild(h("div", { class: "btns no-print" },
          h("button", { type: "button", class: "btn schmal leise", onclick: function () { delete G.karten[nr]; sichern(); male(); } }, "Andere Karte wählen")));
        return block;
      }
      var ids = zieheKarten(p, G, nr, false);
      var reihe = h("div", { class: "karten" });
      ids.forEach(function (id) {
        var k = karte(id);
        var e = kartenElement(k, { knopf: true });
        e.addEventListener("click", function () { G.karten[nr] = id; sichern(); male(); });
        reihe.appendChild(e);
      });
      block.appendChild(h("p", { class: "karten-hinweis" }, "Du hast zwei Karten gezogen. Tippe auf die Karte, über die du sprechen möchtest."));
      block.appendChild(reihe);
      if (LEG.KARTEN.filter(function (k) { return k.schritt === nr; }).length > 2) {
        block.appendChild(h("div", { class: "btns no-print" },
          h("button", { type: "button", class: "btn schmal leise", onclick: function () { zieheKarten(p, G, nr, true); sichern(); male(); } }, "Zwei neue Karten ziehen")));
      }
      return block;
    }

    /* ----- Inhalte der fünf Schritte ----- */
    function inhaltSchritt(nr) {
      var S = p.selbst, teil = h("div", null);
      function markierte(liste, art) {
        var karteM = h("div", { class: "zielkarte" + (art === "s" ? " staerken" : "") },
          h("h3", { class: "zeile", style: { marginTop: 0 } }, LEG.icon(art === "s" ? "stern" : "ziel", 22), art === "s" ? "Meine Stärken" : "Meine Ziele"));
        if (!liste.length) karteM.appendChild(h("p", { class: "muted" }, "Nichts markiert."));
        liste.forEach(function (i) {
          karteM.appendChild(h("div", { class: "bogen-zeile" }, LEG.pflanze(LEG.wertBei(S.a, i) || 1, 36),
            h("span", { class: "t" }, LEG.AUSSAGEN[i].t, h("span", { class: "st" }, LEG.STUFEN[(LEG.wertBei(S.a, i) || 1) - 1].lang))));
        });
        return karteM;
      }
      if (nr === 1) {
        if (S && S.t) teil.appendChild(h("div", { class: "card" }, h("h3", { style: { marginTop: 0 } }, "Das hast du auf deinen Bogen geschrieben"), h("p", { style: { fontSize: "1.1rem" } }, "„" + S.t + "“")));
      }
      if (nr === 2 && S) {
        teil.appendChild(h("div", { class: "zwei" }, markierte(S.s, "s"), markierte(S.z, "z")));
        teil.appendChild(h("div", { class: "btns no-print" }, h("button", { type: "button", class: "btn schmal leise", "aria-expanded": ganzerBogen ? "true" : "false",
          onclick: function () { ganzerBogen = !ganzerBogen; male(); } }, ganzerBogen ? "Ganzen Bogen ausblenden" : "Meinen ganzen Bogen zeigen")));
        if (ganzerBogen) {
          var bogen = h("div", { class: "card" });
          LEG.BEREICHE.forEach(function (ber) {
            bogen.appendChild(h("div", { class: "bogen-ber" }, ber.nr + " " + ber.titel));
            for (var i = ber.von; i < ber.bis; i++) {
              bogen.appendChild(h("div", { class: "bogen-zeile" }, LEG.pflanze(LEG.wertBei(S.a, i) || 1, 32),
                h("span", { class: "t" }, LEG.AUSSAGEN[i].t, h("span", { class: "st" }, LEG.STUFEN[(LEG.wertBei(S.a, i) || 1) - 1].lang)),
                S.s.indexOf(i) >= 0 ? LEG.marke("s") : null, S.z.indexOf(i) >= 0 ? LEG.marke("z") : null));
            }
          });
          teil.appendChild(bogen);
        }
      }
      if (nr === 3) teil.appendChild(vergleichBlock(p, male));
      if (nr === 4) teil.appendChild(lernzieleFormular());
      if (nr === 5) teil.appendChild(abschlussFormular());
      return teil;
    }

    function textfeld(o) {
      var e = o.mehrzeilig ? h("textarea", { rows: o.zeilen || 2, maxlength: o.max, id: o.id, placeholder: o.platz || "" })
                           : h("input", { type: "text", maxlength: o.max, id: o.id, placeholder: o.platz || "" });
      e.value = o.wert || "";
      e.addEventListener("input", function () { o.setze(e.value); sichern(); });
      return e;
    }
    function starter(liste, feld, setze) {
      return h("div", { class: "starter no-print" }, liste.map(function (s) {
        return h("button", { type: "button", onclick: function () {
          if (!feld.value.trim()) { feld.value = s; setze(s); sichern(); }
          feld.focus();
          feld.setSelectionRange(feld.value.length, feld.value.length);
        } }, s + "…");
      }));
    }

    function lernzieleFormular() {
      var S = p.selbst, v = L.vergleich(p), form = h("div", null);
      if (!G.staerken) G.staerken = S ? S.s.map(function (i) { return LEG.AUSSAGEN[i].t; }) : ["", ""];
      while (G.staerken.length < 2) G.staerken.push("");
      form.appendChild(h("div", { class: "zielkarte staerken" },
        h("h3", { class: "zeile", style: { marginTop: 0 } }, LEG.icon("stern", 22), "Meine Stärken"),
        [0, 1].map(function (n) {
          return h("div", null, h("label", { class: "f", for: "st" + n }, (n + 1) + ". Stärke"),
            textfeld({ id: "st" + n, max: 120, wert: G.staerken[n], setze: function (w) { G.staerken[n] = w; } }));
        })));
      var vorschlaege = [];
      if (S) S.z.concat(v.themen).forEach(function (i) { if (vorschlaege.indexOf(i) < 0) vorschlaege.push(i); });
      [0, 1].forEach(function (n) {
        var z = G.ziele[n] || (G.ziele[n] = leeresZiel());
        var fZiel = textfeld({ id: "zi" + n, max: 140, mehrzeilig: true, wert: z.ziel, platz: "Ich will …", setze: function (w) { z.ziel = w; } });
        var fSchritt = textfeld({ id: "sc" + n, max: 140, mehrzeilig: true, wert: z.schritt, platz: "Morgen …", setze: function (w) { z.schritt = w; } });
        var fHilfe = textfeld({ id: "hi" + n, max: 120, wert: z.hilfe, platz: "Dabei hilft mir …", setze: function (w) { z.hilfe = w; } });
        var zahlen = h("div", { class: "zahlen", role: "radiogroup", "aria-label": "So sicher bin ich, von 1 bis 10", style: { padding: "0" } });
        for (var k = 1; k <= 10; k++) (function (k) {
          zahlen.appendChild(h("button", { type: "button", class: z.sicher === k ? "an" : "", role: "radio", "aria-checked": z.sicher === k ? "true" : "false",
            onclick: function () { z.sicher = z.sicher === k ? 0 : k; sichern(); male(); } }, String(k)));
        })(k);
        form.appendChild(h("div", { class: "zielkarte" },
          h("h3", { class: "zeile", style: { marginTop: 0 } }, LEG.icon("ziel", 22), n === 0 ? "Mein 1. Ziel" : "Mein 2. Ziel (wenn du möchtest)"),
          h("label", { class: "f", for: "zi" + n }, "Mein Ziel"),
          vorschlaege.length ? h("p", { class: "klein muted no-print", style: { margin: "0" } }, "Vorschläge aus deinem Bogen und dem Vergleich. Tippe einen an oder schreibe selbst:") : null,
          vorschlaege.length ? h("div", { class: "vorschlag no-print" }, vorschlaege.map(function (i) {
            return h("button", { type: "button", onclick: function () { fZiel.value = LEG.AUSSAGEN[i].t; z.ziel = fZiel.value; sichern(); } }, LEG.AUSSAGEN[i].t);
          })) : null,
          fZiel,
          h("label", { class: "f", for: "sc" + n }, "Mein erster kleiner Schritt"),
          starter(LEG.STARTER_SCHRITT, fSchritt, function (w) { z.schritt = w; }),
          fSchritt,
          h("p", { class: "klein muted" }, "Klein und konkret: Was kannst du schon morgen tun?"),
          h("label", { class: "f", for: "hi" + n }, "Das hilft mir dabei"),
          fHilfe,
          h("label", { class: "f" }, "So sicher bin ich (1 = gar nicht, 10 = ganz sicher)"),
          zahlen));
      });
      return form;
    }

    function abschlussFormular() {
      var form = h("div", null);
      if (!G.rueckschau) { G.rueckschau = LEG.plusTage(LEG.heute(), 28); }
      var fMit = textfeld({ id: "mit", max: 300, mehrzeilig: true, zeilen: 3, wert: G.mitnehmen, platz: "Ich nehme mit, dass …", setze: function (w) { G.mitnehmen = w; } });
      var fRueck = h("input", { type: "date", id: "rueck", value: G.rueckschau, min: LEG.heute() });
      fRueck.addEventListener("change", function () { G.rueckschau = fRueck.value; sichern(); });
      var fFeed = textfeld({ id: "feed", max: 300, mehrzeilig: true, wert: G.feedback, platz: "Hilfreich war … Weniger hilfreich war …", setze: function (w) { G.feedback = w; } });
      form.appendChild(h("div", { class: "zielkarte staerken" },
        h("label", { class: "f", for: "mit", style: { marginTop: 0 } }, "Das nehme ich aus dem Gespräch mit"), fMit));
      form.appendChild(h("div", { class: "zielkarte" },
        h("label", { class: "f", for: "rueck", style: { marginTop: 0 } }, "Rückschau am"), fRueck,
        h("p", { class: "klein muted" }, "An diesem Tag schauen wir gemeinsam, ob die Ziele erreicht sind.")));
      form.appendChild(h("div", { class: "card" },
        h("label", { class: "f", for: "feed", style: { marginTop: 0 } }, "Was war heute hilfreich, was weniger?"), fFeed));
      form.appendChild(h("div", { class: "card" },
        h("h3", { style: { marginTop: 0 } }, "Unterschriften"),
        h("div", { class: "zwei" },
          unterschrift("Schüler:in", G.uS, sichern),
          unterschrift("Lehrkraft", G.uL, sichern))));
      return form;
    }

    function pruefeZiele() {
      var z = G.ziele[0], fehlt = [];
      if (LEG.woerter(z.ziel) < 3) fehlt.push("das erste Ziel");
      if (LEG.woerter(z.schritt) < 3) fehlt.push("der erste kleine Schritt");
      if (!z.sicher) fehlt.push("die Zahl für die Sicherheit");
      var z2 = G.ziele[1];
      if (LEG.woerter(z2.ziel) >= 1 && LEG.woerter(z2.schritt) < 3) fehlt.push("der erste kleine Schritt zum zweiten Ziel");
      if (!fehlt.length) return Promise.resolve(true);
      return LEG.dialog({ titel: "Es fehlt noch etwas", inhalt: "Es fehlt noch: " + fehlt.join(", ") + ". Ein Ziel bleibt eher im Kopf, wenn ein erster kleiner Schritt dazu aufgeschrieben ist.",
        knoepfe: [{ text: "Trotzdem weiter", wert: true }, { text: "Ergänzen", wert: false, art: "haupt" }] }).then(function (w) { return w === true; });
    }
    function abschliessen() {
      var fehlt = [];
      if (!G.uS.length) fehlt.push("die Unterschrift der Schülerin oder des Schülers");
      if (!G.uL.length) fehlt.push("die Unterschrift der Lehrkraft");
      if (LEG.woerter(G.mitnehmen) < 2) fehlt.push("der Satz „Das nehme ich mit“");
      var weiter = fehlt.length
        ? LEG.dialog({ titel: "Es fehlt noch etwas", inhalt: "Es fehlt noch: " + fehlt.join(", ") + ".",
            knoepfe: [{ text: "Trotzdem abschließen", wert: true }, { text: "Ergänzen", wert: false, art: "haupt" }] }).then(function (w) { return w === true; })
        : Promise.resolve(true);
      weiter.then(function (ok) {
        if (!ok) return;
        G.fertig = true;
        G.ende = Date.now();
        G.d = LEG.heute();
        G.letzter = 5;
        sichern();
        L.jetztSpeichern();
        LK.gehe("blatt/" + p.id);
      });
    }

    /* ----- Ansicht eines Schritts ----- */
    function schrittAnsicht() {
      var nr = G.schritt, sch = LEG.SCHRITTE[nr - 1];
      G.letzter = nr;
      LEG.leeren(app);
      var uhrText = h("span", { class: "uhr nur-lk", title: "Zeit seit Beginn des Gesprächs" });
      function tick() {
        var ms = Date.now() - (G.beginn || Date.now());
        uhrText.textContent = zeit(ms) + " · Plan " + planBis(nr) + " min";
        uhrText.classList.toggle("ueber", ms > planBis(nr) * 60000);
      }
      if (uhr) window.clearInterval(uhr);
      tick();
      uhr = window.setInterval(tick, 1000);

      app.appendChild(h("div", { class: "gs-kopf no-print" },
        h("button", { type: "button", class: "btn schmal leise nur-lk", onclick: function () { G.schritt = 0; sichern(); male(); window.scrollTo(0, 0); } }, "← Vorbereitung"),
        h("span", { class: "gs-name" }, p.name), h("span", { class: "muted nur-lk" }, kl.name),
        h("span", { class: "luft" }), uhrText, beamerKnopf()));

      var weg = h("nav", { class: "weg no-print", "aria-label": "Ablauf: Unser Gespräch" });
      LEG.SCHRITTE.forEach(function (s) {
        weg.appendChild(h("button", { type: "button", class: "station" + (s.nr === nr ? " jetzt" : s.nr < nr ? " vorbei" : ""),
          "aria-current": s.nr === nr ? "step" : null, onclick: function () { gehe(s.nr); } },
          h("span", { class: "nr" }, String(s.nr)),
          h("span", { class: "st-titel" }, s.titel),
          h("span", { class: "st-ebene" }, LEG.ebeneText(s.nr)),
          h("span", { class: "stein", title: "Hier sind wir gerade" }, LEG.icon("stein", 36))));
      });
      app.appendChild(weg);

      var tafel = h("main", { class: "tafel" },
        h("div", { class: "ebene" }, "Schritt " + nr + " von 5 · " + LEG.ebeneText(nr)),
        h("h1", null, sch.titel),
        h("p", { class: "sus" }, sch.sus),
        kartenBlock(nr),
        inhaltSchritt(nr));
      var seite = h("aside", { class: "lk-spalte nur-lk no-print", "aria-label": "Hinweise für die Lehrkraft" },
        h("h3", null, LEG.icon("herz", 18), "Für dich"),
        h("p", { class: "klein muted" }, "Plan: etwa " + sch.min + " Minuten"),
        h("ul", null, sch.tipp.map(function (tp) { return h("li", null, tp); })),
        p.lk && p.lk.notiz ? h("div", null, h("h3", null, "Deine Bemerkungen"), h("div", { class: "notiz" }, p.lk.notiz)) : null,
        nr >= 2 && p.selbst && p.selbst.t ? h("div", null, h("h3", null, "Anliegen"), h("p", { class: "klein" }, "„" + p.selbst.t + "“")) : null);
      app.appendChild(h("div", { class: "gs-raster" }, tafel, seite));

      var zurueck = h("button", { type: "button", class: "btn ghost", onclick: function () { if (nr > 1) gehe(nr - 1); else { G.schritt = 0; sichern(); male(); } } }, "Zurück");
      var vor = nr < 5
        ? h("button", { type: "button", class: "btn", onclick: function () {
            if (nr === 4) pruefeZiele().then(function (ok) { if (ok) gehe(5); });
            else gehe(nr + 1);
          } }, "Weiter: " + LEG.SCHRITTE[nr].titel)
        : h("button", { type: "button", class: "btn", onclick: abschliessen }, "Gespräch abschließen");
      app.appendChild(h("div", { class: "leiste no-print" }, h("div", { class: "leiste-innen", style: { maxWidth: "1150px" } }, zurueck, vor)));
    }

    function male() {
      LK.raeumeAuf();
      if (G.schritt === 0) vorbereitung(); else schrittAnsicht();
    }
    male();
  };

  /* ---------- Blatt „Meine Lernziele“ ---------- */
  LK.seiten.blatt = function (teile) {
    var t = L.person(teile[0]);
    if (!t || !t.p.gespraech) { LK.gehe("klasse"); return; }
    var p = t.p, kl = t.kl;
    document.body.classList.add("druck-blatt");
    var inhalt = LK.rahmen("klasse");
    var d = LEG.blattDaten(p, kl.name);
    function qrZeigen() {
      var basis = window.location.href.split("#")[0].replace(/[^/]*$/, "");
      var link = basis + "blatt.html#b=" + K.b64uenc(K.utf8(JSON.stringify(LEG.blattPacken(d))));
      LEG.dialog({ titel: "Blatt aufs Handy", breit: true, inhalt: [
        "Scanne den QR-Code mit der Kamera deines Handys. Dann hast du dein Blatt „Meine Lernziele“ immer dabei. Es wird nichts ins Internet übertragen.",
        h("div", { class: "qrbox", style: { maxWidth: "440px" } }, LEG.qr(link, "L"))],
        knoepfe: [{ text: "Schließen", wert: true, art: "haupt" }] });
    }
    inhalt.appendChild(h("div", { class: "card no-print" },
      h("a", { href: "#/klasse/" + encodeURIComponent(kl.name), class: "klein" }, "← Klasse " + kl.name),
      h("h1", null, "Gespräch abgeschlossen"),
      h("p", null, "Das ist das Blatt „Meine Lernziele“ von " + p.name + "."),
      h("div", { class: "btns" },
        h("button", { type: "button", class: "btn", onclick: function () { window.print(); } }, "Drucken oder als PDF sichern"),
        h("button", { type: "button", class: "btn ghost", onclick: qrZeigen }, "QR-Code fürs Handy"),
        h("a", { class: "btn leise", href: "#/gespraech/" + p.id + "/offen" }, "Gespräch noch einmal öffnen"),
        h("a", { class: "btn leise", href: "#/rueckschau/" + p.id }, "Rückschau"))));
    inhalt.appendChild(h("div", { class: "blatt-huelle" }, LEG.blattBauen(d)));
  };

  /* ---------- Rückschau ---------- */
  LK.seiten.rueckschau = function (teile) {
    var t = L.person(teile[0]);
    if (!t || !t.p.gespraech || !t.p.gespraech.fertig) { LK.gehe("klasse"); return; }
    var p = t.p, kl = t.kl, G = p.gespraech;
    var R = p.rueck ? JSON.parse(JSON.stringify(p.rueck)) : { d: LEG.heute(), erg: [], notiz: "", ts: 0 };
    var inhalt = LK.rahmen("klasse");
    function sichern() { R.ts = Date.now(); p.rueck = R; L.speichern(); }
    inhalt.appendChild(h("div", { class: "card" },
      h("a", { href: "#/klasse/" + encodeURIComponent(kl.name), class: "klein no-print" }, "← Klasse " + kl.name),
      h("h1", null, "Rückschau: " + p.name),
      h("p", { class: "muted" }, "Gespräch am " + LEG.datumDE(G.d) + " · Rückschau geplant am " + (LEG.datumDE(G.rueckschau) || "–"))));
    var gibt = false;
    G.ziele.forEach(function (z, n) {
      if (!(z.ziel || z.schritt)) return;
      gibt = true;
      var zeile = h("div", { class: "btns", role: "radiogroup", "aria-label": "Erreicht?" });
      function maleKnoepfe() {
        LEG.leeren(zeile);
        [["ja", "Ja, erreicht"], ["teil", "Zum Teil"], ["nein", "Noch nicht"]].forEach(function (o) {
          zeile.appendChild(h("button", { type: "button", class: "btn " + (R.erg[n] === o[0] ? "" : "leise"), role: "radio", "aria-checked": R.erg[n] === o[0] ? "true" : "false",
            onclick: function () { R.erg[n] = R.erg[n] === o[0] ? "" : o[0]; sichern(); maleKnoepfe(); } }, o[1]));
        });
      }
      maleKnoepfe();
      inhalt.appendChild(h("div", { class: "zielkarte" },
        h("h3", { class: "zeile", style: { marginTop: 0 } }, LEG.icon("ziel", 22), "Ziel " + (n + 1)),
        h("p", { style: { fontSize: "1.1rem", fontWeight: 600 } }, z.ziel || "–"),
        h("p", null, h("b", null, "Erster kleiner Schritt: "), z.schritt || "–"),
        h("p", null, h("b", null, "Das hilft dabei: "), z.hilfe || "–", z.sicher ? " · Sicherheit damals: " + z.sicher + " von 10" : ""),
        h("label", { class: "f" }, "Erreicht?"), zeile));
    });
    if (!gibt) inhalt.appendChild(h("div", { class: "card" }, h("p", null, "Im Gespräch wurden keine Ziele festgehalten.")));
    var notiz = h("textarea", { rows: 3, id: "rnotiz", maxlength: 600, placeholder: "Was hat geholfen? Was nehmen wir uns als Nächstes vor?" });
    notiz.value = R.notiz || "";
    notiz.addEventListener("input", function () { R.notiz = notiz.value; sichern(); });
    var dat = h("input", { type: "date", id: "rdat", value: R.d });
    dat.addEventListener("change", function () { if (dat.value) { R.d = dat.value; sichern(); } });
    inhalt.appendChild(h("div", { class: "card" },
      h("label", { class: "f", for: "rnotiz", style: { marginTop: 0 } }, "Notiz zur Rückschau"), notiz,
      h("label", { class: "f", for: "rdat" }, "Datum der Rückschau"), dat,
      h("div", { class: "btns no-print" },
        h("a", { class: "btn", href: "#/klasse/" + encodeURIComponent(kl.name) }, "Fertig"),
        h("a", { class: "btn leise", href: "#/blatt/" + p.id }, "Blatt „Meine Lernziele“ zeigen"),
        h("button", { type: "button", class: "btn leise", onclick: function () {
          LEG.frage("Neue Runde beginnen?", "Bögen, Gespräch und Rückschau dieser Runde wandern ins Archiv der Person. Danach kann ein neuer Bogen eingelesen werden.", "Neue Runde", "Abbrechen")
            .then(function (ja) {
              if (!ja) return;
              p.archiv = p.archiv || [];
              p.archiv.push({ selbst: p.selbst, lk: p.lk, gespraech: p.gespraech, rueck: p.rueck });
              p.selbst = null; p.lk = null; p.wahl = null; p.gespraech = null; p.rueck = null;
              L.jetztSpeichern();
              LK.gehe("klasse/" + encodeURIComponent(kl.name));
            });
        } }, "Neue Runde beginnen"))));
  };
})();
