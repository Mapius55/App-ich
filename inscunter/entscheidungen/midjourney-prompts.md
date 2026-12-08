# Midjourney-Prompts für die Beispielbilder

Die Beispielbilder in der App stammen heute aus Bilddatenbanken. Tester sagen: «sieht aus wie Stockfoto», «wie in Australien», «keine Menschen». Hier ist für jedes Bild, das die Beispiel-Welt wirklich braucht, ein Prompt. Damit machst du in Midjourney ein neues Bild, das aussieht wie ein Handyfoto von Jugendlichen in der Schweiz: ungeschönt, echte Orte, Menschen von hinten, von der Seite oder angeschnitten, kein Text und keine Logos.

## So ersetzt du ein Bild

1. Kopier den Prompt aus dem grauen Kasten und füg ihn in Midjourney ein. Der Stil-Zusatz (siehe unten) und das Seitenverhältnis `--ar` sind schon drin.
2. Nimm von den vier Varianten die, die am wenigsten nach Werbung aussieht. Schau genau hin: kein Text, keine Logos, keine Gesichter in Grossaufnahme, keine komischen Hände. Wenn alles zu sauber wirkt, lass den Prompt noch einmal laufen oder nimm «Vary (Subtle)».
3. Mach zuerst «Upscale (Subtle)», damit das Bild gross genug ist. Lade es herunter und verkleinere es auf die Grösse, die beim Bild steht (zum Beispiel 960 × 1280). Midjourney liefert andere Pixelzahlen, das Seitenverhältnis stimmt aber fast genau. Wenn nach dem Verkleinern ein paar Pixel zu viel sind, schneid sie oben oder unten weg.
4. Speichere es als JPG mit **genau dem gleichen Dateinamen** in `public/media/` und überschreib die alte Datei. Die App findet das Bild dann von selbst.
5. Pass danach in `src/data/beispiel-credits.json` den Eintrag des Bildes an (Urheber, Lizenz, Quelle, «seen»). Sonst steht dort weiter der Name der Fotografin oder des Fotografen vom alten Bild.

Seitenverhältnisse: Fast alle Bilder sind hochkant 3:4 (960 × 1280, 1080 × 1440 oder 840 × 1120). Die Profilbilder sind quadratisch 1:1 (640 × 640). Zwei Ausnahmen: `b060.jpg` ist 1080 × 1110 (`--ar 36:37`, fast quadratisch) und `b184.jpg` ist 960 × 720 (`--ar 4:3`, quer).

## Der gemeinsame Stil-Zusatz

Dieser Teil hängt an jedem Prompt unten, du musst ihn nicht selbst anfügen. Im Prompt steht zwischen dem Text und den Parametern noch das Seitenverhältnis `--ar` des Bildes. Wenn du den Stil für alle Bilder ändern willst, ersetz ihn in allen Prompts gleich.

```
candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

Was die Teile machen:

- **candid smartphone photo … unpolished**: Handyfoto statt Profifoto, nicht gestellt, Tageslicht oder vorhandenes Licht, leicht schiefer Winkel, etwas Korn, Farben wie in echt.
- **`--style raw`** und **`--stylize 50`**: weniger «Midjourney-Look», weniger Verschönerung. Wenn es immer noch zu glatt aussieht, geh auf `--stylize 20`.
- **`--v 7`**: Midjourney Version 7.
- **`--no …`**: was nicht ins Bild soll: Schrift, Schilder, Logos, Marken, Wasserzeichen, Studiolicht, Posieren, Blick in die Kamera, Gesichter in Grossaufnahme.
- **`--ar`** steht bei jedem Bild einzeln.

## Wie die Liste aufgebaut ist

Jedes Bild kommt genau einmal vor. Viele Bilder werden aber an mehreren Stellen gebraucht, zum Beispiel als Titelbild eines Treffens und im Einblick, der zu diesem Treffen gehört. Weil eine Datei alle Stellen gleichzeitig ändert, passt der Prompt zu allen Stellen, die unter «Verwendet» stehen, nicht nur zum heutigen Foto.

Einordnung: Ist ein Bild das Titelbild eines Treffens, steht es bei den Treffen-Titelbildern. Sonst steht es bei den Einblicken, dann bei den Spuren, dann bei den Profilbildern.

Wo ein Bild nicht zu allen Stellen passen kann, steht ein **Hinweis**. Für diese Fälle gibt es am Schluss Zusatz-Prompts für eigene, neue Bilder.

Inhalt:

- Einblicke: 85 Bilder
- Treffen-Titelbilder: 63 Bilder
- Spuren: 4 Bilder
- Profilbilder und Profilfotos: 27 Bilder
- Sonstige: 0 Bilder
- Zusatz-Prompts für neue Bilder: 7
- Übersichtstabelle und unbenutzte Bilder
- Neue Profilbilder für Leute ohne Bild: 49 Bilder (b187 bis b235)

## Einblicke

### b002.jpg

- **Verwendet:** Einblick von @seraina.capaul: «6x die treppe hoch, oben nur nebel 😅»
- **Heute zu sehen:** Steintreppe im Nebel
- **Grösse:** 960 × 1280, `--ar 3:4`

```
looking up a long outdoor stone staircase on a Swiss hillside that disappears into thick morning fog, a young runner seen from behind halfway up with hands on knees catching breath, damp worn steps, flat grey early light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b003.jpg

- **Verwendet:** Einblick von @seraina.capaul: «ab der brücke zählt es offiziell als hinweg»
- **Heute zu sehen:** Fussgängerbrücke in den Wald
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a narrow footbridge with a metal railing leading into dense green forest, a young runner seen from behind just stepping onto the bridge, slight motion blur, evening light through the leaves, woodland at the edge of a Swiss small town, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b004.jpg

- **Verwendet:** Einblick von @seraina.capaul: «fun fact: unter dem laub hat es wurzeln 🙃»
- **Heute zu sehen:** Waldpfad mit Laub und Wurzeln
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a narrow forest path covered in brown autumn leaves with roots poking through, muddy running shoes of a young runner in the foreground cropped at the shins, another runner further ahead out of focus, Swiss mixed forest, overcast afternoon, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b006.jpg

- **Verwendet:** Einblick von @selam.tesfay: «erholungstag, also gehen statt rennen»
- **Heute zu sehen:** Bein im Schritt auf Trottoir
- **Grösse:** 960 × 1280, `--ar 3:4`

```
looking down at own legs in running tights and worn trainers, walking slowly on a pale sidewalk beside a lawn and trees, one foot mid-step, a friend's legs walking alongside at the frame edge, quiet residential street in Bern, soft afternoon light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b011.jpg

- **Verwendet:** Einblick von @andri.tschuor: «gegenwind bis zur kurve. und danach auch» (Bild 1 von 2)
- **Heute zu sehen:** Strasse durch grünes Tal
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a country road through a green alpine valley under heavy dark clouds, a lone young cyclist seen from behind leaning into strong headwind, jacket flapping, the road bending ahead, damp asphalt, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b012.jpg

- **Verwendet:** Einblick von @andri.tschuor: «gegenwind bis zur kurve. und danach auch» (Bild 2 von 2)
- **Heute zu sehen:** Strässchen über dem Wolkenmeer
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a winding single-lane road on a green hilltop above a sea of clouds, two young cyclists small in the distance pushing up the bend, grass bent by the wind, shot from handlebar height, cold bright light breaking through, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b017.jpg

- **Verwendet:**
  - Einblick von @dario.pola: «neuer veloparkplatz, die wand hat gewählt»
  - Einblick von @nevio.kaufmann: «halle offen bis 10 und wir waren 11 leute 🏀» (zum Treffen «Basketball am Samstagabend»)
- **Heute zu sehen:** Weisses Velo an Backsteinwand
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a white bike leaning against a red brick wall next to a yellow side door of a school gym at night, warm light spilling out of the half-open door, inside blurred teenagers playing basketball, a basketball lying near the bike, Zurich schoolyard, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b018.jpg

- **Verwendet:** Einblick von @dario.pola: «kopfsteinpflaster und der korb klappert 😅»
- **Heute zu sehen:** Velos in einer Altstadtgasse
- **Grösse:** 960 × 1280, `--ar 3:4`

```
bikes parked at racks in a cobbled old town lane in Chur, a bike with a woven basket full of groceries in the foreground, a young cyclist rattling past over the cobblestones seen from behind, slight motion blur, morning sun on old facades, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b019.jpg

- **Verwendet:** Einblick von @ladina.cavegn: «nach dem schlitteln. finger tauen auf 🥶» (zum Treffen «Schlitteln am Brambrüesch»)
- **Heute zu sehen:** Handschuhe halten dampfende Tasse
- **Grösse:** 960 × 1280, `--ar 3:4`

```
two hands in grey knitted gloves wrapped around a steaming mug of hot chocolate, snow crumbs on the wool, behind them blurred wooden sledges leaning on a mountain restaurant terrace and friends in winter jackets seen from the side, late afternoon winter light, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b020.jpg

- **Verwendet:** Einblick von @ladina.cavegn: «meine mütze, sein kopf. zurück? niemals»
- **Heute zu sehen:** Person mit Strickmütze von hinten
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a young guy seen from behind wearing a grey knitted beanie that is clearly a bit too small, brown hooded jacket, walking down a snowy village street in Graubünden, a friend's gloved hand reaching for the beanie at the frame edge, flat winter light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b021.jpg

- **Verwendet:** Einblick von @ladina.cavegn: «brocki-fund für 4 franken, trag ich täglich»
- **Heute zu sehen:** Buntes Fransentuch über Mantel
- **Grösse:** 960 × 1280, `--ar 3:4`

```
close crop of a young woman's shoulders in a colourful patterned fringed scarf over a brown wool coat, face out of frame, walking past the window of a small second-hand shop, more scarves on a rack inside, winter daylight in Chur, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b022.jpg

- **Verwendet:** Einblick von @aga.kowalska: «tee, kopfhörer, kapitel 11. nicht stören»
- **Heute zu sehen:** Teetasse und Rose auf Buch
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a steaming cup of tea standing on an open paperback next to over-ear headphones on a messy bed in a small student room, a young person's legs in thick socks cropped at the frame edge, rainy window light, St. Gallen apartment, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b023.jpg

- **Verwendet:** Einblick von @aga.kowalska: «die tasse ist schon wach, ich noch nicht 😴»
- **Heute zu sehen:** Grüne Tasse neben Bett
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a green mug of coffee on a bedside table next to a rumpled bed with a light duvet, a sleepy hand reaching out from under the blanket toward the mug, early morning light through thin curtains, small flat in Switzerland, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b024.jpg

- **Verwendet:** Einblick von @aga.kowalska: «mamas stadtplan. kein handy, nur daumen»
- **Heute zu sehen:** Hände halten einen Stadtplan
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
two hands holding a worn folded paper city map, a thumb resting on one street, the map details blurred, standing on an old town square in St. Gallen with old facades out of focus behind, a friend seen from behind looking around, overcast daylight, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b027.jpg

- **Verwendet:** Einblick von @gianluca.bundi: «die route startet irgendwo da im nebel» (Bild 2 von 2)
- **Heute zu sehen:** Steile Felswand im Nebel
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
looking straight up a steep limestone rock face that disappears into fog, a young climber in a red jacket small on the first holds, a friend's hands holding the rope cropped in the foreground, damp rock, Swiss pre-Alps, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b028.jpg

- **Verwendet:** Einblick von @gianluca.bundi: «von hier sieht der grat aus wie eine säge»
- **Heute zu sehen:** Zackige Felskette in der Dämmerung
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a jagged rocky mountain ridge like a saw blade at dusk, seen from a high trail, a young hiker in the foreground seen from behind pointing at the ridge, cold blue evening light, Graubünden Alps, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b030.jpg

- **Verwendet:**
  - Einblick von @noah.luethi: «neue wanderschuhe, der fels merkt es sofort»
  - Einblick von @nora.frei: «gelb geschafft, blau lacht mich noch aus 🧗» (zum Treffen «Bouldern am Donnerstag»)
- **Heute zu sehen:** Wanderschuhe auf Fels im Nebel
- **Grösse:** 960 × 1280, `--ar 3:4`
- **Hinweis:** Der Einblick «gelb geschafft, blau lacht mich noch aus 🧗» spielt in der Boulderhalle und passt nicht zu Wanderschuhen auf Fels. Der Prompt folgt der ersten Caption; für den Boulder-Einblick gibt es unten einen Zusatz-Prompt.

```
looking down at own legs in jeans and brand-new hiking boots standing on rock and scree in fog, the boots still clean, a friend's boots stepping in at the frame edge, mountain trail in central Switzerland, grey diffuse light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b035.jpg

- **Verwendet:** Einblick von @tiago.dasilva: «der mörser in der lehre ist älter als ich»
- **Heute zu sehen:** Mörser, Pfanne und Gewürze
- **Grösse:** 960 × 1280, `--ar 3:4`

```
top-down view of a worn stone mortar with crushed spices, a cast iron pan and fresh herbs on a scratched steel counter in a hotel kitchen, the arm of a young apprentice cook in a white jacket grinding with the pestle, cropped, harsh kitchen light, Davos, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b044.jpg

- **Verwendet:** Einblick von @remo.camenisch: «eine davon nehm ich am freitag mit» (Bild 1 von 2; zum Treffen «Blaue Stunde in der Altstadt»)
- **Heute zu sehen:** Alte Sucherkamera aus der Nähe
- **Grösse:** 960 × 1280, `--ar 3:4`

```
close-up of an old silver rangefinder film camera without any brand marks on a cluttered shelf, a young person's hand reaching for it, a second old camera blurred beside it, window light, small apartment in Landquart, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b045.jpg

- **Verwendet:** Einblick von @remo.camenisch: «eine davon nehm ich am freitag mit» (Bild 2 von 2; zum Treffen «Blaue Stunde in der Altstadt»)
- **Heute zu sehen:** Alte Balgenkameras nebeneinander
- **Grösse:** 960 × 1280, `--ar 3:4`

```
several old folding bellows cameras standing close together on a wooden shelf, a young person's hand cropped at the frame edge lifting one of them, dust floating in the light, afternoon window light at home, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b046.jpg

- **Verwendet:** Einblick von @remo.camenisch: «61 schrauben. 2 sind übrig geblieben»
- **Heute zu sehen:** Zerlegte Kamera auf Weiss
- **Grösse:** 960 × 1280, `--ar 3:4`

```
top-down view of a disassembled camera laid out on a white sheet on a desk: body, circuit boards, lens and many tiny screws, two lonely screws set apart, a young person's hands holding a small screwdriver at the frame edge, desk lamp light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b047.jpg

- **Verwendet:** Einblick von @remo.camenisch: «von oben reinschauen und links ist rechts»
- **Heute zu sehen:** Hände mit zweiäugiger Kamera
- **Grösse:** 960 × 1280, `--ar 3:4`

```
two hands holding a twin-lens reflex camera at belly height in front of a dark knitted sweater, looking down into the viewfinder, face out of frame, a Swiss old town street blurred behind, overcast light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b048.jpg

- **Verwendet:**
  - Einblick von @remo.camenisch: «stahlwolle an der schnur, nur am wasser 🔥»
  - Profilfoto von @remo.camenisch (Landquart): «fotorunde in chur, komm mit»
- **Heute zu sehen:** Lichtkreis aus Funken über Wasser
- **Grösse:** 840 × 1120, `--ar 3:4`

