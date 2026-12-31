# Lern-App (Englisch, Mathe, Klavier)

Lern-App für Kinder der 1. bis 3. Klasse, auf iPad und Handy:

- **Englisch:** Wörter und Sätze in 7 Levels mit Bildern, Sprachausgabe (auch langsam 🐢), Hör-Quiz, Memory,
  Satz bauen, Sprechübungen (Erkennung auf dem Gerät, «Hör dich selbst», Rückmeldung pro Wort), Gespräche mit
  freien Antworten und Bildergeschichten.
- **Mathe:** 1. bis 3. Klasse – Zählen, Plus und Minus bis 1000, Einmaleins, Teilen, Geld, Uhr, Längen,
  Zahlenstrahl, Formen, Sachaufgaben; Üben mit Hilfe, Tests, Blitzrechnen und «Rechne auf Englisch».
- **Klavier:** Tastatur auf dem Bildschirm mit echtem Klavierklang – Tasten finden, Noten lesen, Rhythmus,
  Gehör, Akkorde und Lieder. Lektionen, Übungen und Lieder bilden einen durchgehenden Weg;
  jede Melodie führt in Stufen zum Spielen mit beiden Händen (rechts, links, zusammen, mit Band).
  Alles geht auch auf dem echten E-Piano (Yamaha P-145BT): die App hört über das Mikrofon zu. Dazu Stücke mit beiden
  Händen, ein Kurs für Erwachsene mit eigenem Fortschritt (tägliches Training, Blattspiel, Akkorde, Begleiten mit Band,
  Improvisieren, Gehör, Technik, Takte als Schleife, Verlauf über Wochen und Monate) und ein Spickzettel zu den Funktionen des Klaviers.

«Heute üben» wiederholt aus allen Fächern, was fällig ist. Sterne gibt es überall, dafür Sticker im Album.
Der Eltern-Bereich zeigt pro Fach, wo Fehler passieren (beim Einmaleins als farbige Tafel).

Die App lässt sich installieren (Safari: «Teilen» → «Zum Home-Bildschirm») und läuft danach auch ohne Internet.
Reine statische Webseite ohne Build-Schritt; Aufbau siehe `CLAUDE.md`.

Klavierklang: Salamander Grand Piano von Alexander Holm, CC BY 3.0 (`audio/piano/LICENSE.txt`).

## Veröffentlichen mit GitHub Pages

1. Auf GitHub ein neues Repository `englisch-lernen` anlegen.
2. Diese Dateien hochladen (oder mit Git pushen).
3. Im Repository: Settings → Pages → «Deploy from a branch» → Branch `main`, Ordner `/ (root)` → Save.
4. Nach ca. einer Minute ist die App erreichbar unter
   `https://<benutzername>.github.io/englisch-lernen/`

Jeder Push auf `main` aktualisiert die App automatisch. Die Adresse bleibt gleich,
damit bleibt auch der Spielstand auf dem Gerät erhalten.

## Lokal testen

```
node scripts/serve.js
```
und dann http://localhost:8000 öffnen. Die Spracherkennung braucht https oder localhost.

## Hinweise

- Prüfen: `node scripts/check.js` kontrolliert Inhalte und Offline-Dateiliste,
  `node scripts/test.js` testet die Logik, `npx playwright test` klickt die Bedienung durch
  (vorher einmal `npm install` und `npx playwright install chromium`). Alles läuft bei jedem Push als GitHub Action.
- Für Eltern (unten auf der Startseite): Übersicht mit Fortschritt und schwierigen Wörtern,
  Spielstand als Datei oder Code sichern, Sprechen einstellen und testen.
- Spielstand: wird im Browser gespeichert (localStorage, Schlüssel `englisch-lernen-v1`).
  Den Schlüssel nicht ändern, sonst beginnt der Spielstand bei null.
- Sprechübungen: Die Aufnahme wird direkt auf dem Gerät erkannt (Whisper, Transformers.js).
  Beim ersten Mal wird das Modell (ca. 41 MB) von huggingface.co geladen, danach klappt es offline.
  Im Eltern-Bereich lässt sich stattdessen der Eltern-Check wählen.
