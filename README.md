# Dalli Klick Modern

Bilderrätsel für Klassen, Teams und Partys: Ein Motiv wird Schritt für Schritt aufgedeckt, alle rufen rein, wer es zuerst erkennt, bekommt die Punkte. Je früher, desto mehr Punkte (20 bis 1).

## Starten

```bash
npm install
npm run dev
```

Für den Einsatz ohne Entwicklungsserver:

```bash
npm run build
```

Danach `dist/index.html` im Browser öffnen (die Bilder liegen in `dist/bilder`).

### Online über GitHub Pages

Der Workflow `.github/workflows/pages.yml` baut das Spiel bei jedem Push auf `main` und veröffentlicht es. Einmalig nötig: im Repository unter *Settings → Pages* bei *Source* „GitHub Actions“ wählen. Danach läuft es unter `https://<benutzer>.github.io/<repository>/`.

## Mit Handy und Fernseher

### Handy als Steuerung (Google Cast)

Der Fernseher zeigt das Bild und den Punktestand, das Handy zeigt die Lösung und alle Knöpfe. Geht mit Chrome auf Android und einem Fernseher, der Google Cast unterstützt. Auf dem iPhone gibt es das in keinem Browser.

1. Handy und Fernseher ins selbe WLAN bringen und die Spielseite am Handy in Chrome öffnen.
2. „📺 Mit Fernseher verbinden“ antippen und den Fernseher auswählen.
3. Spiel starten. „Aufdecken“ zeigt den nächsten Schritt, ein Tipp auf ein Team vergibt die Punkte. Die Töne kommen vom Fernseher.

Wird die Verbindung getrennt, läuft das Spiel mit demselben Stand auf dem Handy weiter. Eigene Bilder schickt das Handy verkleinert an den Fernseher.

**Einmalig einrichten:** Google verlangt eine Anmeldung des Spiels.

1. In der [Google Cast SDK Developer Console](https://cast.google.com/publish) registrieren (5 US-Dollar Gebühr).
2. Eine neue Anwendung vom Typ „Custom Receiver“ anlegen, als Adresse `https://<benutzer>.github.io/<repository>/?role=tv`.
3. Die Anwendung veröffentlichen. Zum Testen vorher reicht es, den Fernseher dort mit seiner Seriennummer als Testgerät einzutragen.
4. Die angezeigte App-ID in `src/castConfig.js` eintragen und pushen. Ohne App-ID erscheint der Knopf nicht, und es wird nichts von Google geladen.

Zum Ausprobieren ohne Fernseher `npm run dev` starten und zwei Tabs öffnen: `/?cast-sim` in Handygröße und `/?role=tv&cast-sim` als Fernseher.

### Bildschirm spiegeln

1. Die Spielseite am Handy öffnen. Kleine Bildschirme bekommen automatisch eine Ansicht zum Antippen.
2. Handy und Fernseher ins selbe WLAN bringen und den Bildschirm spiegeln. Android: „Smart View“, „Bildschirm übertragen“ oder „Streamen“. iPhone: „Bildschirmsynchronisierung“ (braucht AirPlay oder Apple TV).
3. Spiel starten und das Handy quer halten. Aufs Bild tippen deckt auf, auf ein Team tippen vergibt die Punkte, ☰ öffnet das Spielmenü.

Für Vollbild auf dem iPhone in Safari „Teilen“ → „Zum Home-Bildschirm“ wählen und das Spiel von dort starten. Da der Fernseher dasselbe zeigt wie das Handy, erscheint die Lösung dort erst, wenn das Bild ganz aufgedeckt ist.

## Spielablauf

1. Auf der Startseite Modus, Schritte und Teams einstellen und „Spiel jetzt starten“ klicken.
2. Hauptfenster auf den Beamer legen. Die **Spielleiter-Konsole** (Knopf „Konsole“) zeigt Lösung, nächstes Bild und alle Steuerknöpfe und gehört auf den eigenen Bildschirm.
3. Nach dem letzten Bild (oder über „Finale“) folgt die Siegerehrung.

Punktestand, Bildreihenfolge und Einstellungen bleiben beim Neuladen der Seite erhalten. „Neues Spiel“ setzt die Punkte zurück.

## Tasten

| Taste | Funktion |
| --- | --- |
| Leertaste | Nächster Schritt; ist das Bild aufgedeckt: nächstes Bild |
| A, B, C, D, E, G, H, I | Punkte an das Team mit dieser Taste |
| L | Sofort auflösen |
| N | Nächstes Bild (nach dem letzten: Finale) |
| R | Aktuelles Bild neu verdecken |
| P | Automatisches Aufdecken pausieren/fortsetzen |
| M | Ton an/aus |
| F | Vollbild |
| Strg + Z | Letzte Punktevergabe rückgängig |
| Esc | Finale schließen |

## Aufdeck-Modi

- **Zufälliges Raster**: Kacheln an zufälligen Stellen
- **Tortenstücke**: radiale Segmente
- **Spirale**: von außen nach innen oder umgekehrt
- **Zoom-out**: startet stark vergrößert und zoomt heraus
- **Nur Unschärfe**: ganzes Bild, grob verpixelt, wird schärfer

## Eigene Bilder

- Im Spiel über „Eigene Bilder hochladen“ (gelten nur bis zum Neuladen), oder
- dauerhaft als Datei in `public/bilder/` ablegen. Der Lösungsbegriff wird aus dem Dateinamen gebildet (`dalli_red_fox_123.webp` → „Rotfuchs“); eigene Übersetzungen stehen in `GERMAN_IMAGE_TRANSLATIONS` in `src/App.jsx`.

Bilder über 3840 × 2160 werden beim Laden automatisch verkleinert. Für die mitgelieferten Bilder reichen 1024–1920 px, gespeichert als WebP.
