# Run Monitor

Eine App für Kanuslalom, die im Browser des Handys läuft und sich wie eine App auf den Startbildschirm legen lässt. Man filmt einen Lauf, nimmt dabei die Zeit und die Strafsekunden und schaut danach zwei Läufe gleichzeitig an.

## Was sie kann

**Filmen.** Die Kamera läuft in der App. Zuerst «Aufnahme», dann beim Queren der Startlinie «Start». Während der Fahrt gibt es Tasten für «Zwischenzeit», «+2» (Berührung), «+50» (Tor ausgelassen) und «Ziel». Die Tasten reagieren beim Berühren, nicht erst beim Loslassen. Quer gehalten liegen sie links und rechts neben dem Bild unter den Daumen.

**Wieder löschen.** «Zurück» nimmt die letzte Eingabe weg. Jede Marke steht ausserdem unten im Bild mit einem ✕. Nach dem Lauf lassen sich im Video Marken löschen, neu setzen und mit der Tornummer versehen, auch Start und Ziel.

**Vergleichen.** In der Liste «Vergleichen» antippen, zwei Läufe wählen. Die Filme laufen übereinander, nebeneinander oder überlagert (ein Regler blendet von A nach B). Sie starten gleichzeitig ab Start, ab einer Zwischenzeit oder ab Ziel. Film B lässt sich bildweise verschieben. Darunter stehen die Zeiten beider Läufe und der Unterschied.

**Cloud und Gruppe.** Ohne Konto bleibt alles auf dem Gerät. Mit Konto (Benutzername und Passwort) liegen Läufe und Filme in der Cloud. Wer eine Gruppe gründet, bekommt einen Code mit sechs Zeichen. Andere treten mit diesem Code oder dem Einladungslink bei. Neue Läufe gehen von selbst in die gewählte Gruppe, alle Mitglieder sehen sie in ihrer Liste und können den Film ansehen oder herunterladen. Ohne Netz wird weiter gefilmt, das Hochladen holt die App später nach.

Videos, die schon auf dem Handy liegen, lassen sich über «Video hinzufügen» aufnehmen und nachträglich mit Marken versehen.

## Ausprobieren

```
npm install
npm run dev
```

Die Kamera gibt der Browser nur über `https` oder auf `localhost` frei. Unter `http://localhost:5173/?demo` läuft die App mit einer Übungs-Cloud, die nur in diesem Browserfenster lebt (Gruppe «Kanu Club Demo», Code `DEMO26`). So lässt sich Anmelden, Gruppe und Teilen testen, ohne dass etwas ins Netz geht.

## Cloud einrichten

Die Cloud ist ein Supabase-Projekt. Die App legt darin nur Dinge an, deren Name mit `rm_` beginnt, und einen Speicher `rm-videos`. Sie verträgt sich deshalb mit anderen Apps im selben Projekt.

1. Im Supabase-Projekt unter «SQL Editor» den Inhalt von `supabase/migrations/20261214000000_run_monitor.sql` ausführen. Das legt Tabellen, Zugriffsregeln und den Videospeicher an.
2. Unter «Authentication → Sign In / Providers → Email» die Einstellung «Confirm email» ausschalten. Die Konten haben keine echte Mailadresse: aus dem Benutzernamen `lena` wird intern `lena@nutzer.run-monitor.example`, und dorthin kann keine Bestätigung zugestellt werden.
3. `.env.example` nach `.env` kopieren und die Adresse des Projekts sowie den «anon key» eintragen (Supabase → Project Settings → API). Beide Werte sind öffentlich und stehen später in jeder ausgelieferten App. Geschützt sind die Daten durch die Zugriffsregeln in der Datenbank.

Wer sieht was: Einen Lauf sieht, wer ihn aufgenommen hat, und wer in der Gruppe ist, mit der er geteilt wurde. Ändern und löschen kann nur, wer ihn aufgenommen hat. Dasselbe gilt für den Film.

## Veröffentlichen

`npm run build` schreibt die fertige App nach `dist/`. Der Ordner lässt sich auf jeden Webspace mit `https` legen.

Für GitHub Pages liegt in `.github/workflows/deploy.yml` ein Ablauf bereit. Er wirkt, sobald dieser Ordner ein eigenes Repository ist. Dort unter «Settings → Secrets and variables → Actions → Variables» `VITE_SUPABASE_URL` und `VITE_SUPABASE_ANON_KEY` eintragen und unter «Settings → Pages» als Quelle «GitHub Actions» wählen.

Auf dem iPhone: Seite in Safari öffnen, «Teilen → Zum Home-Bildschirm». Auf Android bietet Chrome «App installieren» an.

## Grenzen

- Ein Film darf in der Cloud höchstens 50 MB gross sein (Grenze im kostenlosen Supabase-Plan). Die App nimmt deshalb in 720p auf und beendet eine Aufnahme nach 2:50 Minuten von selbst. Hinzugefügte Videos, die grösser sind, bleiben auf dem Gerät.
- Der kostenlose Plan fasst 1 GB. Ein Lauf von 100 Sekunden braucht rund 28 MB, es passen also etwa 35 solche Läufe hinein. Danach muss man alte Läufe löschen oder den Plan wechseln.
- Ein vergessenes Passwort kann man nicht selbst zurücksetzen, weil keine Mailadresse hinterlegt ist. Wer das Supabase-Projekt verwaltet, kann unter «Authentication → Users» ein neues setzen.
- Die Zeiten entstehen durch Antippen. Sie sind so genau wie eine Handstoppung, nicht wie eine Lichtschranke. Im Video lässt sich jede Marke bildweise nachsetzen.
- Geprüft ist die App in Chromium mit einer nachgestellten Kamera. Auf einem echten iPhone und einem echten Android-Handy muss sie noch am Wasser ausprobiert werden.

## Prüfen

```
npm test                      # Zeiten, Marken, Vergleich, Abgleich mit der Cloud
npm run typecheck
./supabase/tests/run.sh       # Zugriffsregeln gegen ein lokales Postgres (braucht initdb und psql)
node e2e/smoke.mjs            # ganzer Ablauf im Browser mit nachgestellter Kamera
```

Der letzte Test braucht Playwright mit Chromium und die laufende App (`npm run dev -- --port 5199`).

## Aufbau

```
src/lib/         Zeitrechnung, Marken, Vergleich, Aufnahme, Speicher auf dem Gerät, Abgleich mit der Cloud
src/screens/     Läufe, Filmen, Lauf ansehen, Vergleich, Gruppe
src/components/  Zeittafel, Zeitstrahl, Tasten, Dialoge
supabase/        Datenbank und Zugriffsregeln, dazu deren Tests
tests/           Tests für src/lib
e2e/             Browsertest und Bildschirmfotos
```
