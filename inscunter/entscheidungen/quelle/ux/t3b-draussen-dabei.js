// Teil 3 · Draussen, zweite Hälfte: dabei, danach, einladen, für alle.
// Skizzen. Regeln aus Nachtrag 3: wenig pro Bildschirm, höchstens ein roter Punkt (ein Mensch oder sein Tipp),
// Zeit, Ort, Zahlen und Notfall immer in Satzschrift. Knöpfe sind saubere dunkle Kreise, nie rot, wenn du schon auf der Linie stehst.
(() => {
  const G = '#E3E9EF', G2 = '#C9D4DE', MAP = '#EEF2F5';

  // ---------- Helfer ----------
  const box = (x, y, w, h, r = 14, f = G) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const bar = (x, y, w, f = G2, h = 9) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>`;
  /** Ein Mensch, der noch nicht da ist, oder ein freier Platz: gestrichelter Kreis. */
  const ghost = (cx, cy, r, ini, c = INK3) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="${c}" stroke-width="1.3" stroke-dasharray="3 2.6"/>`
    + (ini ? txt(cx, cy + r * 0.34, ini, { size: r * 0.86, weight: 650, fill: c, anchor: 'middle', ls: 0.2 }) : '');
  const ghosts = (d, list, r) => list.map(([x, ini]) => ghost(x, yAt(d, x) - r - 5, r, ini)).join('');
  const star = (cx, cy, r, f) => {
    let p = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; p += (i ? 'L' : 'M') + f1(cx + Math.cos(a) * rr) + ' ' + f1(cy + Math.sin(a) * rr); }
    return `<path d="${p}Z" fill="${f}"/>`;
  };
  /** Knopf: sauberer dunkler Kreis mit Pfeil. Werkzeug, darum nicht von Hand gezeichnet und nie rot. */
  function knopf(x, y, label, sub, o = {}) {
    const r = o.r ?? 24, f = o.fill ?? INK, pf = o.pf ?? WHITE, t = o.ink ?? INK;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`
      + `<path d="M${x - 3.5} ${y - 7}L${x + 4} ${y}L${x - 3.5} ${y + 7}" fill="none" stroke="${pf}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
      + txt(x + r + 14, y + (sub ? -3 : 7), label, { size: o.size ?? 20, weight: 700, ls: -0.3, fill: t })
      + (sub ? txt(x + r + 14, y + 18, sub, { size: 12.5, fill: o.subFill ?? INK3 }) : '');
  }
  /** Die zweite Antwort, gleich gross wie die erste: leerer Kreis mit Wort. */
  function wahl(x, y, label, o = {}) {
    const r = o.r ?? 24, c = o.ink ?? INK;
    return `<circle cx="${x}" cy="${y}" r="${r - 1}" fill="none" stroke="${c}" stroke-width="1.6"/>` + txt(x + r + 14, y + 7, label, { size: o.size ?? 20, weight: 600, ls: -0.3, fill: c });
  }
  /** Ein Berg über die Bildschirmbreite. d: ganze Linie, m: nur der Berg (für das Foto darin). */
  function berg(xl, xp, yp, xr, base) {
    const d = ridge([{ x: -30, y: base + 2, k: 't' }, { x: xl, y: base, k: 't' }, { x: xp, y: yp, k: 'g' }, { x: xr, y: base + 2, k: 't' }, { x: 430, y: base + 2, k: 't' }]);
    const m = ridge([{ x: xl, y: base, k: 't' }, { x: xp, y: yp, k: 'g' }, { x: xr, y: base + 2, k: 't' }]);
    return { d, m, base, yp };
  }
  const bergLinie = (b, w = 12, fill = INK, opacity) => stroke(b.d, { w, profile: byHeight(b.base + 2, b.yp), taper: [false, false], fill, opacity });
  /** Der Treffpunkt im Foto: sauberer Ring, nicht gezeichnet. */
  const ort = (x, y, c = WHITE) => `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${c}" stroke-width="2.6"/><circle cx="${x}" cy="${y}" r="3.4" fill="${c}"/>`;

  // ====================== Dabei ======================

  SCREENS.T3B_binda = () => {
    const b = berg(26, 236, 160, 330, 372);
    return phone(
      caps(24, 80, 'SA 5. DEZ · FRÜHSCHICHT', { fill: INK3 })
      + clipTo(b.m, 376, img('r02', 10, 120, 340, 262)) + bergLinie(b)
      + crowd(b.d, [[96, 'LD'], [126, 'NC']], 12, INK, WHITE) + ghosts(b.d, [[156, 'LB'], [184, 'AC']], 12)
      + dot(42, yAt(b.d, 42) - 19, 13, RED, 'bd')
      + txt(24, 476, '06:42', { size: 72, weight: 800, ls: -3.2 })
      + txt(24, 512, 'Talstation Brambrüesch', { size: 18, weight: 650, ls: -0.2 })
      + txt(24, 540, 'Ladina und Nina sind da.', { size: 14.5, fill: INK2 })
      + knopf(48, 742, 'Ich bin da', 'Danach wird es still bis 11:00.'),
    );
  };

  SCREENS.T3B_still = () => {
    const d = ridge([{ x: -30, y: 322, k: 't' }, { x: 60, y: 318, k: 't' }, { x: 196, y: 186, k: 'g' }, { x: 300, y: 322, k: 't' }, { x: 430, y: 322, k: 't' }]);
    const zeile = (y, a, b) => caps(24, y, a, { fill: INK3 }) + txt(24, y + 26, b, { size: 17, weight: 650, ls: -0.2 });
    return phone(
      caps(24, 80, 'DRAUSSEN SEIT 06:42', { fill: INK3 })
      + stroke(d, { w: 11, profile: byHeight(322, 186), taper: [false, false], fill: INK })
      + crowd(d, [[146, 'LD'], [170, 'NC'], [224, 'LB'], [248, 'AC']], 12, INK, WHITE) + dot(197, 162, 13, RED, 'still')
      + txt(24, 430, 'Ihr seid\ndraussen.', { size: 56, weight: 800, ls: -2.3, lh: 56 })
      + hair(24, 548, 366)
      + zeile(586, 'TREFFPUNKT', 'Talstation Brambrüesch')
      + zeile(660, 'NOTFALL', '144 · 1414 · 112')
      + zeile(734, 'KAMERA', 'Für dich. Geteilt wird später.'),
    );
  };

  /** Das Telefon von Ladina: Sie ist hier der rote Punkt. */
  SCREENS.T3B_alleda = () => {
    const b = berg(40, 222, 286, 322, 452);
    return phone(
      caps(24, 80, 'SA 06:44 · TALSTATION', { fill: INK3 })
      + txt(24, 172, 'Alle da?', { size: 62, weight: 800, ls: -2.6 })
      + bergLinie(b, 11)
      + crowd(b.d, [[168, 'NC'], [194, 'AC'], [254, 'SC']], 12, INK, WHITE) + dot(223, 263, 13, RED, 'alle')
      + ghosts(b.d, [[100, 'LB']], 12)
      + txt(24, 536, 'Luca fehlt noch.', { size: 18, weight: 650, ls: -0.2 })
      + txt(24, 562, 'Tippe seinen Kreis an, wenn er nicht kommt.', { size: 14, fill: INK2 })
      + knopf(48, 714, 'Wir gehen los', 'Bestätigt die Runde.')
      + wahl(48, 778, 'Noch warten'),
    );
  };

  /** Der Standard, als Schema: die Frage nach dem Standort. */
  SCREENS.T3B_gps = () => {
    const road = (d, w) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round"/>`;
    return phone(
      `<rect width="390" height="844" fill="${MAP}"/>`
      + road('M-10 240C80 220 160 300 240 280S360 200 400 220', 16) + road('M120 -10C140 160 100 320 160 480S140 700 180 860', 12) + road('M-10 620C100 600 220 660 400 600', 10)
      + `<circle cx="204" cy="300" r="46" fill="${G2}" opacity=".6"/><circle cx="204" cy="300" r="9" fill="${INK3}"/>`
      + `<rect x="34" y="430" width="322" height="220" rx="22" fill="#fff"/>`
      + txt(195, 484, 'Standort immer', { size: 20, weight: 700, fill: INK2, anchor: 'middle' }) + txt(195, 510, 'erlauben?', { size: 20, weight: 700, fill: INK2, anchor: 'middle' })
      + bar(70, 534, 250, G) + bar(96, 552, 198, G)
      + box(54, 586, 134, 46, 23, G) + txt(121, 614, 'Nein', { size: 15, weight: 600, fill: INK3, anchor: 'middle' })
      + box(202, 586, 134, 46, 23, INK3) + txt(269, 614, 'Erlauben', { size: 15, weight: 600, fill: WHITE, anchor: 'middle' }),
    );
  };

  SCREENS.T3B_notfall = () => {
    const zeile = (y, nr, wer, was) => txt(24, y, nr, { size: 76, weight: 800, ls: -3.2 }) + txt(232, y - 28, wer, { size: 18, weight: 700 }) + txt(232, y - 6, was, { size: 13, fill: INK2 }) + hair(24, y + 28, 366);
    return phone(
      caps(24, 80, 'NOTFALL', { fill: INK3 })
      + zeile(184, '144', 'Sanität', 'Unfall, Krankheit')
      + zeile(300, '1414', 'Rega', 'Rettung aus der Luft')
      + zeile(416, '112', 'Notruf', 'gilt überall')
      + caps(24, 496, 'DEIN STANDORT, ZUM DURCHSAGEN', { fill: INK3 })
      + txt(24, 532, '2 759 310 / 1 187 420', { size: 24, weight: 700, ls: -0.4 })
      + txt(24, 558, '1870 m · nur jetzt gelesen, nicht gespeichert', { size: 13, fill: INK2 })
      + hair(24, 600, 366)
      + txt(24, 740, 'Die App ruft niemanden an.\nDas tust du.', { size: 20, weight: 700, ls: -0.3, lh: 27 }),
    );
  };

  SCREENS.T3B_zurueck = () => {
    const d = ridge([{ x: -30, y: 352, k: 't' }, { x: 30, y: 348, k: 't' }, { x: 160, y: 186, k: 'g' }, { x: 262, y: 352, k: 't' }, { x: 430, y: 350, k: 't' }]);
    const m = ridge([{ x: 30, y: 348, k: 't' }, { x: 160, y: 186, k: 'g' }, { x: 262, y: 352, k: 't' }]);
    return phone(
      caps(24, 80, 'SA 5. DEZ · 11:12', { fill: INK3 })
      + clipTo(m, 356, img('r02', 10, 140, 280, 222)) + stroke(d, { w: 11, profile: byHeight(352, 186), taper: [false, false], fill: INK })
      + crowd(d, [[300, 'LD'], [328, 'NC'], [356, 'AC']], 12, INK, WHITE)
      + ghost(222, yAt(d, 222) - 21, 12, 'LB') + dot(262, 326, 13, RED, 'zur')
      + txt(24, 466, 'Unten?', { size: 62, weight: 800, ls: -2.6 })
      + txt(24, 504, 'Ladina, Nina und Andri sind zurück.', { size: 15, fill: INK2 })
      + txt(24, 528, 'Luca ist noch im Abstieg.', { size: 15, fill: INK2 })
      + knopf(48, 742, 'Bin zurück', 'Abgemacht: bis 13:00.'),
    );
  };

  // ====================== Danach ======================

  SCREENS.T3B_danachNichts = () => {
    const past = ridge([{ x: -30, y: 342, k: 't' }, { x: 30, y: 338, k: 't' }, { x: 150, y: 220, k: 'g' }, { x: 236, y: 342, k: 't' }, { x: 300, y: 340, k: 't' }]);
    return phone(
      caps(24, 80, 'SO 6. DEZ', { fill: INK3 })
      + stroke(past, { w: 10, profile: byHeight(342, 220), taper: [false, false], fill: INK, opacity: 0.35 })
      + stroke('M300 340C330 340 360 340 420 340', { w: 5, profile: 'gleich', taper: [false, false], fill: INK, opacity: 0.35 })
      + dot(292, 316, 14, RED, 'dn') + caps(150, 370, 'GESTERN', { anchor: 'middle', fill: INK3 })
      + txt(24, 476, 'Sonntag.', { size: 62, weight: 800, ls: -2.6 })
      + txt(24, 514, 'Niemand hat gefragt, wie es war.', { size: 15, fill: INK2 })
      + hair(24, 700, 366)
      + caps(24, 734, 'VOR DIR', { fill: INK3 }) + txt(24, 760, 'Noch nichts.', { size: 17, weight: 650 }),
    );
  };

  SCREENS.T3B_danach = () => {
    const d = ridge([{ x: -30, y: 332, k: 't' }, { x: 26, y: 328, k: 't' }, { x: 196, y: 150, k: 'g' }, { x: 292, y: 332, k: 't' }, { x: 430, y: 332, k: 't' }]);
    const m = ridge([{ x: 26, y: 328, k: 't' }, { x: 196, y: 150, k: 'g' }, { x: 292, y: 332, k: 't' }]);
    return phone(
      caps(24, 80, 'SA 5. DEZ · ZURÜCK', { fill: INK3 })
      + clipTo(m, 336, img('r02', 10, 108, 300, 236)) + stroke(d, { w: 11.5, profile: byHeight(332, 150), taper: [false, false], fill: INK })
      + crowd(d, [[146, 'LD'], [170, 'NC'], [222, 'LB'], [244, 'AC']], 11, INK, WHITE) + dot(310, 306, 13, RED, 'dan')
      + txt(24, 436, 'Wie war’s?', { size: 54, weight: 800, ls: -2.2 })
      + img('r13-3', 24, 468, 84, 84, 'clip-path="inset(0 round 6)"')
      + txt(124, 504, 'Der Schnee trug bis zum Grat.', { size: 15, weight: 600 })
      + txt(124, 528, 'Für die Runde. Sonst sieht es niemand.', { size: 12.5, fill: INK3 })
      + knopf(48, 690, 'Gern wieder', 'Die vier sehen es mit deinem Namen.')
      + wahl(48, 762, 'Nichts sagen'),
    );
  };

  /** Der Standard, als Schema: Sterne für Treffen und Menschen. */
  SCREENS.T3B_sterne = () => {
    const reihe = (y, n) => `<circle cx="44" cy="${y}" r="18" fill="${G2}"/>` + bar(74, y - 12, 110, INK3, 10) + bar(74, y + 6, 70, G)
      + [0, 1, 2, 3, 4].map((i) => star(250 + i * 26, y, 11, i < n ? INK3 : G2)).join('');
    return phone(
      bar(24, 74, 110, INK3, 11)
      + txt(24, 150, 'Bewerte dein', { size: 30, weight: 750, fill: INK2, ls: -0.8 }) + txt(24, 184, 'Erlebnis', { size: 30, weight: 750, fill: INK2, ls: -0.8 })
      + [0, 1, 2, 3, 4].map((i) => star(60 + i * 62, 262, 27, i < 4 ? INK3 : G2)).join('')
      + hair(24, 322, 366)
      + txt(24, 362, 'Und die anderen?', { size: 17, weight: 650, fill: INK2 })
      + reihe(414, 5) + reihe(474, 3) + reihe(534, 4) + reihe(594, 2)
      + box(24, 648, 342, 70, 12, G) + bar(40, 668, 220, G2) + bar(40, 688, 150, G2)
      + box(40, 754, 310, 54, 27, INK3) + txt(195, 787, 'Bewertung senden', { size: 16, weight: 650, fill: WHITE, anchor: 'middle' }),
    );
  };

  /** Das Telefon von Ladina. Beide Gipfel sind gleich hoch. */
  SCREENS.T3B_nochmal = () => {
    const d1 = ridge([{ x: -30, y: 442, k: 't' }, { x: 16, y: 438, k: 't' }, { x: 124, y: 300, k: 'g' }, { x: 190, y: 442, k: 't' }]);
    const m1 = ridge([{ x: 16, y: 438, k: 't' }, { x: 124, y: 300, k: 'g' }, { x: 190, y: 442, k: 't' }]);
    const d2 = ridge([{ x: 190, y: 442, k: 't' }, { x: 212, y: 440, k: 't' }, { x: 312, y: 300, k: 'g' }, { x: 374, y: 442, k: 't' }, { x: 430, y: 442, k: 't' }]);
    return phone(
      caps(24, 80, 'SA 5. DEZ · NACH DER TOUR', { fill: INK3 })
      + txt(24, 172, 'Nochmal?', { size: 62, weight: 800, ls: -2.6 })
      + clipTo(m1, 446, img('r02', 4, 270, 200, 180))
      + stroke(d1, { w: 10, profile: byHeight(442, 300), taper: [false, false], fill: INK })
      + stroke(d2, { w: 6, profile: 'gleich', taper: [false, false], fill: INK, opacity: 0.3 })
      + crowd(d1, [[74, 'NC'], [96, 'LB']], 10, INK, WHITE) + dot(125, 279, 11.5, RED, 'nm')
      + caps(124, 470, 'HEUTE', { anchor: 'middle', fill: INK3 }) + caps(312, 470, 'SA 12. DEZ · 06:42', { anchor: 'middle' })
      + txt(24, 536, 'Gleiche Zeit, gleicher Ort.', { size: 18, weight: 650, ls: -0.2 })
      + txt(24, 562, 'Die vier von heute sehen es zuerst.', { size: 14, fill: INK2 })
      + knopf(48, 714, 'Nochmal am 12.', 'Zeit und Ort kannst du ändern.')
      + wahl(48, 778, 'Heute nicht'),
    );
  };

  // ====================== Was zählt ======================

  /** Das eigene Profil von Seraina, mit oder ohne Zahl. Gipfel folgt auf Gipfel, ohne Lücke. */
  function profil(zahl) {
    const base = 432, top = 348;
    const d = ridge([{ x: -24, y: base, k: 't' }, { x: 14, y: base - 2, k: 't' }, { x: 78, y: top, k: 'g' }, { x: 116, y: base - 2, k: 't' }, { x: 180, y: top, k: 'g' }, { x: 218, y: base - 2, k: 't' }, { x: 282, y: top, k: 'g' }, { x: 322, y: base, k: 't' }, { x: 430, y: base, k: 't' }]);
    const sel = ridge([{ x: 218, y: base - 2, k: 't' }, { x: 282, y: top, k: 'g' }, { x: 322, y: base, k: 't' }]);
    return phone(
      caps(24, 80, 'DEINE LINIE · DO 3. DEZ', { fill: INK3 })
      + (zahl ? txt(24, 176, '3 Mal\ndraussen', { size: 54, weight: 800, ls: -2.2, lh: 54 }) + txt(24, 264, 'mit 7 Menschen · nur du siehst das', { size: 14, fill: INK2 })
        : txt(24, 176, 'Hinter\ndir', { size: 54, weight: 800, ls: -2.2, lh: 54 }))
      + clipTo(sel, base + 2, img('r07', 208, 330, 124, 110))
      + stroke(d, { w: 9, profile: byHeight(base, top), taper: [false, false], fill: INK })
      + dot(348, base - 18, 12, RED, 'pf' + zahl)
      + caps(78, 458, '14. NOV', { anchor: 'middle', fill: INK3 }) + caps(180, 458, '28. NOV', { anchor: 'middle', fill: INK3 }) + caps(282, 458, 'HEUTE', { anchor: 'middle' })
      + txt(24, 540, 'Bouldern nach Feierabend', { size: 20, weight: 700, ls: -0.4 })
      + txt(24, 566, 'mit Andri, Mirjam und Flurin', { size: 14.5, fill: INK2 })
      + hair(24, 700, 366)
      + caps(24, 734, 'VOR DIR', { fill: INK3 }) + txt(24, 760, 'Sa 06:42 · Skitour Dreibündenstein', { size: 17, weight: 650, ls: -0.2 }),
    );
  }
  SCREENS.T3B_zaehlA = () => profil(false);
  SCREENS.T3B_zaehlB = () => profil(true);

  /** Der Standard, als Schema: Punkte, Stufe, Serie, Rangliste. */
  SCREENS.T3B_punkte = () => {
    const abz = (x, y, on) => `<path d="M${x} ${y - 24}L${x + 21} ${y - 12}V${y + 12}L${x} ${y + 24}L${x - 21} ${y + 12}V${y - 12}Z" fill="${on ? INK3 : G}"/>` + star(x, y, 10, on ? '#fff' : G2);
    const rang = (y, n, w, ich) => txt(30, y + 5, n, { size: 14, weight: 700, fill: ich ? INK2 : INK3 }) + `<circle cx="78" cy="${y}" r="14" fill="${ich ? INK3 : G2}"/>` + bar(102, y - 5, w, ich ? INK3 : G2, 10) + txt(360, y + 5, ich ? '2 340' : '', { size: 13, weight: 650, fill: INK2, anchor: 'end' }) + (ich ? '' : bar(316, y - 5, 44, G, 10));
    return phone(
      `<circle cx="52" cy="104" r="28" fill="${G2}"/>` + bar(94, 88, 150, INK3, 12) + bar(94, 110, 100, G)
      + txt(24, 196, '2 340', { size: 50, weight: 800, fill: INK2, ls: -2 }) + txt(170, 196, 'Punkte', { size: 16, weight: 600, fill: INK3 })
      + box(24, 216, 342, 12, 6, G) + box(24, 216, 232, 12, 6, INK3) + txt(366, 250, 'noch 160 bis Stufe 8', { size: 12, fill: INK3, anchor: 'end' })
      + hair(24, 272, 366)
      + txt(24, 304, 'Abzeichen', { size: 15, weight: 650, fill: INK2 })
      + abz(52, 352, true) + abz(112, 352, true) + abz(172, 352, true) + abz(232, 352, false) + abz(292, 352, false) + abz(352, 352, false)
      + hair(24, 400, 366)
      + `<path d="M40 470C28 452 40 440 44 424C58 438 66 452 60 470C56 482 44 482 40 470Z" fill="${INK3}"/>`
      + txt(78, 458, '12 Wochen in Folge', { size: 19, weight: 750, fill: INK2, ls: -0.4 }) + txt(78, 480, 'Verlier deine Serie nicht. Noch 2 Tage.', { size: 12.5, fill: INK3 })
      + hair(24, 510, 366)
      + txt(24, 542, 'Rangliste Chur', { size: 15, weight: 650, fill: INK2 })
      + rang(582, '1', 170) + rang(624, '2', 140) + rang(666, '3', 190) + txt(30, 704, '…', { size: 14, fill: INK3 }) + rang(738, '14', 120, true)
      + box(24, 782, 342, 40, 20, G) + bar(120, 797, 150, G2, 10),
    );
  };

  // ====================== Einladen (Telefon von Flurin: er ist der rote Punkt) ======================

  const ROUTE = 'M118 462C168 420 226 392 250 332C264 296 300 270 342 238';
  const werkzeug = (y, n, c = WHITE) => {
    let s = ort(38, y - 5, c).replace(/r="13"/, 'r="9"').replace(/r="3.4"/, 'r="2.4"') + txt(56, y, 'Ort', { size: 15, weight: 600, fill: c });
    if (n > 1) s += stroke(`M118 ${y + 1}C128 ${y - 8} 138 ${y - 2} 150 ${y - 11}`, { w: 4.4, profile: 'gleich', fill: c, wobble: 0.6, step: 1.5, smooth: 1 }) + txt(160, y, 'Strich', { size: 15, weight: 600, fill: c })
      + `<path d="M270 ${y - 5}H248M256 ${y - 12}L248 ${y - 5}L256 ${y + 2}" fill="none" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` + txt(280, y, 'Zurück', { size: 15, weight: 600, fill: c });
    return s;
  };
  const weiss = { fill: WHITE, pf: INK, ink: WHITE, subFill: 'rgba(255,255,255,.82)' };

  SCREENS.T3B_anl1 = () => {
    const d = ridge([{ x: 24, y: 548, k: 't' }, { x: 150, y: 546, k: 't' }, { x: 194, y: 488, k: 'g' }, { x: 228, y: 548, k: 't' }, { x: 366, y: 548, k: 't' }]);
    const tage = ['DO', 'FR', 'SA', 'SO', 'MO', 'DI', 'MI'];
    return phone(
      caps(24, 80, 'EINLADEN · 1 VON 4', { fill: INK3 })
      + txt(24, 150, 'Was machst du?', { size: 15, fill: INK2 })
      + txt(24, 200, 'Ausfahrt über\nden Pass', { size: 38, weight: 750, ls: -1.3, lh: 42 })
      + txt(24, 330, 'Wann?', { size: 15, fill: INK2 })
      + txt(24, 410, 'SO 10:00', { size: 72, weight: 800, ls: -3.2 })
      + stroke(d, { w: 6, profile: 'gleich', taper: [true, true], fill: INK }) + dot(194, 470, 10.5, RED, 'an1')
      + tage.map((t, i) => caps(44 + i * 50, 578, t, { anchor: 'middle', fill: i === 3 ? INK : INK3 })).join('')
      + knopf(48, 742, 'Weiter', 'Als Nächstes: wo.'),
    );
  };

  SCREENS.T3B_anl2 = () => phone(
    img('r03', 0, 0, 390, 844) + shade(0, 200, 'rgba(11,24,38,.62)', 'rgba(11,24,38,0)') + shade(520, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.94)')
    + caps(24, 80, 'EINLADEN · 2 VON 4', { fill: WHITE })
    + txt(24, 134, 'Wo trefft ihr euch?', { size: 28, weight: 750, fill: WHITE, ls: -0.7 })
    + stroke(ROUTE, { w: 6.5, profile: 'gleich', fill: WHITE, wobble: 1.6 }) + ort(116, 466)
    + txt(24, 620, 'Tankstelle Domat/Ems', { size: 23, weight: 700, fill: WHITE, ls: -0.4 })
    + txt(24, 646, 'bei der Waschanlage', { size: 14.5, fill: WHITE, opacity: 0.86 })
    + werkzeug(704, 2)
    + knopf(48, 778, 'Weiter', null, weiss),
    { bg: NIGHT, ink: WHITE },
  );

  SCREENS.T3B_anl3 = () => {
    const d = 'M24 372C120 368 230 342 366 298';
    const xs = [150, 196, 242, 288];
    const zeile = (y, a, b) => txt(24, y, a, { size: 13, fill: INK3 }) + txt(118, y, b, { size: 15.5, weight: 600 });
    return phone(
      caps(24, 80, 'EINLADEN · 3 VON 4', { fill: INK3 })
      + txt(24, 150, 'Wie viele können mit?', { size: 15, fill: INK2 })
      + txt(24, 262, '6', { size: 110, weight: 800, ls: -4 }) + txt(104, 226, 'Plätze', { size: 22, weight: 700, ls: -0.4 }) + txt(104, 252, 'mit dir', { size: 14, fill: INK2 })
      + stroke(d, { w: 7, profile: 'gleich', taper: [true, false], fill: INK })
      + dot(104, yAt(d, 104) - 17, 11.5, RED, 'an3')
      + xs.map((x) => `<circle cx="${x}" cy="${f1(yAt(d, x) - 16)}" r="10" fill="#fff" stroke="${INK3}" stroke-width="1.3"/>`).join('')
      + ghost(334, yAt(d, 334) - 16, 10, '') + caps(334, yAt(d, 334) - 36, 'NEU', { anchor: 'middle', fill: INK3 })
      + txt(24, 420, 'Ein Platz bleibt frei für jemand Neues.', { size: 14, fill: INK2 })
      + hair(24, 470, 366)
      + zeile(512, 'Dauer', '5 Stunden') + zeile(548, 'Kinder', 'ja, auf dem Rücksitz') + zeile(584, 'Hinkommen', 'eigenes Auto, 2 können mitfahren')
      + knopf(48, 742, 'Weiter', 'Fast fertig.'),
    );
  };

  SCREENS.T3B_anl4 = () => {
    const d = ridge([{ x: -30, y: 742, k: 't' }, { x: 84, y: 738, k: 't' }, { x: 286, y: 632, k: 'g' }, { x: 342, y: 742, k: 't' }, { x: 430, y: 742, k: 't' }]);
    return phone(
      img('r03', 0, 0, 390, 844) + shade(0, 160, 'rgba(11,24,38,.55)', 'rgba(11,24,38,0)') + shade(380, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.95)')
      + caps(24, 80, 'SO SEHEN ES DIE ANDEREN', { fill: WHITE })
      + stroke(ROUTE, { w: 6.5, profile: 'gleich', fill: WHITE, wobble: 1.6 }) + ort(116, 466)
      + txt(24, 548, 'Ausfahrt über den Pass', { size: 25, weight: 750, fill: WHITE, ls: -0.6 })
      + txt(24, 574, 'Flurin lädt zum ersten Mal ein.', { size: 14, fill: WHITE, opacity: 0.86 })
      + stroke(d, { w: 10, profile: byHeight(742, 632), taper: [false, false], fill: WHITE })
      + dot(180, yAt(d, 180) - 18, 12.5, RED, 'an4')
      + caps(286, 612, 'SO 10:00', { anchor: 'middle', fill: WHITE })
      + txt(24, 794, 'Tankstelle Domat/Ems · 5 Plätze frei', { size: 14.5, weight: 600, fill: WHITE }),
      { bg: NIGHT, ink: WHITE },
    );
  };

  SCREENS.T3B_niemand = () => {
    const b = berg(26, 236, 180, 330, 372);
    return phone(
      caps(24, 80, 'SO 6. DEZ · 10:00', { fill: INK3 })
      + clipTo(b.m, 376, img('r03', 10, 140, 340, 242)) + bergLinie(b)
      + dot(84, yAt(b.d, 84) - 18, 13, RED, 'nie')
      + [116, 144, 170, 194].map((x) => `<circle cx="${x}" cy="${f1(yAt(b.d, x) - 16)}" r="10.5" fill="#fff" stroke="${INK3}" stroke-width="1.3"/>`).join('')
      + ghost(216, yAt(b.d, 216) - 16, 10.5, '')
      + txt(24, 476, 'Du gehst.', { size: 62, weight: 800, ls: -2.6 })
      + txt(24, 514, 'Fünf Plätze sind frei.', { size: 18, weight: 650, ls: -0.2 })
      + txt(24, 542, 'Wir melden uns, sobald jemand zusagt.', { size: 14.5, fill: INK2 })
      + knopf(48, 742, 'Jemanden fragen', 'Direkt, mit ein paar eigenen Worten.'),
    );
  };

  // ====================== Ins Foto zeichnen ======================

  const FLUSS = 'M112 520C160 556 214 600 262 626C306 650 338 676 374 700';
  function zeichnen(n) {
    return phone(
      img('r17', 0, 0, 390, 844) + shade(0, 180, 'rgba(11,24,38,.6)', 'rgba(11,24,38,0)') + shade(560, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.94)')
      + caps(24, 80, 'EINLADEN · 2 VON 4', { fill: WHITE })
      + txt(24, 134, 'Wo trefft ihr euch?', { size: 28, weight: 750, fill: WHITE, ls: -0.7 })
      + (n > 1 ? stroke(FLUSS, { w: 6.5, profile: 'gleich', fill: WHITE, wobble: 1.7 }) : '')
      + ort(110, 516)
      + txt(24, 620 + (n > 1 ? 30 : 0), 'Kiesbank am Einstieg', { size: 23, weight: 700, fill: WHITE, ls: -0.4 })
      + txt(24, 646 + (n > 1 ? 30 : 0), 'beim Parkplatz, unter der Brücke', { size: 14.5, fill: WHITE, opacity: 0.86 })
      + werkzeug(n > 1 ? 730 : 704, n)
      + knopf(48, 790, 'Weiter', null, { ...weiss, r: 21 }),
      { bg: NIGHT, ink: WHITE },
    );
  }
  SCREENS.T3B_zeichA = () => zeichnen(1);
  SCREENS.T3B_zeichB = () => zeichnen(2);

  /** Der Standard, als Schema: alles, was ein Story-Werkzeug kann. */
  SCREENS.T3B_zeichC = () => {
    const kritzel = (d, c, w) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const greys = ['#8A98A6', '#AEB9C4', '#5D7186', '#C9D4DE', '#77879A', '#9AA7B4', '#3D5670', '#DCE3EA'];
    return phone(
      `<rect width="390" height="844" fill="${G}"/>` + box(0, 250, 390, 330, 0, G2)
      + kritzel('M40 520C100 430 160 560 220 440S320 420 350 360', '#77879A', 9) + kritzel('M60 330C120 300 150 380 210 340', '#5D7186', 6) + kritzel('M250 500C280 470 320 520 340 480', '#AEB9C4', 12)
      + box(96, 372, 190, 48, 8, '#fff') + txt(191, 405, 'BESTER TAG', { size: 22, weight: 800, fill: INK3, anchor: 'middle' })
      + star(300, 300, 30, '#8A98A6') + `<circle cx="84" cy="440" r="26" fill="#9AA7B4"/><circle cx="76" cy="434" r="3.4" fill="#fff"/><circle cx="92" cy="434" r="3.4" fill="#fff"/><path d="M72 448C80 456 88 456 96 448" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`
      + ['Aa', '', '', '', '', ''].map((t, i) => `<circle cx="352" cy="${96 + i * 54}" r="20" fill="#fff"/>` + (t ? txt(352, 102 + i * 54, t, { size: 15, weight: 700, fill: INK3, anchor: 'middle' }) : bar(342, 92 + i * 54, 20, G2, 8))).join('')
      + bar(24, 82, 60, INK3, 12)
      + box(0, 640, 390, 204, 0, '#fff')
      + greys.map((c, i) => `<circle cx="${42 + i * 44}" cy="684" r="15" fill="${c}"/>`).join('')
      + bar(24, 724, 342, G, 6) + `<circle cx="150" cy="727" r="11" fill="${INK3}"/>`
      + [0, 1, 2, 3, 4].map((i) => box(24 + i * 70, 756, 60, 28, 14, i === 1 ? INK3 : G)).join('')
      + box(250, 800, 116, 30, 15, INK3),
    );
  };

  // ====================== Für alle ======================

  /** Derselbe Bildschirm für jedes Interesse. Der Gipfel ist überall gleich hoch. */
  function treffen(o) {
    const b = berg(26, 236, 170, 330, 382);
    return phone(
      caps(24, 80, o.gruppe, { fill: INK3 })
      + clipTo(b.m, 386, img(o.foto, 10, 130, 340, 262)) + bergLinie(b)
      + crowd(b.d, o.leute.map((ini, i) => [88 + i * 28, ini]), 12, INK, WHITE)
      + txt(24, 474, o.titel, { size: 25, weight: 750, ls: -0.7 })
      + txt(24, 548, o.zeit, { size: 62, weight: 800, ls: -2.6 })
      + txt(24, 584, o.ort, { size: 18, weight: 650, ls: -0.2 })
      + txt(24, 612, o.angabe, { size: 14, fill: INK2 })
      + cta(48, 754, 'Ich komm mit', { sub: o.frei }),
    );
  }
  SCREENS.T3B_trSki = () => treffen({ gruppe: 'SCHNEE · FRÜHSCHICHT', titel: 'Skitour Dreibündenstein', foto: 'r02', leute: ['LD', 'NC', 'LB', 'AC'], zeit: 'SA 06:42', ort: 'Talstation Brambrüesch', angabe: '4 Stunden · 780 Höhenmeter · Bus 06:18', frei: 'Noch 2 Plätze' });
  SCREENS.T3B_trPass = () => treffen({ gruppe: 'MOTOR · SCHRAUBER DOMAT/EMS', titel: 'Ausfahrt über den Pass', foto: 'r03', leute: ['FB', 'GD', 'MR'], zeit: 'SO 10:00', ort: 'Tankstelle Domat/Ems', angabe: '5 Stunden · gemütlich · Kinder ja', frei: 'Noch 3 Plätze' });
  SCREENS.T3B_trTon = () => treffen({ gruppe: 'HANDWERK · OFFENE WERKSTATT', titel: 'Töpfern am Abend', foto: 'r12-poster', leute: ['MT', 'SC', 'NC'], zeit: 'MI 19:00', ort: 'Werkstatt, Thusis', angabe: '2 Stunden · ohne Vorkenntnis · 8 Franken', frei: 'Noch 3 Plätze' });
  SCREENS.T3B_trSpiel = () => treffen({ gruppe: 'SPIELE · FREITAGSRUNDE', titel: 'Spielabend im Quartier', foto: 'r08', leute: ['MR', 'AC', 'SC', 'GD', 'MT'], zeit: 'FR 19:30', ort: 'Bei Mirjam, Chur', angabe: '3 Stunden · Kinder ab 10', frei: 'Noch 1 Platz' });

  /** Eine Monatslinie mit vier Gipfeln und Menschen darauf. */
  function monat(x0, base, hs, n, w) {
    const keys = [{ x: x0, y: base, k: 't' }, { x: x0 + 14, y: base, k: 't' }];
    const px = hs.map((_, i) => x0 + 82 + i * 104);
    hs.forEach((h, i) => { keys.push({ x: px[i], y: base - h, k: 'g' }); keys.push({ x: px[i] + 30, y: base, k: 't' }); });
    keys.push({ x: x0 + 450, y: base, k: 't' });
    const d = ridge(keys); const top = Math.max(...hs);
    let s = stroke(d, { w, profile: byHeight(base, base - Math.max(top, 30)), taper: [true, true], fill: INK });
    px.forEach((p) => { for (let j = 0; j < n; j++) { const xx = p - 13 - j * 11; s += `<circle cx="${xx}" cy="${f1(yAt(d, xx) - 9)}" r="4.2" fill="${INK}"/>`; } });
    return s;
  }
  SCREENS.T3B_gerecht = () => svg(1000, 262,
    caps(0, 12, 'WEG C: DIE HÖHE ZEIGT DIE ANSTRENGUNG', { fill: INK3 }) + caps(540, 12, 'WEG A: JEDER GIPFEL IST GLEICH HOCH', {})
    + `<path d="M500 0V262" stroke="${HAIR}" stroke-width="1"/>`
    + txt(0, 44, 'Ladina, vier Skitouren im November', { size: 12.5, weight: 600 }) + monat(0, 130, [76, 84, 70, 80], 3, 7)
    + txt(0, 176, 'Maria, vier Lismi-Runden im November', { size: 12.5, weight: 600 }) + monat(0, 244, [9, 11, 8, 10], 5, 7)
    + txt(540, 44, 'Ladina, vier Skitouren im November', { size: 12.5, weight: 600 }) + monat(540, 130, [50, 50, 50, 50], 3, 7)
    + txt(540, 176, 'Maria, vier Lismi-Runden im November', { size: 12.5, weight: 600 }) + monat(540, 244, [50, 50, 50, 50], 5, 7),
  );

  function hoehen(hs) {
    const xs = [42, 96, 150, 204], base = 74; const lab = ['SKI', 'PASS', 'TON', 'LISMI'];
    const keys = [{ x: 4, y: base, k: 't' }, { x: 12, y: base, k: 't' }];
    xs.forEach((x, i) => { keys.push({ x, y: base - hs[i], k: 'g' }); keys.push({ x: x + 16, y: base, k: 't' }); });
    keys.push({ x: 230, y: base, k: 't' });
    return svg(234, 98, stroke(ridge(keys), { w: 4.6, profile: byHeight(base, base - Math.max(...hs)), taper: [true, true], fill: INK, step: 1.5, smooth: 2 })
      + lab.map((l, i) => caps(xs[i] + 2, 92, l, { anchor: 'middle', size: 8.2, ls: 0.8, fill: INK3 })).join(''));
  }
  SCREENS.T3B_hoeheA = () => hoehen([46, 46, 46, 46]);
  SCREENS.T3B_hoeheB = () => hoehen([48, 60, 24, 24]);
  SCREENS.T3B_hoeheC = () => hoehen([62, 20, 12, 8]);
  SCREENS.T3B_hoeheD = () => hoehen([40, 26, 33, 60]);

  /** Dieselbe Woche in drei Lesarten von «draussen». Kein Knopf, kein Rot: Antippen öffnet ein Treffen. */
  function woche(mode) {
    const base = 412, top = 300; const px = [92, 202, 312];
    const fotos = [null, 'r08', 'r02']; const drin = [true, true, false];
    const zeigt = (i) => mode !== 'A' || !drin[i];
    let s = '';
    if (mode === 'A') s += stroke(`M-30 ${base}H430`, { w: 5, profile: 'gleich', taper: [false, false], fill: INK, opacity: 0.3 });
    px.forEach((p, i) => {
      if (!zeigt(i)) return;
      const d = ridge([{ x: p - 78, y: base, k: 't' }, { x: p - 62, y: base - 2, k: 't' }, { x: p, y: top, k: 'g' }, { x: p + 36, y: base, k: 't' }]);
      const blass = mode === 'C' && drin[i];
      if (fotos[i]) s += clipTo(d, base + 2, img(fotos[i], p - 70, top - 10, 116, 128) + (blass ? `<rect x="${p - 70}" y="${top - 10}" width="116" height="128" fill="#fff" opacity=".55"/>` : ''));
      s += stroke(d, { w: blass ? 5 : 9, profile: byHeight(base, top), taper: [false, false], fill: INK, opacity: blass ? 0.45 : 1 });
      const n = [5, 5, 4][i]; for (let j = 0; j < n; j++) { const xx = p - 16 - j * 13; s += `<circle cx="${xx}" cy="${f1(yAt(d, xx) - 10)}" r="5" fill="${INK}" opacity="${blass ? 0.45 : 1}"/>`; }
    });
    const row = (y, t, titel, sub, i) => {
      if (!zeigt(i)) return txt(24, y, t, { size: 22, weight: 800, ls: -0.7, fill: G2 }) + txt(138, y, titel, { size: 17, weight: 650, fill: G2 }) + hair(24, y + 22, 366);
      const blass = mode === 'C' && drin[i];
      return txt(24, y, t, { size: 22, weight: 800, ls: -0.7, opacity: blass ? 0.5 : 1 }) + txt(138, y, titel, { size: 17, weight: 650, ls: -0.2, opacity: blass ? 0.5 : 1 })
        + (mode === 'C' ? caps(366, y - 2, sub, { anchor: 'end', fill: drin[i] ? INK3 : INK, size: 9.5 }) : '') + hair(24, y + 22, 366);
    };
    return phone(
      caps(24, 80, 'DO 3. DEZ', { fill: INK3 })
      + txt(24, 172, 'Diese\nWoche', { size: 56, weight: 800, ls: -2.3, lh: 56 })
      + s
      + caps(px[0], 440, 'DO', { anchor: 'middle', fill: zeigt(0) ? INK : G2 }) + caps(px[1], 440, 'FR', { anchor: 'middle', fill: zeigt(1) ? INK : G2 }) + caps(px[2], 440, 'SA', { anchor: 'middle' })
      + row(540, 'DO 14:00', 'Lismi-Runde', 'DRINNEN', 0)
      + row(602, 'FR 19:30', 'Spielabend', 'DRINNEN', 1)
      + row(664, 'SA 06:42', 'Skitour', 'DRAUSSEN', 2)
      + (mode === 'A' ? txt(24, 760, 'Treffen in Räumen gibt es hier nicht.', { size: 13.5, fill: INK3 }) : ''),
    );
  }
  SCREENS.T3B_drA = () => woche('A');
  SCREENS.T3B_drB = () => woche('B');
  SCREENS.T3B_drC = () => woche('C');

  // ====================== Spontan und abgesagt ======================

  SCREENS.T3B_heute = () => {
    const base = 432, top = 356;
    const d = ridge([{ x: -30, y: base, k: 't' }, { x: 80, y: base - 2, k: 't' }, { x: 160, y: top, k: 'g' }, { x: 200, y: base, k: 't' }, { x: 222, y: base - 2, k: 't' }, { x: 290, y: top, k: 'g' }, { x: 330, y: base, k: 't' }, { x: 430, y: base, k: 't' }]);
    const m1 = ridge([{ x: 80, y: base - 2, k: 't' }, { x: 160, y: top, k: 'g' }, { x: 200, y: base, k: 't' }]);
    const row = (y, t, titel, sub) => txt(24, y, t, { size: 26, weight: 800, ls: -0.8 }) + txt(118, y - 8, titel, { size: 16.5, weight: 650, ls: -0.2 }) + txt(118, y + 12, sub, { size: 13, fill: INK2 }) + hair(24, y + 32, 366);
    return phone(
      caps(24, 80, 'DO 3. DEZ · 16:10', { fill: INK3 })
      + txt(24, 172, 'Heute\nnoch', { size: 62, weight: 800, ls: -2.6, lh: 60 })
      + clipTo(m1, base + 2, img('r07', 70, 340, 140, 100))
      + stroke(d, { w: 8.5, profile: byHeight(base, top), taper: [false, false], fill: INK })
      + crowd(d, [[118, 'AC'], [140, 'MR']], 9.5, INK, WHITE) + crowd(d, [[264, 'FB']], 9.5, INK, WHITE)
      + dot(36, base - 20, 13, RED, 'heu')
      + caps(160, 340, '18:15', { anchor: 'middle' }) + caps(290, 340, '19:00', { anchor: 'middle' })
      + row(528, '18:15', 'Bouldern nach Feierabend', 'Kletterhalle Chur')
      + row(604, '19:00', 'Schrauber-Abend', 'Domat/Ems')
      + knopf(48, 754, 'Selbst einladen', 'Gilt bis Mitternacht.'),
    );
  };

  SCREENS.T3B_absage = () => {
    const base = 342, top = 230;
    const alt = ridge([{ x: -30, y: base, k: 't' }, { x: 30, y: base - 2, k: 't' }, { x: 116, y: top, k: 'g' }, { x: 176, y: base, k: 't' }]);
    const neu = ridge([{ x: 176, y: base, k: 't' }, { x: 196, y: base - 2, k: 't' }, { x: 296, y: top, k: 'g' }, { x: 356, y: base, k: 't' }, { x: 430, y: base, k: 't' }]);
    return phone(
      caps(24, 80, 'VON LADINA · FR 17:20', { fill: INK3 })
      + stroke(alt, { w: 5, profile: 'gleich', taper: [false, false], fill: INK, opacity: 0.22 })
      + stroke(neu, { w: 10, profile: byHeight(base, top), taper: [false, false], fill: INK })
      + crowd(neu, [[262, 'LD']], 11, INK, WHITE) + ghost(232, yAt(neu, 232) - 17, 11, '')
      + caps(116, 208, 'SA 5. DEZ', { anchor: 'middle', fill: INK3 }) + `<path d="M82 204H150" stroke="${INK3}" stroke-width="1.4"/>`
      + caps(296, 208, 'SA 12. DEZ', { anchor: 'middle' })
      + txt(24, 440, 'Samstag\nfällt aus.', { size: 54, weight: 800, ls: -2.2, lh: 54 })
      + txt(24, 534, '«Zu viel Neuschnee. Das lassen wir.»', { size: 15, fill: INK2 })
      + txt(24, 592, 'Neu: Sa 12. Dez, 06:42', { size: 19, weight: 700, ls: -0.3 })
      + txt(24, 618, 'Dein Platz bleibt bis Sonntag frei.', { size: 14, fill: INK2 })
      + cta(48, 714, 'Ich komm am 12. mit')
      + wahl(48, 778, 'Diesmal nicht'),
    );
  };
})();
