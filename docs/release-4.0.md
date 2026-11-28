# Version 4.0 · Vergleich und Historienkorrektur

Verglichen wurden zwei konkrete, lokal gelesene Repository-Stände:

- Referenz: [KatzesRacingLeague/Website](https://github.com/KatzesRacingLeague/Website/tree/c8a83e743290f035583528e4b8f0f81c2ba5057e),
  main `c8a83e743290f035583528e4b8f0f81c2ba5057e` vom 19.11.2026.
- Ausgangspunkt dieser Veröffentlichung: [JanKlingx/WebseiteTEam](https://github.com/JanKlingx/WebseiteTEam/tree/fbf79e2),
  main `fbf79e2` einschließlich Schokis Umzug auf eine aktive Seite.
- Darauf aufbauend: vollständiger Historienbalken, Version `4.0` in allen
  17 Footern und ein neuer Release-Eintrag vom 28.11.2026 im Changelog.

Die Referenz wurde separat ausgecheckt und nicht verändert. Der Vergleich
berücksichtigt Dateiinhalte, Seitenstrukturen, Daten und Ressourcen. Das
Changelog beschreibt den heutigen Funktionsumfang gegenüber dieser Referenz.

## Unterschiede zur Referenz

| Bereich | Änderung | Nachweis im aktuellen Projekt |
| --- | --- | --- |
| Seitenbestand | 17 statt 15 HTML-Seiten; Adventskalender und F1 Manager neu | `_redirects`, `sitemap.xml`, `pages/weihnachtskalender.html`, `pages/DetailViews/f1-manager.html` |
| Gemeinsames Erscheinungsbild | Lokale Inter-Schrift, einheitliche Abstände und Karten, Liga-Akzente, responsive Darstellung | `css/modern.css`, `css/paddock.css`, `resources/fonts/`, `resources/optimized/` |
| Startseite | Neuer Einstieg, Ligaübersicht, Kennzahlen, Ansprechpartner, neue Teamzuordnung, F1-2026-Logos und zwei kontinuierliche Logo-Bänder | `index.html`, `js/script.js`, `js/modern.js` |
| Navigation | Gemeinsame Tastatur-/Mobilbedienung, eigener LMU-Untermenüöffner, F1 Manager und Advent im Menü, Hilfe ausgeblendet | `js/modern.js`, Navigationsbereiche aller HTML-Seiten |
| Ligenseiten | Überarbeitete Fahrerfelder und Teamzuordnung, skalierende Ergebnisansichten, ergänzte Ergebnisdateien und WDL-Ansprechpartner; Punktetafeln bei LMU/WDL und WDL-Übersicht ausgeblendet | `pages/DetailViews/`, `css/Details/Cockpit.css`, `css/lmu.styles.css`, `resources/pictures/f1leagues/` |
| Historie | Gemeinsame Saison-Tabs mit Detailbereich, Tastatursteuerung und vollständigem horizontalem Verlauf | `js/modern.js`, `css/modern.css`, Freitag/Samstag/Sonntag/WDL |
| F1 Manager | Eigene Seite mit Format, Line-up, sieben Events mit 14 Rennen, Flaggen und Saisonrückblick | `pages/DetailViews/f1-manager.html`, `js/f1-manager.js`, `css/f1-manager.css`, zugehörige Ressourcen |
| Endurance | Offizielle LMU-Special-Event-Daten, gekennzeichnete Wochenendfenster, Kontaktkarten und geplanter Kalenderimport | `js/endurance-events.js`, `data/endurance-events.json`, `scripts/sync_endurance_events.py`, `.github/workflows/sync-endurance-events.yml` |
| Icons | 19 vorhandene Geschichten direkt lesbar statt einer Auswahl über Namensschaltflächen | `pages/icons.html`, `css/modern.css` |
| Regelwerke | Verbesserte Suche mit Trefferstatus, Inhaltsverzeichnisse und überarbeitete Darstellung; ergänzte F1-Postambel | `pages/rules_f1.html`, `pages/rules_lmu.html`, `js/modern.js` |
| RDN | Neue Anordnung der PDF-Ansichten, Downloadverweise und weitere Dokumente | `pages/rdn_f1.html`, `pages/rdn_lmu.html`, `css/rdn.css` |
| Impressum | § 5 DDG, direkter E-Mail-Kontakt sowie überarbeitete Informations- und Datenschutztexte | `pages/impressum.html` |
| Weihnachtsedition | Zentrale Saisonsteuerung, saisonales Logo, Goldakzente, Schnee, Lichter und Winterillustrationen | `js/site-config.js`, `js/christmas.js`, `css/christmas.css`, `resources/illustrations/`, Weihnachtslogo |
| Advent | 24 Fragen, vier Themenwochen, 14 Funde auf aktiven Seiten, Datum/Demo, Inventar, separate Formularziele, manuelle Chiffrenhilfe | `js/advent-*.js`, `data/advent/`, `css/advent-*.css` |
| Bewegung | Offizielle Lenis-React-Integration, Reveal, Stagger, selektive Parallax-Effekte, Ankerfokus und Fortschrittsanzeige | `src/scroll/`, gebaute Scroll-Assets |
| Ressourcen und Metadaten | Lokale Schrift und zentrale Symbole, responsive Bilder, bereinigte Pfade, neue Social-Vorschaubilder und Metadaten | `resources/`, HTML-Köpfe, `sitemap.xml` |
| Entwicklung | Statischer Produktions-Build, npm-Lockfile, Seitenserver, Advent-Exporter, Tests und CI-Prüfungen | `package.json`, `package-lock.json`, `scripts/`, `tests/`, `.github/workflows/site-checks.yml` |

Vor den zusätzlichen Release-Änderungen ergeben sich gegenüber der Referenz
280 neue, 22 inhaltlich geänderte und 12 entfallene versionierte Dateien.
169 neue Dateien davon liegen unter `resources/`. Die zehn früheren
F1-Logo-Duplikate im Repository-Root wurden in den Ressourcenbestand überführt.
Diese Zahlen umfassen Quellen, Tests, Dokumentation und generierte Dateien;
das öffentliche Changelog fasst sie nach Funktion zusammen.

Alle 35 historischen Saison-Datensätze der vier Historien wurden zusätzlich
strukturiert verglichen und sind mit der Referenz identisch. Die neue Historie
verändert ihre Darstellung und Bedienung. Die RDN-Änderungen beschreiben die
Seitenpräsentation; die gemeinsamen PDF-Dateien sind im Dateivergleich identisch.
Die interne Fundortübersicht und PDF werden außerhalb des Repositorys gepflegt.

## Ursache des abgeschnittenen Balkens

Die Verbindungslinie lag als absolut positioniertes `::before` auf
`.history-timeline`. Ihre Breite wurde damit vom sichtbaren Scrollfenster
bestimmt. In der reproduzierten 375-px-Ansicht war die Linie auf WDL nur etwa
224 px lang, bei einer scrollbaren Reihe von etwa 942 px. Beim Scrollen zu
den neueren Saisons verschwand sie.

Eine innere `.history-timeline-track` enthält nun alle Saison-Tabs. Sie hat
`width: max-content` und mindestens die Breite des sichtbaren Bereichs. Die
Verbindungslinie liegt auf diesem Track und wächst rein per CSS mit allen
Saisons. Der äußere Container bleibt der native horizontale Scrollbereich;
sein Scrollbalken hat einen sichtbaren Hintergrund. Zusätzliche laufende
Breitenmessungen oder Animationstakte sind nicht nötig.

## Validierung

```sh
npm run build
npm run check:build
npm test
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/serve.py --directory dist --port 3001
# Mit Python Playwright und Chromium:
python3 tests/history_browser.py --base-url http://127.0.0.1:3001
python3 tests/scroll_browser.py --base-url http://127.0.0.1:3001
```

Die Historienprüfung kontrolliert die vollständige Verbindungslinie an Anfang,
Mitte und Ende der Reihe, Größenwechsel, Saison-/Sieger-Zuordnung, Maus,
Home/End/Pfeiltasten und native Touchgesten. Sie prüft außerdem die Versionslinks
auf allen öffentlichen Routen und die Reihenfolge von neuer und alter
Changelog-Version. Die Lenis-Prüfung kontrolliert die weitere Scrollintegration.

Zwei bisherige Unit-Prüfungen wurden auf ihren tatsächlichen Gegenstand begrenzt:
Die jQuery-Prüfung untersucht Script-Quellen, der F1-Manager-Menütest ausschließlich
die Navigation. Ein beschreibender Changelog-Text oder ein zusätzlicher gültiger
Link im Hauptinhalt ist dadurch zulässig; doppelte Menüpunkte und eingebundene
jQuery-Skripte werden weiterhin erkannt.

Lokaler Abschluss: Produktions-Build, Reproduzierbarkeitsprüfung, 33 Python-
Testfälle, alle vier Node-Testdateien und die JavaScript-Syntaxprüfungen sind
erfolgreich. Der Browser prüfte 56 Historienansichten auf vier Seiten in sieben
Breiten mit beiden Bewegungseinstellungen, Maus-/Tastatur-/Touchbedienung und
alle 17 Footer. Die 20 bestehenden Lenis-Browserszenarien bestehen weiterhin.
Es wurden keine JavaScript- oder lokalen HTTP-Fehler beobachtet. Mobile und
Desktop-Historie sowie der neue Changelog wurden visuell kontrolliert.

Die Browserprüfungen wurden lokal in Chromium ausgeführt. Ein separater
TypeScript-/Lint-Befehl ist im HTML-/JavaScript-Projekt nicht eingerichtet;
eine ausgeführte GitHub-Actions-Prüfung oder vollständige WCAG-Prüfung wird
hier nicht behauptet.
