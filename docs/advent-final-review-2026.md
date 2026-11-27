# Finale Advent-Überarbeitung · 27.11.2026

Die bestehende Umsetzung wurde überarbeitet. Alle 24 Fragetexte und Formularlinks
entsprechen wortgetreu dem finalen Auftrag. Beabsichtigte oder ungewöhnliche
Schreibweisen, fehlende Leerzeichen und Anführungszeichen wurden nicht korrigiert.
SHA-256-Referenzen in `tests/fixtures/advent-final-2026.json` prüfen beide Felder
unabhängig für jeden Tag. Die zentrale private Redaktionsdatei bleibt außerhalb
des veröffentlichten Checkouts; Tagesdateien werden daraus exportiert.

## Änderungen

- `data/advent/days/`: finale Fragen, 24 echte Forms-Links, reduzierte Hinweise.
- `data/advent/items/`: redundante Begleittexte entfernt, Funkcode aktualisiert.
- `js/advent-ui.js`, `js/advent-puzzles.js`, `js/advent-hunt.js`: kompakte
  Fortschrittsangaben, reduzierte Funddialoge/Karten, Formularbuttons unabhängig
  vom Sammelfortschritt. Zugängliche Namen bleiben erhalten.
- `js/advent-calendar.js`, `css/advent-hunt.css`, `pages/weihnachtskalender.html`:
  vier korrekt zugeordnete Themenwochen mit jeweils sechs Türchen, weniger
  Begleittext und passende Farbtöne im vorhandenen Design.
- Tests und Pflegeanleitungen an die finalen Inhalte angepasst.

Alle 19 IDs und Fundorte sowie die gespeicherten Inventardaten und Illustrationen
bleiben unverändert. Weihnachtsbrief, Mikrofonhinweis und finale Weihnachtsbotschaft
sind unverändert erhalten. Der bereits auf main aktivierte Demo-Schalter bleibt
aktiv; für reguläre Berliner Tagesfreigaben `ADVENT_UNLOCK_ALL = false` setzen.

## Vigenère-Konvention

Der vorgegebene Funkcode `CXHLJZXHES` wurde unverändert übernommen. Er passt mit
**A = 1** zur internen Referenz. Die manuelle Tabelle verwendet daher
`(Zeile + Spalte + 1) mod 26`. Die Standardkonvention A = 0 ergäbe einen Versatz
von einem Buchstaben. Keine automatische Entschlüsselung oder Antwortvalidierung
wurde ergänzt; die interne Referenz bleibt privat.

## Validierung

- 31 Python- und 30 Node-Tests sowie JavaScript-Syntaxprüfung bestanden.
- 21 Browser-Szenarien, alle 19 echten Fundstücke und 124 Layoutprüfungen bestanden.
- Alle 24 tatsächlichen Formularziele mit neuen Tabs und `noopener` geprüft,
  ohne Antworten zu senden; der Google-Aufruf wurde im Test abgefangen.
- Berliner Tagesgrenzen, zukünftige Sperren im Datumsmodus, Inventar nach Reload,
  Browserneustart und in mehreren Tabs geprüft.
- Scoped axe-core-Prüfungen der neuen Bereiche: keine bestätigten Verstöße;
  unvollständige Befunde und Screenshots zusätzlich geprüft. Keine vollständige
  WCAG-Zertifizierung.

Die ARIA-Referenzen der Türchen wurden manuell kontrolliert: alle 24 verweisen
auf denselben vorhandenen nativen Dialog. axe kann diese Zuordnung bei einem
geschlossenen Dialog teilweise nicht automatisch beurteilen.

Direkter externer Abruf von Google Forms wurde von der Cloud-Netzwerkregel
mit HTTP 403 blockiert. Die Zielzuordnung und die Browser-Tab-Öffnung aller 24
Links sind geprüft; der aktuelle Inhalt oder die Freigabeeinstellungen der
Google-Formulare konnten hier nicht direkt verifiziert werden.

Die Website benötigt keinen Produkt-Build, TypeScript-Compiler oder Linter.
Vorhandene Unit-, Syntax- und Browserprüfungen wurden ausgeführt. Es wird kein
bereits erfolgter GitHub-Actions-Lauf behauptet.
