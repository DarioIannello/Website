# Katzes Racing League

Statische KRL-Website mit HTML, CSS und JavaScript. Kein Build und keine
npm-/pip-Abhängigkeiten für die Website oder ihre Unit-Tests erforderlich.
Python 3.12 und Node 24 werden für Entwicklung und Prüfungen verwendet.

```sh
python3 scripts/serve.py --port 8000
```

Der Entwicklungsserver unterstützt die vorhandenen öffentlichen Routen aus
`_redirects`, einschließlich `/weihnachtskalender`. Nach Änderungen an der
Routendatei den Server neu starten; HTML/CSS/JS werden direkt aus dem Checkout
ausgeliefert.

```sh
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'
node tests/christmas-theme.test.cjs
node tests/advent-calendar.test.cjs
```

Christmas Edition und Adventsjahr: [`js/site-config.js`](js/site-config.js).
Die 24 leeren Fragenplätze stehen in
[`data/advent-questions.js`](data/advent-questions.js).

Die [Bedienungs- und Entwicklungsdokumentation](docs/christmas-wonderland.md)
erklärt Gestaltung, Datumsfreigabe, Browserprüfungen und die notwendigen
serverseitigen Erweiterungen für ein späteres echtes Gewinnspiel.
Der [Design- und Technikbericht](docs/design-audit-2026.md) dokumentiert Befunde
und durchgeführte Prüfungen.
