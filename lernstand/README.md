# Lernentwicklungsgespräch BF · digital

Digitale Fassung des Materials „Lernentwicklungsgespräch BF“ (Kletti und Schlüter 2026) der BBS II Wolfsburg Berufsbildende Schulen, im Rahmen der Nachhaltigen Schülerfirma 13 der BBS II Wolfsburg (NaSch13).

| Seite | Für wen | Inhalt |
|---|---|---|
| `index.html` | Schülerinnen und Schüler | Bogen „Mein Lernstand“: 24 Aussagen in 8 Bereichen, 2 Stärken, 2 Ziele, Anliegen. Am Ende entsteht ein verschlüsselter Code mit QR-Code. |
| `lehrkraft.html` | Lehrkraft | Klassen, Einschätzungsbogen, Codes einlesen, Gesprächsansicht mit Ablauf, Karten, Vergleich und Lernzielen, Auswertung der Klasse, Sicherung. |
| `blatt.html` | Schülerinnen und Schüler | Blatt „Meine Lernziele“ zum Mitnehmen auf dem eigenen Handy. |

## Datenschutz

- In diesem Ordner liegen nur leere Formulare und Programmcode. Es gibt hier keine Daten von Schülerinnen und Schülern, und es dürfen auch keine hinein.
- Die Seiten haben keinen Server. Eine Sicherheitsregel in jeder Seite (Content-Security-Policy, `connect-src 'none'`) verbietet dem Browser jede Datenübertragung.
- Die Schülerseite verschließt den Bogen mit dem öffentlichen Schlüssel der Lehrkraft („offenes Schloss“). Öffnen kann ihn nur, wer das Lehrkraft-Passwort kennt.
- Die Daten der Lehrkraft liegen verschlüsselt im Browser ihres Geräts und in einer verschlüsselten Sicherungsdatei.
- Namenslisten, zum Beispiel aus dem Notentool oder dem Klassenbuch, werden nur im Browser der Lehrkraft gelesen. Übernommen werden nur die Namen, keine Fotos und keine anderen Angaben.
- Vorgelesen werden nur die festen Texte der Seite, mit der Stimme des Geräts.

## Technik in Kürze

- Reines HTML, CSS und JavaScript, kein Build-Schritt, keine fremden Server, keine Schriften von außen.
- Verschlüsselung: TweetNaCl (X25519, XSalsa20-Poly1305). Der Schlüssel entsteht aus dem Passwort (PBKDF2-HMAC-SHA-512, 300 000 Runden).
- Inhalte (Aussagen, Beispiele, Karten, Ablauf) stehen in `assets/daten.js` und lassen sich dort ändern.
- Einstellungen (öffentlicher Schlüssel, Klassen, IServ-Links) stehen in `assets/config.js`.
- Der öffentliche Schlüssel der Lehrkraft (Kennung Y4YU-DTJP) ist dort fest eingetragen. Deshalb geht die Schülerseite für alle Klassen auch ohne `#k=…` im Link. Mit `#c=BF26HW-2` am Ende des Links ist die Klasse schon vorgewählt. Ein Schlüssel im Link (`#k=…`) hat Vorrang.
- Die Lehrkraft-Seite prüft beim Einrichten eines Geräts, ob das Passwort zu diesem Schlüssel gehört, und warnt sonst.
- Ändert sich das Lehrkraft-Passwort, muss der neue Schlüssel in `assets/config.js` eingetragen werden. Die Zahl hinter `?v=` in den drei HTML-Dateien wird bei jeder Änderung an `assets/` um eins erhöht.
- Die Codes geben die Schülerinnen und Schüler in IServ ab. Es gibt eine Aufgabe für beide Klassen („BFS-HW · Lernstand · Code abgeben“). Ihre Links stehen in `assets/config.js` (`iserv`, `iservTitel`, `iservLehrkraft`). Am Ende des Bogens führt der Knopf „Zu IServ“ dorthin, im Fenster „Codes einlesen“ der Lehrkraft-Seite der Knopf „Abgaben in IServ öffnen“.
- Beim Einlesen dürfen mehrere Codes ohne Leerzeichen aneinanderhängen. Text davor oder dahinter stört nicht.
- Die Erkennung von Namenslisten (eingefügter Text, CSV, JSON) steht in `assets/namen.js`.
- Fremde Bausteine und ihre Lizenzen: `assets/vendor/LIZENZEN.txt`.
