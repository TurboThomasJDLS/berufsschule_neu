# Berufsschul-Bau

Ein kleines Browser-Spiel zum Aufbau einer neuen Berufsschule. Du verwaltest Budget, Schüler und Ruf und baust Fachbereiche für Holz, Metall, Garten, Frisör, Elektrik und Küche.

## Spiel starten

Öffne `index.html` in einem aktuellen Browser. Es ist kein Build-Schritt und keine Installation externer Abhängigkeiten nötig.

## Spielregeln

1. Wähle links einen Fachbereich im Bauplan aus.
2. Klicke auf ein freies Grundstück im Campus, um ihn zu bauen.
3. Schließe einen Tag ab, um Schülerwachstum, Einnahmen und Betriebskosten zu berechnen.
4. Klicke auf einen gebauten Fachbereich, um ihn zu erweitern oder abzureißen.
5. Alle vier Tage tritt ein Zufallsereignis ein.

Das Schulziel ist erreicht, wenn alle sechs Fachbereiche aufgebaut sind, mindestens 80 Schüler die Schule besuchen und der Ruf bei mindestens 75 liegt. Ab einem Schuldenstand unter -1.000 € ist das Spiel beendet.

Der Fortschritt wird automatisch im `localStorage` des Browsers gespeichert. Über **Neu starten** kannst du eine neue Schule beginnen.

## Fachbereiche

| Fachbereich | Baukosten | Grundkapazität | Einnahmen pro Schüler und Tag |
| --- | ---: | ---: | ---: |
| Holz | 900 € | 14 | 22 € |
| Metall | 1.100 € | 12 | 26 € |
| Garten | 800 € | 12 | 18 € |
| Frisör | 950 € | 10 | 24 € |
| Elektrik | 1.200 € | 12 | 28 € |
| Küche | 850 € | 10 | 20 € |

Jede Erweiterung erhöht die Kapazität und die Einnahmen pro Schüler. Beim Abriss werden 30 % der Baukosten erstattet.

## Entwicklung

Für die Tests wird Node.js mit `node:test` benötigt.

```bash
npm test
npm run check
```

- `index.html` und `styles.css` enthalten die Oberfläche.
- `game.js` verbindet die Oberfläche mit den Spielaktionen.
- `logic.js` enthält die testbare Spiellogik.
- `tests/` enthält Unit- und Durchspiel-Tests.
