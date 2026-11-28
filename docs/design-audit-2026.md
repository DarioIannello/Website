# Design- und Technik-Audit – 31. Oktober 2026

## Umfang und Ausgangspunkt

Ausgangspunkt ist Commit `64d402e18b7e981c9039d0b8d74d8076ffaafe09`.
Untersucht wurden alle 15 bestehenden HTML-Seiten, sämtliche Stylesheets und
Skripte, Logo-/Bilddateien, Regeln/PDF-Verweise, Daten, Redirects, Sitemap,
robots.txt, Tests und der vorhandene Kalender-Sync-Workflow. Die neue Kalenderseite
erweitert den Bestand auf 16 öffentliche Seiten.

Die Website verwendet mehrere ältere Seiten-Styles und ein nachgeladenes
gemeinsames Designsystem. Dieses Prinzip wurde beibehalten, statt Inhalte in ein
neues Framework zu übertragen. Gemeinsam genutzte Funktionen sind weiterhin
klassisches JavaScript. Es gibt keine Produkt-Abhängigkeit von Playwright,
axe-core oder einem Paketmanager.

## Behobene Befunde

| Befund | Umsetzung |
| --- | --- |
| Pauschale Mützen lagen unabhängig von den tatsächlichen Logos | Alte Mützenlogik entfernt; runde 656×656-Badges und breite WDL-Wortmarken bekommen passende, getrennte Profile mit Zweigen, Sternen und Lichtern außerhalb des Motivs |
| Weihnachtsgestaltung beschränkte sich auf Schnee und Mützen | Eigene zusammengehörige SVG-Welt, Schlitten mit Santa/vier Rentieren, Lichterketten, Paddock, Figuren, Geschenke, Girlanden, Glocken und saisonale Karten-/Seitenakzente |
| Saisonale Inhalte konnten Layout nachträglich verschieben | Hauptschalter vor Paint, saisonales Quellmarkup per CSS gesteuert, Bildmaße und reservierter Kalenderbereich |
| Mehrere Seiten initialisierten Menü und Fortschrittsleiste zusätzlich inline | Ein gemeinsamer Satz Listener; passive, per Frame gebündelte Fortschrittsanzeige |
| LMU hatte einen verlinkten Dropdown-Elternpunkt ohne mobilen Öffner | Eigenständiger beschrifteter Untermenübutton; ursprünglicher Liga-Link bleibt erhalten |
| Desktop-Untermenü ragte rechts über die Seite | Rechtes Untermenü am rechten Navigationsrand ausgerichtet |
| Lange deutsche Überschriften sprengten kleine WDL-/Endurance-/Impressumsansichten | Angepasste Schriftgrößen, flexible Kontaktkarten und sichere Umbruchregeln bis 320 px |
| Teilweise fehlende Hauptinhaltsbereiche und gleichrangige Kartentitel | Genau ein `main`, benannte Navigationen, passende Unterüberschriften für Teams/Fahrer/Profile, gültige Listenkinder im Changelog |
| Regelwerk-Suche reagierte nur auf Tastendruck | `input`-Ereignis einschließlich Einfügen; verständliche Live-Meldung zur Trefferzahl |
| Footer-/Changelog-Links nur farblich erkennbar; LMU-Teamnamen zu dunkel | Unterstreichungen und hellere, zur Liga passende Textfarbe |
| Interne Verweise führten auf den Produktionshost oder falsche F1-Kurzpfade | Root-relative Links; zwei bestehende Freitag-Verweise auf echte `/f1/...`-Routen korrigiert |
| jQuery wurde geladen, aber nicht benötigt | Entfernt; kein Ersatzframework |
| Externe Schrift und Icon-CDNs machten die Darstellung netzabhängig | Verifizierte lokale Inter-WOFF2 mit Lizenz und eigene SVG-Symbole bzw. vorhandene Social-Logos |
| Große Original-Logos als Favicons/kleine Darstellungen | Kleine PNG-Favicons und responsive WebP-Varianten; originale Dateien bleiben erhalten |
| Adventsroute und Social-Angaben fehlten | Neue kanonische Route, Sitemap-Eintrag, Open Graph/Twitter/Sprachangaben, eigenes PNG-Vorschaubild und fachlich passendes WebPage-JSON-LD |

Die Liga-Akzentfarben bleiben unterscheidbar. Datenreiche Karten, Fahrerfelder,
Tabellen- und Ergebnisgrafiken erhalten keine überlagernden Figuren. Die
Begrüßungsanimation ist nicht interaktiv, erzeugt keine Überbreite und wird nach
ihrem Flug entfernt. Szenen werden proportional gezeigt; offene Türchen behalten
ihre Nummer auch hinter der aufgeklappten Tür.

Originalbilder, Ergebnis-PNGs, PDFs, `data/endurance-events.json` und der Importer
wurden nicht verändert. Inhalte, Namen, Kontaktangaben, historische Meister und
Punktedaten wurden beibehalten; vorhandene gewünschte Entscheidungen wie
ausgeblendete WDL-/LMU-Punktetafeln bleiben erhalten. Die Samstagsliga ist
weiterhin als Archiv erreichbar.

