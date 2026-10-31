# KRL Christmas Wonderland 2026

Die bestehende statische Website bleibt ohne Build-System nutzbar. Ligafarben,
Fahrerfelder, Ergebnisgrafiken, Meisterschaftshistorien, PDF-Dokumente und der
Endurance-Datensatz bleiben erhalten. Die saisonale Darstellung liegt separat.

## Weihnachtsmodus und Jahr ändern

In [`js/site-config.js`](../js/site-config.js) stehen die einzigen beiden Werte:

```js
const CHRISTMAS_ENABLED = true; // false stellt das normale KRL-Design wieder her
const ADVENT_YEAR = 2026;
```

`Europe/Berlin` ist die Kalenderzeitzone. Der Schalter setzt vor dem ersten Paint
die CSS-Klasse `christmas-on`. Bei `false` bleiben normale Farben und Inhalte
aktiv; Werbung, Logo-Dekoration, Lichter, Figuren, Schlitten und Schnee entfallen.
Die direkte Route `/weihnachtskalender` bleibt mit regulärem KRL-Design nutzbar.
Nach einer Änderung beim Webhost ggf. den Asset-Cache aktualisieren.

Der Schlitten erscheint einmal pro Browser-Sitzung und Adventsjahr. Ohne
Session-Speicher gibt es höchstens einen Flug pro Seitenaufruf. Nach 12 Sekunden
verschwindet er; eine zusätzliche Bereinigung verhindert liegenbleibende Layer.
Schnee hat 24 Partikel, auf kleinen Displays 12. Reduzierte Bewegung und
Datensparmodus unterdrücken Flug und Schnee; Lichter bleiben statisch.
„Bewegung pausieren“ stoppt die Effekte auch manuell. Hintergrund-Tabs pausieren
die verbleibenden CSS-Animationen.

## Die 24 Fragen eintragen

[`data/advent-questions.js`](../data/advent-questions.js) enthält für jeden Tag
einen eigenen leeren Eintrag. Es wurden keine endgültigen Fragen erfunden.

Multiple Choice: `type: "multiple-choice"`, Fragetext in `question` und mindestens
zwei Antworttexte in `options`. Freitext: `type: "free-text"`, Text in `question`,
`options: []`. Keine richtigen Antworten, Zugangsdaten oder personenbezogenen
Daten in diese öffentliche Datei schreiben. Unvollständige Einträge zeigen den
Platzhalter, statt einen Fehler auszulösen. Texte werden mit `textContent`
gerendert, nicht als HTML interpretiert.

Das Frontend zeigt passende Eingaben. Der Einsendebutton bleibt ausdrücklich
deaktiviert: Es gibt keine Einsendung, Bewertung oder erfolgreiche Teilnahme.
Antworten werden weder versendet noch gespeichert. `localStorage` speichert nur
die Nummern geöffneter Türchen unter `krl:advent:JAHR:opened`; ein neues Adventsjahr
hat einen eigenen UI-Status. Bei blockiertem oder beschädigtem Speicher funktioniert
der Kalender weiterhin.

## Freischaltung

Die reine Datumslogik steht in [`js/advent-core.js`](../js/advent-core.js), die UI
in [`js/advent-calendar.js`](../js/advent-calendar.js). Vor dem 1. Dezember sind
alle Türen gesperrt, ab dem jeweiligen Berliner Dezembertag bleiben sie verfügbar.
Nach dem 24. Dezember und auch im Folgejahr bleiben alle 24 Türen des eingestellten
Adventsjahres verfügbar. Die Prüfung erfolgt minutenbündig, bei Rückkehr in den
Tab und nochmals vor jedem Öffnen. Ein Tageswechsel benötigt keinen Reload.

Gesperrte Türen bleiben für die freundliche Hinweismeldung fokussierbar und tragen
`aria-disabled`. Offene Türen zeigen Logo und Status. Der native Dialog unterstützt
Escape, Fokusbegrenzung und die Rückkehr zur auslösenden Tür. Mit reduzierter
Bewegung erfolgt die Öffnung ohne Übergangsanimation.

## Späteres echtes Gewinnspiel

Die statische Datumsprüfung ist eine Komfortfunktion. Uhr, JavaScript und lokale
Speicher können verändert werden; sie schützen weder Fragen noch Teilnahmen.
Für ein echtes Gewinnspiel muss ein Backend die Berliner Freigabe anhand seiner
eigenen Uhr prüfen, Fragen erst danach ausliefern und Antworten serverseitig
entgegennehmen und bewerten. Vorher geheim zu haltende Fragen dürfen nicht in
dieser öffentlichen Datei, im HTML oder in vorab geladenen Assets enthalten sein.

Der Server benötigt eine geeignete Teilnahme-/Sitzungszuordnung, verbindliche
Teilnahmeregeln, Schutz vor Mehrfacheinsendungen und Missbrauch sowie eine sparsame,
nachvollziehbare Speicherung der dafür notwendigen Angaben. Lösungen gehören nur
auf den Server. Erst eine bestätigte Serverantwort darf eine erfolgreiche
Einsendung anzeigen. Diese Erweiterung wurde bewusst nicht vorgetäuscht.

