/* Lernentwicklungsgespräch BF · Verschlüsselung
   Prinzip „Schloss und Schlüssel“:
   - Aus dem Lehrkraft-Passwort entsteht (PBKDF2-SHA-512) ein Schlüsselpaar (X25519).
   - Der öffentliche Teil („offenes Schloss“) steckt im Schüler-Link.
   - Die Schülerseite verschließt den Bogen damit (NaCl box: X25519, XSalsa20-Poly1305).
   - Öffnen kann nur, wer das Passwort kennt.
   - Die Daten der Lehrkraft liegen verschlüsselt (NaCl secretbox) im Browser.
   Nutzt TweetNaCl (vendor/nacl.min.js) und Web Crypto (nur für PBKDF2). */
(function () {
  "use strict";
  var LEG = (window.LEG = window.LEG || {});
  var K = (LEG.krypto = {});
  var nacl = window.nacl;

  var SALZ = "NaSch13-Lernentwicklungsgespraech-v1";
  var RUNDEN = 300000;
  var PRAEFIX = "LS1";
  K.PRAEFIX = PRAEFIX;

  var enc = new TextEncoder();
  var dec = new TextDecoder();
  K.utf8 = function (s) { return enc.encode(s); };
  K.text = function (b) { return dec.decode(b); };

  /* ---------- Base32 (RFC 4648, ohne Füllzeichen): nur A–Z und 2–7 ---------- */
  var B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  K.b32enc = function (bytes) {
    var out = "", bits = 0, val = 0;
    for (var i = 0; i < bytes.length; i++) {
      val = (val << 8) | bytes[i];
      bits += 8;
      while (bits >= 5) {
        out += B32[(val >>> (bits - 5)) & 31];
        bits -= 5;
      }
      val &= (1 << bits) - 1;
    }
    if (bits > 0) out += B32[(val << (5 - bits)) & 31];
    return out;
  };
  K.b32dec = function (str) {
    var bits = 0, val = 0, out = [];
    for (var i = 0; i < str.length; i++) {
      var idx = B32.indexOf(str[i]);
      if (idx < 0) throw new Error("b32");
      val = (val << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        out.push((val >>> (bits - 8)) & 255);
        bits -= 8;
      }
      val &= (1 << bits) - 1;
    }
    return new Uint8Array(out);
  };

  /* ---------- Base64 (für die Ablage im Browser) und Base64url (für Links) ---------- */
  K.b64enc = function (bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i += 0x8000) {
      s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    }
    return btoa(s);
  };
  K.b64dec = function (str) {
    var s = atob(str), out = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  };
  K.b64uenc = function (bytes) {
    return K.b64enc(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  };
  K.b64udec = function (str) {
    str = str.replace(/-/g, "+").replace(/_/g, "/");
    while (str.length % 4) str += "=";
    return K.b64dec(str);
  };

  K.verfuegbar = function () {
    return !!(nacl && window.crypto && window.crypto.subtle && window.crypto.getRandomValues);
  };

  /* ---------- Schlüssel aus dem Passwort ---------- */
  K.ableiten = function (passwort) {
    var pw = enc.encode(String(passwort).normalize("NFKC"));
    return window.crypto.subtle
      .importKey("raw", pw, "PBKDF2", false, ["deriveBits"])
      .then(function (mat) {
        return window.crypto.subtle.deriveBits(
          { name: "PBKDF2", hash: "SHA-512", salt: enc.encode(SALZ), iterations: RUNDEN },
          mat, 512);
      })
      .then(function (bits) {
        var b = new Uint8Array(bits);
        var paar = nacl.box.keyPair.fromSecretKey(b.slice(0, 32));
        return { sk: paar.secretKey, pk: paar.publicKey, lager: b.slice(32, 64) };
      });
  };

  /* Kennung des öffentlichen Schlüssels: 8 Zeichen, zum Vergleichen zwischen Geräten */
  K.kennung = function (pk) {
    return K.b32enc(nacl.hash(pk)).slice(0, 8);
  };
  K.kennungSchoen = function (pk) {
    var k = K.kennung(pk);
    return k.slice(0, 4) + "-" + k.slice(4);
  };
  K.pkText = function (pk) { return K.b32enc(pk); };
  K.pkAusText = function (t) {
    try {
      var b = K.b32dec(String(t || "").toUpperCase().replace(/[^A-Z2-7]/g, ""));
      return b.length === 32 ? b : null;
    } catch (e) { return null; }
  };

  /* ---------- Bogen verschließen (Schülerseite) ---------- */
  K.versiegeln = function (pkEmpfaenger, obj) {
    var klar = enc.encode(JSON.stringify(obj));
    var eph = nacl.box.keyPair();
    var nonce = nacl.randomBytes(24);
    var ct = nacl.box(klar, nonce, pkEmpfaenger, eph.secretKey);
    var out = new Uint8Array(56 + ct.length);
    out.set(eph.publicKey, 0);
    out.set(nonce, 32);
    out.set(ct, 56);
    return PRAEFIX + K.kennung(pkEmpfaenger).slice(0, 4) + K.b32enc(out);
  };

  /* Länge des Codes, der am Anfang von c steht (c = „LS1“ + Kennzeichen der Lehrkraft + Buchstaben).
     0 = dort lässt sich kein Bogen öffnen. Im Normalfall ist c genau ein Code.
     Kleben hinten noch Buchstaben an (zum Beispiel ein Name), wird von kurz nach lang gesucht, wo der Code endet.
     Das ist sicher: Ein Bogen lässt sich nur mit genau der richtigen Länge öffnen (Prüfsumme Poly1305). */
  var MAX_BYTES = 3000;   // mehr kann ein Bogen nicht haben (Name 60, Klasse 30, Text 240 Zeichen)
  function codeLaenge(c, keys) {
    var roh = K.b32dec(c.slice(7, 7 + Math.ceil(MAX_BYTES * 8 / 5)));
    if (roh.length < 56 + 16 + 2) return 0;
    var k = nacl.box.before(roh.subarray(0, 32), keys.sk), nonce = roh.subarray(32, 56);
    if (nacl.box.open.after(roh.subarray(56), nonce, k)) return 7 + Math.ceil(roh.length * 8 / 5);
    for (var n = 56 + 16 + 2; n < roh.length; n++) {
      if (nacl.box.open.after(roh.subarray(56, n), nonce, k)) return 7 + Math.ceil(n * 8 / 5);
    }
    return 0;
  }

  /* Codes in beliebigem Text finden (auch mehrere, auch mit Namen davor).
     - Unsichtbare Zeichen (weiche Trennstriche, Leerzeichen ohne Breite) werden entfernt.
     - Codes dürfen ohne Leerzeichen aneinanderhängen: Jedes „LS1“ beginnt einen neuen Code.
       (Die 1 gehört nicht zum Alphabet der Codes, „LS1“ kann also nicht mitten in einem Code stehen.)
     - Mit keys (Lehrkraft-Seite) werden Buchstaben abgeschnitten, die direkt hinter einem Code kleben.
     Was sich nicht öffnen lässt, bleibt in der Liste und wird beim Einlesen als Fehler gemeldet. */
  K.codesFinden = function (text, keys) {
    var t = String(text || "").replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, "").toUpperCase();
    var treffer = t.match(/LS1(?:(?!LS1)[A-Z2-7]){100,}/g) || [];
    var fp = keys ? K.kennung(keys.pk).slice(0, 4) : "";
    var gesehen = {}, out = [];
    treffer.forEach(function (c) {
      if (keys && c.substr(3, 4) === fp) {
        var n = codeLaenge(c, keys);
        if (n) c = c.slice(0, n);
      }
      if (!gesehen[c]) { gesehen[c] = 1; out.push(c); }
    });
    return out;
  };

  /* ---------- Bogen öffnen (Lehrkraft) ----------
     Fehler: e.grund = "format" | "schluessel" | "defekt" */
  K.oeffnen = function (code, keys) {
    function fehler(grund) { var e = new Error(grund); e.grund = grund; return e; }
    var c = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (c.indexOf(PRAEFIX) !== 0 || c.length < 100) throw fehler("format");
    var fp = c.substr(3, 4);
    var roh;
    try { roh = K.b32dec(c.slice(7)); } catch (e) { throw fehler("format"); }
    if (roh.length < 56 + 16 + 2) throw fehler("format");
    if (fp !== K.kennung(keys.pk).slice(0, 4)) throw fehler("schluessel");
    var klar = nacl.box.open(roh.subarray(56), roh.subarray(32, 56), roh.subarray(0, 32), keys.sk);
    if (!klar) throw fehler("defekt");
    try { return JSON.parse(dec.decode(klar)); } catch (e2) { throw fehler("defekt"); }
  };

  /* ---------- Ablage der Lehrkraft im Browser ---------- */
  K.lagerZu = function (lagerKey, obj) {
    var klar = enc.encode(JSON.stringify(obj));
    var nonce = nacl.randomBytes(24);
    var ct = nacl.secretbox(klar, nonce, lagerKey);
    var out = new Uint8Array(24 + ct.length);
    out.set(nonce, 0);
    out.set(ct, 24);
    return K.b64enc(out);
  };
  K.lagerAuf = function (lagerKey, str) {
    try {
      var roh = K.b64dec(str);
      var klar = nacl.secretbox.open(roh.subarray(24), roh.subarray(0, 24), lagerKey);
      if (!klar) return null;
      return JSON.parse(dec.decode(klar));
    } catch (e) { return null; }
  };

  K.hex = function (b) {
    var s = "";
    for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? "0" : "") + b[i].toString(16);
    return s;
  };
  K.ausHex = function (s) {
    var out = new Uint8Array(s.length / 2);
    for (var i = 0; i < out.length; i++) out[i] = parseInt(s.substr(i * 2, 2), 16);
    return out;
  };
})();
