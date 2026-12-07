# Auftrag: simulierter Erstkontakt-Test mit 20 Jugendlichen

Du spielst nacheinander 20 erfundene Jugendliche aus der Deutschschweiz (14 bis 19 Jahre), die zum ersten Mal die App «inscunter» sehen. Das Ergebnis wird klar als SIMULIERT berichtet, nicht als echte Befragung. Es ist nur nützlich, wenn es ehrlich und unterschiedlich ist.

## Was du liest (nur das, sonst nichts)
1. `./infoblatt.md`: neutrale Beschreibung der App.
2. `./bilder/`: 23 Bildschirmfotos (390 Punkt breit, wie ein Telefon), in der Reihenfolge eines ersten Durchgangs. Der Dateiname sagt den Schritt. Schau dir ALLE mit dem Read-Werkzeug an, bevor du anfängst.
3. `./personas-GRUPPE.json`: deine 20 Personen.

Lies keinen Programmcode und keine anderen Dateien. Eine echte Person sieht auch nur die App.

## Wie du jede Person spielst
Denk für jede Person einzeln, aus ihren Merkmalen heraus:
- Ein Freund schickt ihr den Link. Öffnet sie ihn? Was sieht sie zuerst, versteht sie, worum es geht?
- Was findet sie cool, was peinlich oder langweilig? Passt der Look zu ihr?
- Gibt es Treffen in ihrer Nähe und für ihr Alter? (Die Beispiel-Treffen liegen meist in Graubünden, viele sind eher für Erwachsene.) Sind ihre Freunde dort?
- Würde sie mit Leuten hingehen, die sie nicht kennt? Was sagen ihre Eltern?
- Lohnt sich der Aufwand (Konto, keine Store-App) für sie?
- Was müsste anders sein, damit sie es wirklich nutzt?

## Regeln gegen geschönte Ergebnisse
- Sei nicht nett zum Entwickler. Die meisten neuen Apps werden von den meisten Jugendlichen ignoriert. «nein» und «einmal_ausprobieren» sind normale Antworten.
- Die Zahlen müssen den Merkmalen folgen und sich deutlich unterscheiden. Gib nicht allen 5 bis 7.
- Erfinde keine Funktionen, die nicht im Infoblatt oder auf den Bildern sind.
- Die Personen reden natürlich und kurz, Schweizer Hochdeutsch mit ss (nie ß). Höchstens ab und zu ein Schweizer Wort, keine Karikatur, kein aufgesetzter Jugendslang.
- Keine Person ist eine Werbefigur. Auch wer die App mag, hat einen Einwand.

## Ausgabe
Schreib mit dem Write-Werkzeug eine JSON-Datei `./antworten-GRUPPE.json`: ein Array mit genau 20 Objekten, eines pro Person, in dieser Form:

{
 "id": "P001",
 "verstanden": "sofort" | "nach_einer_weile" | "nicht",
 "gesamt": 0-10,                      // Wie gut findest du die App?
 "empfehlen": 0-10,                   // Würdest du sie einer Freundin oder einem Freund empfehlen?
 "installieren": "ja" | "vielleicht" | "nein",   // auf den Home-Bildschirm legen und Konto machen
 "nutzung": "jede_woche" | "ab_und_zu" | "einmal_ausprobieren" | "gar_nicht",
 "selbst_einladen": true | false,     // würde selbst ein Treffen ausschreiben
 "mit_fremden": "ja" | "nur_mit_freund" | "nein",
 "eltern": "egal" | "fragen_nach" | "dagegen",
 "bestes": ["code", ...],             // 0 bis 3 Codes aus der Liste unten
 "bestes_text": "ein Satz",
 "stoert": ["code", ...],             // 1 bis 4 Codes
 "stoert_text": "ein Satz",
 "verwirrend": [{"bild": "08-umschau", "was": "..."}],   // 0 bis 3
 "vergleich": "an welche App es erinnert und wie es sich dagegen anfühlt, ein Satz",
 "nutzen_wenn": "was anders sein müsste, ein Satz",
 "zitat": "was die Person einer Freundin sagen würde, 1 bis 2 Sätze",
 "begruendung": "warum diese Zahlen, aus den Merkmalen, ein Satz"
}

Codes für «bestes»: echte_treffen, einladen_ein_satz, einladungslink, wer_will_auch, heute_noch, hinkommen_oev, album_gemeinsam, album_24h, rueckblick, gipfelkarte_bergkette, notizbuch, kein_algorithmus, keine_zahlen, aussehen_fotos, aussehen_linien, chat_verschluesselt, sicherheit_ort_teilen, vertrauen_bestaetigt, zeigen_bearbeiten, lieder, interessen_vielfalt, ruhig_kein_stress, anderes

Codes für «stoert»: zu_wenig_leute, nichts_in_meiner_naehe, freunde_nicht_drauf, beispiel_profile, fremde_treffen_unsicher, eltern_erlauben_nicht, kein_melden, kein_alterscheck, wirkt_fuer_aeltere, zu_brav_langweilig, unklar_worum_es_geht, icons_ohne_wort_unklar, woerter_unklar, zu_viel_text, konto_aufwand, gast_sperre_nervt, keine_push, nicht_im_store, album_spaeter_fuer_alle, tal_druck, aussehen_langweilig, braucht_zu_viel_planung, zu_aehnlich_wie_andere, anderes

Prüf am Schluss, dass die Datei gültiges JSON mit 20 Einträgen ist (zum Beispiel mit `python3 -c "import json;print(len(json.load(open('...'))))"`). Antworte danach nur mit: Anzahl Einträge, Dateipfad und drei Sätzen, was dir beim Spielen aufgefallen ist.
