# Hinweise für Claude Code

- Projekt: Lern-App für ein Kind (1. bis 3. Klasse) mit drei Fächern: Englisch, Mathe, Klavier (auf dem Bildschirm oder auf dem
  echten E-Piano Yamaha P-145BT; Klavier hat auch einen Kurs für Erwachsene).
  Bedienung auf Deutsch, Englisch-Inhalte auf Englisch. Läuft auf iPad und Handy. Repository und Adresse heissen weiterhin `englisch-lernen`.
- Schweizer Schreibweise: «ss» statt «ß», Schweizer Wörter (Glace, Velo, Kappe).
- Keine Frameworks, kein Build-Schritt. Reines HTML/CSS/JavaScript, damit GitHub Pages die Dateien direkt ausliefert.
- Dateien (Reihenfolge in index.html wichtig; js/main.js startet die App als letzte Datei):
  - Inhalte: `js/data.js` (Englisch, Sticker), `js/data-math.js` (Mathe-Klassen und Themen), `js/data-piano.js` (Klavier-Übungen, Lieder mit beiden Händen, Rhythmen, Akkorde),
    `js/data-course.js` (Stücke, der Weg für Kinder `KID_PATH` und Erwachsene `COURSE`, Akkordfolgen, Training, Spickzettel P-145BT), `js/data-lessons.js` (geführte Klavier-Lektionen)
  - Reine Logik ohne Anzeige, geprüft von `scripts/test.js`: `js/logic.js` (Spielstand, Wiederholung, Sprachvergleich, Auswertung, «Heute üben»),
    `js/mathgen.js` (Mathe-Aufgaben erzeugen und prüfen, englische Zahlwörter), `js/pianologic.js` (Noten, Notenlinien, Lieder, Rhythmus- und Lied-Bewertung),
    `js/pitch.js` (Tonerkennung, MIDI-Nachrichten)
  - Anzeige: `js/app.js` (Grundgerüst, Englisch, Tests, Sprechen, Eltern-Bereich), `js/math.js`, `js/piano-live.js` (echtes Klavier verbinden), `js/piano.js`, `js/band.js` (Begleitband), `js/piano-course.js` (Stücke, Startseite für Erwachsene), `js/piano-grown.js` (Übungen für Erwachsene), `js/piano-lesson.js` (Lektionen)
  - Fächer melden sich in `js/app.js` an: `SUBJECTS` (Kachel mit `color`/`shade`, `pages` für Farbwelt und `body.dataset.subject`,
    `resume`/`resumeName` für «Weiter:» auf der Startseite), `ROUTES` (Seiten), `PRACTICE_SOURCES` («Heute üben»),
    `PARENT_TABS` (Reiter im Eltern-Bereich), `CLEANUP` (beim Seitenwechsel), `EXTRA_END` (Hinweise auf dem Ergebnis-Bildschirm).
- Inhalte:
  - Levels: `LEVELS=[{n, icon, name, sub}]` (zurzeit 1–7), jedes Thema, jede Geschichte und jedes Gespräch hat `level`
  - Wort-Thema: `{id, level, kind:'words', name, icon, color, items:[W(en, de, emoji)]}` (Farben: `c`, Zahlen: `n`, kurzer Text wie «Mo»: `t`)
  - Satz-Thema: `{id, level, kind:'sentences', ..., items:[S(en, de, emoji)]}`
  - Bestehende `id`s und `en`-Texte nicht ändern: daran hängt der Spielstand.
  - Jedes Thema braucht mindestens 6 Einträge (Memory) und Bilder, die sich im Quiz klar unterscheiden.
- Geschichten: `STORIES` in `js/data.js` (`P(en, de, emoji)` pro Seite, `Q(frage, deutsch, antworten, a)`; Antworten werden gemischt).
  Ergebnis wie ein Test unter `tests['story:id']`. `scripts/check.js` prüft Aufbau und Antworten.
- Gespräche: `DIALOGS` in `js/data.js` (`T_(say, de, answers, example, hint)`). Antworten sind Muster mit Platzhaltern
  `{name} {number} {color} {animal} {food} {weather} {any}` (`dialogMatch`/`fillSlots` in js/logic.js); was das Kind sagt,
  kann die Figur später verwenden. Jede `example` muss zu ihren `answers` passen (prüft `scripts/test.js`).
  Zwei Stufen: «Mit Hilfe» (`tests['dialog:id']`) und «Profi» (`tests['dialogpro:id']`, Beispiel und Übersetzung erst nach dem ersten Fehlversuch).