```
long exposure at night of a circle of sparks from spinning steel wool on the gravel bank of a river, the person spinning it a dark silhouette, two friends watching from the side at a safe distance, sparks reflected in the water, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b050.jpg

- **Verwendet:** Einblick von @linh.nguyen: «36 bilder pro film, da überlegt man zweimal»
- **Heute zu sehen:** Frau hält Spiegelreflexkamera
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a young woman holding an old film SLR camera in front of her stomach, thumb on the film advance lever, face out of frame, a roll of film in her other hand, standing on a lakeside promenade, soft cloudy light, Switzerland, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b051.jpg

- **Verwendet:**
  - Einblick von @linh.nguyen: «meine schwester in rot, damit ich sie finde»
  - Spur von @remo.camenisch: «fotorunde im ersten schnee»
- **Heute zu sehen:** Person in Rot fotografiert Schnee
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a young person in a red jacket photographing a snowy landscape with bare trees, small in the frame and seen from the side, first snow on the fields, two friends with cameras in dark jackets further back, Swiss countryside, white overcast sky, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b053.jpg

- **Verwendet:** Einblick von @ursina.darms: «schüssel von mir, salat von der nachbarin 🥗»
- **Heute zu sehen:** Bunter Salat in Tonschüssel
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a colourful salad with red cabbage, peppers and herbs in a handmade brown ceramic bowl with two handles, on a balcony table of an apartment block, hands of two people reaching in with forks, the neighbour's balcony visible, summer evening light, Ilanz, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b054.jpg

- **Verwendet:** Einblick von @sarah.hug: «der henkel hält, sogar einhändig 💪»
- **Heute zu sehen:** Hand greift Tasse auf Hocker
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a hand lifting a handmade ceramic mug one-handed by its handle from a small wooden stool, a phone and a camera on the stool, terracotta floor tiles, a young person's knee cropped at the edge, morning light in a flat in St. Gallen, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b060.jpg

- **Verwendet:** Einblick von @noel.brunner: «Dritter Versuch und die linke Hand streikt»
- **Heute zu sehen:** Ältere Hände auf Klaviertasten
- **Grösse:** 1080 × 1110, `--ar 36:37`

```
young hands on the keys of an upright piano, the left hand hesitating above the keys, sheet music out of focus, a phone propped on the piano recording the attempt, living room in a Winterthur apartment, evening lamp light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 36:37 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b061.jpg

- **Verwendet:**
  - Einblick von @flavia.casutt: «hier klingt jeder schritt. ich nehm auf»
  - Profilfoto von @flavia.casutt (Chur): «singe und schreib eigene songs»
- **Heute zu sehen:** Steinerner Bogengang mit Licht
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a vaulted stone arcade in a Swiss old town, warm light falling through the arches onto the floor, a young woman seen from behind walking slowly while holding up her phone to record the sound of her steps, late afternoon, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b062.jpg

- **Verwendet:**
  - Einblick von @flavia.casutt: «irgendwie hat die kapelle zugehört ✨»
  - Einblick von @yannick.wenger: «holz war nass, hat trotzdem gebrannt 🔥» (zum Treffen «Feuer im Wald»)
- **Heute zu sehen:** Weisse Kapelle bei Nacht
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a small white chapel next to a big tree under the night sky, in the foreground a small smoky campfire at a fire pit with young people sitting around it seen from behind, one with a guitar, stars above, rural Switzerland, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b063.jpg

- **Verwendet:** Einblick von @flavia.casutt: «zu früh da. er auch. keiner hat was gesagt»
- **Heute zu sehen:** Älterer Mann in Kirchenbank
- **Grösse:** 960 × 1280, `--ar 3:4`

```
inside a quiet village church, an elderly man sitting alone in a wooden pew seen from behind, a few rows behind him a young woman with a guitar case waiting, also seen from behind, soft window light, before a rehearsal, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b064.jpg

- **Verwendet:**
  - Einblick von @martina.deplazes: «das war der schulweg von meiner grossmutter»
  - Profilfoto von @martina.deplazes (Disentis): «freeride, wenn ich darf»
- **Heute zu sehen:** Grünes Alptal mit Pfad
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a green alpine valley with a narrow footpath, a rocky ridge under clouds behind, a young woman with a small backpack seen from behind walking the path past an old stone hut, Surselva, summer, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b065.jpg

- **Verwendet:** Einblick von @martina.deplazes: «der hund arbeitet, ich steh nur im weg 🐑»
- **Heute zu sehen:** Hirte, Hund und Schafe
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a shepherd with a dog in front of a flock of sheep in a green alpine valley, a young woman in hiking clothes standing awkwardly among the sheep in the foreground seen from the side, the dog circling, Surselva, summer clouds, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b066.jpg

- **Verwendet:** Einblick von @martina.deplazes: «wer jetzt ‹golden› sagt, zahlt einen franken»
- **Heute zu sehen:** Lärchenwald im Herbstnebel
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a larch forest in golden autumn colours on a mountainside in fog, a path below with two young hikers seen from behind, one pointing at the trees, Graubünden in October, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b068.jpg

- **Verwendet:** Einblick von @marco.lardi: «die letzten trauben vom onkel in malans 🍇» (Bild 1 von 2)
- **Heute zu sehen:** Blaue Trauben am Rebstock
- **Grösse:** 960 × 1280, `--ar 3:4`

```
the last blue grapes hanging on a vine between big yellowing leaves in a vineyard in the Bündner Herrschaft, a young man's hand with secateurs reaching in at the frame edge, a plastic harvest crate, autumn afternoon sun, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b069.jpg

- **Verwendet:** Einblick von @marco.lardi: «die letzten trauben vom onkel in malans 🍇» (Bild 2 von 2)
- **Heute zu sehen:** Hände voller blauer Trauben
- **Grösse:** 960 × 1280, `--ar 3:4`

```
two hands holding a big pile of freshly picked blue grapes, sticky fingers, vineyard rows and an older man in work clothes blurred behind, Graubünden in autumn, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b070.jpg

- **Verwendet:** Einblick von @fabio.rossi: «4 minuten, 30 gramm. und dann redet einer»
- **Heute zu sehen:** Kaffee wird von Hand gefiltert
- **Grösse:** 960 × 1280, `--ar 3:4`

```
hot water poured from a kettle into a coffee filter on a glass carafe, a small kitchen scale underneath, two friends leaning on the counter chatting in the background, cropped and blurred, shared flat kitchen in Zurich, morning light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b073.jpg

- **Verwendet:** Einblick von @chiara.zala: «mandelguetzli, zweite ladung 🍪»
- **Heute zu sehen:** Mandelguetzli in dunkler Schale
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a baking tray of almond biscuits fresh from the oven, some a bit too brown, a dark bowl with the first batch beside it, a hand in an oven mitt cropped at the edge, small apartment kitchen in Chur, daffodils in a glass on the windowsill, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b074.jpg

- **Verwendet:** Einblick von @chiara.zala: «zmorge solo, aber geschnitten wie für besuch»
- **Heute zu sehen:** Müesli mit Erdbeeren
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a bowl of muesli with neatly sliced strawberries on a small kitchen table by the window, one chair, a phone face down, a young person's hand holding a spoon cropped at the edge, Sunday morning light in a small Swiss flat, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b075.jpg

- **Verwendet:** Einblick von @joana.ferreira: «4 körbchen gekauft, daheim waren es noch 3 🍓»
- **Heute zu sehen:** Erdbeeren in Kartonkörbchen
- **Grösse:** 840 × 1120, `--ar 3:4`

```
top-down view of three cardboard punnets of strawberries and one empty punnet on a kitchen table next to a shopping bag, a hand grabbing one more strawberry, summer light, apartment in Domat/Ems, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b076.jpg

- **Verwendet:** Einblick von @joana.ferreira: «schaukeln sind nur frei, wenn es nieselt»
- **Heute zu sehen:** Leere Schaukeln auf Spielplatz
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
swings on chains at a schoolyard playground in light drizzle, one young person in a rain jacket sitting on a swing seen from behind, the other swings empty, wet gravel, raindrops on the lens, grey Swiss suburb, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b077.jpg

- **Verwendet:** Einblick von @leonie.thoeny: «tannenspitzen für sirup, trick aus der lehre»
- **Heute zu sehen:** Hände voller Tannenspitzen
- **Grösse:** 960 × 1280, `--ar 3:4`

```
two hands holding a pile of young light-green fir tips, a paper bag half full, forest edge blurred behind, the work trousers of a gardener apprentice cropped, spring sunlight, Prättigau, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b078.jpg

- **Verwendet:** Einblick von @leonie.thoeny: «der zweig war im weg. jetzt ist er deko 🌸»
- **Heute zu sehen:** Blühender Zweig in Flasche
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a flowering branch in a glass bottle on a white balcony table, garden secateurs and a gardening glove next to it, a young person's arm cropped at the frame edge, apartment balcony, spring afternoon, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b079.jpg

- **Verwendet:**
  - Einblick von @vera.zwahlen: «mein lieblingsplatz, das heft lag schon da»
  - Profilfoto von @vera.zwahlen (Thun): «floristin-lehre, laufen am see»
- **Heute zu sehen:** Grüne Sitzecke mit Töpfen
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a green-painted outdoor seating nook with clay pots of plants on a plank, a wooden table with an open notebook, a small chalkboard with illegible scribbles, a young woman's legs in work trousers stretched out at the frame edge, backyard of a flower shop in Thun, morning light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b080.jpg

- **Verwendet:** Einblick von @vera.zwahlen: «tulpen am waldrand, die hat niemand gesetzt»
- **Heute zu sehen:** Orange Tulpen im Gegenlicht
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a few wild orange tulips in backlight at a forest edge, tree trunks behind, a young woman crouching to look at them seen from behind, cropped, countryside near Thun, spring evening sun, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b081.jpg

- **Verwendet:** Einblick von @vera.zwahlen: «bis samstag gehört die wiese den pusteblumen» (Bild 1 von 2)
- **Heute zu sehen:** Wiese voller Pusteblumen
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a meadow full of dandelion clocks in backlight, a narrow trodden path through it, two young people walking along the edge seen from behind, village houses at the far end, Swiss Mittelland, late afternoon, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b082.jpg

- **Verwendet:** Einblick von @vera.zwahlen: «bis samstag gehört die wiese den pusteblumen» (Bild 2 von 2)
- **Heute zu sehen:** Hand hält eine Pusteblume
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a hand holding a single dandelion clock in front of a dark shaded hedge, a few seeds flying off, sleeve of a work jacket, meadow out of focus behind, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b083.jpg

- **Verwendet:** Einblick von @rahel.ammann: «den pilz lassen wir lieber stehen 🍄»
- **Heute zu sehen:** Heller Pilz im Moos
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
close-up of a pale mushroom with gills growing in moss on the forest floor, two pairs of worn skate shoes standing next to it, someone crouching, cropped, forest near Winterthur, damp autumn light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b084.jpg

- **Verwendet:** Einblick von @rahel.ammann: «mini-wald fürs zimmer, ableger zu vergeben» (Bild 1 von 2)
- **Heute zu sehen:** Glaskugel mit Sukkulenten
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a glass terrarium with small succulents and moss on a windowsill in a teenager's room, bright window, a hand holding out a tiny pot with a cutting, plain walls, Winterthur, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b085.jpg

- **Verwendet:** Einblick von @rahel.ammann: «mini-wald fürs zimmer, ableger zu vergeben» (Bild 2 von 2)
- **Heute zu sehen:** Sukkulenten dicht von oben
- **Grösse:** 840 × 1120, `--ar 3:4`

```
top-down view of many small succulent cuttings in yogurt cups and tiny pots crowded on a desk, a hand placing one more, ready to give away, window light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b086.jpg

- **Verwendet:** Einblick von @rahel.ammann: «keiner glaubte an den strunk. jetzt das 🌱»
- **Heute zu sehen:** Pflanze auf bemoostem Strunk
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a young plant with long leaves growing out of a mossy tree stump beside a forest path, a young person crouching next to it, only knee and hand visible, Swiss woodland, soft light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b088.jpg

- **Verwendet:** Einblick von @besa.krasniqi: «flohmarkt, grösse 38, einmal drin getanzt»
- **Heute zu sehen:** Weisse Pumps vor roter Wand
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a pair of second-hand white pumps standing on a paint-splattered floor in front of a red wooden wall, a dance bag and sneakers next to them, a young woman's legs cropped at the edge, rehearsal room, daylight, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b089.jpg

- **Verwendet:** Einblick von @besa.krasniqi: «bin nur wegen dem magenbrot da, ehrlich 🎡»
- **Heute zu sehen:** Riesenrad vor weissem Himmel
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
the top of a fairground Ferris wheel against a white sky, in the foreground a hand holding a paper bag of glazed gingerbread pieces, friends seen from behind walking between the stalls, Swiss autumn fair, overcast, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b090.jpg

- **Verwendet:**
  - Einblick von @ana.fernandes: «der schirm ist ausgeliehen, sieht man oder»
  - Einblick von @joana.ferreira: «eisfeld mit musik, nur zweimal hingefallen 😅» (zum Treffen «Eislaufen am Freitagabend»)
- **Heute zu sehen:** Roter Schirm, nasse Strasse
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a young person with an oversized red umbrella walking on a wet street at night, seen from behind, ice skates hanging over the shoulder, blurred floodlights of an outdoor ice rink ahead, reflections on the asphalt, Chur in winter, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b092.jpg

- **Verwendet:**
  - Einblick von @thurka.siva: «morgens fährt er durch, abends dieses licht» (Bild 1 von 2)
  - Spur von @sina.roth: «prüfung vorbei, endlich»
- **Heute zu sehen:** Frau am Perron, Zug verwischt
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a young woman with a backpack seen from behind standing on a Swiss railway platform, a red train rushing through in motion blur in front of her, hair blown by the draft, morning light, slightly tilted frame, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b093.jpg

- **Verwendet:**
  - Einblick von @thurka.siva: «morgens fährt er durch, abends dieses licht» (Bild 2 von 2)
  - Einblick von @mara.stalder: «aare links, stirnlampe an. wer läuft mit?» (zum Treffen «Laufen an der Aare»)
- **Heute zu sehen:** Leeres Perron in Abendsonne
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a small-town railway platform under a canopy at sunset, low sun at the end of the tracks, a young runner with a headlamp around the neck tying shoelaces on a bench, seen from the side, river and trees beyond the tracks, Aargau, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b094.jpg

- **Verwendet:** Einblick von @milan.petrovic: «1 problem mitbringen, 5 meinungen kriegen» (Bild 1 von 2; zum Treffen «Code und Kaffee»)
- **Heute zu sehen:** Hände tippen auf Laptop
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
several young people around a wooden café table, only hands and forearms visible: one typing on a laptop, others pointing at the screen, coffee cups and a phone, the screen turned away from the camera, café terrace in Zurich, afternoon light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b096.jpg

- **Verwendet:** Einblick von @milan.petrovic: «pferde auf dem screen, gleich ist vorlesung»
- **Heute zu sehen:** Laptop am Fenster, Pferdefoto
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a laptop on a desk by a window with blinds, the screen showing a photo of two horses on a pasture, a packed backpack leaning on the chair, a young person's arm grabbing a coffee cup, student room in Zurich, early morning before a lecture, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b097.jpg

- **Verwendet:**
  - Einblick von @milan.petrovic: «erstes tram und noch ganz leer»
  - Spur von @nevio.kaufmann: «unterwegs zur halle 🏀» (zum Treffen «Basketball am Samstagabend»)
- **Heute zu sehen:** Leeres Tram von innen
- **Grösse:** 960 × 1280, `--ar 3:4`

```
inside an almost empty early-morning tram in Zurich, view down the aisle with grab poles, one young person sitting with a basketball on their lap seen from behind, dark blue morning outside the windows, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b101.jpg

- **Verwendet:**
  - Einblick von @jelena.jovanovic: «achtung, der steg ist morgens noch feucht»
  - Profilfoto von @mael.gerber (Biel): «polymech-lehre, am see daheim»
- **Heute zu sehen:** Holzsteg, See, Berge im Dunst
- **Grösse:** 960 × 1280, `--ar 3:4`

```
close view of a damp wooden jetty with dew on the planks, calm lake and hazy hills behind, a young person in a hoodie walking carefully along it seen from behind, wet footprints on the wood, early morning, Lake Biel, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b103.jpg

- **Verwendet:**
  - Einblick von @lea.wyss: «zu zweit im nebel, geredet wird erst am ufer» (Bild 2 von 2; zum Treffen «Letzte Paddelrunde»)
  - Spur von @livia.stucki: «see heute spiegelglatt» (zum Treffen «Kalt baden am Samstag»)
- **Heute zu sehen:** Frau vorne im Kanu
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
view from the back seat of a canoe: a young woman in the front seat with a paddle seen from behind, mirror-smooth blue lake, mountains reflected, water dripping from the paddle, morning, Swiss lake, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b107.jpg

- **Verwendet:** Einblick von @livia.stucki: «40 sekunden lang gehört das alles mir»
- **Heute zu sehen:** Person schwebt unter Wasser
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
underwater shot of a person in a dark long-sleeved wetsuit floating curled up below the lake surface, sunbeams falling through green water, bubbles, seen from the side, face hidden, clear Swiss lake, summer, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b108.jpg

- **Verwendet:** Einblick von @tamara.bieri: «ein steg, ein berg im wasser, null empfang» (Bild 1 von 2)
- **Heute zu sehen:** Holzsteg in grünen Bergsee
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a wooden jetty leading out into a green mountain lake surrounded by forest, a mountain reflected in the water, a young person sitting at the end of the jetty seen from behind holding up a phone in search of signal, Swiss Alps, summer, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b109.jpg

- **Verwendet:** Einblick von @tamara.bieri: «ein steg, ein berg im wasser, null empfang» (Bild 2 von 2)
- **Heute zu sehen:** Berg spiegelt sich im See
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a mountain with clouds mirrored in a dark blue alpine lake, two small figures sitting on a rock at the shore seen from behind, a backpack beside them, quiet afternoon, Swiss Alps, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b110.jpg

- **Verwendet:** Einblick von @tamara.bieri: «dieser steg hat definitiv feierabend»
- **Heute zu sehen:** Schiefer Holzsteg im Teich
- **Grösse:** 840 × 1120, `--ar 3:4`

```
an old crooked wooden jetty sagging into a green pond with reeds, a young person standing on the bank looking at it with hands in jacket pockets, seen from the side, Swiss countryside, late afternoon, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b111.jpg

