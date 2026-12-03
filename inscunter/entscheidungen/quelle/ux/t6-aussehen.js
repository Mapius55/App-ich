// Teil 6 · Aussehen. Skizzen und Schaubilder.
// Alle Kontrastwerte werden hier gerechnet (WCAG 2, relative Leuchtdichte), nicht abgeschrieben.
// Alle gezeichneten Zeichen sind Platzhalter: Der Auftraggeber zeichnet sie am Schluss von Hand.
(() => {
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const kontrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const k1 = (a, b) => kontrast(a, b).toFixed(1).replace('.', ',');

  // Die 15 Farbsätze aus dem Logo-Handbuch: Name, Grund, Strich, Punkt.
  const SATZ = [
    ['Bergweg', '#FFFFFF', '#1B2A3A', '#E2553F'], ['Schneestange', '#F3F6F8', '#1F2B37', '#D9530C'], ['Haltestelle', '#F2C230', '#1F2328', '#B3261E'],
    ['Arvenstube', '#7D5232', '#F4ECE2', '#FFB089'], ['Schiefer nach Regen', '#3C444B', '#CFD6DB', '#F0B552'], ['Gletschermilch', '#86BCB9', '#12343B', '#9C2F1C'],
    ['Lärchen im Oktober', '#D4952A', '#271D12', '#7A1E12'], ['Föhnfenster', '#B9C8D6', '#2B3949', '#B5480F'], ['Hochnebel', '#D7DCE0', '#4A545F', '#A24F00'],
    ['Sternennacht', '#0B1020', '#C9D4E6', '#FFD36E'], ['Alpenrose', '#F2F5F1', '#1F3A2C', '#D6336C'], ['Bergeller Granit', '#C3BFBA', '#2A2725', '#1E6B5C'],
    ['Sgraffito', '#E3E6E6', '#38332F', '#A8372A'], ['Rheinschlucht', '#2F5C61', '#E9F1F0', '#F2A65A'], ['Maiensäss', '#4A3A2C', '#EBE0CD', '#9CC46B'],
  ];
  const satz = (n) => SATZ.find((s) => s[0] === n);
  const P = {
    hell: { bg: '#FFFFFF', ink: '#1B2A3A', ink2: '#3D5670', ink3: '#5D7186', hair: '#D6DFE7', dot: '#E2553F' },
    dunkel: { bg: '#0B1826', ink: '#FFFFFF', ink2: '#C9D4E6', ink3: '#9AA9B8', hair: '#24364B', dot: '#FF7A66' },
    foehn: { bg: '#B9C8D6', ink: '#2B3949', ink2: '#33445A', ink3: '#3F5166', hair: '#9DB0C2', dot: '#B5480F' },
  };
  const glyph = [
    (x, y, c) => `<path d="M${x - 6} ${y - 9}L${x + 9} ${y - 1}L${x - 6} ${y + 7}Z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
    (x, y, c) => stroke(ridge([{ x: x - 13, y: y + 5, k: 't' }, { x: x + 3, y: y - 9, k: 'g' }, { x: x + 13, y: y + 5, k: 't' }]), { w: 3, profile: 'gleich', wobble: 0.2, step: 1, smooth: 1, taperLen: 4, fill: c }),
    (x, y, c) => `<circle cx="${x}" cy="${y - 1}" r="7" fill="none" stroke="${c}" stroke-width="2"/>`,
  ];
  const leiste = (p, an = 1) => hair(0, 750, 390, p.hair) + ['Entdecken', 'Treffen', 'Ich'].map((w, i) => { const x = 75 + i * 120; const a = i === an; return glyph[i](x, 786, a ? p.ink : p.ink3) + txt(x, 814, w, { size: 12.5, weight: a ? 700 : 500, fill: a ? p.ink : p.ink3, anchor: 'middle' }); }).join('');

  // ---------- Derselbe Bildschirm «Treffen» in einem Farbsatz ----------
  const treffen = (p, o = {}) => {
    const d = ridge([{ x: -30, y: 452, k: 't' }, { x: 44, y: 448, k: 't' }, { x: 238, y: 188, k: 'g' }, { x: 336, y: 450, k: 't' }, { x: 430, y: 452, k: 't' }]);
    const m1 = ridge([{ x: 44, y: 448, k: 't' }, { x: 238, y: 188, k: 'g' }, { x: 336, y: 450, k: 't' }]);
    return phone(
      txt(24, 82, 'Treffen', { size: 24, weight: 750, ls: -0.6 }) + caps(366, 80, o.kopf ?? 'DO 3. DEZ', { anchor: 'end', fill: p.ink3 })
      + (o.foto === false ? '' : clipTo(m1, 452, img('r02', 30, 140, 320, 320)))
      + stroke(d, { w: 12.5, profile: byHeight(452, 188), taper: [false, false], fill: p.ink })
      + caps(238, 150, 'SA 5. DEZ · 06:42', { anchor: 'middle' }) + `<path d="M238 158V174" stroke="${p.ink}" stroke-width="1"/>`
      + crowd(d, [[100, 'LD'], [130, 'NC'], [158, 'LB'], [184, 'AC']], 12, p.ink, p.bg)
      + dot(30, 420, 14, p.dot, 'du') + caps(30, 480, 'JETZT', { anchor: 'middle', fill: p.ink3 })
      + txt(24, 548, 'Skitour\nDreibündenstein', { size: 38, weight: 750, ls: -1.3, lh: 40 })
      + txt(24, 620, 'Talstation Brambrüesch · 4 gehen, 2 frei', { size: 15, fill: p.ink2 })
      + `<circle cx="50" cy="686" r="25" fill="none" stroke="${p.ink}" stroke-width="1.6"/>` + txt(88, 693, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
      + leiste(p),
      { bg: p.bg, ink: p.ink },
    );
  };
  SCREENS.T6_leise = () => treffen(P.hell);
  SCREENS.T6_hell = () => treffen(P.hell);
  SCREENS.T6_dunkel = () => treffen(P.dunkel);
  SCREENS.T6_himmel = () => treffen(P.foehn, { kopf: '07 UHR · FÖHN' });

  // ---------- Hochwertig, Weg A «Glanz»: das übliche Bild von Luxus (allgemeines Muster, keine bestimmte App) ----------
  const serif = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-family="Georgia, 'Times New Roman', serif" font-size="${o.size ?? 30}" font-style="${o.italic ? 'italic' : 'normal'}" font-weight="${o.weight ?? 400}" fill="${o.fill ?? '#F4EBD6'}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.ls != null ? ` letter-spacing="${o.ls}"` : ''}>${s}</text>`;
  SCREENS.T6_glanz = () => phone(
    `<defs><linearGradient id="gl1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3A3222"/><stop offset="1" stop-color="#14120E"/></linearGradient><linearGradient id="gl2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8E6F2E"/><stop offset="0.5" stop-color="#F1D892"/><stop offset="1" stop-color="#8E6F2E"/></linearGradient></defs>`
    + serif(24, 92, 'inscunter', { size: 30, italic: true, fill: '#E3C77E' })
    + `<rect x="278" y="68" width="88" height="28" rx="14" fill="none" stroke="#8E6F2E" stroke-width="1"/>` + txt(322, 87, 'PREMIUM', { size: 10, weight: 650, ls: 2, anchor: 'middle', fill: '#E3C77E' })
    + img('r02', 24, 124, 342, 290, 'clip-path="inset(0 round 26)"') + `<rect x="24" y="124" width="342" height="290" rx="26" fill="none" stroke="#8E6F2E" stroke-width="1"/>`
    + `<rect x="24" y="382" width="342" height="218" rx="26" fill="url(#gl1)" stroke="#8E6F2E" stroke-width="1"/>`
    + txt(48, 424, 'EXKLUSIV · NUR 6 PLÄTZE', { size: 10, weight: 650, ls: 2.4, fill: '#E3C77E' })
    + serif(48, 474, 'Skitour', { size: 38 }) + serif(48, 518, 'Dreibündenstein', { size: 38 })
    + txt(48, 558, 'Samstag · 06:42 · Brambrüesch', { size: 14, fill: '#BDB29A' })
    + `<rect x="24" y="634" width="342" height="62" rx="31" fill="url(#gl2)"/>` + txt(195, 672, 'JETZT DABEI SEIN', { size: 14, weight: 700, ls: 2.6, anchor: 'middle', fill: '#1B160B' })
    + [75, 195, 315].map((x, i) => `<circle cx="${x}" cy="786" r="${i === 1 ? 5 : 3.5}" fill="${i === 1 ? '#E3C77E' : '#6B6148'}"/>`).join(''),
    { bg: '#0D0C0A', ink: '#F4EBD6' },
  );

  // ---------- Hochwertig, Weg C «Reich»: bewusst reich gezeichnet ----------
  SCREENS.T6_reich = () => {
    const r = rng(77);
    const fern = ridge([{ x: -20, y: 330, k: 't' }, { x: 70, y: 232, k: 'g' }, { x: 120, y: 300, k: 't' }, { x: 210, y: 196, k: 'g' }, { x: 270, y: 296, k: 't' }, { x: 340, y: 226, k: 'g' }, { x: 420, y: 330, k: 't' }]);
    const mitte = ridge([{ x: -20, y: 400, k: 't' }, { x: 40, y: 392, k: 't' }, { x: 150, y: 268, k: 'g' }, { x: 214, y: 380, k: 't' }, { x: 300, y: 300, k: 'g' }, { x: 420, y: 404, k: 't' }]);
    const nah = ridge([{ x: -20, y: 470, k: 't' }, { x: 60, y: 462, k: 't' }, { x: 238, y: 318, k: 'g' }, { x: 330, y: 466, k: 't' }, { x: 420, y: 470, k: 't' }]);
    const berg = (d, c) => `<path d="${d}L420 520L-20 520Z" fill="${c}"/>`;
    let schraff = '';
    for (let i = 0; i < 46; i++) { const x = 70 + r() * 240; const y0 = yAt(nah, x) + 10 + r() * 60; schraff += `M${f1(x)} ${f1(y0)}l${f1(8 + r() * 10)} ${f1(10 + r() * 12)}`; }
    let baeume = '';
    for (let i = 0; i < 15; i++) { const x = 8 + i * 26 + r() * 8, h = 16 + r() * 16; baeume += `<path d="M${f1(x)} 500l${f1(h / 3)} ${f1(-h)}l${f1(h / 3)} ${f1(h)}Z" fill="#0C2A30"/>`; }
    const vogel = (x, y) => `<path d="M${x} ${y}q5 -6 9 0q4 -6 9 0" fill="none" stroke="#12343B" stroke-width="1.4"/>`;
    const rahmen = `<rect x="14" y="524" width="362" height="206" rx="4" fill="#F6F1E6" stroke="#12343B" stroke-width="1.6"/><rect x="20" y="530" width="350" height="194" rx="2" fill="none" stroke="#12343B" stroke-width="0.7"/>`;
    return phone(
      `<rect width="390" height="520" fill="#86BCB9"/>` + dot(306, 132, 30, '#F2C230', 'sonne')
      + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4; return `<path d="M${f1(306 + Math.cos(a) * 40)} ${f1(132 + Math.sin(a) * 40)}L${f1(306 + Math.cos(a) * 54)} ${f1(132 + Math.sin(a) * 54)}" stroke="#F2C230" stroke-width="3" stroke-linecap="round"/>`; }).join('')
      + vogel(70, 150) + vogel(110, 124) + vogel(150, 160)
      + berg(fern, '#6FA5A2') + stroke(fern, { w: 3, profile: 'gleich', fill: '#3E7C7A', seed: 2 })
      + berg(mitte, '#3E7C7A') + stroke(mitte, { w: 4, profile: 'gleich', fill: '#12343B', seed: 3 })
      + berg(nah, '#1D4A52') + `<path d="${schraff}" stroke="#86BCB9" stroke-width="1.1" fill="none" opacity="0.7"/>`
      + stroke(nah, { w: 9, profile: byHeight(470, 318), taper: [false, false], fill: '#12343B' })
      + crowd(nah, [[120, 'LD'], [146, 'NC'], [172, 'LB'], [196, 'AC']], 11, '#F6F1E6', '#12343B') + dot(84, yAt(nah, 84) - 16, 12, '#E2553F', 'reich')
      + baeume + caps(24, 70, 'SCHNEE · FRÜHSCHICHT', { fill: '#12343B' })
      + rahmen
      + stroke(ridge([{ x: 150, y: 560, k: 't' }, { x: 180, y: 548, k: 'g' }, { x: 195, y: 560, k: 't' }, { x: 216, y: 544, k: 'g' }, { x: 240, y: 560, k: 't' }]), { w: 2.4, profile: 'gleich', fill: '#12343B', seed: 9 })
      + txt(195, 606, 'Skitour', { size: 34, weight: 750, ls: -1, anchor: 'middle', fill: '#12343B' }) + txt(195, 642, 'Dreibündenstein', { size: 34, weight: 750, ls: -1, anchor: 'middle', fill: '#12343B' })
      + txt(195, 672, 'Samstag 06:42 · Talstation Brambrüesch', { size: 13.5, anchor: 'middle', fill: '#1D4A52' })
      + dot(118, 702, 13, '#E2553F', 'reichk') + txt(140, 708, 'Ich komm mit', { size: 18, weight: 700, fill: '#12343B' })
      + [75, 195, 315].map((x, i) => glyph[i](x, 782, '#12343B') + txt(x, 810, ['Entdecken', 'Treffen', 'Ich'][i], { size: 12, weight: i === 1 ? 700 : 500, anchor: 'middle', fill: '#12343B' })).join(''),
      { bg: '#F6F1E6', ink: '#12343B' },
    );
  };

  // ---------- Die 15 Farbsätze, nachgerechnet ----------
  SCREENS.T6_paletten = () => {
    const w = 184, h = 76, gx = 20, gy = 116;
    return svg(1000, 2 * gy + h + 36, SATZ.map(([n, g, l, p], i) => {
      const x = (i % 5) * (w + gx), y = Math.floor(i / 5) * gy;
      const d = ridge([{ x: x + 12, y: y + 50, k: 't' }, { x: x + 44, y: y + 48, k: 't' }, { x: x + 104, y: y + 16, k: 'g' }, { x: x + 132, y: y + 50, k: 't' }, { x: x + 172, y: y + 50, k: 't' }]);
      return `<rect x="${x + 0.5}" y="${y + 0.5}" width="${w - 1}" height="${h}" rx="6" fill="${g}" stroke="${HAIR}" stroke-width="1"/>`
        + stroke(d, { w: 4, profile: 'gleich', wobble: 0.3, fill: l, seed: 30 + i, taper: [false, false] })
        + dot(x + 34, y + 36, 6, p, 'p' + i)
        + txt(x + 12, y + 68, n, { size: 10.5, weight: 650, fill: l })
        + txt(x, y + h + 17, `Strich ${k1(l, g)} zu 1 · Punkt ${k1(p, g)} zu 1`, { size: 10.5, fill: INK2 });
    }).join(''));
  };

  // ---------- Ein Rot pro Bildschirm: derselbe Bildschirm «Zusagen» auf drei Arten ----------
  const zusagen = (art) => {
    const p = P.hell, viel = art === 'A', leer = art === 'B1', R = '#D93025';
    const pille = (x, w, t, an) => `<rect x="${x}" y="398" width="${w}" height="40" rx="20" fill="${an ? p.ink : 'none'}" stroke="${viel && !an ? R : p.ink}" stroke-width="1.3"/>` + txt(x + w / 2, 423, t, { size: 14.5, weight: 600, anchor: 'middle', fill: an ? '#fff' : p.ink });
    return phone(
      txt(24, 84, 'Zusagen', { size: 24, weight: 750, ls: -0.6 })
      + (viel ? `<path d="M340 66c-8 0 -12 6 -12 13v8l-4 6h32l-4 -6v-8c0 -7 -4 -13 -12 -13Z" fill="none" stroke="${p.ink}" stroke-width="1.8"/><circle cx="353" cy="66" r="9" fill="${R}"/>` + txt(353, 70, '3', { size: 11, weight: 700, fill: '#fff', anchor: 'middle' }) : caps(366, 82, 'SA 5. DEZ', { anchor: 'end', fill: p.ink3 }))
      + txt(24, 156, 'Skitour\nDreibündenstein', { size: 34, weight: 750, ls: -1.1, lh: 36 })
      + txt(24, 228, 'Sa 5. Dez · 06:42 · Talstation Brambrüesch', { size: 14.5, fill: p.ink2 })
      + hair(24, 258, 366, p.hair)
      + caps(24, 290, 'PLÄTZE', { fill: p.ink3 }) + txt(24, 318, viel ? 'Nur noch 2 Plätze!' : 'Noch 2 von 6 Plätzen', { size: 18, weight: 650, fill: viel ? R : p.ink })
      + hair(24, 346, 366, p.hair)
      + caps(24, 378, 'DEIN NIVEAU', { fill: p.ink3 }) + pille(24, 96, 'leicht', false) + pille(130, 96, 'mittel', art === 'B2') + pille(236, 104, 'schwer', false)
      + (viel ? `<path d="M34 462l11 19h-22Z" fill="${R}"/>` + txt(34, 478, '!', { size: 11, weight: 800, fill: '#fff', anchor: 'middle' }) + txt(54, 478, 'Fehler: Pflichtfeld fehlt', { size: 14, weight: 600, fill: R })
        : leer ? stroke('M24 472C30 468 36 476 44 471', { w: 3, profile: 'gleich', wobble: 0.3, fill: p.ink, seed: 6, taperLen: 4 }) + txt(54, 477, 'Wähl noch dein Niveau. Dann bist du dabei.', { size: 14, weight: 600 })
          : txt(24, 477, 'Mittel: 4 Stunden, 780 Höhenmeter.', { size: 14, fill: p.ink2 }))
      + hair(24, 506, 366, p.hair)
      + (viel ? `<rect x="24" y="632" width="342" height="60" rx="30" fill="${R}"/>` + txt(195, 669, 'Ich komm mit', { size: 19, weight: 700, fill: '#fff', anchor: 'middle' })
        : leer ? `<circle cx="50" cy="662" r="25" fill="none" stroke="${p.ink3}" stroke-width="1.6" stroke-dasharray="3 5"/>` + txt(88, 669, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3, fill: p.ink3 })
          : dot(50, 662, 25, p.dot, 'zus') + txt(88, 669, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 }))
      + leiste(p) + (viel ? `<circle cx="212" cy="772" r="8" fill="${R}"/>` + txt(212, 776, '2', { size: 10, weight: 700, fill: '#fff', anchor: 'middle' }) : ''),
      { bg: p.bg, ink: p.ink },
    );
  };
  SCREENS.T6_rotA = () => zusagen('A');
  SCREENS.T6_rotB1 = () => zusagen('B1');
  SCREENS.T6_rotB2 = () => zusagen('B2');

  // ---------- Das Licht im Profil: sechs Stufen, jede ein Farbsatz aus dem Logo-Handbuch ----------
  const LICHT = [
    ['Erstes Licht', 'bis 100', 'Bergweg'], ['Tag', 'bis 1000', 'Föhnfenster'], ['Abend', 'bis 10 000', 'Lärchen im Oktober'],
    ['Blaue Stunde', 'bis 100 000', 'Rheinschlucht'], ['Nacht', 'bis 1 Million', 'Sternennacht'], ['Sternennacht', 'über 1 Million', 'Sternennacht'],
  ];
  SCREENS.T6_licht = () => {
    const w = 150, h = 150, gx = 20; const r = rng(5);
    return svg(1000, 232, LICHT.map(([name, bis, sn], i) => {
      const [, g, l, p] = satz(sn); const x = i * (w + gx); const id = 'li' + i;
      const d = ridge([{ x: x - 6, y: 106, k: 't' }, { x: x + 14, y: 104, k: 't' }, { x: x + 40, y: 74, k: 'g' }, { x: x + 54, y: 100, k: 't' }, { x: x + 88, y: 44, k: 'g' }, { x: x + 108, y: 100, k: 't' }, { x: x + 124, y: 80, k: 'g' }, { x: x + 138, y: 104, k: 't' }, { x: x + 156, y: 106, k: 't' }]);
      let lichter = '', sterne = '';
      const nL = [0, 0, 0, 7, 46, 46][i];
      for (let k = 0; k < nL; k++) lichter += `<circle cx="${f1(x + 8 + r() * 134)}" cy="${f1(116 + r() * 26)}" r="${f1(0.9 + r() * 0.7)}" fill="${l}"/>`;
      if (i === 5) for (let k = 0; k < 70; k++) { const sx = x + 4 + r() * 142, sy = 6 + r() * 86; if (sy < yAt(d, sx) - 8) sterne += `<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f1(0.5 + r() * 0.9)}" fill="${l}"/>`; }
      return `<defs><clipPath id="${id}"><rect x="${x}" y="0" width="${w}" height="${h}" rx="8"/></clipPath></defs><g clip-path="url(#${id})"><rect x="${x}" y="0" width="${w}" height="${h}" fill="${g}"/>${sterne}${lichter}`
        + stroke(d, { w: 3.4, profile: 'gleich', wobble: 0.3, fill: l, seed: 12, taper: [false, false] })
        + dot(x + 74, yAt(d, x + 74) - 9, 5.6, p, 'lp' + i) + '</g>'
        + `<rect x="${x + 0.5}" y="0.5" width="${w - 1}" height="${h - 1}" rx="8" fill="none" stroke="${HAIR}" stroke-width="1"/>`
        + txt(x, h + 22, name, { size: 13.5, weight: 700 }) + txt(x, h + 38, `${bis} Follower`, { size: 10.5, fill: INK3 })
        + txt(x, h + 56, sn, { size: 10.5, fill: INK2, weight: 650 }) + txt(x, h + 72, `Strich ${k1(l, g)} · Punkt ${k1(p, g)}`, { size: 10.5, fill: INK3 });
    }).join(''));
  };

  // ---------- Derselbe Punkt auf fünf Gründen ----------
  SCREENS.T6_punktgrund = () => {
    const w = 180, h = 92, gx = 25, K = '#E2553F';
    return svg(1000, 118, ['Bergweg', 'Föhnfenster', 'Lärchen im Oktober', 'Rheinschlucht', 'Sternennacht'].map((sn, i) => {
      const [, g, l, p] = satz(sn); const x = i * (w + gx);
      return `<rect x="${x + 0.5}" y="0.5" width="${w - 1}" height="${h - 1}" rx="8" fill="${g}" stroke="${HAIR}" stroke-width="1"/>`
        + dot(x + 56, 38, 13, K, 'pk' + i) + dot(x + 124, 38, 13, p, 'pe' + i)
        + txt(x + 56, 76, k1(K, g), { size: 11, weight: 650, fill: l, anchor: 'middle' }) + txt(x + 124, 76, k1(p, g), { size: 11, weight: 650, fill: l, anchor: 'middle' })
        + txt(x, h + 20, sn, { size: 12.5, weight: 700 });
    }).join(''));
  };

  // ---------- Von deiner Hand: die Zeichen (Platzhalter) ----------
  const Z = (d, o = {}) => stroke(d, { w: 3.2, profile: 'gleich', wobble: 0.35, smooth: 1, step: 1.5, taperLen: 5, ...o });
  const ZEICHEN = [
    ['Entdecken', 'Leiste', () => Z('M16 11L37 24L16 37Z')],
    ['Treffen', 'Leiste', () => Z(ridge([{ x: 5, y: 35, k: 't' }, { x: 28, y: 11, k: 'g' }, { x: 43, y: 35, k: 't' }]))],
    ['Ich', 'Leiste', () => Z('M24 10a14 14 0 1 0 0.1 0')],
    ['Der Punkt', 'Knopf, du', () => dot(24, 24, 15, RED, 'zp')],
    ['Kleiner Gipfel', 'Weg im Reel', () => Z(ridge([{ x: 8, y: 32, k: 't' }, { x: 26, y: 16, k: 'g' }, { x: 40, y: 32, k: 't' }]), { w: 2.2 })],
    ['Gern wieder', 'nach dem Treffen', () => Z(ridge([{ x: 4, y: 37, k: 't' }, { x: 15, y: 21, k: 'g' }, { x: 23, y: 33, k: 't' }, { x: 34, y: 10, k: 'g' }, { x: 44, y: 37, k: 't' }]))],
    ['Zurück', 'Kopf', () => Z('M30 10L14 24L30 38')],
    ['Schliessen', 'Kopf', () => Z('M12 12L36 36') + Z('M36 12L12 36')],
    ['Suchen', 'Entdecken', () => Z('M21 8a13 13 0 1 0 0.1 0') + Z('M31 31L41 41')],
    ['Kamera', 'Zeig, wie es war', () => Z('M7 16H41V38H7Z') + Z('M24 20a7 7 0 1 0 0.1 0', { w: 2.4 })],
    ['Senden', 'Nachricht', () => Z('M7 24L41 9L31 39L22 27Z')],
    ['Häkchen', 'Packliste', () => Z('M9 26L20 37L39 11')],
    ['Dazu', 'Treffen ansagen', () => Z('M24 9V39') + Z('M9 24H39')],
    ['Ort', 'Treffpunkt', () => Z('M24 41C14 28 12 23 12 19a12 12 0 0 1 24 0C36 23 34 28 24 41Z') + Z('M24 15a4 4 0 1 0 0.1 0', { w: 2 })],
    ['Ton', 'Reel', () => Z('M9 20H16L27 11V37L16 28H9Z') + Z('M33 17C38 21 38 27 33 31', { w: 2.4 })],
    ['Melden', 'überall', () => Z('M13 41V9') + Z('M13 11H37L31 19L37 27H13', { w: 2.6 })],
  ];
  SCREENS.T6_zeichen = () => svg(1000, 232, ZEICHEN.map(([n, wo, f], i) => {
    const x = (i % 8) * 125, y = Math.floor(i / 8) * 118;
    return `<rect x="${x + 0.5}" y="${y + 0.5}" width="64" height="64" rx="6" fill="none" stroke="${HAIR}" stroke-width="1"/><g transform="translate(${x + 8} ${y + 8})">${f()}</g>`
      + txt(x, y + 84, n, { size: 12, weight: 700 }) + txt(x, y + 99, wo, { size: 10.5, fill: INK3 });
  }).join(''));

  // ---------- Vom Papier in die App: vier Schritte ----------
  SCREENS.T6_papier = () => {
    const kopf = (x, k, t) => `<circle cx="${x + 11}" cy="12" r="10.5" fill="#fff" stroke="${INK}" stroke-width="1.1"/>` + txt(x + 11, 16, k, { size: 11, weight: 650, anchor: 'middle' }) + txt(x + 30, 17, t, { size: 13.5, weight: 700 });
    const gip = (x, y, s, seed, o = {}) => stroke(ridge([{ x, y: y + 20 * s, k: 't' }, { x: x + 22 * s, y, k: 'g' }, { x: x + 36 * s, y: y + 20 * s, k: 't' }]), { w: 3 * s, profile: 'gleich', wobble: 0.5, seed, smooth: 1, step: 1.5, taperLen: 4, ...o });
    // 1 Zeichnen
    let blatt = `<rect x="6" y="36" width="196" height="170" fill="#fff" stroke="${INK3}" stroke-width="1"/>`;
    for (let c = 0; c < 3; c++) for (let z = 0; z < 2; z++) blatt += `<rect x="${22 + c * 56}" y="${52 + z * 74}" width="48" height="60" fill="none" stroke="${HAIR}" stroke-width="1"/>` + (z === 0 ? gip(28 + c * 56, 70, 1, 3 + c * 7) : Z(`M${30 + c * 56} ${146 + c}L${40 + c * 56} ${158}L${60 + c * 56} ${132 + c * 2}`, { seed: 20 + c }));
    blatt += `<path d="M158 198L214 142" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M158 198L166 190" stroke="#fff" stroke-width="2"/>`;
    // 2 Scannen
    const scan = `<rect x="262" y="36" width="196" height="170" rx="6" fill="#EEF2F5" stroke="${INK3}" stroke-width="1"/><rect x="282" y="52" width="156" height="138" fill="#fff"/>` + [0, 1, 2].map((c) => `<g transform="translate(260 0)">${gip(28 + c * 50, 70, 1, 3 + c * 7, { fill: '#000' })}${Z(`M${30 + c * 50} ${146 + c}L${40 + c * 50} ${158}L${60 + c * 50} ${132 + c * 2}`, { seed: 20 + c, fill: '#000' })}</g>`).join('') + `<rect x="262" y="112" width="196" height="5" fill="${RED}" opacity="0.5"/>`;
    // 3 Zu einer Form machen
    const dg = brush(ridge([{ x: 540, y: 170, k: 't' }, { x: 628, y: 70, k: 'g' }, { x: 690, y: 170, k: 't' }]), { w: 14, profile: 'gleich', wobble: 1.2, seed: 3, smooth: 2, taperLen: 12 });
    const pts = dg.slice(1, -1).split('L').map((s) => s.split(' ').map(Number));
    const form = `<path d="${dg}" fill="none" stroke="${INK}" stroke-width="1.2"/>` + pts.filter((_, i) => i % 9 === 0).map(([px, py]) => `<rect x="${f1(px - 2.2)}" y="${f1(py - 2.2)}" width="4.4" height="4.4" fill="#fff" stroke="${INK}" stroke-width="0.9"/>`).join('');
    // 4 In klein prüfen
    const klein = [[48, 792], [24, 866], [16, 916]].map(([s, x]) => `<rect x="${x}" y="${150 - s}" width="${s}" height="${s}" fill="none" stroke="${HAIR}" stroke-width="1"/>` + gip(x + s * 0.12, 150 - s * 0.72, s / 48, 3) + txt(x + s / 2, 172, `${s} px`, { size: 10.5, fill: INK3, anchor: 'middle' })).join('');
    return svg(1000, 232, kopf(0, '1', 'Zeichnen') + blatt + kopf(260, '2', 'Scannen') + scan + kopf(520, '3', 'Zu einer Form machen') + form + kopf(780, '4', 'In klein prüfen') + klein
      + txt(6, 226, 'ein Stift, drei Versuche je Zeichen', { size: 10.5, fill: INK3 }) + txt(262, 226, 'schwarz auf weiss, 600 dpi', { size: 10.5, fill: INK3 })
      + txt(520, 226, 'eine Fläche, eine Farbe, nimmt jeden Farbsatz an', { size: 10.5, fill: INK3 }) + txt(780, 226, 'liest man es noch bei 16 px?', { size: 10.5, fill: INK3 }));
  };

  // ---------- Bewegung: drei Bewegungen, die etwas bedeuten ----------
  SCREENS.T6_bewegung = () => {
    const fw = 96, fh = 64, g = 12, gw = 3 * fw + 2 * g, gap = 28; let n = 0;
    const bild = (x, inner) => { const id = 'bw' + ++n; return `<defs><clipPath id="${id}"><rect x="${x}" y="30" width="${fw}" height="${fh}" rx="5"/></clipPath></defs><rect x="${x + 0.5}" y="30.5" width="${fw - 1}" height="${fh - 1}" rx="5" fill="#fff" stroke="${HAIR}" stroke-width="1"/><g clip-path="url(#${id})">${inner(x)}</g>`; };
    const gruppe = (i, titel, dauer, f) => { const x0 = i * (gw + gap); return txt(x0, 16, titel, { size: 13.5, weight: 700 }) + [0, 1, 2].map((k) => bild(x0 + k * (fw + g), (x) => f(x, k))).join('') + txt(x0, 114, dauer, { size: 10.5, fill: INK3 }); };
    const linie = (x, k) => { const d = ridge([{ x: x + 6, y: 80, k: 't' }, { x: x + 22, y: 78, k: 't' }, { x: x + 58, y: 44, k: 'g' }, { x: x + 76, y: 80, k: 't' }, { x: x + 92, y: 80, k: 't' }]); const id = 'bl' + x; return `<defs><clipPath id="${id}"><rect x="${x}" y="30" width="${[30, 62, 96][k]}" height="${fh}"/></clipPath></defs><g clip-path="url(#${id})">${stroke(d, { w: 3.4, profile: 'gleich', wobble: 0.25, seed: 8, taper: [false, false] })}</g>` + (k === 2 ? dot(x + 16, 70, 4.5, RED, 'bl') : ''); };
    const weg = (x, k) => `<circle cx="${x + 12}" cy="70" r="5" fill="none" stroke="${INK}" stroke-width="1.1"/><path d="M${x + 20} 70H${x + 70}" stroke="${INK}" stroke-width="1"/>` + [32, 46, 60].map((t) => `<path d="M${x + t} 67v6" stroke="${INK}" stroke-width="1"/>`).join('')
      + stroke(ridge([{ x: x + 70, y: 70, k: 't' }, { x: x + 80, y: 58, k: 'g' }, { x: x + 88, y: 70, k: 't' }]), { w: 1.8, profile: 'gleich', wobble: 0.15, seed: 4, taper: [false, false] }) + dot(x + [32, 60, 80][k], [70, 70, 52][k], k === 2 ? 5.5 : 4.5, RED, 'bw' + k);
    const zeile = (x, k) => `<rect x="${x + 8}" y="${[58, 54, 51][k]}" width="80" height="20" rx="3" fill="#fff" stroke="${INK}" stroke-width="1" opacity="${[0.18, 0.6, 1][k]}"/>` + txt(x + 48, [72, 68, 65][k], 'Sa 14. Juni · 40 Min.', { size: 7.6, weight: 600, anchor: 'middle', opacity: [0.18, 0.6, 1][k] });
    return svg(1000, 122, gruppe(0, 'Die Linie zeichnet sich', 'beim Öffnen von «Treffen», etwa 0,6 Sekunden, einmal', linie)
      + gruppe(1, 'Der Punkt wandert', 'folgt dem Finger, ohne Verzögerung', weg) + gruppe(2, 'Die Zeile erscheint', 'nach dem Aufhänger, etwa 0,4 Sekunden', zeile));
  };
})();