- Sticker-Album: `STICKER_PACKS` und `LEVEL_STICKERS` in `js/data.js`; Emojis nicht ändern (daran hängt der Spielstand).
  Preise steigen pro Pack (10 bis 80 Sterne); Packs mit `need` öffnen sich erst nach bestandenem Test dieses Levels (`packOpen`).
  Jedes Level braucht einen Spezial-Sticker in `LEVEL_STICKERS` (prüft `scripts/test.js`).
- Platzhalter in Gesprächen: `{name} {number} {color} {animal} {food} {weather} {body} {country} {any}`.
- Spielstand-Schlüssel `englisch-lernen-v1` in localStorage nicht ändern. Bei Änderungen am Datenformat eine Übernahme der alten Daten in `normalize()` (js/logic.js) einbauen; das nutzt auch «Wiederherstellen».
  - Inhalt: `stars`, `known` (gelernt pro Thema), `srs` (`'themaId|en'` → `{l: Stufe 0–5, d: fällig am JJJJ-MM-TT, w: Anzahl Fehler}`),
    `streak` (`{n, last}`), `bonus` (Datum der letzten Extra-Sterne), `tests` (`'theme:id'`/`'level:n'` → `{best, last, date}`),
    `stickers` (freigeschaltete Emojis), `earned` (alle je verdienten Sterne; `stars` ist der Rest nach Sticker-Käufen),
    `speak` (`{n, ok}`: Sprechversuche und davon erkannt),
    `log` (letzte 500 Antworten `{d, t, e, k, ok, a}` für die Fehler-Auswertung: Übungsart k, gewählte/gehörte Antwort a;
    t mit `math:`/`piano:`/`song:` gehört zu Mathe bzw. Klavier, siehe `subjectOf`), `prefs` (Einstellungen wie Klavier-Aufnahme und Tempo),
    `days` (Übungstage, letzte 14, für den Wochenweg `weekPath`; alte Stände aus der Serie), `resume` (pro Fach zuletzt geöffnete Seite), `hist` (Verlauf am Klavier).
- Zeitverzögertes in einer Seite immer über `later()` (js/app.js), nie `setTimeout`: `go()` räumt es weg, sonst zeichnet sich die alte Übung
  über die neue Seite. Auf den Klavierklang warten: `whenPiano()`. In Tests `testRunning` setzen, dann fragt «Zurück» nach («Aufhören?»).
- Spielstand sicher: Kopie des letzten lesbaren Stands unter `<Schlüssel>-kopie`, ein unlesbarer bleibt unter `-kaputt` (`loadData`); scheitert das Speichern, kommt `#savewarn`;
  zwei Fenster: `syncData` übernimmt den zuletzt gespeicherten Stand. Immer über `save()` speichern.
- Wiederholung steigt höchstens eine Stufe pro Tag (`srs[…].u` = Tag des letzten Aufstiegs, `review`).
- Sicherung: Erinnerung auf der Startseite (`saveHTML`, nächstes Datum in `prefs.saveAsk`); `parents:backup` öffnet den Abschnitt.
- Vorlesen: aufgenommene Stimmen, `audio/stimme/en.bin` (Emma) und `de.bin` (Pia, Klavier-Lektionen), Verzeichnis `js/data-voice.js` (erzeugt, nicht von Hand
  ändern), Abspielen in `js/voice.js` (`playVoice`, `stopVoice`; nie direkt `speechSynthesis`). Die Stimme des Geräts liest nur, was keine Aufnahme hat.
  Neue oder geänderte englische Texte und Kindertexte der Lektionen (`say`, `TUTOR`) brauchen eine Aufnahme: `scripts/check.js` meldet fehlende,
  `scripts/stimmen.py` nimmt sie auf (Anleitung in der Datei; Textliste `scripts/voice-texts.js`, Vorlage für Pia `scripts/stimme/pia-vorlage.wav`).
  Pia: keine englischen Wörter in ihre Texte, sonst rutscht die Betonung; Tonnamen und «Band» stehen dafür in `SAY` lautgetreu.
  Nach jedem Satz wird der Player geleert (`voiceRelease`), sonst bleibt er auf dem iPhone-Sperrbildschirm stehen.
  Namen des Kindes werden gezeigt, aber nicht vorgelesen (`spokenLine`). Über das Mikrofon hört die App weg, solange Pia spricht.
