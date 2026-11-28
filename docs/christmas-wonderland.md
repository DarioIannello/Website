# KRL Christmas Wonderland 2026

Die statische KRL-Website verwendet HTML, CSS und JavaScript mit einem
[Build für den gemeinsamen Lenis-Provider](scroll-effects.md).
Fahrerfelder, Ergebnisgrafiken, Meisterschaftshistorien, PDF-Dokumente und der
Endurance-Datensatz bleiben unabhängig von der saisonalen Darstellung.

## Saison konfigurieren

In [`js/site-config.js`](../js/site-config.js) stehen die zentralen Werte:

```js
const CHRISTMAS_ENABLED = true;
const ADVENT_YEAR = 2026;
const ADVENT_UNLOCK_ALL = false; // true = Demo; false = tägliche Freischaltung
```

Die Zeitzone des Adventskalenders ist `Europe/Berlin`. Der Schalter setzt vor
dem ersten Paint die Klasse `christmas-on`; `false` unterdrückt saisonale Effekte,
Werbung und neue Suchobjekte. Die direkte Kalenderroute und bereits gesammelte
Hinweise bleiben lesbar. Nach einer Änderung ggf. den Asset-Cache des Hosts
aktualisieren.

`ADVENT_UNLOCK_ALL = true` gibt alle 24 Türchen sofort frei. Bei aktivem
Weihnachtsmodus sind dann auch alle 14 Fundobjekte außerhalb des Advents
auffindbar. Für den normalen Adventsbetrieb `false` verwenden und nach Änderungen
die Seite neu laden. Der Demo-Modus wird im Kalender kenntlich gemacht.

Die aktuelle Darstellung verwendet die vorhandenen KRL-Farben und die darüber
geladene Gestaltung aus `css/paddock.css`. Originale KRL-Logos erhalten keine
darübergelegten Kränze. Bestehende saisonale Effekte in `js/christmas.js`
berücksichtigen reduzierte Bewegung und Datensparmodus. Die globale
Bewegungssteuerung pausiert vorhandene Effekte.

## Adventskalender 2026

Die [Dokumentation der Advent-Schnitzeljagd](advent-hunt.md) beschreibt die
**24 echten Fragen, 14 Fundstücke und das persönliche Inventar** einschließlich
Pflege, Tests und technischer Grenzen.

Die zentrale Redaktionsdatei liegt privat außerhalb des veröffentlichten
Repositorys. Dort besitzt jedes der 24 Türchen einen eigenen `formUrl`.
Der Exporter erzeugt daraus die einzelnen öffentlichen Tagesdateien. Alle 24 freigegebenen Formularlinks sind hinterlegt.
Bei ungültigem Link bleibt „Antwort einreichen“ deaktiviert. Auf der Website werden keine Antworten
abgegeben oder bewertet.

Der frühere globale Formularlink entfällt.
Einzelheiten zum Eintragen echter Google-Forms-Links stehen in der neuen
Dokumentation. `data/advent-questions.js` enthält nur den neutralen Startindex.

Bei `ADVENT_UNLOCK_ALL = false` wird jeweils ab 00:00 Uhr des zugehörigen Berliner Dezembertags
2026. Gesammelte Hinweise und freigegebene Fragen bleiben auch nach Weihnachten
einsehbar. Neue Funde sind nur bis einschließlich 24.12.2026 möglich. Lokaler
Speicher hält IDs geöffneter Türchen und gültiger Fundstücke, keine Antworten.

Die statische Architektur bietet keinen verbindlichen Geheimnisschutz.
Zukünftige Inhaltsdateien des vollständigen Exports sind über direkte URLs und
den Repository-Quelltext erreichbar. Die UI lädt sie nicht vorab. Für verbindliche
Freigaben wäre ein Server mit eigener Uhr nötig. Vollständige interne Lösungen
und die redaktionelle Fundortliste werden außerhalb der Website aufbewahrt.

## Entwicklung und Prüfungen

```sh
python3 scripts/serve.py --port 3000
```

Der Server unterstützt die 200-Rewrites aus `_redirects`. Ein weiteres Terminal:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'
node tests/christmas-theme.test.cjs
node tests/christmas-animation.test.cjs
node tests/advent-calendar.test.cjs
for source in js/*.js data/advent-questions.js; do node --check "$source"; done
python3 tests/browser_audit.py --base-url http://127.0.0.1:3000 --artifacts /tmp/krl-audit
```

Python Playwright und Chromium sind ausschließlich Entwicklungswerkzeuge und in
der Cloud vorhanden. Mit `--axe /pfad/zu/axe.min.js` ergänzt der allgemeine
Browser-Audit axe-core. Ohne diesen Parameter behauptet er keine automatisierte
WCAG-Prüfung. Unvollständige Kontrastbefunde benötigen eine manuelle Beurteilung.
Der vollständige Lauf prüft alle Routen bei 320, 375, 430, 768, 1024, 1440 und
1920 px in beiden Saisonmodi. `--quick` oder `--routes` begrenzen die allgemeine
Layoutprüfung; die Advent-Funktionsprüfungen laufen zusätzlich. Ausführliche
Berichte und Screenshots liegen außerhalb des veröffentlichten Checkouts.

Der Workflow `.github/workflows/site-checks.yml` führt Python-/Node-Tests und
JS-Syntaxprüfungen bei Pull Requests und Pushes auf `main` aus. Lokale Läufe sind
kein Nachweis eines ausgeführten GitHub-Actions-Jobs.

## Assets und Grenzen

Inter wird lokal als variable WOFF2-Schrift geladen, mit
`font-display: swap`. Quelle: `@fontsource-variable/inter@5.2.8`; die SIL Open
Font License liegt in `resources/fonts/Inter-LICENSE.txt`. Responsive WebP-Dateien
ergänzen Originalbilder. Ergebnisgrafiken und PDFs bleiben unverändert.

Die Advent-Illustrationen sind SVG-Grafiken. Die unbeschrifteten Streckenumrisse
basieren auf dem MIT-lizenzierten Datensatz `bacinger/f1-circuits`; Lizenzhinweis
in `resources/illustrations/advent-outlines-LICENSE.txt`.

Browser- und lokale Performanceprüfungen ersetzen keine Core-Web-Vitals-Felddaten
realer Besucher. PDF-Inhalte, externe Social-/Merch-Seiten und die spätere
Formular-Infrastruktur sind nicht durch einen DOM-Audit zertifiziert.
