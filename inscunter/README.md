# inscunter

Prototyp einer App, in der sich alles um echte Treffen dreht. «inscunter» ist Rätoromanisch und heisst Begegnung.

Menschen mit einem gemeinsamen Interesse verabreden sich, treffen sich und zeigen kurze Reels davon. Für alle Interessen: vom Gipfel über die Werkstatt bis zum Jass.

Gebaut ist, was im Heft «Gestaltungsprinzipien» (`entscheidungen/gestaltungsprinzipien.pdf`, Fassung 3) gezeichnet ist, und bei drei Wegen der empfohlene. Die Begründungen stehen dort und im UX-Handbuch (`entscheidungen/ux-handbuch.pdf`).

Neuer als das Heft sind der Ort «Start», die Stories, das Konto, der Rundgang, der gemeinsame Server, Lieder und Ton, Stift, Farben und Farbstimmungen im Schnitt und die freien Blätter im Notizbuch. Sie folgen denselben Massen und Bausteinen; im Heft stehen noch drei Orte und die gespielte Anmeldung.

## Starten

```
npm install
npm run dev        # Entwicklung, http://localhost:5173
npm test           # Regeln, Aktionen und Speicher prüfen
npm run build      # Typen prüfen und nach dist/ bauen (ohne Server: alles auf dem Gerät)
npm run build:server   # dasselbe mit dem gemeinsamen Server (siehe «Mit Server»)
npm run artifact   # dist/ als claude.ai-Artifact verpacken (artifact/)
```

## Zwei Arten zu laufen

- **Ohne Server** (`npm run build`): Die Welt ist die kleine Beispiel-Welt aus `src/data/seed.ts`, alles Eigene bleibt im Browser. So läuft das Artifact.
- **Mit Server** (`npm run build:server`): Konto, Beiträge, Stories, Kommentare, Treffen und Hochgeladenes liegen bei Supabase und sind für alle dieselben. Die App arbeitet zuerst auf dem Gerät und gleicht dann ab; ohne Netz startet sie mit dem letzten Stand.

## Mit Server

1. Bei Supabase ein Projekt anlegen.
2. Im SQL-Editor `supabase/migrations/20261204150000_inscunter.sql` ausführen, danach `supabase/seed.sql` (die Beispiel-Welt: 50 erfundene Profile, 121 Beiträge, 25 Treffen).
3. Unter Authentication → Sign In / Providers bei «Email» die Bestätigung per E-Mail ausschalten, solange kein eigener Mail-Versand eingerichtet ist. Unter URL Configuration die Adresse der App als Site URL und als Redirect URL eintragen.
4. Adresse und öffentlichen Schlüssel in `.env.server.local` schreiben:
   ```
   VITE_SUPABASE_URL=https://<projekt>.supabase.co
   VITE_SUPABASE_KEY=<publishable key>
   ```
5. `npm run build:server`, dann `dist/` ausliefern (zum Beispiel über GitHub Pages).

Wer aufräumen darf, steht in der Tabelle `admins` (`insert into admins (user_id) select id from profiles where username = '…'`). Diese Person sieht unter Ich → Bearbeiten die Zeile «Neu von Leuten»: was zuletzt gezeigt wurde, mit «Entfernen».

Google und Apple erscheinen als Knöpfe, sobald sie im Supabase-Projekt eingeschaltet sind (Google: OAuth-Client aus der Google Cloud Console; Apple: Apple-Developer-Mitgliedschaft). Ohne das zeigt die App sie nicht.

Lokal geht es mit `npx supabase start` (Docker); die Angaben dazu gibt `npx supabase status` aus.

## Als App auf dem Telefon

Die ausgelieferte Seite lässt sich auf den Home-Bildschirm legen (`public/manifest.webmanifest`, Icons aus `scripts/make-icons.mjs`). `public/sw.js` behält die Hülle und gesehene Bilder auf dem Gerät: Die App startet dann auch ohne Netz. Der letzte Schritt des Rundgangs und die Zeile «Als App behalten» unter Ich → Bearbeiten sagen, wie es auf dem jeweiligen Gerät geht.

## Was der Prototyp kann

Vier Orte, unten als Zeichen mit Wort: Start, Entdecken, Treffen, Ich. Im Heft steht die Leiste ohne Wort; in den Testrunden fand man die Orte so nicht, deshalb steht das Wort da.