- **Verwendet:** Einblick von @nina.hartmann: «finken gefressen. und wer ist schuld? ich 🐶»
- **Heute zu sehen:** Schwarzer Junghund auf Holzboden
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a young black dog lying on a wooden floor looking up guiltily, a chewed felt slipper next to it, a young person's feet in socks standing at the frame edge, hallway of an apartment in Chur, daylight, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b113.jpg

- **Verwendet:** Einblick von @annina.mengelt: «zuggeschirr an. sie zieht aber auch ohne»
- **Heute zu sehen:** Schlittenhund mit Zuggeschirr
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a husky-type dog in a pulling harness straining forward on a snowy mountain path, the line taut to a young person on snowshoes cropped at the frame edge, mountain village in Graubünden behind, winter light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b114.jpg

- **Verwendet:**
  - Einblick von @annina.mengelt: «juna wollte weiter, ich wollte sitzen»
  - Spur von @annina.mengelt: «juna und ich, nebel unter uns»
- **Heute zu sehen:** Person mit Hund auf Felsen
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a young woman sitting on a rock with her dog, seen from behind, looking out over a valley filled with fog, the dog standing and keen to go on, hiking backpack, Graubünden mountains, morning, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b115.jpg

- **Verwendet:** Einblick von @annina.mengelt: «zwei vor uns, juna holt sie gleich ein»
- **Heute zu sehen:** Bergweg, weit vorne zwei
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a stony mountain trail through brown autumn slopes, two hikers far ahead, a dog running toward them in the middle distance, a hiking pole poking into the frame, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b117.jpg

- **Verwendet:** Einblick von @ben.loetscher: «friert ab 15 grad, die decke muss mit 🐶»
- **Heute zu sehen:** Mops in karierter Wolldecke
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a pug wrapped in a checked wool blanket sitting on the forest floor, a young person's hands tucking the blanket in, hiking boots cropped, forest near Lucerne, cool autumn day, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b118.jpg

- **Verwendet:** Einblick von @ben.loetscher: «mit papa auf dem pilatus. er war langsamer 😅» (Bild 1 von 3)
- **Heute zu sehen:** Wanderer mit Rucksack auf Felsen
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a middle-aged man with a big backpack seen from behind catching his breath on a rocky mountain trail, hazy mountains behind, the teenage photographer's hiking pole poking into the frame, mountains near Lucerne, summer, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b119.jpg

- **Verwendet:**
  - Einblick von @ben.loetscher: «mit papa auf dem pilatus. er war langsamer 😅» (Bild 2 von 3)
  - Profilfoto von @ben.loetscher (Luzern): «unihockey. verliere ungern»
- **Heute zu sehen:** Bergtal mit Fluss von oben
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
view down from a summit into a wide green valley with a winding river, blue sky, a young hiker's arm holding a phone at the frame edge, rocky edge in the foreground, central Switzerland, summer, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b120.jpg

- **Verwendet:** Einblick von @ben.loetscher: «mit papa auf dem pilatus. er war langsamer 😅» (Bild 3 von 3)
- **Heute zu sehen:** Bergtal, klein zwei Menschen
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a mountain valley with fir trees and rock faces, two small figures, a teenager and his father, standing at a trail junction in the lower right corner, seen from far away, Swiss pre-Alps, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b122.jpg

- **Verwendet:** Einblick von @sandro.mani: «viamala: unten der rhein, oben die brücke» (Bild 2 von 2; zum Treffen «Durch die Viamala»)
- **Heute zu sehen:** Hängebrücke durch Tannenwald
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a narrow footbridge seen from above crossing a gorge through dark fir forest, three young hikers in rain jackets walking across, white water far below, damp misty day, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b124.jpg

- **Verwendet:**
  - Einblick von @sandro.mani: «um 6 war der see noch spiegelglatt»
  - Profilfoto von @sandro.mani (Andeer): «fischen und schluchten»
- **Heute zu sehen:** Bergsee spiegelt Abendwolken
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a small mountain lake mirroring clouds in early light, rocks and pine trees on the shore, a young angler sitting on a rock seen from behind, fishing rod resting, a thermos beside him, Graubünden, 6 a.m., candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b127.jpg

- **Verwendet:** Einblick von @lina.wieland: «Meine Lesebank. Zuerst mal Laub wegwischen 🍂»
- **Heute zu sehen:** Parkbänke im orangen Laub
- **Grösse:** 960 × 1280, `--ar 3:4`

```
two park benches deep in bright orange autumn leaves, a young woman brushing leaves off one bench with her sleeve, a book under her arm, seen from the side, town park in Baden, October afternoon, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b128.jpg

- **Verwendet:** Einblick von @mirjam.caflisch: «aus dem brocki, die grüne tippt extrem laut» (Bild 1 von 2)
- **Heute zu sehen:** Türkise Schreibmaschine von oben
- **Grösse:** 960 × 1280, `--ar 3:4`

```
top-down view of a turquoise-green vintage typewriter on light wooden floorboards, a blank paper tag on a string still attached, hands typing, a sketchbook beside it, flat daylight, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b129.jpg

- **Verwendet:** Einblick von @mirjam.caflisch: «aus dem brocki, die grüne tippt extrem laut» (Bild 2 von 2)
- **Heute zu sehen:** Schwarze Schreibmaschine mit Blatt
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a black vintage typewriter with a sheet of paper loaded, seen from above on a white desk, comic-panel doodles on the sheet, a young person's fingers on the keys, window light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b132.jpg

- **Verwendet:**
  - Einblick von @elif.yilmaz: «4 gebracht, 6 mitgenommen. ups 🙈» (Bild 1 von 2)
  - Einblick von @alina.berisha: «3 teile gebracht und eine jacke gefunden 🧥»
- **Heute zu sehen:** Ladenwand mit Jacke und Bildern
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a clothes swap in a community room: a dark jacket with a pink shirt on a hook on a wooden wall, folded clothes on tables, a young person trying on a jacket seen from behind, another holding a pile of clothes, cropped, warm daylight, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b134.jpg

- **Verwendet:** Einblick von @elif.yilmaz: «kein preis drauf, hab 2 franken geboten»
- **Heute zu sehen:** Becher mit Briefmarkenaufdruck
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a hand holding a pale vintage mug with a faded stamp-like illustration over a flea market table, two Swiss franc coins in the other palm, crowded stalls blurred behind, Basel, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b135.jpg

- **Verwendet:** Einblick von @jan.fehr: «er läuft. nicht weit, aber er läuft 🙌»
- **Heute zu sehen:** Alter türkiser Kleinbus
- **Grösse:** 960 × 1280, `--ar 3:4`

```
an old turquoise minibus with a white roof and rust spots in front of trees, a puff of exhaust smoke, a young apprentice mechanic in overalls seen from behind with both arms raised, another leaning into the open engine hatch, no badges, workshop yard near Wil, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b136.jpg

- **Verwendet:** Einblick von @jan.fehr: «lenkrad ist fertig. fehlt nur noch der rest»
- **Heute zu sehen:** Lenkrad und türkises Armaturenbrett
- **Grösse:** 960 × 1280, `--ar 3:4`

```
the restored steering wheel and turquoise dashboard of an old car, the rest of the interior stripped bare, cables hanging, a hand in a work glove resting on the wheel, workshop light, no badges, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b137.jpg

- **Verwendet:** Einblick von @jan.fehr: «werkbank im lehrbetrieb, endlich feierabend» (Bild 1 von 2)
- **Heute zu sehen:** Altes Werkzeug auf Holz
- **Grösse:** 960 × 1280, `--ar 3:4`

```
old tools laid out on a dark wooden workbench: hatchet, hammers, flashlight and leather gloves, an apprentice's hands putting the last tool in place, workshop at the end of the day, warm low light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b138.jpg

- **Verwendet:** Einblick von @jan.fehr: «werkbank im lehrbetrieb, endlich feierabend» (Bild 2 von 2)
- **Heute zu sehen:** Schuppenwand mit Werkzeug und Seilen
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a dark shed wall with tools, cords and ropes hanging, an apprentice in overalls seen from behind hanging up a saw, the door open to the evening light, village workshop in eastern Switzerland, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b153.jpg

- **Verwendet:** Einblick von @ayla.koch: «reuss im dezember, kalt aber schön hell 📸» (zum Treffen «Fotospaziergang an der Reuss»)
- **Heute zu sehen:** Steinmauer, dunstiges Tal
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
an old stone wall along a river promenade in December, the river and old town rooftops in bright hazy winter light, a young person leaning on the wall photographing with a phone seen from behind, Lucerne, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

## Treffen-Titelbilder

### b001.jpg

- **Verwendet:**
  - Titelbild des Treffens «Abendrunde im Fürstenwald» (Fürstenwald, beim Parkplatz, Chur)
  - Einblick von @seraina.capaul: «mittwoch, stirnlampe an, waldboden federt» (zum Treffen «Abendrunde im Fürstenwald»)
  - Profilfoto von @seraina.capaul (Chur): «nach der schule laufen»
- **Heute zu sehen:** Föhrenwald mit geraden Stämmen
- **Grösse:** 840 × 1120, `--ar 3:4`

```
four young runners seen from behind jogging on a soft forest trail between tall straight pine trunks at dusk after school, headlamps switched on, beams catching light mist, one runner cropped at the left frame edge, pine needles on the ground, Swiss forest near Chur, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b005.jpg

- **Verwendet:**
  - Titelbild des Treffens «Samstag im Dählhölzli» (Tierpark Dählhölzli, beim Eingang, Bern)
  - Einblick von @selam.tesfay: «im nebel gelaufen und niemand hat geredet» (zum Treffen «Samstag im Dählhölzli»)
  - Profilfoto von @selam.tesfay (Bern): «samstags laufen, sonst beats»
- **Heute zu sehen:** Waldweg mit rotem Laub, Nebel
- **Grösse:** 840 × 1120, `--ar 3:4`

```
four young runners seen from behind on a wide forest path covered in red and orange leaves, thick fog swallowing the trees ahead, nobody talking, breath visible in the cold air, quiet Saturday morning in a city forest in Bern, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b007.jpg

- **Verwendet:**
  - Titelbild des Treffens «Sonntagskick» (Kunstrasen beim Schulhaus, Landquart)
  - Titelbild des Treffens «Hallenfussball am Mittwoch» (Turnhalle beim Schulhaus, Frauenfeld)
  - Einblick von @arben.shala: «kick im nebel. das tor sah man wenigstens» (zum Treffen «Sonntagskick»)
  - Profilfoto von @lars.huber (Frauenfeld): «fussball, schlecht aber gern»
- **Heute zu sehen:** Fussballtor im dichten Nebel
- **Grösse:** 1080 × 1440, `--ar 3:4`
- **Hinweis:** Das Bild ist auch Titelbild von «Hallenfussball am Mittwoch» (Turnhalle). Die übrigen Stellen passen zu Fussball draussen, darum zeigt der Prompt den Kunstrasen im Nebel. Für die Halle gibt es unten einen Zusatz-Prompt.

```
a football goal on an artificial turf pitch next to a Swiss village schoolhouse in thick fog, a handful of teenagers in mismatched training bibs playing a casual Sunday kick, figures small and half lost in the mist, one player seen from behind in the foreground, ball in the air, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b008.jpg

- **Verwendet:**
  - Titelbild des Treffens «Unihockey ohne Verein» (Turnhalle, Luzern Neustadt)
  - Einblick von @arben.shala: «von oben sieht der rasen fast ordentlich aus»
- **Heute zu sehen:** Fussballrasen von oben
- **Grösse:** 960 × 1280, `--ar 3:4`
- **Hinweis:** Das Bild ist auch Titelbild von «Unihockey ohne Verein» (Turnhalle). Ein Rasen von oben passt nicht zu Unihockey in der Halle. Der Prompt folgt der Caption; für das Treffen gibt es unten einen Zusatz-Prompt.

```
view from an upper window of a school building down onto a striped grass football pitch, a few teenagers small on the pitch kicking a ball around, the window frame cropped at the edge, long late-afternoon shadows, Swiss small town, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b009.jpg

- **Verwendet:**
  - Titelbild des Treffens «Anime schauen und zeichnen» (Jugendhaus, Chur)
  - Einblick von @valon.gashi: «2 stunden gesucht, war ein leerschlag 🙃»
- **Heute zu sehen:** Schreibtisch von oben mit Tastatur
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
top-down view of a cluttered dark desk late in the evening: laptop keyboard, a sketchbook with half-finished manga-style pencil drawings, pencils and eraser crumbs, phone, empty glass, a young person's hands resting on the keyboard cropped at the edge, warm desk lamp, screen glow, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b010.jpg

- **Verwendet:**
  - Titelbild des Treffens «Abendrunde nach Versam» (Bahnhof Ilanz)
  - Einblick von @andri.tschuor: «wasserpause vor dem tunnel, drin zieht es» (zum Treffen «Abendrunde nach Versam»)
  - Profilfoto von @andri.tschuor (Ilanz): «bike, auch im schnee»
- **Heute zu sehen:** Bergstrasse mit kleinem Tunnel
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a narrow mountain road with a stone retaining wall curving toward a small rough rock tunnel in Graubünden, three young cyclists stopped before the tunnel drinking from water bottles, seen from behind and from the side, bikes leaning on the wall, bike lights on, forested mountains, early evening, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b013.jpg

- **Verwendet:**
  - Titelbild des Treffens «Werkstattabend: Velos flicken» (Offene Werkstatt beim Bahnhof, Wil)
  - Einblick von @andri.tschuor: «mein velo steht da, wo es immer steht»
- **Heute zu sehen:** Grünes Velo am Holzschuppen
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a green city bike leaning against an old wooden shed with partly turquoise-painted boards, next to the open door of a small community bike workshop near a station, inside two young people seen from the side fixing a wheel on a repair stand, tools on the wall, evening light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b014.jpg

- **Verwendet:**
  - Titelbild des Treffens «Pumptrack am Samstag» (Pumptrack Grüze, Winterthur)
  - Einblick von @mia.schaerer: «training. ich bin die verschwommene links»
  - Einblick von @ben.loetscher: «neue stöcke, die alten sind jetzt tore» (zum Treffen «Unihockey ohne Verein»)
- **Heute zu sehen:** Verwischte Velofahrer, schwarzweiss
- **Grösse:** 960 × 1280, `--ar 3:4`
- **Hinweis:** Der Einblick «neue stöcke, die alten sind jetzt tore» (Unihockey) passt nicht zu Velos auf dem Pumptrack. Der Prompt folgt dem Treffen und der ersten Caption; für den Unihockey-Einblick gibt es unten einen Zusatz-Prompt.

```
teenagers on BMX bikes and scooters riding fast over the rollers of an asphalt pumptrack, helmets on, the rider on the left heavily motion blurred, panning shot, others waiting at the edge seen from behind, Saturday afternoon in Winterthur, overcast, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b015.jpg

- **Verwendet:**
  - Titelbild des Treffens «Laufen am See» (Schadaupark, beim Schloss, Thun)
  - Einblick von @mia.schaerer: «pause am see, das velo darf auch chillen»
  - Spur von @leon.baumann: «noch kurz ans wasser mit dem velo»
- **Heute zu sehen:** Person mit Velo am Seeufer
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a young person seen from behind standing against the low sun on a lakeside promenade, bike leaning on a park bench beside them, calm lake and green hills on the far shore, two runners passing in the background, Lake Thun, late afternoon backlight, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b016.jpg

