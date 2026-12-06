/* Lernentwicklungsgespräch BF · Blatt „Meine Lernziele“ (wie der Papierbogen)
   daten = { name, klasse, datum, staerken: [t, t], ziele: [{ ziel, schritt, hilfe, sicher, erreicht }],
             mitnehmen, rueckschau, uS, uL } */
(function () {
  "use strict";
  var LEG = window.LEG, h = LEG.h;

  /* Unterschrift (Striche, Breite auf 1000 normiert) als SVG */
  LEG.unterschriftSvg = function (striche) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    var maxY = 300, d = "";
    (striche || []).forEach(function (st) {
      st.forEach(function (pt, n) {
        d += (n ? "L" : "M") + pt[0] + " " + pt[1];
        if (pt[1] > maxY) maxY = pt[1];
      });
      if (st.length === 1) d += "l1 1";
    });
    svg.setAttribute("viewBox", "0 0 1000 " + (maxY + 10));
    svg.setAttribute("preserveAspectRatio", "xMinYMax meet");
    svg.setAttribute("aria-hidden", "true");
    var pfad = document.createElementNS(ns, "path");
    pfad.setAttribute("d", d);
    pfad.setAttribute("fill", "none");
    pfad.setAttribute("stroke", "#000");
    pfad.setAttribute("stroke-width", "7");
    pfad.setAttribute("stroke-linecap", "round");
    pfad.setAttribute("stroke-linejoin", "round");
    svg.appendChild(pfad);
    return svg;
  };

  function erreichtZeichen(e) {
    if (e === "ja") return h("span", null, "✓ Ja");
    if (e === "teil") return h("span", null, "Zum Teil");
    if (e === "nein") return h("span", null, "Noch nicht");
    return h("span", { class: "kreis", "aria-label": "noch offen" });
  }

  LEG.blattBauen = function (d) {
    var ziele = (d.ziele || []).filter(function (z) { return z && (z.ziel || z.schritt || z.hilfe); });
    while (ziele.length < 2) ziele.push({ ziel: "", schritt: "", hilfe: "", sicher: 0 });
    var staerken = (d.staerken || []).slice(0, 2);
    while (staerken.length < 2) staerken.push("");
    var tabelle = h("table", { class: "ziele" },
      h("thead", null, h("tr", null,
        h("th", { style: { width: "9%" } }, ""), h("th", { style: { width: "27%" } }, "Mein Ziel"), h("th", { style: { width: "22%" } }, "Mein erster kleiner Schritt"),
        h("th", { style: { width: "20%" } }, "Das hilft mir dabei"), h("th", { style: { width: "10%" } }, "So sicher bin ich (1–10)"), h("th", { style: { width: "12%" } }, "Erreicht?"))),
      h("tbody", null, ziele.map(function (z, n) {
        function zelle(label, inhalt) { return h("td", { "data-l": label, class: inhalt ? "" : "leer" }, inhalt || ""); }
        return h("tr", { class: z.ziel || z.schritt || z.hilfe ? "" : "leerziel" }, h("td", null, h("b", null, (n + 1) + ". Ziel")),
          zelle("Mein Ziel", z.ziel), zelle("Mein erster kleiner Schritt", z.schritt),
          zelle("Das hilft mir dabei", z.hilfe), zelle("So sicher bin ich (1–10)", z.sicher ? String(z.sicher) : ""),
          h("td", { "data-l": "Erreicht?" }, erreichtZeichen(z.erreicht)));
      })));
    function uFeld(striche, text) {
      return h("div", null, h("div", { class: "u-box" }, striche && striche.length ? LEG.unterschriftSvg(striche) : null), h("div", { class: "u-name" }, text));
    }
    return h("div", { class: "blatt" },
      h("div", { class: "blatt-kopf" },
        h("img", { src: "assets/logo-nasch13.png", alt: "Nachhaltige Schülerfirma 13", class: "nasch" }),
        h("img", { src: "assets/logo-schule.png", alt: "BBS II Wolfsburg Berufsbildende Schulen" })),
      h("div", { class: "blatt-titel" }, "Meine Lernziele", LEG.pflanze(4, 44)),
      h("div", { class: "zeile auseinander" },
        h("div", null, h("b", null, "Name: "), d.name || "", d.klasse ? " · " + d.klasse : ""),
        h("div", null, h("b", null, "Datum: "), LEG.datumDE(d.datum))),
      h("h3", { class: "zeile" }, LEG.icon("stern", 20), "Meine Stärken"),
      h("table", null, h("tbody", null, staerken.map(function (s, n) {
        return h("tr", null, h("td", { style: { width: "4%" } }, h("b", null, (n + 1) + ".")), h("td", null, s || ""));
      }))),
      h("h3", { class: "zeile" }, LEG.icon("ziel", 20), "Meine Ziele bis zum nächsten Gespräch"),
      tabelle,
      h("h3", null, "Das nehme ich aus dem Gespräch mit"),
      h("div", { class: "feld" }, d.mitnehmen || ""),
      h("p", null, h("b", null, "Rückschau am: "), LEG.datumDE(d.rueckschau) || "____________"),
      (d.uS || d.uL) ? h("div", { class: "u-zeile" }, uFeld(d.uS, "Schüler:in"), uFeld(d.uL, "Lehrkraft")) : null);
  };

  /* Daten für das Blatt aus einer Person der Lehrkraft-Ablage */
  LEG.blattDaten = function (p, klassenName) {
    var G = p.gespraech || {};
    var erg = p.rueck ? p.rueck.erg || [] : [];
    return {
      name: p.name, klasse: klassenName, datum: G.d, staerken: (G.staerken || []).slice(),
      ziele: (G.ziele || []).map(function (z, n) { return { ziel: z.ziel, schritt: z.schritt, hilfe: z.hilfe, sicher: z.sicher, erreicht: erg[n] || "" }; }),
      mitnehmen: G.mitnehmen, rueckschau: G.rueckschau, uS: G.uS || [], uL: G.uL || []
    };
  };

  /* Kurzform für den QR-Code aufs Handy (ohne Unterschriften) */
  LEG.blattPacken = function (d) {
    return { v: 1, n: d.name, k: d.klasse, d: d.datum, st: d.staerken,
      zi: d.ziele.filter(function (z) { return z.ziel || z.schritt || z.hilfe; }).map(function (z) { return [z.ziel || "", z.schritt || "", z.hilfe || "", z.sicher || 0, z.erreicht || ""]; }),
      m: d.mitnehmen || "", r: d.rueckschau || "" };
  };
  LEG.blattEntpacken = function (o) {
    if (!o || o.v !== 1) return null;
    return { name: String(o.n || ""), klasse: String(o.k || ""), datum: String(o.d || ""),
      staerken: (o.st || []).map(String).slice(0, 2),
      ziele: (o.zi || []).slice(0, 2).map(function (z) { return { ziel: String(z[0] || ""), schritt: String(z[1] || ""), hilfe: String(z[2] || ""), sicher: +z[3] || 0, erreicht: String(z[4] || "") }; }),
      mitnehmen: String(o.m || ""), rueckschau: String(o.r || "") };
  };
})();
