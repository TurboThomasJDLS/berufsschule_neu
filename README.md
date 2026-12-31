# Kreisbau-Simulator 2027

Ein Browser-Spiel zum Aufbau einer neuen Berufsschule mit Management und dem Mini-Spiel „Geld & gute Argumente“. Du verwaltest Budget, Schüler und Ruf, baust Fachbereiche, sammelst mit kurzen Läufen Geld und löst mitten im Spiel einen Standortkonflikt.

## Spiel starten

Öffne `index.html` in einem aktuellen Browser. Es ist kein Build-Schritt und keine Installation externer Abhängigkeiten nötig.

## Spielregeln

1. Die sechs Fachbereiche kosten zusammen **65.000.000 €**. Du startest mit **21.000.000 €**.
2. Der Campus hat sechs Grundstücke. Wähle einen Fachbereich im Bauplan und anschließend ein freies Grundstück.
3. Baukosten steigen mit jedem gewarteten Tag um 10 % des Grundpreises.
4. Starte über **Geld & gute Argumente** einmal pro Tag eine 20-sekündige Runde.
5. Springe über Hindernisse und sammle Münzen sowie gute Argumente. Ein Treffer kostet ein Leben; nach drei Treffern endet der Lauf.
6. Münzen sind 224.138 € und gute Argumente 448.276 € pro Stück wert. Die Belohnung geht direkt ins Schulbudget.
7. Steuere den Lauf mit Leertaste, Pfeiltaste nach oben, Tipp auf das Spielfeld oder dem Springen-Button.
8. Schließe einen Tag ab, um Schülerwachstum, Einnahmen und Betriebskosten zu berechnen und einen neuen Lauf freizuschalten.
9. Klicke auf einen gebauten Fachbereich, um ihn zu erweitern oder abzureißen. Alle zwei Tage tritt ein Zufallsereignis ein; die Blechhalle ist bereits an Tag 6 terminiert. Jedes Ereignis erfordert eine Entscheidung zwischen Annehmen und Ablehnen; bei der Blechhalle kannst du die moderne Berufsschule beibehalten. Ereignisse erscheinen zusätzlich als Benachrichtigung.
10. **Ab Tag 8 wird der Standort in Frage gestellt.** Du kannst ihn für 5.603.448 € und 3 Ruf sichern oder Verhandlungen ohne Zahlung führen und 10 Ruf verlieren. Bis zur Entscheidung sind weitere Spielaktionen blockiert.

Beim ersten Start und bei **Neu starten** werden die Spielregeln angezeigt. Über **Spielregeln** kannst du sie jederzeit erneut öffnen.

Das Schulziel ist erreicht, wenn alle sechs Fachbereiche aufgebaut sind, mindestens 80 Schüler die Schule besuchen und der Ruf bei mindestens 75 liegt. Ab einem Schuldenstand unter -11.206.897 € ist das Spiel beendet.

Der Fortschritt wird automatisch im `localStorage` des Browsers gespeichert. Über **Neu starten** kannst du eine neue Schule beginnen. Ein noch unberührter Spielstand mit 15.000.000 € wird auf 21.000.000 € aktualisiert.

## Fachbereiche

Die Tabelle zeigt die Grundkosten am Tag 1. Spätere Bauten sind teurer.

| Fachbereich | Grundkosten | Grundkapazität | Einnahmen pro Schüler und Tag |
| --- | ---: | ---: | ---: |
| Holz | 10.086.207 € | 14 | 246.552 € |
| Metall | 12.327.586 € | 12 | 291.379 € |
| Spenglerei | 8.965.517 € | 12 | 201.724 € |
| Frisör | 10.646.552 € | 10 | 268.966 € |
| Elektrik | 13.448.276 € | 12 | 313.793 € |
| Küche | 9.525.862 € | 10 | 224.138 € |

Jede Erweiterung erhöht die Kapazität und die Einnahmen pro Schüler. Beim Abriss werden 30 % der gezahlten Baukosten erstattet.

## Entwicklung

Für die Tests wird Node.js mit `node:test` benötigt.

```bash
npm test
npm run check
```

- `index.html` und `styles.css` enthalten die Oberfläche.
- `game.js` verbindet das Management, die Standortentscheidung und die Spielaktionen.
- `logic.js` enthält Preise, Wirtschaft, Standortkonflikt und Lauf-Belohnungen.
- `runner.js` enthält die testbare Physik des Mini-Spiels.
- `runner-ui.js` enthält Canvas-Darstellung und Touch-Steuerung.
- `tests/` enthält Unit-, Minispiel- und Durchspiel-Tests.
