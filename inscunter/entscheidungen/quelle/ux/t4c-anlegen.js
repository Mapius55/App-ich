// Teil 4, drittes Kapitel · Ein Profil anlegen und zeigen, was man gern macht.
// Gezeichnet im Bau des Profils aus Kapitel «Das Profil» (profilSeite in kit.js). Höchstens ein Rot pro Bildschirm.
(() => {
  const G = '#E3E9EF', G2 = '#C9D4DE';
  const box = (x, y, w, h, r = 14, f = G) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const bar = (x, y, w, f = G2, h = 9) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>`;
  const tabbar = () => `<rect x="0" y="760" width="390" height="84" fill="#fff"/>` + hair(0, 760, 390)
    + [0, 1, 2, 3, 4].map((i) => `<circle cx="${39 + i * 78}" cy="792" r="11" fill="${i === 4 ? INK3 : G2}"/>` + bar(24 + i * 78, 812, 30, i === 4 ? INK3 : G)).join('');
  const cursor = (x, y) => `<path d="M${x} ${y - 26}V${y + 4}" stroke="${INK}" stroke-width="2"/>`;
  const feld = (y, label, wert, mitCursor) => txt(24, y, label, { size: 12.5, fill: INK3 })
    + txt(24, y + 34, wert, { size: 26, weight: 650, ls: -0.5 }) + (mitCursor ? cursor(mitCursor, y + 34) : '') + hair(24, y + 50, 366, INK);
  const ring = (cx, cy, r) => stroke(`M${cx} ${cy - r}C${cx + r * 0.56} ${cy - r} ${cx + r} ${cy - r * 0.56} ${cx + r} ${cy}C${cx + r} ${cy + r * 0.57} ${cx + r * 0.55} ${cy + r} ${cx} ${cy + r}C${cx - r * 0.56} ${cy + r} ${cx - r} ${cy + r * 0.55} ${cx - r} ${cy}C${cx - r} ${cy - r * 0.55} ${cx - r * 0.54} ${cy - r * 0.98} ${cx - 2} ${cy - r}`, { w: 3.2, profile: 'gleich', fill: INK, wobble: 0.6, taper: [false, false] });

  // ---------- Ein Profil in unter einer Minute ----------

  /** Beim ersten «Ich komm mit»: zwei Felder, ein Knopf. Die Nummer fürs Anmelden steht in Teil 5. */
  SCREENS.T4C_name = () => phone(
    caps(24, 84, 'SA 5. DEZ · SKITOUR DREIBÜNDENSTEIN', { fill: INK3 })
    + txt(24, 168, 'Fast dabei.', { size: 50, weight: 800, ls: -2 })
    + txt(24, 206, 'Ladina sieht, wer kommt. Sag ihr, wie\ndu dich am Treffpunkt vorstellst.', { size: 15, fill: INK2, lh: 21 })
    + feld(300, 'Name', 'Seraina C.', 161)
    + txt(24, 374, 'Vorname und erster Buchstabe.', { size: 12.5, fill: INK3 })
    + feld(430, 'Gemeinde', 'Chur')
    + txt(24, 504, 'Nur die Gemeinde. Keine Adresse, kein Standort.', { size: 12.5, fill: INK3 })
    + dot(52, 712, 27, RED, 't4cname') + txt(92, 710, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
    + txt(92, 731, 'Ladina sieht deinen Namen.', { size: 12.5, fill: INK3 }),
  );

  /** Das Bild ist freiwillig. Kein Rot: Hier gibt es keinen nächsten Schritt, den die App wichtig machen müsste. */
  SCREENS.T4C_bild = () => phone(
    caps(24, 84, 'FREIWILLIG', { fill: INK3 })
    + txt(24, 154, 'Ein Bild\nvon dir?', { size: 44, weight: 800, ls: -1.7, lh: 46 })
    + txt(24, 236, 'Damit Ladina dich am Treffpunkt\nerkennt. Geht auch später.', { size: 15, fill: INK2, lh: 21 })
    + person(195, 408, 76, 'SC', INK, WHITE)
    + txt(195, 526, 'Ohne Bild bist du ein Kreis\nmit deinen Initialen.', { size: 13, fill: INK3, anchor: 'middle', lh: 18 })
    + ring(46, 706, 20) + txt(46, 714, '+', { size: 24, weight: 500, anchor: 'middle' }) + txt(80, 713, 'Bild aufnehmen', { size: 19, weight: 700, ls: -0.3 })
    + txt(366, 713, 'Später', { size: 16, weight: 600, fill: INK2, anchor: 'end' }),
  );

  /** Danach das eigene Profil: Erstes Licht, noch kein Gipfel. Der Punkt steht bei «jetzt», vorn wartet der Samstag. */
  SCREENS.T4C_neu = () => phone(profilSeite({
    sicht: 'ich', stufe: 0, treffen: 0, kommend: 1, seed: 3, freunde: [],
    name: 'Seraina C.', ini: 'SC', unter: 'Chur · seit heute dabei', zeile: 'Am Samstag kommt dein erster Gipfel',
    abenteuer: [['Sa 5. Dez', 'Skitour Dreibündenstein', 'dabei']], abTitel: 'DEIN NÄCHSTES ABENTEUER · SEHEN FREUNDE', foto: null, bilder: null,
  }));

  // ---------- Was jemand gern macht ----------

  /** Weg A, als graues Schema ohne Namen: Etiketten aus einer Liste. */
  SCREENS.T4C_intA = () => {
    const chips = [['Schnee', 0], ['Klettern', 0], ['Wandern', 0], ['Wasser', 0], ['Velo', 0], ['Laufen', 0], ['Motor', 0], ['Kochen', 1], ['Spiele', 1], ['Musik', 0], ['Foto', 0], ['Sonstiges', 1]];
    let x = 24, y = 250, out = '';
    chips.forEach(([c, on]) => {
      const w = c.length * 9.4 + 30;
      if (x + w > 366) { x = 24; y += 48; }
      out += box(x, y, w, 36, 18, on ? INK3 : G) + txt(x + w / 2, y + 23.5, c, { size: 14, weight: 600, anchor: 'middle', fill: on ? WHITE : INK3 });
      x += w + 8;
    });
    return phone(
      `<circle cx="56" cy="112" r="32" fill="${G2}"/>` + bar(104, 98, 150, INK3, 11) + bar(104, 120, 100)
      + txt(24, 214, 'Interessen', { size: 20, weight: 700, fill: INK3 })
      + out
      + bar(24, y + 76, 130, INK3, 11) + bar(24, y + 100, 300) + bar(24, y + 118, 240) + bar(24, y + 136, 270)
      + box(24, y + 170, 342, 150, 14)
      + tabbar(),
    );
  };

  const MARIA = { sicht: 'alle', stufe: 0, treffen: 14, seed: 4, name: 'Maria T.', ini: 'MT', zeile: '', bild: 'r12-poster' };

  /** Weg B: nur Sätze in eigenen Worten. Der Kopf bleibt das Profil, darunter stehen die Sätze. */
  SCREENS.T4C_intB = () => {
    const s = (y, t) => txt(24, y, t, { size: 17, weight: 600, ls: -0.3, lh: 22 });
    return phone(
      profilSeite({ ...MARIA, unter: 'Thusis', naechstes: null })
      + `<rect x="0" y="520" width="390" height="230" fill="${WHITE}"/>`
      + caps(24, 548, 'ICH KOMME MIT, WENN …', { fill: INK3 })
      + s(580, '… man dabei reden kann.') + hair(24, 596, 366)
      + s(624, '… gekocht wird. Capuns\nkann ich im Schlaf.') + hair(24, 664, 366)
      + s(692, '… es nicht auf Ski ist.') + hair(24, 708, 366)
      + s(736, '… jemand die Scheibe dreht.'),
    );
  };

  /** Weg C, oben: ein Satz unter dem Namen, sonst das Profil wie immer. */
  SCREENS.T4C_intC1 = () => phone(profilSeite({
    ...MARIA, unter: 'Thusis · «Lieber reden als rennen.»',
    naechstes: ['Do 10. Dez · 14:00', 'Capuns kochen bei Maria', 'Thusis · 3 von 6 frei'], naechstesBild: 'r04-2',
  }));

  /** Weg C, weiter unten: Jedes Bild trägt den Namen des Treffens, aus dem es kommt. */
  SCREENS.T4C_intC2 = () => {
    const bild = (y, name, h, titel, unter) => img(name, 24, y, 342, h, 'clip-path="inset(0 round 10)"')
      + (titel ? txt(24, y + h + 26, titel, { size: 18, weight: 700, ls: -0.3 }) + txt(24, y + h + 46, unter, { size: 13, fill: INK3 }) : '');
    return phone(
      `<rect x="0" y="0" width="390" height="104" fill="${WHITE}"/>`
      + person(40, 80, 15, 'MT', INK, WHITE) + txt(64, 86, 'Maria T.', { size: 17, weight: 750, ls: -0.4 })
      + hair(0, 104, 390)
      + bild(120, 'r04-2', 186, 'Capuns kochen', 'Oktober · zu fünft in Thusis')
      + bild(392, 'r08', 186, 'Spielabend', 'November · zu sechst')
      + bild(664, 'r12-poster', 120, '', '')
      + dreiOrte(0, { bg: WHITE }),
    );
  };
})();
