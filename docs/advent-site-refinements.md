# Advent und Website · 28.11.2026

Diese Überarbeitung baut auf main `4f812fc` auf, einschließlich der zuletzt
aktualisierten Rennergebnisse und der globalen Lenis-Integration.

## Kalender

- Türchen 7, 10 und 15 haben keine Fundgegenstände, Suchfortschritte oder
  Sammelbedingungen mehr. Frage, Titelmotiv und bestehender Abgabelink bleiben.
  Türchen 10 enthält keine Strategie-Arbeitsfläche mehr und benötigt keinen Fund.
- Das Inventar umfasst 14 Fundstücke. Die entfernten Nutzdaten und
  Platzierungen sowie unbenötigte Seitenintegrationen wurden gelöscht.
  Gültige gespeicherte Funde bleiben erhalten; ausgediente IDs und der alte
  Strategie-Arbeitszustand werden aus dem lokalen Speicher entfernt.
- Türchen 13 enthält keinen Regelwerklink. Auch der gefundene Weihnachtsbrief
  verweist nicht mehr auf Regelwerk, Strafenkatalog oder Paragraphen.
- Türchen 20 behält Funkgerät, Freischaltung und die vollständige Vigenère-
  Tabelle einschließlich der Konvention A = 1. Alle 676 Datenfelder sowie die
  Zeilen- und Spaltenköpfe bleiben unverändert. Feste Tabellenbreite,
  containerabhängige Schrift und Zellen sowie kleinere mobile Innenabstände
  ersetzen den verschachtelten Scrollbereich. Der Dialog scrollt weiterhin
  als Ganzes. Pinch-Zoom bleibt möglich.
- Die angeforderte Kugel wurde auf eine über die Hauptnavigation sichtbare
  Seite verlegt und bleibt rechts ausgerichtet. Hilfe und Samstagsliga
  enthalten keine Fundobjekte. ID und bereits gespeicherte Funde bleiben gültig.

Die vollständige private Redaktionsdatei wurde vor dem Export aktualisiert.
Alle 24 Fragen und alle 24 Google-Forms-Links werden weiterhin gegen dieselben
unveränderten Prüfsummen des freigegebenen Auftrags geprüft. Die Freischaltungen
der übrigen Türchen und der Datumsschalter bleiben erhalten.

## Startseite und Navigation

Die beiden Logo-Slideshows verwenden dieselbe stationäre Umrandung. Zuvor
lagen die Linien auf dem bewegten Track innerhalb eines Containers mit
`overflow: hidden`; im lokalen Ausgangsstand waren sie vorhanden. Die
Rahmen gehören nun zum unbewegten Container, während die Track-Rahmen dort
entfallen. Damit teilen beide Slideshows Farbe, Stärke, Breite und Abstände
ohne zusätzliche Trennelemente oder doppelte Linien. Die Animation bleibt.

`css/paddock.css` hatte sowohl Schnee als auch Schlitten auf der Startseite
ausdrücklich ausgeblendet. Die Ausnahme betrifft jetzt nur den Schlitten.
Der vorhandene Schnee bleibt ein fest positioniertes Overlay mit
`pointer-events: none`, dem bestehenden Z-Index und der bisherigen Deckkraft.
Reduzierte Bewegung und Datensparmodus werden weiterhin berücksichtigt.

Die mobile Zeilengestaltung galt vorher ausschließlich für Links. Sie gilt
jetzt auch für die Dropdown-Schaltflächen „KRL F1 Liga“ und „Sonstiges“.
Schrift, Ausrichtung und Innenabstände sind damit einheitlich; der separate
LMU-Untermenüschalter und sämtliche Desktop-Regeln bleiben erhalten.

„Hilfe & Guides“ wird in allen 17 Navigationsleisten über das vorhandene
`hidden`-Verhalten ausgeblendet. Die komplette Seite, ihre Inhalte und ihre
direkte Route bleiben erhalten, entsprechend der inaktiven Samstagsliga.

Der neueste main-Stand hatte außerdem auf WDL den Ticker-Container entfernt,
sein Inline-Skript jedoch weiter ausgeführt. Eine Prüfung auf das optionale
Zielelement verhindert dort den reproduzierten `appendChild`-Fehler. Die
ausgeblendeten Inhalte werden nicht wieder eingeblendet.

## Prüfung und Pflege

```sh
python3 scripts/build_advent.py --source /privater/pfad/advent-content.json
npm run build
npm run check:build
npm test
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'
for source in js/*.js data/advent-questions.js; do node --check "$source"; done
```

Die bestehenden Browserprüfungen kontrollieren zusätzlich die 14 echten
Funde, freie Abgaben ohne Inventar, verbleibende Schlüsselbedingungen,
bereinigten Altfortschritt, vollständige Tabelleninhalte und fehlendes inneres
Scrollen. Der allgemeine Audit kontrolliert Menüausrichtung und Untermenüs
bei 320, 375 und 430 px auf sämtlichen Routen, sichtbaren Schnee und identische
Slideshow-Rahmen in beiden Saisonmodi. Screenshots und ausführliche Berichte
bleiben außerhalb des veröffentlichten Repositorys.

Es werden keine neuen Pakete benötigt. Das vorhandene HTML-/JavaScript-Projekt
besitzt keinen TypeScript-Compiler oder eigenen Lint-Befehl. Verfügbar sind
Node-Syntaxprüfungen, Unit- und Browserprüfungen sowie der Produktions-Build.

Lokaler Abschluss: 33 Python- und 32 Node-Testfälle, alle JavaScript-
Syntaxprüfungen, Produktions-Build und `check:build` erfolgreich. Der
Chromium-Audit besteht mit 238 Layoutkombinationen in sieben Breiten und
beiden Saisonmodi ohne Fehler. Die Advent-Prüfung umfasst 22 Szenarien mit
14 echten Funden und 116 zusätzlichen Layoutprüfungen; der echte
Browserneustart wurde separat geprüft. Alle 20 Lenis-Browserszenarien bestehen
weiterhin. Es wurden keine JavaScript- oder lokalen HTTP-Fehler beobachtet.
Mobile Tabelle, Navigation, Schnee und beide animierten Slideshow-Rahmen
wurden anhand von Screenshots visuell geprüft.

Es wurden keine Formularantworten abgesendet. Eine erneute vollständige
WCAG-Prüfung und Tests auf physischen iOS-Geräten waren nicht Bestandteil
dieser Prüfung. Die dokumentierten bestehenden LMU-Kontrastbefunde aus
der Scroll-Integration bleiben erhalten.
