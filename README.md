# Berufsschul-Bau

Ein Browser-Spiel zum Aufbau einer neuen Berufsschule mit Management und Jump-&-Run. Du verwaltest Budget, Schüler und Ruf, baust Fachbereiche und sammelst mit kurzen Läufen Geld für die Schule.

## Spiel starten

Öffne `index.html` in einem aktuellen Browser. Es ist kein Build-Schritt und keine Installation externer Abhängigkeiten nötig.

## Spielregeln

1. Wähle einen Fachbereich im Bauplan und anschließend ein freies Grundstück.
2. Baukosten steigen mit jedem gewarteten Tag um 10 % des Grundpreises.
3. Starte über **Jump & Run** einmal pro Tag eine 20-sekündige Runde.
4. Springe über Hindernisse und sammle Münzen sowie Baumaterial. Ein Treffer kostet ein Leben; nach drei Treffern endet der Lauf.
5. Münzen sind 20 € und Baumaterialien 40 € pro Stück wert. Die Belohnung geht direkt ins Schulbudget.
6. Steuere den Lauf mit Leertaste, Pfeiltaste nach oben, Tipp auf das Spielfeld oder dem Springen-Button.
7. Schließe einen Tag ab, um Schülerwachstum, Einnahmen und Betriebskosten zu berechnen und einen neuen Lauf freizuschalten.
8. Klicke auf einen gebauten Fachbereich, um ihn zu erweitern oder abzureißen. Alle vier Tage tritt ein Zufallsereignis ein.

Das Schulziel ist erreicht, wenn alle sechs Fachbereiche aufgebaut sind, mindestens 80 Schüler die Schule besuchen und der Ruf bei mindestens 75 liegt. Ab einem Schuldenstand unter -1.000 € ist das Spiel beendet.

Der Fortschritt wird automatisch im `localStorage` des Browsers gespeichert. Über **Neu starten** kannst du eine neue Schule beginnen.

## Fachbereiche

Die Tabelle zeigt die Grundkosten am Tag 1. Spätere Bauten sind teurer.

| Fachbereich | Grundkosten | Grundkapazität | Einnahmen pro Schüler und Tag |
| --- | ---: | ---: | ---: |
| Holz | 900 € | 14 | 22 € |
| Metall | 1.100 € | 12 | 26 € |
| Garten | 800 € | 12 | 18 € |
| Frisör | 950 € | 10 | 24 € |
| Elektrik | 1.200 € | 12 | 28 € |
| Küche | 850 € | 10 | 20 € |

Jede Erweiterung erhöht die Kapazität und die Einnahmen pro Schüler. Beim Abriss werden 30 % der gezahlten Baukosten erstattet.

## Entwicklung

Für die Tests wird Node.js mit `node:test` benötigt.

```bash
npm test
npm run check
```

- `index.html` und `styles.css` enthalten die Oberfläche.
- `game.js` verbindet das Management mit den Spielaktionen.
- `logic.js` enthält Baukosten, Wirtschaft und Lauf-Belohnungen.
- `runner.js` enthält die testbare Jump-&-Run-Physik.
- `runner-ui.js` enthält Canvas-Darstellung und Touch-Steuerung.
- `tests/` enthält Unit-, Minispiel- und Durchspiel-Tests.
