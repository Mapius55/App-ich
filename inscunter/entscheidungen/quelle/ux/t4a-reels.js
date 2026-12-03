// Teil 4 · Vom Video zum Profil, erste Hälfte: die Reels.
// Alles Skizzen: Sie zeigen die Richtung, nicht das fertige Design.
// Regeln für diese Skizzen (Nachtrag 4):
// · Das Reel ist ein Weg: Aufhänger, Bilder und Videos, Schluss mit den Daten der Aktivität.
// · Unten liegt als einziges festes Element der kleine Weg: Kreis links, Marken, Gipfel mit Datum rechts.
// · Genau ein roter Punkt pro Bildschirm (du oder dein Tipp). Zeit, Ort und Zahlen in Satzschrift.
// · Die gezeichnete Linie kommt im Reel nur im kleinen Weg vor.
(() => {
  const W = WHITE, HELL = '#F5F7FA';
  const G = '#E3E9EF', G2 = '#C9D4DE', G3 = '#9FB0C0';
  const NACHT = { bg: NIGHT, ink: WHITE }, TAG = { bg: HELL, ink: INK };
  let uid = 0;
  const kap = (x, y, s, o = {}) => caps(x, y, s, { size: 11, ...o });
  const bar = (x, y, w, f = G2, h = 9) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>`;
  /** Foto mit runden Ecken. */
  const bild = (name, x, y, w, h, r = 8, extra = '') => { const id = 't4a' + ++uid; return `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath></defs><g clip-path="url(#${id})"${extra}>${img(name, x, y, w, h)}</g>`; };
  /** Ausschnitt aus einem Bildschirm, vergrössert: zeigt nur die Zeilen, um die es geht. */
  const ausschnitt = (inner, y0, h = 284) => { const id = 't4a' + ++uid; return svg(390, h, `<defs><clipPath id="${id}"><rect width="390" height="${h}" rx="20"/></clipPath></defs><g clip-path="url(#${id})"><rect width="390" height="${h}" fill="${NIGHT}"/><g transform="translate(0 ${-y0})">${inner}</g></g>`, { ink: WHITE }); };
  /** Ein Foto, von dem nur ein senkrechter Streifen ab x zu sehen ist. */
  const teilbild = (name, x, w) => { const id = 't4a' + ++uid; return `<defs><clipPath id="${id}"><rect x="${x}" y="0" width="${w}" height="794"/></clipPath></defs><g clip-path="url(#${id})">${img(name, x, 0, 390, 794)}</g>`; };
  /** Kleiner Winkel als Pfeilspitze, mit dem Pinsel. */
  const winkel = (x, y, dir, c = INK, s = 7, w = 3) => {
    const p = { r: `M${x - s} ${y - s}L${x} ${y}L${x - s} ${y + s}`, l: `M${x + s} ${y - s}L${x} ${y}L${x + s} ${y + s}`, u: `M${x - s} ${y + s}L${x} ${y}L${x + s} ${y + s}`, d: `M${x - s} ${y - s}L${x} ${y}L${x + s} ${y - s}` }[dir];
    return `<path d="${brush(p, { w, profile: 'gleich', step: 1, smooth: 1, wobble: 0.2, taperLen: 4 })}" fill="${c}"/>`;
  };
  const herz = (cx, cy, s, fill) => `<path transform="translate(${cx} ${cy}) scale(${s})" d="M0 -5C-5 -13 -17 -6 -12 3C-9 9 -3 13 0 16C3 13 9 9 12 3C17 -6 5 -13 0 -5Z" fill="${fill}"/>`;

  /** Die Leiste ist dieselbe wie überall im Heft (dreiOrte in kit.js): drei Orte, jeder mit Zeichen und Wort. */
  const leiste = (dunkel, aktiv = 0, zahl = '3 von 7') => dreiOrte(aktiv, dunkel
    ? { bg: NIGHT, ink: W, ink3: '#9AA9B8', hair: NIGHT, zahl: aktiv === 0 ? zahl : '' }
    : { bg: HELL, zahl: aktiv === 0 ? zahl : '' });

  /**
   * Der kleine Weg. Links der Kreis mit Initialen (die Person), dann eine feine Linie mit einer Marke
   * je Station, rechts ein kleiner Gipfel (das nächste Treffen) mit Datum in Satzschrift.
   * i = Station, auf der der rote Punkt steht (0 = keiner auf dem Weg, 'gipfel' = oben auf dem Gipfel).
   */
  function weg(o) {
    const y = o.y ?? 700, ink = o.ink ?? W, n = o.n ?? 4, x0 = 56, x1 = 312;
    const xs = Array.from({ length: n - 1 }, (_, k) => (n === 2 ? (x0 + x1) / 2 : x0 + 30 + (k * (x1 - x0 - 60)) / (n - 2)));
    const d = o.leer
      ? `M${x0} ${y}C140 ${y - 1.5} 250 ${y + 1.5} 366 ${y}`
      : ridge([{ x: x0, y, k: 't' }, { x: x1 + 6, y: y - 0.5, k: 't' }, { x: 344, y: y - 25, k: 'g' }, { x: 362, y, k: 't' }, { x: 372, y, k: 't' }]);
    return (o.duRot ? dot(38, y, 13, RED, 'du' + y) : person(38, y, 14, o.ini, ink, ink === W ? INK : W))
      + stroke(d, { w: 3, profile: 'gleich', taper: [false, !!o.leer], fill: ink, wobble: 0.35, opacity: o.leer ? 0.6 : 1 })
      + xs.map((x, k) => (k + 1 === o.i ? dot(x, y, 7.5, RED, 'ich' + k) : dot(x, y, 3.4, ink, 'm' + k + y))).join('')
      + (o.i === 'gipfel' ? dot(344, y - 34, 7.5, RED, 'gipf') : '')
      + (o.name ? txt(24, y + 30, o.name, { size: 12.5, fill: ink, opacity: 0.85 }) : '')
      + txt(366, y + 30, (o.datum ?? '') + (o.nah ? ' · ' + o.nah : ''), { size: 12.5, weight: 650, fill: ink, anchor: 'end' });
  }

  const LADINA = { ini: 'LD', name: 'Ladina D.', datum: 'Sa 5. Dez', nah: '15 Min. von Chur', n: 4 };

  /** Eine Station mit Bild oder Video in voller Grösse. Nichts liegt darüber ausser dem kleinen Weg. */
  function station(o) {
    const m = { ...LADINA, ...o };
    return img(m.foto, 0, 0, 390, 794)
      + shade(470, 750, 'rgba(11,24,38,0)', 'rgba(11,24,38,.88)')
      + (m.kante ? `<rect x="366" y="0" width="24" height="794" fill="${NIGHT}"/>` + teilbild(m.kante, 370, 20) : '')
      + (m.zeile ? txt(24, 652, m.zeile, { size: 18, weight: 680, fill: W, ls: -0.2 }) : '')
      + (m.ohneWeg ? '' : weg({ ...m, ink: W, nah: m.schlag ? m.nah : null }))
      + leiste(true, 0, m.zahl)
      + (m.extra ?? '');
  }

  /** Die Schluss-Station: ruhige, gesetzte Fläche mit den Daten der Aktivität und dem nächsten Treffen. */
  function schluss(o) {
    const m = { ...LADINA, war: 'DAS WAR · SA 28. NOV', titel: 'Skitour\nDreibündenstein', zeilen: [['WO', 'Brambrüesch ob Chur'], ['DAUER', '4 Stunden · 780 Höhenmeter'], ['FÜR WEN', 'wer schon mit Fellen ging']], dabei: ['LD', 'NC', 'LB', 'AC'], ...o };
    let s = kap(24, 80, m.war, { fill: INK3 }) + txt(24, 122, m.titel, { size: 30, weight: 780, ls: -1, lh: 33 });
    m.zeilen.forEach(([k, v], i) => { s += kap(24, 212 + i * 30, k, { fill: INK3 }) + txt(110, 212 + i * 30, v, { size: 15 }); });
    const yd = 212 + m.zeilen.length * 30 + 4;
    s += kap(24, yd, 'DABEI', { fill: INK3 }) + m.dabei.map((p, i) => person(121 + i * 27, yd - 4, 11, p, INK, W)).join('') + hair(24, yd + 28, 366);
    const y = yd + 60;
    if (m.art === 'leer' || m.art === 'ohne') {
      s += kap(24, y, m.art === 'leer' ? 'NÄCHSTES TREFFEN' : 'NOCH KEINE GRUPPE', { fill: INK3 })
        + txt(24, y + 40, m.gross, { size: 25, weight: 780, ls: -0.8, lh: 29 })
        + dot(46, y + 128, 18, RED, 'leise' + m.art) + txt(76, y + 134, 'Ich wäre dabei', { size: 18, weight: 680, ls: -0.2 })
        + txt(24, y + 172, m.klein, { size: 12.5, fill: INK3 });
    } else {
      s += kap(24, y, 'NÄCHSTES TREFFEN', { fill: INK3 })
        + txt(24, y + 46, m.wann ?? 'Sa 5. Dez · 06:42', { size: 34, weight: 800, ls: -1.2 })
        + txt(24, y + 74, m.wo ?? 'ab Chur · 4 gehen · noch 2 Plätze', { size: 15, fill: INK2 });
      if (m.art === 'dabei') {
        s += txt(24, y + 136, 'Du bist dabei.', { size: 26, weight: 780, ls: -0.7 })
          + txt(24, y + 164, 'Treffpunkt: Talstation Brambrüesch, 06:42', { size: 14.5 })
          + txt(24, y + 186, 'Bus 1 ab Bahnhof 06:18', { size: 13, fill: INK3 });
      } else {
        s += txt(24, y + 96, 'Genauer Treffpunkt nach der Zusage', { size: 12.5, fill: INK3 })
          + dot(52, y + 164, 26, RED, 'ctaS') + txt(92, y + 172, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
          + txt(366, y + 172, 'Später', { size: 21, weight: 700, fill: INK2, anchor: 'end', ls: -0.3 });
      }
    }
    return s + weg({ ...m, ink: INK, i: m.art === 'dabei' ? 'gipfel' : 0, leer: m.art === 'leer' || m.art === 'ohne', nah: null, datum: m.art === 'leer' || m.art === 'ohne' ? 'noch offen' : m.datum })
      + leiste(false, 0, m.zahl);
  }

  // ====================== Das Reel als Weg: die Stationen ======================

  const S1 = { foto: 'r02', i: 1, zeile: '06:42. Oben ist es schon hell.' };
  SCREENS.T4A_s1 = () => phone(station(S1), NACHT);
  /** Der Aufhänger ist gelaufen: Er steht still, am Gipfel erscheint die Nähe, rechts schaut die nächste Station herein. */
  SCREENS.T4A_s1b = () => phone(station({ ...S1, schlag: true, kante: 'r13-3' }), NACHT);
  SCREENS.T4A_s2 = () => phone(station({ foto: 'r13-3', i: 2, schlag: true }), NACHT);
  SCREENS.T4A_s3 = () => phone(station({ foto: 'p03', i: 3, schlag: true }), NACHT);
  SCREENS.T4A_schluss = () => phone(schluss({}), TAG);

  /** Das Profil, in das man von der ersten Station aus kommt: dasselbe wie im Teil zum Profil (profilSeite in kit.js). */
  const profil = () => profilSeite({ sicht: 'alle' });
  SCREENS.T4A_profil = () => phone(profil());
  /** Auf der ersten Station in die andere Richtung gewischt: Das Profil schiebt sich von links herein. */
  SCREENS.T4A_profilrein = () => phone(
    `<g transform="translate(250 0)">${station(S1)}</g><rect x="0" y="0" width="250" height="844" fill="${W}"/><g transform="translate(-140 0)">${profil()}</g>`
    + `<rect x="250" y="0" width="3" height="844" fill="${NIGHT}" opacity=".5"/>`, NACHT);

  /** Der Weg gross, unter den fünf Telefonen der Anatomie-Seite (Mitten bei 100, 300, 500, 700, 900). */
  SCREENS.T4A_wegGross = () => {
    const y = 42;
    const d = ridge([{ x: 126, y, k: 't' }, { x: 846, y: y - 0.5, k: 't' }, { x: 900, y: y - 36, k: 'g' }, { x: 936, y, k: 't' }, { x: 968, y, k: 't' }]);
    const lab = (x, a, b) => kap(x, y + 38, a, { anchor: 'middle', size: 12.5 }) + txt(x, y + 58, b, { size: 13.5, anchor: 'middle', fill: INK2 });
    return svg(1000, 106,
      person(100, y, 21, 'LD', INK, W) + stroke(d, { w: 4, profile: 'gleich', taper: [false, false], fill: INK, wobble: 0.5 })
      + dot(300, y, 10.5, RED, 'wg') + dot(500, y, 5, INK, 'wg2') + dot(700, y, 5, INK, 'wg3')
      + lab(100, 'DIE PERSON', 'Kreis, antippbar') + lab(300, '1 · AUFHÄNGER (HOOK)', 'der rote Punkt: du bist hier')
      + lab(500, '2 · BILD', 'eine Marke je Station') + lab(700, '3 · VIDEO', 'ganze Fläche')
      + lab(900, 'SCHLUSS · SA 5. DEZ', 'der Gipfel: das nächste Treffen'),
    );
  };

  // ====================== Das Kreuz ======================

  const mini = (x, y, o = {}) => {
    const w = 80, h = 110;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="11" fill="${o.ghost ? '#F3F6F9' : '#fff'}" stroke="${o.ghost ? G3 : INK}" stroke-width="${o.ghost ? 1.4 : 2.4}"${o.ghost ? ' stroke-dasharray="5 4"' : ''}/>`
      + (o.label ? o.label.split('\n').map((l, i, a) => caps(x + w / 2, y + h / 2 + 5 + (i - (a.length - 1) / 2) * 17, l, { anchor: 'middle', fill: o.ghost ? INK3 : INK, size: 12.5, ls: 0.4 })).join('') : '');
  };
  const kreuzBild = (inner) => svg(400, 300, inner);
  const pf = (x, y, dir) => winkel(x, y, dir, INK, 8, 3.4);
  const rand = (x, y, a, b, anchor) => caps(x, y, a, { size: 12.5, fill: INK3, ls: 0.4, anchor }) + caps(x, y + 17, b, { size: 12.5, fill: INK3, ls: 0.4, anchor });

  SCREENS.T4A_kreuzA = () => kreuzBild(
    mini(160, -45, { ghost: true, label: 'REEL 2' }) + mini(160, 235, { ghost: true, label: 'REEL 4' })
    + mini(160, 95, { label: 'REEL 3' }) + pf(200, 78, 'u') + pf(200, 222, 'd')
    + rand(262, 146, 'DAS PROFIL:', 'EIN TIPP') + rand(138, 146, 'MEHR BILDER:', 'IM VIDEO', 'end'));
  SCREENS.T4A_kreuzB = () => kreuzBild(
    mini(107, -45, { ghost: true, label: 'REEL 2' }) + mini(107, 235, { ghost: true, label: 'REEL 4' })
    + mini(1, 95, { ghost: true, label: 'PROFIL' }) + mini(213, 95, { ghost: true, label: 'BILD 2' }) + mini(319, 95, { ghost: true, label: 'SCHLUSS' })
    + mini(107, 95, { label: 'AUF-\nHÄNGER' })
    + pf(147, 78, 'u') + pf(147, 222, 'd') + pf(90, 150, 'l') + pf(204, 150, 'r') + pf(310, 150, 'r'));
  SCREENS.T4A_kreuzC = () => kreuzBild(
    mini(1, 95, { ghost: true, label: 'REEL 2\nSCHLUSS' }) + mini(107, 95, { label: 'REEL 3\nANFANG' }) + mini(213, 95, { ghost: true, label: 'REEL 3\nBILD 2' }) + mini(319, 95, { ghost: true, label: 'REEL 3\nSCHLUSS' })
    + pf(90, 150, 'l') + pf(204, 150, 'r') + pf(310, 150, 'r'));

  // ====================== Der kleine Weg: drei Wege ======================

  const wer = person(38, 700, 14, 'LD', W, INK) + txt(62, 705, 'Ladina D.', { size: 13, fill: W });
  SCREENS.T4A_wegA = () => phone(station({ foto: 'r13-3', ohneWeg: true, extra: wer + [0, 1, 2, 3].map((k) => `<circle cx="${177 + k * 12}" cy="730" r="3.4" fill="#fff"${k === 1 ? '' : ' opacity=".45"'}/>`).join('') }), NACHT);
  SCREENS.T4A_wegC = () => phone(station({ foto: 'r13-3', ohneWeg: true, extra: wer }), NACHT);

  const punkteZeile = [0, 1, 2, 3].map((k) => `<circle cx="${177 + k * 12}" cy="730" r="3.4" fill="#fff"${k === 1 ? '' : ' opacity=".45"'}/>`).join('');
  SCREENS.T4A_wegZA = () => ausschnitt(station({ foto: 'r13-3', ohneWeg: true, extra: wer + punkteZeile }), 560);
  SCREENS.T4A_wegZB = () => ausschnitt(station({ foto: 'r13-3', i: 2, schlag: true }), 560);
  SCREENS.T4A_wegZC = () => ausschnitt(station({ foto: 'r13-3', ohneWeg: true, extra: wer }), 560);

  // ====================== Der Aufhänger: Erstellen ======================

  /** In «Treffen», am Tag danach: Die App lädt ein. Die Daten der Aktivität sind schon da. */
  SCREENS.T4A_er0 = () => phone(
    kap(24, 80, 'GESTERN ABEND', { fill: INK3 }) + txt(24, 128, 'Capuns kochen', { size: 34, weight: 780, ls: -1.2 })
    + txt(24, 160, 'Sechs waren dabei. Du hast ein Video und zwei Bilder.', { size: 14.5, fill: INK2 })
    + bild('r04-2', 24, 200, 342, 176, 10) + bild('r11', 24, 390, 164, 124, 10) + bild('r08', 202, 390, 164, 124, 10)
    + txt(24, 572, 'Zeig, wie es war.', { size: 26, weight: 780, ls: -0.7 })
    + txt(24, 598, 'Für die, die nächstes Mal mitkommen könnten.', { size: 14.5, fill: INK2 })
    + dot(52, 680, 26, RED, 'er0') + txt(92, 688, 'Reel machen', { size: 21, weight: 700, ls: -0.3 }) + txt(366, 688, 'Später', { size: 21, weight: 700, fill: INK2, anchor: 'end', ls: -0.3 })
    + leiste(false, 1), TAG);
  /** Die Frage, die den Aufhänger macht. */
  const streifen = (y, mark) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => bild('r04-2', 24 + k * 43, y, 40, 54, 4, k < mark ? ' opacity=".4"' : '')).join('')
    + `<rect x="${24 + mark * 43 - 3}" y="${y - 5}" width="6" height="64" rx="3" fill="#fff"/>`;
  SCREENS.T4A_er1 = () => phone(
    img('r04-2', 0, 0, 390, 430) + shade(330, 430, 'rgba(11,24,38,0)', 'rgba(11,24,38,1)') + shade(0, 130, 'rgba(11,24,38,.78)', 'rgba(11,24,38,0)')
    + kap(24, 72, 'SO SEHEN ES ANDERE', { fill: W }) + kap(24, 89, 'IN DEN ERSTEN ZWEI SEKUNDEN', { fill: W })
    + txt(24, 482, 'Welcher Moment zeigt es?', { size: 26, weight: 780, fill: W, ls: -0.7 })
    + txt(24, 508, 'Schieb den Anfang dorthin, wo es passiert.', { size: 14, fill: W, opacity: 0.8 })
    + streifen(536, 3)
    + kap(24, 636, 'EINE ZEILE, WENN DU WILLST', { fill: W, opacity: 0.7 })
    + txt(24, 668, 'Vierzig Capuns, sechs Leute.', { size: 19, weight: 650, fill: W }) + hair(24, 684, 366, 'rgba(255,255,255,.35)')
    + dot(50, 752, 24, RED, 'er1') + txt(86, 759, 'Weiter', { size: 20, weight: 700, fill: W, ls: -0.3 })
    + txt(366, 759, 'Ohne Ton verständlich?', { size: 12.5, fill: W, opacity: 0.75, anchor: 'end' }),
    NACHT);
  /** Die Reihenfolge: Die Bilder stehen als Stationen auf dem Weg. */
  SCREENS.T4A_er2 = () => {
    const y = 470;
    const d = ridge([{ x: 56, y, k: 't' }, { x: 300, y: y - 0.5, k: 't' }, { x: 338, y: y - 30, k: 'g' }, { x: 360, y, k: 't' }, { x: 372, y, k: 't' }]);
    const st = (x, name, t) => bild(name, x - 36, y - 132, 72, 100, 8) + `<path d="M${x} ${y - 30}V${y - 8}" stroke="${INK}" stroke-width="1.2"/>` + dot(x, y, 4.2, INK, 'e2' + x) + kap(x, y + 28, t, { anchor: 'middle', fill: INK3, size: 10.5, ls: 0.8 });
    return phone(
      kap(24, 80, 'SCHRITT 2 VON 3', { fill: INK3 }) + txt(24, 128, 'Was kommt danach?', { size: 30, weight: 780, ls: -1 })
      + txt(24, 158, 'Zieh die Bilder in die Reihenfolge.\nWenige Stationen sind besser als viele.', { size: 14.5, fill: INK2, lh: 21 })
      + dot(34, y, 12, RED, 'e2du') + stroke(d, { w: 3.4, profile: 'gleich', taper: [false, false], fill: INK, wobble: 0.4 })
      + st(104, 'r04-2', 'ANFANG') + st(190, 'r11', 'BILD 2') + st(276, 'r08', 'BILD 3') + kap(338, y + 28, 'SCHLUSS', { anchor: 'middle', fill: INK3, size: 10.5, ls: 0.8 })
      + txt(24, 572, 'Ein Bild fehlt noch?', { size: 14.5, fill: INK2 }) + txt(24, 596, 'Aus deinen Fotos wählen', { size: 16, weight: 680 })
      + txt(92, 696, 'Weiter', { size: 21, weight: 700, ls: -0.3 }) + `<circle cx="52" cy="688" r="25" fill="none" stroke="${INK}" stroke-width="2"/>`
      + leiste(false, 1), TAG);
  };
  /** Die Daten der Aktivität: aus dem Treffen übernommen. */
  SCREENS.T4A_er3 = () => phone(
    kap(24, 80, 'SCHRITT 3 VON 3', { fill: INK3 }) + txt(24, 128, 'Der Schluss', { size: 30, weight: 780, ls: -1 })
    + txt(24, 158, 'Aus dem Treffen übernommen. Tippe, um zu ändern.', { size: 14, fill: INK2 })
    + [['WAS', 'Capuns kochen'], ['WO', 'Chur'], ['DAUER', '3 Stunden'], ['FÜR WEN', 'alle können mit']].map(([k, v], i) => kap(24, 214 + i * 40, k, { fill: INK3 }) + txt(110, 214 + i * 40, v, { size: 16 }) + hair(24, 228 + i * 40, 366)).join('')
    + kap(24, 378, 'DABEI', { fill: INK3 }) + ['MR', 'NC', 'MT', 'GD', 'LB'].map((p, i) => person(121 + i * 27, 374, 11, p, INK, W)).join('')
    + kap(24, 450, 'NÄCHSTES TREFFEN', { fill: INK3 }) + txt(24, 486, 'So 6. Dez · 17:00', { size: 26, weight: 780, ls: -0.8 })
    + txt(24, 510, 'steht so bei der Gruppe', { size: 13, fill: INK3 })
    + dot(52, 688, 26, RED, 'er3') + txt(92, 696, 'Zeigen', { size: 21, weight: 700, ls: -0.3 })
    + txt(366, 696, 'sehen: alle', { size: 14, fill: INK2, anchor: 'end' })
    + leiste(false, 1), TAG);
  /** Weg A: hochladen wie überall. Graues Schema. */
  SCREENS.T4A_aufA = () => phone(
    bar(24, 74, 90, G3) + `<rect x="24" y="110" width="110" height="150" rx="8" fill="${G2}"/>` + bar(150, 120, 190, G2) + bar(150, 142, 150, G2) + bar(150, 164, 170, G2)
    + [0, 1, 2, 3].map((i) => hair(24, 300 + i * 56, 366, G2) + bar(24, 322 + i * 56, 120 + (i % 2) * 40, G3) + bar(300, 322 + i * 56, 66, G2)).join('')
    + `<rect x="24" y="720" width="342" height="54" rx="27" fill="${G3}"/>` + bar(160, 742, 70, '#fff'), { bg: G });
  /** Weg C: Die App sucht den Moment selbst. */
  SCREENS.T4A_aufC = () => phone(
    img('r04-2', 0, 0, 390, 430) + shade(330, 430, 'rgba(11,24,38,0)', 'rgba(11,24,38,1)')
    + txt(24, 482, 'Dein Reel ist fertig.', { size: 26, weight: 780, fill: W, ls: -0.7 })
    + txt(24, 508, 'Anfang, Schnitt und Zeile sind für dich gewählt.', { size: 14, fill: W, opacity: 0.8 })
    + streifen(536, 5)
    + dot(50, 752, 24, RED, 'aufc') + txt(86, 759, 'Zeigen', { size: 20, weight: 700, fill: W, ls: -0.3 })
    + txt(366, 759, 'Ändern', { size: 16, weight: 650, fill: W, opacity: 0.85, anchor: 'end' }),
    NACHT);

  // ====================== Zweiter Schlag · Nach dem Aufhänger ======================

  
  const BANNER = `<rect x="16" y="62" width="358" height="88" rx="14" fill="rgba(11,24,38,.74)"/>` + txt(34, 100, 'Sa 5. Dez · 15 Min. von Chur', { size: 19, weight: 700, fill: W }) + txt(34, 127, 'Skitour Dreibündenstein · noch 2 Plätze', { size: 13, fill: W, opacity: 0.85 });
  SCREENS.T4A_zsZA = () => ausschnitt(station({ ...S1 }), 560);
  SCREENS.T4A_zsZB = () => ausschnitt(station({ ...S1, schlag: true, kante: 'r13-3' }), 560);
  SCREENS.T4A_zsZC = () => ausschnitt(station({ ...S1, extra: BANNER }), 30);
  /** Schleife: Der Aufhänger beginnt von vorn. Der Pfeil ist eine Anmerkung im Heft, kein Teil der App. */
  SCREENS.T4A_heA = () => phone(station({ ...S1, extra: stroke('M228 350A40 40 0 1 1 195 322', { w: 6, profile: 'gleich', fill: W, wobble: 0.5, taper: [true, false] }) + winkel(197, 322, 'r', W, 11, 5) + kap(195, 452, 'BEGINNT VON VORN', { anchor: 'middle', fill: W }) }), NACHT);
  /** Läuft von selbst weiter: Die nächste Station schiebt sich herein, ohne dass jemand wischt. */
  SCREENS.T4A_heC = () => phone(
    img('r02', -200, 0, 390, 794) + `<rect x="188" y="0" width="4" height="794" fill="${NIGHT}"/>` + teilbild('r13-3', 192, 198)
    + shade(470, 750, 'rgba(11,24,38,0)', 'rgba(11,24,38,.88)')
    + stroke('M250 380H140', { w: 6, profile: 'gleich', fill: W, wobble: 0.5 }) + winkel(138, 380, 'l', W, 11, 5) + kap(195, 432, 'VON SELBST', { anchor: 'middle', fill: W })
    + weg({ ...LADINA, ink: W, i: 2 }) + leiste(true, 0), NACHT);

  // ====================== Der Schluss · Das nächste Treffen ======================

  /** Weg A: kein eigener Schluss, nur ein Knopf auf dem letzten Bild. */
  SCREENS.T4A_scA = () => phone(station({ foto: 'p03', i: 0, schlag: true, extra: dot(50, 616, 24, RED, 'sca') + txt(86, 623, 'Ich komm mit', { size: 20, weight: 700, fill: W, ls: -0.3 }) }), NACHT);
  /** Weg C: alles auf einmal. Graues Schema. */
  SCREENS.T4A_scC = () => phone(
    `<rect x="0" y="0" width="390" height="220" fill="${G2}"/>` + stroke('M40 170C110 120 160 190 230 110C270 70 320 100 350 60', { w: 4, profile: 'gleich', fill: G3, wobble: 0.6 })
    + bar(24, 244, 200, G3, 12) + [0, 1, 2].map((i) => `<rect x="${24 + i * 118}" y="276" width="106" height="46" rx="8" fill="${G2}"/>`).join('')
    + bar(24, 350, 110, G3) + [0, 1, 2].map((i) => `<circle cx="38" cy="${392 + i * 46}" r="13" fill="${G3}"/>` + bar(62, 382 + i * 46, 220 - i * 30, G2) + bar(62, 398 + i * 46, 140, G2)).join('')
    + bar(24, 532, 130, G3) + [0, 1, 2, 3].map((i) => `<rect x="${24 + i * 88}" y="556" width="78" height="104" rx="8" fill="${G2}"/>`).join('')
    + `<rect x="24" y="690" width="165" height="50" rx="25" fill="${G3}"/><rect x="201" y="690" width="165" height="50" rx="25" fill="${G2}"/>`
    + [0, 1, 2, 3, 4].map((i) => `<circle cx="${50 + i * 72.5}" cy="800" r="12" fill="${G3}"/>`).join(''), { bg: G });
  SCREENS.T4A_dabei = () => phone(schluss({ art: 'dabei', wo: 'ab Chur · 5 gehen · noch 1 Platz' }), TAG);
  SCREENS.T4A_schlussLeer = () => phone(schluss({ art: 'leer', ini: 'FB', name: 'Flurin B.', war: 'DAS WAR · DO 26. NOV', titel: 'Der Motor\nläuft wieder', zeilen: [['WO', 'Domat/Ems'], ['DAUER', 'drei Abende'], ['FÜR WEN', 'zuschauen erlaubt']], dabei: ['FB', 'GD', 'LB', 'MT'], gross: 'Noch nichts geplant.', klein: 'Die Schrauber sehen, dass du mitkommen würdest.', zahl: '5 von 7' }), TAG);
  SCREENS.T4A_schlussOhne = () => phone(schluss({ art: 'ohne', ini: 'SC', name: 'Seraina C.', war: 'SO IST ES · IM NOVEMBER', titel: 'Gitarre,\nseit einem Jahr', zeilen: [['WO', 'Chur'], ['FÜR WEN', 'wer drei Akkorde kann']], dabei: ['SC'], gross: 'Seraina sucht Leute\nzum Zusammenspielen.', klein: 'Seraina sieht, wer mitmachen würde. Mehr nicht.', zahl: '6 von 7' }), TAG);
  /** Nur der kleine Weg, als Streifen: die drei Wege der Entscheidung zum nächsten Treffen. */
  const wegStreifen = (o) => svg(390, 92, `<rect x="0" y="0" width="390" height="92" rx="12" fill="${NIGHT}"/>` + weg({ ...LADINA, ink: W, y: 44, i: 1, ...o }));
  SCREENS.T4A_ntWegA = () => wegStreifen({ leer: true, datum: '', nah: null });
  SCREENS.T4A_ntWegB = () => wegStreifen({ datum: '', nah: null });
  SCREENS.T4A_ntWegC = () => wegStreifen({});

  // ====================== Ton ======================

  const tonBild = (inner) => svg(300, 160, `<rect x="40" y="14" width="76" height="132" rx="11" fill="#fff" stroke="${INK}" stroke-width="2.2"/>` + inner);
  const bogen = (r, o = 1) => stroke(`M${150 + r * 0.5} ${80 - r * 0.87}A${r} ${r} 0 0 1 ${150 + r * 0.5} ${80 + r * 0.87}`, { w: 4, profile: 'gleich', fill: INK, wobble: 0.3, opacity: o });
  SCREENS.T4A_tonA = () => tonBild(bogen(16) + bogen(34) + bogen(52));
  SCREENS.T4A_tonB = () => tonBild(bar(52, 106, 52, INK, 6) + bar(52, 118, 36, INK, 6) + bogen(16, 0.25) + bogen(34, 0.25) + `<circle cx="226" cy="80" r="17" fill="none" stroke="${INK}" stroke-width="2"/>` + dot(226, 80, 6, RED, 'ton') + caps(226, 124, 'TIPP', { anchor: 'middle', size: 12.5, fill: INK3 }));
  SCREENS.T4A_tonC = () => tonBild(`<rect x="170" y="62" width="64" height="34" rx="17" fill="none" stroke="${INK}" stroke-width="2.2"/>` + dot(189, 79, 10, INK, 'sw') + caps(202, 124, 'STUMM-SCHALTER', { anchor: 'middle', size: 12.5, fill: INK3, ls: 0.5 }));

  // ====================== Rückmeldung ======================

  /** Schema, keine Messung: wie oft jemand nach dem Hochladen nachschaut. */
  SCREENS.T4A_nachschauen = () => {
    const X = (t) => 22 + (t * 596) / 430;
    const checks = [[4, 0, false], [21, 2, true], [40, 2, false], [55, 9, true], [90, 9, false], [125, 11, true], [200, 11, false], [290, 12, true], [430, 12, false]];
    const tick = (x, y, c) => `<path d="${brush(`M${f1(x)} ${y - 9}L${f1(x + 0.6)} ${y + 9}`, { w: 3.2, profile: 'gleich', step: 1.5, smooth: 0, wobble: 0.2, taperLen: 4, seed: Math.round(x) })}" fill="${c}"/>`;
    return svg(640, 206,
      kap(0, 12, 'MIT ZAHLEN: DER NACHMITTAG NACH DEM HOCHLADEN', { fill: INK3 })
      + stroke('M10 88H632', { w: 3, profile: 'gleich', fill: INK, wobble: 0.5 })
      + dot(X(0), 88, 6, INK, 'hoch')
      + checks.map(([t, n, neu]) => tick(X(t), 88, neu ? INK : G3) + herz(X(t), 56, 0.62, neu ? INK : G3) + txt(X(t), 40, String(n), { size: 14, weight: neu ? 750 : 500, anchor: 'middle', fill: neu ? INK : INK3 })).join('')
      + kap(X(0) - 12, 114, '12:10 GEZEIGT', { fill: INK3 }) + kap(X(430) + 10, 114, '19:20', { anchor: 'end', fill: INK3 })
      + kap(0, 148, 'INSCUNTER: EINE ANTWORT, EINMAL AM TAG', { fill: INK3 })
      + stroke('M10 182H632', { w: 3, profile: 'gleich', fill: INK, wobble: 0.5, seed: 5 })
      + dot(X(0), 182, 6, INK, 'hoch2') + tick(X(410), 182, INK)
      + txt(X(410) - 12, 170, '«Die meisten gingen bis zum Schluss. Drei kommen mit.»', { size: 14, weight: 700, anchor: 'end' }) + kap(X(410), 204, '19:00', { anchor: 'middle', fill: INK3 }),
    );
  };
  /** Weg A: Zahlen wie überall. Graues Schema. */
  SCREENS.T4A_rmA = () => phone(
    bar(24, 74, 120, G3) + txt(24, 150, '12 480', { size: 46, weight: 800, fill: INK2, ls: -1.5 }) + bar(24, 168, 90, G3)
    + [38, 64, 52, 96, 120, 84, 140].map((h, i) => `<rect x="${24 + i * 49}" y="${370 - h}" width="36" height="${h}" rx="5" fill="${i === 6 ? G3 : G2}"/>`).join('') + hair(24, 370, 366, G3)
    + [['412', 0], ['38', 1], ['12', 2]].map(([z, i]) => `<circle cx="42" cy="${430 + i * 62}" r="18" fill="${G3}"/>` + (i === 0 ? herz(42, 428 + i * 62, 0.8, '#fff') : '') + bar(74, 424 + i * 62, 120, G2) + txt(366, 436 + i * 62, z, { size: 20, weight: 750, fill: INK2, anchor: 'end' })).join('')
    + bar(24, 640, 150, G3) + bar(24, 664, 260, G2) + bar(24, 684, 220, G2)
    + [0, 1, 2, 3, 4].map((i) => `<circle cx="${50 + i * 72.5}" cy="800" r="12" fill="${G3}"/>`).join(''), { bg: G });
  /** Weg B: nur für die Person, als Bild. Der Weg ist dort kräftig, wo viele waren. Du bist der rote Punkt links. */
  SCREENS.T4A_rmB = () => {
    const y = 318;
    const d = ridge([{ x: 56, y, k: 't' }, { x: 300, y: y - 0.5, k: 't' }, { x: 338, y: y - 30, k: 'g' }, { x: 360, y, k: 't' }, { x: 372, y, k: 't' }]);
    return phone(
      kap(24, 80, 'DEIN REEL VON SAMSTAG', { fill: INK3 }) + txt(24, 128, 'Wie weit sie', { size: 30, weight: 780, ls: -1 }) + txt(24, 161, 'gegangen sind', { size: 30, weight: 780, ls: -1 })
      + dot(34, y, 12, RED, 'rmdu') + stroke(d, { w: 13, profile: (t) => 1 - 0.62 * t, taper: [false, false], fill: INK, wobble: 0.4 })
      + [['Anfang', 96], ['Bild 2', 176], ['Video 3', 256]].map(([t, x]) => dot(x, y, 3.2, W, 'rm' + x) + txt(x, y + 30, t, { size: 12, anchor: 'middle', fill: INK2 })).join('') + txt(340, y + 30, 'Schluss', { size: 12, anchor: 'middle', fill: INK2 })
      + txt(24, 398, 'Die meisten sind bis zum Schluss gegangen.', { size: 15 })
      + hair(24, 430, 366) + kap(24, 462, 'KOMMEN AM SAMSTAG MIT', { fill: INK3 })
      + ['LB', 'MR', 'SC'].map((p, i) => person(38 + i * 30, 496, 12, p, INK, W)).join('') + txt(126, 501, 'Luca, Mirjam und Seraina', { size: 15.5, weight: 650 })
      + txt(24, 552, '«Ich war noch nie auf einer Skitour.', { size: 15, fill: INK2 }) + txt(24, 574, 'Darf ich trotzdem mit?»', { size: 15, fill: INK2 }) + txt(24, 598, 'Seraina', { size: 13, weight: 650 })
      + txt(24, 700, 'Mehr kommt heute nicht.', { size: 13.5, fill: INK3 })
      + leiste(false, 2), TAG);
  };

  // ====================== Das Ende des Stroms ======================

  SCREENS.T4A_endlos = () => phone(
    bar(112, 70, 76, G3) + bar(202, 70, 76, G2) + `<path d="M168 330L238 374L168 418Z" fill="${G2}"/>`
    + [0, 1, 2].map((i) => `<circle cx="346" cy="${420 + i * 88}" r="23" fill="${G3}"/>` + bar(330, 452 + i * 88, 32, G3, 8)).join('')
    + `<circle cx="42" cy="722" r="18" fill="${G3}"/>` + bar(70, 716, 120, G3) + bar(24, 754, 250, G2)
    + `<rect x="0" y="790" width="390" height="54" fill="${G2}"/>` + winkel(195, 808, 'd', INK3, 8, 3) + winkel(195, 822, 'd', INK3, 8, 3), { bg: G });
  /** Nach dem letzten Reel: kein «mehr laden», sondern ein Schritt nach draussen. Ruhige Fläche, kein Berg. */
  SCREENS.T4A_ende = () => phone(
    kap(24, 80, '7 VON 7 · HEUTE', { fill: INK3 })
    + txt(24, 170, "Das war's\nfür heute.", { size: 50, weight: 800, ls: -2, lh: 50 })
    + txt(24, 256, 'Neues kommt morgen.', { size: 16, fill: INK2 })
    + hair(24, 330, 366) + kap(24, 364, 'VORHIN GEMERKT', { fill: INK3 })
    + txt(24, 406, 'Bouldern, heute 18:15', { size: 27, weight: 780, ls: -0.8 })
    + txt(24, 432, 'Chur · Andri, Luca und Mirjam gehen', { size: 14.5, fill: INK2 })
    + dot(52, 520, 26, RED, 'ctaE') + txt(92, 528, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
    + txt(366, 528, 'Heute nicht', { size: 21, weight: 700, fill: INK2, anchor: 'end', ls: -0.3 })
    + hair(24, 640, 366) + txt(24, 676, 'Dein nächstes Treffen', { size: 13, fill: INK3 }) + txt(24, 700, 'Sa 5. Dez · 06:42 · Skitour', { size: 17, weight: 680 })
    + leiste(false, 0, ''), TAG);
  /** Warum steht etwas da: sieben Zeilen, jede mit ihrem Grund. Schema, kein Bildschirm. */
  SCREENS.T4A_stapelNah = () => {
    const rows = [['r07', 'Bouldern nach Feierabend', 'heute 18:15 · deine Gruppe'], ['r03', 'Schrauber-Abend', 'heute 19:00 · 6 km von dir'], ['r02', 'Skitour Dreibündenstein', 'Sa 06:42 · deine Gruppe'], ['r14', 'Ausfahrt über den Pass', 'So 10:00 · 6 km von dir'], ['r04-2', 'Capuns kochen', 'So 17:00 · Chur'], ['r08', 'Spielabend', 'Mo 19:30 · Chur'], ['r12-poster', 'Töpfern', 'Mi 18:30 · neu für dich']];
    return svg(300, 590, kap(0, 14, 'NACH NÄHE, MIT GRUND', { fill: INK3 }) + rows.map(([f, t, g], i) => {
      const y = 30 + i * 78;
      return txt(0, y + 38, String(i + 1), { size: 17, weight: 700 }) + bild(f, 24, y, 46, 62, 6) + txt(84, y + 26, t, { size: 14, weight: 650, ls: -0.1 }) + txt(84, y + 47, g, { size: 12.5, fill: INK2 }) + (i < 6 ? hair(84, y + 70, 300) : '');
    }).join('') + txt(0, 584, 'Dann ist Schluss für heute.', { size: 12.5, weight: 600, fill: INK2 }));
  };

  // ====================== Keine Insta-Kopie ======================

  /** Ein namenloses, allgemeines Feed-Muster. Keine bestimmte App. */
  SCREENS.T4A_feedMuster = () => phone(
    bar(112, 70, 76, G3) + bar(202, 70, 76, G2) + `<path d="M168 330L238 374L168 418Z" fill="${G2}"/>`
    + [0, 1, 2, 3].map((i) => {
      const y = 380 + i * 84;
      return `<circle cx="346" cy="${y}" r="23" fill="${G3}"/>` + (i === 0 ? herz(346, y - 2, 1.05, '#fff') : i === 1 ? `<rect x="334" y="${y - 10}" width="24" height="18" rx="6" fill="#fff"/>` : i === 2 ? `<path d="M336 ${y + 6}L346 ${y - 10}L356 ${y + 6}Z" fill="#fff"/>` : bar(336, y - 4, 20, '#fff', 8))
        + (i < 3 ? txt(346, y + 42, ['412', '38', '12'][i], { size: 14, weight: 700, anchor: 'middle', fill: INK2 }) : '');
    }).join('')
    + `<circle cx="42" cy="690" r="18" fill="${G3}"/>` + bar(70, 684, 120, G3) + `<rect x="204" y="678" width="70" height="26" rx="13" fill="${G3}"/>` + bar(24, 722, 250, G2) + bar(24, 742, 180, G2)
    + [0, 1, 2, 3].map((k) => `<circle cx="${177 + k * 12}" cy="770" r="3.4" fill="${k === 1 ? INK3 : G3}"/>`).join('')
    + `<rect x="0" y="790" width="390" height="54" fill="#fff"/>` + [0, 1, 3, 4].map((i) => `<circle cx="${44 + i * 75.5}" cy="817" r="11" fill="${G3}"/>`).join('')
    + `<rect x="173" y="799" width="44" height="36" rx="10" fill="${INK3}"/><path d="M195 808V826M186 817H204" stroke="#fff" stroke-width="3"/>`, { bg: G });
})();