- **Start**: oben die Stories (24 Stunden zu sehen, ohne Zahlen und ohne Antworten), darunter die nächsten Treffen, darunter die Beiträge im Format eines Fotos. Ein Beitrag ist ein Reel; ein Tipp öffnet es gross. Oben rechts das Plus zum Zeigen und die Suche nach Leuten.
- **Entdecken**: ein Reel je Bildschirm, hoch und runter von Reel zu Reel, seitwärts durch seine Bilder. Am Schluss die Strecke als Linie ohne Karte. Rechts Herz, Kommentare (mit eigener kurzer Schleife), Merken. Unter dem Namen steht das nächste Treffen der Person. Oben rechts die Suche nach Leuten.
- **Als Gast**: 20 bis 60 Sekunden schauen, dann das Konto. Wer vorher etwas tun will, bekommt das Blatt sofort und kann es mit «Später» weglegen; ab Sekunde 20 bleibt es stehen.
- **Leute suchen**: nach Name, Benutzername, Ort oder dem, was jemand macht. Ohne Eingabe stehen dort Leute aus den eigenen Runden oder wer zuletzt etwas gezeigt hat.
- **Konto**: E-Mail-Adresse, Benutzername und Passwort, danach Name, ein Satz und ein Profilbild. Nach dem Erstellen führt ein Rundgang in fünf Schritten durch die App (im Browser kommt ein sechster dazu: als App ablegen); er lässt sich überspringen und unter Ich → Bearbeiten wieder ansehen.
- **Treffen**: die Woche mit dem nächsten Treffen oben, die Suche nach Was oder Wo mit Stichworten zum Antippen, ein Treffen mit Zusage und Absage, «Wer kommt», der Weg dorthin, nach dem Treffen einmal «Wie war’s?». Selbst einladen mit einem Satz: Die App liest Was, Wann, Wo und die Zahl der Plätze heraus («4 Plätze», «zu viert»). Ein eigenes Treffen lässt sich absagen, nach einer Rückfrage.
- **Ich**: dein Bild mit der Bergkette (jedes Treffen ein Gipfel, ein verpasstes ein Tal, das nur du siehst), darunter drei Reiter: das Notizbuch, deine Beiträge und das Gemerkte. Ein eigener Beitrag lässt sich über die drei Punkte entfernen.
- **Notizbuch**: ein Lederbuch, das aufgeht. Ein Blatt je Treffen und beliebig viele freie Blätter: Fotos einkleben, schreiben, zeichnen, alles verschieben, blättern. Nur du siehst es, bis du ein Blatt der Runde zeigst.
- **Zeigen**: über das Plus auf «Start» bis zu acht Fotos oder Videos wählen. Je Bild höchstens drei Vorlagen (Wort, Linie, Kreis) in sechs Farben, dazu bis zu sechs freie Striche mit dem Stift und eine von sechs Farbstimmungen. Die Vorlagen kommen im Reel mit derselben Bewegung wie in der App. Am Schluss die Wahl: als Beitrag, der bleibt, oder als Story.
- **Lieder und Ton**: Zu Beitrag und Story passt eines von sechs Liedern, die zur App gehören (eigene Stücke, erzeugt mit `scripts/make-lieder.py`), oder eine eigene Tondatei. Ein Lied ersetzt den Ton eines Videos. In Reel und Story schaltet ein Zeichen den Ton aus und ein; lässt der Browser Ton noch nicht zu, läuft das Bild stumm weiter, bis man es antippt.

## Fenster und Bedienung

Die Bühne ist 390 Punkt breit, wie das Bezugstelefon (`messen()` in `src/ui/basis.tsx`).

- Auf Telefon und Tablet ist inscunter eine App über den ganzen Bildschirm, ohne Rahmen. Die Bühne ist für ein Telefon gezeichnet, auf dem oben die Uhr und unten der Heim-Strich liegen. Belegt das Gerät dort weniger (im Browser mit seinen eigenen Leisten), fallen diese leeren Streifen weg (`env(safe-area-inset-*)`). Abgelegt auf dem Home-Bildschirm bleiben sie, wo das System sie braucht.
- Ist der Bildschirm niedrig, wird die Bühne kürzer statt kleiner, bis 664 Punkt: Das Bild oben gibt Platz ab, lange Bildschirme (Einladen, Hinkommen, Bearbeiten) lassen sich schieben. Erst darunter wird verkleinert.
- Nur am Computer mit Maus steht die App als Telefon in der Mitte, in voller Schriftgrösse. Ein Telefon quer bekommt den Hinweis, es zu drehen.
- Mit Tasten: Die Tabulatortaste erreicht zuerst die vier Orte, dann den Bildschirm. Pfeil hoch und runter wechselt den Beitrag, Pfeil links und rechts das Bild, Escape schliesst ein Blatt oder geht zurück. Blätter und der Rundgang halten den Fokus bei sich.
- Die Zurück-Taste von Telefon und Browser schliesst zuerst das Blatt, dann geht sie einen Bildschirm zurück.
- Wer weniger Bewegung eingestellt hat, bekommt Überblendungen statt Schieben.