- **Verwendet:**
  - Titelbild des Treffens «Laufen an der Aare» (Kettenbrücke, Aarau)
  - Einblick von @mia.schaerer: «um 7 gehört die strasse noch mir»
- **Heute zu sehen:** Strasse mit Tannen im Nebel
- **Grösse:** 960 × 1280, `--ar 3:4`

```
an empty road curving past dark fir trees into fog at dawn, one young runner with a headlamp seen from behind at the road edge, reflective strip on the jacket, river mist rising behind the trees, Aargau, blue hour, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b025.jpg

- **Verwendet:**
  - Titelbild des Treffens «Bouldern am Mittwoch» (Kletterhalle, Chur)
  - Einblick von @gianluca.bundi: «mittwoch wieder halle, der fels muss warten» (zum Treffen «Bouldern am Mittwoch»)
- **Heute zu sehen:** Sandsteintürme zwischen Bäumen
- **Grösse:** 840 × 1120, `--ar 3:4`

```
inside a bouldering gym on a weekday evening, a young climber seen from behind chalking up in front of a wall with colourful holds, another climber cropped on the wall above, thick crash mats, a big window showing a rocky mountain flank outside, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b026.jpg

- **Verwendet:**
  - Titelbild des Treffens «Bouldern am Donnerstag» (Boulderhalle, Bern)
  - Einblick von @gianluca.bundi: «die route startet irgendwo da im nebel» (Bild 1 von 2)
  - Profilfoto von @gianluca.bundi (Chur): «mittwochs in der kletterhalle»
- **Heute zu sehen:** Bewaldete Felswand im Nebel
- **Grösse:** 960 × 1280, `--ar 3:4`
- **Hinweis:** Treffen und Profil reden von der Halle, die Caption vom Fels im Nebel. Der Prompt zeigt Bouldern draussen (Crashpads), damit beides ungefähr passt.

```
two young climbers with bouldering crash pads on their backs walking toward a forested rock wall that rises out of dense fog, seen from behind, wet grass, the top of the rock lost in the mist, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b029.jpg

- **Verwendet:**
  - Titelbild des Treffens «Volleyball in der Halle» (Turnhalle, Appenzell)
  - Einblick von @noah.luethi: «gipfel für 4 leute, wir waren mehr»
  - Spur von @noah.luethi: «alle oben 🙌»
- **Heute zu sehen:** Gruppe auf felsigem Gipfel
- **Grösse:** 960 × 1280, `--ar 3:4`
- **Hinweis:** Das Bild ist auch Titelbild von «Volleyball in der Halle». Ein Gipfel passt nicht dazu. Der Prompt folgt Einblick und Spur; für das Treffen gibt es unten einen Zusatz-Prompt.

```
a group of about eight young hikers squeezed onto a tiny rocky summit, seen from slightly below and behind, arms raised, backpacks, blue sky with clouds, wide-angle phone shot, Swiss Alps, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b031.jpg

- **Verwendet:**
  - Titelbild des Treffens «Schlitteln am Brambrüesch» (Talstation Brambrüesch, Chur)
  - Einblick von @corina.fluetsch: «noch nicht präpariert, dafür ganz allein» (zum Treffen «Snowboarden auf der Lenzerheide»)
- **Heute zu sehen:** Verschneite Allee mit Raureif
- **Grösse:** 840 × 1120, `--ar 3:4`

```
an untouched snowy track through an avenue of bare frost-covered trees early in the morning, one young person far ahead seen from behind carrying a snowboard, a wooden sledge left at the side of the track in the foreground, fresh snow, Graubünden mountain village, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b032.jpg

- **Verwendet:**
  - Titelbild des Treffens «Snowboarden auf der Lenzerheide» (Talstation Rothorn, Lenzerheide)
  - Einblick von @corina.fluetsch: «sessel vor mir: weg im nebel. hab gewinkt»
- **Heute zu sehen:** Sesselbahn im Nebel
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
view from a chairlift seat: the chair in front with two young snowboarders seen from behind fading into the fog, one turning to wave, own snowboard dangling in the foreground, snowy slope below, flat grey light, Lenzerheide, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b033.jpg

- **Verwendet:**
  - Titelbild des Treffens «Schlitteln bei Mondschein» (Talstation, Langnau i.E.)
  - Einblick von @corina.fluetsch: «aussicht vom küchenfenster und hinterm haus» (Bild 1 von 2)
- **Heute zu sehen:** Verschneite Tannenäste im Gegenlicht
- **Grösse:** 960 × 1280, `--ar 3:4`

```
view through a kitchen window, window frame cropped at the edge, onto heavy snow-laden fir branches backlit by the moon behind a farmhouse in the Emmental, two young people with headlamps pulling sledges up a path in the background, cold blue evening, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b034.jpg

- **Verwendet:**
  - Titelbild des Treffens «Schlitteln am Sonntag» (Beim Dorfhang, Einsiedeln)
  - Einblick von @corina.fluetsch: «aussicht vom küchenfenster und hinterm haus» (Bild 2 von 2)
  - Einblick von @matteo.graf: «erste bahn, nur unsere spuren im schnee 🏂» (zum Treffen «Snowboarden in Wildhaus»)
  - Profilfoto von @corina.fluetsch (Davos): «snowboard + nebenjob am lift»
  - Profilfoto von @ronja.kaelin (Einsiedeln): «schlitteln > ski»
- **Heute zu sehen:** Verschneites Bergtal, blauer Himmel
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a snowy mountain valley under blue sky seen from the slope behind village houses, fresh powder with only two snowboard tracks curving down, two small figures with snowboards far below, a few kids with sledges on the gentle village slope at the bottom, bright winter sun, Switzerland, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b036.jpg

- **Verwendet:**
  - Titelbild des Treffens «Snowboarden in Wildhaus» (Bahnhof, Wattwil)
  - Einblick von @tiago.dasilva: «zimmerstunde und die lifte stehen noch still»
- **Heute zu sehen:** Skiliftmasten über dem Wolkenmeer
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
ski lift masts standing still on a meadow above a sea of clouds at dusk, a mountain range on the horizon, a young apprentice cook in a white kitchen jacket seen from behind on the back steps of a mountain hotel taking a break, eastern Swiss pre-Alps, cold blue light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b037.jpg

- **Verwendet:**
  - Titelbild des Treffens «Skitour am Schilt» (Bahnhof Glarus)
  - Einblick von @simon.jenny: «Plan war der Hang, geworden ist es der Wald» (Bild 1 von 2; zum Treffen «Skitour am Schilt»)
  - Profilfoto von @simon.jenny (Glarus): «Für Skitouren steh ich früh auf»
- **Heute zu sehen:** Verschneiter Hang mit Tannen
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a snowy mountain slope thick with fir trees in the lower part, three young ski tourers with skins on their skis climbing in a line through the trees, seen from behind, avalanche backpacks, early morning light, Glarus Alps, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b038.jpg

- **Verwendet:**
  - Titelbild des Treffens «Brettspiele am Donnerstagabend» (Jugendtreff beim Limmatplatz, Zürich)
  - Einblick von @simon.jenny: «Plan war der Hang, geworden ist es der Wald» (Bild 2 von 2; zum Treffen «Skitour am Schilt»)
- **Heute zu sehen:** Emailbecher auf Holztisch
- **Grösse:** 960 × 1280, `--ar 3:4`

```
white and orange enamel mugs of tea on a worn wooden table, a board game half set up between them with wooden pieces and dice, wool hats and gloves piled at the side, hands of young people reaching in from the frame edges, cosy youth club room in Zurich, warm lamp light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b039.jpg

- **Verwendet:**
  - Titelbild des Treffens «Freeride mit LVS-Übung» (Talstation, Disentis)
  - Einblick von @simon.jenny: «Die kleinen Punkte unten, das sind wir»
- **Heute zu sehen:** Gletscherberge, unten kleine Gruppe
- **Grösse:** 960 × 1280, `--ar 3:4`

```
steep glaciated mountains, at the bottom of the frame a small group of young freeriders in bright jackets walking across the snow in a line, tiny dots against the huge face, one holding an avalanche transceiver, clear cold morning, Surselva, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b040.jpg

- **Verwendet:**
  - Titelbild des Treffens «Blaue Stunde in der Altstadt» (Arcas, Chur)
  - Einblick von @silvan.collenberg: «remo wartet aufs blaue licht 📸» (zum Treffen «Blaue Stunde in der Altstadt»)
- **Heute zu sehen:** Mann mit Kamera am See
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a young man seen from behind holding an old film camera, waiting on a small old town square at blue hour, colourful old facades with the first lit windows, a friend crouching with a phone camera at the frame edge, Chur in winter, deep blue sky, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b041.jpg

- **Verwendet:**
  - Titelbild des Treffens «Eislaufen am Freitagabend» (Eisfeld Obere Au, Chur)
  - Einblick von @silvan.collenberg: «abends schnee, am morgen dann diese sicht» (Bild 1 von 2)
- **Heute zu sehen:** Strassenlaterne im Schneefall
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a street lamp glowing in heavy snowfall at night next to an outdoor ice rink, a few young skaters blurred under the floodlights beyond the rink boards, someone walking past with skates over the shoulder seen from behind, Chur, cold night, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b042.jpg

- **Verwendet:**
  - Titelbild des Treffens «Schneeschuhrunde ob Brig» (Treffpunkt Bahnhof, Brig)
  - Einblick von @silvan.collenberg: «abends schnee, am morgen dann diese sicht» (Bild 2 von 2)
  - Profilfoto von @elena.imboden (Brig): «wallis, schnee, schneeschuhe»
- **Heute zu sehen:** Tannen vor verschneitem Berg
- **Grösse:** 960 × 1280, `--ar 3:4`

```
dark fir trees in the foreground, behind them a snow-covered mountain in morning haze, three young snowshoers walking in a line through deep snow between the trees, seen from behind, crisp morning light, Valais above Brig, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b043.jpg

- **Verwendet:**
  - Titelbild des Treffens «Feuer im Wald» (Feuerstelle am Waldrand, Baden)
  - Einblick von @silvan.collenberg: «12 sekunden belichtet, ewig gefroren»
- **Heute zu sehen:** Sternenhimmel über Baumumrissen
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
long-exposure phone night shot of a starry sky above tree silhouettes at a forest edge shortly after sunset, warm glow of a campfire at the bottom with blurred silhouettes of young people sitting around it, slight noise, Swiss Mittelland in winter, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b049.jpg

- **Verwendet:**
  - Titelbild des Treffens «Fotospaziergang an der Reuss» (Kapellbrücke, Seite Bahnhof, Luzern)
  - Einblick von @linh.nguyen: «schwerer als mein handy und kann weniger»
- **Heute zu sehen:** Hände mit Kamera, Jeansjacke
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
two hands holding an old film camera in front of a denim jacket with a fleece collar, face out of frame, a phone sticking out of the jacket pocket, behind them a river promenade with an old wooden bridge in Lucerne blurred, overcast afternoon, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b052.jpg

- **Verwendet:**
  - Titelbild des Treffens «Töpfern ohne Vorkenntnis» (Werkstatt, Ilanz)
  - Einblick von @ursina.darms: «schale nr. 14, der tee steht sogar gerade» (zum Treffen «Töpfern ohne Vorkenntnis»)
- **Heute zu sehen:** Hand hält Teeschale von oben
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
top-down view of a hand holding a slightly lopsided handmade ceramic bowl with ginger tea and a lemon slice, clay on the fingers, pottery workshop table with other drying bowls and tools, another person's apron cropped at the edge, daylight from a workshop window, Ilanz, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b055.jpg

- **Verwendet:**
  - Titelbild des Treffens «Offenes Singen im Jugendhaus» (Saal im Jugendhaus, Chur)
  - Einblick von @curdin.luzi: «neue saiten. zwei tage klingen die besser»
- **Heute zu sehen:** Gitarrenkopf aus der Nähe
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
close-up of an acoustic guitar headstock with fresh shiny strings, the cut string ends still sticking out, hands of a young player tuning it, in the blurred background a small circle of young people on chairs singing in a youth centre room, warm lamp light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b056.jpg

- **Verwendet:**
  - Titelbild des Treffens «Beats bauen» (Bandraum im Jugendhaus, St. Gallen)
  - Einblick von @curdin.luzi: «platte springt bei 2:14 und ich mag es so»
  - Einblick von @aga.kowalska: «beat steht, text fehlt. wer schreibt mit?» (zum Treffen «Beats bauen»)
- **Heute zu sehen:** Plattenspielernadel auf Schallplatte
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
close-up of a turntable needle on a black vinyl record, next to it a laptop and a small pad controller with glowing pads, a notebook with an empty page, hands of a young producer cropped at the frame edge, band room in a youth centre, coloured fairy lights, evening, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b057.jpg

- **Verwendet:**
  - Titelbild des Treffens «Kellerkonzert» (Keller im Städtli, Ilanz)
  - Einblick von @curdin.luzi: «kellerkonzert. schlagzeug direkt im bauch» (zum Treffen «Kellerkonzert»)
- **Heute zu sehen:** Konzert mit blauem Bühnenlicht
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a tiny concert in a vaulted stone cellar, blue stage light, a drummer half hidden behind the cymbals, about a dozen young people in the foreground seen from behind with raised arms, very close to the band, grainy low-light phone shot, small town in Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b058.jpg

- **Verwendet:**
  - Titelbild des Treffens «Basketball am Samstagabend» (Offene Turnhalle, Zürich Kreis 4)
  - Einblick von @gion.cathomas: «zwei vom sommer, alle hände konnten den text» (Bild 1 von 2)
- **Heute zu sehen:** Grosse Bühne, erhobene Hände
- **Grösse:** 1080 × 1440, `--ar 3:4`
- **Hinweis:** Das Bild ist auch Titelbild von «Basketball am Samstagabend». Eine Festivalbühne passt nicht dazu. Der Prompt folgt der Caption; für das Treffen gibt es unten einen Zusatz-Prompt.

```
an open-air festival stage under a tent roof in backlight on a summer evening, silhouettes of many raised hands of young people in the foreground, everyone singing along, small Swiss summer festival, warm stage lights and dust in the air, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b059.jpg

- **Verwendet:**
  - Titelbild des Treffens «Jam im Jugendhaus» (Jugendhaus, Wattwil)
  - Einblick von @gion.cathomas: «zwei vom sommer, alle hände konnten den text» (Bild 2 von 2)
- **Heute zu sehen:** Scheinwerfer über Konzertpublikum
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
spotlight beams fanning out over a small crowd in a youth centre hall, silhouettes of raised arms in the foreground, on a low stage young musicians with guitar, bass and drums seen from the side, haze, grainy phone shot, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b067.jpg

- **Verwendet:**
  - Titelbild des Treffens «Zusammen kochen» (Küche im Quartiertreff, Chur)
  - Einblick von @marco.lardi: «freitag pizzoccheri. die zwiebel zittert 🧅» (zum Treffen «Zusammen kochen»)
- **Heute zu sehen:** Zwiebel und Gemüse auf Brett
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a halved red onion, peppercorns, parsley, savoy cabbage and potatoes on a wooden cutting board in a community centre kitchen, hands of a young person chopping, other young people cooking at the stove blurred behind, steam, warm evening light, Chur, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b071.jpg

- **Verwendet:**
  - Titelbild des Treffens «Latte Art nach Feierabend» (Rösterei im Kreis 5, Zürich)
  - Einblick von @fabio.rossi: «die glocke hab ich genau einmal benutzt»
- **Heute zu sehen:** Cappuccino neben Tischglocke
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a cappuccino with a slightly wonky latte art heart on a wooden counter next to a small service bell and a few receipts, a young person's hands with a milk jug cropped at the frame edge, small coffee roastery in Zurich in the evening, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b072.jpg

- **Verwendet:**
  - Titelbild des Treffens «Samstagsofen: Birnentorte» (Küche im Quartiertreff, Chur)
  - Einblick von @chiara.zala: «birnentorte, schönste birne obendrauf 🍐» (zum Treffen «Samstagsofen: Birnentorte»)
- **Heute zu sehen:** Birnentorte auf Holzbrett
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
top-down view of a homemade pear and nut tart on a wooden board, one perfect pear half on top, flour on the table, several hands of young people reaching in with forks, community centre kitchen in Chur, warm afternoon light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b087.jpg

- **Verwendet:**
  - Titelbild des Treffens «Hip-Hop ohne Vorkenntnis» (Saal im Jugendhaus, Chur)
  - Einblick von @besa.krasniqi: «heimweg und die füsse sind noch im takt» (zum Treffen «Hip-Hop ohne Vorkenntnis»)
