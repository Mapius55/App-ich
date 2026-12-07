# 100 Jugendliche schauen inscunter an (SIMULIERT)

Stand 7. Dezember 2026. **Das ist keine echte Befragung.** Fünf KI-Prüfer haben je 20 erfundene Jugendliche gespielt (drei Prüfer auf einem Modell, zwei auf einem anderen). Die Zahlen zeigen, wo die App hakt, nicht, wie viele echte Jugendliche sie nutzen würden.

## So lief es
- **Testpersonen:** 100 erfundene Personen aus der Deutschschweiz, 14 bis 19 Jahre. Gemischt nach Wohnort (Stadt, Agglomeration, Land), Schule oder Lehre, wie oft draussen, wie gesellig, Apps, Eltern und Besonderheiten. Die Mischung ist eine Annahme, keine Statistik (`personas.py`, fester Zufallswert).
- **Gesehen:** 23 Bildschirmfotos der Version mit Server (vom Gast bis zum Gruppenchat) und ein neutrales Infoblatt (`infoblatt.md`). Selbst getippt haben die Prüfer nicht. Den Auftrag gab es für alle gleich (`auftrag.md`).
- **Anweisung:** «nicht nett sein». Darum sind die Werte eher zu streng. Den NPS von −98 nicht als echte Zahl lesen, nur die Unterschiede und die Gründe.
- **Fehler im Aufbau:**
  - Das erste Bild zeigte die Umschau mit Werkzeug-Foto. Echte Gäste landen zuerst auf «Start». Ein Teil der Verwirrung beim Einstieg kommt daher.
  - Namen wie «@gast_…» und «Abendlauf …» auf den Bildern stammen von meinen Testkonten. Echte Nutzer sehen sie heute nicht.
- **Rohdaten:** `antworten.json`, Auswertung mit `python3 -I auswerten.py .`.

## Zahlen (simuliert)
| | |
|---|---|
| Worum es geht, verstanden | sofort 42 · nach einer Weile 50 · nicht 8 |
| Gesamturteil (0–10) | Mittel 4,4 · Median 4 · niemand über 8 |
| Konto machen und behalten | ja 11 · vielleicht 39 · nein 50 |
| Nutzung | jede Woche 1 · ab und zu 18 · einmal ausprobieren 48 · gar nicht 33 |
| Würde selbst einladen | 27 |
| Mit Fremden hingehen | ja 25 · nur mit Freund/in 44 · nein 31 |
| Eltern | egal 57 · fragen nach 30 · dagegen 13 |

**Unterschiede zwischen Gruppen** («aktiv» heisst ab und zu oder jede Woche):

| Gruppe | Gesamt | aktiv |
|---|---|---|
| 14–15 | 3,5 | 2 von 30 |
| 16–17 | 4,5 | 4 von 32 |
| 18–19 | 5,0 | 13 von 38 |
| oft draussen | 5,0 | 13 von 34 |
| selten draussen | 3,6 | 1 von 22 |
| gesellig | 4,9 | 10 von 35 |
| eher still | 3,6 | 3 von 26 |
| wohnt in Graubünden (Beispiel-Treffen nah) | 4,8 | 6 von 22 |
| wohnt anderswo | 4,3 | 13 von 78 |

**Am besten fanden sie die App:**
- 18- bis 19-Jährige, die neue Leute suchen: neu zugezogen, Freundeskreis verloren, Zwischenjahr.
- Wer oft draussen ist.
- Wer selbst einlädt.

## Warum nicht (Codes, Mehrfachnennung)
- nichts in meiner Nähe 45
- zu wenig Leute 41
- wirkt für Ältere 33 (Stricken, Chorprobe, Werkzeug vom Vater)
- keine Benachrichtigungen 30
- Beispiel-Profile 23
- Freunde nicht drauf 19
- Konto-Aufwand 18
- mit Fremden unsicher 17
- Eltern 14
- Zeichen ohne Wort 12
- kein Melden-Knopf 10
- kein Alterscheck 9

## Was gefiel
- Fotos 23
- Einladen mit einem Satz 19
- echte Treffen 18
- Einladungslink 15
- ruhig, kein Stress 15
- Weg mit Bus und Bahn 14
- «Wer will auch» 12
- Album 11
- keine Zahlen 11
- kein Algorithmus 11
- «Heute noch» 11

