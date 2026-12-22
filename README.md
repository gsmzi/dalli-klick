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