- Ton-Art für Safari nur über `audioType()`; `recordVoice` stellt sie fürs Mikrofon um und danach zurück.
- Kleine Schrift in Fachfarben mit `--grape-t`, `--grass-t`, `--berry-t`, `--tang-t` (Kontrast mindestens 4,5, auch im Dunkelmodus).
- Jede Bewertung mit Übungsart und Antwort aufrufen: `grade(tid, en, ok, kind, antwort)`; Geschichten/Gespräche über `logAnswer`.
  Auswertung in `errorStats`/`lastMistake` (js/logic.js), Anzeige in `overviewHTML()`; «Gezielt üben» ist `practice:hard`.
- Mathe: Themen in `MATH_TOPICS` (id, level = Klasse), Erzeuger in `MATH_GEN` (js/mathgen.js). Aufgaben mit Schlüssel (Plus/Minus bis 20,
  Einmaleins, Teilen, Verdoppeln) kommen in die Wiederholung als `srs['math:<Schlüssel>']`, Einmaleins symmetrisch (`mul|3x7`).
  Aufgabenlisten immer über `mathList` (verschieden = Text und Lösung zusammen, bei Uhr, Geld, Formen ist der Text immer gleich).
  Formen: Üben (2 Versuche, 💡 Hilfe), Test (`tests['math:<id>']`), Klassen-Test (`tests['mathlevel:n']`, Sticker), Blitzrechnen (`tests['blitz:n']`), Rechne auf Englisch.
  Eltern-Reiter zeigt die Einmaleins-Tafel. `scripts/test.js` prüft 300 Aufgaben pro Thema auf richtige Lösung und Zahlenraum.
- Klavier: Bildschirm-Tastatur (`attachKeyboard`, mehrere Finger), Klang aus `audio/piano/` (Salamander Grand Piano, CC BY 3.0, Quelle in LICENSE.txt),
  Töne dazwischen per Tonhöhe der Nachbaraufnahme. Noten als MIDI-Zahlen, Anzeige deutsch (C D E F G A H, B = Bb).
  Lieder in `SONGS` («C4:1 D4:2 R:1», Schläge), nur gemeinfreie Melodien; keine Weihnachtslieder (auf Wunsch entfernt; der alte Sticker `XMAS_STICKER` bleibt,
  wo er schon verdient ist). Fünf Lieder mit beiden Händen → `PIANO_STICKER`.
  `ch` = Akkorde pro Takt, daraus baut `lied(…, Muster)` die linke Hand (`lhPart`: grund, quint, puls, wechsel, oom, brech) und die einfache Fassung `e`.
  Modi mit der rechten Hand allein: Leuchttasten, Noten (beide warten), Im Takt (fallende Noten, `scoreSong`); Ergebnis `tests['song:<id>:<modus>']`.
- Ein Bestand für alle Melodien: `MELODIES` (Lieder + Stücke, `PC(id)`), eine Seite `ppiece:<id>:<Ziel>` (`psong:<id>` zeigt dieselbe). Aufbau in Stufen `wayOf`:
  r, l, e (zusammen, links nur Grundtöne), b, mb (mit Band); Schritte aus `buildWay`, gespielt über `pieceWay` → `runSteps` (wie Lektionen),
  Ergebnis `tests['piece:<id>:<Stufe>']`, geschafft ab `WAY_OK` %. Kindertexte dazu (`WAY_KID`) sind aufgenommene Sätze.
- Der Weg: `KID_PATH`/`COURSE` mischen `lesson:`, `act:`, `info:` und `tune:<id>:<r|l|b>`. Jede Lektion genau einmal und in der Reihenfolge von `LESSONS`,
  jede Melodie bis `:b` (prüft `scripts/test.js`); `side:true` läuft nebenher. Nächster Schritt: `pathNext`, Anzeige `pathHTML`, Knopf am Schluss `nextBtn`.
  Neue Melodien zuerst Ton für Ton mit einer Quelle vergleichen und in `scripts/melodien.js` eintragen (Test vergleicht; eigene Übungen stehen dort in `own`).
  Neue Melodien immer in den Weg einordnen. Alte Ergebnisse (`ode2` usw.) übernimmt `movePieces` in js/logic.js.
