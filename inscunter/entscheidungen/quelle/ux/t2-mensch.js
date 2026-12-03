// Teil 2 · Der Mensch. Schaubilder und Skizzen.
// Schaubilder sind von Hand gezeichnete Erklärungen, keine Messkurven. Wo eine Form auf einer Studie beruht, steht das auf der Seite.
(() => {
  const nr = (x, y, k, o = {}) => `<circle cx="${x}" cy="${y}" r="${o.r ?? 11}" fill="${o.fill ?? '#fff'}" stroke="${INK}" stroke-width="1.1"/>` + txt(x, y + (o.r ?? 11) * 0.36, k, { size: (o.r ?? 11) * 1.05, weight: 650, anchor: 'middle', fill: o.ink ?? INK });
  const pfeil = (x, y, ang, s = 9, c = INK) => {
    const a = (ang * Math.PI) / 180; const p = (da) => `${f1(x - Math.cos(a + da) * s)} ${f1(y - Math.sin(a + da) * s)}`;
    return `<path d="${brush(`M${p(0.5)}L${f1(x)} ${f1(y)}L${p(-0.5)}`, { w: 2.6, profile: 'gleich', step: 1, smooth: 1, wobble: 0.15, taperLen: 3 })}" fill="${c}"/>`;
  };

  // ---------- Dopamin: drei Lagen nach Schultz u. a. 1997 ----------
  // Eine Spur der Zellaktivität über die Zeit. buckel: [[x, höhe]], höhe > 0 nach oben, < 0 Loch.
  const spur = (buckel, seed) => {
    const r = rng(seed); let d = '';
    for (let x = 14; x <= 306; x += 5) {
      let y = 118 + (r() - 0.5) * 5;
      buckel.forEach(([x0, h, s = 13]) => { y -= h * Math.exp(-(((x - x0) / s) ** 2)); });
      d += (d ? 'L' : 'M') + f1(x) + ' ' + f1(y);
    }
    return d;
  };
  const dopa = (buckel, seed, signal, belohnung, bleibtAus) => svg(320, 176,
    `<path d="M14 118H306" stroke="${HAIR}" stroke-width="1"/>`
    + txt(14, 136, 'Ruhe', { size: 9.5, fill: INK3 })
    + (signal ? `<path d="M96 34V150" stroke="${INK3}" stroke-width="1" stroke-dasharray="2 4"/>` + caps(96, 24, 'SIGNAL', { anchor: 'middle', fill: INK3, size: 9 }) : '')
    + `<path d="M216 34V150" stroke="${INK3}" stroke-width="1" stroke-dasharray="2 4"/>`
    + caps(216, 24, bleibtAus ? 'BLEIBT AUS' : 'BELOHNUNG', { anchor: 'middle', fill: bleibtAus ? INK3 : INK, size: 9 })
    + stroke(spur(buckel, seed), { w: 3.4, profile: 'gleich', wobble: 0.3, step: 1.5, smooth: 2, taper: [false, false], fill: INK })
    + txt(306, 166, 'Zeit', { size: 9.5, fill: INK3, anchor: 'end' }) + `<path d="M14 156H280" stroke="${HAIR}" stroke-width="1"/>` + pfeil(284, 156, 0, 6, INK3));
  SCREENS.T2_dopA = () => dopa([[224, 62]], 3, false, true, false);
  SCREENS.T2_dopB = () => dopa([[104, 62]], 5, true, true, false);
  SCREENS.T2_dopC = () => dopa([[104, 62], [226, -30, 11]], 8, true, true, true);

  // ---------- Schleife gegen Linie ----------
  SCREENS.T2_schleife = () => {
    // links: der Feed als Kreis ohne Ausgang
    const cx = 232, cy = 170, R = 104;
    const kreis = `M${cx} ${cy - R}C${cx + 62} ${cy - R - 2} ${cx + R + 4} ${cy - 56} ${cx + R} ${cy + 6}C${cx + R - 6} ${cy + 66} ${cx + 52} ${cy + R + 2} ${cx - 8} ${cy + R}C${cx - 66} ${cy + R - 6} ${cx - R - 2} ${cy + 50} ${cx - R} ${cy - 10}C${cx - R + 6} ${cy - 62} ${cx - 58} ${cy - R + 2} ${cx - 16} ${cy - R - 3}`;
    const st = (ang, k, s1, s2, anchor, dx, dy) => {
      const a = (ang * Math.PI) / 180; const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
      return nr(x, y, k) + txt(x + dx, y + dy, s1, { size: 12.5, weight: 650, anchor }) + txt(x + dx, y + dy + 15, s2, { size: 11, fill: INK3, anchor });
    };
    const links = stroke(kreis, { w: 7, profile: 'gleich', wobble: 0.8, taper: [true, false], seed: 4 })
      + pfeil(cx + 2, cy - R - 1, 4, 13)
      + st(-90, '1', 'Auslöser', 'Langeweile, eine Mitteilung', 'middle', 0, -34)
      + st(0, '2', 'Wischen', 'kostet nichts', 'start', 20, 0)
      + st(90, '3', 'Vielleicht etwas Gutes', 'man weiss es vorher nie', 'middle', 0, 30)
      + st(180, '4', 'Kurz gut', 'dann das Nächste', 'end', -20, 0)
      + txt(cx, cy - 2, 'kein Ende', { size: 15, weight: 700, anchor: 'middle' }) + txt(cx, cy + 16, 'ausser man reisst sich los', { size: 11, fill: INK3, anchor: 'middle' });
    // rechts: inscunter als Linie mit Gipfel und Schluss
    const base = 262;
    const d = ridge([{ x: 486, y: base, k: 't' }, { x: 540, y: base - 3, k: 't' }, { x: 784, y: 74, k: 'g' }, { x: 868, y: base, k: 't' }, { x: 952, y: base, k: 't' }]);
    const p = (x, k, s1, s2) => { const y = yAt(d, x); return nr(x, y - 26, k) + txt(x, base + 26, s1, { size: 12.5, weight: 650, anchor: 'middle' }) + txt(x, base + 41, s2, { size: 11, fill: INK3, anchor: 'middle' }); };
    const rechts = stroke(d, { w: 9, profile: byHeight(base, 74), taper: [true, true], seed: 9 })
      + dot(783, 50, 11, RED, 'gipfel')
      + p(512, '1', 'Ein Reel', 'macht Lust') + p(618, '2', '«Ich komm mit»', 'ein Tipp') + p(730, '3', 'Vorfreude', 'über Tage')
      + txt(783, 26, 'Draussen', { size: 12.5, weight: 650, anchor: 'middle' })
      + p(856, '4', 'Heimweg', 'müde, zufrieden') + nr(952, base, '5', { fill: INK, ink: '#fff' })
      + txt(952, base + 26, 'Schluss', { size: 12.5, weight: 650, anchor: 'middle' }) + txt(952, base + 41, 'für heute', { size: 11, fill: INK3, anchor: 'middle' });
    return svg(1000, 320, links + `<path d="M452 40V300" stroke="${HAIR}" stroke-width="1"/>` + rechts);
  };

  // ---------- Die Hürde vor der Tür ----------
  SCREENS.T2_huerde = () => {
    const b = 214;
    const keys = [{ x: 10, y: b, k: 't' }, { x: 70, y: b - 2, k: 't' }, { x: 150, y: b - 26, k: 'g' }, { x: 196, y: b, k: 't' }, { x: 240, y: b - 2, k: 't' },
      { x: 330, y: b - 84, k: 'g' }, { x: 384, y: b, k: 't' }, { x: 430, y: b - 2, k: 't' }, { x: 500, y: b - 36, k: 'g' }, { x: 544, y: b, k: 't' }, { x: 590, y: b - 2, k: 't' },
      { x: 690, y: b - 128, k: 'g' }, { x: 752, y: b, k: 't' }, { x: 790, y: b - 2, k: 't' }, { x: 850, y: b - 30, k: 'g' }, { x: 890, y: b, k: 't' }, { x: 990, y: b, k: 't' }];
    const d = ridge(keys);
    const l = (x, y, s1, s2) => txt(x, y, s1, { size: 12.5, weight: 650, anchor: 'middle' }) + txt(x, y + 15, s2, { size: 11, fill: INK3, anchor: 'middle' });
    return svg(1000, 300,
      stroke(d, { w: 8, profile: byHeight(b, b - 128), taper: [true, true], seed: 21 })
      + dot(40, b - 20, 11, RED, 'sofa') + dot(950, b - 20, 11, RED, 'da')
      + [[900, 'LD'], [922, 'NC']].map(([x, i]) => person(x, b - 17, 9.5, i, INK, '#fff')).join('')
      + caps(40, b + 30, 'SOFA', { anchor: 'middle', fill: INK3 }) + caps(940, b + 30, 'TREFFPUNKT', { anchor: 'middle', fill: INK3 })
      + l(150, b - 60, 'Sehen', 'ein Reel, eine Einladung') + l(330, b - 118, 'Zusagen', 'vor Fremden, zum ersten Mal')
      + l(500, b - 70, 'Bereit machen', 'was brauche ich?') + l(690, b - 162, 'Aufstehen und losgehen', 'der Wecker, das Wetter, der Zweifel')
      + l(850, b - 64, 'Ankommen', 'wo stehen sie?')
      + [150, 330, 500, 690, 850].map((x, i) => nr(x, b + 30, String(i + 1))).join(''));
  };

  // ---------- Die Gefühlskurve eines Treffens ----------
  SCREENS.T2_kurve = () => {
    const b = 214; // Ruhe
    const P = [[20, b], [120, b - 30], [170, b - 10], [226, b - 84], [272, b - 68], [440, b - 124], [502, b - 90], [612, b - 180], [746, b - 42], [812, b - 38], [868, b - 76], [926, b - 50], [980, b - 60]];
    let d = `M${P[0][0]} ${P[0][1]}`;
    for (let i = 1; i < P.length; i++) { const a = P[i - 1], c = P[i]; const mx = (a[0] + c[0]) / 2; d += `C${mx} ${a[1]} ${mx} ${c[1]} ${c[0]} ${c[1]}`; }
    const seg = [[20, 'EINLADUNG'], [196, 'ZUSAGE'], [262, 'GEMEINSAME STRECKE'], [560, 'GIPFEL'], [676, 'RÜCKWEG'], [770, 'BLEIBT']];
    const marks = [[120, b - 54, '1'], [226, b - 108, '2'], [440, b - 148, '3'], [502, b - 66, '4'], [574, b - 186, '5'], [782, b - 64, '6'], [868, b - 100, '7']];
    const app = [[20, 262, 1], [262, 560, 1], [560, 676, 0], [676, 770, 0.5], [770, 980, 0.5]];
    return svg(1000, 290,
      `<path d="M20 ${b}H980" stroke="${HAIR}" stroke-width="1"/>`
      + seg.map(([x], i) => (i ? `<path d="M${x} 16V${b + 64}" stroke="${HAIR}" stroke-width="1" stroke-dasharray="2 4"/>` : '')).join('')
      + seg.map(([x, t], i) => caps(i ? x + 8 : x, b + 24, t, { fill: INK3, size: 9 })).join('')
      + stroke(d, { w: 6.5, profile: 'gleich', wobble: 0.4, taper: [true, false], seed: 31, smooth: 3 })
      + dot(612, b - 202, 10, RED, 'oben')
      + marks.map(([x, y, k]) => nr(x, y, k)).join('')
      + app.map(([x0, x1, v]) => (v ? `<path d="M${x0 + (x0 > 20 ? 8 : 0)} ${b + 48}H${x1 - 8}" stroke="${INK}" stroke-width="${v === 1 ? 5 : 1.6}" stroke-linecap="round"/>` : txt((x0 + x1) / 2, b + 52, 'still', { size: 10.5, fill: INK3, anchor: 'middle' }))).join('')
      + txt(20, b + 68, 'Balken: wie viel die App in diesem Abschnitt von sich aus sagt.', { size: 9.5, fill: INK3 }));
  };

  // ---------- Was das Auge zuerst sieht (Annahme auf Grund der Studien, nicht gemessen) ----------
  SCREENS.T2_blick = () => {
    const m = (x, y, k, tx, ty) => `<path d="M${x} ${y}L${tx} ${ty}" stroke="${INK}" stroke-width="1"/>` + nr(x, y, k, { r: 15 });
    const marken = m(40, 384, '1', 31, 424) + m(104, 340, '2', 138, 392) + m(330, 566, '3', 252, 580) + m(302, 246, '4', 252, 296) + m(26, 692, '5', 40, 712);
    return SCREENS.A1().replace(/<rect x="141" y="12"/, `${marken}<rect x="141" y="12"`);
  };
  // ---------- Vertraut oder neu: die Linie mit einer sichtbaren Leiste ----------
  SCREENS.T2_neuB = () => {
    const d = ridge([{ x: -30, y: 452, k: 't' }, { x: 44, y: 448, k: 't' }, { x: 238, y: 188, k: 'g' }, { x: 336, y: 450, k: 't' }, { x: 396, y: 356, k: 'g' }, { x: 456, y: 450, k: 't' }]);
    const m1 = ridge([{ x: 44, y: 448, k: 't' }, { x: 238, y: 188, k: 'g' }, { x: 336, y: 450, k: 't' }]);
    const glyph = [
      (x, y, c) => `<path d="M${x - 6} ${y - 9}L${x + 9} ${y - 1}L${x - 6} ${y + 7}Z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
      (x, y, c) => stroke(ridge([{ x: x - 13, y: y + 5, k: 't' }, { x: x + 3, y: y - 9, k: 'g' }, { x: x + 13, y: y + 5, k: 't' }]), { w: 3, profile: 'gleich', wobble: 0.2, step: 1, smooth: 1, taperLen: 4, fill: c }),
      (x, y, c) => `<circle cx="${x}" cy="${y - 1}" r="7" fill="none" stroke="${c}" stroke-width="2"/>`,
    ];
    const leiste = ['Entdecken', 'Treffen', 'Ich'].map((w, i) => { const x = 75 + i * 120; const an = i === 1; return glyph[i](x, 786, an ? INK : INK3) + txt(x, 814, w, { size: 12.5, weight: an ? 700 : 500, fill: an ? INK : INK3, anchor: 'middle' }); }).join('');
    return phone(
      txt(24, 82, 'Treffen', { size: 24, weight: 750, ls: -0.6 }) + caps(366, 80, 'DO 3. DEZ', { anchor: 'end', fill: INK3 })
      + clipTo(m1, 452, img('r02', 30, 140, 320, 320))
      + stroke(d, { w: 12.5, profile: byHeight(452, 188), taper: [false, false], fill: INK })
      + caps(238, 150, 'SA 5. DEZ · 06:42', { anchor: 'middle' }) + `<path d="M238 158V174" stroke="${INK}" stroke-width="1"/>`
      + crowd(d, [[100, 'LD'], [130, 'NC'], [158, 'LB'], [184, 'AC']], 12, INK, WHITE)
      + dot(30, 420, 14, RED, 'du') + caps(30, 480, 'JETZT', { anchor: 'middle', fill: INK3 })
      + txt(24, 548, 'Skitour\nDreibündenstein', { size: 38, weight: 750, ls: -1.3, lh: 40 })
      + txt(24, 620, 'Talstation Brambrüesch · 4 gehen, 2 frei', { size: 15, fill: INK2 })
      + `<circle cx="50" cy="686" r="25" fill="none" stroke="${INK}" stroke-width="1.6"/>` + txt(88, 693, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
      + hair(0, 750, 390) + leiste,
    );
  };

  // ---------- Womit belohnt die App: der übliche Feed und der reine Kalender ----------
  SCREENS.T2_feed = () => {
    const herz = (x, y, s) => `<path d="M${x} ${y + s * 0.9}C${x - s * 1.5} ${y - s * 0.1} ${x - s * 0.7} ${y - s * 1.1} ${x} ${y - s * 0.35}C${x + s * 0.7} ${y - s * 1.1} ${x + s * 1.5} ${y - s * 0.1} ${x} ${y + s * 0.9}Z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>`;
    const blase = (x, y) => `<path d="M${x - 15} ${y - 12}h30a5 5 0 0 1 5 5v12a5 5 0 0 1 -5 5h-18l-9 8v-8h-3a5 5 0 0 1 -5 -5v-12a5 5 0 0 1 5 -5z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>`;
    const zahl = (x, y, s) => txt(x, y, s, { size: 13, weight: 650, fill: WHITE, anchor: 'middle' });
    return phone(
      img('r07', 0, 0, 390, 844) + shade(0, 160, 'rgba(11,24,38,.6)', 'rgba(11,24,38,0)') + shade(430, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.93)')
      + txt(150, 82, 'Folge ich', { size: 15, weight: 500, fill: WHITE, anchor: 'middle', opacity: 0.7 }) + txt(240, 82, 'Für dich', { size: 15, weight: 700, fill: WHITE, anchor: 'middle' }) + `<path d="M218 92H262" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>`
      + `<rect x="20" y="118" width="150" height="30" rx="15" fill="rgba(255,255,255,.18)"/>` + txt(95, 138, '12 Tage in Folge', { size: 13, weight: 650, fill: WHITE, anchor: 'middle' })
      + herz(346, 436, 15) + zahl(346, 470, '1 284') + blase(346, 520) + zahl(346, 556, '96')
      + `<path d="M334 606l24 -12l-7 26l-5 -10z" fill="none" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>` + zahl(346, 642, '41')
      + person(42, 668, 17, 'AC', WHITE, INK) + txt(68, 674, 'andri.c', { size: 16, weight: 650, fill: WHITE })
      + `<rect x="138" y="656" width="64" height="26" rx="13" fill="none" stroke="#fff" stroke-width="1.4"/>` + txt(170, 674, 'Folgen', { size: 12.5, weight: 650, fill: WHITE, anchor: 'middle' })
      + txt(24, 712, 'Das neue Problem in der Ecke …', { size: 15, fill: WHITE })
      + `<rect x="24" y="770" width="342" height="3" rx="1.5" fill="rgba(255,255,255,.3)"/><rect x="24" y="770" width="286" height="3" rx="1.5" fill="#fff"/>`
      + caps(24, 800, 'NÄCHSTES VIDEO STARTET VON SELBST', { fill: WHITE, opacity: 0.75, size: 9.5 }),
      { bg: '#0B1826', ink: WHITE },
    );
  };

  SCREENS.T2_kalender = () => {
    const zeile = (y, tag, zeit, was, wo) => caps(24, y, tag, { fill: INK3 }) + txt(24, y + 30, zeit, { size: 24, weight: 700, ls: -0.6 }) + txt(112, y + 22, was, { size: 16, weight: 650, ls: -0.2 }) + txt(112, y + 42, wo, { size: 13, fill: INK2 })
      + txt(366, y + 30, 'Zusagen', { size: 13, weight: 600, fill: INK2, anchor: 'end' }) + hair(24, y + 68, 366);
    return phone(
      txt(24, 104, 'Termine', { size: 30, weight: 750, ls: -0.8 }) + txt(24, 130, 'Dezember 2026', { size: 14, fill: INK2 }) + hair(24, 154, 366)
      + zeile(190, 'SA 5. DEZ', '06:42', 'Skitour Dreibündenstein', 'Talstation Brambrüesch')
      + zeile(294, 'SO 6. DEZ', '10:00', 'Runde mit Hund', 'Trin, Postautohalt')
      + zeile(398, 'DO 10. DEZ', '18:15', 'Bouldern', 'Kletterhalle Chur')
      + zeile(502, 'DO 10. DEZ', '19:00', 'Schrauber-Abend', 'Domat/Ems')
      + zeile(606, 'SA 12. DEZ', '14:00', 'Lismi-Runde', 'Thusis'),
    );
  };

  // ---------- Verpasst: dasselbe Treffen als Schaufenster und als Einladung ----------
  SCREENS.T2_verpA = () => phone(
    caps(24, 78, 'FRÜHSCHICHT · GESTERN', { fill: INK3 })
    + img('r02', 0, 100, 390, 330)
    + txt(24, 484, 'Das hast du\nverpasst', { size: 38, weight: 750, ls: -1.3, lh: 40 })
    + txt(24, 556, 'Sechs waren auf dem Dreibündenstein.\nPulver bis zu den Knien.', { size: 15, fill: INK2, lh: 21 })
    + [['LD', 36], ['NC', 66], ['LB', 96], ['AC', 126], ['MR', 156], ['FB', 186]].map(([i, x]) => person(x, 632, 13, i, INK, WHITE)).join('')
    + hair(24, 672, 366) + txt(24, 706, '14 Fotos ansehen', { size: 17, weight: 650, ls: -0.2 }) + txt(366, 706, '48 Reaktionen', { size: 14, fill: INK3, anchor: 'end' })
    + hair(24, 730, 366) + txt(24, 764, 'Und 3 weitere Treffen ohne dich', { size: 15, fill: INK2 }),
  );
  SCREENS.T2_verpB = () => {
    const d = ridge([{ x: -30, y: 432, k: 't' }, { x: 44, y: 428, k: 't' }, { x: 238, y: 178, k: 'g' }, { x: 336, y: 430, k: 't' }, { x: 430, y: 430, k: 't' }]);
    const m1 = ridge([{ x: 44, y: 428, k: 't' }, { x: 238, y: 178, k: 'g' }, { x: 336, y: 430, k: 't' }]);
    return phone(
      caps(24, 78, 'FRÜHSCHICHT', { fill: INK3 })
      + clipTo(m1, 432, img('r02', 30, 130, 320, 310))
      + stroke(d, { w: 12, profile: byHeight(432, 178), taper: [false, false], fill: INK })
      + caps(238, 140, 'SA 12. DEZ · 06:42', { anchor: 'middle' }) + `<path d="M238 148V164" stroke="${INK}" stroke-width="1"/>`
      + crowd(d, [[104, 'LD'], [134, 'NC'], [162, 'LB']], 12, INK, WHITE)
      + txt(24, 506, 'Am Samstag\ngehen sie wieder.', { size: 36, weight: 750, ls: -1.2, lh: 39 })
      + txt(24, 578, 'Letztes Mal lag Pulver bis zu den Knien.\nDas Bild ist von Ladina.', { size: 15, fill: INK2, lh: 21 })
      + txt(24, 640, 'Talstation Brambrüesch · 3 Plätze frei', { size: 15, fill: INK2 })
      + dot(52, 724, 27, RED, 'ctav') + txt(92, 731, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
      + txt(366, 730, 'Später', { size: 15, weight: 600, fill: INK2, anchor: 'end' }),
    );
  };

  // ---------- Die erste Zusage ----------
  SCREENS.T2_ersteB = () => phone(
    caps(24, 78, 'DEINE ERSTE ZUSAGE', { fill: INK3 })
    + txt(24, 150, 'Du bist dabei.\nLadina weiss,\ndass du neu bist.', { size: 38, weight: 750, ls: -1.3, lh: 42 })
    + person(52, 318, 30, 'LD', INK, WHITE) + txt(96, 312, 'Ladina D.', { size: 18, weight: 650, ls: -0.2 }) + txt(96, 334, 'leitet die Frühschicht', { size: 14, fill: INK2 })
    + hair(24, 378, 366)
    + txt(24, 412, 'Treffpunkt', { size: 12.5, fill: INK3 }) + txt(24, 440, 'Sa 06:42, Talstation Brambrüesch', { size: 19, weight: 650, ls: -0.3 })
    + txt(24, 466, 'Ladina steht ab 06:35 bei der Kasse.\nSie schreibt dir am Freitagabend.', { size: 15, fill: INK2, lh: 21 })
    + hair(24, 516, 366)
    + txt(24, 550, 'Mit dir kommen', { size: 12.5, fill: INK3 })
    + [['NC', 38], ['LB', 70], ['AC', 102]].map(([i, x]) => person(x, 584, 14, i, INK, WHITE)).join('') + dot(134, 584, 14, RED, 'ich1')
    + txt(24, 628, 'Nina war im Oktober zum ersten Mal dabei.', { size: 15, fill: INK2 })
    + hair(24, 660, 366)
    + txt(24, 696, 'Absagen geht bis Freitag, 18 Uhr,\nohne Grund.', { size: 15, fill: INK2, lh: 21 })
    + txt(24, 780, 'In den Kalender', { size: 17, weight: 650, ls: -0.2 }) + txt(366, 780, 'Fertig', { size: 17, weight: 650, ls: -0.2, anchor: 'end' }),
  );
  SCREENS.T2_ersteD = () => phone(
    caps(24, 78, 'SA 5. DEZ · 06:42', { fill: INK3 })
    + txt(24, 150, 'Nimm\njemanden mit.', { size: 38, weight: 750, ls: -1.3, lh: 42 })
    + txt(24, 232, 'Beim ersten Mal geht es zu zweit leichter.\nDeine Begleitung braucht kein Konto.', { size: 15, fill: INK2, lh: 21 })
    + dot(84, 372, 40, RED, 'ich2') + `<circle cx="188" cy="372" r="39" fill="none" stroke="${INK}" stroke-width="1.6" stroke-dasharray="3 7" stroke-linecap="round"/>`
    + txt(188, 382, '+', { size: 34, weight: 400, anchor: 'middle', fill: INK2 })
    + caps(84, 440, 'DU', { anchor: 'middle', fill: INK3 }) + caps(188, 440, 'EIN PLATZ FREI', { anchor: 'middle', fill: INK3 })
    + hair(24, 482, 366)
    + txt(24, 518, 'Vorname deiner Begleitung', { size: 12.5, fill: INK3 }) + txt(24, 550, 'Flurina', { size: 22, weight: 650, ls: -0.4 }) + `<path d="M24 564H366" stroke="${INK}" stroke-width="1.4"/>`
    + txt(24, 602, 'Der Platz ist bis Freitag, 18 Uhr, für sie\nfreigehalten. Danach geht er an die Warteliste.', { size: 15, fill: INK2, lh: 21 })
    + `<circle cx="50" cy="724" r="25" fill="none" stroke="${INK}" stroke-width="1.6"/>` + txt(88, 731, 'Zu zweit zusagen', { size: 21, weight: 700, ls: -0.3 })
    + txt(366, 790, 'Allein zusagen', { size: 15, weight: 600, fill: INK2, anchor: 'end' }),
  );

  // ---------- Vom Fremden zum Freund: gemeinsame Stunden (Hall 2019) ----------
  SCREENS.T2_stunden = () => {
    const b = 236, X = (h) => 40 + h * 4.3;
    const d = `M${X(0)} ${b}C${X(20)} ${b - 6} ${X(34)} ${b - 30} ${X(50)} ${b - 58}S${X(76)} ${b - 104} ${X(90)} ${b - 112}S${X(150)} ${b - 150} ${X(200)} ${b - 186}L${X(214)} ${b - 192}`;
    const stufe = (h, t1, t2, y) => `<path d="M${X(h)} ${y + 22}V${b + 8}" stroke="${INK3}" stroke-width="1" stroke-dasharray="2 4"/>` + txt(X(h), y, t1, { size: 13.5, weight: 650, anchor: 'middle' }) + txt(X(h), y + 15, t2, { size: 11, fill: INK3, anchor: 'middle' });
    const achse = [0, 50, 100, 150, 200].map((h) => txt(X(h), b + 26, h + ' h', { size: 10.5, fill: INK3, anchor: 'middle' })).join('');
    const treffen = [[12, 50], [22, 90], [50, 200]].map(([n, h]) => txt(X(h), b + 46, `rund ${n} Treffen`, { size: 11, weight: 650, anchor: 'middle' })).join('');
    return svg(1000, 300,
      `<path d="M${X(0)} ${b + 8}H${X(214)}" stroke="${HAIR}" stroke-width="1"/>` + achse + treffen
      + stroke(d, { w: 7, profile: 'gleich', wobble: 0.5, taper: [true, false], seed: 17, smooth: 3 })
      + dot(X(0), b - 18, 9, RED, 'h0') + person(X(50), b - 82, 10, 'NC', INK, WHITE) + dot(X(50) + 19, b - 84, 9, RED, 'h1')
      + stufe(50, 'Lockere Freundschaft', '40 bis 60 Stunden', b - 150) + stufe(90, 'Freundschaft', '80 bis 100 Stunden', b - 196) + stufe(200, 'Enge Freundschaft', 'über 200 Stunden', b - 220)
      + txt(X(0), b + 46, 'bei 4 Stunden pro Treffen:', { size: 11, fill: INK3 }));
  };
  // ---------- Der Aufhänger: Wow, dann Aha, dann Auflösung (Schaubild, keine Messung) ----------
  SCREENS.T2_aufhaenger = () => {
    const b = 236, x0 = 40, x1 = 960;
    const staunen = `M${x0} ${b - 4}C${x0 + 24} ${b - 6} ${x0 + 40} ${b - 150} ${x0 + 86} ${b - 158}S${x0 + 250} ${b - 96} ${x0 + 420} ${b - 78}S${x0 + 760} ${b - 58} ${x1} ${b - 54}`;
    const neugier = `M${x0} ${b - 2}C${x0 + 60} ${b - 4} ${x0 + 90} ${b - 40} ${x0 + 150} ${b - 86}S${x0 + 330} ${b - 128} ${x0 + 520} ${b - 126}S${x0 + 700} ${b - 120} ${x0 + 752} ${b - 60}S${x0 + 800} ${b - 8} ${x0 + 850} ${b - 5}`;
    const vorfreude = `M${x0 + 300} ${b - 3}C${x0 + 420} ${b - 6} ${x0 + 620} ${b - 16} ${x0 + 740} ${b - 56}S${x0 + 860} ${b - 134} ${x1} ${b - 150}`;
    const marke = (x, t) => `<path d="M${x} ${b - 4}V${b + 6}" stroke="${INK}" stroke-width="1"/>` + txt(x, b + 22, t, { size: 11, fill: INK3, anchor: 'middle' });
    const kopf = (x, k, t1, t2, w = 212) => nr(x + 12, 20, k, { r: 11 }) + txt(x + 32, 18, t1, { size: 14.5, weight: 700 }) + txt(x + 32, 35, t2, { size: 11, fill: INK2, lh: 14 });
    const lot = (x, y) => `<path d="M${x} ${62}V${y}" stroke="${INK3}" stroke-width="1" stroke-dasharray="2 4"/>`;
    return svg(1000, 290,
      `<path d="M${x0} ${b}H${x1}" stroke="${HAIR}" stroke-width="1"/>`
      + marke(x0, '0 s') + marke(x0 + 86, '1 bis 2 s') + marke(x0 + 330, 'Aufhänger zu Ende') + marke(x0 + 560, 'Bilder und Videos') + marke(x0 + 800, 'Schluss')
      + lot(x0 + 86, b - 162) + lot(x0 + 330, b - 122) + lot(x0 + 800, b - 12)
      + stroke(neugier, { w: 3.4, profile: 'gleich', wobble: 0.3, fill: INK3, seed: 5, smooth: 2 })
      + stroke(staunen, { w: 7, profile: 'gleich', wobble: 0.4, taper: [true, false], seed: 3, smooth: 3 })
      + `<path d="${vorfreude}" fill="none" stroke="${RED}" stroke-width="2.2" stroke-dasharray="1 6" stroke-linecap="round"/>`
      + dot(x1 - 6, b - 152, 9, RED, 'vf')
      + kopf(x0 + 50, '1', 'Wow', 'Staunen: Weite, so noch nie gesehen.\nNichts liegt über dem Bild.')
      + kopf(x0 + 300, '2', 'Aha', '«Das ist ja in der Nähe.\nDa könnte ich mit.»')
      + kopf(x0 + 530, '3', 'Neugier bleibt offen', '«Wo ist das? Wie kommen\ndie da hin?»')
      + kopf(x0 + 740, '4', 'Auflösung', 'Ort, Dauer, Niveau, wer dabei\nwar. Und der nächste Termin.')
      + txt(x1, b - 66, 'Staunen', { size: 11.5, weight: 650, anchor: 'end' }) + txt(x0 + 536, b - 136, 'Neugier', { size: 11.5, weight: 650, fill: INK3 }) + txt(x1 - 24, b - 162, 'Vorfreude', { size: 11.5, weight: 650, fill: '#B63F2C', anchor: 'end' })
      + `<rect x="${x0 + 262}" y="${b - 44}" width="176" height="24" rx="3" fill="#fff" stroke="${INK}" stroke-width="1"/>` + txt(x0 + 350, b - 28, 'Sa 14. Juni · 40 Min. von Chur', { size: 10.5, weight: 600, anchor: 'middle' }));
  };

  // ---------- Mitteilungen: eine Woche. Oben gemessen (Pielot u. a. 2014), unten Entwurf ----------
  SCREENS.T2_mitteilungen = () => {
    const x0 = 150, w = 118, tage = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'], yA = 62, yB = 138;
    const r = rng(41); let ticks = '';
    for (let t = 0; t < 7; t++) for (let i = 0; i < 64; i++) { const x = x0 + t * w + 6 + r() * (w - 12); const h = 7 + r() * 7; ticks += `M${f1(x)} ${f1(yA)}v${f1(-h)}`; }
    const kopf = tage.map((t, i) => txt(x0 + i * w + w / 2, 16, t, { size: 10.5, weight: 650, fill: INK3, anchor: 'middle', ls: 0.6 })
      + (i ? `<path d="M${x0 + i * w} 24V${yB + 12}" stroke="${HAIR}" stroke-width="1"/>` : '')).join('');
    const mark = (tag, wo, t1, t2, rot) => { const x = x0 + tag * w + wo * w; return (rot ? dot(x, yB, 8, RED, 'm' + tag) : `<circle cx="${f1(x)}" cy="${yB}" r="5" fill="${INK}"/>`)
      + txt(x, yB + 26, t1, { size: 11, weight: 650, anchor: 'middle' }) + txt(x, yB + 41, t2, { size: 10.5, fill: INK3, anchor: 'middle' }); };
    return svg(1000, 190,
      kopf
      + `<path d="M${x0} ${yA}H${x0 + 7 * w}" stroke="${HAIR}" stroke-width="1"/><path d="M${x0} ${yB}H${x0 + 7 * w}" stroke="${HAIR}" stroke-width="1"/>`
      + `<path d="${ticks}" stroke="${INK2}" stroke-width="1.1" fill="none"/>`
      + txt(0, yA - 12, 'Alle Apps zusammen', { size: 12, weight: 650 }) + txt(0, yA + 4, '63,5 am Tag, gemessen', { size: 10.5, fill: INK3 })
      + txt(0, yB - 4, 'inscunter', { size: 12, weight: 650 }) + txt(0, yB + 12, 'Woche mit einem Treffen,', { size: 10.5, fill: INK3 }) + txt(0, yB + 26, 'Entwurf', { size: 10.5, fill: INK3 })
      + mark(1, 0.5, 'Gebündelt, 18 Uhr', '2 neue Treffen nahe')
      + mark(3, 0.4, 'Ein Mensch', '«Ladina schreibt dir»')
      + mark(4, 0.5, 'Der Plan', '«Morgen 07:10»')
      + `<path d="M${x0 + 5 * w + 14} ${yB - 12}H${x0 + 6 * w - 14}" stroke="${INK}" stroke-width="1"/><path d="M${x0 + 5 * w + 14} ${yB - 16}v8M${x0 + 6 * w - 14} ${yB - 16}v8" stroke="${INK}" stroke-width="1"/>`
      + mark(5, 0.5, 'Das Treffen', 'die App schweigt', true)
      + mark(6, 0.45, 'Danach', '«Gern wieder?»'));
  };
})();