## Dateien und Gestaltung

| Bereich | Dateien |
| --- | --- |
| Zentraler Schalter | `js/site-config.js` |
| Weihnachtswelt | `js/christmas.js`, `css/christmas.css` |
| Kalender | `pages/weihnachtskalender.html`, `css/advent-calendar.css`, `js/advent-core.js`, `js/advent-calendar.js` |
| Fragen | `data/advent-questions.js` |
| Eigene SVGs | `resources/illustrations/winter.svg`, `winter-paddock.svg`, `winter-calendar.svg`, `sleigh.svg`, `ui-icons.svg` |
| Gemeinsames Design und Bedienung | `css/modern.css`, `js/modern.js` und betroffene Seiten-Styles |
| Integration/SEO | alle 16 HTML-Seiten, `_redirects`, `sitemap.xml` |
| Bilder/Schrift | `resources/optimized/`, `resources/fonts/` |
| Prüfungen | `tests/*`, insbesondere `browser_audit.py` und `advent-calendar.test.cjs` |

Die Winterwelt umfasst ein verschneites Racing-Paddock mit Auto, Chalet,
geschmückten Tannen, Schneemann mit Rennflagge, Rudolph, Geschenken, Zuckerstange,
Girlanden mit Schleifen/Beeren, Glocken und warmen Lichterketten. Der separate
fliegende Schlitten enthält Santa, vier Rentiere mit bewegten Beinen und Sternspur.

Die runden KRL-Logos erhalten ihrem tatsächlichen Bildrahmen folgende Zweige,
Sterne und Lichter statt pauschaler Mützen. Freitag, Sonntag, Samstag, Community,
LMU, Endurance und WDL haben eigene Profile; breite WDL-Wortmarken einen flachen
Zweig-/Lichtbesatz. Herstellerlogos und Original-Bilddateien bleiben unverändert.

## Lokal prüfen

Der mitgelieferte Entwicklungsserver unterstützt die 200-Rewrites aus `_redirects`:

```sh
python3 scripts/serve.py --port 8002
```

In einem weiteren Terminal aus dem Repository:

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py' -v
node tests/christmas-theme.test.cjs
node tests/advent-calendar.test.cjs
for source in js/*.js data/advent-questions.js; do node --check "$source"; done
python3 tests/browser_audit.py --base-url http://127.0.0.1:8002 --artifacts /tmp/krl-audit
```

Der Browser-Audit verwendet Python Playwright und Chromium, in der Cloud bereits
vorhanden. Lokal diese Entwicklungswerkzeuge ggf. separat installieren. Mit
`--axe /pfad/zu/axe.min.js` ergänzt er axe-core; ohne diesen Parameter wird keine
automatisierte WCAG-Prüfung behauptet. Die Produktseite benötigt keine dieser
Testbibliotheken. `--quick` begrenzt einen Zwischencheck auf Startseite, Kalender
und LMU bei 375/1440 px. Der vollständige Lauf prüft alle Routen bei 320, 375,
430, 768, 1024, 1440 und 1920 px in beiden Modi und schreibt Screenshots/JSON
außerhalb des Checkouts. Mit `--routes / /weihnachtskalender` lassen sich gezielte Nachprüfungen auf betroffene Seiten begrenzen.

Der Workflow `.github/workflows/site-checks.yml` führt die Python-/Node-Prüfungen
bei Pull Requests und Pushes auf `main` aus. Der Browser-Audit bleibt eine eigene
lokale Prüfung; der neue Workflow wurde hier nicht als GitHub-Actions-Lauf ausgeführt.

## SEO, Performance und Grenzen

Die neue kanonische Route ist in `_redirects` und Sitemap enthalten. Alle Seiten
haben eigene Metadaten, Sprach-/Social-Angaben, einen Hauptinhaltsbereich und
root-relative interne Links. Strukturierte Daten enthalten keine erfundenen
Bewertungen, Gewinnspielzusagen oder Veranstaltungen. `robots.txt` bleibt bewusst
unverändert, da es die öffentlichen Inhalte bereits korrekt freigibt.

Unbenutztes jQuery, Font-Awesome-CDN und der Google-Font-Import entfallen. Inter
wird lokal als variable WOFF2-Datei geladen (48 KB, Latin inkl. deutscher Zeichen,
`font-display: swap`). Quelle: `@fontsource-variable/inter@5.2.8`, npm-Integrität
geprüft, SIL Open Font License in `resources/fonts/Inter-LICENSE.txt`.
Kleine PNG-Favicons und responsive WebP-Varianten ergänzen Originalbilder; Ergebnisgrafiken und PDFs
werden nicht verlustbehaftet umgerechnet. Intrinsische Maße, asynchrones Decoding
und Lazy Loading reduzieren unnötige Transfers und Layoutsprünge.

Browser- und lokale Performanceprüfungen ersetzen keine Core-Web-Vitals-Felddaten
realer Besucher. PDF-Inhalte, externe Social-/Merch-Seiten und eine echte spätere
Gewinnspiel-Infrastruktur sind nicht durch einen DOM-Audit zertifiziert.