- Lieder auffrischen (`prefresh:<id>`): `tunesDue` (js/pianologic.js) schlägt geschaffte Lieder wieder vor, Wiederholung in `srs['tune|<id>']`; Kachel auf der Klavier-Startseite und am Ende von «Heute üben».
- Lange Töne: `L.onUp` in js/pitch.js hört das Loslassen (Grenzen `UP`; meldet lieber nichts als etwas Falsches), `holdStats` zählt ab 2 Schlägen, `holdHTML` zeigt es nach «Im Takt» als Hinweis ohne Einfluss auf Punkte.
  Übers Mikrofon ist `onUp` der Tastatur nur geschätzt (feste 0,5 s), darum dort nur `LIVE.ear.onUp` benutzen.
- Übungen in kleinen Schritten: «Tasten kennenlernen» (`plearn`, Taste leuchtet mit Merkhilfe `KEY_TIPS`, dann Frage ohne Leuchten),
  «Noten benennen» (`pname`, Note → Name, `NOTE_TIPS`, Wiederholung `piano:name|<midi>`), dann «Note → Taste» (`pread`).
  Übungen beginnen mit wenigen Tönen (C D E) und nehmen weitere dazu. «Anhören» wird während des Lieds zu «Stopp».
  Zeit immer über `pnow()`/`ctxAt()` (die Bedienungs-Tests ersetzen `pnow`, weil die Audio-Uhr in Playwright stillsteht).
  Klavierseiten nutzen die volle Breite (`pianoPage`), die Tastatur steht unten; passt ein Lied nicht, kommt der Hinweis «Gerät drehen» (`rotateStep`).
  Ändert sich die Fenstergrösse, bleibt der Fortschritt (`onPianoResize`): neu gezeichnet wird nur vor dem ersten Antippen.
- Hand und Finger: jeder Ton in `SONGS` und `PIECES` hat einen Fingersatz («C4/1:2», 1 = Daumen; bei gleichem Ton danach weglassen, er gilt weiter).
  `scripts/test.js` prüft, dass er da und spielbar ist (`playable`). Anzeige: `kb.finger(Ton, Finger, 'r'|'l')` auf der Taste, `handLine`/`handHTML` als Text,
  `fingerGuide` als Bild; rechts blau und rund (`--hr`), links orange und eckig (`--hl`). Ohne eigene Angabe gilt `fiveFinger`/`handOf` (js/pianologic.js).
  Beim Notenlesen erscheint der Finger erst nach der Antwort oder nach zwei Fehlern, sonst verrät er die Taste. «Tasten finden» bleibt ohne.
- «Im Takt»: in den fallenden Noten (`.fnote`) nur Text, keine Elemente; sonst gestaltet der Browser jede Note in jedem Bild neu (Bildrate halbiert).
- Echtes Klavier (`js/piano-live.js`): Safari kann kein Web-MIDI, und Bluetooth überträgt beim P-145BT nur Ton zum Klavier. Darum hört die App
  über das Mikrofon zu (oder über den USB-Ton des Klaviers); MIDI, wo es der Browser kann. Jede Tastatur (`attachKeyboard`) bekommt die Töne über
  `LIVE.kb` und verhält sich wie beim Tippen, nur ohne Klang aus der App. Neue Übungen sollen `kb.expect([Töne])` setzen: Akkorde werden nur
  gegen erwartete Töne geprüft.
  - Alles, was die App selbst spielt, muss über `playNote`/`click` laufen (`liveSound` schaltet das Zuhören so lange stumm).
  - Mikrofon ohne Sprachfilter (echoCancellation usw. aus), nur auf Klavier-Seiten offen (`ON_GO`), Ton über `js/ear-worklet.js`:
    mit ScriptProcessor gingen Stücke verloren und ergaben Fehltöne.
  - In «Heute üben» hört die App nur während der Klavier-Aufgabe zu (`livePractice`/`livePracticeEnd`).
  - Einstellungen pro Gerät in `englisch-lernen-klavier` (`who`, `input`, `dev`).
