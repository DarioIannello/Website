# Katzes Racing League

Statische KRL-Website mit HTML, CSS und JavaScript. Der gemeinsame
Smooth-Scroll-Provider verwendet die offizielle React-Integration von Lenis.
Seine fertigen Assets sind eingecheckt: Zum lokalen Ausliefern reicht Python.
Python 3.12 und Node 24 werden für Entwicklung und Prüfungen verwendet.

```sh
python3 scripts/serve.py --port 3000
```

Der Entwicklungsserver unterstützt die vorhandenen öffentlichen Routen aus
`_redirects`, einschließlich `/weihnachtskalender`. Nach Änderungen an der
Routendatei den Server neu starten; HTML/CSS/JS werden direkt aus dem Checkout
ausgeliefert.

Nach Änderungen unter `src/scroll/` und nach HTML-Exporten:

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm run check:build
python3 scripts/serve.py --directory dist --port 3001
```

`npm run build` erzeugt die gemeinsamen JS-/CSS-Dateien, bindet sie einmal in
alle öffentlichen HTML-Seiten ein und erstellt das statische Deployment unter
`dist/`. Die [Scroll-Dokumentation](docs/scroll-effects.md) beschreibt Architektur,
Bedienung, Abhängigkeiten und Browserprüfungen.

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'
npm test
```

Christmas Edition und Adventsjahr: [`js/site-config.js`](js/site-config.js).
Der Adventskalender enthält 24 Fragen und eine Schnitzeljagd mit 14 Fundstücken.
[`data/advent-questions.js`](data/advent-questions.js) enthält nur den öffentlichen
Index; Fragen und Hinweise werden nach der Datumsprüfung einzeln geladen.
Die zentrale Redaktionsdatei für Inhalte, Fundorte und **24 eigene Formularlinks**
wird privat außerhalb dieses veröffentlichten Checkouts aufbewahrt. Die
[Advent-Dokumentation](docs/advent-hunt.md) erklärt Export, Pflege, Datumssimulation,
Tests und die Grenzen der statischen Freigabe.

Die [Bedienungs- und Entwicklungsdokumentation](docs/christmas-wonderland.md)
erklärt Gestaltung, Datumsfreigabe, Browserprüfungen und die notwendigen
serverseitigen Erweiterungen für ein späteres echtes Gewinnspiel.
Der [Design- und Technikbericht](docs/design-audit-2026.md) dokumentiert Befunde
und durchgeführte Prüfungen.
