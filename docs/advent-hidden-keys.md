# Versteckte Schlüssel · 27.11.2026

Historischer Stand: Die [Überarbeitung vom 28.11.2026](advent-site-refinements.md)
entfernt drei weitere Fundstücke sowie die Suchvoraussetzung von Türchen 10.
Aktuelle Pflegehinweise stehen in [advent-hunt.md](advent-hunt.md).

Die Überarbeitung betrifft ausschließlich die angeforderten Türchen und ihre
Fundmechanik. Die Fragen von 10, 18 und 20 wurden wortgetreu ersetzt. Alle 24
Google-Forms-Ziele und die übrigen 21 Fragen entsprechen unverändert dem aktuellen
main-Stand, einschließlich der dort nachträglich bearbeiteten Frage 4.

- 8, 19 und 24 haben keinen zusätzlichen Hinweis oder Regelwerklink im Türchen.
- 10 verwendet ein einzelnes vertrauliches Strategieblatt statt drei Fundstücke.
  Die manuelle Spaltenfläche erscheint erst nach diesem Fund; ihre Spalten sind
  keine separaten Inventargegenstände.
- 18 behält den USB-Stick mit einem gefundenen Telemetriehinweis. Die Caesar-Hilfe
  und Alphabetreihen wurden entfernt.
- 20 behält das Funkgerät; Hinweis und Vigenère-Tabelle sind erst nach dem Fund
  sichtbar. Die bestehende Konvention A = 1 bleibt erhalten.
- Der historische Pokal wurde auf eine andere bestehende Unterseite versetzt.
  Changelog und Samstagsliga enthalten diesen Gegenstand nicht mehr. Der genaue
  neue Fundort ist ausschließlich in der privaten Übergabe dokumentiert.

## Gemeinsame Formularfreigabe

Die Tageskonfiguration setzt bei 10, 18 und 20 `requiresItemId`. Ohne diesen Fund
erscheinen die Frage, ihr Geheimtext und ein deaktivierter Abgabebutton mit
„Finde zuerst den versteckten Schlüssel.“ Danach erscheinen der Hinweis und
der Link zum unveränderten Formular. Andere Türchen benötigen keinen Fund.
Änderungen im gemeinsamen Inventar aktualisieren offene Türchen auch über Tabs
hinweg. Es gibt keine automatische Entschlüsselung oder Antwortprüfung.

## Inventar und Export

Die Gesamtzahl wird aus der Konfiguration berechnet und beträgt jetzt 17.
Die zwei entfernten Fragment-IDs werden nicht mehr gezählt; alle weiter gültigen
Funde und vorhandenen Local-Storage-Schlüssel bleiben erhalten. Eine vorhandene
manuelle Spaltenreihenfolge wird unter demselben Speicherschlüssel übernommen.
Die neuen Spaltentokens sind ausschließlich UI-Zustand und keine Inventar-IDs.

Der Exporter entfernt nicht mehr konfigurierte Nutzdaten, Platzierungsdateien und
Seitenintegrationen. Die Kennungen weiter verwendeter Seiten bleiben stabil.
Die vollständige Redaktionsdatei, alle Fundorte und die Fundort-PDF bleiben
außerhalb des veröffentlichten Checkouts.

## Prüfungen

33 Python- und 30 Node-Tests sowie die JavaScript-Syntaxprüfung bestehen.
25 Browser-Szenarien prüfen alle 17 realen Funde, 115 Layoutfälle, die 24
Formularziele, die neue Sperre vor/nach dem Fund, Live-Updates über Tabs, Reload,
Browserneustart und die Übernahme eines bisherigen 19-Gegenstände-Inventars.
Die Fragen/Formularlinks werden unabhängig mit freigegebenen Prüfsummen geprüft.
Wiederholter Export und das Entfernen veralteter Dateien sind zusätzlich getestet.

Die vorhandene Website benötigt keinen Produkt-Build oder TypeScript-Compiler.
Der auf main eingestellte Datumsmodus (`ADVENT_UNLOCK_ALL = false`) bleibt
unverändert. Die statischen Hosting-Grenzen aus `advent-hunt.md` gelten weiterhin.
