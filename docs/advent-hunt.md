# Adventskalender und Schnitzeljagd 2026

Der vorhandene Kalender `/weihnachtskalender` enthält 24 individuelle Fragen und
Rätsel. 14 Fundstücke sind in vorhandene Seiten eingebunden. Die Darstellung
verwendet die bestehende KRL-Typografie und Farbpalette. Die exportierten
Kalenderinhalte sind statisch. Für den gemeinsamen Lenis-Provider siehe
[Scroll-Dokumentation](scroll-effects.md).

## Daten und Komponenten

| Aufgabe | Dateien |
| --- | --- |
| Saison und Zeitzone | `js/site-config.js` |
| Reine Freigabe-/Speicherprüfung | `js/advent-core.js` |
| Gemeinsamer Zustand, Fetch-Cache, Speicherung und Ereignisse | `js/advent-store.js` |
| Funddialog, Illustration, Benachrichtigung | `js/advent-ui.js` |
| Einbindung auf bestehenden Seiten | `js/advent-hunt.js` |
| Rätselansichten, Inventar, manuelle Chiffrenhilfen | `js/advent-puzzles.js` |
| Türchen und Dialog-Lebenszyklus | `js/advent-calendar.js` |
| Kalenderseite und Gestaltung | `pages/weihnachtskalender.html`, `css/advent-calendar.css`, `css/advent-hunt.css` |
| Öffentlicher Index ohne Fragen/Inhalte/Fundorte | `data/advent-questions.js` |
| Einzelne Fragen / Gegenstandsinhalte | `data/advent/days/`, `data/advent/items/` |
| Seitenspezifische Einbindungspunkte | `data/advent/places/` |
| Eigene SVGs und Lizenz der nachgezeichneten Streckenumrisse | `resources/illustrations/advent-hunt.svg`, `advent-outlines-LICENSE.txt` |
| Export aus privater Redaktion | `scripts/build_advent.py` |

Die **zentrale private Datei `advent-content.json`** enthält `year`, 24 `doors`
und 14 `items`. Jedes Türchen hat ID, Tag, Titel, Freischaltungsdatum, Frage,
Rätseltyp, Hinweise, `formUrl`, Gegenstands-IDs und Gestaltungstyp. Jeder Gegenstand
hat ID, Tag, Datum, Typ, Route, CSS-Anker, Einfügeposition, Inhalt, Illustration
und optionale Gestaltung/Animation. Interne Antworten stehen separat in der
privaten Übergabe. Eine vollständige Fundort- oder Lösungsliste gehört nicht in
diesen Checkout. Die Website funktioniert mit den bereits exportierten Dateien;
die private Datei wird nur zum Bearbeiten und erneuten Exportieren benötigt.

## Die 24 Google-Forms-Links eintragen

1. Die private Übergabe sicher außerhalb des veröffentlichten Repositorys entpacken.
2. In `advent-content.json` unter `doors` den gewünschten Tag suchen und dessen
   `formUrl` auf den echten, kopierten Google-Forms-HTTPS-Link setzen. Alle 24
   Felder sind unabhängig und enthalten die 24 freigegebenen Formularlinks. Zum Beispiel das Feld unter
   `"id": "d01"` für den 1. Dezember bearbeiten.
3. Aus dem Repository exportieren:

   ```sh
   python3 scripts/build_advent.py --source /privater/pfad/advent-content.json
   npm run build
   ```

4. Den gewünschten Tag lokal prüfen und die geänderten öffentlichen Dateien
   normal bereitstellen. Die private Eingabedatei niemals mit veröffentlichen.

Der Exporter verweigert eine Eingabedatei innerhalb des Checkouts. Er erzeugt
die 24 Tagesdateien und aktualisiert die Integration reproduzierbar. Die Website
akzeptiert HTTPS-Ziele unter `forms.gle` und `docs.google.com/forms/`. Ohne gültigen
Link ist **„Antwort einreichen“** deaktiviert. Ein gültiger Link öffnet ein
neues Tab mit `noopener noreferrer`. Auf der KRL-Seite gibt es keine Antwortfelder,
Antwortübermittlung, Bewertung oder Lösungsanzeige. Datenschutzhinweise und
Teilnahmebedingungen für die Abgabe sind im tatsächlichen Formular zu pflegen.

## Gegenstände verschieben

In der privaten Datei beim gewünschten `items`-Eintrag `route`, `anchor` und
`position` bearbeiten. `route` muss eine vorhandene öffentliche Route aus
`_redirects` oder `/` sein. `anchor` ist ein eindeutiger CSS-Selektor eines
vorhandenen Seitenelements. `position` erlaubt `before`, `after` und `append`.
Die neutrale ID beibehalten, damit bereits gesammelte Funde erhalten bleiben.
Danach den Export erneut ausführen und die Stelle auf Desktop und Mobilgerät
prüfen. Der Exporter aktualisiert auch die markierten Script-/Style-Blöcke und
die seitenspezifischen Kennungen. Die komplette Zuordnung steht ausschließlich
in der privaten Dokumentation. Keine zusätzlichen Versteckseiten werden erzeugt.