## Das Muster
Fast alle, die die App mögen, wollen sie **mit Leuten, die sie schon kennen**: Klasse, Pfadi, Kletterkolleginnen. Fremde treffen wollen die wenigsten, besonders unter 16. Damit steht die App gegen den WhatsApp- oder Snapchat-Gruppenchat. Sie gewinnt dort nur, wenn das Abmachen über den Link spürbar einfacher ist und das Danach (Album, Rückblick) etwas bietet, das der Gruppenchat nicht hat.

Zweiter Grund: Die Welt wirkt leer und alt. Wer ausserhalb von Graubünden wohnt, findet nichts in der Nähe. Wer dort wohnt, findet Treffen für Erwachsene, meist Beispiele.

## Konkrete Stellen, an denen mehrere hängen blieben
1. **Einladungslink:** Wer den Link ohne Konto öffnet, sieht nur «Mo 7. Dez» und «Mit einem Konto siehst du Zeit, Ort und wer kommt.» Wer per WhatsApp eingeladen wird, fragt zurück, statt zu kommen.
2. **Weg dorthin:** «los ab Domat/Ems», dann «zu Fuss, 10 Minuten», dann «S2 ab Chur». Das geht nicht auf. Die Zeiten sind auf die Minute genau, aber nur ein Beispiel.
3. **Treffen-Woche:** Die Zahlen unter MO, DI, MI wirken wie Daten. Gemeint ist die Zahl der offenen Treffen.
4. **Reihenfolge:** Oben steht «Das nächste offene: Di 10:00», darunter stehen zwei Treffen von heute (Beispiele). Auf «Start» kommt «Di» vor «Mo».
5. **Ich, leer:** «Hier wächst deine Bergkette» steht über einem Kaffeebild, ohne einen einzigen Berg.
6. **Umschau gegen Profil:** Bei derselben Person steht in der Umschau «Fotorunde», auf dem Profil «Blaue Stunde in der Altstadt».
7. **Wörter:** «Spuren», «Zurufe», der Knopf «CLIP» und «Im Blick behalten» sind unklar. Ein paar fanden «Im Blick behalten» leicht unheimlich.
8. **Kleine graue Schrift, abgeschnitten:** zum Beispiel «Café am Bahnh…».
9. **Einladen:** Ein Bild «Lenzerheide» bei einem Treffen in Basel lässt denken, das Treffen sei dort.
10. **Konto zu früh:** Bei manchen kam das Konto-Fenster, bevor sie wussten, worum es geht.

## Widerspricht deinen Regeln (bleibt, nur zur Kenntnis)
- 12 wollten Wörter unter den Zeichen. Deine Regel ist: nie Wörter. Der Rundgang erklärt die Zeichen. Eine Idee: beim ersten Mal ein kurzer Hinweis im Bild.
- Ein paar wollten Zahlen beim Herz oder sehen, wie viele etwas anschauen. Das widerspricht dem Gedanken «keine Zahlen».

## Vorschläge, nach Wirkung
1. **Einladungslink zeigt Zeit (und Ort) ohne Konto.** Das ist der Weg, über den die meisten überhaupt kämen.
2. **Für den Test mit echten Leuten:** in der Gruppe einladen, in der man sich kennt (Klasse, Verein), mit einem echten Treffen am selben Ort. Nicht allein auf die Beispiel-Welt schauen lassen.
3. **Junge Beispiel-Treffen oder weniger Beispiele.** Bouldern, Pingpong, Skaten, Game-Abend statt Stricken und Chor. Echte Treffen immer zuerst und klar getrennt.
4. **Weg dorthin ehrlich:** keine erfundenen Minuten. Oder den Fussweg zur richtigen Haltestelle.
5. **Kleinigkeiten:**
   - Zahlen unter den Wochentagen anders zeigen
   - leere Bergkette zeichnen
   - CLIP erklären
   - Umschau und Profil gleich benennen
   - graue Schrift grösser
6. **Sicherheit für unter 16:**
   - einen Melden-Knopf
   - eine Altersangabe mit einer Grenze. Ab welchem Alter eine Zustimmung der Eltern nötig ist: rechtlich prüfen.
7. **Benachrichtigungen:** steht schon auf der Liste.