- **Heute zu sehen:** Gasse mit Lichterketten, Nacht
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a cobbled old town lane at night strung with fairy lights, three young people walking home seen from behind, one doing a dance step mid-stride, motion blur, hoodies and sneakers, Chur, winter evening, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b091.jpg

- **Verwendet:**
  - Titelbild des Treffens «Code und Kaffee» (Café beim Idaplatz, Zürich)
  - Einblick von @thurka.siva: «zuerst auf papier. der laptop glaubt alles»
- **Heute zu sehen:** Laptop, Notizbuch, Kopfhörer von oben
- **Grösse:** 960 × 1280, `--ar 3:4`

```
top-down view of a café table: a laptop with a plain lid, a squared notebook with hand-drawn boxes and arrows, a pen, headphones, two coffee cups, hands of two young people pointing at the sketch, neighbourhood café in Zurich, daylight, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b095.jpg

- **Verwendet:**
  - Titelbild des Treffens «Lernen vor der Prüfung» (Stadtbibliothek Katharinen, St. Gallen)
  - Einblick von @milan.petrovic: «1 problem mitbringen, 5 meinungen kriegen» (Bild 2 von 2; zum Treffen «Code und Kaffee»)
- **Heute zu sehen:** Hand schreibt in Notizbuch
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a hand writing in a small notebook on a wooden table, a laptop blurred behind, a stack of textbooks and a highlighter, other young people studying at the same long table out of focus, quiet city library reading room in St. Gallen, evening lamp light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b098.jpg

- **Verwendet:**
  - Titelbild des Treffens «Skaten in der Halle» (Skatehalle, Winterthur)
  - Einblick von @luca.crameri: «anderer trick als geplant, aber gestanden 🛹»
  - Einblick von @rahel.ammann: «trick: ollie. status bei mir: bald» (zum Treffen «Skaten in der Halle»)
  - Spur von @rahel.ammann: «letzte runde vor dem znacht 🛹»
- **Heute zu sehen:** Skater im Sonnenuntergang
- **Grösse:** 1080 × 1440, `--ar 3:4`
- **Hinweis:** Treffen in der Halle, Captions und Spur draussen am Abend: der Prompt zeigt eine Skatehalle mit offenem Tor und Abendsonne.

```
a covered skate hall with its big gate wide open, low evening sun streaming in, a teenage skater in silhouette landing a trick on a ramp, another one practising ollies on flat ground seen from the side, dust in the light, Swiss town, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b099.jpg

- **Verwendet:**
  - Titelbild des Treffens «Skaten am Rhein» (Skatepark beim Rhein, Basel)
  - Einblick von @luca.crameri: «das kleine board für den weg zur kanti»
  - Einblick von @lio.meier: «kalt, trocken, rampe frei. wer kommt?» (zum Treffen «Skaten am Rhein»)
- **Heute zu sehen:** Kleines Skateboard an Wand
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a small cruiser skateboard leaning against a concrete ramp in an empty outdoor skatepark by the river on a cold dry day, a school backpack beside it, a young skater's legs cropped at the frame edge, bare trees and riverbank behind, Basel, crisp winter light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b100.jpg

- **Verwendet:**
  - Titelbild des Treffens «Yoga am Sonntag» (Saal im Quartiertreff Riesbach, Zürich)
  - Einblick von @jelena.jovanovic: «sonntag: matten raus, genau hier. wer kommt?» (zum Treffen «Yoga am Sonntag»)
- **Heute zu sehen:** Holzbank auf Deck am Wasser
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a wide wooden deck right at Lake Zurich with a bench, two rolled-out yoga mats and a few rolled-up ones waiting, a young woman unrolling a mat seen from behind, calm water, Sunday morning light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b102.jpg

- **Verwendet:**
  - Titelbild des Treffens «Letzte Paddelrunde» (Bootssteg beim Lido, Luzern)
  - Einblick von @lea.wyss: «zu zweit im nebel, geredet wird erst am ufer» (Bild 1 von 2; zum Treffen «Letzte Paddelrunde»)
  - Spur von @sandro.mani: «früh raus aufs wasser»
- **Heute zu sehen:** Zwei im Kanu, Nebel
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
two young people in hoodies and life vests paddling a green canoe across a foggy lake, seen from behind and slightly from the side, still water, the shore barely visible, early evening, Lake Lucerne, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b104.jpg

- **Verwendet:**
  - Titelbild des Treffens «Spaziergang am Bielersee» (Seeufer beim Strandboden, Biel)
  - Einblick von @lea.wyss: «jemand hat brot dabei und alle wissen es 🦢»
- **Heute zu sehen:** Möwen und Schwäne, grauer See
- **Grösse:** 960 × 1280, `--ar 3:4`

```
gulls flying and swans gathering near the shore of a grey lake, a group of young people in warm jackets on the lakeside path seen from behind, one holding a paper bag of bread, Lake Biel promenade, overcast winter afternoon, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b105.jpg

- **Verwendet:**
  - Titelbild des Treffens «Schwimmen im Hallenbad» (Hallenbad Weyermannshaus, Bern)
  - Einblick von @livia.stucki: «7 grad, die ersten 10 sekunden zählen 🥶» (Bild 1 von 2; zum Treffen «Kalt baden am Samstag»)
  - Spur von @jael.schmid: «rhein, kalt aber gut»
- **Heute zu sehen:** Person krault durch dunkles Wasser
- **Grösse:** 1080 × 1440, `--ar 3:4`
- **Hinweis:** Das Bild ist auch Titelbild von «Schwimmen im Hallenbad». Die Caption («7 grad») und die Spur («rhein») spielen im kalten Wasser draussen, darum zeigt der Prompt offenes Wasser. Für das Hallenbad gibt es unten einen Zusatz-Prompt.

```
a young person in a bright swim cap and goggles swimming front crawl through dark cold open water, splashes, seen from the side close to the water surface, a friend's hands holding towels at the frame edge, grey morning, Swiss lake, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b106.jpg

- **Verwendet:**
  - Titelbild des Treffens «Kalt baden am Samstag» (Seeufer beim Zürichhorn, Zürich)
  - Einblick von @livia.stucki: «7 grad, die ersten 10 sekunden zählen 🥶» (Bild 2 von 2; zum Treffen «Kalt baden am Samstag»)
- **Heute zu sehen:** Badeleiter am Holzsteg
- **Grösse:** 960 × 1280, `--ar 3:4`

```
the handrail of a swim ladder on a wooden jetty, calm lake in cold morning light, towels and a thermos of tea on the planks, a young person climbing down into the water, only shoulders and an arm visible, Lake Zurich in winter, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b112.jpg

- **Verwendet:**
  - Titelbild des Treffens «Sonntagsrunde am Rhein» (Obere Au, beim Parkplatz, Chur)
  - Einblick von @nina.hartmann: «der dackel von frau jörg gibt das tempo vor» (zum Treffen «Sonntagsrunde am Rhein»)
- **Heute zu sehen:** Dackel im hohen Gras
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a brown dachshund sniffing in tall grass on a riverside dam path, the leash leading up to a young person cropped at the frame edge, two more young people with a dog walking ahead seen from behind, Rhine near Chur, Sunday afternoon, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b116.jpg

- **Verwendet:**
  - Titelbild des Treffens «Gitarrenrunde am Feuer» (Feuerstelle beim Schwimmbad, Thusis)
  - Einblick von @annina.mengelt: «kaffee vom gaskocher, schmeckt nach blech ☕»
- **Heute zu sehen:** Dampfender Metallbecher vor Blau
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a steaming metal camping cup on a rock next to a small gas stove, blue dusk behind, young people sitting around a fire in the background, one playing guitar, seen from behind, near Thusis, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b121.jpg

- **Verwendet:**
  - Titelbild des Treffens «Durch die Viamala» (Bahnhof Thusis)
  - Einblick von @sandro.mani: «viamala: unten der rhein, oben die brücke» (Bild 1 von 2; zum Treffen «Durch die Viamala»)
- **Heute zu sehen:** Tiefe Schlucht im Nebel
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a narrow deep rock gorge in fog, a river rushing over rocks far below, steep stone steps with a railing leading down, two young hikers seen from behind descending, an old stone bridge high above, Graubünden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b123.jpg

- **Verwendet:**
  - Titelbild des Treffens «Fotospaziergang am Rhein» (Rheinufer, Schaffhausen)
  - Einblick von @sandro.mani: «seit einer stunde so. gefangen: nix 🎣»
  - Profilfoto von @amira.haddad (Schaffhausen): «fotografiere alles, was fliesst»
- **Heute zu sehen:** Person am steinigen Bergfluss
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a young person standing small on the stony bank of a fast river holding a fishing rod, another young person nearby photographing the water with a phone, forest in fog behind, seen from behind, cool morning, Switzerland, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b125.jpg

- **Verwendet:**
  - Titelbild des Treffens «Bücher tauschen» (Stadtbibliothek, Baden)
  - Einblick von @lina.wieland: «Ein Buch gebracht, ein anderes mitgenommen 📚» (zum Treffen «Bücher tauschen»)
- **Heute zu sehen:** Aufgeklebte Buchseiten, dicht an dicht
- **Grösse:** 840 × 1120, `--ar 3:4`

```
a long table in a library event room covered with second-hand books for swapping, young people browsing seen from the side and from behind, hands holding books with plain covers, warm evening light, Baden, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b126.jpg

- **Verwendet:**
  - Titelbild des Treffens «Bücher tauschen bei Tee» (Stadtbibliothek, Baden)
  - Einblick von @lina.wieland: «Ferien = fremde Bibliotheken anschauen»
- **Heute zu sehen:** Runde Bibliothek mit Regalen
- **Grösse:** 960 × 1280, `--ar 3:4`

```
inside a bright library with tall curved shelves full of books over two floors, a young woman with a backpack seen from behind looking up, a teapot and cups on a small table in the reading corner, quiet afternoon, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b130.jpg

- **Verwendet:**
  - Titelbild des Treffens «Zeichnen im Museumscafé» (Café im Landesmuseum, Zürich)
  - Einblick von @mirjam.caflisch: «mein comic ist im heft, seite 14 ✨»
- **Heute zu sehen:** Heft und Notizbuch auf Tisch
- **Grösse:** 960 × 1280, `--ar 3:4`

```
an open sketchbook with pencil comic panels, a black notebook and pencils on a wooden café table, dried twigs in a small vase, two young people drawing, only hands and sleeves visible, museum café with tall windows, afternoon light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b131.jpg

- **Verwendet:**
  - Titelbild des Treffens «Flohmarkt und Zmorge» (Petersplatz, beim Brunnen, Basel)
  - Einblick von @elif.yilmaz: «schulhefte von 1950, ungeöffnet gekauft 👀» (zum Treffen «Flohmarkt und Zmorge»)
- **Heute zu sehen:** Alte Hefte mit Schnur
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a stack of old school exercise books tied with string on a flea market table, an old dip pen beside it, a young person's hands untying the string, other stalls and people under trees blurred behind, Saturday morning in Basel, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b133.jpg

- **Verwendet:**
  - Titelbild des Treffens «Kleider tauschen» (Quartiertreff Kreis 5, Zürich)
  - Einblick von @elif.yilmaz: «4 gebracht, 6 mitgenommen. ups 🙈» (Bild 2 von 2)
- **Heute zu sehen:** T-Shirts an der Kleiderstange
- **Grösse:** 960 × 1280, `--ar 3:4`

```
colourful plain T-shirts on wooden hangers on a clothes rack in a neighbourhood community room, young people browsing seen from the side and from behind, a hand pulling out a shirt, evening, Zurich, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b139.jpg

- **Verwendet:**
  - Titelbild des Treffens «Spieleabend am Freitag» (Jugendraum beim Bahnhof, Altdorf)
  - Einblick von @flurin.derungs: «4 stühle stehen schon. wer bringt den 5.?» (zum Treffen «Spielabend am Dienstag»)
  - Profilfoto von @flurin.derungs (Domat/Ems): «dienstags spieleabend, komm vorbei»
  - Profilfoto von @mauro.arnold (Altdorf): «brettspiele und viel zu viel tee»
- **Heute zu sehen:** Esstisch mit weissen Schalenstühlen
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a wooden table with four mismatched chairs set up for a game night, a board game box and cards ready, a teapot and cups, a young person carrying a fifth chair through the door seen from behind, bright youth room near a station, early evening, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b140.jpg

- **Verwendet:**
  - Titelbild des Treffens «Zusammen lernen im Café» (Café beim Bahnhof, Olten)
  - Einblick von @flurin.derungs: «2 espressi und die revanche ist abgemacht»
  - Spur von @chiara.zala: «zmorge mit den mädels ☕»
  - Profilfoto von @zoe.studer (Olten): «kanti olten, lerne lieber zu zweit»
- **Heute zu sehen:** Espressotassen im Café
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
two green espresso cups, a phone and open notebooks on a long wooden table in a café near a station, a plate with a croissant, young people sitting further along the table blurred, hands of two friends in the foreground, morning light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b141.jpg

- **Verwendet:**
  - Titelbild des Treffens «Spielabend am Dienstag» (Café beim Bahnhof, Domat/Ems)
  - Einblick von @jonas.keller: «mega bequeme bank. bis man verliert»
- **Heute zu sehen:** Café-Ecke mit grüner Lederbank
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
a café corner with a green leather bench, a wooden table with a card game in progress, framed pictures and a copper lamp, two young people on the bench seen from the side, one slumped back after losing, evening, Domat/Ems, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b142.jpg

- **Verwendet:**
  - Titelbild des Treffens «Mario Kart mit Turnier» (Jugendhaus, Emmen)
  - Titelbild des Treffens «FIFA-Turnier mit Pizza» (Jugendhaus, St. Gallen)
  - Einblick von @jonas.keller: «göttibub schlägt mich 7:0, ich übe jetzt 🎮»
  - Einblick von @elia.huber: «rainbow road, platz 3. bin zufrieden» (zum Treffen «Mario Kart mit Turnier»)
- **Heute zu sehen:** Controller vor einer Konsole
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
two young people seen from behind sitting on a sofa with game controllers in their hands, a colourful racing game on the TV out of focus, a boy of about ten next to them with arms raised in victory, snacks on the floor, evening lamp light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b143.jpg

- **Verwendet:**
  - Titelbild des Treffens «Sonnenuntergang am Zugersee» (Seepromenade, Zug)
  - Profilfoto von @livia.stucki (Zürich): «vor 8 im see schwimmen»
  - Profilfoto von @nico.iten (Zug): «zug, see, sonnenuntergang. fertig»
- **Heute zu sehen:** See mit Schilf, Abenddunst
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a lake with reeds in the foreground, mountains in evening haze on the far shore, a small sailboat, three young people sitting on the lakeside wall seen from behind sharing a thermos, Lake Zug at sunset, warm low light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b145.jpg

- **Verwendet:**
  - Titelbild des Treffens «Basketball am Sonntag» (Turnhalle, Basel Kleinbasel)
  - Einblick von @kian.mohammadi: «letzter wurf kurz vor hallenschluss» (zum Treffen «Basketball am Sonntag»)
  - Spur von @valon.gashi: «endlich feierabend»
- **Heute zu sehen:** Regentropfen an Scheibe, Lichter
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
raindrops on a window pane, behind it a lit school gym at dusk, a blurred young player taking a last shot at the basket, streetlights reflecting on the wet schoolyard, Basel, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b148.jpg

- **Verwendet:**
  - Titelbild des Treffens «Stallabend mit Fondue» (Hof Gfellen, Entlebuch)
  - Einblick von @luana.kaelin: «stall ausgemistet, jetzt darf ich reiten 🐴»
  - Spur von @joana.ferreira: «meine haare am montag»
- **Heute zu sehen:** Hochlandrind mit langem Fell
- **Grösse:** 960 × 1280, `--ar 3:4`

```
a shaggy red-brown Highland cow standing in a muddy farmyard at dusk, behind it a lit barn door where a young person leads a horse out, a pitchfork leaning on the wall, warm stable light, Entlebuch, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b150.jpg

- **Verwendet:**
  - Titelbild des Treffens «Sonnenaufgang auf dem Gurten» (Talstation Gurtenbahn, Wabern)
  - Einblick von @noah.luethi: «um 8 oben, der nebel lag unter uns 🌅» (zum Treffen «Sonnenaufgang auf dem Gurten»)
  - Spur von @simon.jenny: «Endlich über dem Nebel»
