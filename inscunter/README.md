# inscunter

Prototyp einer App, in der sich alles um echte Treffen dreht. «inscunter» ist Rätoromanisch und heisst Begegnung.

Menschen mit einem gemeinsamen Interesse verabreden sich, treffen sich und posten kurze Reels davon. Für alle Interessen: vom Gipfel über die Garage bis zum Jass.

## Starten

```
npm install
npm run dev        # Entwicklung, http://localhost:5173
npm test           # Regeln, Aktionen und Speicher prüfen
npm run build      # Typen prüfen und nach dist/ bauen
npm run artifact   # dist/ als claude.ai-Artifact verpacken (artifact/)
```

## Was der Prototyp kann

- **Profil erstellen**: Name, Benutzername, Foto, Alter, Interessen mit Niveau, Region, freie Tage. Später bearbeiten.
- **Reels**: ein Reel pro Bildschirm, wischen von einem zum nächsten. Mehrere Bilder pro Reel (tippen links/rechts), Videos, Herz per Doppeltipp, «Ich komm mit». Der Feed zeigt, was heute war, und hört dann auf.
- **Hochladen**: bis zu 8 Fotos oder Videos pro Reel, Text, Ort, Treffen, Gruppe. Dateien bleiben auf dem Gerät.
- **Heute**: eine Einladung pro Tag, die nächste Abmachung mit Countdown, das Wochenende.
- **Treffen**: zusagen, Warteliste, absagen, Treffen-Chat, Check-in, eigenes Treffen anlegen.
- **Entdecken**: Karte der Region Chur mit Treffen und Orten, Suche nach Leuten, Gruppen und Orten, Ort-Seiten mit Reels.
- **Gruppen**: beitreten, gründen (höchstens 12 Leute), Album, Gruppen-Chat.
- **Nachrichten**: Treffen- und Gruppen-Chats. Direkt schreiben erst nach einer Begegnung.
- **Einstellungen**: Bildschirmzeit mit Tagesziel, Modus Draussen, Ruhe von 22 bis 7 Uhr, Notfallkontakt.

## Was simuliert ist

Es gibt keinen Server. Alles, was man anlegt, liegt im Browser (IndexedDB) und bleibt auf dem Gerät.

- Menschen, Gruppen, Treffen und Chats der Beispiel-Welt sind erfunden. Die Orte sind echt. Die Zeiten werden beim Start relativ zu «jetzt» berechnet, und die Welt richtet sich nach der Jahreszeit.
- In Chats antwortet nach kurzer Zeit eine Beispiel-Person mit einem vorbereiteten Satz (`src/app/demo.ts`).
- Der Check-in passiert per Knopf statt durch aneinandergehaltene Handys.
- «Melden» und Kontaktanfragen zeigen nur eine Bestätigung.

## Aufbau

```
src/domain   Typen und Regeln, ohne Browser und ohne React (getestet in tests/)
src/app      Zustand, Aktionen, Abfragen
src/infra    Speicher (IndexedDB mit Ersatz im Arbeitsspeicher), Bild- und Video-Vorbereitung
src/data     Beispiel-Welt, Karte, Bildnachweise
src/ui       Oberfläche: Gerüst, Bausteine, Bildschirme, Styles
```

Die Abhängigkeiten zeigen nach innen: `ui` → `app` → `domain`. `domain` kennt nichts ausser sich selbst.

Die Regeln der App («menschlich statt süchtig») stehen als reine Funktionen in `src/domain/rules.ts`: Feed-Reihenfolge und Feed-Ende, Ruhezeit, Warteliste, Nachrichten erst nach einer Begegnung, Altersregel, höchstens 3 Mitteilungen pro Tag.

## Gestaltung

Farben aus dem Logo: blaue Stunde im Schnee. Rot bedeutet in der ganzen App nur eines: ein Treffen. Schrift für Überschriften und grosse Zahlen: Bricolage Grotesque. Alle Farben sind Tokens in `src/ui/styles/base.css`, hell und dunkel.

## Bilder und Karte

Fotos und Videos der Beispiel-Reels stammen von Wikimedia Commons (CC0, gemeinfrei, CC BY, CC BY-SA). Autorinnen, Autoren, Lizenzen und Änderungen stehen in `src/data/media-credits.json` und in der App unter Einstellungen → Bildnachweise. Karte: © swisstopo.
