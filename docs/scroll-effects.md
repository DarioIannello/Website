# Gemeinsame Scrolleffekte

Die Website bleibt eine statische Website mit 17 HTML-Dokumenten. Der
wiederverwendbare `src/scroll/SmoothScrollProvider.jsx` verwendet `ReactLenis`
und `useLenis` aus dem offiziellen Einstiegspunkt `lenis/react`. Alle Dokumente
laden dieselben lokalen Assets und mounten eine leere React-Insel nach ihrem
Inhalt. Inhalt, Farben, Typografie, Routen und Adventsdaten bleiben erhalten.

Es gibt bisher kein Next.js-Root-Layout, keine TypeScript-Konfiguration und
keine serverseitig gerenderte React-Anwendung. Deshalb erfolgt keine
Framework-Migration. Der Provider ist als Client Component markiert; er greift
erst in Effects auf Browser-APIs zu und kann seine Kinder auch auf dem Server
rendern. Die bestehende HTML-Seite wird nicht hydriert oder durch React ersetzt.
Ein SSR-Test prüft den Provider ohne `window` und `document`.

## Architektur und Verhalten

- `SmoothScrollProvider.jsx`: Eine offizielle Root-Lenis-Instanz pro Dokument,
  automatischer RAF-Takt, weiches Mausrad mit `lerp: 0.1`. Touch bleibt nativ
  (`syncTouch: false`), einschließlich der Trägheit des jeweiligen Geräts.
- `index.jsx`: Einmaliger Mount, Schutz gegen doppelte Bundle-Ausführung,
  Aufräumen beim Verlassen und Weiterverwendung beim Back/Forward Cache.
- `controller.js`: IntersectionObserver für einmalige Reveals, versetzte
  Kartengruppen, kleine Parallax-Bewegungen und der bestehende Fortschrittsbalken.
  Der Scrollfortschritt löst keine React-Renders aus. Geometrie wird bei Größen-
  und Inhaltsänderungen gemessen; Bildschirmupdates werden in einem RAF gebündelt.
- `scroll.css`: Überschriften bewegen sich höchstens 8 px, Karten 10 px und
  Fließtext 6 px. Bilder blenden mit einer minimalen Skalierung ein. Die
  Kartengruppen sind um höchstens 140 ms versetzt. Bereits sichtbare Inhalte
  werden beim Start nicht ausgeblendet.

Parallax ist auf ausgewählte Illustrationen und Logos begrenzt: maximal 10 px,
verschiedene Geschwindigkeiten, nur ab 1024 px mit präzisem Zeiger. Body,
Sticky-Header, Karussells, historische Zeitleiste, Fundstücke, Inventar und
PDF-Container bekommen keine transformierten Scroll-Wrapper. Horizontale
Scrollbereiche und Umschalt-Mausradbewegungen bleiben nativ.

Interne Anker erhalten URL-Hash, Browser-Historie und Tastaturfokus. Der Abstand
berücksichtigt den tatsächlichen Sticky-Header. Ziele außerhalb eines offenen
Dialogs schließen diesen vor der Navigation. Normale Seitenwechsel und die
native Wiederherstellung der Scrollposition bleiben erhalten; der Provider
setzt weder die Position beim Start auf null noch `history.scrollRestoration`.

Offene native Dialoge und die mobile Navigation sperren den Seiten-Scroll.
Verschachtelte Dialog-, Menü- und Tabellenbereiche bleiben nativ bedienbar.
PDF-Iframes behalten ihre Pointer-Ereignisse auch während einer Scrollbewegung.
Eine Tastatureingabe beendet eine laufende Trägheitsbewegung vor der nativen
Aktion. Die alten Fly-in- und CSS-View-Timeline-Effekte werden für verwaltete
Elemente deaktiviert, damit sie nicht mit dem Provider konkurrieren.

`prefers-reduced-motion`, Datensparmodus und der vorhandene Stillmodus der
Weihnachtsanimationen deaktivieren Lenis, Reveal und Parallax.
Eine Änderung der Bewegungseinstellung wird sofort berücksichtigt; sämtliche
Inhalte bleiben sichtbar. Ohne JavaScript bleibt die Seite statisch lesbar.

Zur Diagnose steht `window.KRLScroll` bereit: `ready`, `lenis`, `motionEnabled`,
`refresh()` und `destroy()`. Bei eigenen programmatischen Scrollbewegungen
`KRLScroll.lenis?.scrollTo(ziel)` verwenden; im nativen Modus auf `scrollIntoView`
zurückfallen. Für zusätzliche innere Scrollbereiche kann
`data-lenis-prevent` gesetzt werden.

## Abhängigkeiten und Build

Es gab bisher keinen Paketmanager und keine Animationsbibliothek im Projekt.
Nun wird npm mit Lockfile verwendet:

| Paket | Version | Zweck |
| --- | --- | --- |
| `lenis` | 1.3.29 | Offizielle React-Integration und Scrollphysik |
| `react` | 19.3.1 | Gemeinsamer Client-Provider |
| `react-dom` | 19.3.1 | Mount der React-Insel |
| `esbuild` (Entwicklung) | 0.28.2 | Lokaler Produktions-Build aus JSX und CSS |

