/* Lernentwicklungsgespräch BF · Blatt „Meine Lernziele“ auf dem eigenen Handy
   Die Inhalte stehen nur im Link hinter dem Zeichen # und werden nicht übertragen. */
(function () {
  "use strict";
  var LEG = window.LEG, h = LEG.h;
  var app = document.getElementById("app");
  var SCHLUESSEL = "leg1.blatt";

  function lies(hash) {
    var m = /[#&]b=([A-Za-z0-9_-]+)/.exec(hash || "");
    if (!m) return null;
    try {
      var s = m[1].replace(/-/g, "+").replace(/_/g, "/");
      while (s.length % 4) s += "=";
      var roh = atob(s), bytes = new Uint8Array(roh.length);
      for (var i = 0; i < roh.length; i++) bytes[i] = roh.charCodeAt(i);
      return LEG.blattEntpacken(JSON.parse(new TextDecoder().decode(bytes)));
    } catch (e) { return null; }
  }

  var ausLink = lies(window.location.hash);
  var d = ausLink;
  if (d) {
    try { window.localStorage.setItem(SCHLUESSEL, window.location.hash); } catch (e) { /* dann eben ohne Merken */ }
  } else {
    try { d = lies(window.localStorage.getItem(SCHLUESSEL) || ""); } catch (e) { d = null; }
  }

  app.appendChild(LEG.kopf("Meine Lernziele", "Lernentwicklungsgespräch"));
  if (!d) {
    app.appendChild(h("div", { class: "card creme" },
      h("h1", null, "Hier ist noch kein Blatt"),
      h("p", null, "Dein Blatt „Meine Lernziele“ bekommst du am Ende des Gesprächs. Deine Lehrkraft zeigt dir dann einen QR-Code. Scanne ihn mit der Kamera deines Handys.")));
    return;
  }
  document.body.classList.add("druck-blatt");
  var haupt = h("main", null);
  haupt.appendChild(h("div", { class: "card no-print" },
    h("p", null, "Das ist dein Blatt aus dem Gespräch. Es ist nur auf deinem Handy gespeichert. Lege die Seite als Lesezeichen ab oder mache ein Bildschirmfoto."),
    h("div", { class: "btns" },
      h("button", { type: "button", class: "btn", onclick: function () { window.print(); } }, "Drucken oder als PDF sichern"),
      h("button", { type: "button", class: "btn leise", onclick: function () {
        LEG.frage("Blatt von diesem Handy löschen?", "Das Blatt wird nur auf diesem Gerät gelöscht.", "Ja, löschen", "Abbrechen").then(function (ja) {
          if (!ja) return;
          try { window.localStorage.removeItem(SCHLUESSEL); } catch (e) { /* egal */ }
          window.location.hash = "";
          window.location.reload();
        });
      } }, "Auf diesem Handy löschen"))));
  haupt.appendChild(h("div", { class: "blatt-huelle" }, LEG.blattBauen(d)));
  app.appendChild(haupt);
})();
