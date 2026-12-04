/* Teil 4 · Das Profil. Folgen, Freunde und das Profil, das mitwächst.
   Die Landschaft (landschaft, LICHT_STUFEN) und die Leiste (dreiOrte) liegen in kit.js, weil auch andere Teile sie brauchen. */
(() => {
  const W = WHITE, G = '#E3E9EF', G2 = '#C9D4DE', G3 = '#9FB0C0';
  const bar = (x, y, w, f = G2, h = 9) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>`;
  const box = (x, y, w, h, r = 10, f = G) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const ring = (x, y, r = 17, c = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="1.6"/>`;
  const foto = (name, x, y, w, h, r = 10) => img(name, x, y, w, h, `clip-path="inset(0 round ${r})"`);
  const haken = (x, y, c = W, s = 1) => stroke(`M${x - 6 * s} ${y}L${x - 1.5 * s} ${y + 5 * s}L${x + 7 * s} ${y - 6 * s}`, { w: 2.6 * s, profile: 'gleich', step: 1, smooth: 1, fill: c, taperLen: 3 });
  const num = (x, y, k) => `<circle cx="${x}" cy="${y}" r="11.5" fill="#fff" stroke="${INK}" stroke-width="1.5"/>` + txt(x, y + 4.5, k, { size: 13, weight: 700, anchor: 'middle' });

  const AB = PROFIL_AB;
  /** Das Profil liegt in kit.js (profilSeite), weil das Reel und der Aufbau es auch zeigen. */
  const profil = profilSeite;
  const P = (o) => () => phone(profil(o));

  // ---------- vier Sichten ----------
  SCREENS.PR_fremd = P({ sicht: 'alle' });
  SCREENS.PR_folgt = P({ sicht: 'folgt' });
  SCREENS.PR_freund = P({ sicht: 'freund' });
  SCREENS.PR_ich = P({ sicht: 'ich' });

  // ---------- die Form: drei Wege ----------
  SCREENS.PR_formA = () => phone(
    `<circle cx="66" cy="118" r="38" fill="${G2}"/>` + [0, 1, 2].map((k) => box(140 + k * 78, 96, 56, 22, 6, G2) + bar(146 + k * 78, 128, 44, G)).join('')
    + bar(24, 178, 150, G2, 11) + bar(24, 198, 240, G) + bar(24, 214, 190, G)
    + box(24, 240, 166, 36, 9, G3) + box(200, 240, 166, 36, 9, G)
    + [0, 1, 2, 3, 4].map((k) => `<circle cx="${52 + k * 70}" cy="326" r="26" fill="none" stroke="${G2}" stroke-width="3"/>`).join('')
    + Array.from({ length: 12 }, (_, k) => box(2 + (k % 3) * 130, 376 + Math.floor(k / 3) * 130, 126, 126, 0, k % 4 === 1 ? G2 : G)).join('')
    + `<rect x="0" y="786" width="390" height="58" fill="#fff"/>` + hair(0, 786, 390) + [0, 1, 2, 3, 4].map((k) => (k === 2 ? box(177, 800, 36, 30, 8, G3) : `<circle cx="${39 + k * 78}" cy="815" r="10" fill="${G3}"/>`)).join(''),
  );
  SCREENS.PR_formB = P({ sicht: 'alle' });
  SCREENS.PR_formC = () => {
    const zeilen = [['SA 28. NOV', 'Skitour Brambrüesch', 'mit Nina, Luca, Andri'], ['SA 21. NOV', 'Skitour Feldis', 'mit Nina und Mirjam'], ['MI 11. NOV', 'Capuns kochen', 'mit Maria, Gian und fünf anderen'], ['SA 3. OKT', 'Herbstrunde am See', 'mit Luca und Flurin'], ['SA 12. SEP', 'Paddeln im Rhein', 'mit den Rhein-Paddlern'], ['SO 30. AUG', 'Lismi-Nachmittag', 'mit der Strickrunde']];
    return phone(
      person(46, 104, 22, 'LD', INK, W) + txt(80, 102, 'Ladina D.', { size: 27, weight: 780, ls: -0.9 }) + txt(80, 124, 'Chur · leitet die Frühschicht', { size: 14, fill: INK2 })
      + hair(24, 156, 366) + `<path d="M40 178V700" stroke="${INK}" stroke-width="1.4"/>`
      + zeilen.map(([t, was, wer], i) => { const y = 196 + i * 88; return `<circle cx="40" cy="${y + 16}" r="5" fill="${INK}"/>` + caps(62, y, t, { fill: INK3 }) + txt(62, y + 24, was, { size: 18, weight: 700, ls: -0.3 }) + txt(62, y + 44, wer, { size: 13, fill: INK2 }); }).join('')
      + dreiOrte(0, { bg: W }),
    );
  };

  // ---------- Anatomie ----------
  SCREENS.PR_anatomie = () => phone(profil({ sicht: 'freund' })
    + num(352, 120, '1') + num(40, 318, '2') + num(150, 316, '3') + num(247, 330, '4') + num(352, 336, '5') + num(352, 496, '6') + num(190, 441, '7') + num(352, 574, '8') + num(352, 716, '9'));

  // ---------- sechs Stufen Licht ----------
  const ZL = ['', 'rund 800 folgen', 'rund 8000 folgen', 'rund 80 000 folgen', 'rund 800 000 folgen', 'rund 1,2 Millionen folgen'];
  ZL.forEach((z, i) => { SCREENS['PR_stufe' + i] = P({ sicht: 'alle', stufe: i, zeile: z }); });

  // ---------- drei ehrliche Profile ----------
  SCREENS.PR_neu = P({ sicht: 'alle', stufe: 0, treffen: 1, seed: 3, name: 'Seraina C.', ini: 'SC', unter: 'Chur · neu hier', zeile: '', naechstes: null, foto: 'r13-1' });
  SCREENS.PR_draussen = P({ sicht: 'alle', stufe: 0, treffen: 300, seed: 5, name: 'Reto M.', ini: 'RM', unter: 'Trin · leitet die Rhein-Paddler', zeile: '', naechstes: ['Mi 9. Dez · 18:15', 'Feierabendrunde am Crestasee', 'Raum Flims · 5 von 8 frei'], foto: 'p03' });
  SCREENS.PR_million = P({ sicht: 'alle', stufe: 5, treffen: 9, seed: 9, name: 'Mia K.', ini: 'MK', unter: 'Ilanz', zeile: 'rund 1,2 Millionen folgen', naechstes: ['Sa 12. Dez · 05:30', 'Sonnenaufgang Piz Mundaun', 'Raum Ilanz · Plätze per Los'], foto: 'r07' });

  // ---------- mehr Bild, weniger Text: drei Wege mit derselben Person ----------
  SCREENS.PR_bildA = P({ sicht: 'alle', alt: true });
  SCREENS.PR_bildB = P({ sicht: 'alle' });
  /** Weg C: oben läuft das neueste Reel, ohne Ton. */
  SCREENS.PR_bildC = () => phone(profil({ sicht: 'alle' })
    + `<rect x="24" y="58" width="342" height="3" rx="1.5" fill="#fff" opacity=".38"/><rect x="24" y="58" width="128" height="3" rx="1.5" fill="#fff"/>`
    + `<g transform="translate(340 252)" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M-9 -4H-5L1 -9V9L-5 4H-9Z" fill="#fff" stroke="none"/><path d="M5 -5L13 5M13 -5L5 5"/></g>`);

  // ---------- das Tal ----------
  SCREENS.PR_talA = P({ sicht: 'ich' });
  SCREENS.PR_talB = P({ sicht: 'alle', taeler: [3, 5] });
  SCREENS.PR_talC = P({ sicht: 'ich', taeler: [5], zeile: 'Das Tal siehst nur du.' });
  /** Wann ein Tal entsteht, und wie es sich wieder füllt. Vier Mal dieselbe kurze Linie. */
  SCREENS.PR_talRegel = () => {
    const w = 229, h = 112, g = 28;
    const fall = [
      [{ treffen: 5, du: 'gipfel' }, 'Zugesagt und dabei', 'Ein Gipfel, sobald jemand bestätigt.'],
      [{ treffen: 4 }, 'Abgesagt, auch spät', 'Nichts. Absagen kostet nichts.'],
      [{ treffen: 5, taeler: [4] }, 'Zugesagt, nicht gekommen', 'Ein Tal. Siehst nur du.'],
      [{ treffen: 6, gefuellt: [4], du: 'gipfel' }, 'Wieder dabei', 'Das Tal füllt sich, ein neuer Gipfel.'],
    ];
    return svg(1000, h + 50, fall.map(([o, a, b], i) => {
      const x = i * (w + g);
      return bandBild(x, 0, w, h, { stufe: 0, seed: 41, lw: 3, rd: 7, talTiefe: 0.2, ...o }) + txt(x, h + 22, a, { size: 13.5, weight: 700 }) + txt(x, h + 40, b, { size: 12, fill: INK2 })
        + (i < 3 ? `<path d="M${x + w + 7} ${h / 2}h13M${x + w + 15} ${h / 2 - 5}l5 5l-5 5" fill="none" stroke="${INK3}" stroke-width="1.3" stroke-linecap="round"/>` : '');
    }).join(''));
  };

  // ---------- Zeichnungen: die Landschaft allein ----------
  const rahmen = (x, y, w, h, r = 8) => `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h - 1}" rx="${r}" fill="none" stroke="${HAIR}" stroke-width="1"/>`;
  const bandBild = (x, y, w, h, o) => landschaft(x, y, w, h, { rx: 8, ...o }) + rahmen(x, y, w, h);

  /** Zwei Achsen: nach rechts mehr Follower (Licht), nach oben mehr draussen (Berge). */
  SCREENS.PR_achsen = () => {
    const x0 = 148, cw = 268, ch = 92, gx = 16, gy = 12, y0 = 34;
    const sp = [[0, 'unter 100 Follower'], [2, 'rund 8000 Follower'], [5, 'über 1 Million Follower']], ze = [[300, 'über 300 Treffen'], [40, '40 Treffen'], [3, '3 Treffen']];
    let s = '';
    sp.forEach(([st, t], c) => { s += txt(x0 + c * (cw + gx) + cw / 2, 20, t, { size: 12.5, weight: 650, anchor: 'middle' }); });
    ze.forEach(([n, t], r) => {
      const y = y0 + r * (ch + gy); s += txt(x0 - 16, y + ch / 2 + 4, t, { size: 12.5, weight: 650, anchor: 'end' });
      sp.forEach(([st], c) => { s += bandBild(x0 + c * (cw + gx), y, cw, ch, { stufe: st, treffen: n, seed: 20 + r * 3, du: 'gipfel', rd: 5.5, lw: 3 }); });
    });
    const yb = y0 + 3 * ch + 2 * gy + 24;
    s += `<path d="M${x0} ${yb - 6}H${x0 + 3 * cw + 2 * gx - 8}" stroke="${INK}" stroke-width="1.2"/><path d="M${x0 + 3 * cw + 2 * gx - 16} ${yb - 11}l9 5l-9 5" fill="none" stroke="${INK}" stroke-width="1.2"/>`
      + txt(x0, yb + 12, 'mehr Follower: das Licht ändert sich', { size: 12.5, fill: INK2 })
      + `<path d="M22 ${y0 + 3 * ch + 2 * gy}V${y0 + 8}" stroke="${INK}" stroke-width="1.2"/><path d="M17 ${y0 + 16}l5 -9l5 9" fill="none" stroke="${INK}" stroke-width="1.2"/>`
      + `<text transform="translate(40 ${y0 + 3 * ch + 2 * gy}) rotate(-90)" font-size="12.5" fill="${INK2}">mehr draussen: die Berge wachsen</text>`;
    return svg(1000, yb + 20, s);
  };

  /** Die drei Wege der Entscheidung, je mit denselben zwei Menschen nebeneinander. */
  const zwei = (mia, reto) => () => svg(400, 182,
    bandBild(0, 0, 194, 126, { ...mia, seed: 9, du: 'gipfel', rd: 6, lw: 2.8 }) + txt(0, 146, 'Mia K.', { size: 13.5, weight: 700 }) + txt(0, 163, 'rund 1,2 Millionen Follower', { size: 12, fill: INK2 }) + txt(0, 178, '9 Treffen', { size: 12, fill: INK2 })
    + bandBild(206, 0, 194, 126, { ...reto, seed: 5, du: 'gipfel', rd: 6, lw: 2.8 }) + txt(206, 146, 'Reto M.', { size: 13.5, weight: 700 }) + txt(206, 163, 'unter 100 Follower', { size: 12, fill: INK2 }) + txt(206, 178, 'über 300 Treffen', { size: 12, fill: INK2 }));
  SCREENS.PR_stufenA = zwei({ stufe: 5, treffen: 300 }, { stufe: 0, treffen: 1 });
  SCREENS.PR_stufenB = zwei({ stufe: 0, treffen: 9 }, { stufe: 0, treffen: 300 });
  SCREENS.PR_stufenC = zwei({ stufe: 5, treffen: 9 }, { stufe: 0, treffen: 300 });

  /** Wie die Berge wachsen. */
  SCREENS.PR_berge = () => {
    const w = 152, h = 104, g = 17.6;
    return svg(1000, 150, [[1, '1 Treffen', 'ein erster Hügel'], [3, '3 Treffen', 'jedes ein Gipfel'], [6, '6 Treffen', 'eine Kette'], [25, '25 Treffen', 'zwei Ketten'], [100, '100 Treffen', 'drei Ketten'], [300, 'über 120', 'vier Ketten']].map(([n, a, b], i) => {
      const x = i * (w + g); return bandBild(x, 0, w, h, { stufe: 0, treffen: n, seed: 30 + i, lw: 2.6 }) + txt(x, h + 20, a, { size: 13, weight: 700 }) + txt(x, h + 37, b, { size: 11.5, fill: INK3 });
    }).join(''));
  };

  /** Wo dein Punkt steht, wenn kein offenes Treffen ihn als Knopf braucht. */
  SCREENS.PR_punkt = () => {
    const w = 316, h = 150, g = 26;
    return svg(1000, 204, [[null, null, 'Du folgst ihr', 'Kein Punkt. Folgen bringt dich nicht in ihre Landschaft.'], ['grat', ['NC', 'LB', 'AC'], 'Ihr wart zusammen draussen', 'Dein Punkt steht auf einem gemeinsamen Gipfel.'], ['gipfel', null, 'Dein eigenes Profil', 'Dein Punkt steht auf deinem jüngsten Gipfel.']].map(([du, fr, a, b], i) => {
      const x = i * (w + g); return bandBild(x, 0, w, h, { stufe: 3, treffen: 23, seed: 7, du, freunde: fr, rf: 9.5, rd: 12, lw: 3.6 }) + txt(x, h + 24, a, { size: 14.5, weight: 700 }) + txt(x, h + 43, b, { size: 12.5, fill: INK2 });
    }).join(''));
  };

  // ---------- Folgen und Freunde ----------
  /** Zwei Kreise: alle (auch Follower) und Freunde. */
  SCREENS.PR_kreise = () => {
    const cx = 250, cy = 150;
    const zeile = (x, y, t, o = {}) => txt(x, y, t, { size: 13, fill: INK2, ...o });
    return svg(1000, 300,
      `<circle cx="${cx}" cy="${cy}" r="146" fill="#F3F6F9" stroke="${HAIR}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="68" fill="#fff" stroke="${INK}" stroke-width="1.6"/>`
      + person(cx, cy, 17, 'LD', INK, W)
      + [[-38, -30, 'NC'], [36, -34, 'LB'], [-30, 36, 'AC'], [40, 30, 'MS']].map(([dx, dy, ini]) => person(cx + dx, cy + dy, 10, ini, INK2, W)).join('')
      + (() => { const r = rng(4); let s = ''; for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, rr = 80 + r() * 58; s += `<circle cx="${f1(cx + Math.cos(a) * rr)}" cy="${f1(cy + Math.sin(a) * rr)}" r="${f1(1.6 + r() * 1.2)}" fill="${INK3}" opacity=".7"/>`; } return s; })()
      + `<path d="M${cx + 104} ${cy - 104}L470 34" stroke="${INK3}" stroke-width="1"/><path d="M${cx + 52} ${cy + 44}L470 196" stroke="${INK3}" stroke-width="1"/>`
      + caps(482, 30, 'ALLE, AUCH FOLLOWER') + txt(482, 54, 'Folgen ist einseitig und braucht kein Ja.', { size: 15, weight: 650 })
      + zeile(482, 76, 'Sehen: Name und Gemeinde, Bilder und Reels, die Landschaft,') + zeile(482, 94, 'offene Treffen, die sie selbst ausschreibt.')
      + zeile(482, 116, 'Folgen schliesst nichts auf. Es ist ein Lesezeichen.', { fill: INK3 })
      + caps(482, 192, 'FREUNDE') + txt(482, 216, 'Freundschaft ist gegenseitig und entsteht draussen.', { size: 15, weight: 650 })
      + zeile(482, 238, 'Sehen dazu: die nächsten Abenteuer, mit wem sie unterwegs ist,') + zeile(482, 256, 'die gemeinsame Geschichte. Können direkt schreiben und einladen.')
      + zeile(482, 278, 'Keine dritte Stufe, keine Listen, keine «engen Freunde».', { fill: INK3 }));
  };

  SCREENS.PR_gernwieder = () => {
    const leute = [['NC', 'Nina C.', true], ['LB', 'Luca B.', false], ['AC', 'Andri C.', false], ['MS', 'Mirjam S.', false]];
    return phone(
      caps(24, 84, 'GESTERN · SKITOUR DREIBÜNDENSTEIN', { fill: INK3 }) + txt(24, 138, 'Gern wieder?', { size: 38, weight: 780, ls: -1.3 })
      + txt(24, 168, 'Nur du siehst, wen du antippst.', { size: 15, fill: INK2 })
      + leute.map(([ini, name, an], i) => { const y = 236 + i * 76; return hair(24, y - 38, 366) + person(46, y, 20, ini, INK, W) + txt(80, y + 6, name, { size: 19, weight: 650, ls: -0.3 }) + (an ? `<circle cx="344" cy="${y}" r="17" fill="${INK}"/>` + haken(344, y) : ring(344, y)); }).join('')
      + hair(24, 502, 366)
      + txt(24, 544, 'Sagt ihr es beide, seid ihr Freunde.\nSonst passiert nichts, und niemand\nerfährt davon.', { size: 15, fill: INK2, lh: 22 })
      + txt(24, 680, 'Fertig', { size: 21, weight: 700, ls: -0.3 }) + txt(366, 680, 'Später', { size: 15, weight: 600, fill: INK3, anchor: 'end' })
      + dreiOrte(1, { bg: W }),
    );
  };
  SCREENS.PR_beide = () => phone(
    landschaft(0, 0, 390, 300, { stufe: 0, treffen: 6, seed: 12, freunde: ['NC'], du: 'grat', rf: 14, lw: 6.5 })
    + caps(24, 352, 'HEUTE', { fill: INK3 }) + txt(24, 404, 'Nina und du:\ngern wieder.', { size: 38, weight: 780, ls: -1.3, lh: 42 })
    + txt(24, 496, 'Ihr seht jetzt, was die andere als\nNächstes vorhat, und könnt euch\ndirekt schreiben.', { size: 15, fill: INK2, lh: 22 })
    + hair(24, 588, 366) + caps(24, 616, 'NINA HAT VOR', { fill: INK3 }) + txt(24, 650, 'Do 10. Dez', { size: 15, weight: 700 }) + txt(112, 650, 'Bouldern nach Feierabend', { size: 15 })
    + txt(24, 680, 'So 20. Dez', { size: 15, weight: 700 }) + txt(112, 680, 'Schlitteln Brambrüesch', { size: 15 })
    + dreiOrte(1, { bg: W }),
  );
  SCREENS.PR_code = () => {
    const r = rng(77); let m = '';
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) { const ecke = (i < 2 && j < 2) || (i < 2 && j > 6) || (i > 6 && j < 2); if (ecke || r() > 0.52) m += dot(99 + j * 24, 300 + i * 24, ecke ? 9 : 7.5, INK, 'c' + i + '-' + j); }
    return phone(
      caps(24, 84, 'ICH · FREUNDE', { fill: INK3 }) + txt(24, 138, 'Ihr kennt euch\nschon?', { size: 38, weight: 780, ls: -1.3, lh: 42 })
      + txt(24, 222, 'Zeig dein Zeichen jemandem,\nder neben dir steht.', { size: 15, fill: INK2, lh: 22 })
      + `<rect x="66" y="268" width="258" height="258" rx="14" fill="none" stroke="${HAIR}" stroke-width="1"/>` + m
      + txt(195, 562, 'Gilt zwei Minuten und nur von Telefon zu Telefon.', { size: 13, fill: INK3, anchor: 'middle' })
      + hair(24, 610, 366) + txt(24, 652, 'Zeichen einer anderen Person lesen', { size: 17, weight: 700, ls: -0.2 })
      + dreiOrte(2, { bg: W }),
    );
  };
  SCREENS.PR_anfragen = () => phone(
    bar(24, 82, 120, G3, 12) + txt(366, 92, '1 284 offen', { size: 13, fill: INK3, anchor: 'end' })
    + [0, 1, 2, 3, 4, 5, 6].map((k) => { const y = 150 + k * 82; return `<circle cx="50" cy="${y}" r="24" fill="${G2}"/>` + bar(88, y - 12, 96 + (k * 23) % 50, G2, 10) + bar(88, y + 6, 70, G) + box(232, y - 15, 62, 30, 8, G3) + box(302, y - 15, 62, 30, 8, G); }).join('')
    + `<rect x="0" y="786" width="390" height="58" fill="#fff"/>` + hair(0, 786, 390) + [0, 1, 2, 3, 4].map((k) => `<circle cx="${39 + k * 78}" cy="815" r="10" fill="${G3}"/>`).join(''),
  );

  // ---------- die nächsten drei Abenteuer ----------
  SCREENS.PR_dreiNie = P({ sicht: 'freund', abenteuer: false, kommend: 0, zeile: 'Ihr wart viermal zusammen draussen' });
  SCREENS.PR_dreiAlle = P({ sicht: 'alle', abenteuer: AB, abTitel: 'DIE NÄCHSTEN ABENTEUER', kommend: 3 });
  SCREENS.PR_freigabe = () => {
    const leute = ['NC', 'LB', 'AC', 'MS', 'GR', 'FT', 'SB', 'JW'];
    return phone(
      caps(24, 84, 'ICH · NÄCHSTE ABENTEUER', { fill: INK3 }) + txt(24, 138, 'Das sehen\n14 Freunde.', { size: 38, weight: 780, ls: -1.3, lh: 42 })
      + txt(24, 222, 'Sonst niemand. Auch nicht, wer dir folgt.', { size: 15, fill: INK2 })
      + leute.map((ini, i) => person(42 + i * 39, 276, 16, ini, INK, W)).join('') + txt(42 + 8 * 39 - 12, 282, '+6', { size: 15, weight: 650, fill: INK3 })
      + txt(24, 326, 'Alle 14 ansehen', { size: 14, weight: 650 })
      + hair(24, 356, 366)
      + AB.map(([tag, was], i) => { const y = 400 + i * 66; const an = i < 2; return txt(24, y - 6, tag, { size: 15, weight: 700 }) + txt(24, y + 16, was, { size: 15, fill: an ? INK : INK3 }) + (an ? `<circle cx="344" cy="${y}" r="15" fill="${INK}"/>` + haken(344, y, W, 0.9) : ring(344, y, 15, INK3)) + hair(24, y + 36, 366); }).join('')
      + txt(24, 600, 'Den genauen Treffpunkt sieht nur,\nwer zugesagt hat.', { size: 13.5, fill: INK3, lh: 20 })
      + txt(24, 690, 'So zeigen', { size: 21, weight: 700, ls: -0.3 }) + txt(366, 690, 'Nichts zeigen', { size: 15, weight: 600, fill: INK3, anchor: 'end' })
      + dreiOrte(2, { bg: W }),
    );
  };

  // ---------- die Zahl ----------
  const kopf = (inner) => () => svg(390, 150, `<rect x="0.5" y="0.5" width="389" height="149" rx="14" fill="#fff" stroke="${HAIR}" stroke-width="1"/>` + person(46, 50, 22, 'MK', INK, W) + txt(80, 48, 'Mia K.', { size: 27, weight: 780, ls: -0.9 }) + txt(80, 70, 'Ilanz', { size: 14, fill: INK2 }) + inner);
  SCREENS.PR_zahlA = kopf([['1 204 381', 'Follower'], ['212', 'folgt sie'], ['48', 'Beiträge']].map(([z, t], i) => txt(24 + i * 128, 114, z, { size: 21, weight: 780, ls: -0.5 }) + txt(24 + i * 128, 132, t, { size: 12, fill: INK3 })).join(''));
  SCREENS.PR_zahlB = kopf(txt(24, 118, 'rund 1,2 Millionen folgen', { size: 14.5, fill: INK3 }));
  SCREENS.PR_zahlC = kopf(txt(24, 118, 'Die Sternennacht sagt es.', { size: 14.5, fill: G3 }));

  // ---------- wenn eine Million zuschaut ----------
  SCREENS.PR_ansturm = () => phone(
    caps(24, 84, 'TREFFEN VON MIA K.', { fill: INK3 }) + txt(24, 138, 'Sonnenaufgang\nPiz Mundaun', { size: 36, weight: 780, ls: -1.2, lh: 40 })
    + txt(24, 214, 'Sa 12. Dez · 05:30 · Raum Ilanz', { size: 15, fill: INK2 })
    + hair(24, 244, 366) + caps(24, 276, 'PLÄTZE', { fill: INK3 }) + txt(24, 308, '8 Plätze', { size: 24, weight: 780, ls: -0.7 })
    + txt(24, 338, '3 gingen an Freunde und die Gruppe.\nUm die anderen 5 entscheidet das Los.\nEiner davon geht an jemanden,\nder zum ersten Mal mitkommt.', { size: 15, fill: INK2, lh: 22 })
    + hair(24, 436, 366) + caps(24, 468, 'SO GEHT ES', { fill: INK3 })
    + txt(24, 500, 'Melde dich bis Donnerstag, 20 Uhr.', { size: 17, weight: 700, ls: -0.2 })
    + txt(24, 526, 'Wann du dich meldest, spielt keine Rolle.\nAm Freitag wissen alle Bescheid.', { size: 15, fill: INK2, lh: 22 })
    + dot(46, 612, 20, RED, 'ansturm') + txt(78, 619, 'Ich wäre dabei', { size: 21, weight: 700, ls: -0.3 })
    + txt(24, 690, 'Kein Zähler, wie viele sich gemeldet haben.', { size: 13, fill: INK3 })
    + dreiOrte(0, { bg: W }),
  );
  SCREENS.PR_ansturmZeit = () => {
    const y = 46, xs = [40, 330, 620, 900];
    const lab = (x, a, b, c) => caps(x, y + 34, a, { anchor: 'middle', size: 11 }) + txt(x, y + 56, b, { size: 13.5, weight: 650, anchor: 'middle' }) + txt(x, y + 75, c, { size: 12, fill: INK3, anchor: 'middle' });
    return svg(1000, 130, `<path d="M${xs[0]} ${y}H${xs[3]}" stroke="${INK}" stroke-width="1.6"/>` + xs.map((x, i) => `<circle cx="${x}" cy="${y}" r="${i === 2 ? 8 : 5}" fill="${i === 2 ? INK : '#fff'}" stroke="${INK}" stroke-width="1.6"/>`).join('')
      + lab(xs[0] + 40, 'MONTAG', 'Freunde und Gruppe', 'sehen das Treffen zuerst') + lab(xs[1], 'MITTWOCH', 'Die Region', 'kann sich melden, ohne Eile')
      + lab(xs[2], 'DONNERSTAG, 20 UHR', 'Das Los', 'unter allen, die sich gemeldet haben') + lab(xs[3] - 40, 'FREITAG', 'Alle wissen Bescheid', 'auch wer keinen Platz hat'));
  };
})();
