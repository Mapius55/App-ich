// Teil 5 · Aufbau und Wege. Skizzen: Sie zeigen die Richtung, nicht das fertige Design.
// Regeln: höchstens ein roter Punkt pro Bildschirm (du oder dein nächster Tipp). Die Linie nur an vier Orten,
// hier nur als «Nächstes Treffen». Graue Schemas ohne Namen zeigen das Übliche.
(() => {
  const G = '#E3E9EF', G2 = '#C9D4DE';
  const box = (x, y, w, h, r = 14, f = G) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const bar = (x, y, w, f = G2, h = 9) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>`;
  /** Kreis mit dem Pinsel: eine Antwort, die noch nicht getippt ist. */
  const kreis = (x, y, r, c = INK, w = 2.6) => stroke(`M${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y - 0.4}`, { w, profile: 'gleich', fill: c, wobble: 0.5, step: 1.5, smooth: 2, taperLen: 6 });
  const lupe = (x, y, c = INK) => `<circle cx="${x}" cy="${y}" r="7" fill="none" stroke="${c}" stroke-width="2.2"/><path d="M${x + 5} ${y + 5}L${x + 11} ${y + 11}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`;
  /** Knopf: sauberer dunkler Kreis mit Pfeil. Werkzeug, darum nie rot. */
  function knopf(x, y, label, sub, o = {}) {
    const r = o.r ?? 24, f = o.fill ?? INK, t = o.ink ?? INK;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
      + `<path d="M${x - 3.5} ${y - 7}L${x + 4} ${y}L${x - 3.5} ${y + 7}" fill="none" stroke="${o.pf ?? WHITE}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
      + txt(x + r + 14, y + (sub ? -3 : 7), label, { size: o.size ?? 20, weight: 700, ls: -0.3, fill: t })
      + (sub ? txt(x + r + 14, y + 18, sub, { size: 12.5, fill: o.subFill ?? INK3 }) : '');
  }
  /** Die zweite Antwort, gleich gross wie die erste. */
  const wahl = (x, y, label, o = {}) => `<circle cx="${x}" cy="${y}" r="${(o.r ?? 24) - 1}" fill="none" stroke="${o.ink ?? INK}" stroke-width="1.6"/>`
    + txt(x + (o.r ?? 24) + 14, y + 7, label, { size: o.size ?? 20, weight: 600, ls: -0.3, fill: o.ink ?? INK });
  /** Die übliche Leiste als graues Schema: fünf Zeichen ohne Wort, in der Mitte ein Plus. */
  const leisteStd = (plusBetont) => `<rect x="0" y="760" width="390" height="84" fill="#fff"/>` + hair(0, 760, 390)
    + [0, 1, 3, 4].map((i) => `<circle cx="${39 + i * 78}" cy="798" r="12" fill="${i === 0 ? INK3 : G2}"/>`).join('')
    + box(171, 778, 48, 40, 12, plusBetont ? INK3 : G2) + `<path d="M195 787V809M184 798H206" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
  /** Personen in einer Reihe; ich: Index, der als roter Punkt erscheint (du). */
  const reihe = (x, y, r, inis, ich = -1, gap = r * 2.5) => inis.map((ini, i) => (i === ich ? dot(x + i * gap, y, r, RED, 'du' + x + y) : person(x + i * gap, y, r, ini, INK, WHITE))).join('');

  /** Das nächste Treffen mit Berg (einer der vier Orte der Linie). y0: oben, h: Höhe des Bergs. du: roter Punkt auf dem Anstieg. */
  function naechstes(y0, o = {}) {
    const base = y0 + (o.h ?? 150), top = y0 + 14, xl = o.xl ?? 150, xp = o.xp ?? 286, xr = o.xr ?? 372;
    const d = ridge([{ x: -30, y: base + 2, k: 't' }, { x: xl, y: base, k: 't' }, { x: xp, y: top, k: 'g' }, { x: xr, y: base + 2, k: 't' }, { x: 430, y: base + 2, k: 't' }]);
    const m = ridge([{ x: xl, y: base, k: 't' }, { x: xp, y: top, k: 'g' }, { x: xr, y: base + 2, k: 't' }]);
    const pts = [[xl + 46, 'LD'], [xl + 70, 'NC'], [xl + 92, 'LB'], [xl + 112, 'AC']];
    return (o.foto ? clipTo(m, base + 2, img(o.foto, xl - 6, top - 4, xr - xl + 12, base - top + 8)) : '')
      + stroke(d, { w: o.w ?? 9, profile: byHeight(base + 2, top), taper: [false, false], fill: INK })
      + crowd(d, pts, 10, INK, WHITE)
      + (o.du ? dot(xl + 26, yAt(d, xl + 26) - 15, 10, RED, 'nx' + y0) : '');
  }

  // ====================== Die drei Orte ======================

  /** Ort «Treffen»: oben dein nächstes Treffen, darunter die offenen in deiner Gegend nach Tagen. */
  SCREENS.T5_treffen = () => {
    const tage = [['DO', '2'], ['FR', '3'], ['SA', '1'], ['SO', '–'], ['MO', '1'], ['DI', '2'], ['MI', '–']];
    const zeile = (y, t, titel, sub, frei, leute) => txt(24, y, t, { size: 22, weight: 800, ls: -0.7 }) + txt(104, y - 8, titel, { size: 16, weight: 650, ls: -0.2 })
      + txt(104, y + 12, sub + ' · ' + frei, { size: 12.5, fill: INK2 }) + leute.map((ini, j) => person(354 - j * 20, y - 2, 9.5, ini, INK, WHITE)).join('') + hair(24, y + 32, 366);
    return phone(
      caps(24, 80, 'DEIN NÄCHSTES', { fill: INK3 })
      + txt(24, 128, 'SA 06:42', { size: 36, weight: 800, ls: -1.4 })
      + txt(24, 154, 'Skitour', { size: 15, weight: 650 }) + txt(24, 174, 'Dreibündenstein', { size: 15, weight: 650 })
      + txt(24, 198, 'Übermorgen', { size: 13, fill: INK2 })
      + naechstes(70, { h: 160, xl: 150, xp: 288, xr: 376, du: true })
      + hair(0, 262, 390)
      + caps(24, 296, 'OFFEN IN DEINER GEGEND', { fill: INK3 }) + lupe(318, 291, INK2) + txt(366, 297, 'Suchen', { size: 13, weight: 600, fill: INK2, anchor: 'end' })
      + tage.map(([t, n], i) => { const x = 40 + i * 52; const a = i === 1; return caps(x, 334, t, { anchor: 'middle', fill: a ? INK : INK3, size: a ? 12 : 10.5 }) + txt(x, 358, n, { size: 15, weight: a ? 750 : 500, fill: a ? INK : INK3, anchor: 'middle' }); }).join('')
      + hair(24, 372, 366) + `<path d="M78 372H106" stroke="${INK}" stroke-width="2.4"/>`
      + zeile(414, '18:00', 'Velo-Werkstatt', 'Domat/Ems', '4 frei', ['FB'])
      + zeile(480, '19:30', 'Spielabend', 'Bei Mirjam, Chur', '3 frei', ['MR', 'AC'])
      + zeile(546, '20:15', 'Mondscheinlauf', 'Rossboden, Chur', '6 frei', ['GD', 'MT', 'NC'])
      + txt(24, 616, 'Sortiert nach Zeit und Nähe. Sonst nach nichts.', { size: 12.5, fill: INK3 })
      + knopf(48, 690, 'Selbst einladen', 'Wann, wo, für wie viele.')
      + dreiOrte(1, { bg: WHITE }),
    );
  };

  /** Ort «Treffen», nach einem Tipp auf «FR»: nur dieser Tag. Weg C beim Finden. */
  SCREENS.T5_tage = () => {
    const tage = ['DO', 'FR', 'SA', 'SO', 'MO', 'DI', 'MI'];
    const zeile = (y, t, titel, sub, leute) => txt(24, y, t, { size: 28, weight: 800, ls: -0.9 }) + txt(122, y - 10, titel, { size: 17, weight: 650, ls: -0.2 })
      + txt(122, y + 12, sub, { size: 13, fill: INK2 }) + leute.map((ini, j) => person(354 - j * 21, y + 30, 10, ini, INK, WHITE)).join('') + hair(24, y + 52, 366);
    return phone(
      caps(24, 80, 'OFFEN IN DEINER GEGEND', { fill: INK3 }) + lupe(342, 74, INK2)
      + txt(24, 150, 'Freitag', { size: 56, weight: 800, ls: -2.3 })
      + txt(24, 180, '4. Dezember · drei Treffen', { size: 14.5, fill: INK2 })
      + tage.map((t, i) => { const x = 40 + i * 52; const a = i === 1; return caps(x, 226, t, { anchor: 'middle', fill: a ? INK : INK3, size: a ? 12 : 10.5 }); }).join('')
      + hair(24, 242, 366) + `<path d="M78 242H106" stroke="${INK}" stroke-width="2.4"/>`
      + zeile(296, '18:00', 'Velo-Werkstatt', 'Domat/Ems · 4 Plätze frei', ['FB'])
      + zeile(386, '19:30', 'Spielabend', 'Bei Mirjam, Chur · 3 frei', ['MR', 'AC'])
      + zeile(476, '20:15', 'Mondscheinlauf', 'Rossboden, Chur · 6 frei', ['GD', 'MT', 'NC'])
      + txt(24, 576, 'Mehr gibt es am Freitag nicht.', { size: 14, fill: INK2 })
      + txt(24, 600, 'Weiter weg: 2 in Thusis.', { size: 14, weight: 650 })
      + dreiOrte(1, { bg: WHITE }),
    );
  };

  /** Der Tag davor: Die App geht bei «Treffen» auf, das Treffen füllt den Bildschirm. Auch die Fassung ohne Netz. */
  function morgen(o = {}) {
    const b = 404;
    const d = ridge([{ x: -30, y: b, k: 't' }, { x: 26, y: b - 3, k: 't' }, { x: 240, y: 262, k: 'g' }, { x: 318, y: b, k: 't' }, { x: 430, y: b, k: 't' }]);
    const m = ridge([{ x: 26, y: b - 3, k: 't' }, { x: 240, y: 262, k: 'g' }, { x: 318, y: b, k: 't' }]);
    const tel = (x, n, s) => txt(x, 690, n, { size: 34, weight: 800, ls: -1.1 }) + txt(x, 712, s, { size: 12.5, fill: INK3 });
    return phone(
      caps(24, 78, o.kopf ?? 'MORGEN', { fill: o.offline ? INK3 : INK })
      + txt(24, 150, 'SA 06:42', { size: 60, weight: 800, ls: -2.5 })
      + txt(24, 186, 'Talstation Brambrüesch', { size: 22, weight: 700, ls: -0.5 })
      + txt(24, 210, 'Bus 1 ab Bahnhof 06:18', { size: 14.5, fill: INK2 })
      + clipTo(m, b + 2, img('r02', 10, 236, 330, 180))
      + stroke(d, { w: 10, profile: byHeight(b, 262), taper: [false, false], fill: INK })
      + caps(24, 448, 'WER KOMMT', { fill: INK3 })
      + reihe(40, 486, 15, ['LD', 'NC', 'LB', 'AC', 'du'], 4, 40)
      + txt(24, 530, 'Ladina, Nina, Luca, Andri und du', { size: 14.5, fill: INK2 })
      + hair(24, 556, 366)
      + (o.offline
        ? caps(24, 588, 'NOTFALL', { fill: INK3 }) + tel(24, '144', 'Sanität') + tel(140, '1414', 'Rega') + tel(280, '112', 'Notruf')
          + hair(24, 738, 366) + txt(24, 772, 'Das alles liegt seit deiner Zusage auf dem Telefon.', { size: 12.5, fill: INK3 })
        : caps(24, 588, 'LADINA, MI 20:10', { fill: INK3 }) + txt(24, 622, '«Schnee trägt. Wir gehen.»', { size: 19, weight: 650, ls: -0.3 })
          + txt(24, 668, 'Gespräch der Runde', { size: 15, weight: 650 }) + txt(366, 668, '4 Beiträge', { size: 13, fill: INK3, anchor: 'end' })
          + dreiOrte(1, { bg: WHITE })),
    );
  }
  SCREENS.T5_morgen = () => morgen();
  SCREENS.T5_offline = () => morgen({ offline: true, kopf: 'KEIN NETZ · STAND 05:50' });

  // ====================== Navigation: vier Wege ======================

  /** Derselbe Inhalt für alle vier Wege: ein offenes Treffen, der rote Punkt im Knopf. */
  function inhalt() {
    return caps(24, 80, 'SA 5. DEZ · 06:42', { fill: INK3 })
      + naechstes(110, { h: 230, xl: 40, xp: 232, xr: 340, foto: 'r02', w: 11 })
      + txt(24, 440, 'Skitour\nDreibündenstein', { size: 34, weight: 750, ls: -1.1, lh: 36 })
      + txt(24, 508, '4 gehen. 2 Plätze sind frei.', { size: 15, fill: INK2 })
      + cta(50, 580, 'Ich komm mit', { r: 26, size: 20, sub: 'Ladina sieht deinen Namen.' });
  }
  SCREENS.T5_navA = () => phone(inhalt() + leisteStd(false));
  SCREENS.T5_navB = () => phone(inhalt() + dreiOrte(1, { bg: WHITE }));
  /** Weg C, unsere frühere Idee: Die Linie ist die Leiste. Links hinter dir, rechts vor dir. Der Punkt hier grau, sonst wären es zwei rote. */
  SCREENS.T5_navC = () => {
    const y = 778;
    const d = ridge([{ x: 20, y, k: 't' }, { x: 50, y: y - 12, k: 'g' }, { x: 70, y, k: 't' }, { x: 102, y: y - 22, k: 'g' }, { x: 126, y, k: 't' }, { x: 150, y: y - 9, k: 'g' }, { x: 166, y, k: 't' }, { x: 226, y: y - 2, k: 't' }, { x: 276, y: y - 28, k: 'g' }, { x: 300, y, k: 't' }, { x: 334, y: y - 13, k: 'g' }, { x: 352, y, k: 't' }, { x: 372, y, k: 't' }]);
    return phone(inhalt() + `<rect x="0" y="736" width="390" height="108" fill="#fff"/>` + hair(0, 736, 390)
      + stroke(d, { w: 3.6, profile: 'gleich', wobble: 0.3, fill: INK, step: 1.5, smooth: 1 }) + dot(196, y - 11, 9, INK3, 'navc')
      + txt(24, y + 34, 'hinter dir', { size: 14, weight: 550, fill: INK3 }) + txt(196, y + 34, 'jetzt', { size: 14, weight: 750, anchor: 'middle' }) + txt(366, y + 34, 'vor dir', { size: 14, weight: 550, anchor: 'end', fill: INK3 }));
  };
  /** Weg D: ein Knopf unten, alles andere dahinter. */
  SCREENS.T5_navD = () => phone(inhalt() + `<circle cx="195" cy="790" r="26" fill="${INK}"/><path d="M184 782H206M184 790H206M184 798H206" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`);

  // ====================== Erstellen ======================

  /** Weg A, grau: Plus in der Mitte der Leiste, darüber ein Strom. */
  SCREENS.T5_plusA = () => phone(
    box(0, 0, 390, 760, 0, G) + bar(24, 600, 200, INK3, 12) + bar(24, 626, 260) + bar(24, 646, 180)
    + [0, 1, 2, 3].map((i) => `<circle cx="352" cy="${330 + i * 66}" r="18" fill="${G2}"/>`).join('')
    + leisteStd(true),
  );
  /** Weg C, grau: ein schwebender Knopf über allem. */
  SCREENS.T5_floatC = () => phone(
    bar(24, 84, 160, INK3, 16)
    + [0, 1, 2, 3, 4].map((i) => { const y = 130 + i * 118; return box(20, y, 350, 104) + box(32, y + 14, 76, 76, 10, G2) + bar(122, y + 24, 150, INK3) + bar(122, y + 48, 200) + bar(122, y + 70, 90); }).join('')
    + `<circle cx="326" cy="690" r="34" fill="${INK3}"/><path d="M326 676V704M312 690H340" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`
    + leisteStd(false).replace(/<rect x="171"[^>]*\/>/, '').replace(/<path d="M195 787V809M184 798H206"[^>]*\/>/, `<circle cx="195" cy="798" r="12" fill="${G2}"/>`),
  );

  // ====================== Finden ======================

  SCREENS.T5_findA = () => phone(
    box(20, 64, 350, 44, 22) + `<circle cx="46" cy="85" r="8" fill="none" stroke="${INK3}" stroke-width="2.4"/><path d="M52 91L59 98" stroke="${INK3}" stroke-width="2.4" stroke-linecap="round"/>` + bar(70, 81, 120, G2)
    + [0, 1, 2, 3].map((i) => box(20 + i * 88, 124, 80, 32, 16, i === 1 ? INK3 : G)).join('')
    + [0, 1, 2, 3, 4].map((i) => { const y = 176 + i * 114; return box(20, y, 350, 102) + box(32, y + 13, 76, 76, 10, G2) + bar(122, y + 22, 160, INK3) + bar(122, y + 46, 210) + bar(122, y + 68, 90); }).join('')
    + leisteStd(false),
  );
  SCREENS.T5_findB = () => {
    const pin = (x, y, f = INK3) => `<path d="M${x} ${y}C${x - 15} ${y - 20} ${x - 13} ${y - 38} ${x} ${y - 38}C${x + 13} ${y - 38} ${x + 15} ${y - 20} ${x} ${y}Z" fill="${f}"/><circle cx="${x}" cy="${y - 25}" r="5" fill="#fff"/>`;
    return phone(
      `<rect width="390" height="844" fill="${G}"/>`
      + `<path d="M-10 250C80 230 140 300 220 280S340 200 400 230" stroke="#fff" stroke-width="16" fill="none"/><path d="M120 -10C130 120 90 260 150 380S260 560 240 700" stroke="#fff" stroke-width="10" fill="none"/><path d="M-10 520C100 500 200 540 400 470" stroke="#fff" stroke-width="10" fill="none"/><path d="M300 -10C290 120 330 300 310 470" stroke="#fff" stroke-width="7" fill="none"/>`
      + box(20, 60, 350, 44, 22, '#fff') + bar(70, 78, 120, G2)
      + pin(92, 222) + pin(168, 326) + pin(246, 262) + pin(312, 176) + pin(132, 470) + pin(290, 420) + pin(210, 560, INK) + pin(336, 540) + pin(70, 360) + pin(262, 348)
      + `<rect x="0" y="610" width="390" height="150" rx="22" fill="#fff"/>` + bar(170, 622, 50, G2, 5) + box(20, 644, 76, 76, 10, G2) + bar(110, 656, 170, INK3) + bar(110, 680, 220) + bar(110, 702, 100)
      + leisteStd(false),
    );
  };

  // ====================== Mitteilungen ======================

  /** So nie, als graues Schema: Lockrufe auf dem Sperrbildschirm, Zähler am Zeichen. */
  SCREENS.T5_koeder = () => {
    const note = (y, s, n) => box(16, y, 358, 74, 20, 'rgba(255,255,255,.82)') + box(30, y + 16, 40, 40, 10, G2) + bar(84, y + 18, 80, INK3, 7) + txt(84, y + 50, s, { size: 13.5, fill: INK, weight: 550 })
      + `<circle cx="346" cy="${y + 24}" r="12" fill="${INK3}"/>` + txt(346, y + 28.5, n, { size: 12, weight: 700, fill: WHITE, anchor: 'middle' });
    return phone(
      txt(195, 196, '13:07', { size: 84, weight: 300, fill: WHITE, anchor: 'middle', ls: -2 }) + txt(195, 106, 'Donnerstag, 3. Dezember', { size: 16, fill: WHITE, anchor: 'middle' })
      + note(300, 'Du hast 12 neue Reels.', '12')
      + note(384, 'Nina hat dein Profil angeschaut.', '1')
      + note(468, 'Ladina und 4 andere sind aktiv.', '5')
      + note(552, 'Du warst 3 Tage nicht da.', '1')
      + box(165, 700, 60, 60, 15, G2) + `<circle cx="222" cy="704" r="15" fill="${INK3}"/>` + txt(222, 709, '19', { size: 13, weight: 700, fill: WHITE, anchor: 'middle' }),
      { bg: '#8A99A8', ink: WHITE },
    );
  };

  /** Sofort, weil es ein Termin ist: die Erinnerung am Vorabend. Lesbar ohne die App zu öffnen. */
  SCREENS.T5_plan = () => phone(
    txt(195, 196, '19:00', { size: 84, weight: 300, fill: WHITE, anchor: 'middle', ls: -2 }) + txt(195, 106, 'Freitag, 4. Dezember', { size: 16, fill: WHITE, anchor: 'middle' })
    + box(16, 300, 358, 146, 22, 'rgba(255,255,255,.13)')
    + mark(30, 318, 36, WHITE, '#FF7A66') + caps(78, 336, 'INSCUNTER · TERMIN', { fill: WHITE, opacity: 0.8 })
    + txt(30, 374, 'Morgen 06:42, Talstation Brambrüesch.', { size: 15.5, weight: 650, fill: WHITE })
    + txt(30, 398, 'Bus 1 ab Bahnhof 06:18.', { size: 15.5, fill: WHITE, opacity: 0.86 })
    + txt(30, 422, 'Ladina: Schnee trägt.', { size: 15.5, fill: WHITE, opacity: 0.86 })
    + box(165, 700, 60, 60, 15, '#EDF2F6') + mark(175, 716, 40, INK, RED),
    { bg: NIGHT, ink: WHITE },
  );

  /** Einmal am Tag gebündelt: was Menschen getan haben, das nicht eilt. */
  SCREENS.T5_abend = () => phone(
    txt(195, 196, '18:30', { size: 84, weight: 300, fill: WHITE, anchor: 'middle', ls: -2 }) + txt(195, 106, 'Donnerstag, 3. Dezember', { size: 16, fill: WHITE, anchor: 'middle' })
    + box(16, 300, 358, 222, 22, 'rgba(255,255,255,.13)')
    + mark(30, 318, 36, WHITE, '#FF7A66') + caps(78, 336, 'INSCUNTER · HEUTE', { fill: WHITE, opacity: 0.8 })
    + txt(30, 374, 'Nina und Andri kommen am Samstag', { size: 15.5, weight: 650, fill: WHITE }) + txt(30, 396, 'auch mit.', { size: 15.5, weight: 650, fill: WHITE })
    + txt(30, 430, 'Luca fragt, ob du auf seinem Reel', { size: 15, fill: WHITE, opacity: 0.86 }) + txt(30, 452, 'zu sehen sein willst.', { size: 15, fill: WHITE, opacity: 0.86 })
    + txt(30, 486, 'Dein Spielabend brachte zwei nach draussen.', { size: 15, fill: WHITE, opacity: 0.86 })
    + box(165, 700, 60, 60, 15, '#EDF2F6') + mark(175, 716, 40, INK, RED),
    { bg: NIGHT, ink: WHITE },
  );

  // ====================== Gespräch ======================

  SCREENS.T5_chatStd = () => phone(
    bar(24, 76, 150, INK3, 16)
    + box(20, 112, 350, 40, 20)
    + [0, 1, 2, 3, 4, 5, 6].map((i) => { const y = 176 + i * 80; return `<circle cx="50" cy="${y + 28}" r="26" fill="${G2}"/>` + bar(92, y + 12, 130, INK3) + bar(92, y + 36, 200) + bar(320, y + 12, 44, G, 7) + (i < 3 ? `<circle cx="352" cy="${y + 40}" r="11" fill="${INK3}"/>` : '') + hair(92, y + 68, 370, G); }).join('')
    + leisteStd(false),
  );

  /** Weg B: Das Gespräch hängt am Treffen. Kein Zähler, keine Haken, kein «schreibt gerade». Der rote Punkt bist du in der Runde. */
  SCREENS.T5_chat = () => {
    const msg = (y, ini, name, zeit, text) => person(38, y - 5, 13, ini, ini === 'SC' ? INK2 : INK, WHITE)
      + txt(62, y, name, { size: 13.5, weight: 700 }) + txt(62 + name.length * 8.4 + 6, y, zeit, { size: 11.5, fill: INK3 })
      + txt(62, y + 24, text, { size: 15.5, lh: 21 });
    return phone(
      caps(24, 80, 'SA 06:42 · SKITOUR DREIBÜNDENSTEIN', { fill: INK3 })
      + txt(24, 134, 'Die Runde', { size: 40, weight: 800, ls: -1.5 })
      + reihe(40, 178, 13, ['LD', 'NC', 'LB', 'AC', 'du'], 4, 34)
      + txt(24, 222, 'Still ab einer Woche nach dem Treffen.', { size: 12.5, fill: INK3 })
      + hair(24, 242, 366)
      + msg(288, 'LD', 'Ladina', 'Mi 20:10', 'Schnee trägt. Wir gehen.')
      + msg(372, 'NC', 'Nina', 'Mi 20:31', 'Ich bringe Tee für alle.')
      + msg(456, 'LB', 'Luca', 'Do 07:02', 'Fahre ab Domat/Ems, 06:15 beim\nBahnhof. Zwei Plätze frei.')
      + msg(562, 'SC', 'Seraina', 'Do 12:14', 'Dann lasse ich den Bus. Bin um\n06:15 beim Bahnhof.')
      + hair(24, 700, 366, INK) + txt(24, 740, 'Schreiben …', { size: 17, fill: INK3 }) + kreis(346, 734, 16),
    );
  };

  /** Weg C: Nur die Leitung schreibt, die anderen lesen. */
  SCREENS.T5_chatC = () => {
    const note = (y, zeit, text) => caps(24, y, zeit, { fill: INK3 }) + txt(24, y + 30, text, { size: 18, weight: 600, ls: -0.3, lh: 24 }) + hair(24, y + (text.includes('\n') ? 76 : 52), 366);
    return phone(
      caps(24, 80, 'SA 06:42 · SKITOUR DREIBÜNDENSTEIN', { fill: INK3 })
      + txt(24, 134, 'Von Ladina', { size: 40, weight: 800, ls: -1.5 })
      + hair(24, 170, 366)
      + note(208, 'MI 20:10', 'Schnee trägt. Wir gehen.')
      + note(290, 'DO 18:00', 'Treffpunkt bleibt. Felle\nnicht vergessen.')
      + txt(24, 640, 'Nur Ladina schreibt hier.', { size: 14, fill: INK2 })
      + knopf(48, 700, 'Ladina fragen', 'Nur sie sieht die Frage.'),
    );
  };

  // ====================== Der erste Start ======================

  SCREENS.T5_intro = () => phone(
    `<circle cx="96" cy="402" r="6" fill="#FF7A66" opacity=".16"/><circle cx="104" cy="386" r="6.5" fill="#FF7A66" opacity=".28"/><circle cx="113" cy="369" r="7" fill="#FF7A66" opacity=".44"/>`
    + mark(75, 290, 240, WHITE, '#FF7A66')
    + wordmark(124, 500, 30, WHITE, '#FF7A66'),
    { bg: INK, ink: WHITE },
  );

  /** Weg A, grau: die Anmeldewand vor allem anderen. */
  SCREENS.T5_wand = () => phone(
    `<circle cx="195" cy="190" r="44" fill="${G2}"/>` + bar(110, 270, 170, INK3, 16)
    + box(24, 340, 342, 54, 12) + bar(42, 362, 120) + box(24, 410, 342, 54, 12) + bar(42, 432, 90)
    + box(24, 500, 342, 56, 28, INK3) + bar(140, 523, 110, '#fff', 10)
    + bar(110, 600, 170, G2) + bar(130, 640, 130, G)
    + bar(80, 790, 230, G2),
  );
  /** Weg B, grau: Einführung in drei Bildern. */
  SCREENS.T5_tour = () => phone(
    box(24, 110, 342, 380, 26, G) + `<circle cx="195" cy="300" r="70" fill="${G2}"/>`
    + bar(70, 540, 250, INK3, 16) + bar(60, 576, 270) + bar(100, 598, 190)
    + `<circle cx="177" cy="660" r="5" fill="${INK3}"/><circle cx="195" cy="660" r="5" fill="${G2}"/><circle cx="213" cy="660" r="5" fill="${G2}"/>`
    + box(24, 716, 342, 56, 28, INK3) + bar(160, 739, 70, '#fff', 10) + bar(160, 800, 70, G2),
  );

  /** Bei der ersten Zusage, nach Name und Gemeinde: die Nummer. Den Code trägt das Telefon meist selbst ein. */
  SCREENS.T5_nummer = () => phone(
    caps(24, 84, 'SA 5. DEZ · SKITOUR DREIBÜNDENSTEIN', { fill: INK3 })
    + txt(24, 166, 'Deine Nummer', { size: 44, weight: 800, ls: -1.7 })
    + txt(24, 204, 'Damit hinter jedem Punkt ein Mensch\nsteht. Sehen kann sie niemand.', { size: 15, fill: INK2, lh: 21 })
    + txt(24, 296, 'Nummer', { size: 12.5, fill: INK3 }) + txt(24, 330, '079 412 37 05', { size: 26, weight: 650, ls: -0.3 }) + hair(24, 346, 366, INK)
    + txt(24, 370, 'Schweizer Nummer, zehn Ziffern.', { size: 12.5, fill: INK3 })
    + txt(24, 432, 'Code aus der SMS', { size: 12.5, fill: INK3 })
    + ['4', '7', '1', '9'].map((z, i) => txt(54 + i * 70, 494, z, { size: 50, weight: 700, anchor: 'middle', ls: -1.5 }) + hair(28 + i * 70, 512, 82 + i * 70, INK)).join('')
    + txt(24, 546, 'Meist trägt ihn das Telefon selbst ein.', { size: 12.5, fill: INK3 })
    + txt(24, 600, 'Kein Passwort. Nichts zu merken.', { size: 14, weight: 600, fill: INK2 })
    + cta(52, 712, 'Bestätigen', { r: 27, size: 21, sub: 'Dann zählt dein Punkt bei Ladina.' }),
  );

  /** Weg C beim Nachweis: E-Mail und Passwort, mit den Regeln vorab. */
  SCREENS.T5_mail = () => phone(
    caps(24, 84, 'SA 5. DEZ · SKITOUR DREIBÜNDENSTEIN', { fill: INK3 })
    + txt(24, 166, 'Konto anlegen', { size: 44, weight: 800, ls: -1.7 })
    + txt(24, 270, 'E-Mail', { size: 12.5, fill: INK3 }) + txt(24, 304, 'seraina@…', { size: 24, weight: 650, fill: INK2 }) + hair(24, 320, 366, INK)
    + txt(24, 380, 'Passwort', { size: 12.5, fill: INK3 }) + txt(24, 414, '••••••••', { size: 24, weight: 650 }) + hair(24, 430, 366, INK)
    + txt(24, 456, 'Mindestens acht Zeichen, eine Ziffer.', { size: 12.5, fill: INK3 })
    + txt(24, 520, 'Danach kommt ein Link per E-Mail.\nErst wenn du ihn öffnest, zählt die Zusage.', { size: 14, fill: INK2, lh: 20 })
    + knopf(52, 712, 'Weiter', 'Zur E-Mail.', { r: 27, size: 21 }),
  );

  // ====================== Wenn nichts da ist ======================

  /** Entdecken ohne neue Reels: ehrlich leer, darunter ein Treffen. Nichts wird aufgefüllt. */
  SCREENS.T5_leerE = () => phone(
    caps(24, 80, 'ENTDECKEN · DO 3. DEZ', { fill: INK3 })
    + txt(24, 168, 'Heute nichts\nNeues.', { size: 50, weight: 800, ls: -2, lh: 52 })
    + txt(24, 250, 'In deiner Gegend hat seit gestern\nniemand ein Reel gezeigt.', { size: 15, fill: INK2, lh: 21 })
    + hair(24, 300, 366)
    + caps(24, 338, 'DAFÜR STEHT AN', { fill: INK3 })
    + txt(24, 384, 'FR 19:30', { size: 30, weight: 800, ls: -1 })
    + txt(24, 414, 'Spielabend bei Mirjam', { size: 19, weight: 700, ls: -0.3 })
    + txt(24, 438, 'Chur · 3 Plätze frei', { size: 14, fill: INK2 })
    + ['MR', 'AC'].map((ini, j) => person(40 + j * 30, 480, 12, ini, INK, WHITE)).join('')
    + cta(50, 568, 'Ich komm mit', { r: 26, size: 20, sub: 'Mirjam sieht deinen Namen.' })
    + wahl(50, 640, 'Heute nicht', { r: 26 })
    + dreiOrte(0, { bg: WHITE }),
  );

  /** Treffen ohne Zusage und ohne offenes Treffen in der Nähe. */
  SCREENS.T5_leerT = () => phone(
    caps(24, 80, 'TREFFEN · DO 3. DEZ', { fill: INK3 })
    + txt(24, 168, 'Diese Woche\nist nichts offen.', { size: 44, weight: 800, ls: -1.7, lh: 48 })
    + txt(24, 246, 'Jedenfalls nicht in Chur und Umgebung.', { size: 15, fill: INK2 })
    + hair(24, 280, 366)
    + caps(24, 318, 'WEITER WEG', { fill: INK3 })
    + txt(24, 354, 'SA 14:00', { size: 22, weight: 800, ls: -0.7 }) + txt(130, 346, 'Eisstockschiessen', { size: 16, weight: 650 }) + txt(130, 366, 'Thusis · 25 Minuten mit dem Zug', { size: 12.5, fill: INK2 })
    + hair(24, 392, 366)
    + txt(24, 428, 'SO 10:00', { size: 22, weight: 800, ls: -0.7 }) + txt(130, 420, 'Winterwanderung', { size: 16, weight: 650 }) + txt(130, 440, 'Lenzerheide · 35 Minuten mit dem Bus', { size: 12.5, fill: INK2 })
    + hair(24, 466, 366)
    + cta(50, 600, 'Selbst einladen', { r: 26, size: 20, sub: 'Wann, wo, für wie viele. Eine Minute.' })
    + dreiOrte(1, { bg: WHITE }),
  );

  // ====================== Ohne Netz, beim Laden ======================

  /** Weg A, grau: die übliche Fehlermeldung. */
  SCREENS.T5_fehler = () => phone(
    `<circle cx="195" cy="330" r="38" fill="none" stroke="${G2}" stroke-width="7"/><path d="M195 292A38 38 0 0 1 233 330" fill="none" stroke="${INK3}" stroke-width="7" stroke-linecap="round"/>`
    + bar(120, 420, 150, INK3, 14) + bar(90, 452, 210) + bar(120, 472, 150)
    + box(110, 520, 170, 48, 24, INK3) + bar(150, 540, 90, '#fff', 9)
    + leisteStd(false),
  );
  /** Beim Laden: Platzhalter in der Form dessen, was kommt, statt Drehrad. */
  SCREENS.T5_laden = () => phone(
    caps(24, 80, 'DEIN NÄCHSTES', { fill: INK3 })
    + bar(24, 104, 150, G2, 30) + bar(24, 146, 90, G, 12) + bar(24, 168, 130, G, 12)
    + box(170, 90, 196, 150, 16, G)
    + hair(0, 262, 390)
    + caps(24, 296, 'OFFEN IN DEINER GEGEND', { fill: INK3 })
    + ['DO', 'FR', 'SA', 'SO', 'MO', 'DI', 'MI'].map((t, i) => caps(40 + i * 52, 334, t, { anchor: 'middle', fill: INK3 })).join('')
    + [414, 480, 546].map((y) => bar(24, y - 16, 60, G2, 18) + bar(104, y - 16, 150, G2, 12) + bar(104, y + 4, 110, G, 10) + hair(24, y + 32, 366)).join('')
    + dreiOrte(1, { bg: WHITE }),
  );

  // ====================== Vorgelesen ======================

  /** Der Bildschirmleser liest nicht die Zeichnung, sondern was sie bedeutet. */
  SCREENS.T5_fokus = () => {
    const sp = ['Samstag, 6 Uhr 42. Skitour Dreibündenstein.', 'Ladina, Nina, Luca und Andri kommen,', 'du auch. Zwei Plätze frei. Übermorgen.'];
    return phone(
      caps(24, 80, 'DEIN NÄCHSTES', { fill: INK3 })
      + txt(24, 128, 'SA 06:42', { size: 36, weight: 800, ls: -1.4 })
      + txt(24, 154, 'Skitour', { size: 15, weight: 650 }) + txt(24, 174, 'Dreibündenstein', { size: 15, weight: 650 })
      + txt(24, 198, 'Übermorgen', { size: 13, fill: INK2 })
      + naechstes(70, { h: 160, xl: 150, xp: 288, xr: 376, du: true })
      + `<rect x="10" y="56" width="370" height="196" rx="14" fill="none" stroke="${INK}" stroke-width="5"/>`
      + hair(0, 262, 390)
      + caps(24, 296, 'OFFEN IN DEINER GEGEND', { fill: INK3 })
      + [350, 416].map((y) => bar(24, y - 16, 60, G2, 18) + bar(104, y - 16, 150, G2, 12) + hair(24, y + 24, 366)).join('')
      + box(14, 560, 362, 170, 20, INK)
      + caps(34, 594, 'DER BILDSCHIRMLESER SAGT', { fill: WHITE, opacity: 0.7 })
      + sp.map((s, i) => txt(34, 630 + i * 26, s, { size: 16, weight: 600, fill: WHITE })).join('')
      + dreiOrte(1, { bg: WHITE }),
    );
  };
})();