- Tonerkennung (`js/pitch.js`): ein Anschlag zählt nur, wenn er wie ein Klavier klingt (`pianoLike`: genau auf dem Halbton, stehende Tonhöhe,
  Zuwachs auf den Obertönen). Grenzen in `acceptOne` (einzelner Ton) und `accept` (Akkord): nachsichtig für den erwarteten Ton, streng für falsche.
  Die Tonhöhe bestimmt `fitTone`: alter und neuer Ton werden gemeinsam angepasst. Nie aus dem abgezogenen Spektrum messen, das verschiebt gebundene
  Nachbartöne um bis zu 50 Cent. Unklares hört `single` mit doppelt langem Fenster nochmals an. Die Stimmung des Klaviers lernt `learn` (höchstens ±28 Cent).
  Akkorde: Töne, die aus dem Griff davor noch klingen und nochmals angeschlagen werden, ergänzt `heldNotes` (nur wenn schon als angeschlagen gehört). Änderungen immer mit Sprache, Tastenklopfen
  und Band im Hintergrund messen, nicht nur mit sauberen Tönen (Tests «Reden und Tastenklopfen»).
  Ein USB-Klavier nimmt die App von selbst statt des eingebauten Mikrofons (`usbDevice`), ausser in `liveOpts.dev` steht eine eigene Wahl.
- Begleitband (`js/band.js`, Muster `harmonize`/`bandEvents` in js/pianologic.js): einzige Ausnahme von `playNote`/`click`, die App hört dabei weiter zu.
  Darum mit Mikrofon oder USB-Ton nur Schlagzeug und tiefer Sinus-Bass, und `LIVE.ear.low` blendet den Bass beim Zuhören aus.
  Band für Lieder immer, für Stücke mit `style` (`pband`, Ergebnis `tests['piece:<id>:m<r|b>']`). «Dein Auftritt» spielt `lastTake` mit voller Band.
- Lektionen: `LESSONS.kid`/`LESSONS.grown`, Schritte erklären (`say`+`do`), suchen (`find`), lesen (`read`), Musik (`r`/`l`, `piece`/`song` mit `bars`, `band`).
  Ergebnis `tests['lesson:<id>']`, geschafft ab `LESSON_DONE` %, angefangen in `prefs.lesson`. Weiter geht es durch Spielen, nicht durch Tippen.
  Kindertexte kurz (höchstens 130 Zeichen, werden auf Deutsch vorgelesen). `tests/lesson.spec.js` spielt jede Lektion durch.
- Erwachsene (Umschalter auf der Klavier-Startseite) haben einen eigenen Spielstand `englisch-lernen-v1-erwachsen`; `useProfile` wechselt ihn nur
  auf Klavier-Seiten. Die Sicherung im Eltern-Bereich enthält ihn unter `grown`.
- Übungen für Erwachsene (`js/piano-grown.js`, Logik am Ende von js/pianologic.js): `PIANO_ACTS` mit `level:0` (beim Kind unsichtbar), `levels` = Stufen,
  Ergebnis `tests['piano:<id>:<Stufe>']`. «Dein Training heute»: `TRAINING` (Reihenfolge = Schwierigkeit), Auswahl `dailyPlan`, abgehakt über `tests[…].date`.
  Vom Blatt (`sightPiece`) und Begleiten (`JAMS`, `jamPiece`, `tests['piano:jam:<Tonart>-<Folge>-<Begleitung>']`) erzeugen Noten, gespielt über `scoreRun`/`songBeat`.
  Akkordsymbole international (B♭, Bm), Namen deutsch (B-Dur, h-Moll): `chordSym`/`chordDe`/`chordTones`. Improvisieren (`:solo`) ohne Bewertung.
  Titel und Knöpfe über `plain()` (für Erwachsene ohne Emoji), Lob über `bravo()`; ruhige Farben und Systemschrift unter `body.grown` am Ende von css/style.css.
- Takte als Schleife (`ploop:<id>:<Hand>-<Takt>-<Anzahl>`, `pieceLoop`): `scoreRun` mit `keep`/`round`, nächstes Tempo `loopNext`, bestes Tempo in `prefs.loop`.
  Nach einem Stück mit Fehlern zeigt der Schluss die schwierigste Stelle (`lastRun.hard`).
- Verlauf (`pstats`): `data.hist` pro Tag, nur beim Spielstand der Erwachsenen: Zeit über `playTick` (jeder Anschlag), Ergebnisse über `EXTRA_END`, Auswertung `histRange`.
  Stücke mit `tech:true` zeigen am Schluss die Gleichmässigkeit (`evenPct`).