## Finale Inhalte und Themenwochen

Die aktuelle [Überarbeitung vom 28.11.2026](advent-site-refinements.md) reduziert
das Inventar auf 14 Gegenstände. Die vorherige Umstellung ist historisch in
[`advent-hidden-keys.md`](advent-hidden-keys.md) dokumentiert. Die aktuelle
Redaktionsdatei setzt `requiresItemId` bei Türchen 18 und 20; der Exporter
prüft, dass der Schlüssel dem jeweiligen Türchen zugeordnet ist.

Die 24 Fragen wurden am 27.11.2026 wortgetreu aus dem finalen Auftrag übernommen.
Jedes Türchen besitzt seinen eigenen freigegebenen Google-Forms-Link; die Abgabe
setzt bei Türchen 18 und 20 den Fund des jeweiligen Schlüssels voraus; bei
den übrigen Türchen bleibt sie vom Sammelfortschritt unabhängig. Fragen und
Links werden gemeinsam in der privaten Redaktionsdatei gepflegt, anschließend
exportiert. Tests vergleichen beide Felder unabhängig mit SHA-256-Prüfsummen des
freigegebenen Auftrags (`tests/fixtures/advent-final-2026.json`).

Die vier Abschnitte enthalten jeweils sechs Türchen: Woche des Kaminfeuers
(1–6), Woche der Eiskristalle (7–12), Woche des Weihnachtsbaums (13–18) und Woche
des Weihnachtsmanns (19–24). Die IDs und Speicherschlüssel der gültigen Funde
bleiben erhalten. Die ausgedienten Strategiefragmente bleiben entfernt, der
Fundort des historischen Pokals bleibt erhalten. Fortschritt erscheint kompakt;
technische Beschriftungen bleiben für assistive Technik erhalten. Die Fragen enthalten manche ungewöhnlichen
Leerzeichen, Formulierungen und Anführungszeichen ausdrücklich unverändert.

Türchen 20 verwendet überall `CXHLJZXHES`. Die manuelle Vigenère-Tabelle zählt
A als 1: Feld = (Zeilenindex + Spaltenindex + 1) modulo 26. Die Standardkonvention
A = 0 ergibt gegenüber der internen Referenz einen Versatz von einem Buchstaben.
Der vorgegebene Geheimtext wurde deshalb beibehalten und die Tabelle angepasst.
Der vorgesehene Begriff wird öffentlich weder berechnet noch angezeigt.

## Freigabe und Speicherung

In `js/site-config.js` steuert ein Boolean den Demo-Modus:

```js
const ADVENT_UNLOCK_ALL = false; // false = täglich; true = alles zum Testen freigeben
```

Mit `true` lassen sich alle 24 Türchen sofort öffnen. Bei aktivem Weihnachtsmodus
sind auch alle 14 Fundobjekte unabhängig vom Datum auffindbar; sie werden nicht
automatisch gesammelt. Der Kalender zeigt „Demo-Modus“. Nach dem Ändern der Datei
die Seite neu laden; vor dem regulären Adventsbetrieb wieder `false` setzen.
Eine Datumsänderung oder ein erneuter Datenexport ist dafür nicht erforderlich.

Mit `false` verwendet die Freigabe **Europe/Berlin**, unabhängig von der Browserzeitzone.
Türchen und zugehörige Fundstücke werden ab 00:00 Uhr ihres Dezembertags 2026
verfügbar. Die Suche endet am 25.12.2026 um 00:00 Uhr. Bereits freigeschaltete
Fragen und gesammelte Hinweise bleiben lesbar. Die Uhr wird minutenbündig, beim
Zurückkehren in den Tab und vor Aktionen geprüft; ein Tageswechsel braucht keinen
Reload. Ein abgeschalteter Weihnachtsmodus unterdrückt neue Fundobjekte, lässt
den Kalender und das vorhandene Inventar aber lesbar.

`localStorage` enthält IDs geöffneter Türchen und gefundener Gegenstände unter
`krl:advent:2026:opened` und `:inventory`. Nicht mehr konfigurierte Gegenstände
werden aus gespeichertem Fortschritt entfernt; gültige Funde bleiben erhalten.
Der ausgediente Schlüssel `:strategy` wird entfernt. Wiederholte Funde zählen
einmal. Andere offene Tabs erhalten Speicherereignisse. Browserneustarts behalten
den Fortschritt bei; Löschen von Websitedaten, private Sitzungen oder ein anderer
Browser können ihn entfernen. Bei gesperrtem Speicher funktioniert der aktuelle
Seitenbesuch, die Fundbenachrichtigung weist auf fehlende dauerhafte Speicherung
hin. Eine Benutzerverwaltung oder geräteübergreifende Synchronisierung existiert
auf dieser Website nicht.

