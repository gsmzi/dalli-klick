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

### Handy als Steuerung

Der Fernseher zeigt das Bild und den Punktestand, das Handy zeigt die Lösung und alle Knöpfe. Geht mit Android und iPhone, ohne App und ohne Anmeldung. Der Fernseher braucht einen Internet-Browser, sonst geht auch ein PC am Fernseher.

1. Am Fernseher im Browser die Spielseite öffnen. Samsung, LG und Fire TV zeigen gleich den QR-Code. An anderen Geräten „📱 Mit dem Handy steuern“ anklicken oder `?role=tv` an die Adresse hängen.
2. Am Fernseher einmal OK drücken: Das schaltet Vollbild und Ton ein.
3. Den QR-Code mit der Handykamera scannen und auf dem Handy das Spiel starten. „Aufdecken“ zeigt den nächsten Schritt, ein Tipp auf ein Team vergibt die Punkte.

Bricht die Verbindung ab, verbindet sich das Handy von selbst neu. Klappt das nicht, zeigt der Fernseher wieder den QR-Code. Nach „Trennen“ läuft das Spiel mit demselben Stand auf dem Handy weiter. Es steuert immer das Handy, das zuletzt gescannt hat.

**Technik:** GitHub Pages liefert nur Dateien aus, deshalb vermitteln zwei öffentliche MQTT-Dienste gleichzeitig (HiveMQ und EMQX, Liste in `src/tvLink.js`). Spielstand, Teamnamen und eigene Bilder sind Ende-zu-Ende verschlüsselt, der Schlüssel steht nur im QR-Code. Beide Dienste sind für Tests gedacht und garantieren keine Verfügbarkeit. Gebraucht werden Internet und die Ports 8884 oder 8084, die in Schul- und Firmennetzen gesperrt sein können.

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

Mit **Zufalls-Mix** lassen sich mehrere Aufdeckarten auswählen, sodass für jedes Bild zufällig eine davon angewendet wird.

## Eigene Bilder

- Im Spiel über „Eigene Bilder hochladen“ (gelten nur bis zum Neuladen), oder
- dauerhaft als Datei in `public/bilder/` ablegen. Der Lösungsbegriff wird aus dem Dateinamen gebildet (`dalli_red_fox_123.webp` → „Rotfuchs“); eigene Übersetzungen stehen in `GERMAN_IMAGE_TRANSLATIONS` in `src/App.jsx`.

Bilder über 3840 × 2160 werden beim Laden automatisch verkleinert. Für die mitgelieferten Bilder reichen 1024–1920 px, gespeichert als WebP.