- Stücke: `PIECES` (`r`/`l` mit Akkorden «C4+E4» und Fingersatz «/135», `up` Auftakt, `kid:true` auch für Kinder), beide Hände müssen gleich lang
  sein (prüft `scripts/test.js`). Ergebnis `tests['piece:<id>:<r|l|b>']`, Tempo in `prefs.flow`.
  Funktionen im Spickzettel nur nach der Yamaha-Anleitung.
- Tests: pro Thema 10, pro Level 12 Aufgaben (hören → Bild, Bild → Wort, Deutsch → Englisch, Satz bauen, selbst sagen), ein Versuch pro Aufgabe (sagen: zwei).
  «Sag es auf Englisch» (`sayStep`) nur, wenn die App zuhören kann (`canSpeak()`); auch in «Heute üben» für Einträge ab Stufe 2.
- «Heute üben» mischt alle Fächer (`mixDaily`: Englisch bis 6, Mathe bis 4, Klavier bis 2, Lücken auffüllen). Englisch nur bereits
  gelernte Einträge (`practicePick`), Mathe und Klavier aus der Wiederholung (`pickPrefix`).
  Geht das Mikrofon nicht, zählt die Aufgabe nicht (`onDone(null)`).
  Medaillen ab 50/75/90 %, bestanden ab 75 % (`testResult` in js/logic.js).
- Sprechen: die App hört zu mit Erkennung auf dem Gerät (Whisper über Transformers.js, `ASR_LIB`/`ASR_MODEL` in `js/app.js`), sonst Eltern-Check.
  Einzige externe Quellen: Bibliothek von cdn.jsdelivr.net (feste Version), Modell von huggingface.co; die Aufnahme bleibt auf dem Gerät.
  Geprüft wird das erwartete Wort gegen die ähnlichsten Einträge des Themas (`checkSpoken`), nicht nur die freie Erkennung.
  Safari-Spracherkennung und Tastatur-Diktat wurden bewusst entfernt (auf dem iPad meist Stille bzw. abhängig von der Tastatursprache).
  Mikrofon-Knopf überall über `attachMic()`; ohne Ziel (`target:null`) liefert die Erkennung nur den Text (Gespräche).
  Bei Sätzen zeigt `showWordFb()` pro Wort grün/rot (`wordMatch`). Geschichten haben «Lies vor». Das Modell wird 5 s nach dem Öffnen der Startseite im Hintergrund vorgeladen (`schedulePreload`).
  Die Bedienungs-Tests täuschen `hearLocal` vor: Playwright-Chromium hat auf dem Mac keine Audio-Verarbeitung, echte Aufnahmen nur am Gerät prüfen.
- Schrift «Baloo 2» liegt in `fonts/` (keine weiteren externen Quellen wie Google Fonts einbinden).
- Offline: `sw.js` lädt eigene Dateien zuerst aus dem Netz; kommt die Seite nicht in 2,5 s, startet alles aus dem Zwischenspeicher. Neue Dateien in `FILES` eintragen und bei Änderungen an `sw.js` die Version in `CACHE` erhöhen.
- Bei jeder Veröffentlichung `VERSION` in `js/app.js` erhöhen (unten auf der Startseite sichtbar, so sieht man, ob ein Gerät aktuell ist).
- Tests (laufen alle auch als GitHub Action):
  - `node scripts/check.js`: Inhalte und Offline-Dateiliste
  - `node scripts/test.js`: Logik aus `js/logic.js`
  - `npx playwright test`: Bedienung (`tests/fixes.spec.js` Seite verlassen, Test abbrechen, drehen, Mikrofon-Wechsel, sichern; `tests/safe.spec.js` Spielstand, Auffrischen, Platz; `tests/live.spec.js` echtes Klavier, Kurs, Stücke; `tests/lesson.spec.js` Lektionen, Band, USB-Wahl; `tests/grown.spec.js` Übungen für Erwachsene; `tests/voice.spec.js` aufgenommene Stimmen; `tests/app.spec.js` Englisch und Eltern, `tests/subjects.spec.js` Mathe, Klavier, Fächer zusammen),
    schlägt bei jedem JavaScript-Fehler auf der Seite fehl.
    Einmalig vorher: `npm install` und `npx playwright install chromium`. Pakete nur für Tests, die App selbst braucht keine.
- Lokal ansehen: `node scripts/serve.js` und http://localhost:8000 öffnen.
- Nach Änderungen: alle Tests laufen lassen, dann committen und auf `main` pushen.