Unbekannte Gegenstände enthalten im Inventar keine Namen, Inhalte oder Fundorte.
Zukünftige Gegenstände erscheinen noch nicht. Türchen 7, 10 und 15 enthalten
ausschließlich Frage und Abgabelink, mit dem bisherigen dekorativen Titelmotiv.
Die Vigenère-Tabelle erscheint erst nach dem Funkgerät-Fund und zeigt alle
27 Zeilen und Spalten ohne eigenen Scrollbereich; eine Caesar-Hilfe
wird nicht mehr angeboten. Es gibt keine automatische Entschlüsselung oder
Antwortprüfung.

## Statische Architektur und technische Grenzen

Das Repository liefert HTML/CSS/JavaScript und statische Dateien aus; es besitzt
keine Serverfunktion, Serveruhr oder vorhandene Sitzungs-/Benutzerverwaltung.
Deshalb ist die Datumsprüfung eine Bedienfunktion, kein Geheimnisschutz. Im
regulären Datumsmodus lädt der Browser keine zukünftigen Fragen vor und fordert Gegenstandsinhalte nur
bei aktiver Suche auf der betreffenden Seite oder nach einem gespeicherten Fund
an. Der Startindex enthält keine Inhalte und keine komplette Fundortliste.
Jede besuchte Suchseite lädt nur ihre eigene Platzierungsdatei.

**Im vollständigen statischen Export bleiben zukünftige JSON-Dateien und
SVG-Assets über direkte URLs bzw. den Repository-Quelltext auffindbar.** Uhr,
JavaScript und Local Storage können technisch manipuliert werden. Neutrale IDs
und bedarfsgesteuertes Laden ändern diese Grenze nicht. Interne Lösungsfelder und
die vollständige redaktionelle Fundortliste werden nicht exportiert.

Optional kann ein separates Deployment nur bereits freigegebene Nutzdaten
exportieren, etwa:

```sh
python3 scripts/build_advent.py --source /privater/pfad/advent-content.json --release-through 2026-12-10
```

Das entfernt spätere Tages- und Gegenstandsdateien aus diesem Export. Dafür sind
täglich neue Exporte und Deployments erforderlich; es ist hier kein automatischer
Deployment-Zeitplan eingerichtet. In einer separaten Deployment-Kopie arbeiten,
da die vollständigen Repository-Tests absichtlich alle 24 Tagesdateien erwarten.
Bereits veröffentlichte Inhalte lassen sich damit nicht aus der Git-Historie
zurückholen. Verbindliche Geheimhaltung benötigt einen Server, der Freigaben mit
seiner eigenen Uhr prüft und zukünftige Inhalte gar nicht erst veröffentlicht.

## Lokal und mit simuliertem Datum prüfen

```sh
python3 scripts/serve.py --port 3000
```

Die Datumssimulation läuft ausschließlich in einem extern gesteuerten,
isolierten Entwicklungsbrowser. Dafür `ADVENT_UNLOCK_ALL = false` verwenden,
damit die einzelnen Tagesfreigaben sichtbar werden:

```sh
python3 scripts/preview_advent.py --date 2026-12-18 --headed
```

Ohne `--headed` schreibt das Tool einen Screenshot nach `/tmp/krl-advent-preview.png`.
Erlaubt sind nur lokale URLs und der Zeitraum 01.–24.12.2026. Es setzt weder
Produktkonfiguration noch echte Browserdaten. Produktseiten laden dieses Tool
nicht. Der oben beschriebene Demo-Boolean ist ein eigener Konfigurationsschalter;
einen URL-Parameter zum Entsperren gibt es nicht.
Python Playwright und Chromium sind reine Entwicklungswerkzeuge.

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'
node tests/christmas-theme.test.cjs
node tests/christmas-animation.test.cjs
node tests/advent-calendar.test.cjs
for source in js/*.js data/advent-questions.js; do node --check "$source"; done
python3 tests/advent_hunt_browser.py --base-url http://127.0.0.1:3000 --artifacts /tmp/krl-hunt-audit
python3 tests/browser_audit.py --base-url http://127.0.0.1:3000 --artifacts /tmp/krl-site-audit
```

Browserprüfungen sammeln alle 14 Gegenstände über echte Klicks, kontrollieren
alle 24 Fragen/Formularplätze, Berliner Datumsgrenzen, fehlende vorzeitige
Inhaltsabrufe, Duplikate, Fokus, Handybreiten, manuelle Rätselhilfen, einen
abgefangenen Testformular-Link, fehlenden Speicher und mehrere Tabs. Der
eigenständige Jagdtest startet Chromium außerdem mit demselben Profil neu.
Screenshots und ausführliche Berichte bleiben außerhalb des veröffentlichten
Checkouts. Der bestehende CI-Workflow führt Unit- und Syntaxprüfungen aus;
Browserprüfungen benötigen die genannten Entwicklungswerkzeuge.
