# inscunter

Prototyp einer App, in der sich alles um echte Treffen dreht. «inscunter» ist Rätoromanisch und heisst Begegnung.

Menschen mit einem gemeinsamen Interesse verabreden sich, treffen sich und zeigen kurze Reels davon. Für alle Interessen: vom Gipfel über die Werkstatt bis zum Jass.

Gebaut ist, was im Heft «Gestaltungsprinzipien» (`entscheidungen/gestaltungsprinzipien.pdf`, Fassung 3) gezeichnet ist, und bei drei Wegen der empfohlene. Die Begründungen stehen dort und im UX-Handbuch (`entscheidungen/ux-handbuch.pdf`).

## Starten

```
npm install
npm run dev        # Entwicklung, http://localhost:5173
npm test           # Regeln, Aktionen und Speicher prüfen
npm run build      # Typen prüfen und nach dist/ bauen
npm run artifact   # dist/ als claude.ai-Artifact verpacken (artifact/)
```

## Was der Prototyp kann

Drei Orte, unten als Zeichen ohne Wort: Entdecken, Treffen, Ich.

- **Entdecken**: ein Reel je Bildschirm, hoch und runter von Reel zu Reel, seitwärts durch seine Bilder. Am Schluss die Strecke als Linie ohne Karte. Rechts Herz, Kommentare (mit eigener kurzer Schleife), Merken. Unter dem Namen steht das nächste Treffen der Person. Oben rechts die Suche nach Leuten.
- **Als Gast**: 20 bis 60 Sekunden schauen, dann die Anmeldung. Wer etwas tun will, meldet sich sofort an.
- **Treffen**: die Woche mit dem nächsten Treffen oben, ein Treffen mit Zusage und Absage, der Weg dorthin, nach dem Treffen einmal «Wie war’s?». Selbst einladen mit einem Satz: Die App schlägt Was, Wann und Wo vor.
- **Ich**: dein Bild mit der Bergkette (jedes Treffen ein Gipfel, ein verpasstes ein Tal, das nur du siehst), das Notizbuch und das Gemerkte.
- **Notizbuch**: ein Lederbuch, das aufgeht. Ein Blatt je Treffen: Fotos einkleben, schreiben, zeichnen, alles verschieben. Nur du siehst es, bis du es der Runde zeigst.
- **Reel zeigen**: bis zu acht Fotos oder Videos. Je Bild höchstens drei Vorlagen: Wort, Linie, Kreis. Sie kommen im Reel mit derselben Bewegung wie in der App.

## Was gespielt ist

Es gibt keinen Server. Alles, was man anlegt, liegt im Browser (IndexedDB) und bleibt auf dem Gerät. «Abmelden» löscht es.

- Die Anmeldung ist gespielt: Jeder der drei Knöpfe führt zum Namen, kein fremder Dienst wird gerufen.
- Menschen und Treffen der Beispiel-Welt sind erfunden. Die Zeiten werden beim Start relativ zu «jetzt» berechnet, damit immer etwas ansteht.
- Die Zeiten unter «Hinkommen» sind ein Beispiel, kein Fahrplan.
- Die Strecke am Schluss eines Reels ist gezeichnet, nicht aus einer Uhr gelesen.
- Videos laufen ohne Ton.

## Aufbau

```
src/domain   Typen, Zeit und Regeln, ohne Browser und ohne React
src/app      Zustand, Aktionen, Abfragen
src/infra    Speicher (IndexedDB mit Ersatz im Arbeitsspeicher)
src/data     Beispiel-Welt und Bildnachweise
src/ui       Gerüst (App.tsx), Bausteine (basis.tsx, teile.tsx, bild.tsx), Bildschirme (screens/), ein Stylesheet
tests        Regeln, Zeit, Aktionen gegen die Beispiel-Welt
```

Die Abhängigkeiten zeigen nach innen: `ui` → `app` → `domain`. `domain` kennt nichts ausser sich selbst.

### Eine Quelle für Heft und App

Die Bildschirme sind gezeichnet, nicht gesetzt: Jeder ist eine SVG-Szene aus denselben Bausteinen, mit denen das Heft seine Bilder baut. Das Vite-Plugin in `vite.config.ts` stellt sie als `virtual:zeichnung` bereit, aus `entscheidungen/quelle/kit.js`, `prinzip/a-mass.js` (alle Masse) und `prinzip/b-bilder.js` (alle Bausteine). Wer dort eine Zahl ändert, ändert Heft und App.

Über den Szenen liegt nur, was HTML sein muss: Tippflächen (mindestens 56 Punkt), Felder, Fotos, Videos, Listen zum Scrollen. Die Bühne ist 390 Punkt breit und wächst mit dem Fenster; in einem breiten Fenster steht sie in einem Telefonrahmen.

## Bilder

Fotos und Videos der Beispiel-Welt stammen von Wikimedia Commons (CC0, gemeinfrei, CC BY, CC BY-SA). Urheberinnen, Urheber, Lizenzen und Änderungen stehen in `src/data/media-credits.json` und in der App unter Ich → Bearbeiten → Bildnachweise. Die Fotos zeigen nicht die erfundenen Menschen und oft nicht den genannten Ort.
