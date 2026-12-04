// Bilder der App. Jede Zahl kommt aus a-mass.js (MASS), jeder Baustein aus AB.
// Probe für jeden Bildschirm: siehe Heft «Gestaltungsprinzipien», Seite «Die Probe».
(() => {
  const { M, SOFT, DUNKEL, PAPIER, KRAFT, t, rubrik, hand, zieh, strecke, haar, schnitt, flaeche, rahmen, bild, kopfbild, ring, tel, heim, ikon, leiste,
    schleier, dach, hauch, decke, mensch, knopf, linie, zug, FOTOS, spur, spalte, autor, weg } = AB;
  const R = M.rand, RE = M.B - M.rand, BR = RE - R;
  const SKI = [[1618, 1380], ...GELAENDE.dreibuendenstein.filter(([x]) => x > 1618)];
  // Drei Kacheln nebeneinander: Rand, Lücke 8, Rand.
  const K3 = (BR - 2 * 8) / 3, k3x = (i) => R + i * (K3 + 8);
  let u = 0;
  const hz = (x) => hash(String(x));
  /** Die Lupe auf der Startseite: oben rechts, auf der Höhe der Rubrik, rechte Kante auf dem Rand. */
  const lupe = (o = {}) => ikon('lupe', RE - M.zeichen.mittel / 2, M.rubrikY, M.zeichen.mittel, { c: WHITE, rand: true, ...o });
  const LEDER = '#8F5B34', LEDER_TIEF = '#3A2110', MESSING = '#C8A866', MESSING_TIEF = '#7E622C', SCHNITT = '#EFE6D4';

  // ====================== 1 · Reel: ein Foto ======================
  SCREENS.AB_reel = (o = {}) => tel(img(o.foto ?? 'r13-2', 0, 0, 390, 844) + hauch(0, 110, 0.36, 0) + schleier(596, 672)
    + (o.lupe === false ? '' : lupe())
    + spalte(o) + t(R, M.satzY, o.satz ?? 'Um sieben los, um zehn Kaffee oben.', 'text', { fill: WHITE }) + autor(o.autor) + (o.weg ?? weg(o.punkte ?? 4, o.akt ?? 1))
    + (o.leiste ?? leiste(0, true)) + (o.ueber ?? ''), { bg: NIGHT });

  // ====================== 2 · Reel: am Schluss die Strecke ======================
  SCREENS.AB_strecke = () => {
    const s = spur(40, 184, 256, 400, { amp: 1.1, schritt: 5 });
    const pins = FOTOS.map(([f, i], k) => { const [x, y] = s.P[i], dx = k === 1 ? -36 : 32;
      return strecke(x, y, x + dx * 0.62, y - 14, { w: 1.3, c: WHITE, opacity: 0.75 }) + dot(x, y, 3.7, WHITE, 'pn' + k)
        + bild(f, x + dx - 20, y - 38, 40, 40, { r: 20, amp: 0.6, ecke: 0.6 }) + ring(x + dx, y - 18, 20, { w: 2, c: WHITE, seed: 'pr' + k }); }).join('');
    const [sx, sy] = s.P[0];
    const zahl = (x, a, b) => t(x, 116, a, 'kopf', { fill: WHITE }) + t(x, 136, b, 'klein', { fill: WHITE });
    return tel(`<defs><filter id="abBlur"><feGaussianBlur stdDeviation="18"/></filter></defs><g filter="url(#abBlur)" opacity=".55">${img('r13-3', -40, -40, 470, 924)}</g>` + decke(0, 0, 390, 844)
      + rubrik('DIE STRECKE', { fill: WHITE }) + lupe({ rand: false })
      + zahl(R, '11,4 km', 'Strecke') + zahl(R + BR / 3, '860 m', 'hinauf') + zahl(R + 2 * BR / 3, '4 h 10', 'unterwegs')
      + zieh(s.d, { w: M.strich.linie, c: WHITE, wackel: 0.4 }) + ring(sx, sy, 6, { w: 2.4, c: WHITE, fill: NIGHT, seed: 'start' }) + pins
      + t(R, M.satzY - 18, 'Aus deiner Uhr.', 'klein', { fill: WHITE }) + t(R, M.satzY, 'Anfang und Ende schneidest du selbst.', 'klein', { fill: WHITE })
      + spalte({ rand: false }) + autor() + weg(4, 3) + leiste(0, true), { bg: NIGHT });
  };

  // ====================== 3 · Kommentare mit GIF ======================
  SCREENS.AB_kommentare = () => {
    const zeile = (y, ini, name, zeit, text) => mensch(R + 16, y, ini, { r: 16, fill: INK, ink: WHITE })
      + t(72, y - 4, name, 'klein', { stark: true }) + t(RE, y - 4, zeit, 'klein', { fill: INK3, anchor: 'end' })
      + (text ? t(72, y + 16, text, 'text', { fill: INK2 }) : '');
    return tel(img('r13-2', 0, 0, 390, 844) + `<rect width="390" height="844" fill="rgba(8,16,26,.38)"/>`
      + flaeche(-4, 328, 398, 560, '#fff', { r: M.radius.blatt, amp: 1, ecke: 0.6 }) + strecke(177, 342, 213, 342, { w: 4, c: HAIR, wackel: 0.2 })
      + t(195, 382, 'Kommentare', 'titel', { anchor: 'middle' })
      + zeile(424, 'NC', 'Nina C.', '2 Std', 'Die Kehren unter dem Fels. So schön.')
      + zeile(480, 'LB', 'Luca B.', '1 Std', '')
      + bild('r09', 72, 490, 168, 108) + flaeche(80, 570, 34, 20, '#fff', { r: 10, amp: 0.3, ecke: 0.4, opacity: 0.94 }) + t(97, 584, 'GIF', 'rubrik', { anchor: 'middle', ls: 0.4 })
      + zeile(630, 'LD', 'Ladina D.', '40 Min', 'Nächstes Mal komm ich mit.')
      + zeile(686, 'AC', 'Andri C.', '12 Min', 'Sa 5. Dez, Skitour. Zwei Plätze frei.') + t(72, 725, 'Treffen ansehen', 'klein', { stark: true }) + ikon('weiter', 180, 720.5, 12, { w: 1.8 })
      + haar(0, 738, 390)
      + flaeche(R, M.hauptOhneY - 24, 290, 48, SOFT, { r: 24, amp: 0.5 }) + t(R + 20, M.hauptOhneY + 5, 'Schreib etwas …', 'text', { fill: INK3 })
      + rahmen(258, M.hauptOhneY - 12, 44, 24, { r: 12, amp: 0.3, ecke: 0.4 }) + t(280, M.hauptOhneY + 4, 'GIF', 'rubrik', { anchor: 'middle', ls: 0.4 })
      + dot(RE - 20, M.hauptOhneY, 20, INK, 'senden') + ikon('hoch', RE - 20, M.hauptOhneY, 18, { c: WHITE, w: 2.4 })
      + heim(), { bg: NIGHT });
  };

  // ====================== 4, 5 · Treffen ======================
  function treffen(o) {
    const base = 500, d = linie(o.form, o.x0 ?? 24, o.x1 ?? 366, base, o.hh ?? 210);
    return tel(kopfbild(o.foto, 556, dach() + hauch(396, 560, 0, 0.3))
      + rubrik(o.gruppe, { fill: WHITE })
      + zug(d) + o.leute.map((ini, i) => mensch(o.xs[i], yAt(d, o.xs[i]) - 15, ini)).join('')
      + t(R, 592, o.titel, 'titel')
      + t(R, 628, o.zeit, 'zahl')
      + t(R, 654, o.ort, 'text', { stark: true }) + t(R, 674, o.angabe, 'klein', { fill: INK3 })
      + dot(R + 16, M.hauptY, 16, RED, 'ab' + o.titel) + t(R + 48, M.hauptY - 3, 'Ich komm mit', 'titel') + t(R + 48, M.hauptY + 15, o.frei, 'klein', { fill: INK3 })
      + ikon('merken', RE - 12, M.hauptY, 24)
      + leiste(1));
  }
  SCREENS.AB_ski = () => treffen({ form: SKI, hh: 220, foto: 'r02', gruppe: 'SCHNEE · FRÜHSCHICHT', titel: 'Skitour Dreibündenstein', leute: ['LD', 'NC', 'LB', 'AC'], xs: [70, 96, 122, 148], zeit: 'Sa 5. Dez · 06:42', ort: 'Talstation Brambrüesch', angabe: '4 Stunden · 780 Höhenmeter · Bus 06:18', frei: 'Noch 2 Plätze' });
  SCREENS.AB_ton = () => treffen({ form: 'd', hh: 170, x0: 96, x1: 294, foto: 'r12-poster', gruppe: 'HANDWERK · OFFENE WERKSTATT', titel: 'Töpfern am Abend', leute: ['MT', 'SC', 'NC'], xs: [148, 170, 192], zeit: 'Mi 9. Dez · 19:00', ort: 'Werkstatt, Thusis', angabe: '2 Stunden · ohne Vorkenntnis · 8 Franken', frei: 'Noch 3 Plätze' });

  // ====================== 6 · Deine Woche ======================
  SCREENS.AB_woche = () => {
    const d = linie(SKI, 150, 366, 306, 120);
    const tage = [['DO', '2'], ['FR', '3'], ['SA', '1'], ['SO', '–'], ['MO', '1'], ['DI', '2'], ['MI', '–']];
    const reihe = (y, foto, zeit, titel, ort, leute) => bild(foto, R, y - 28, 56, 56)
      + t(96, y - 3, zeit, 'titel') + t(152, y - 3, titel, 'text', { stark: true }) + t(152, y + 16, ort, 'klein', { fill: INK3 })
      + leute.map((ini, i) => mensch(RE - 8 - (leute.length - 1 - i) * 14, y - 8, ini, { r: 8, fill: INK, ink: WHITE })).join('');
    return tel(kopfbild('r02', 336, dach({ voll: 142, aus: 236 }) + hauch(284, 340, 0, 0.25))
      + rubrik('DEIN NÄCHSTES', { fill: WHITE }) + t(R, 112, 'Sa 06:42', 'zahl', { fill: WHITE })
      + t(R, 134, 'Skitour Dreibündenstein · übermorgen', 'klein', { fill: WHITE })
      + zug(d) + ['LD', 'NC', 'LB'].map((ini, i) => mensch(172 + i * 24, yAt(d, 172 + i * 24) - 13, ini, { r: 9 })).join('') + dot(250, yAt(d, 250) - 13, 9, RED, 'wo')
      + t(R, 376, 'OFFEN IN DEINER GEGEND', 'rubrik', { fill: INK3 }) + ikon('lupe', RE - 12, 372, 24)
      + tage.map(([tag, z], i) => { const x = R + (i + 0.5) * BR / 7, a = i === 1;
        return t(x, 410, tag, 'rubrik', { anchor: 'middle', fill: a ? INK : INK3 }) + t(x, 429, z, 'klein', { anchor: 'middle', stark: a, fill: a ? INK : INK3 }) + (a ? strecke(x - 10, 438, x + 10, 438, { w: 2.4, wackel: 0.2 }) : ''); }).join('')
      + haar(R, 448, RE)
      + reihe(492, 'r06-poster', '18:00', 'Velo-Werkstatt', 'Domat/Ems · 4 frei', ['FB']) + haar(96, 532, RE)
      + reihe(572, 'r08', '19:30', 'Spielabend', 'Bei Mirjam, Chur · 3 frei', ['AC', 'MR']) + haar(96, 612, RE)
      + reihe(652, 'r09', '20:15', 'Mondscheinlauf', 'Rossboden, Chur · 6 frei', ['NC', 'MT', 'GD'])
      + knopf(M.hauptY, 'Selbst einladen', 'Ein Satz genügt.', { zeichen: 'plus' })
      + leiste(1));
  };

  // ====================== 7 · Einladen in eigenen Worten ======================
  SCREENS.AB_einladen = () => {
    const satz = 'Samstag früh Skitour auf den Dreibünden-\nstein. Wir treffen uns 6:42 bei der Tal-\nstation Brambrüesch, zurück gegen Mittag.';
    const z = (y, a, b) => t(R, y + 5, a, 'klein', { fill: INK3 }) + t(88, y + 5, b, 'text', { stark: true }) + ikon('haken', RE - 9, y, 18) + haar(R, y + 28, RE);
    const fotos = [['r02', 'Januar · Nina C.'], ['r13-1', 'Juli · Luca B.'], ['r13-3', 'Juli · Andri C.']];
    return tel(rubrik('EINLADEN', { fill: INK3 }) + t(RE, M.rubrikY + 2, 'Abbrechen', 'text', { stark: true, anchor: 'end' })
      + flaeche(R, 88, BR, 112, SOFT) + t(R + 16, 116, satz, 'text')
      + ikon('mikro', RE - 22, 181, 18)
      + t(R, 232, 'DARAUS GEMACHT · STIMMT ES?', 'rubrik', { fill: INK3 })
      + z(264, 'Was', 'Skitour Dreibündenstein') + z(320, 'Wann', 'Sa 5. Dez, 06:42 bis etwa 12') + z(376, 'Wo', 'Talstation Brambrüesch, Chur')
      + t(R, 438, 'Wie viele können mit?', 'titel') + t(R, 457, 'Das fehlt noch, sonst nichts.', 'klein', { fill: INK3 })
      + ring(RE - 10, 442, 9)
      + t(R, 500, 'FOTOS VOM ORT', 'rubrik', { fill: INK3 })
      + fotos.map(([f, l], i) => bild(f, k3x(i), 512, K3, 128) + t(k3x(i), 660, l, 'klein', { fill: INK3 })).join('')
      + rahmen(R + 1.2, 513.2, K3 - 2.4, 125.6, { r: 11, w: M.strich.zeichen, seed: `s${k3x(0)},512,${K3},128` })
      + t(R, 694, 'Foto vom Ort, nicht von diesem Treffen.', 'klein', { stark: true }) + t(R, 712, 'Mit Namen, und nur, wenn es erlaubt wurde.', 'klein', { fill: INK3 })
      + knopf(M.hauptOhneY, 'Weiter', 'Als Nächstes: der Treffpunkt im Foto.') + heim());
  };

  // ====================== 8 · Hinkommen ======================
  SCREENS.AB_hinkommen = () => {
    const X = R + 12;
    const halt = (y, zeit, a, b) => ring(X, y, 5, { fill: '#fff', seed: 'h' + y }) + t(60, y + 5, zeit, 'text', { stark: true })
      + t(116, y + 5, a, 'text', { stark: true }) + (b ? t(116, y + 24, b, 'klein', { fill: INK3 }) : '');
    return tel(kopfbild('r02', 176, decke(0, 0, 390, 190))
      + rubrik('SA 5. DEZ · HINKOMMEN', { fill: WHITE }) + t(R, 150, 'Skitour Dreibündenstein', 'titel', { fill: WHITE })
      + t(R, 242, '05:46', 'zahl') + t(116, 225, 'los', 'titel') + t(116, 243, 'ab Domat/Ems, Crusch', 'klein', { fill: INK3 })
      + strecke(X, 292, X, 512, { w: M.strich.zeichen, wackel: 0.7, spitz: [false, false] })
      + dot(X, 292, 7, RED, 'hk') + t(60, 297, '05:46', 'text', { stark: true }) + t(116, 297, 'zu Fuss, 10 Minuten', 'text', { stark: true })
      + halt(364, '05:56', 'Bus 10', 'ab Domat/Ems, Unterdorf') + halt(438, '06:07', 'an Brambrüeschbahn', '35 Minuten Zeit')
      + halt(512, '06:42', 'Talstation', 'mit Ladina und Nina') + mensch(RE - 30, 508, 'LD', { r: 8, fill: INK, ink: WHITE }) + mensch(RE - 8, 508, 'NC', { r: 8, fill: INK, ink: WHITE })
      + haar(R, 566, RE)
      + t(R, 594, 'Dein Einstieg', 'klein', { fill: INK3 }) + t(R, 614, 'Domat/Ems, Crusch', 'text', { stark: true }) + t(RE, 614, 'Ändern', 'text', { stark: true, anchor: 'end' })
      + t(R, 633, 'Nur die App kennt ihn.', 'klein', { fill: INK3 })
      + haar(R, 654, RE)
      + t(R, 682, 'Billett', 'klein', { fill: INK3 }) + t(R, 702, 'Im Fahrplan der SBB öffnen', 'text', { stark: true }) + ikon('hinaus', RE - 9, 697, 18)
      + leiste(1));
  };

  // ====================== 9 · Danach ======================
  SCREENS.AB_danach = () => {
    const d = linie('g', 70, 320, 484, 150);
    return tel(kopfbild('r13-1', 540, dach() + hauch(390, 544, 0, 0.3))
      + rubrik('ZURÜCK VON DER HÜTTE', { fill: WHITE })
      + zug(d) + [['LD', 122], ['NC', 148], ['LB', 174], ['AC', 228]].map(([ini, x]) => mensch(x, yAt(d, x) - 15, ini)).join('') + dot(254, yAt(d, 254) - 15, 10, RED, 'dn')
      + t(R, 588, 'Wie war’s?', 'kopf')
      + bild('r13-3', R, 608, 56, 56) + t(96, 632, 'Kaffee um zehn, Nebel im Abstieg.', 'text', { stark: true })
      + t(96, 651, 'Kommt in dein Notizbuch.', 'klein', { fill: INK3 })
      + knopf(M.hauptOhneY - M.tipp, 'Gern wieder', 'Die vier sehen es mit deinem Namen.')
      + ring(R + 16, M.hauptOhneY, 14.8) + t(R + 48, M.hauptOhneY + 6, 'Nichts sagen', 'titel', { weight: M.gewicht.normal })
      + heim());
  };

  // ====================== 10, 11 · Profil ======================
  /** Die Bergkette fein über dem Foto: jedes Treffen ein Gipfel, ein Tal sinkt unter die Linie. */
  function kette(base, o = {}) {
    const r = rng(o.seed ?? 3), nn = o.n ?? 8, sp = 362 / nn, P = [[-10, base]]; let x = 14;
    for (let i = 0; i < nn; i++) {
      const tal = (o.taeler || []).includes(i), h = tal ? -16 : 14 + r() * 34, gx = x + sp * (0.38 + r() * 0.24);
      if (tal) P.push([x + sp * 0.18, base], [gx - 5, base + 13], [gx + 6, base + 16], [x + sp * 0.86, base]);
      else P.push([x + sp * 0.06, base - r() * 3], [gx - sp * 0.16, base - h * (0.55 + r() * 0.2)], [gx - sp * 0.1, base - h * 0.62], [gx, base - h], [gx + sp * 0.14, base - h * (0.5 + r() * 0.2)], [gx + sp * 0.22, base - h * 0.56]);
      x += sp;
    }
    P.push([400, base]);
    const d = 'M' + P.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
    const lichter = Array.from({ length: o.lichter ?? 0 }, (_, i) => `<path d="${blob(10 + r() * 370, base + 9 + r() * 16, 0.9 + r() * 0.8, 'li' + i)}" fill="#fff" opacity="${(0.5 + r() * 0.45).toFixed(2)}"/>`).join('');
    return zieh(d, { w: M.strich.zeichen, c: WHITE, wackel: 0.3, schritt: 1.5, glatt: 1 }) + lichter;
  }
  SCREENS.AB_profil = () => tel(kopfbild('p03', 430, hauch(0, 120, 0.4, 0) + hauch(300, 434, 0, 0.55) + kette(392, { seed: 5, lichter: 34 }))
    + t(R, 472, 'Ladina D.', 'kopf') + t(R, 496, 'Chur · leitet die Frühschicht · rund 800 folgen', 'klein', { fill: INK3 })
    + rahmen(RE - 76, 446, 76, 32, { r: 16, amp: 0.4, ecke: 0.5 }) + t(RE - 38, 467, 'Folgen', 'klein', { stark: true, anchor: 'middle' })
    + t(R, 534, 'NÄCHSTES OFFENES TREFFEN', 'rubrik', { fill: INK3 })
    + bild('r02', R, 546, BR, 84, { ueber: decke(R - 4, 542, BR + 8, 92) })
    + t(R + 16, 586, 'Sa 5. Dez · 06:42', 'titel', { fill: WHITE }) + t(R + 16, 606, 'Skitour Dreibündenstein', 'klein', { fill: WHITE })
    + dot(R + 12, 658, 12, RED, 'pf') + t(R + 36, 664, 'Ich komm mit', 'titel') + t(RE, 663, '2 von 6 frei', 'klein', { fill: INK3, anchor: 'end' })
    + t(R, 702, 'REELS', 'rubrik', { fill: INK3 })
    + ['r13-1', 'r13-2', 'r17'].map((f, i) => bild(f, k3x(i), 714, K3, 96)).join('')
    + leiste(0));

  SCREENS.AB_ich = () => {
    const tiles = [['r10', 0], ['r13-2', 0], ['r06-poster', 0], ['r17', 1], ['r14', 0], ['p02', 0]], mitte = (R + RE) / 2;
    return tel(kopfbild('r02', 420, hauch(0, 120, 0.4, 0) + hauch(290, 424, 0, 0.55) + kette(386, { seed: 7, taeler: [5], lichter: 30 }))
      + t(R, 462, 'Ladina D.', 'kopf') + t(R, 482, 'Das Tal siehst nur du.', 'klein', { fill: INK3 })
      + t(RE, 462, 'Bearbeiten', 'text', { stark: true, anchor: 'end' })
      + t((R + mitte) / 2, 524, 'Notizbuch', 'text', { fill: INK3, anchor: 'middle' }) + t((mitte + RE) / 2, 524, 'Gemerkt', 'text', { stark: true, anchor: 'middle' })
      + haar(R, 538, RE) + strecke(mitte, 538, RE, 538, { w: 2.4, wackel: 0.4 })
      + tiles.map(([f, tr], i) => { const x = k3x(i % 3), y = 552 + Math.floor(i / 3) * 124;
        return bild(f, x, y, K3, 116, { ueber: decke(x - 4, y - 4, K3 + 8, 124, tr ? M.schleier + 0.02 : 0) + hauch(y - 4, y + 44, tr ? 0 : 0.42, 0) })
          + (tr ? ikon('berg', x + 21, y + 22, 18, { c: WHITE }) + t(x + 12, y + 54, 'Sa 20. Dez', 'klein', { stark: true, fill: WHITE }) : '')
          + ikon('merken', x + K3 - 17, y + 19, 18, { c: WHITE, voll: true, rand: true }); }).join('')
      + leiste(2));
  };

  // ====================== 12 · Notizbuch: ein Blatt je Treffen, einkleben und schreiben ======================
  /** Klebestreifen: Papierband, an den Enden gerissen. */
  function band(cx, cy, w, h, rot, seed) {
    const r = rng(hash('bd' + seed)), z = (x, y0, y1, dir) => { let s = ''; const k = 5; for (let i = 0; i <= k; i++) s += `L${f1(x + (i % 2 ? dir * (0.8 + r() * 1.4) : 0))} ${f1(y0 + (y1 - y0) * i / k)}`; return s; };
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
    return `<path transform="rotate(${rot} ${cx} ${cy})" d="M${x0} ${y0}L${x1} ${f1(y0 + (r() - 0.5))}${z(x1, y0, y1, 1)}L${x0} ${f1(y1 + (r() - 0.5))}${z(x0, y1, y0, -1)}Z" fill="${KRAFT}" opacity=".62"/>`;
  }
  /** Eingeklebtes Foto: Abzug mit weissem Rand, leicht schief, wirft einen flachen Schatten aufs Papier. */
  function kleb(name, x, y, w, h, rot, extra = '') {
    const b = 5;
    return `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})">` + flaeche(x - b + 1.5, y - b + 2.5, w + 2 * b, h + 2 * b, DUNKEL, { r: 2, amp: 0.5, opacity: 0.16, seed: 'sh' + name })
      + flaeche(x - b, y - b, w + 2 * b, h + 2 * b, '#FDFBF6', { r: 2, amp: 0.5, ecke: 0.7, seed: 'pp' + name }) + bild(name, x, y, w, h, { r: 1, amp: 0.4, ecke: 0.5 }) + extra + `</g>`;
  }
  /** Der rote Stempel: du warst dabei. Zwei Ringe von Hand, Tinte nicht überall gleich satt. */
  function stempel(cx, cy, r, rot, wort, datum) {
    const rr = rng(hash('st' + wort)), striche = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283 + rr() * 0.06, r0 = r - 6.6 + rr() * 0.8, r1 = r - 3 - rr() * 0.6;
      return strecke(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, { w: 1.1, c: RED, wackel: 0, spitz: [false, false] }); }).join('');
    const luecken = Array.from({ length: 9 }, (_, i) => dot(cx + (rr() - 0.5) * r * 1.9, cy + (rr() - 0.5) * r * 1.9, 0.8 + rr() * 1.5, PAPIER, 'lk' + i)).join('');
    return `<g transform="rotate(${rot} ${cx} ${cy})" opacity=".9">` + ring(cx, cy, r, { w: 2.2, c: RED, seed: 'st1' }) + ring(cx, cy, r - 8.5, { w: 1.1, c: RED, seed: 'st2' }) + striche
      + t(cx, cy + 1, wort, 'klein', { fill: RED, anchor: 'middle', weight: 650, ls: 1.6 }) + t(cx, cy + 15, datum, 'rubrik', { fill: RED, anchor: 'middle', ls: 0.8 }) + luecken + `</g>`;
  }
  /** Papiergrund über w mal h: Korn wie Büttenpapier, nach unten eine Spur dunkler. */
  function papier(w, h, o = {}) {
    const id = 'nk' + ++u;
    return `<defs><filter id="${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${o.seed ?? 7}"/><feColorMatrix values="0 0 0 0 0.35  0 0 0 0 0.27  0 0 0 0 0.16  0 0 0 0.13 0"/></filter>
<filter id="${id}f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.06 0.22" numOctaves="2" seed="${(o.seed ?? 7) + 2}"/><feColorMatrix values="0 0 0 0 0.42  0 0 0 0 0.32  0 0 0 0 0.2  0 0 0 0.5 -0.2"/></filter>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3c2c14" stop-opacity="0"/><stop offset="1" stop-color="#3c2c14" stop-opacity=".05"/></linearGradient></defs>`
      + `<rect width="${w}" height="${h}" filter="url(#${id})"/><rect width="${w}" height="${h}" filter="url(#${id}f)" opacity=".14"/><rect width="${w}" height="${h}" fill="url(#${id}g)"/>`;
  }
  /** Links der Rücken: ein schmaler Streifen Leder, daneben der Falz. Dorthin ist der Deckel geklappt, von dort kommt er zurück. */
  function ruecken(h) {
    const id = 'rk' + ++u;
    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3c2c14" stop-opacity=".3"/><stop offset=".35" stop-color="#3c2c14" stop-opacity=".1"/><stop offset="1" stop-color="#3c2c14" stop-opacity="0"/></linearGradient></defs>`
      + `<rect x="5" width="20" height="${h}" fill="url(#${id})"/>` + leder(`M-6 -6H5.5V${h + 6}H-6Z`, { korn: 0.5 })
      + [3, 1].map((x, i) => `<rect x="${390 - x - 0.6}" y="0" width="0.9" height="${h}" fill="#BFB199" opacity="${0.7 - i * 0.25}"/>`).join('');
  }
  SCREENS.AB_notiz = (o = {}) => {
    const d = linie('g', 52, 300, 596, 92), xs = [150, 166, 182, 198];
    const zettel = `<g transform="rotate(5 302 652)">` + flaeche(256.5, 618.5, 94, 70, DUNKEL, { r: 1, opacity: 0.14, seed: 'zs' }) + flaeche(255, 616, 94, 70, '#FBF8F1', { r: 1, amp: 0.7, ecke: 1.2, seed: 'zt' })
      + t(266, 636, '2 KAFFEE', 'rubrik', { fill: INK2, ls: 0.6 }) + t(266, 652, '1 NUSSGIPFEL', 'rubrik', { fill: INK2, ls: 0.6 }) + strecke(266, 660, 338, 660, { w: 0.9, c: INK3, wackel: 0.3 }) + t(266, 676, 'CHF 13.50', 'rubrik', { fill: INK, ls: 0.6 }) + `</g>` + band(300, 616, 44, 15, -4, 'z');
    const werkzeug = (x, name, wort) => ikon(name, x, M.hauptOhneY, 24) + t(x, M.hauptOhneY + 29, wort, 'klein', { anchor: 'middle' });
    const inhalt = '' + rubrik('NOTIZBUCH · NUR DU', { fill: INK2 }) + t(RE, M.rubrikY + 2, 'Fertig', 'text', { stark: true, anchor: 'end' })
      + hand(R + 2, 128, 'Zur Hütte', { size: 40, rot: -2 }) + hand(R + 4, 156, 'Sa 18. Juli, mit Nina, Luca, Andri', { size: 19, rot: -1, fill: INK2 })
      + kleb('r13-1', 30, 184, 232, 166, -2.2) + band(58, 180, 46, 15, -24, 'a') + band(246, 176, 46, 15, 19, 'b')
      + stempel(322, 250, 40, 11, 'DABEI', '18. JULI')
      + kleb('r13-3', 232, 318, 128, 100, 3.6) + band(298, 314, 40, 14, 2, 'c')
      + hand(R + 2, 404, 'Um sieben los.', { size: 23, rot: -1 }) + hand(R + 2, 434, 'Kaffee um zehn,', { size: 23, rot: -0.6 }) + hand(R + 2, 464, 'Nebel im Abstieg.', { size: 23, rot: -1.2 })
      + zieh(d, { w: 2.4, c: INK, wackel: 0.5 }) + xs.map((x, i) => dot(x, yAt(d, x) - 6, 3.4, INK, 'nb' + i)).join('')
      + hand(206, yAt(d, 198) - 26, 'oben, 10:05', { size: 18, rot: -3, fill: INK2 }) + hand(R + 4, 632, 'wir vier', { size: 18, rot: -2, fill: INK2 })
      + zieh(`M${R + 60} 622C${R + 84} 606 106 ${f1(yAt(d, 150) + 24)} 144 ${f1(yAt(d, 150) + 4)}`, { w: 1.3, c: INK2, wackel: 0.4, spitz: [false, true] })
      + zettel
      + haar(R, 734, RE, '#C9BFAB')
      + werkzeug(R + 14, 'foto', 'Bild') + werkzeug(R + 78, 'wort', 'Wort') + werkzeug(R + 142, 'stift', 'Stift')
      + ring(RE - 10, M.hauptOhneY, 9) + t(RE - 30, M.hauptOhneY - 3, 'Der Runde zeigen', 'klein', { stark: true, anchor: 'end' }) + t(RE - 30, M.hauptOhneY + 15, 'Jetzt: nur du', 'klein', { fill: INK2, anchor: 'end' });
    if (o.nurInhalt) return inhalt;
    return tel(papier(390, 844) + ruecken(844) + inhalt + heim(), { bg: PAPIER });
  };
  // ====================== 13 · Das Lederbuch: aussen Leder, ein Band, etwas Messing. Innen Papier. ======================
  // Das Buch in voller Grösse: so breit wie die Fläche zwischen den Rändern, im Verhältnis eines Reise-Notizbuchs (110 auf 210 mm).
  const BUCH = { b: BR, h: Math.round(BR * M.buch.h / M.buch.b / 2) * 2 };
  /** Leder über dem Umriss d: Narbung aus Rauschen und Licht, wolkig, an den Kanten dunkler, oben links eine helle Kante. */
  function leder(d, o = {}) {
    const id = 'ld' + ++u, sd = o.seed ?? 11;
    return `<defs><filter id="${id}" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">
<feTurbulence type="fractalNoise" baseFrequency="${o.korn ?? 0.42}" numOctaves="3" seed="${sd}" result="n"/>
<feDiffuseLighting in="n" lighting-color="#fff" surfaceScale="${o.tiefe ?? 1.5}" diffuseConstant="1.08" result="l"><feDistantLight azimuth="235" elevation="60"/></feDiffuseLighting>
<feComposite in="l" in2="SourceAlpha" operator="in" result="lc"/><feBlend in="SourceGraphic" in2="lc" mode="multiply" result="b"/>
<feTurbulence type="fractalNoise" baseFrequency="0.011 0.017" numOctaves="2" seed="${sd + 3}" result="m"/>
<feColorMatrix in="m" values="0 0 0 0 0.14  0 0 0 0 0.07  0 0 0 0 0.02  0 0 0 ${o.wolke ?? 0.42} -0.19" result="mc"/><feComposite in="mc" in2="SourceAlpha" operator="in" result="mm"/>
<feMerge><feMergeNode in="b"/><feMergeNode in="mm"/></feMerge></filter>
<radialGradient id="${id}v" cx=".4" cy=".36" r=".9"><stop offset=".5" stop-color="${LEDER_TIEF}" stop-opacity="0"/><stop offset="1" stop-color="${LEDER_TIEF}" stop-opacity=".4"/></radialGradient>
<clipPath id="${id}c"><path d="${d}"/></clipPath><filter id="${id}w" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
<g filter="url(#${id})"><path d="${d}" fill="${o.farbe ?? LEDER}"/></g><path d="${d}" fill="url(#${id}v)"/>
<g clip-path="url(#${id}c)"><path d="${d}" fill="none" stroke="${LEDER_TIEF}" stroke-opacity=".55" stroke-width="7" filter="url(#${id}w)"/><path d="${d}" fill="none" stroke="#F0CFA4" stroke-opacity=".26" stroke-width="1.5" transform="translate(1 1)"/></g>`;
  }
  /** Blindprägung: das Zeichen ohne Farbe, nur eingedrückt. */
  function praeg(x, y, w, o = {}) {
    const B = window.BRAND.LOGO, s = w / B.width, p = [B.grat, B.begleiter, B.punkt].map((q) => `<path d="${q}"/>`).join('');
    return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${s.toFixed(4)})"><g fill="#FFE2BC" opacity=".3" transform="translate(${f1(1.2 / s)} ${f1(1.3 / s)})">${p}</g><g fill="${LEDER_TIEF}" opacity="${o.a ?? 0.6}">${p}</g></g>`;
  }
  /** Ein Stück Messing: Scheibe mit Loch, hängt an einem Ring. */
  function messing(cx, cy, r) {
    const id = 'ms' + ++u;
    return `<defs><radialGradient id="${id}" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="#F1DCA6"/><stop offset=".55" stop-color="${MESSING}"/><stop offset="1" stop-color="${MESSING_TIEF}"/></radialGradient></defs>`
      + `<path d="${blob(cx + 1.2, cy + 2, r, 'mss' + cx)}" fill="#1c1208" opacity=".3"/>` + ring(cx, cy - r - 2.5, 3.6, { w: 1.4, c: MESSING_TIEF, seed: 'msr' + cx })
      + `<path d="${blob(cx, cy, r, 'ms' + cx)}" fill="url(#${id})"/>` + dot(cx, cy - r * 0.52, r * 0.2, LEDER_TIEF, 'msl' + cx);
  }
  /** Das geschlossene Buch in voller Grösse, Ursprung oben links.
   *  o.band 0 bis 1: so weit ist das Band schon von der Kante gerutscht · o.dicke 1 bis 6: so viele Hefte schauen heraus · o.initialen: geprägt statt des Zeichens */
  function buch(o = {}) {
    const W = BUCH.b, H = BUCH.h, dk = o.dicke ?? 3, id = 'bu' + ++u, d = schnitt(0, 0, W, H, { r: 22, amp: 1.5, ecke: 1.8, schritt: 9, seed: 'buch' + (o.seed ?? '') });
    let s = `<defs><filter id="${id}" x="-20%" y="-10%" width="140%" height="125%"><feGaussianBlur stdDeviation="${o.weich ?? 9}"/></filter></defs>`
      + `<path d="${d}" transform="translate(5 ${12 + dk * 2})" fill="#1c1208" opacity=".3" filter="url(#${id})"/>`;
    // Der Buchblock: Jedes Heft schaut rechts und unten ein wenig heraus. Mehr Blätter, dickeres Buch.
    for (let i = dk; i >= 1; i--) s += `<path d="${schnitt(8, 10, W - 11 + i * 2.7, H - 17 + i * 2.3, { r: 12, amp: 0.7, seed: 'bl' + i })}" fill="${i % 2 ? SCHNITT : '#D6C9B0'}"/>`;
    // Lesezeichen: eine Schnur mit Messingperle, hängt unten heraus.
    const lx = W * 0.3;
    s += zieh(`M${lx} ${H - 6}C${lx + 5} ${H + 14} ${lx - 6} ${H + 26} ${lx + 2} ${H + 42}`, { w: 2.6, c: INK, wackel: 0.3 }) + `<path d="${blob(lx + 2.5, H + 46, 5, 'perle')}" fill="${MESSING}"/>`;
    s += leder(d, o);
    if (o.initialen) s += txt(W - 40, H - 44, o.initialen, { size: 46, weight: 650, fill: LEDER_TIEF, anchor: 'end', ls: 3, opacity: 0.62 });
    else if (o.praeg !== false) s += praeg(W - 42 - 62, H - 44 - 62 * 110 / 176, 62);
    if (o.spuren) s += o.spuren;
    if ((o.band ?? 0) < 1) s += buchBand(o.band ?? 0);
    return s;
  }
  /** Das Band: quer über die Mitte, greift um beide Kanten. Offen rutscht es nach rechts von der Kante. p 0 bis 1: so weit ist es gerutscht.
   *  Eigener Baustein, damit die App es beim Aufschlagen für sich bewegen kann. */
  function buchBand(p = 0) {
    const W = BUCH.b, H = BUCH.h, id = 'bb' + ++u;
    const by = H / 2, x0 = -4 + p * W * 0.9, x1 = W + 4 + p * 46, bd = schnitt(x0, by - 5.5, x1 - x0, 11, { r: 3, amp: 0.5, ecke: 0.6, seed: 'band' });
    return `<path d="${bd}" transform="translate(0 4)" fill="#1c1208" opacity=".34" filter="url(#${id})"/><defs><filter id="${id}" x="-5%" y="-200%" width="110%" height="500%"><feGaussianBlur stdDeviation="2.6"/></filter></defs>`
      + `<path d="${bd}" fill="${INK}"/>` + strecke(x0 + 5, by - 3.4, x1 - 5, by - 3.4, { w: 1, c: '#6F87A0', opacity: 0.5, wackel: 0.2 })
      + messing(x0 + (x1 - x0) * 0.74, by + 24, 11);
  }
  /** Das Buch an seinem Ort: x, y oben links, w breit. */
  const buchZu = (x, y, w, o = {}) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${(w / BUCH.b).toFixed(4)})${o.dreh ? ` rotate(${o.dreh})` : ''}">${buch(o)}</g>`;

  // «Ich», Reiter «Notizbuch»: Das Buch liegt rechts, der Hauptschritt bleibt links auf seiner Linie.
  SCREENS.AB_buch = (o = {}) => {
    const mitte = (R + RE) / 2, bw = 100, bh = bw * BUCH.h / BUCH.b;
    return tel(kopfbild('r02', 420, hauch(0, 120, 0.4, 0) + hauch(290, 424, 0, 0.55) + kette(386, { seed: 7, taeler: [5], lichter: 30 }))
      + t(R, 462, 'Ladina D.', 'kopf') + t(R, 482, 'Das Tal siehst nur du.', 'klein', { fill: INK3 })
      + t(RE, 462, 'Bearbeiten', 'text', { stark: true, anchor: 'end' })
      + t((R + mitte) / 2, 524, 'Notizbuch', 'text', { stark: true, anchor: 'middle' }) + t((mitte + RE) / 2, 524, 'Gemerkt', 'text', { fill: INK3, anchor: 'middle' })
      + haar(R, 538, RE) + strecke(R, 538, mitte, 538, { w: 2.4, wackel: 0.4 })
      + t(R, 574, 'ZULETZT', 'rubrik', { fill: INK3 }) + t(R, 600, 'Zur Hütte', 'titel') + t(R, 620, 'Sa 18. Juli · mit Nina, Luca, Andri', 'klein', { fill: INK3 })
      + knopf(M.hauptY, 'Aufschlagen', 'Nur du siehst hinein.')
      + buchZu(RE - bw, 552, bw, { dicke: 3, weich: 14, wolke: 0.26 })
      + leiste(2) + (o.ueber ?? ''));
  };

  // ====================== 14 · Startseite: Leute suchen ======================
  /** Vier Zeichen in der Leiste, fünf gleiche Lücken: nur für den Weg, der nicht empfohlen ist. */
  function leiste4() {
    const lk = (M.B - 4 * M.leiste.feld) / 5;
    return ['spiel', 'berg', 'lupe', 'kreis'].map((nm, i) => ikon(nm, lk + M.leiste.feld / 2 + i * (M.leiste.feld + lk), M.leiste.y, M.leiste.feld, { c: i === 0 ? WHITE : '#C9CED3', w: i === 0 ? M.strich.laut : M.strich.leise })).join('') + heim(WHITE);
  }
  /** Das Blatt zur Suche: dieselbe Zeile wie unter dem Reel (Kreis, Name, was als Nächstes kommt), das Feld auf der Linie des Hauptschritts. */
  SCREENS.AB_suche = (o = {}) => {
    const zeile = (y, ini, name, sub) => mensch(R + 20, y, ini, { r: 20, fill: INK, ink: WHITE }) + t(R + 52, y - 4, name, 'titel') + t(R + 52, y + 15, sub, 'klein', { fill: INK3 });
    const leute = [['NC', 'Nina C.', 'Nächstes: Sa 5. Dez, Skitour'], ['LB', 'Luca B.', 'Zuletzt mit dir: Zur Hütte, 18. Juli'], ['AC', 'Andri C.', 'Nächstes: Sa 5. Dez, Skitour'], ['MT', 'Mirjam T.', 'Zuletzt mit dir: Spielabend, 3. Dez']];
    return tel(img('r13-2', 0, 0, 390, 844) + `<rect width="390" height="844" fill="rgba(8,16,26,.38)"/>`
      + flaeche(-4, 328, 398, 560, '#fff', { r: M.radius.blatt, amp: 1, ecke: 0.6 }) + strecke(177, 342, 213, 342, { w: 4, c: HAIR, wackel: 0.2 })
      + t(195, 382, 'Leute', 'titel', { anchor: 'middle' })
      + t(R, 420, 'AUS DEINEN RUNDEN', 'rubrik', { fill: INK3 })
      + leute.map(([ini, name, sub], i) => zeile(460 + i * 64, ini, name, sub) + (i < 3 ? haar(R + 52, 492 + i * 64, RE) : '')).join('')
      + t(R, 704, 'Gefunden wird, wer ein Reel zeigt', 'klein', { fill: INK3 }) + t(R, 722, 'oder mit dir draussen war.', 'klein', { fill: INK3 })
      + flaeche(R, M.hauptOhneY - 24, BR, 48, SOFT, { r: 24, amp: 0.5 }) + ikon('lupe', R + 26, M.hauptOhneY, 18, { c: INK2 }) + t(R + 46, M.hauptOhneY + 5, 'Name …', 'text', { fill: INK3 })
      + heim() + (o.ueber ?? ''), { bg: NIGHT });
  };

  // ====================== 15 · Video bearbeiten: Wort, Linie, Kreis ======================
  const V = M.vorlage;
  /** Mittellinie von Hand: Punkte entlang d, bis amp Punkt versetzt. Einmal gerechnet, damit jedes Bild einer Bewegung dieselbe Linie zeigt. */
  function handPunkte(d, seed, amp = 0.9) {
    const P = sample(d, 3), nz = smoothNoise(rng(hz(seed)), amp), k = P.length;
    return P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(k - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, off = nz(i / k); return [p[0] - dy / l * off, p[1] + dx / l * off]; });
  }
  const pfad = (P, teil = 1) => 'M' + P.slice(0, Math.max(2, Math.round(P.length * teil))).map((p) => f1(p[0]) + ' ' + f1(p[1])).join('L');
  /** Weisser Strich auf dem Video, mit dunklem Rand, damit er auch im Schnee steht. o.teil 0 bis 1: so weit ist er schon gezogen. */
  function vStrich(P, o = {}) {
    const teil = o.teil ?? 1; if (teil <= 0) return '';
    const d = pfad(P, teil), op = { wackel: 0, schritt: 2, glatt: 1, spitz: [false, teil >= 1], spitzLen: 9, seed: 7 }, w = o.w ?? V.strich;
    return (o.rand === false ? '' : zieh(d, { ...op, w: w + 2 * V.rand, c: DUNKEL, opacity: 0.42 })) + zieh(d, { ...op, w, c: o.c ?? WHITE });
  }
  /** Linie durch drei Punkte: Anfang, Biegung, Ende. */
  function vLinie(a, m, b, o = {}) {
    const c = [2 * m[0] - (a[0] + b[0]) / 2, 2 * m[1] - (a[1] + b[1]) / 2];
    return vStrich(handPunkte(`M${a[0]} ${a[1]}Q${f1(c[0])} ${f1(c[1])} ${b[0]} ${b[1]}`, o.seed ?? 'vl' + a + b, o.amp ?? 1), o);
  }
  /** Kreis von Hand: beginnt oben links, läuft im Uhrzeigersinn, das Ende greift über den Anfang. */
  function vKreis(cx, cy, r, o = {}) {
    const P = [], n = 30, a0 = -2.45, ganz = 6.283 + 0.55;
    for (let i = 0; i <= n; i++) { const q = i / n, a = a0 + ganz * q, rr = r * (0.965 + 0.085 * q + 0.03 * Math.sin(a * 2 + 0.6)); P.push([cx + Math.cos(a) * rr * (o.breit ?? 1), cy + Math.sin(a) * rr]); }
    return vStrich(handPunkte(AB.kurve(P, false), o.seed ?? 'vk' + cx + cy, o.amp ?? 0.7), o);
  }
  /** Wort auf dem Video: gesetzt, weiss, darunter ein weicher Schleier. o.teil 0 bis 1: so weit ist es schon eingeblendet. o.grund: Farbe des Schleiers (hell unter dunkler Schrift). */
  function vWort(x, y, s, o = {}) {
    const a = o.teil ?? 1; if (a <= 0) return '';
    const id = 'vw' + ++u, w = s.length * M.schrift[V.wort] * 0.54;
    return `<g opacity="${a}"><defs><filter id="${id}" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="9"/></filter></defs>`
      + `<rect x="${x - 16}" y="${y - 34}" width="${f1(w + 32)}" height="52" rx="16" fill="${o.grund ?? DUNKEL}" opacity="${V.schleier + 0.05}" filter="url(#${id})"/>` + t(x, y, s, V.wort, { fill: o.c ?? WHITE }) + `</g>`;
  }
  // Das Beispiel: die Hütte im Kreis, der Weg als Linie, ein Wort. Drei Teile sind das Mass für ein Bild.
  const BSP = { foto: 'r13-3', kreis: [240, 524, 80], breit: 1.6, linie: [[120, 340], [103, 418], [112, 490]], wort: [R, 644, 'Kaffee um zehn.'] };
  /** Nur Bild und Vorlagen, ohne Bedienteile. teile: wie weit Kreis, Linie und Wort schon da sind. */
  const schnittBild = (teile = [1, 1, 1], o = {}) => img(o.foto ?? BSP.foto, 0, 0, 390, 844)
    + vKreis(...BSP.kreis, { breit: BSP.breit, teil: teile[0], ...o.kreis }) + vLinie(...BSP.linie, { teil: teile[1], ...o.linie }) + vWort(...BSP.wort, { teil: teile[2], ...o.wortO });
  SCREENS.AB_schnitt = (o = {}) => {
    const zy = 720, jetzt = R + BR * 0.36, [kx, ky, kr] = BSP.kreis, gx = Math.cos(0.72) * kr * BSP.breit * 1.03, gy = Math.sin(0.72) * kr * 1.03;
    const werkzeug = (x, name, wort, an) => ikon(name, x, M.hauptOhneY, 24, { c: WHITE, rand: true, w: an ? M.strich.laut : M.strich.zeichen }) + t(x, M.hauptOhneY + 29, wort, 'klein', { anchor: 'middle', fill: WHITE, stark: an });
    return tel(schnittBild(o.teile, o) + dach() + schleier(620, 696)
      + rubrik('REEL · BILD 3 VON 4', { fill: WHITE }) + t(RE, M.rubrikY + 2, 'Fertig', 'text', { stark: true, anchor: 'end', fill: WHITE })
      + (o.griffe === false ? '' : dot(kx + gx, ky + gy, 9.5, DUNKEL, 'vg0') + dot(kx + gx, ky + gy, 7.5, WHITE, 'vg1')
        + `<g opacity=".78">` + dot(kx - gx, ky - gy, 12, DUNKEL, 'vg2') + `</g>` + ikon('zu', kx - gx, ky - gy, 12, { c: WHITE, w: 1.9 }))
      + strecke(R, zy, RE, zy, { w: 2, c: WHITE, opacity: 0.55, wackel: 0.3, spitz: [false, false] }) + strecke(R, zy, jetzt, zy, { w: V.strich, c: WHITE, wackel: 0.3, spitz: [false, false] })
      + ring(R + BR * 0.14, zy, 4, { w: 1.6, c: WHITE, fill: DUNKEL, seed: 'vz1' }) + dot(jetzt, zy, 7, WHITE, 'vz2')
      + t(R, zy - 12, '0:04', 'klein', { fill: WHITE, stark: true }) + t(RE, zy - 12, '0:11', 'klein', { fill: WHITE, anchor: 'end' })
      + werkzeug(R + 14, 'wort', 'Wort') + werkzeug(R + 78, 'linie', 'Linie') + werkzeug(R + 142, 'ring', 'Kreis', true)
      + t(RE, M.hauptOhneY - 3, 'Kreis ab 0:04', 'klein', { stark: true, anchor: 'end', fill: WHITE }) + t(RE, M.hauptOhneY + 15, 'bleibt bis zum Schluss', 'klein', { anchor: 'end', fill: WHITE })
      + heim(WHITE) + (o.ueber ?? ''), { bg: NIGHT });
  };
  Object.assign(AB, { LEDER, LEDER_TIEF, MESSING, SCHNITT, BUCH, leder, praeg, messing, buch, buchBand, buchZu, papier, ruecken, kette, kleb, stempel, band,
    lupe, leiste4, V, BSP, handPunkte, pfad, vStrich, vLinie, vKreis, vWort, schnittBild });
})();