## Tatsächlich ausgeführte Prüfungen

| Prüfung | Ergebnis |
| --- | --- |
| Python unittest: bestehende Regressionen plus Semantik/Assets/Metadaten/SVGs | 24 bestanden |
| Node: zentraler Modus-Schalter | 4 bestanden |
| Node: Berliner Datumsgrenzen, Jahr, Speicher und Fragenkonfiguration | 17 bestanden |
| JavaScript-Syntaxprüfungen | Alle Produktdateien bestanden |
| Alle 16 Routen × 7 Breiten × 2 Modi | 224 Kombinationen ohne Überbreite, Logo-Bounds-Fehler, JS- oder lokale HTTP-Fehler |
| Gezielte Nachprüfungen nach Illustrations-/Performancekorrekturen | Startseite, Kalender und Endurance erneut bei allen 7 Breiten in beiden Modi: 42 Kombinationen bestanden |
| axe-core 4.11.0, WCAG 2 A/AA und 2.1 AA | Keine automatisch festgestellten Verstöße in den geprüften Desktop-/Mobilansichten |
| Kalender im Browser | 30.11., 01.12., 02.12., 10.12., 24.12.2026 und 01.01.2027 korrekt |
| Berliner Mitternacht bei abweichender Browserzeitzone | Freigabe ohne Reload; Tests liefen mit America/Los_Angeles als Browserzeitzone |
| Türchen/Dialog | Gesperrt-Hinweis, 3D-Zustand, Platzhalter, erneutes Öffnen, Escape, Fokus-Rückkehr, Speicherung und alle 24 geöffneten Türen bestanden |
| Frageoberfläche mit ausschließlich testweise injizierten Beispielen | Multiple Choice/Freitext, sichere Textausgabe, deaktivierte Einsendung, keine Antwortspeicherung bestanden |
| Bewegung/Speicher | Einmaliger Sitzungsflug, Pause/Fortsetzen, Bewegungsreduktion, Datensparen und deaktivierter Storage bestanden |
| Bestehende Liga-Funktionen | History-Wechsel, Tastatur-Karussells und Regelwerk-Suche bestanden |
| Mitgelieferter Entwicklungsserver | Alle 16 öffentlichen HTTP-Antworten stimmen mit den Zieldateien überein |

Breiten: **320, 375, 430, 768, 1024, 1440 und 1920 px**. Screenshots wurden u. a.
für Startseite, Kalender, F1-/LMU-Ansichten, geöffnete Türen sowie die korrigierten
kleinen WDL-/Endurance-/Impressumsansichten erstellt und visuell kontrolliert.
Die vollständigen Browserberichte und Screenshots wurden während der Arbeit
außerhalb des Checkouts unter `/tmp/krl-audit-*` und `/tmp/krl-review` erzeugt.

axe markiert in 40 Ansichten des vollständigen Laufs einzelne Kontraststellen
mit Bild-/Verlaufshintergrund als nicht automatisch entscheidbar. Diese sind
von bestandenen automatischen Prüfungen zu unterscheiden. Die Sichtkontrollen
ersetzen keine umfassende Prüfung mit allen Screenreadern oder eine
WCAG-Zertifizierung. Die Inhalte eingebetteter PDFs werden durch einen
Seiten-DOM-Audit nicht geprüft.

## Performance und Grenzen der Messung

Eine gezielte lokale Chromium-Messung nach den Korrekturen erfasste auf Startseite
und Kalender bei 375/1440 px in beiden Modi LCP zwischen **64 und 232 ms** und CLS
zwischen **0 und 0,000018**. Das sind lokale Beobachtungen ohne simuliertes
Mobilfunknetz, keine Core-Web-Vitals-Felddaten und keine Zusage über Produktivwerte.
Die zugehörigen Messwerte stehen in `validation-2026.json`.

Der Kalender benötigt in diesem Lauf etwa **252–293 KB kodierte Ressourcen**
statt zuvor etwa **1,15–1,30 MB**. Dies sind aufsummierte Resource-Timing-Größen,
keine präzise Abrechnung realer Netzwerktransfers. Responsive Varianten und
Favicons ergänzen die Originaldateien; lesbare Ergebnisgrafiken und vorhandene
Animationen wurden nicht pauschal verlustbehaftet konvertiert.

Der neue CI-Workflow enthält dieselben lokal bestandenen Unit-/Integritäts- und
Syntaxbefehle. Ein tatsächlicher GitHub-Actions-Lauf wurde hier nicht ausgeführt.
Die optionale externe Rennkalender-Aktualisierung wurde nicht erneut ausgeführt;
die gespeicherten Daten und der vorhandene Importer bleiben erhalten.

## Bewusste funktionale Grenze

Es existiert kein Gewinnspiel-Backend. UI und deaktivierter Einsendebutton
behaupten keine Teilnahme. Client-Uhr und lokale Freischaltung sind veränderbar;
vertrauliche Fragen und Lösungen müssen später vom Server bis zum zulässigen
Zeitpunkt zurückgehalten werden. Die notwendige Server-Erweiterung und die
Bedienung des zentralen Schalters sind in `christmas-wonderland.md` beschrieben.