- **Heute zu sehen:** Person über dem Wolkenmeer
- **Grösse:** 960 × 1280, `--ar 3:4`

```
young people sitting on a hilltop meadow above a sea of fog at sunrise, seen from behind, sharing a braided Swiss Zopf bread, the city hidden under the fog, the Alps glowing on the horizon, breath visible in the cold, near Bern, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b184.jpg

- **Verwendet:**
  - Titelbild des Treffens «Rundlauf nach der Schule» (Stadtpark, bei den Pingpongtischen, Winterthur)
  - Einblick von @selin.arslan: «rundlauf zu zwölft, 3 runden überlebt 🏓» (zum Treffen «Rundlauf nach der Schule»)
- **Heute zu sehen:** Pingpongtisch aus Stahl im Park
- **Grösse:** 960 × 720, `--ar 4:3`

```
a blue steel ping-pong table with a perforated metal net in a town park after school, about a dozen teenagers running around it playing round-the-table, seen from the side, motion blur, school backpacks piled on the grass, a swing and young trees behind, Winterthur, afternoon light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 4:3 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

## Spuren

### b152.jpg

- **Verwendet:** Spur von @noel.brunner: «Übezeit, Handy weg»
- **Heute zu sehen:** Altes Weckerzifferblatt aus der Nähe
- **Grösse:** 1080 × 1440, `--ar 3:4`

```
an old wind-up alarm clock with a gold rim and a plain dial with simple tick marks on top of an upright piano, a phone lying face down beside it, a young pianist's hands on the keys out of focus below, evening lamp light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b154.jpg

- **Verwendet:** Spur von @martina.deplazes, ohne Text (Profil: «freeride, wenn ich darf»)
- **Heute zu sehen:** Beine auf Holzsteg im Wald
- **Grösse:** 840 × 1120, `--ar 3:4`

```
legs of a young person in hiking boots walking over a wooden boardwalk through a forest, slight motion blur, mossy ground, Surselva, overcast, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b155.jpg

- **Verwendet:** Spur von @andri.tschuor, ohne Text (Profil: «bike, auch im schnee»)
- **Heute zu sehen:** Bahngleise zwischen Wald und Wiesen
- **Grösse:** 840 × 1120, `--ar 3:4`

```
straight railway tracks running between forest and meadows into the distance, seen from a gravel path beside them, a mountain bike handlebar with a gloved hand in the foreground, Graubünden valley, cool morning, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b156.jpg

- **Verwendet:** Spur von @gion.cathomas, ohne Text (Profil: «bass in einer kellerband»)
- **Heute zu sehen:** Feuerwerk über einer Ortschaft
- **Grösse:** 960 × 1280, `--ar 3:4`

```
fireworks over the lights of a Swiss village at night on the 1st of August, a group of young people on a hillside watching seen from behind, one with a bass guitar case, phone screens raised, smoke drifting, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

## Profilbilder und Profilfotos

### b157.jpg

- **Verwendet:** Profilbild von @seraina.capaul (Chur): «nach der schule laufen»
- **Heute zu sehen:** Füsse in Turnschuhen, Wiese
- **Grösse:** 640 × 640, `--ar 1:1`

```
feet in worn running shoes stretched out on dry grass after a run, leggings, trees and blue sky behind, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b158.jpg

- **Verwendet:** Profilbild von @andri.tschuor (Ilanz): «bike, auch im schnee»
- **Heute zu sehen:** Grünes Velo am Schuppen
- **Grösse:** 640 × 640, `--ar 1:1`

```
close crop of a muddy mountain bike wheel and frame standing in fresh snow, leaning against a wooden shed, winter light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b159.jpg

- **Verwendet:** Profilbild von @dario.pola (Chur): «alles mit dem velo»
- **Heute zu sehen:** Weisses Velo an Backsteinwand
- **Grösse:** 640 × 640, `--ar 1:1`

```
a white city bike with a crate on the front rack leaning against a red brick wall next to a yellow door, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b160.jpg

- **Verwendet:** Profilbild von @ladina.cavegn (Chur): «sobald es schneit: snowboard»
- **Heute zu sehen:** Strickmütze von hinten
- **Grösse:** 640 × 640, `--ar 1:1`

```
back of a young person's head in a grey knitted beanie and brown hoodie, snowboard over the shoulder, snowy slope behind, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b161.jpg

- **Verwendet:** Profilbild von @aga.kowalska (St. Gallen): «beats am laptop»
- **Heute zu sehen:** Katzennase ganz nah
- **Grösse:** 640 × 640, `--ar 1:1`

```
a cat sniffing curiously at a laptop keyboard and headphones on a desk, small home studio corner, warm lamp light, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b162.jpg

- **Verwendet:** Profilbild von @corina.fluetsch (Davos): «snowboard + nebenjob am lift»
- **Heute zu sehen:** Sesselbahn im Nebel
- **Grösse:** 640 × 640, `--ar 1:1`

```
a chairlift arriving at a lift station in fog, a lift attendant's gloved hand on the safety bar, snowboarders getting off, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b163.jpg

- **Verwendet:** Profilbild von @remo.camenisch (Landquart): «fotorunde in chur, komm mit»
- **Heute zu sehen:** Alte Sucherkamera, ganz nah
- **Grösse:** 640 × 640, `--ar 1:1`

```
an old silver film camera hanging from a strap against a dark jacket, old town lights blurred behind, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b164.jpg

- **Verwendet:** Profilbild von @ursina.darms (Ilanz): «töpfern in der offenen werkstatt»
- **Heute zu sehen:** Milchkaffee von oben auf Rot
- **Grösse:** 640 × 640, `--ar 1:1`

```
top-down view of a handmade ceramic cup of milky coffee held in clay-dusted hands on a red-painted workshop table, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b165.jpg

- **Verwendet:** Profilbild von @curdin.luzi (Thusis): «gitarre, meistens richtig»
- **Heute zu sehen:** Gitarrenkopf aus der Nähe
- **Grösse:** 640 × 640, `--ar 1:1`

```
a hand forming a chord on the neck of an acoustic guitar, campfire glow, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b166.jpg

- **Verwendet:** Profilbild von @noel.brunner (Winterthur): «Klavier, am liebsten Filmmusik»
- **Heute zu sehen:** Ältere Hände am Klavier
- **Grösse:** 640 × 640, `--ar 1:1`

```
young hands on piano keys, soft lamp light, sheet music edge blurred, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b167.jpg

- **Verwendet:** Profilbild von @chiara.zala (Chur): «backe nach nonnas rezepten»
- **Heute zu sehen:** Himbeeren in weisser Schale
- **Grösse:** 640 × 640, `--ar 1:1`

```
flour-dusted hands pressing dough into a tart tin, a bowl of raspberries beside it, an old handwritten recipe card blurred and unreadable, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b168.jpg

- **Verwendet:** Profilbild von @joana.ferreira (Domat/Ems): «koche portugiesisch. und viel»
- **Heute zu sehen:** Erdbeeren in Kartonkörbchen
- **Grösse:** 640 × 640, `--ar 1:1`

```
a big pot of stew steaming on a home stove, a hand stirring with a wooden spoon, a bowl of strawberries for dessert on the counter, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b169.jpg

- **Verwendet:** Profilbild von @leonie.thoeny (Prättigau): «lehre als gärtnerin in schiers»
- **Heute zu sehen:** Orange Blüten aus der Nähe
- **Grösse:** 640 × 640, `--ar 1:1`

```
orange flowers in a greenhouse, a gardening glove holding a seedling pot, soil on the fingers, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b170.jpg

- **Verwendet:** Profilbild von @vera.zwahlen (Thun): «floristin-lehre, laufen am see»
- **Heute zu sehen:** Orange Tulpen vor Grün
- **Grösse:** 640 × 640, `--ar 1:1`

```
a hand tying a bouquet of orange tulips with string on a florist's workbench, dark green background, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b171.jpg

- **Verwendet:** Profilbild von @rahel.ammann (Winterthur): «skate seit der 5. klasse»
- **Heute zu sehen:** Heller Pilz im Moos
- **Grösse:** 640 × 640, `--ar 1:1`

```
worn skate shoes resting on a scuffed skateboard on concrete, seen from above, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b172.jpg

- **Verwendet:** Profilbild von @besa.krasniqi (Chur): «hip-hop tanzen und weitergeben»
- **Heute zu sehen:** Weisse Pumps vor roter Wand
- **Grösse:** 640 × 640, `--ar 1:1`

```
white sneakers mid-step on a paint-splattered dance studio floor, red wooden wall behind, motion blur, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b173.jpg

- **Verwendet:** Profilbild von @luca.crameri (Chur): «skate zur kanti»
- **Heute zu sehen:** Kleines Skateboard an Wand
- **Grösse:** 640 × 640, `--ar 1:1`

```
a small cruiser skateboard strapped to a school backpack, leaning against a white wall, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b174.jpg

- **Verwendet:** Profilbild von @lea.wyss (Luzern): «paddeln, im winter unihockey»
- **Heute zu sehen:** Segelbootbug über dunklem Wasser
- **Grösse:** 640 × 640, `--ar 1:1`

```
the bow of a green canoe and a paddle blade dipping into dark lake water, seen from the seat, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b175.jpg

- **Verwendet:** Profilbild von @livia.stucki (Zürich): «vor 8 im see schwimmen»
- **Heute zu sehen:** Badeleiter am Holzsteg
- **Grösse:** 640 × 640, `--ar 1:1`

```
a swim ladder handrail on a wooden jetty at dawn, a swim cap and goggles hanging on it, calm lake, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b176.jpg

- **Verwendet:** Profilbild von @nina.hartmann (Chur): «mit balu am rhein unterwegs»
- **Heute zu sehen:** Schwarzer Junghund auf Holzboden
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young black dog on a leash on a riverside gravel path, seen from above, the owner's sneakers at the edge, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b177.jpg

- **Verwendet:** Profilbild von @annina.mengelt (Splügen): «wandern mit juna 🐕»
- **Heute zu sehen:** Schlittenhund mit Zuggeschirr
- **Grösse:** 640 × 640, `--ar 1:1`

```
a husky-type dog in a harness looking sideways on a mountain trail, alpine meadow behind, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b178.jpg

- **Verwendet:** Profilbild von @ben.loetscher (Luzern): «unihockey. verliere ungern»
- **Heute zu sehen:** Mops in Wolldecke
- **Grösse:** 640 × 640, `--ar 1:1`

```
a pug sitting next to a floorball stick on a gym bag, close crop, indoor light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b179.jpg

- **Verwendet:** Profilbild von @sandro.mani (Andeer): «fischen und schluchten»
- **Heute zu sehen:** Emailbecher auf Holztisch
- **Grösse:** 640 × 640, `--ar 1:1`

```
an enamel mug of coffee on a rock next to a fishing reel, mountain stream blurred behind, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b180.jpg

- **Verwendet:** Profilbild von @lina.wieland (Baden): «Lese im Zug, auch im Stehen»
- **Heute zu sehen:** Altes Buch auf Holztisch
- **Grösse:** 640 × 640, `--ar 1:1`

```
an open paperback held in one hand in a crowded commuter train, the other hand on a grab pole, window light, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b181.jpg

- **Verwendet:** Profilbild von @mirjam.caflisch (Chur): «comics zeichnen im zug»
- **Heute zu sehen:** Tasten einer alten Schreibmaschine
- **Grösse:** 640 × 640, `--ar 1:1`

```
a sketchbook with wordless comic doodles on a knee in a train seat, pencil in hand, landscape blurred in the window, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b182.jpg

- **Verwendet:** Profilbild von @elif.yilmaz (Basel): «vintage suchen, meistens finden»
- **Heute zu sehen:** Rotes Dreirad mit Kette
- **Grösse:** 640 × 640, `--ar 1:1`

```
a hand flipping through a crate of old records with plain sleeves at a flea market stall, close crop, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### b183.jpg

- **Verwendet:** Profilbild von @jan.fehr (Wil): «lehre als automech, liebe alte busse»
- **Heute zu sehen:** Türkiser Kleinbus von vorne
- **Grösse:** 640 × 640, `--ar 1:1`

```
close crop of the turquoise front of an old minibus with a round headlight, a grease-stained hand wiping it with a rag, no badges, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

## Sonstige

Keine. Alle verwendeten Bilder sind in den Gruppen oben. Die Bilder, die nirgends verwendet werden, stehen ganz am Schluss.

## Zusatz-Prompts für neue Bilder

Bei diesen Stellen zeigt heute ein Bild etwas anderes als das Treffen oder die Caption, und ein einziges Bild kann nicht beides. Wenn du es sauber willst, mach dafür ein eigenes Bild, gib ihm einen neuen Dateinamen (zum Beispiel `b185.jpg`), leg es in `public/media/` ab, trag es in `src/data/beispiel-credits.json` ein und ändere in `supabase/beispielwelt.json` bei diesem Treffen das Feld `cover` beziehungsweise bei diesem Einblick die Liste `bilder`. Das ist optional; die Ersatzbilder oben funktionieren auch ohne.

### Titelbild für «Hallenfussball am Mittwoch» (statt b007.jpg)

```
indoor football in a school gym in the evening, wooden wall bars, a small handball goal, teenagers in mixed T-shirts playing, seen from the side and from behind, motion blur, bright gym lights, Frauenfeld, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### Titelbild für «Unihockey ohne Verein» (statt b008.jpg)

```
floorball in a school gym: young players with plastic sticks chasing a white perforated ball, a small floorball goal, seen from behind the goal, sneakers on the wooden floor, gym lights, Lucerne, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### Bild für den Einblick «neue stöcke, die alten sind jetzt tore» (statt b014.jpg)

```
two old floorball sticks taped together into a makeshift goal on a gym floor, new sticks leaning against the wall bars, a young player's legs cropped at the frame edge, gym light, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### Titelbild für «Volleyball in der Halle» (statt b029.jpg)

```
volleyball in a small village gym, a net across the hall, young players in mixed teams seen from behind the baseline, one jumping to serve, wooden floor, evening light from high windows, Appenzell, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### Bild für den Einblick «gelb geschafft, blau lacht mich noch aus 🧗» (statt b030.jpg)

```
bouldering gym wall with yellow and blue holds, a young climber seen from behind chalking up in front of a blue route, crash mat, chalk dust in the light, Bern, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### Titelbild für «Basketball am Samstagabend» (statt b058.jpg)

```
evening pickup basketball in a school gym in Zurich, mixed teams of young people, one going up for a layup seen from behind, others waiting on a bench, harsh gym lights, motion blur, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

### Titelbild für «Schwimmen im Hallenbad» (statt b105.jpg)

```
indoor public swimming pool in the late afternoon, lane ropes, a few young swimmers doing laps seen from the side at water level, big windows with winter light, Bern, candid smartphone photo taken by a young person in Switzerland, everyday real place, unposed, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 3:4 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, posing, looking at camera, face close-up
```

## Übersicht

