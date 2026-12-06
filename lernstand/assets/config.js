/* Lernentwicklungsgespräch BF · Einstellungen (keine geheimen Daten) */
window.LEG_CONFIG = {
  /* Öffentlicher Schlüssel („offenes Schloss“) der Lehrkraft, Kennung Y4YU-DTJP.
     Damit geht die Schülerseite auch ohne den Zusatz #k=… im Link, für alle Klassen.
     Der Schlüssel ist nicht geheim: Er kann Bögen nur verschließen, nicht öffnen.
     Er gehört zum Lehrkraft-Passwort. Gibt es je ein neues Passwort, muss hier der neue Schlüssel stehen
     (er steht im Schüler-Link der Lehrkraft-Seite hinter k=).
     Leer = der Schlüssel kommt nur über den Schüler-Link (…#k=…) aus der Lehrkraft-Seite. */
  schluessel: "35BKAFIMM2A6HJ3M4J272GPVSRYD4KQEPBOPS4CL6D5IAPCENF5A",
  /* Klassen zur Auswahl auf der Schülerseite */
  klassen: ["BF26HW-1", "BF26HW-2"],
  /* IServ-Aufgabe je Klasse, in der die Schülerinnen und Schüler ihren Code abgeben
     (Knopf „Zu IServ“ am Ende des Bogens). Es gibt EINE Aufgabe für beide Klassen.
     Die Lehrkraft-Seite sortiert die Codes selbst in die richtige Klasse. Leer = kein Knopf. */
  iserv: {
    "BF26HW-1": "https://bbs2wob.de/iserv/exercise/show/11048",
    "BF26HW-2": "https://bbs2wob.de/iserv/exercise/show/11048"
  },
  /* Titel dieser Aufgabe in IServ. Er steht im Text am Ende des Bogens. */
  iservTitel: "BFS-HW · Lernstand · Code abgeben",
  /* Dieselbe Aufgabe in der Ansicht der Lehrkraft (Abgaben ansehen).
     Nur für den Knopf „Abgaben in IServ öffnen“ im Fenster „Codes einlesen“. Leer = kein Knopf. */
  iservLehrkraft: "https://bbs2wob.de/iserv/exercise/manage/exercise/show/11048"
};
