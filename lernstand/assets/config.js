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
  /* Optional: IServ-Aufgabe je Klasse, in der die Schülerinnen und Schüler ihren Code abgeben */
  iserv: {}
};