| Dateiname | Verwendung | --ar |
|---|---|---|
| b001.jpg | Treffen «Abendrunde im Fürstenwald»; Einblick «mittwoch, stirnlampe an, waldboden federt»; Profilfoto @seraina.capaul | 3:4 |
| b002.jpg | Einblick «6x die treppe hoch, oben nur nebel 😅» | 3:4 |
| b003.jpg | Einblick «ab der brücke zählt es offiziell als hinweg» | 3:4 |
| b004.jpg | Einblick «fun fact: unter dem laub hat es wurzeln 🙃» | 3:4 |
| b005.jpg | Treffen «Samstag im Dählhölzli»; Einblick «im nebel gelaufen und niemand hat geredet»; Profilfoto @selam.tesfay | 3:4 |
| b006.jpg | Einblick «erholungstag, also gehen statt rennen» | 3:4 |
| b007.jpg | Treffen «Sonntagskick»; Treffen «Hallenfussball am Mittwoch»; Einblick «kick im nebel. das tor sah man wenigstens»; Profilfoto @lars.huber | 3:4 |
| b008.jpg | Treffen «Unihockey ohne Verein»; Einblick «von oben sieht der rasen fast ordentlich aus» | 3:4 |
| b009.jpg | Treffen «Anime schauen und zeichnen»; Einblick «2 stunden gesucht, war ein leerschlag 🙃» | 3:4 |
| b010.jpg | Treffen «Abendrunde nach Versam»; Einblick «wasserpause vor dem tunnel, drin zieht es»; Profilfoto @andri.tschuor | 3:4 |
| b011.jpg | Einblick «gegenwind bis zur kurve. und danach auch» | 3:4 |
| b012.jpg | Einblick «gegenwind bis zur kurve. und danach auch» | 3:4 |
| b013.jpg | Treffen «Werkstattabend: Velos flicken»; Einblick «mein velo steht da, wo es immer steht» | 3:4 |
| b014.jpg | Treffen «Pumptrack am Samstag»; Einblick «training. ich bin die verschwommene links»; Einblick «neue stöcke, die alten sind jetzt tore» | 3:4 |
| b015.jpg | Treffen «Laufen am See»; Einblick «pause am see, das velo darf auch chillen»; Spur «noch kurz ans wasser mit dem velo» | 3:4 |
| b016.jpg | Treffen «Laufen an der Aare»; Einblick «um 7 gehört die strasse noch mir» | 3:4 |
| b017.jpg | Einblick «neuer veloparkplatz, die wand hat gewählt»; Einblick «halle offen bis 10 und wir waren 11 leute 🏀» | 3:4 |
| b018.jpg | Einblick «kopfsteinpflaster und der korb klappert 😅» | 3:4 |
| b019.jpg | Einblick «nach dem schlitteln. finger tauen auf 🥶» | 3:4 |
| b020.jpg | Einblick «meine mütze, sein kopf. zurück? niemals» | 3:4 |
| b021.jpg | Einblick «brocki-fund für 4 franken, trag ich täglich» | 3:4 |
| b022.jpg | Einblick «tee, kopfhörer, kapitel 11. nicht stören» | 3:4 |
| b023.jpg | Einblick «die tasse ist schon wach, ich noch nicht 😴» | 3:4 |
| b024.jpg | Einblick «mamas stadtplan. kein handy, nur daumen» | 3:4 |
| b025.jpg | Treffen «Bouldern am Mittwoch»; Einblick «mittwoch wieder halle, der fels muss warten» | 3:4 |
| b026.jpg | Treffen «Bouldern am Donnerstag»; Einblick «die route startet irgendwo da im nebel»; Profilfoto @gianluca.bundi | 3:4 |
| b027.jpg | Einblick «die route startet irgendwo da im nebel» | 3:4 |
| b028.jpg | Einblick «von hier sieht der grat aus wie eine säge» | 3:4 |
| b029.jpg | Treffen «Volleyball in der Halle»; Einblick «gipfel für 4 leute, wir waren mehr»; Spur «alle oben 🙌» | 3:4 |
| b030.jpg | Einblick «neue wanderschuhe, der fels merkt es sofort»; Einblick «gelb geschafft, blau lacht mich noch aus 🧗» | 3:4 |
| b031.jpg | Treffen «Schlitteln am Brambrüesch»; Einblick «noch nicht präpariert, dafür ganz allein» | 3:4 |
| b032.jpg | Treffen «Snowboarden auf der Lenzerheide»; Einblick «sessel vor mir: weg im nebel. hab gewinkt» | 3:4 |
| b033.jpg | Treffen «Schlitteln bei Mondschein»; Einblick «aussicht vom küchenfenster und hinterm haus» | 3:4 |
| b034.jpg | Treffen «Schlitteln am Sonntag»; Einblick «aussicht vom küchenfenster und hinterm haus»; Einblick «erste bahn, nur unsere spuren im schnee 🏂»; Profilfoto @corina.fluetsch; Profilfoto @ronja.kaelin | 3:4 |
| b035.jpg | Einblick «der mörser in der lehre ist älter als ich» | 3:4 |
| b036.jpg | Treffen «Snowboarden in Wildhaus»; Einblick «zimmerstunde und die lifte stehen noch still» | 3:4 |
| b037.jpg | Treffen «Skitour am Schilt»; Einblick «Plan war der Hang, geworden ist es der Wald»; Profilfoto @simon.jenny | 3:4 |
| b038.jpg | Treffen «Brettspiele am Donnerstagabend»; Einblick «Plan war der Hang, geworden ist es der Wald» | 3:4 |
| b039.jpg | Treffen «Freeride mit LVS-Übung»; Einblick «Die kleinen Punkte unten, das sind wir» | 3:4 |
| b040.jpg | Treffen «Blaue Stunde in der Altstadt»; Einblick «remo wartet aufs blaue licht 📸» | 3:4 |
| b041.jpg | Treffen «Eislaufen am Freitagabend»; Einblick «abends schnee, am morgen dann diese sicht» | 3:4 |
| b042.jpg | Treffen «Schneeschuhrunde ob Brig»; Einblick «abends schnee, am morgen dann diese sicht»; Profilfoto @elena.imboden | 3:4 |
| b043.jpg | Treffen «Feuer im Wald»; Einblick «12 sekunden belichtet, ewig gefroren» | 3:4 |
| b044.jpg | Einblick «eine davon nehm ich am freitag mit» | 3:4 |
| b045.jpg | Einblick «eine davon nehm ich am freitag mit» | 3:4 |
| b046.jpg | Einblick «61 schrauben. 2 sind übrig geblieben» | 3:4 |
| b047.jpg | Einblick «von oben reinschauen und links ist rechts» | 3:4 |
| b048.jpg | Einblick «stahlwolle an der schnur, nur am wasser 🔥»; Profilfoto @remo.camenisch | 3:4 |
| b049.jpg | Treffen «Fotospaziergang an der Reuss»; Einblick «schwerer als mein handy und kann weniger» | 3:4 |
| b050.jpg | Einblick «36 bilder pro film, da überlegt man zweimal» | 3:4 |
| b051.jpg | Einblick «meine schwester in rot, damit ich sie finde»; Spur «fotorunde im ersten schnee» | 3:4 |
| b052.jpg | Treffen «Töpfern ohne Vorkenntnis»; Einblick «schale nr. 14, der tee steht sogar gerade» | 3:4 |
| b053.jpg | Einblick «schüssel von mir, salat von der nachbarin 🥗» | 3:4 |
| b054.jpg | Einblick «der henkel hält, sogar einhändig 💪» | 3:4 |
| b055.jpg | Treffen «Offenes Singen im Jugendhaus»; Einblick «neue saiten. zwei tage klingen die besser» | 3:4 |
| b056.jpg | Treffen «Beats bauen»; Einblick «platte springt bei 2:14 und ich mag es so»; Einblick «beat steht, text fehlt. wer schreibt mit?» | 3:4 |
| b057.jpg | Treffen «Kellerkonzert»; Einblick «kellerkonzert. schlagzeug direkt im bauch» | 3:4 |
| b058.jpg | Treffen «Basketball am Samstagabend»; Einblick «zwei vom sommer, alle hände konnten den text» | 3:4 |
| b059.jpg | Treffen «Jam im Jugendhaus»; Einblick «zwei vom sommer, alle hände konnten den text» | 3:4 |
| b060.jpg | Einblick «Dritter Versuch und die linke Hand streikt» | 36:37 |
| b061.jpg | Einblick «hier klingt jeder schritt. ich nehm auf»; Profilfoto @flavia.casutt | 3:4 |
| b062.jpg | Einblick «irgendwie hat die kapelle zugehört ✨»; Einblick «holz war nass, hat trotzdem gebrannt 🔥» | 3:4 |
| b063.jpg | Einblick «zu früh da. er auch. keiner hat was gesagt» | 3:4 |
| b064.jpg | Einblick «das war der schulweg von meiner grossmutter»; Profilfoto @martina.deplazes | 3:4 |
| b065.jpg | Einblick «der hund arbeitet, ich steh nur im weg 🐑» | 3:4 |
| b066.jpg | Einblick «wer jetzt ‹golden› sagt, zahlt einen franken» | 3:4 |
| b067.jpg | Treffen «Zusammen kochen»; Einblick «freitag pizzoccheri. die zwiebel zittert 🧅» | 3:4 |
| b068.jpg | Einblick «die letzten trauben vom onkel in malans 🍇» | 3:4 |
| b069.jpg | Einblick «die letzten trauben vom onkel in malans 🍇» | 3:4 |
| b070.jpg | Einblick «4 minuten, 30 gramm. und dann redet einer» | 3:4 |
| b071.jpg | Treffen «Latte Art nach Feierabend»; Einblick «die glocke hab ich genau einmal benutzt» | 3:4 |
| b072.jpg | Treffen «Samstagsofen: Birnentorte»; Einblick «birnentorte, schönste birne obendrauf 🍐» | 3:4 |
| b073.jpg | Einblick «mandelguetzli, zweite ladung 🍪» | 3:4 |
| b074.jpg | Einblick «zmorge solo, aber geschnitten wie für besuch» | 3:4 |
| b075.jpg | Einblick «4 körbchen gekauft, daheim waren es noch 3 🍓» | 3:4 |
| b076.jpg | Einblick «schaukeln sind nur frei, wenn es nieselt» | 3:4 |
| b077.jpg | Einblick «tannenspitzen für sirup, trick aus der lehre» | 3:4 |
| b078.jpg | Einblick «der zweig war im weg. jetzt ist er deko 🌸» | 3:4 |
| b079.jpg | Einblick «mein lieblingsplatz, das heft lag schon da»; Profilfoto @vera.zwahlen | 3:4 |
| b080.jpg | Einblick «tulpen am waldrand, die hat niemand gesetzt» | 3:4 |
| b081.jpg | Einblick «bis samstag gehört die wiese den pusteblumen» | 3:4 |
| b082.jpg | Einblick «bis samstag gehört die wiese den pusteblumen» | 3:4 |
| b083.jpg | Einblick «den pilz lassen wir lieber stehen 🍄» | 3:4 |
| b084.jpg | Einblick «mini-wald fürs zimmer, ableger zu vergeben» | 3:4 |
| b085.jpg | Einblick «mini-wald fürs zimmer, ableger zu vergeben» | 3:4 |
| b086.jpg | Einblick «keiner glaubte an den strunk. jetzt das 🌱» | 3:4 |
| b087.jpg | Treffen «Hip-Hop ohne Vorkenntnis»; Einblick «heimweg und die füsse sind noch im takt» | 3:4 |
| b088.jpg | Einblick «flohmarkt, grösse 38, einmal drin getanzt» | 3:4 |
| b089.jpg | Einblick «bin nur wegen dem magenbrot da, ehrlich 🎡» | 3:4 |
| b090.jpg | Einblick «der schirm ist ausgeliehen, sieht man oder»; Einblick «eisfeld mit musik, nur zweimal hingefallen 😅» | 3:4 |
| b091.jpg | Treffen «Code und Kaffee»; Einblick «zuerst auf papier. der laptop glaubt alles» | 3:4 |
| b092.jpg | Einblick «morgens fährt er durch, abends dieses licht»; Spur «prüfung vorbei, endlich» | 3:4 |
| b093.jpg | Einblick «morgens fährt er durch, abends dieses licht»; Einblick «aare links, stirnlampe an. wer läuft mit?» | 3:4 |
| b094.jpg | Einblick «1 problem mitbringen, 5 meinungen kriegen» | 3:4 |
| b095.jpg | Treffen «Lernen vor der Prüfung»; Einblick «1 problem mitbringen, 5 meinungen kriegen» | 3:4 |
| b096.jpg | Einblick «pferde auf dem screen, gleich ist vorlesung» | 3:4 |
| b097.jpg | Einblick «erstes tram und noch ganz leer»; Spur «unterwegs zur halle 🏀» | 3:4 |
| b098.jpg | Treffen «Skaten in der Halle»; Einblick «anderer trick als geplant, aber gestanden 🛹»; Einblick «trick: ollie. status bei mir: bald»; Spur «letzte runde vor dem znacht 🛹» | 3:4 |
| b099.jpg | Treffen «Skaten am Rhein»; Einblick «das kleine board für den weg zur kanti»; Einblick «kalt, trocken, rampe frei. wer kommt?» | 3:4 |
| b100.jpg | Treffen «Yoga am Sonntag»; Einblick «sonntag: matten raus, genau hier. wer kommt?» | 3:4 |
| b101.jpg | Einblick «achtung, der steg ist morgens noch feucht»; Profilfoto @mael.gerber | 3:4 |
| b102.jpg | Treffen «Letzte Paddelrunde»; Einblick «zu zweit im nebel, geredet wird erst am ufer»; Spur «früh raus aufs wasser» | 3:4 |
| b103.jpg | Einblick «zu zweit im nebel, geredet wird erst am ufer»; Spur «see heute spiegelglatt» | 3:4 |
| b104.jpg | Treffen «Spaziergang am Bielersee»; Einblick «jemand hat brot dabei und alle wissen es 🦢» | 3:4 |
| b105.jpg | Treffen «Schwimmen im Hallenbad»; Einblick «7 grad, die ersten 10 sekunden zählen 🥶»; Spur «rhein, kalt aber gut» | 3:4 |
| b106.jpg | Treffen «Kalt baden am Samstag»; Einblick «7 grad, die ersten 10 sekunden zählen 🥶» | 3:4 |
| b107.jpg | Einblick «40 sekunden lang gehört das alles mir» | 3:4 |
| b108.jpg | Einblick «ein steg, ein berg im wasser, null empfang» | 3:4 |
| b109.jpg | Einblick «ein steg, ein berg im wasser, null empfang» | 3:4 |
| b110.jpg | Einblick «dieser steg hat definitiv feierabend» | 3:4 |
| b111.jpg | Einblick «finken gefressen. und wer ist schuld? ich 🐶» | 3:4 |
| b112.jpg | Treffen «Sonntagsrunde am Rhein»; Einblick «der dackel von frau jörg gibt das tempo vor» | 3:4 |
| b113.jpg | Einblick «zuggeschirr an. sie zieht aber auch ohne» | 3:4 |
| b114.jpg | Einblick «juna wollte weiter, ich wollte sitzen»; Spur «juna und ich, nebel unter uns» | 3:4 |
| b115.jpg | Einblick «zwei vor uns, juna holt sie gleich ein» | 3:4 |
| b116.jpg | Treffen «Gitarrenrunde am Feuer»; Einblick «kaffee vom gaskocher, schmeckt nach blech ☕» | 3:4 |
| b117.jpg | Einblick «friert ab 15 grad, die decke muss mit 🐶» | 3:4 |
| b118.jpg | Einblick «mit papa auf dem pilatus. er war langsamer 😅» | 3:4 |
| b119.jpg | Einblick «mit papa auf dem pilatus. er war langsamer 😅»; Profilfoto @ben.loetscher | 3:4 |
| b120.jpg | Einblick «mit papa auf dem pilatus. er war langsamer 😅» | 3:4 |
| b121.jpg | Treffen «Durch die Viamala»; Einblick «viamala: unten der rhein, oben die brücke» | 3:4 |
| b122.jpg | Einblick «viamala: unten der rhein, oben die brücke» | 3:4 |
| b123.jpg | Treffen «Fotospaziergang am Rhein»; Einblick «seit einer stunde so. gefangen: nix 🎣»; Profilfoto @amira.haddad | 3:4 |
| b124.jpg | Einblick «um 6 war der see noch spiegelglatt»; Profilfoto @sandro.mani | 3:4 |
| b125.jpg | Treffen «Bücher tauschen»; Einblick «Ein Buch gebracht, ein anderes mitgenommen 📚» | 3:4 |
| b126.jpg | Treffen «Bücher tauschen bei Tee»; Einblick «Ferien = fremde Bibliotheken anschauen» | 3:4 |
| b127.jpg | Einblick «Meine Lesebank. Zuerst mal Laub wegwischen 🍂» | 3:4 |
| b128.jpg | Einblick «aus dem brocki, die grüne tippt extrem laut» | 3:4 |
| b129.jpg | Einblick «aus dem brocki, die grüne tippt extrem laut» | 3:4 |
| b130.jpg | Treffen «Zeichnen im Museumscafé»; Einblick «mein comic ist im heft, seite 14 ✨» | 3:4 |
| b131.jpg | Treffen «Flohmarkt und Zmorge»; Einblick «schulhefte von 1950, ungeöffnet gekauft 👀» | 3:4 |
| b132.jpg | Einblick «4 gebracht, 6 mitgenommen. ups 🙈»; Einblick «3 teile gebracht und eine jacke gefunden 🧥» | 3:4 |
| b133.jpg | Treffen «Kleider tauschen»; Einblick «4 gebracht, 6 mitgenommen. ups 🙈» | 3:4 |
| b134.jpg | Einblick «kein preis drauf, hab 2 franken geboten» | 3:4 |
| b135.jpg | Einblick «er läuft. nicht weit, aber er läuft 🙌» | 3:4 |
| b136.jpg | Einblick «lenkrad ist fertig. fehlt nur noch der rest» | 3:4 |
| b137.jpg | Einblick «werkbank im lehrbetrieb, endlich feierabend» | 3:4 |
| b138.jpg | Einblick «werkbank im lehrbetrieb, endlich feierabend» | 3:4 |
| b139.jpg | Treffen «Spieleabend am Freitag»; Einblick «4 stühle stehen schon. wer bringt den 5.?»; Profilfoto @flurin.derungs; Profilfoto @mauro.arnold | 3:4 |
| b140.jpg | Treffen «Zusammen lernen im Café»; Einblick «2 espressi und die revanche ist abgemacht»; Spur «zmorge mit den mädels ☕»; Profilfoto @zoe.studer | 3:4 |
| b141.jpg | Treffen «Spielabend am Dienstag»; Einblick «mega bequeme bank. bis man verliert» | 3:4 |
| b142.jpg | Treffen «Mario Kart mit Turnier»; Treffen «FIFA-Turnier mit Pizza»; Einblick «göttibub schlägt mich 7:0, ich übe jetzt 🎮»; Einblick «rainbow road, platz 3. bin zufrieden» | 3:4 |
| b143.jpg | Treffen «Sonnenuntergang am Zugersee»; Profilfoto @livia.stucki; Profilfoto @nico.iten | 3:4 |
| b145.jpg | Treffen «Basketball am Sonntag»; Einblick «letzter wurf kurz vor hallenschluss»; Spur «endlich feierabend» | 3:4 |
| b148.jpg | Treffen «Stallabend mit Fondue»; Einblick «stall ausgemistet, jetzt darf ich reiten 🐴»; Spur «meine haare am montag» | 3:4 |
| b150.jpg | Treffen «Sonnenaufgang auf dem Gurten»; Einblick «um 8 oben, der nebel lag unter uns 🌅»; Spur «Endlich über dem Nebel» | 3:4 |
| b152.jpg | Spur «Übezeit, Handy weg» | 3:4 |
| b153.jpg | Einblick «reuss im dezember, kalt aber schön hell 📸» | 3:4 |
| b154.jpg | Spur von @martina.deplazes | 3:4 |
| b155.jpg | Spur von @andri.tschuor | 3:4 |
| b156.jpg | Spur von @gion.cathomas | 3:4 |
| b157.jpg | Profilbild @seraina.capaul | 1:1 |
| b158.jpg | Profilbild @andri.tschuor | 1:1 |
| b159.jpg | Profilbild @dario.pola | 1:1 |
| b160.jpg | Profilbild @ladina.cavegn | 1:1 |
| b161.jpg | Profilbild @aga.kowalska | 1:1 |
| b162.jpg | Profilbild @corina.fluetsch | 1:1 |
| b163.jpg | Profilbild @remo.camenisch | 1:1 |
| b164.jpg | Profilbild @ursina.darms | 1:1 |
| b165.jpg | Profilbild @curdin.luzi | 1:1 |
| b166.jpg | Profilbild @noel.brunner | 1:1 |
| b167.jpg | Profilbild @chiara.zala | 1:1 |
| b168.jpg | Profilbild @joana.ferreira | 1:1 |
| b169.jpg | Profilbild @leonie.thoeny | 1:1 |
| b170.jpg | Profilbild @vera.zwahlen | 1:1 |
| b171.jpg | Profilbild @rahel.ammann | 1:1 |
| b172.jpg | Profilbild @besa.krasniqi | 1:1 |
| b173.jpg | Profilbild @luca.crameri | 1:1 |
| b174.jpg | Profilbild @lea.wyss | 1:1 |
| b175.jpg | Profilbild @livia.stucki | 1:1 |
| b176.jpg | Profilbild @nina.hartmann | 1:1 |
| b177.jpg | Profilbild @annina.mengelt | 1:1 |
| b178.jpg | Profilbild @ben.loetscher | 1:1 |
| b179.jpg | Profilbild @sandro.mani | 1:1 |
| b180.jpg | Profilbild @lina.wieland | 1:1 |
| b181.jpg | Profilbild @mirjam.caflisch | 1:1 |
| b182.jpg | Profilbild @elif.yilmaz | 1:1 |
| b183.jpg | Profilbild @jan.fehr | 1:1 |
| b184.jpg | Treffen «Rundlauf nach der Schule»; Einblick «rundlauf zu zwölft, 3 runden überlebt 🏓» | 4:3 |

