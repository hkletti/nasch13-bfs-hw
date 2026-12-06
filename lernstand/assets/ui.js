/* Lernentwicklungsgespräch BF · gemeinsame Bausteine der Oberfläche */
(function () {
  "use strict";
  var LEG = (window.LEG = window.LEG || {});

  /* ---------- DOM-Helfer: Texte immer als Textknoten, nie als HTML ---------- */
  LEG.h = function (tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") e.className = v;
        else if (k === "style" && typeof v === "object") Object.keys(v).forEach(function (s) { e.style[s] = v[s]; });
        else if (k.slice(0, 2) === "on" && typeof v === "function") e.addEventListener(k.slice(2), v);
        else if (k === "value") e.value = v;
        else if (v === true) e.setAttribute(k, "");
        else e.setAttribute(k, String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) anhaengen(e, arguments[i]);
    return e;
  };
  function anhaengen(e, kind) {
    if (kind === null || kind === undefined || kind === false) return;
    if (Array.isArray(kind)) { kind.forEach(function (k) { anhaengen(e, k); }); return; }
    if (kind.nodeType) e.appendChild(kind);
    else e.appendChild(document.createTextNode(String(kind)));
  }
  LEG.leeren = function (e) { while (e.firstChild) e.removeChild(e.firstChild); return e; };
  LEG.$ = function (sel, wurzel) { return (wurzel || document).querySelector(sel); };

  /* ---------- Bilder (eigene, einfache SVG-Zeichnungen) ---------- */
  function svgEl(markup) {
    var t = document.createElement("template");
    t.innerHTML = markup.trim(); // nur feste, eigene Zeichenketten
    return t.content.firstChild;
  }

  /* Pflanze im Topf in vier Wachstumsstufen (wie auf dem Papierbogen) */
  LEG.pflanze = function (stufe, groesse) {
    var h = groesse || 44, w = Math.round(h * 48 / 72);
    var oben = [40, 32, 25, 20][stufe - 1];
    var paare = [[46], [46, 38], [46, 38, 31], [46, 38, 31]][stufe - 1];
    var s = '<svg class="pflanze" viewBox="0 0 48 72" width="' + w + '" height="' + h + '" aria-hidden="true" focusable="false">';
    s += '<path d="M24 53V' + oben + '" stroke="#3f7f35" stroke-width="2.6" stroke-linecap="round" fill="none"/>';
    paare.forEach(function (y, n) {
      var k = n === paare.length - 1 && stufe > 1 ? 0.85 : 1;
      var dx = 12 * k, dy = 8 * k;
      s += '<path d="M24 ' + y + 'C' + (24 - dx * 0.5) + ' ' + (y - 0.5) + ' ' + (24 - dx * 0.95) + ' ' + (y - dy * 0.55) + ' ' + (24 - dx) + ' ' + (y - dy) +
           'C' + (24 - dx * 0.45) + ' ' + (y - dy) + ' ' + (24 - dx * 0.05) + ' ' + (y - dy * 0.5) + ' 24 ' + y + 'Z" fill="#5c9f43"/>';
      s += '<path d="M24 ' + y + 'C' + (24 + dx * 0.5) + ' ' + (y - 0.5) + ' ' + (24 + dx * 0.95) + ' ' + (y - dy * 0.55) + ' ' + (24 + dx) + ' ' + (y - dy) +
           'C' + (24 + dx * 0.45) + ' ' + (y - dy) + ' ' + (24 + dx * 0.05) + ' ' + (y - dy * 0.5) + ' 24 ' + y + 'Z" fill="#4c8c38"/>';
    });
    if (stufe === 3) {
      s += '<circle cx="24" cy="' + (oben - 2.5) + '" r="3.6" fill="#e8588a"/>';
    }
    if (stufe === 4) {
      var cy = oben - 4;
      for (var p = 0; p < 6; p++) {
        var a = (Math.PI * 2 * p) / 6 - Math.PI / 2;
        s += '<circle cx="' + (24 + Math.cos(a) * 5.2).toFixed(1) + '" cy="' + (cy + Math.sin(a) * 5.2).toFixed(1) + '" r="4.3" fill="#e8588a"/>';
      }
      s += '<circle cx="24" cy="' + cy + '" r="3.1" fill="#f6c445"/>';
    }
    s += '<rect x="10.5" y="52" width="27" height="5.2" rx="1.6" fill="#a85a36"/>';
    s += '<path d="M13 57.2H35L32.4 70.5H15.6Z" fill="#c8734a"/>';
    s += "</svg>";
    return svgEl(s);
  };

  var ICONS = {
    sonne: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><g stroke="#f2a600" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g><circle cx="12" cy="12" r="5.2" fill="#f2a600"/></svg>',
    herz: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.5C5.5 15.6 3 12.4 3 8.9 3 6.2 5.1 4.2 7.6 4.2c1.8 0 3.4 1 4.4 2.5 1-1.5 2.6-2.5 4.4-2.5 2.5 0 4.6 2 4.6 4.7 0 3.5-2.5 6.7-9 11.6z" fill="#e24d8b"/></svg>',
    stern: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 2.6l2.8 6 6.5.8-4.8 4.5 1.3 6.5L12 17.2l-5.8 3.2 1.3-6.5-4.8-4.5 6.5-.8z" fill="#257de0"/></svg>',
    ziel: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9" fill="none" stroke="#008a17" stroke-width="2.2"/><circle cx="12" cy="12" r="5" fill="none" stroke="#008a17" stroke-width="2.2"/><circle cx="12" cy="12" r="1.8" fill="#008a17"/></svg>',
    stein: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3.6 15.4c0-4.7 3.3-8.6 7.7-8.6 5 0 9.1 3.3 9.1 7.7 0 3-2.9 4.5-8.4 4.5s-8.4-.9-8.4-3.6z" fill="#aeb4bf" stroke="#2b2d31" stroke-width="1.3" stroke-linejoin="round"/><path d="M7.4 13c.6-2.1 2.1-3.4 3.9-3.700" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>',
    ton: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15 9a4.2 4.2 0 010 6M17.6 6.5a7.8 7.8 0 010 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    haken: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    schloss: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
    kamera: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7.5h3.2l1.5-2.2h6.6l1.5 2.2H20a1.5 1.5 0 011.5 1.5v9A1.5 1.5 0 0120 19.5H4A1.5 1.5 0 012.500 18V9A1.5 1.5 0 014 7.5z" fill="currentColor"/><circle cx="12" cy="13.2" r="3.6" fill="#fff"/></svg>',
    tasse: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 9h11v6a4 4 0 01-4 4H9a4 4 0 01-4-4z" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M16 10.5h1.6a2.2 2.2 0 010 4.400H16M8 3.500c-.8 1 .8 1.700 0 2.800M11.500 3.500c-.8 1 .8 1.700 0 2.800" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
  };
  LEG.icon = function (name, groesse) {
    var e = svgEl(ICONS[name]);
    var g = groesse || 20;
    e.setAttribute("width", g);
    e.setAttribute("height", g);
    e.setAttribute("class", "icon icon-" + name);
    return e;
  };

  /* ---------- Datum, Namen ---------- */
  function zwei(n) { return (n < 10 ? "0" : "") + n; }
  LEG.heute = function () {
    var d = new Date();
    return d.getFullYear() + "-" + zwei(d.getMonth() + 1) + "-" + zwei(d.getDate());
  };
  LEG.plusTage = function (iso, tage) {
    var t = iso.split("-");
    var d = new Date(+t[0], +t[1] - 1, +t[2] + tage);
    return d.getFullYear() + "-" + zwei(d.getMonth() + 1) + "-" + zwei(d.getDate());
  };
  LEG.datumDE = function (iso) {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
    var t = iso.split("-");
    return t[2] + "." + t[1] + "." + t[0];
  };
  LEG.normName = function (s) {
    /* Für den Vergleich von Namen: Akzente, Groß- und Kleinschreibung und Satzzeichen zählen nicht.
       Buchstaben aller Schriften bleiben erhalten. */
    return String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/ß/g, "ss").replace(/[ıİ]/g, "i").replace(/ø/g, "o").replace(/ł/g, "l").replace(/đ/g, "d")
      .replace(/æ/g, "ae").replace(/œ/g, "oe")
      .replace(/[\s\u00A0\-_.,;:'’‘`´"“”„*()\[\]\/\\]+/g, " ").trim();
  };

  LEG.woerter = function (s) {
    var m = String(s || "").trim().match(/[A-Za-zÄÖÜäöüß0-9]+/g);
    return m ? m.length : 0;
  };
  LEG.id = function () {
    var b = new Uint8Array(6);
    window.crypto.getRandomValues(b);
    var s = "";
    for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? "0" : "") + b[i].toString(16);
    return "s" + s;
  };

  /* ---------- Vorlesen (Sprachausgabe des Geräts, nichts wird übertragen) ---------- */
  var sprechKnopf = null;
  LEG.kannSprechen = function () {
    return "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  };
  if (LEG.kannSprechen()) { try { window.speechSynthesis.getVoices(); } catch (e) { /* egal */ } }
  LEG.still = function () {
    if (LEG.kannSprechen()) window.speechSynthesis.cancel();
    if (sprechKnopf) sprechKnopf.classList.remove("an");
    sprechKnopf = null;
  };
  LEG.sprich = function (text, knopf) {
    if (!LEG.kannSprechen()) return;
    var warAn = knopf && knopf === sprechKnopf;
    LEG.still();
    if (warAn) return;
    var u = new SpeechSynthesisUtterance(text);
    u.lang = "de-DE";
    u.rate = 0.92;
    /* Nur Stimmen des Geräts nutzen. Stimmen, die den Text an einen Server schicken
       (in Chrome: „Google Deutsch“), werden nicht verwendet. Vorgelesen werden ohnehin
       nur die festen Texte der Seite, nie Eingaben. */
    var stimmen = window.speechSynthesis.getVoices() || [];
    if (stimmen.length) {
      var deutsch = stimmen.filter(function (s) { return /^de([-_]|$)/i.test(s.lang); });
      var lokal = deutsch.filter(function (s) { return s.localService !== false && !/^Google/i.test(s.name); });
      if (!lokal.length) {
        LEG.hinweis("Vorlesen ist auf diesem Gerät nicht verfügbar.");
        return;
      }
      u.voice = lokal[0];
    }
    u.onend = u.onerror = function () {
      if (knopf) knopf.classList.remove("an");
      if (sprechKnopf === knopf) sprechKnopf = null;
    };
    sprechKnopf = knopf || null;
    if (knopf) knopf.classList.add("an");
    window.speechSynthesis.speak(u);
  };
  /* Knopf „Vorlesen“; textFn liefert den Text erst beim Tippen */
  LEG.vorleseKnopf = function (textFn, beschriftung) {
    if (!LEG.kannSprechen()) return null;
    var k = LEG.h("button", { type: "button", class: "vorlesen", "aria-label": "Vorlesen", title: "Vorlesen" },
      LEG.icon("ton", 20), beschriftung ? LEG.h("span", null, beschriftung) : null);
    k.addEventListener("click", function (ev) {
      ev.stopPropagation();
      LEG.sprich(typeof textFn === "function" ? textFn() : textFn, k);
    });
    return k;
  };

  /* ---------- Hinweis unten (kurz) ---------- */
  var hinweisEl = null, hinweisT = null;
  LEG.hinweis = function (text) {
    if (!hinweisEl) {
      hinweisEl = LEG.h("div", { class: "hinweis no-print", role: "status", "aria-live": "polite" });
      document.body.appendChild(hinweisEl);
    }
    hinweisEl.textContent = text;
    hinweisEl.classList.add("da");
    clearTimeout(hinweisT);
    hinweisT = setTimeout(function () { hinweisEl.classList.remove("da"); }, 3200);
  };
  LEG.hinweisWeg = function () {
    clearTimeout(hinweisT);
    if (hinweisEl) hinweisEl.classList.remove("da");
  };

  /* ---------- Dialog ----------
     LEG.dialog({ titel, inhalt (Text | Knoten | Liste), knoepfe: [{text, wert, art}] }) → Promise(wert)
     Schließen über Esc liefert null. */
  LEG.dialog = function (o) {
    return new Promise(function (fertig) {
      var vorher = document.activeElement;
      var kasten = LEG.h("div", { class: "dlg-kasten", role: "dialog", "aria-modal": "true", "aria-label": o.titel || "Hinweis" });
      if (o.breit) kasten.classList.add("breit");
      if (o.titel) kasten.appendChild(LEG.h("h2", { class: "dlg-titel" }, o.titel));
      var inh = LEG.h("div", { class: "dlg-inhalt" });
      (Array.isArray(o.inhalt) ? o.inhalt : [o.inhalt]).forEach(function (teil) {
        if (teil === null || teil === undefined) return;
        if (teil.nodeType) inh.appendChild(teil);
        else inh.appendChild(LEG.h("p", null, String(teil)));
      });
      kasten.appendChild(inh);
      var zeile = LEG.h("div", { class: "dlg-knoepfe" });
      var huelle = LEG.h("div", { class: "dlg no-print" }, kasten);
      function zu(wert) {
        document.removeEventListener("keydown", taste);
        if (huelle.parentNode) huelle.parentNode.removeChild(huelle);
        if (o.beimSchliessen) o.beimSchliessen();
        if (vorher && vorher.focus) { try { vorher.focus(); } catch (e) { /* egal */ } }
        fertig(wert);
      }
      function taste(ev) { if (ev.key === "Escape") zu(null); }
      (o.knoepfe || [{ text: "OK", wert: true, art: "haupt" }]).forEach(function (k) {
        zeile.appendChild(LEG.h("button", {
          type: "button", class: "btn " + (k.art === "haupt" ? "" : k.art === "gefahr" ? "gefahr" : "ghost"),
          onclick: function () { zu(k.wert); }
        }, k.text));
      });
      kasten.appendChild(zeile);
      document.addEventListener("keydown", taste);
      document.body.appendChild(huelle);
      kasten.zu = zu;
      if (o.beimOeffnen) o.beimOeffnen(kasten, zu);
      var erster = kasten.querySelector("input,textarea,select") || zeile.lastChild;
      if (erster && erster.focus) erster.focus();
    });
  };
  LEG.frage = function (titel, text, ja, nein) {
    return LEG.dialog({ titel: titel, inhalt: text, knoepfe: [
      { text: nein || "Abbrechen", wert: false }, { text: ja || "Ja", wert: true, art: "haupt" }] });
  };

  /* ---------- QR-Code als SVG ---------- */
  LEG.qr = function (text, stufe) {
    var q = window.qrcode(0, stufe || "M");
    var alnum = /^[0-9A-Z $%*+\-./:]+$/.test(text);
    q.addData(text, alnum ? "Alphanumeric" : "Byte");
    q.make();
    var n = q.getModuleCount(), rand = 3, g = n + rand * 2, d = "";
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (q.isDark(r, c)) d += "M" + (c + rand) + " " + (r + rand) + "h1v1h-1z";
      }
    }
    var s = '<svg class="qr" viewBox="0 0 ' + g + " " + g + '" role="img" aria-label="QR-Code" shape-rendering="crispEdges">' +
      '<rect width="' + g + '" height="' + g + '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
    var e = svgEl(s);
    e.setAttribute("data-module", n);
    return e;
  };

  /* ---------- QR-Scanner mit der Kamera (Bild bleibt auf dem Gerät) ----------
     LEG.scannen({ titel, text, pruefe(text) → true, wenn der Inhalt passt }) → Promise(text | null) */
  LEG.scannen = function (o) {
    o = o || {};
    return new Promise(function (fertig) {
      var strom = null, laeuft = true, letzte = 0;
      var video = LEG.h("video", { playsinline: true, muted: true, autoplay: true, class: "scan-video" });
      video.muted = true;
      var status = LEG.h("p", { class: "scan-status", role: "status" }, "Kamera startet …");
      var leinwand = document.createElement("canvas");
      var ctx = leinwand.getContext("2d", { willReadFrequently: true });
      function ende(wert) {
        laeuft = false;
        if (strom) strom.getTracks().forEach(function (t) { t.stop(); });
        fertig(wert);
      }
      function bild() {
        if (!laeuft) return;
        var jetzt = Date.now();
        if (video.readyState >= 2 && video.videoWidth && jetzt - letzte > 110) {
          letzte = jetzt;
          var max = 1100, vw = video.videoWidth, vh = video.videoHeight;
          var f = Math.min(1, max / Math.max(vw, vh));
          leinwand.width = Math.round(vw * f);
          leinwand.height = Math.round(vh * f);
          ctx.drawImage(video, 0, 0, leinwand.width, leinwand.height);
          var daten = ctx.getImageData(0, 0, leinwand.width, leinwand.height);
          var erg = null;
          try { erg = window.jsQR(daten.data, daten.width, daten.height, { inversionAttempts: "dontInvert" }); } catch (e) { erg = null; }
          if (erg && erg.data) {
            if (!o.pruefe || o.pruefe(erg.data)) { kastenZu(erg.data); return; }
            status.textContent = "Das ist kein passender Code. Bitte den QR-Code vom Bogen zeigen.";
          }
        }
        window.requestAnimationFrame(bild);
      }
      var kastenZu = function () {};
      LEG.dialog({
        titel: o.titel || "QR-Code scannen",
        inhalt: [o.text || "Halte den QR-Code ruhig vor die Kamera.", LEG.h("div", { class: "scan-rahmen" }, video), status],
        knoepfe: [{ text: "Abbrechen", wert: null }],
        beimOeffnen: function (kasten, zu) { kastenZu = zu; }
      }).then(ende);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        status.textContent = "Die Kamera ist hier nicht verfügbar. Bitte füge den Code als Text ein.";
        return;
      }
      navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }
      }).then(function (s) {
        if (!laeuft) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
        strom = s;
        video.srcObject = s;
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
        status.textContent = "Suche QR-Code …";
        window.requestAnimationFrame(bild);
      }).catch(function () {
        status.textContent = "Kein Zugriff auf die Kamera. Erlaube die Kamera oder füge den Code als Text ein.";
      });
    });
  };

  /* ---------- Zwischenablage ---------- */
  LEG.kopieren = function (text) {
    function alt() {
      var ta = LEG.h("textarea", { style: { position: "fixed", top: "0", left: "0", opacity: "0" }, readonly: true });
      ta.value = text;
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return alt(); });
    }
    return Promise.resolve(alt());
  };

  /* ---------- Auswahl der vier Stufen (Pflanzen) ----------
     LEG.stufenWahl({ wert, beimWaehlen(w), name, klein }) → Element mit .setze(w) */
  LEG.stufenWahl = function (o) {
    var gruppe = LEG.h("div", { class: "stufen" + (o.klein ? " klein" : ""), role: "radiogroup", "aria-label": o.name || "Einschätzung" });
    var knoepfe = [];
    function setze(w) {
      knoepfe.forEach(function (k, i) {
        var an = i + 1 === w;
        k.classList.toggle("an", an);
        k.setAttribute("aria-checked", an ? "true" : "false");
      });
    }
    LEG.STUFEN.forEach(function (st) {
      var k = LEG.h("button", { type: "button", class: "stufe", role: "radio", "aria-checked": "false", "aria-label": st.lang, "data-w": st.w },
        LEG.pflanze(st.w, o.klein ? 30 : 46),
        LEG.h("span", { class: "stufe-text" }, st.z1, LEG.h("br"), st.z2));
      k.addEventListener("click", function () {
        setze(st.w);
        if (o.beimWaehlen) o.beimWaehlen(st.w);
      });
      knoepfe.push(k);
      gruppe.appendChild(k);
    });
    setze(o.wert || 0);
    gruppe.setze = setze;
    return gruppe;
  };

  /* Kleine Marke: Stärke (blauer Stern) oder Ziel (grünes Ziel) */
  LEG.marke = function (art) {
    return art === "s"
      ? LEG.h("span", { class: "marke staerke" }, LEG.icon("stern", 16), "Stärke")
      : LEG.h("span", { class: "marke zielm" }, LEG.icon("ziel", 16), "Ziel");
  };

  /* Antworten als Zeichenkette "0123…" lesen und schreiben */
  LEG.wertBei = function (a, i) { return a ? +(a.charAt(i) || 0) : 0; };
  LEG.setzeWert = function (a, i, w) {
    a = a || new Array(LEG.N + 1).join("0");
    return a.substr(0, i) + String(w) + a.substr(i + 1);
  };
  LEG.anzahlBeantwortet = function (a) {
    var n = 0;
    for (var i = 0; i < LEG.N; i++) if (LEG.wertBei(a, i) > 0) n++;
    return n;
  };
  LEG.leereAntworten = function () { return new Array(LEG.N + 1).join("0"); };

  /* Kopf mit Logos */
  LEG.kopf = function (titel, unter) {
    return LEG.h("header", { class: "top" },
      LEG.h("img", { src: "assets/logo-nasch13.png", alt: "Nachhaltige Schülerfirma 13", class: "nasch" }),
      LEG.h("div", { class: "mid" }, LEG.h("div", { class: "top-titel" }, titel), unter ? LEG.h("div", { class: "top-unter" }, unter) : null),
      LEG.h("img", { src: "assets/logo-schule.png", alt: "BBS II Wolfsburg Berufsbildende Schulen" }));
  };
})();