Grenzen: Die Schrift folgt nicht der Schriftgrösse, die am Telefon eingestellt ist. Ein Foto im Querformat wird im Beitrag beschnitten.

## Was gespielt ist

Ohne Server liegt alles, was man anlegt, im Browser (IndexedDB) und bleibt auf dem Gerät.

- Ohne Server liegt das Konto nur auf diesem Gerät: Es geht keine E-Mail hinaus, die Adresse wird nicht geprüft, und ein vergessenes Passwort lässt sich nicht zurückholen. Gespeichert ist vom Passwort nur ein Abdruck (PBKDF2 mit SHA-256, 150 000 Runden). «Abmelden» behält die Daten des Kontos, «Konto löschen» entfernt sie. Auf einem zweiten Gerät gibt es das Konto nicht; dafür braucht es einen Server.
- Mit Server meldet Supabase an. Ein vergessenes Passwort lässt sich erst zurückholen, wenn ein eigener Mail-Versand eingerichtet ist.
- Menschen und Treffen der Beispiel-Welt sind erfunden. Die Zeiten werden relativ zu «jetzt» berechnet, damit immer etwas ansteht. Mit Server tragen Beispiel-Profile und Beispiel-Treffen das Wort «Beispiel»; ein Beispiel-Treffen findet nicht statt.
- Die Zeiten unter «Hinkommen» sind ein Beispiel, kein Fahrplan.
- Die Strecke am Schluss eines Reels ist gezeichnet, nicht aus einer Uhr gelesen.
- Notizbuch, Antworten auf «Wie war’s?» und der eigene Einstieg bleiben auch mit Server auf dem Gerät.
- Rechtlich zu prüfen vor einem echten Start: eigene Tondateien (Rechte an Musik), bekannte Lieder (brauchen Lizenzen), die Beispielfotos unter der Unsplash-Lizenz.
- Nicht auf einem iPhone geprüft: Ton und die Anmeldung mit Google oder Apple in der abgelegten App.

## Aufbau

```
src/domain   Typen, Zeit und Regeln, ohne Browser und ohne React
src/app      Zustand, Aktionen, Abfragen, Abgleich mit dem Server (sync.ts)
src/infra    Speicher (IndexedDB mit Ersatz im Arbeitsspeicher), Abdruck des Passworts, Supabase
src/data     Beispiel-Welt, Lieder und Bildnachweise
supabase     Datenbank mit Rechten (migrations/), Beispiel-Welt für den Server (beispielwelt.json → seed.sql über scripts/make-seed.mjs)
src/ui       Gerüst (App.tsx), Bausteine (basis.tsx, teile.tsx, bild.tsx), Bildschirme (screens/), ein Stylesheet
tests        Regeln, Zeit, Aktionen und Konto gegen die Beispiel-Welt
```

Die Abhängigkeiten zeigen nach innen: `ui` → `app` → `domain`. `domain` kennt nichts ausser sich selbst.

### Eine Quelle für Heft und App

Die Bildschirme sind gezeichnet, nicht gesetzt: Jeder ist eine SVG-Szene aus denselben Bausteinen, mit denen das Heft seine Bilder baut. Das Vite-Plugin in `vite.config.ts` stellt sie als `virtual:zeichnung` bereit, aus `entscheidungen/quelle/kit.js`, `prinzip/a-mass.js` (alle Masse) und `prinzip/b-bilder.js` (alle Bausteine). Wer dort eine Zahl ändert, ändert Heft und App.

Über den Szenen liegt nur, was HTML sein muss: Tippflächen (mindestens 56 Punkt), Felder, Fotos, Videos, Listen zum Scrollen. Die Bühne ist 390 Punkt breit und wächst mit dem Fenster; in einem breiten Fenster steht sie in einem Telefonrahmen.

## Bilder

Fotos und Videos der Beispiel-Welt ohne Server stammen von Wikimedia Commons (CC0, gemeinfrei, CC BY, CC BY-SA); sie stehen in `src/data/media-credits.json`. Die 183 Fotos der Beispiel-Welt für den Server (`public/media/b*.jpg`) stammen von Unsplash (über picsum.photos, Unsplash-Lizenz); sie stehen in `src/data/beispiel-credits.json`. In der App steht beides unter Ich → Bearbeiten → Bildnachweise. Die Fotos zeigen nicht die erfundenen Menschen und nicht den genannten Ort.