## Nicht verwendete Bilder

Diese Bilder stehen in `beispiel-credits.json`, werden in der Beispiel-Welt aber nirgends gebraucht. Dafür gibt es keinen Prompt:

- b144.jpg
- b146.jpg
- b147.jpg
- b149.jpg
- b151.jpg

## Neue Profilbilder für Leute ohne Bild

Runde 32 (simuliert): «auf den Bergen echte Gesichter statt «M» und «L»», «Fotos statt Buchstaben». 49 der 76 Beispiel-Leute haben heute kein Profilbild, die App zeigt dann einen farbigen Kreis mit dem ersten Buchstaben. Hier ist für jede dieser Personen ein Prompt für ein Profilbild mit Gesicht. Die Leute sind erfunden und bleiben als «Beispiel» markiert.

Diese Prompts haben einen eigenen Stil-Zusatz: Das Gesicht soll zu sehen sein, aber wie ein Handyfoto von Freunden, nicht wie ein Bewerbungsfoto. Die Leute sind Jugendliche und junge Erwachsene (etwa 15 bis 20). Nimm Varianten, die alltäglich aussehen.

Schick mir die Bilder einfach zurück (die Nummer im Dateinamen oder in der Nachricht hilft). Ich schneide sie auf 640 × 640, lege sie als neue Dateien an, trage den Nachweis ein und setze sie bei der Person als Profilbild, in der App und auf dem Server.

```
candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b187.jpg (Profilbild @flurin.derungs)

- **Person:** Flurin Derungs (Domat/Ems): «dienstags spieleabend, komm vorbei»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person laughing over a board game at a cluttered kitchen table in the evening, warm lamp light, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b188.jpg (Profilbild @jonas.keller)

- **Person:** Jonas Keller (Zürich): «brettspiele. verliere meistens»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person holding a handful of game cards, mock-serious face, living room with a shelf of board games behind, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b189.jpg (Profilbild @selam.tesfay)

- **Person:** Selam Tesfay (Bern): «samstags laufen, sonst beats»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person after a morning run on a Bern river path, earphones around the neck, breath visible in cold air, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b190.jpg (Profilbild @arben.shala)

- **Person:** Arben Shala (Landquart): «sonntagskick, ich organisier's»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person on a small-town artificial turf pitch on a Sunday, ball under one arm, floodlights behind, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b191.jpg (Profilbild @valon.gashi)

- **Person:** Valon Gashi (St. Gallen): «informatik-lehre, stehe im tor»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person in goalkeeper gloves leaning on a goal post of a school football field, overcast sky, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b192.jpg (Profilbild @mia.schaerer)

- **Person:** Mia Schärer (Bern): «polymech-lehre und bmx»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person sitting on a BMX at a concrete pump track, helmet pushed back, workshop hoodie, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b193.jpg (Profilbild @gianluca.bundi)

- **Person:** Gian-Luca Bundi (Chur): «mittwochs in der kletterhalle»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person at an indoor climbing gym, chalk on the hands, colourful holds blurred behind, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b194.jpg (Profilbild @noah.luethi)

- **Person:** Noah Lüthi (Bern): «bouldern und gipfel»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person on a rocky alpine ridge with a small backpack, wind in the hair, mountains far behind, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b195.jpg (Profilbild @tiago.dasilva)

- **Person:** Tiago da Silva (Davos): «kochlehre, ski fahren»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person in a white kitchen jacket outside a mountain-village restaurant back door, snow on the ground, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b196.jpg (Profilbild @simon.jenny)

- **Person:** Simon Jenny (Glarus): «Für Skitouren steh ich früh auf»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person at dawn on a ski touring ascent, headlamp still on the beanie, blue snow light, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b197.jpg (Profilbild @silvan.collenberg)

- **Person:** Silvan Collenberg (Lumnezia): «fotos bei jedem wetter»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person holding a camera in light rain on a village road in a green alpine valley, hood up, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b198.jpg (Profilbild @linh.nguyen)

- **Person:** Linh Nguyen (Luzern): «fotografiere analog 📷»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person looking down into an old film camera on a Lucerne lakeside promenade, soft overcast light, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b199.jpg (Profilbild @sarah.hug)

- **Person:** Sarah Hug (St. Gallen): «übe noch an der töpferscheibe»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person at a potter's wheel with clay on the hands, small community workshop, window light, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b200.jpg (Profilbild @gion.cathomas)

- **Person:** Gion Cathomas (Ilanz): «bass in einer kellerband»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a bass guitar strap over the shoulder in a basement rehearsal room, string lights, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b201.jpg (Profilbild @flavia.casutt)

- **Person:** Flavia Casutt (Chur): «singe und schreib eigene songs»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person singing softly with a notebook of lyrics on a stair landing in an old-town house, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b202.jpg (Profilbild @martina.deplazes)

- **Person:** Martina Deplazes (Disentis): «freeride, wenn ich darf»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person in ski gear with goggles pushed up on a snowy slope, bright winter sun, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b203.jpg (Profilbild @marco.lardi)

- **Person:** Marco Lardi (Chur): «freitags koch ich für alle»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person stirring a big pot in a shared flat kitchen, friends blurred at the table, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b204.jpg (Profilbild @fabio.rossi)

- **Person:** Fabio Rossi (Zürich): «barista-lehre, kaffee-nerd»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person behind a small espresso machine in a neighbourhood café, steam in the light, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b205.jpg (Profilbild @ana.fernandes)

- **Person:** Ana Fernandes (Chur): «mittwochs tanzen, selten laufen»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person mid-turn in a dance studio with a mirror wall, motion blur on the hands, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b206.jpg (Profilbild @thurka.siva)

- **Person:** Thurka Sivakumar (Zürich): «zuerst zeichnen, dann coden»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a sketchbook and a laptop side by side on a library table, pencil behind the ear, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b207.jpg (Profilbild @milan.petrovic)

- **Person:** Milan Petrović (Zürich): «code und kaffee, komm vorbei»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a laptop and a coffee at a long table in a coworking space, evening city window, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b208.jpg (Profilbild @jelena.jovanovic)

- **Person:** Jelena Jovanović (Zürich): «yoga am see»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person sitting cross-legged on a yoga mat on a lakeside lawn in Zurich, morning haze, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b209.jpg (Profilbild @tamara.bieri)

- **Person:** Tamara Bieri (Bern): «in der aare schwimmen»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with wet hair on the riverbank of a fast green river in summer, towel over the shoulders, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b210.jpg (Profilbild @nevio.kaufmann)

- **Person:** Nevio Kaufmann (Zürich): «basketball bis es dunkel ist»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person holding a basketball on an outdoor court at dusk, streetlights coming on, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b211.jpg (Profilbild @alina.berisha)

- **Person:** Alina Berisha (Zürich): «tanzen, filmen, schneiden»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person holding a phone gimbal in a city underpass, friends dancing blurred behind, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b212.jpg (Profilbild @leon.baumann)

- **Person:** Leon Baumann (Winterthur): «elektrikerlehre und pumptrack»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a helmet on a dirt pump track, work trousers with reflective stripes, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b213.jpg (Profilbild @selin.arslan)

- **Person:** Selin Arslan (Winterthur): «pingpong, aber mit ehrgeiz»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a table tennis bat at an outdoor concrete ping-pong table, focused grin, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b214.jpg (Profilbild @jael.schmid)

- **Person:** Jael Schmid (Basel): «rheinschwimmen, auch im oktober»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person holding a dry bag by a wide city river in autumn light, old town roofs behind, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b215.jpg (Profilbild @kian.mohammadi)

- **Person:** Kian Mohammadi (Basel): «basketball spielen und fotografieren»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a camera around the neck on a basketball court, ball at the feet, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b216.jpg (Profilbild @nora.frei)

- **Person:** Nora Frei (Bern): «bouldern statt lernen»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person at a bouldering wall with an open school book on the mat beside, chalk dust, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b217.jpg (Profilbild @elia.huber)

- **Person:** Elia Huber (Emmen): «unihockey und mario kart»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person in a floorball jersey with a stick on the shoulder in a school sports hall, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b218.jpg (Profilbild @ayla.koch)

- **Person:** Ayla Koch (Luzern): «spazieren, kamera immer dabei»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person walking on a lakeside path with a compact camera, wind in the scarf, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b219.jpg (Profilbild @matteo.graf)

- **Person:** Matteo Graf (Wattwil): «snowboard fahren und filmen»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a snowboard and an action camera on a snowy hill above a small town, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b220.jpg (Profilbild @lara.giger)

- **Person:** Lara Giger (Appenzell): «volleyball und gitarre»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a guitar on a wooden bench in front of a painted farmhouse, green hills, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b221.jpg (Profilbild @yannick.wenger)

- **Person:** Yannick Wenger (Baden): «feuer machen, das auch brennt»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person crouching by a small fire pit in a forest clearing, smoke and evening light, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b222.jpg (Profilbild @mara.stalder)

- **Person:** Mara Stalder (Aarau): «laufen an der aare»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person in running clothes on a riverside gravel path, early morning mist, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b223.jpg (Profilbild @tim.oberli)

- **Person:** Tim Oberli (Langnau i.E.): «zimmermann-lehre, ski»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person in carpenter work clothes with sawdust, timber stacked behind, low winter sun, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b224.jpg (Profilbild @luana.kaelin)

- **Person:** Luana Kälin (Entlebuch): «reiten und im stall helfen 🐴»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person stroking a horse in a stable doorway, hay on the jacket, soft barn light, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b225.jpg (Profilbild @dominik.egli)

- **Person:** Dominik Egli (Wattwil): «gitarre im jugendhaus»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with an acoustic guitar on a worn sofa in a youth centre room, posters out of focus, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b226.jpg (Profilbild @lio.meier)

- **Person:** Lio Meier (Basel): «skaten am rhein, auch im winter»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a skateboard on a riverside concrete spot in winter, beanie and breath in the cold, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b227.jpg (Profilbild @sina.roth)

- **Person:** Sina Roth (St. Gallen): «in der sek, will an die kanti»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a school backpack at a bus stop in a city neighbourhood, after-school light, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b228.jpg (Profilbild @mael.gerber)

- **Person:** Maël Gerber (Biel): «polymech-lehre, am see daheim»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person sitting on a lakeside jetty in Biel with work boots off, evening light on the water, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b229.jpg (Profilbild @zoe.studer)

- **Person:** Zoe Studer (Olten): «kanti olten, lerne lieber zu zweit»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a friend over open notebooks at a café window, only the friend's hands visible, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b230.jpg (Profilbild @nico.iten)

- **Person:** Nico Iten (Zug): «zug, see, sonnenuntergang. fertig»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person on a lakeshore at sunset with a hoodie, golden light on the face, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b231.jpg (Profilbild @ronja.kaelin)

- **Person:** Ronja Kälin (Einsiedeln): «schlitteln > ski»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a wooden sled on a snowy village slope, cheeks red from the cold, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b232.jpg (Profilbild @lars.huber)

- **Person:** Lars Huber (Frauenfeld): «fussball, schlecht aber gern»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person on a muddy amateur football pitch, shirt half untucked, laughing, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b233.jpg (Profilbild @amira.haddad)

- **Person:** Amira Haddad (Schaffhausen): «fotografiere alles, was fliesst»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person holding a camera by a waterfall on a wide river, spray in the air, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b234.jpg (Profilbild @mauro.arnold)

- **Person:** Mauro Arnold (Altdorf): «brettspiele und viel zu viel tee»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person with a mug of tea and a board game box on a windowsill, mountains outside, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```

### b235.jpg (Profilbild @elena.imboden)

- **Person:** Elena Imboden (Brig): «wallis, schnee, schneeschuhe»
- **Grösse:** 640 × 640, `--ar 1:1`

```
a young person in snowshoes on a snowy larch forest path, valley below, crisp blue sky, candid smartphone portrait taken by a friend in Switzerland, face clearly visible, three-quarter view, natural expression, not posing, natural available light, slightly tilted framing, mild grain, phone-camera softness, muted true-to-life colours, unpolished --ar 1:1 --style raw --stylize 50 --v 7 --no text, lettering, signage, logo, watermark, brand name, studio lighting, beauty retouching, heavy makeup, glamour
```
