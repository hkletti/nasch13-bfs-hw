/* Lernentwicklungsgespräch BF · Inhalte
   Quelle: Satz „Lernentwicklungsgespräch BF“ (Kletti und Schlüter 2026):
   Bogen „Mein Lernstand“, Einschätzungsbogen der Lehrkraft, Blatt „Meine Lernziele“,
   Ablaufplan „Unser Gespräch“, 25 Gesprächskarten.
   Die Beispiele („b“) sind Ausfüllhilfen und können hier geändert werden. */
(function () {
  "use strict";
  var LEG = (window.LEG = window.LEG || {});

  LEG.VERSION = "1.0";

  /* Die vier Stufen, Wortlaut wie auf dem Papierbogen */
  LEG.STUFEN = [
    { w: 1, lang: "Das möchte ich noch üben.", kurz: "noch üben", z1: "möchte ich", z2: "noch üben" },
    { w: 2, lang: "Das kann ich schon etwas.", kurz: "schon etwas", z1: "kann ich", z2: "schon etwas" },
    { w: 3, lang: "Das gelingt mir meistens.", kurz: "meistens", z1: "gelingt mir", z2: "meistens" },
    { w: 4, lang: "Das kann ich sicher.", kurz: "sicher", z1: "kann ich", z2: "sicher" }
  ];

  /* 8 Bereiche, 24 Aussagen. t = Aussage (Wortlaut Papierbogen), b = Beispiel als Ausfüllhilfe */
  LEG.BEREICHE = [
    { nr: 1, titel: "Selbstständig erarbeiten", aussagen: [
      { t: "Ich fange ohne Aufforderung mit der Arbeit an.",
        b: "Die Stunde beginnt. Du holst dein Material und legst los, ohne dass es dir jemand sagt." },
      { t: "Ich finde Informationen selbst (Material, Buch, Internet).",
        b: "Du weißt etwas nicht. Du schaust zuerst im Buch oder im Arbeitsblatt nach, bevor du fragst." },
      { t: "Ich weiß, was ich als Nächstes tun muss.",
        b: "Eine Aufgabe ist fertig. Du weißt ohne Nachfragen, womit es weitergeht." }
    ] },
    { nr: 2, titel: "Lesen und verstehen", aussagen: [
      { t: "Ich lese Aufgaben genau und weiß, was ich tun soll.",
        b: "Du liest die Aufgabe bis zum Ende und machst genau das, was verlangt ist." },
      { t: "Ich finde wichtige Informationen in einem Text.",
        b: "In einem Rezept oder Fachtext findest du schnell die Stelle, die du brauchst." },
      { t: "Ich kann einen Text mit eigenen Worten wiedergeben.",
        b: "Du liest einen Abschnitt und erklärst danach jemandem, worum es geht." }
    ] },
    { nr: 3, titel: "Kommunikation und Sprechfähigkeit", aussagen: [
      { t: "Ich höre anderen zu und lasse sie ausreden.",
        b: "Jemand erklärt etwas. Du unterbrichst nicht und weißt danach, was gesagt wurde." },
      { t: "Ich kann etwas verständlich erklären.",
        b: "Du zeigst jemandem einen Arbeitsschritt so, dass die Person ihn nachmachen kann." },
      { t: "Ich traue mich, vor der Klasse und vor Gästen zu sprechen.",
        b: "Du stellst ein Ergebnis vor oder sprichst mit Kundinnen und Kunden der nachhaltigen Schülerfirma." }
    ] },
    { nr: 4, titel: "Regeln und Teamarbeit", aussagen: [
      { t: "Ich halte Absprachen in der Gruppe ein, auch ohne Lehrkraft.",
        b: "Ihr habt die Aufgaben verteilt. Du machst deinen Teil, auch wenn keine Lehrkraft daneben steht." },
      { t: "Ich übernehme eine Aufgabe in der Gruppe und erledige sie.",
        b: "Du sagst „Das mache ich“ und bringst die Aufgabe zu Ende." },
      { t: "Ich gehe respektvoll mit anderen um.",
        b: "Du bleibst freundlich, auch wenn du anderer Meinung bist oder genervt bist." }
    ] },
    { nr: 5, titel: "Digital arbeiten", aussagen: [
      { t: "Ich lade Ergebnisse in IServ/Teams hoch und finde sie wieder.",
        b: "Du gibst eine Aufgabe in IServ ab und findest die Datei später ohne Hilfe wieder." },
      { t: "Ich kann Inhalte in einer Präsentation darstellen.",
        b: "Du baust einige Folien mit Überschrift, Bild und kurzen Stichpunkten." },
      { t: "Ich nutze verlässliche Quellen aus dem Internet.",
        b: "Du prüfst, von wem eine Seite ist, und nimmst nicht einfach den ersten Treffer." }
    ] },
    { nr: 6, titel: "Fachwissen anwenden", aussagen: [
      { t: "Ich kann Fachinhalte mit Fachbegriffen erklären.",
        b: "Du erklärst zum Beispiel Hygieneregeln und benutzt dabei die richtigen Fachwörter." },
      { t: "Ich übertrage Gelerntes auf neue Aufgaben.",
        b: "Was du in der Theorie gelernt hast, wendest du in der Küche oder in der nachhaltigen Schülerfirma an." }
    ] },
    { nr: 7, titel: "Verantwortung übernehmen", aussagen: [
      { t: "Ich habe meine Materialien dabei.",
        b: "Stifte, Mappe, Buch und Arbeitskleidung hast du dabei, wenn du sie brauchst." },
      { t: "Ich gebe Aufgaben vollständig und pünktlich ab.",
        b: "Die Abgabe ist am Freitag. Deine Aufgabe ist am Freitag komplett da." },
      { t: "Ich stehe zu Fehlern und kümmere mich um eine Lösung.",
        b: "Dir ist etwas misslungen. Du sagst es und überlegst, wie du es in Ordnung bringst." },
      { t: "Ich gehe voran und nehme auch schwierige Aufgaben an.",
        b: "Niemand meldet sich für eine schwere Aufgabe. Du probierst es." }
    ] },
    { nr: 8, titel: "Disziplin", aussagen: [
      { t: "Ich komme pünktlich zum Unterricht.",
        b: "Wenn die Stunde beginnt, sitzt du an deinem Platz." },
      { t: "Ich arbeite konzentriert, auch wenn ich keine Lust habe.",
        b: "Die Aufgabe ist langweilig. Du bleibst trotzdem dran, bis sie fertig ist." },
      { t: "Ich lasse mich nicht ablenken (z. B. Handy, Gespräche).",
        b: "Dein Handy bleibt in der Tasche. Du arbeitest weiter, auch wenn andere reden." }
    ] }
  ];

  /* Flache Liste der 24 Aussagen mit Index 0–23 */
  LEG.AUSSAGEN = [];
  LEG.BEREICHE.forEach(function (ber, bi) {
    ber.von = LEG.AUSSAGEN.length;
    ber.aussagen.forEach(function (a) {
      LEG.AUSSAGEN.push({ i: LEG.AUSSAGEN.length, bereich: bi, t: a.t, b: a.b });
    });
    ber.bis = LEG.AUSSAGEN.length; // exklusiv
  });
  LEG.N = LEG.AUSSAGEN.length; // 24

  /* Ablaufplan „Unser Gespräch“: fünf Schritte in drei Ebenen */
  LEG.SCHRITTE = [
    { nr: 1, titel: "Ankommen", ebene: 1, ebeneTitel: "Klären", min: 3,
      sus: "Wir kommen an. Du ziehst zwei Karten und wählst eine.",
      tipp: ["Begrüßen, Getränk anbieten.",
             "Ablauf und Kartenregel erklären: zwei Karten ziehen, eine wählen.",
             "Fragen, was die Person heute besprechen möchte."] },
    { nr: 2, titel: "Meine Selbsteinschätzung", ebene: 2, ebeneTitel: "Wo stehe ich?", min: 5,
      sus: "Du stellst deinen Bogen vor: zwei Stärken und zwei Ziele. Nenne zu je einem ein Beispiel.",
      tipp: ["Zuhören und nach Beispielen fragen.",
             "Die Person nennt ihre zwei Stärken und zwei Ziele und begründet je eines an einem Beispiel.",
             "Noch nicht bewerten. Der Vergleich kommt im nächsten Schritt."] },
    { nr: 3, titel: "Vergleich", ebene: 2, ebeneTitel: "Wo stehe ich?", min: 6,
      sus: "Wir legen beide Einschätzungen nebeneinander. Was sehen wir gleich? Was sehen wir anders?",
      tipp: ["Mit dem beginnen, was wir gleich sehen.",
             "Dann die Stellen, an denen sich die Person strenger einschätzt.",
             "Nur zwei bis drei Abweichungen ansprechen, nicht alle 24 Aussagen.",
             "Nach Ausnahmen und Skalen fragen: Wann hat es schon gut geklappt?"] },
    { nr: 4, titel: "Meine Lernziele", ebene: 3, ebeneTitel: "Was ist möglich?", min: 6,
      sus: "Du hältst höchstens zwei Ziele fest. Zu jedem Ziel gehört ein erster kleiner Schritt.",
      tipp: ["Beim Formulieren unterstützen, Hilfe anbieten.",
             "Höchstens zwei Ziele. Ein Ziel reicht auch.",
             "Zu jedem Ziel: erster kleiner Schritt, eine Hilfe und die Sicherheit von 1 bis 10.",
             "Klein und konkret: Was kann die Person schon morgen tun?"] },
    { nr: 5, titel: "Abschluss", ebene: 3, ebeneTitel: "Was ist möglich?", min: 2,
      sus: "Du sagst, was du mitnimmst. Wir vereinbaren den Termin für die Rückschau.",
      tipp: ["Termin der Rückschau vereinbaren.",
             "Die Person fasst zusammen, was sie mitnimmt, und sagt, was hilfreich war.",
             "Danken. Beide unterschreiben."] }
  ];

  /* 25 Gesprächskarten, sortiert nach den fünf Schritten.
     bereich = Nummer des Bereichs (1–8) bei den Bereichskarten, skala = Karte mit Skala 1–10 */
  LEG.KARTEN = [
    { id: 1, schritt: 1, kat: "Klären", frage: "Was soll heute rauskommen, damit sich das Gespräch für dich lohnt?" },
    { id: 2, schritt: 1, kat: "Klären", frage: "Was möchtest du heute auf jeden Fall ansprechen?" },
    { id: 3, schritt: 1, kat: "Klären", frage: "Was hat in den letzten Wochen gut geklappt?" },

    { id: 4, schritt: 2, kat: "Bereich 1", bereich: 1, frage: "Wie gehst du vor, wenn du etwas allein herausfinden musst?" },
    { id: 5, schritt: 2, kat: "Bereich 2", bereich: 2, frage: "Woran merkst du, dass du einen Text wirklich verstanden hast?" },
    { id: 6, schritt: 2, kat: "Bereich 3", bereich: 3, frage: "Wann hast du zuletzt etwas gut erklärt oder vorgetragen?" },
    { id: 7, schritt: 2, kat: "Bereich 4", bereich: 4, frage: "Wie gut klappen Absprachen in deiner Gruppe, wenn ich nicht dabei bin?" },
    { id: 8, schritt: 2, kat: "Bereich 5", bereich: 5, frage: "Was hast du zuletzt digital gemacht, worauf du stolz bist?" },
    { id: 9, schritt: 2, kat: "Bereich 6", bereich: 6, frage: "Was aus dem Fach könntest du jemandem erklären?" },
    { id: 10, schritt: 2, kat: "Bereich 7", bereich: 7, frage: "Wofür übernimmst du gerade Verantwortung? Woran sieht man das?" },
    { id: 11, schritt: 2, kat: "Bereich 8", bereich: 8, frage: "Was hilft dir, dranzubleiben, auch wenn du keine Lust hast?" },
    { id: 12, schritt: 2, kat: "Stärken", frage: "Wie hast du es geschafft, auch in stressigen Wochen dranzubleiben?" },

    { id: 13, schritt: 3, kat: "Skala", skala: true, frage: "Wie zufrieden bist du gerade mit deiner Arbeit? 1 = gar nicht, 10 = voll." },
    { id: 14, schritt: 3, kat: "Skala", skala: true, frage: "Warum stehst du bei dieser Zahl und nicht weiter unten?" },
    { id: 15, schritt: 3, kat: "Skala", skala: true, frage: "Warum stehst du bei dieser Zahl und nicht weiter oben?" },
    { id: 16, schritt: 3, kat: "Ausnahme", frage: "Wann hat es schon mal richtig gut geklappt? Was war da anders?" },
    { id: 17, schritt: 3, kat: "Blick von außen", frage: "Was würde jemand aus deiner Gruppe über deine Mitarbeit sagen?" },

    { id: 18, schritt: 4, kat: "Wunderfrage", frage: "Stell dir vor, in vier Wochen läuft es richtig gut. Woran merkst du es zuerst?" },
    { id: 19, schritt: 4, kat: "Skala", skala: true, frage: "Was wäre bei einem Punkt mehr anders? Was würdest du dann tun?" },
    { id: 20, schritt: 4, kat: "Ziel", frage: "Welche zwei Ziele nimmst du dir bis zum nächsten Gespräch vor?" },
    { id: 21, schritt: 4, kat: "Ziel", frage: "Was ist dein erster kleiner Schritt? Was kannst du schon morgen tun?" },
    { id: 22, schritt: 4, kat: "Ziel", frage: "Woran merkst du, dass du es geschafft hast?" },
    { id: 23, schritt: 4, kat: "Ziel", frage: "Was brauchst du von mir?" },

    { id: 24, schritt: 5, kat: "Abschluss", frage: "Was nimmst du aus dem Gespräch mit?" },
    { id: 25, schritt: 5, kat: "Abschluss", frage: "Was war heute hilfreich, was weniger?" }
  ];

  LEG.ebeneText = function (schrittNr) {
    var s = LEG.SCHRITTE[schrittNr - 1];
    return "Ebene " + s.ebene + " · " + s.ebeneTitel;
  };

  /* Satzanfänge als Schreibhilfe */
  LEG.STARTER_ANLIEGEN = [
    "Ich möchte besprechen, wie ich ",
    "Mir fällt gerade schwer, ",
    "Ich bin stolz darauf, dass ",
    "Ich wünsche mir, dass "
  ];
  LEG.STARTER_ZIEL = ["Ich will ", "Ich schaffe es, ", "Ich übe, "];
  LEG.STARTER_SCHRITT = ["Morgen ", "In der nächsten Stunde ", "Diese Woche "];
  LEG.STARTER_HILFE = ["Dabei hilft mir ", "Ich frage ", "Ich brauche "];
})();