GSAP oder weitere Animationspakete werden nicht benötigt. Der Build enthält
Produktionsversionen der Bibliotheken und lädt weder React noch Lenis von
einem CDN. Lizenzhinweise stehen in `js/scroll-provider.js.LEGAL.txt` und
`resources/licenses/scroll-dependencies.txt`.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run build
npm run check:build
```

Der Build erzeugt `js/scroll-provider.js`, `css/scroll-provider.css`, Lizenztexte
und `data/scroll-build.json`, und hält die Einbindung in allen HTML-Dokumenten
einheitlich. Diese Dateien zusammen mit den Quellen einchecken. `check:build`
prüft reproduzierbar auf veraltete Dateien, ohne sie zu überschreiben.
Nach einem Advent-HTML-Export `npm run build` erneut ausführen.

`dist/` enthält ausschließlich öffentliche Website-Dateien. Abhängigkeiten,
Entwicklungsquellen, Tests und private Redaktionsdateien werden nicht kopiert.
Bestehende Deployments aus dem Repository-Root funktionieren auch mit den
eingecheckten Assets. Für einen Build auf dem Hosting-Anbieter `npm run build`
und `dist` als Veröffentlichungsordner einstellen.

Das gemeinsame JavaScript-Bundle ist ungefähr 79 KB gzip groß, das CSS unter
1 KB gzip. Ein festes Budget von 100 KB gzip für das JavaScript wird im Build
und im Test geprüft. Tatsächliche Übertragungsgrößen hängen von der
Kompression des Hostings ab; gemessene Felddaten zu Core Web Vitals liegen
hier nicht vor.

## Prüfungen

```sh
npm test
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/serve.py --directory dist --port 3001
# In einem zweiten Terminal mit Python Playwright und Chromium:
python3 tests/scroll_browser.py --base-url http://127.0.0.1:3001
python3 tests/browser_audit.py --base-url http://127.0.0.1:3001
```

Die Node-Tests prüfen unter anderem den SSR-fähigen Provider, das Bundle-Budget
und genau eine Einbindung pro HTML-Dokument. Die Scroll-Browserprüfung prüft
Trägheit, Reveals, Stagger, Parallax, Anker und Fokus, Tastatur, Browser-Zurück,
Cleanup, native Touchgesten, Menü, Dialoge, verschachtelte Tabelle, PDF-Iframes,
reduzierte Bewegung und Datensparmodus. Der bestehende Website-Audit prüft
alle Routen in sieben Breiten und zwei saisonalen Darstellungen sowie die
Adventsfunktionen. Formularaufrufe werden abgefangen; es werden keine
Antworten abgesendet.

GitHub Actions installiert die fixierten Abhängigkeiten, prüft die generierten
Assets und den Produktions-Build sowie die vorhandenen Python-/Node-Tests.
Die Browserprüfungen benötigen eine zusätzliche lokale Playwright-Installation.
Die Browserprüfung hier erfolgt in Chromium; eine Prüfung auf physischen
iOS-/Safari-Geräten bleibt eine sinnvolle Ergänzung.

### Lokaler Nachweis vom 27. November 2026

- Installation aus dem Lockfile, Produktions-Build und `check:build` erfolgreich.
- 33 Python- und 33 Node-Testfälle erfolgreich, einschließlich SSR ohne Browser.
- 20 Scroll-Browserszenarien erfolgreich; keine JavaScript-/React- oder lokalen
  HTTP-Fehler. Dazu gehören direkte Hash-Links und die Darstellung ohne JavaScript.
- 238 Layoutkombinationen auf allen 17 Routen, von 320 bis 1920 px in normaler
  und weihnachtlicher Darstellung: keine Layout- oder Navigationsfehler.
- Bestehende Advent-Integration mit allen 17 echten Fundstücken und 24
  Formularzuordnungen erfolgreich; 115 zusätzliche Layoutprüfungen.
- Sichtprüfung von Desktop-Startseite und mobiler Icons-Seite durchgeführt.

Der optionale axe-Audit endet mit zwei bestehenden Kontrastbefunden am
`.lmu-nav`-Link auf `/lmu`, jeweils bei 1440 px: 3,82:1 im Wintermodus und
4,08:1 im normalen Modus statt 4,5:1. Ein gezielter Vergleich mit vollständig
deaktivierten Scroll-Assets bestätigt dieselben Befunde und Farben. Die
Designfarben bleiben gemäß Auftrag erhalten. Der Audit liefert außerdem
Elemente zur manuellen Nachprüfung; daraus wird keine vollständige
WCAG-Konformität abgeleitet.

TypeScript- und Next.js-Buildprüfungen sind im vorhandenen JavaScript-/HTML-
Projekt nicht anwendbar. Der tatsächliche statische Produktions-Build und der
isolierte SSR-Test des React-Providers wurden ausgeführt. Es gibt keine
serverseitige React-Hydration der bestehenden Dokumente.
