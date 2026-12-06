/* Lernentwicklungsgespräch BF · Namen aus eingefügten Listen und Dateien erkennen.
   Alles läuft im Browser. Gelesen werden nur Namen, keine anderen Spalten, keine Fotos. */
(function (wurzel) {
  "use strict";

  var KOPF_VOR = /^(vornamen?|rufname|first ?name|given ?name|forename)$/;
  var KOPF_NACH = /^(nachname|familienname|zuname|last ?name|surname|family ?name)$/;
  var KOPF_VOLL = /^(name|namen|vollstandiger name|schuler|schulerin|schulerinnen|schuler innen|schulername|lernende|lernender|teilnehmer|teilnehmerin|full ?name|display ?name|anzeigename)$/;
  var KEIN_NAME = /^(m|w|d|x|ja|nein|mannlich|weiblich|divers|herr|frau|anwesend|abwesend|fehlt|entschuldigt|unentschuldigt|klasse|nr|lfd|foto|bild|status|aktiv|inaktiv|null|undefined|true|false|vorname|nachname|name)$/;
  var MAX = 400;

  function sauber(s) {
    return String(s === null || s === undefined ? "" : s)
      .replace(/[\u00A0\u2007\u202F\uFEFF]/g, " ").replace(/\s+/g, " ").trim();
  }
  function schluessel(s) {
    return sauber(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/ß/g, "ss").replace(/[ıİ]/g, "i").replace(/ø/g, "o").replace(/ł/g, "l").replace(/đ/g, "d")
      .replace(/æ/g, "ae").replace(/œ/g, "oe")
      .replace(/[\s\-_.,;:'’‘`´"“”„*()\[\]\/\\]+/g, " ").trim();
  }
  function ohneNummer(s) {
    return sauber(s).replace(/^\(?\d{1,3}[.)]?(\s+|$)/, "").replace(/^[-–•*·]\s+/, "");
  }
  function istName(z) {
    z = sauber(z);
    if (z.length < 2 || z.length > 70) return false;
    if (/[0-9@\/\\:;=<>{}\[\]|_#%&+*?!"„“”]/.test(z)) return false;
    if (z.replace(/[\s\-.,'’()]/g, "").length < 2) return false;
    if (KEIN_NAME.test(schluessel(z))) return false;
    return true;
  }
  function wortNachHinten(s) {
    var w = sauber(s).split(" ");
    if (w.length < 2) return sauber(s);
    return w.slice(1).concat(w[0]).join(" ");
  }

  /* Eine Zeile in Zellen teilen. Anführungszeichen wie in CSV-Dateien werden beachtet. */
  function zellen(zeile, trenner) {
    if (!trenner) return [zeile];
    var aus = [], akt = "", inAnf = false;
    for (var i = 0; i < zeile.length; i++) {
      var c = zeile.charAt(i);
      if (inAnf) {
        if (c === '"') { if (zeile.charAt(i + 1) === '"') { akt += '"'; i++; } else inAnf = false; }
        else akt += c;
      } else if (c === '"' && akt.trim() === "") inAnf = true;
      else if (c === trenner) { aus.push(akt); akt = ""; }
      else akt += c;
    }
    aus.push(akt);
    return aus;
  }
  function trennerFinden(zeilen) {
    function anteil(t) {
      var n = 0;
      zeilen.forEach(function (z) { if (z.indexOf(t) >= 0) n++; });
      return n / zeilen.length;
    }
    if (anteil("\t") >= 0.5) return "\t";
    if (anteil(";") >= 0.5) return ";";
    if (anteil(",") >= 0.5) return ",";
    return "";
  }
  function kopfFinden(tabelle) {
    for (var r = 0; r < Math.min(tabelle.length, 6); r++) {
      var vor = -1, nach = -1, voll = -1;
      tabelle[r].forEach(function (z, i) {
        var k = schluessel(z);
        if (vor < 0 && KOPF_VOR.test(k)) vor = i;
        else if (nach < 0 && KOPF_NACH.test(k)) nach = i;
        else if (voll < 0 && KOPF_VOLL.test(k)) voll = i;
      });
      /* „Name; Vorname“ meint in Schullisten den Nachnamen. */
      if (vor >= 0 && nach < 0 && voll >= 0) { nach = voll; voll = -1; }
      if (vor >= 0 || nach >= 0 || voll >= 0) return { zeile: r, vor: vor, nach: nach, voll: voll };
    }
    return null;
  }

  /* ---------- JSON ---------- */
  function feld(o, muster) {
    var gefunden = null;
    Object.keys(o).forEach(function (k) {
      if (gefunden === null && muster.test(schluessel(k).replace(/ /g, "")) && typeof o[k] === "string" && sauber(o[k])) gefunden = sauber(o[k]);
    });
    return gefunden;
  }
  function ausObjekt(o) {
    var v = feld(o, /^(vorname|rufname|firstname|givenname|forename)$/);
    var n = feld(o, /^(nachname|familienname|zuname|lastname|surname|familyname)$/);
    var voll = feld(o, /^(name|fullname|displayname|anzeigename|schueler|schuler|schulername)$/);
    if (v && !n && voll) { n = voll; voll = null; }
    if (v && n) return { v: v, n: n };
    if (voll && istName(voll)) return { voll: voll };
    if (v && istName(v)) return { voll: v };
    return null;
  }
  function gruppenAusJson(wurzelwert) {
    var gruppen = [];
    function geh(wert, titel, tiefe) {
      if (tiefe > 8 || wert === null || typeof wert !== "object") return;
      if (Array.isArray(wert)) {
        var eintraege = [];
        wert.forEach(function (e) {
          if (typeof e === "string") { if (istName(e)) eintraege.push({ voll: sauber(e) }); }
          else if (e && typeof e === "object" && !Array.isArray(e)) { var p = ausObjekt(e); if (p) eintraege.push(p); }
        });
        var verschachtelt = wert.some(function (e) {
          return e && typeof e === "object" && Object.keys(e).some(function (k) { return e[k] && typeof e[k] === "object"; });
        });
        if (eintraege.length && !verschachtelt) gruppen.push({ titel: titel || "", eintraege: eintraege });
        else wert.forEach(function (e) {
          var t = e && typeof e === "object" && !Array.isArray(e) ? feld(e, /^(name|klasse|klassenname|bezeichnung|titel|title|kuerzel|kurzel)$/) : null;
          geh(e, t || titel, tiefe + 1);
        });
        return;
      }
      var eigen = feld(wert, /^(name|klasse|klassenname|bezeichnung|titel|title|kuerzel|kurzel)$/) || titel;
      Object.keys(wert).forEach(function (k) {
        var w = wert[k];
        if (w && typeof w === "object") geh(w, Array.isArray(wert) ? eigen : (Array.isArray(w) ? (eigen || k) : (eigen || k)), tiefe + 1);
      });
    }
    geh(wurzelwert, "", 0);
    return gruppen;
  }

  /* ---------- Hauptfunktion ----------
     text: eingefügte Liste oder Inhalt einer Datei (Text, CSV, JSON)
     opt.reihenfolge: "auto" | "vn" (Vorname Nachname) | "nv" (Nachname Vorname)
     opt.klasse: Name der Klasse, hilft bei Dateien mit mehreren Klassen */
  function erkennen(text, opt) {
    opt = opt || {};
    var folge = opt.reihenfolge === "vn" || opt.reihenfolge === "nv" ? opt.reihenfolge : "auto";
    var erg = { namen: [], doppelt: 0, zweiteilig: false, kopf: false, hinweis: "", art: "text" };
    var roh = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    var eintraege = [];

    var anfang = roh.replace(/^\s+/, "").charAt(0);
    var json = null;
    if (anfang === "{" || anfang === "[") { try { json = JSON.parse(roh); } catch (e) { json = null; } }

    if (json !== null) {
      erg.art = "json";
      var gruppen = gruppenAusJson(json);
      if (gruppen.length) {
        var wahl = null, ziel = schluessel(opt.klasse || "");
        if (ziel) gruppen.forEach(function (g) { if (!wahl && schluessel(g.titel) === ziel) wahl = g; });
        if (!wahl) {
          wahl = gruppen[0];
          gruppen.forEach(function (g) { if (g.eintraege.length > wahl.eintraege.length) wahl = g; });
          if (gruppen.length > 1) erg.hinweis = "Die Datei enthält mehrere Listen. Übernommen wird die größte" + (wahl.titel ? " („" + wahl.titel + "“)" : "") + ".";
        } else if (gruppen.length > 1) erg.hinweis = "Aus der Datei wird nur die Liste „" + wahl.titel + "“ übernommen.";
        eintraege = wahl.eintraege;
      }
    } else {
      var zeilen = roh.split("\n").filter(function (z) { return sauber(z) !== ""; });
      if (zeilen.length) {
        var trenner = trennerFinden(zeilen);
        var tabelle = zeilen.map(function (z) { return zellen(z, trenner).map(sauber); });
        var kopf = trenner ? kopfFinden(tabelle) : null;
        if (!kopf && !trenner && tabelle.length > 1 && (KOPF_VOLL.test(schluessel(tabelle[0][0])) || KOPF_VOR.test(schluessel(tabelle[0][0])))) tabelle.shift();
        if (kopf) {
          erg.kopf = true; erg.art = "tabelle";
          tabelle.slice(kopf.zeile + 1).forEach(function (zeile) {
            var v = kopf.vor >= 0 ? sauber(zeile[kopf.vor]) : "", n = kopf.nach >= 0 ? sauber(zeile[kopf.nach]) : "";
            var voll = kopf.voll >= 0 ? ohneNummer(zeile[kopf.voll]) : "";
            if (v && n) { if (istName(v) && istName(n)) eintraege.push({ v: v, n: n }); }
            else if (voll || v || n) eintraege.push({ zellen: [voll || v || n] });
          });
        } else {
          if (trenner) erg.art = "tabelle";
          tabelle.forEach(function (zeile) { eintraege.push({ zellen: zeile }); });
        }
      }
    }

    var gesehen = {};
    eintraege.forEach(function (e) {
      if (erg.namen.length >= MAX) return;
      var name = "";
      if (e.v && e.n) name = e.v + " " + e.n;
      else {
        var teile = [];
        if (e.voll) {
          var k = e.voll.split(",").map(sauber).filter(function (t) { return t; });
          teile = k.length === 2 && istName(k[0]) && istName(k[1]) ? k : [e.voll];
          if (k.length === 2 && teile.length === 2) e.komma = true;
        } else {
          teile = (e.zellen || []).map(ohneNummer).filter(istName);
          /* Eine einzelne Zelle „Nachname, Vorname“ */
          if (teile.length === 1 && teile[0].indexOf(",") > 0) {
            var kk = teile[0].split(",").map(sauber).filter(function (t) { return t; });
            if (kk.length === 2 && istName(kk[0]) && istName(kk[1])) { teile = kk; e.komma = true; }
          }
        }
        if (!teile.length) return;
        if (teile.length === 1) name = folge === "nv" ? wortNachHinten(teile[0]) : teile[0];
        else {
          if (!e.komma) erg.zweiteilig = true;
          /* Mit Komma ist es immer „Nachname, Vorname“. Zwei Spalten ohne Überschrift: Annahme Nachname zuerst. */
          name = (e.komma || folge !== "vn") ? teile[1] + " " + teile[0] : teile[0] + " " + teile[1];
        }
      }
      name = sauber(name.replace(/,/g, " "));
      if (!istName(name)) return;
      var s = schluessel(name);
      if (gesehen[s]) { erg.doppelt++; return; }
      gesehen[s] = true;
      erg.namen.push(name);
    });
    return erg;
  }

  erkennen.schluessel = schluessel;
  if (wurzel && wurzel.LEG) wurzel.LEG.namenErkennen = erkennen;
  if (typeof module !== "undefined" && module.exports) module.exports = erkennen;
})(typeof window !== "undefined" ? window : null);
