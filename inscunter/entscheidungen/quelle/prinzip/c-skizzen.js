// Skizzen für das Heft «Gestaltungsprinzipien».
// Blau ist immer eine Masslinie oder eine Nummer aus dem Heft, nie ein Teil der App.
(() => {
  const { M, GRAU, SOFT, DUNKEL, PAPIER, KRAFT, kontrast, misch, t, rubrik, hand, zieh, strecke, haar, schnitt, flaeche, rahmen, bild, kopfbild, ring, tel, heim, ZEICHEN, ikon, leiste,
    schleier, dach, hauch, decke, mensch, knopf, spalte, autor, weg } = AB;
  const R = M.rand, RE = M.B - M.rand, BR = RE - R, BLAU = '#1657D9';
  const de = (v, n = 1) => v.toFixed(n).replace('.', ',');

  // ---------- Zahlen im Text: gerechnet aus denselben Massen wie die Bilder ----------
  const grund = (a) => misch(DUNKEL, a, '#ffffff');            // das weisseste denkbare Foto unter dem Schleier
  const schleierBei = (y) => (y <= 672 ? M.schleier * Math.max(0, y - 596) / 76 : M.schleier + (0.82 - M.schleier) * (y - 672) / (M.H - 672));
  const mm = M.mmJePunkt;
  const Z = {
    'tinte-weiss': de(kontrast(INK, '#ffffff')), 'ink2-weiss': de(kontrast(INK2, '#ffffff')), 'ink3-weiss': de(kontrast(INK3, '#ffffff')), 'grau-weiss': de(kontrast(GRAU, '#ffffff')),
    'rot-weiss': de(kontrast(RED, '#ffffff')), 'weiss-nacht': de(kontrast('#ffffff', NIGHT)), 'alt-grau': de(kontrast('#9AA8B5', '#ffffff')),
    'tinte-papier': de(kontrast(INK, PAPIER)), 'ink2-papier': de(kontrast(INK2, PAPIER)), 'ink3-papier': de(kontrast(INK3, PAPIER)), 'rot-papier': de(kontrast(RED, PAPIER)),
    schleier: de(kontrast('#ffffff', grund(M.schleier))), decke: de(kontrast('#ffffff', grund(M.schleier + 0.02))), 'ohne-schleier': de(kontrast('#ffffff', grund(0.26))),
    'leise-foto': de(kontrast('#C9CED3', grund(schleierBei(M.leiste.y)))),
    mm: de(mm, 3), 'tipp-mm': de(M.tipp * mm), 'apple-mm': de(44 * mm), 'min-mm': de(28 * mm), p92: de(9.2 / mm), p96: de(9.6 / mm), 'sechzig-mm': de(60 * mm),
    frei: String(Math.round((1 - (172 * 390 + 3 * 28 * 28 + 24 * 24) / (390 * 844)) * 100)), 'wort-video': de(kontrast('#ffffff', grund(M.vorlage.schleier))), luecke: de(M.leiste.luecke), 'leiste-ueber': String(M.sicherUnten - (M.leiste.y + 12)),
    tipp: String(M.tipp), 'leiste-y': String(M.leiste.y), 'leiste-oben': String(M.leiste.oben), sicher: String(M.sicherUnten), laut: de(M.strich.laut), leise: de(M.strich.leise),
  };
  window.ZAHLEN = Z;
  document.querySelectorAll('[data-zahl]').forEach((el) => { el.textContent = Z[el.dataset.zahl] ?? '??'; });

  // ---------- Masslinien ----------
  const drueber = (svg, extra) => svg.replace('</g>\n<rect x="150" y="12"', extra + '</g>\n<rect x="150" y="12"');
  const nr = (x, y, n) => `<circle cx="${x}" cy="${y}" r="15" fill="${BLAU}" stroke="#fff" stroke-width="2.4"/>` + txt(x, y + 6.2, n, { size: 18, weight: 700, fill: '#fff', anchor: 'middle' });
  const kasten = (x, y, w, h, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 8}" fill="${o.fill ?? 'rgba(22,87,217,.16)'}" stroke="#fff" stroke-width="3.6" stroke-opacity=".85"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.r ?? 8}" fill="none" stroke="${BLAU}" stroke-width="1.8"${o.strich ? ' stroke-dasharray="6 5"' : ''}/>`;
  const lin = (x0, y0, x1, y1) => `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="#fff" stroke-width="4" opacity=".8"/><path d="M${x0} ${y0}L${x1} ${y1}" stroke="${BLAU}" stroke-width="1.8"/>`;
  const chip = (x, y, s, o = {}) => { const f = o.size ?? 17, w = s.length * f * 0.56 + f, h = f * 1.55, x0 = o.anchor === 'end' ? x - w : o.anchor === 'middle' ? x - w / 2 : x;
    return `<rect x="${x0}" y="${y - h * 0.72}" width="${w}" height="${h}" rx="${f * 0.3}" fill="${BLAU}" stroke="#fff" stroke-width="1.6"/>` + txt(x0 + w / 2, y, s, { size: f, weight: 650, fill: '#fff', anchor: 'middle' }); };
  /** Abstand zwischen zwei Höhen, mit Zahl. */
  const massV = (x, y0, y1, s, o = {}) => lin(x, y0, x, y1) + lin(x - 5, y0, x + 5, y0) + lin(x - 5, y1, x + 5, y1) + chip(x + (o.links ? -9 : 9), (y0 + y1) / 2 + (o.size ?? 17) * 0.36, s, { anchor: o.links ? 'end' : undefined, size: o.size });
  const massH = (y, x0, x1, s, o = {}) => lin(x0, y, x1, y) + lin(x0, y - 5, x0, y + 5) + lin(x1, y - 5, x1, y + 5) + chip((x0 + x1) / 2, y - (o.size ?? 17) * 0.7, s, { anchor: 'middle', size: o.size });
  /** Breite Zeichnung fürs Heft: 1000 Einheiten breit, Beschriftung 11. */
  const blatt = (h, inner, o = {}) => `<svg viewBox="0 0 ${o.w ?? 1000} ${h}" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">${inner}</svg>`;
  const b = (x, y, s, o = {}) => txt(x, y, s, { size: 11, fill: INK2, ...o });
  const bk = (x, y, s, o = {}) => txt(x, y, s, { size: 9, weight: 650, ls: 1.1, fill: INK3, ...o });

  // ====================== Regel 1 · Das Bild trägt ======================
  SCREENS.PZ_frei = () => SCREENS.AB_reel({ ueber: lin(0, 596, 390, 596) + chip(R, 588, 'Schleier beginnt')
    + kasten(8, 672, 374, 164, { strich: true, fill: 'rgba(22,87,217,.10)' }) + chip(RE, 664, `Schrift erst hier: ${Z.schleier} zu 1`, { anchor: 'end' })
    + kasten(330, 396, 44, 180, { strich: true, fill: 'none' }) + kasten(RE - 32, M.rubrikY - 20, 40, 40, { strich: true, fill: 'none' }) + chip(195, 250, `${Z.frei} von 100 Teilen sind frei`, { anchor: 'middle' }) });
  SCREENS.PZ_schnee = () => SCREENS.AB_reel({ foto: 'r02', herz: false, satz: 'Erste Spur, noch vor der Sonne.' });

  // ====================== Regel 2 · Eine Frage, ein Teil, ein Ort ======================
  SCREENS.PZ_fragen = () => drueber(SCREENS.AB_ski(), nr(216, 68, 1) + nr(330, 330, 2) + nr(306, 618, 3) + nr(306, 664, 4) + nr(214, 728, 5) + nr(318, 728, 6) + nr(143, 790, 7));
  SCREENS.PZ_reelNr = () => SCREENS.AB_reel({ ueber: nr(195, 330, 1) + nr(312, 422, 2) + nr(310, 680, 3) + nr(180, 714, 4) + nr(292, 752, 5) + nr(352, 698, 6) + nr(143, 790, 7) + nr(316, 72, 8) });

  // ====================== Regel 3 · Drei Linien, wenige Abstände ======================
  SCREENS.PZ_raster = () => drueber(SCREENS.AB_woche(), lin(24, 50, 24, 836) + lin(195, 350, 195, 836) + lin(366, 50, 366, 836)
    + chip(24, 330, '24') + chip(195, 330, '195', { anchor: 'middle' }) + chip(366, 330, '366', { anchor: 'end' })
    + massV(126, 520, 544, '24') + massH(700, 80, 96, '16') + massV(60, 448, 464, '16', { links: false }));

  // ====================== Regel 4 · Der Daumen bestimmt den Ort ======================
  SCREENS.PZ_daumen = () => SCREENS.AB_reel({ ueber: lin(0, 422, 300, 422) + chip(R, 414, 'halbe Höhe')
    + M.spalte.ys.map((y) => kasten(M.spalte.x - 28, y - 32, 56, 64)).join('') + kasten(R - 8, M.autorY - 28, 56, 56) + kasten(R + 52, M.autorY - 28, 200, 56)
    + M.leiste.xs.map((x) => kasten(x - 28, M.leiste.oben, 56, 56)).join('') + chip(318, 374, `${Z.tipp} Punkt = ${Z['tipp-mm']} mm`, { anchor: 'end' }) });
  SCREENS.PZ_daumenWeiss = () => drueber(SCREENS.AB_ski(), lin(0, 422, 390, 422) + kasten(R - 8, 700, 220, 56) + kasten(RE - 40, 700, 56, 56) + M.leiste.xs.map((x) => kasten(x - 28, M.leiste.oben, 56, 56)).join('')
    + lin(0, M.sicherUnten, 390, M.sicherUnten) + chip(RE, 836, 'gehört dem System', { anchor: 'end' }));

  // ====================== Regel 5 · Bekanntes Zeichen, bekannte Form ======================
  const NAMEN = { spiel: 'Entdecken', berg: 'Treffen', kreis: 'Ich', herz: 'Herz', blase: 'Schreiben', merken: 'Merken', lupe: 'Suchen', plus: 'Neu', weiter: 'Weiter', hoch: 'Senden', haken: 'Stimmt', hinaus: 'Hinaus', mikro: 'Sprechen', foto: 'Bild', wort: 'Wort', stift: 'Stift', zu: 'Zu', linie: 'Linie', ring: 'Kreis' };
  SCREENS.PZ_zeichen = () => {
    const namen = Object.keys(NAMEN), sp = 1000 / 10;
    const alle = namen.map((nm, i) => { const x = sp * (i % 10 + 0.5), y = 46 + Math.floor(i / 10) * 96; return ikon(nm, x, y, 40) + b(x, y + 40, NAMEN[nm], { anchor: 'middle' }); }).join('');
    const paar = (x, y, a, c, la, lc) => a + c + b(x - 32, y + 40, la, { anchor: 'middle' }) + b(x + 32, y + 40, lc, { anchor: 'middle' });
    const y2 = 262;
    return blatt(330, alle + strecke(0, 208, 1000, 208, { w: 1, c: HAIR })
      + bk(0, 232, 'AUS UND AN') + paar(60, y2 + 16, ikon('herz', 28, y2 + 16, 40), ikon('herz', 92, y2 + 16, 40, { voll: true }), 'leer', 'dein Herz')
      + paar(230, y2 + 16, ikon('blase', 198, y2 + 16, 40), ikon('blase', 262, y2 + 16, 40, { punkte: true }), 'still', 'jemand schrieb')
      + paar(400, y2 + 16, ikon('merken', 368, y2 + 16, 40), ikon('merken', 432, y2 + 16, 40, { voll: true }), 'leer', 'gemerkt')
      + bk(540, 232, 'WOANDERS UND HIER') + paar(600, y2 + 16, ikon('berg', 568, y2 + 16, 40, { c: GRAU, w: M.strich.leise }), ikon('berg', 632, y2 + 16, 40, { w: M.strich.laut }), `Strich ${Z.leise}`, `Strich ${Z.laut}`)
      + bk(760, 232, 'DREI GRÖSSEN') + ikon('herz', 790, y2 + 16, 18) + ikon('herz', 846, y2 + 16, 24) + ikon('herz', 912, y2 + 16, 28) + b(790, y2 + 56, '18', { anchor: 'middle' }) + b(846, y2 + 56, '24', { anchor: 'middle' }) + b(912, y2 + 56, '28', { anchor: 'middle' }));
  };

  // ====================== Regel 6 · Die Hand zieht, die Schrift setzt ======================
  /** Dieselben Teile zweimal: oben mit dem Lineal, unten von Hand. */
  SCREENS.PZ_hand = () => {
    const y1 = 96, y2 = 268, g = INK3;
    const lineal = `<path d="M40 ${y1}H250" stroke="${HAIR}" stroke-width="1.6"/>` + `<path d="M330 ${y1 - 56}V${y1 + 40}" stroke="${g}" stroke-width="3.2"/><circle cx="330" cy="${y1 - 8}" r="7" fill="#fff" stroke="${g}" stroke-width="3.2"/>`
      + `<rect x="420" y="${y1 - 52}" width="150" height="100" rx="14" fill="#C9D3DC"/>` + `<circle cx="664" cy="${y1}" r="24" fill="${g}"/><path d="M657 ${y1 - 9}L667 ${y1}L657 ${y1 + 9}" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`
      + `<circle cx="780" cy="${y1}" r="22" fill="none" stroke="${g}" stroke-width="3.2"/>` + txt(860, y1 + 4, 'Gespeichert', { size: 20, weight: 650, fill: g }) + `<path d="M860 ${y1 + 16}H972" stroke="${g}" stroke-width="3.2"/>`;
    const vonHand = strecke(40, y2, 250, y2, { w: 1.6, c: '#B9C6D2' }) + strecke(330, y2 - 56, 330, y2 + 40, { w: 3.2, wackel: 0.8, spitz: [false, false] }) + ring(330, y2 - 8, 7, { w: 3.2, fill: '#fff', seed: 'hz' })
      + bild('r13-3', 420, y2 - 52, 150, 100, { r: 14, amp: 1.1, ecke: 1.5 }) + dot(664, y2, 24, INK, 'hk') + ikon('weiter', 664.5, y2, 27, { c: WHITE, w: 3.2 })
      + ring(780, y2, 22, { w: 3.2, seed: 'hr' }) + txt(860, y2 + 4, 'Gespeichert', { size: 20, weight: 650 }) + strecke(860, y2 + 16, 972, y2 + 16, { w: 3.2, wackel: 0.5 });
    const kopf = (x, s) => bk(x, 20, s);
    const seite = (y, s, c) => `<g transform="translate(14 ${y}) rotate(-90)">` + bk(0, 0, s, { anchor: 'middle', fill: c }) + `</g>`;
    return blatt(340, kopf(40, 'TRENNLINIE') + kopf(300, 'ZEITSTRAHL') + kopf(420, 'FOTO') + kopf(640, 'KNOPF') + kopf(758, 'RING') + kopf(860, 'UNTERSTRICH')
      + seite(y1, 'LINEAL', INK3) + seite(y2, 'HAND', INK)
      + lineal + strecke(0, 182, 1000, 182, { w: 1, c: HAIR }) + vonHand);
  };
  /** Wie viel Hand: dreimal derselbe Ausschnitt, mit dem Lineal, mit ruhiger Hand, mit starker Hand. */
  function handStufe(f) {
    const alt = { ...M.hand }; Object.keys(M.hand).forEach((key) => { M.hand[key] = alt[key] * f; });
    const X = R + 12, halt = (y, zeit, a) => ring(X, y, 5, { fill: '#fff', seed: 'hs' + y + f }) + t(60, y + 5, zeit, 'text', { stark: true }) + t(116, y + 5, a, 'text', { stark: true });
    const s = (f === 0
      ? `<path d="M${X} 40V188" stroke="${INK}" stroke-width="2.4"/>` + [114, 188].map((y) => `<circle cx="${X}" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2.4"/>`).join('') + `<circle cx="${X}" cy="40" r="7" fill="${RED}"/>`
        + t(60, 45, '05:46', 'text', { stark: true }) + t(116, 45, 'zu Fuss', 'text', { stark: true }) + t(60, 119, '05:56', 'text', { stark: true }) + t(116, 119, 'Bus 10', 'text', { stark: true }) + t(60, 193, '06:42', 'text', { stark: true }) + t(116, 193, 'Talstation', 'text', { stark: true })
        + `<path d="M${R} 222.5H${RE}" stroke="${HAIR}"/>` + `<image href="bilder/r13-3.jpg" x="${R}" y="240" width="110" height="80" preserveAspectRatio="xMidYMid slice" clip-path="inset(0 round 12px)"/>` + `<circle cx="${R + 150}" cy="280" r="16" fill="${INK}"/><path d="M${R + 146} 274L${R + 152.5} 280L${R + 146} 286" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
        + t(R + 182, 286, 'Weiter', 'titel')
      : strecke(X, 40, X, 188, { w: M.strich.zeichen, wackel: 0.7 * f, spitz: [false, false], seed: 'hs' + f }) + dot(X, 40, 7, RED, 'hk') + t(60, 45, '05:46', 'text', { stark: true }) + t(116, 45, 'zu Fuss', 'text', { stark: true })
        + halt(114, '05:56', 'Bus 10') + halt(188, '06:42', 'Talstation') + strecke(R, 222.5, RE, 222.5, { w: M.strich.haar, c: HAIR, wackel: Math.min(0.9, 0.2 + BR / 420) * f, seed: 'hh' + f })
        + bild('r13-3', R, 240, 110, 80, { amp: 0.8 * f, ecke: 1.1 * f, seed: 'hb' + f }) + dot(R + 150, 280, 16, INK, 'hk2') + ikon('weiter', R + 150.5, 280, 18, { c: WHITE, w: 2.4 }) + t(R + 182, 286, 'Weiter', 'titel'));
    Object.assign(M.hand, alt);
    return `<svg viewBox="0 0 390 340" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">${s}</svg>`;
  }
  SCREENS.PZ_hand0 = () => handStufe(0); SCREENS.PZ_hand1 = () => handStufe(1); SCREENS.PZ_hand3 = () => handStufe(4.5);

  // ====================== Regel 8 · Rot heisst du ======================
  SCREENS.PZ_rot = () => {
    const w = 232, kachel = (i, inner, fill) => `<svg x="${i * 256}" y="0" width="${w}" height="150" viewBox="0 0 232 150">` + `<rect width="232" height="150" rx="10" fill="${fill}"/>` + inner + `</svg>`;
    const d = 'M-10 118C40 118 62 60 104 44C128 36 150 96 190 110C210 116 230 118 250 118';
    return blatt(182, kachel(0, img('r13-2', 0, -60, 232, 300) + `<rect width="232" height="150" fill="rgba(8,16,26,.35)"/>` + ikon('herz', 116, 75, 56, { voll: true }), NIGHT)
      + kachel(1, dot(46, 75, 22, RED, 'r1') + txt(82, 82, 'Ich komm mit', { size: 22, weight: 650 }), '#fff') + `<rect x="256.5" y=".5" width="231" height="149" rx="10" fill="none" stroke="${HAIR}"/>`
      + kachel(2, img('r13-1', 0, -40, 232, 240) + `<rect width="232" height="150" fill="rgba(8,16,26,.25)"/>` + zieh(d, { w: 4.4, c: WHITE, wackel: 0.4 }) + mensch(62, 66, 'NC', { r: 13 }) + mensch(90, 42, 'LB', { r: 13 }) + dot(140, 46, 13, RED, 'r3'), NIGHT)
      + kachel(3, `<g transform="rotate(9 116 75)">` + ring(116, 75, 50, { w: 2.8, c: RED, seed: 'r4' }) + ring(116, 75, 40, { w: 1.3, c: RED, seed: 'r5' }) + txt(116, 78, 'DABEI', { size: 17, weight: 650, ls: 2, fill: RED, anchor: 'middle' }) + txt(116, 96, '18. JULI', { size: 12, weight: 650, ls: 1, fill: RED, anchor: 'middle' }) + `</g>`, PAPIER)
      + ['Dein Herz', 'Dein Ja', 'Dein Platz auf der Linie', 'Dein Stempel: Du warst dabei'].map((s, i) => b(i * 256, 172, s, { size: 12, fill: INK })).join(''), { w: 1000 });
  };

  // ====================== Reel in Wegen ======================
  function reel(o = {}) {
    const A = o.aktion ?? 'rechts', P = o.punkte ?? 'rechts', U = o.autor ?? 'voll';
    const hoch = (A === 'unten' ? 56 : 0) + (P === 'mitte' ? 12 : 0), ay = M.autorY - hoch, sy = M.satzY - hoch - (o.namen ? 22 : 0);
    let s = img(o.foto ?? 'r13-2', 0, 0, 390, 844) + hauch(0, 110, 0.36, 0) + schleier(596 - hoch - (o.namen ? 22 : 0), 672 - hoch - (o.namen ? 22 : 0));
    if (A === 'rechts') { s += spalte(o.zustand ?? {}); if (o.zahlen) s += ['2480', '312', '96'].map((z, i) => t(M.spalte.x, M.spalte.ys[i] + 31, z, 'klein', { fill: WHITE, anchor: 'middle', stark: true })).join(''); }
    if (A === 'unten') s += ikon('herz', R + 14, 738, 28, { c: WHITE, voll: true }) + ikon('blase', R + 78, 738, 28, { c: WHITE, punkte: true }) + ikon('merken', R + 142, 738, 28, { c: WHITE });
    const G = o.gr, SATZ = 'Um sieben los, um zehn Kaffee oben.', NAECHST = 'Nächstes: Sa 5. Dez, Skitour';
    if (G === 'gross') return tel(s + t(R, 662, SATZ, 'titel', { fill: WHITE, weight: 400, ls: 0 }) + mensch(R + 20, 704, 'AC', { r: 20 }) + t(R + 52, 698, 'Andri C.', 'titel', { fill: WHITE })
      + t(R + 52, 721, NAECHST, 'titel', { fill: WHITE, weight: 400, ls: 0 }) + ikon('weiter', 316, 715.5, 14, { c: WHITE, w: 1.9 }) + weg(4, 1, { y: 748, mitte: 195 }) + leiste(0, true), { bg: NIGHT });
    if (G === 'fein') return tel(s + t(R, sy + 4, SATZ, 'klein', { fill: WHITE }) + mensch(R + 16, ay, 'AC', { r: 16 }) + t(R + 44, ay - 3, 'Andri C.', 'klein', { fill: WHITE, stark: true })
      + t(R + 44, ay + 12, NAECHST, 'rubrik', { fill: WHITE, weight: 400, ls: 0 }) + weg(4, 1) + leiste(0, true), { bg: NIGHT });
    s += t(R, sy, SATZ, 'text', { fill: WHITE });
    if (o.namen) s += t(R, sy + 22, 'Nina, Luca und andere mögen das.', 'klein', { fill: WHITE });
    s += autor({ y: ay, weiter: U === 'voll' ? undefined : '' });
    if (U === 'knopf') s += flaeche(RE - 122, ay - 18, 122, 36, RED, { r: 18, amp: 0.4 }) + t(RE - 61, ay + 5, 'Ich komm mit', 'klein', { fill: WHITE, anchor: 'middle', stark: true });
    const zahl = o.zahl ?? 4, akt = o.akt ?? 1;
    if (P === 'rechts') s += weg(zahl, akt, U === 'knopf' ? { y: sy - 5 } : { y: ay });
    if (P === 'mitte') s += weg(zahl, akt, { y: ay + 38, mitte: 195 });
    if (P === 'oben') { const bw = (BR - 3 * 6) / 4; s += [0, 1, 2, 3].map((i) => strecke(R + i * (bw + 6), 62, R + i * (bw + 6) + bw, 62, { w: 3, c: WHITE, wackel: 0.2, opacity: i <= akt ? 1 : 0.45, spitz: [false, false] })).join(''); }
    return tel(s + leiste(0, true) + (o.ueber ?? ''), { bg: NIGHT });
  }
  SCREENS.PZ_aktUnten = () => reel({ aktion: 'unten' });
  SCREENS.PZ_aktKeine = () => reel({ aktion: 'keine' });
  SCREENS.PZ_zahlA = () => reel({ zahlen: true });
  SCREENS.PZ_zahlC = () => reel({ namen: true });
  SCREENS.PZ_punkteMitte = () => reel({ punkte: 'mitte' });
  SCREENS.PZ_punkteOben = () => reel({ punkte: 'oben' });
  SCREENS.PZ_autorKurz = () => reel({ autor: 'kurz' });
  SCREENS.PZ_autorKnopf = () => reel({ autor: 'knopf' });
  SCREENS.PZ_drei = () => reel({ zahl: 3, akt: 2 });
  SCREENS.PZ_dreiNah = () => SCREENS.PZ_drei().replace('viewBox="-5 -5 400 854"', 'viewBox="214 700 176 56"');
  SCREENS.PZ_gross = () => reel({ gr: 'gross' });
  SCREENS.PZ_fein = () => reel({ gr: 'fein' });

  /** Was die üblichen Feed-Apps tun: grau, ohne Namen, nur das Prinzip. */
  SCREENS.PZ_ueblich = () => {
    const g = '#fff', zeile = (y, w) => `<rect x="${R}" y="${y}" width="${w}" height="9" rx="4.5" fill="${g}" opacity=".85"/>`;
    return tel(`<rect width="390" height="844" fill="#8E99A4"/>` + shade(380, 844, 'rgba(40,48,56,0)', 'rgba(40,48,56,.7)')
      + [468, 540, 612, 684].map((y, i) => `<circle cx="352" cy="${y}" r="15" fill="none" stroke="${g}" stroke-width="2.6"/>` + txt(352, y + 34, ['12 480', '312', '96', '1 204'][i], { size: 13, weight: 650, fill: g, anchor: 'middle' })).join('')
      + `<circle cx="${R + 18}" cy="672" r="18" fill="${g}"/>` + zeile(662, 92).replace(`x="${R}"`, `x="${R + 48}"`) + `<rect x="${R + 152}" y="656" width="64" height="26" rx="13" fill="none" stroke="${g}" stroke-width="2"/>`
      + zeile(706, 250) + zeile(724, 190) + zeile(748, 150)
      + `<rect x="0" y="772" width="390" height="72" fill="#5C6670"/>` + [39, 117, 195, 273, 351].map((x) => `<rect x="${x - 12}" y="786" width="24" height="24" rx="6" fill="none" stroke="${g}" stroke-width="2.4"/><rect x="${x - 14}" y="818" width="28" height="6" rx="3" fill="${g}" opacity=".8"/>`).join(''), { bg: '#8E99A4' });
  };
  /** Der Stand vor diesem Heft: alles auf dem Bild, nichts hat seinen Ort. Grau, damit man ihn nicht für den Vorschlag hält. */
  SCREENS.PZ_vorher = () => tel(`<g style="filter:grayscale(1)">` + img('r13-2', 0, 0, 390, 844) + shade(430, 844, 'rgba(8,16,26,0)', 'rgba(8,16,26,.82)')
    + [0, 1, 2, 3].map((i) => `<circle cx="${300 + i * 14}" cy="74" r="${i === 1 ? 4 : 3}" fill="#fff" opacity="${i === 1 ? 1 : 0.6}"/>`).join('')
    + ikon('herz', 350, 566, 30, { c: WHITE }) + txt(350, 598, '248', { size: 12, weight: 650, fill: WHITE, anchor: 'middle' }) + ikon('blase', 350, 630, 30, { c: WHITE }) + txt(350, 662, '31', { size: 12, weight: 650, fill: WHITE, anchor: 'middle' })
    + ikon('merken', 350, 694, 30, { c: WHITE }) + txt(350, 726, '12', { size: 12, weight: 650, fill: WHITE, anchor: 'middle' })
    + `<rect x="270" y="742" width="96" height="40" rx="8" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="1"/><path d="M282 772L296 756L306 766L318 750L330 762L352 754" fill="none" stroke="#fff" stroke-width="2"/>`
    + txt(R, 640, 'Um sieben los, um zehn', { size: 22, weight: 650, fill: WHITE }) + txt(R, 668, 'Kaffee oben.', { size: 22, weight: 650, fill: WHITE })
    + mensch(R + 13, 704, 'AC', { r: 13 }) + txt(R + 34, 709, 'Andri C.', { size: 14, weight: 650, fill: WHITE }) + txt(R, 740, 'Nächstes: Sa 5. Dez', { size: 12, fill: WHITE }) + txt(R, 758, 'Skitour Dreibündenstein', { size: 12, fill: WHITE })
    + [[60, 'spiel', 'Entdecken'], [170, 'berg', 'Treffen'], [320, 'kreis', 'Ich']].map(([x, nm, w], i) => ikon(nm, x, 800, 24, { c: WHITE, w: 2 }) + txt(x, 826, w, { size: 9.5, fill: WHITE, anchor: 'middle' }) + (i === 0 ? `<circle cx="${x}" cy="834" r="2.2" fill="#fff"/>` : '')).join('')
    + `</g>`, { bg: NIGHT });

  // ====================== Leiste ======================
  /** Nur der Fuss eines weissen Bildschirms. art: 'wort' | 'zeichen' | 'punkt' | 'voll' */
  function fuss(art, aktiv = 1) {
    const L = M.leiste, oben = art === 'wort' ? L.oben - 10 : L.oben, yz = art === 'wort' ? L.y - 12 : L.y;
    return `<svg viewBox="0 ${oben - 26} 390 ${M.H - oben + 26}" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}"><rect x="0" y="${oben - 26}" width="390" height="${M.H - oben + 26}" fill="#fff"/>` + haar(0, oben, 390)
      + ['spiel', 'berg', 'kreis'].map((nm, i) => { const an = i === aktiv, dick = art === 'punkt' || art === 'voll' ? M.strich.zeichen : an ? M.strich.laut : M.strich.leise;
        return ikon(nm, L.xs[i], yz, L.feld, { c: an ? INK : GRAU, w: dick, voll: art === 'voll' && an && nm !== 'berg' }) + (art === 'voll' && an && nm === 'berg' ? `<g transform="translate(${L.xs[i] - 12} ${yz - 12})"><path d="M1.6 20L9 4.4L13.8 11.6L16.2 8.2L22.4 20Z" fill="${INK}"/></g>` : '')
          + (art === 'wort' ? t(L.xs[i], yz + 26, ['Entdecken', 'Treffen', 'Ich'][i], 'rubrik', { anchor: 'middle', ls: 0.2, weight: an ? 650 : 400, fill: an ? INK : INK3 }) : '') + (art === 'punkt' && an ? dot(L.xs[i], yz + 19, 2.2, INK, 'lp') : ''); }).join('')
      + `<rect x="135" y="830" width="120" height="4" rx="2" fill="${INK}" opacity=".8"/></svg>`;
  }
  SCREENS.PZ_leisteWort = () => fuss('wort'); SCREENS.PZ_leisteZeichen = () => fuss('zeichen'); SCREENS.PZ_leistePunkt = () => fuss('punkt'); SCREENS.PZ_leisteVoll = () => fuss('voll');
  /** Die Leiste mit ihren Massen. */
  SCREENS.PZ_leisteMass = () => { const L = M.leiste, y0 = 700;
    return `<svg viewBox="0 ${y0} 390 ${M.H - y0}" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}"><rect x="0" y="${y0}" width="390" height="${M.H - y0}" fill="#fff"/>` + haar(0, L.oben, 390)
      + ['spiel', 'berg', 'kreis'].map((nm, i) => ikon(nm, L.xs[i], L.y, L.feld, { c: i === 1 ? INK : GRAU, w: i === 1 ? M.strich.laut : M.strich.leise })).join('') + `<rect x="135" y="830" width="120" height="4" rx="2" fill="${INK}" opacity=".8"/>`
      + L.xs.map((x) => kasten(x - 12, L.y - 12, 24, 24, { r: 3, fill: 'none', strich: true })).join('')
      + [0, 1, 2, 3].map((i) => { const x0 = i === 0 ? 0 : L.xs[i - 1] + 12, x1 = i === 3 ? 390 : L.xs[i] - 12; return massH(L.y - 30, x0, x1, Z.luecke, { size: 9 }); }).join('')
      + lin(0, M.sicherUnten, 390, M.sicherUnten) + chip(382, M.sicherUnten + 15, 'darunter: System', { size: 9, anchor: 'end' }) + massV(L.xs[2] + 26, L.y + 12, M.sicherUnten, Z['leiste-ueber'], { size: 9 }) + chip(4, L.y + 3, 'tippen: 56', { size: 8 }) + kasten(L.xs[0] - 28, L.oben, 56, 56, { r: 6, fill: 'rgba(22,87,217,.08)' }) + `</svg>`; };

  // ====================== Notizbuch ======================
  SCREENS.PZ_schreiben = () => blatt(170, `<rect width="1000" height="170" rx="10" fill="${PAPIER}"/>`
    + bk(36, 34, 'A · GESETZT') + flaeche(36, 58, 250, 62, '#FBF8F1', { r: 1, amp: 0.8, ecke: 1.3, seed: 'sa' }) + txt(52, 84, 'Um sieben los.', { size: 17 }) + txt(52, 106, 'Kaffee um zehn.', { size: 17 })
    + bk(372, 34, 'B · GETIPPT, IN HANDSCHRIFT') + hand(372, 88, 'Um sieben los.', { size: 28, rot: -1.5 }) + hand(372, 124, 'Kaffee um zehn.', { size: 28, rot: -1 })
    + bk(712, 34, 'C · MIT DEM FINGER') + zieh('M716 96C728 62 742 60 748 92C752 110 764 70 778 72C790 74 784 104 798 98C812 92 808 68 824 70C838 72 832 100 848 96C862 92 866 70 880 76C892 82 888 100 904 96', { w: 2.6, wackel: 1.2 })
    + zieh('M718 132C760 124 820 138 900 126', { w: 2.6, wackel: 0.8, spitz: [false, true] }) + b(716, 154, 'echt, aber am Telefon kaum lesbar', { fill: INK2 }));

  SCREENS.PZ_notizNr = () => drueber(SCREENS.AB_notiz(), nr(206, 68, 1) + nr(266, 112, 2) + nr(140, 268, 3) + nr(368, 204, 4) + nr(240, 420, 5) + nr(316, 548, 6) + nr(362, 702, 7) + nr(200, 772, 8) + nr(338, 744, 9));
  /** Wer sieht ein Blatt: nur du, deine Runde, alle. */
  function sicht(art) {
    const seite = `<g transform="rotate(-3 150 70)">` + flaeche(112, 14, 76, 104, PAPIER, { r: 3, amp: 0.8, seed: 'sb' }) + [34, 46].map((y, i) => strecke(124, y, 176 - i * 14, y, { w: 1.6, c: INK2, wackel: 0.4 })).join('') + bild('r13-1', 124, 60, 52, 44, { r: 2 }) + `</g>`;
    let leute = '';
    if (art === 'B') leute = [[52, 52], [66, 104], [236, 46], [250, 98]].map(([x, y], i) => strecke(x + (x < 150 ? 12 : -12), y + 2, x < 150 ? 108 : 192, 70, { w: 1.2, c: INK3, wackel: 0.3 }) + dot(x, y, 10, INK, 'sl' + i)).join('');
    if (art === 'C') { const r = rng(5); leute = Array.from({ length: 24 }, (_, i) => { const x = i % 2 ? 6 + r() * 92 : 202 + r() * 92, y = 8 + r() * 136; return dot(x, y, 5.5 + r() * 3.5, i % 5 === 0 ? INK : GRAU, 'sc' + i); }).join(''); }
    return `<svg viewBox="0 0 300 156" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">` + leute + seite + dot(150, 140, 10, RED, 'sdu') + `</svg>`;
  }
  SCREENS.PZ_sichtA = () => sicht('A'); SCREENS.PZ_sichtB = () => sicht('B'); SCREENS.PZ_sichtC = () => sicht('C');

  // ====================== Strecke als Karte eines Anbieters (Weg A): grau, ohne Namen ======================
  SCREENS.PZ_karte = () => { const sp = AB.spur(40, 184, 256, 400, { amp: 1.1, schritt: 5 }), r = rng(77), [sx, sy] = sp.P[0];
    const flecken = Array.from({ length: 8 }, (_, i) => dot(r() * 390, 150 + r() * 520, 34 + r() * 56, i % 3 ? '#DCE5D8' : '#D2DFE9', 'kf' + i)).join('');
    const strassen = Array.from({ length: 10 }, (_, i) => { const y = 150 + r() * 520, x = r() * 390; return i % 2 ? `<path d="M-10 ${f1(y)}Q195 ${f1(y + (r() - 0.5) * 160)} 400 ${f1(y + (r() - 0.5) * 220)}" fill="none" stroke="#fff" stroke-width="${i % 4 ? 4 : 7}"/>` : `<path d="M${f1(x)} 90Q${f1(x + (r() - 0.5) * 200)} 420 ${f1(x + (r() - 0.5) * 260)} 800" fill="none" stroke="#fff" stroke-width="${i % 4 ? 4 : 7}"/>`; }).join('');
    const zahl = (x, a, c) => t(x, 116, a, 'kopf') + t(x, 136, c, 'klein', { fill: INK2 });
    return tel(`<rect width="390" height="844" fill="#E9ECE6"/>` + flecken + strassen + `<rect width="390" height="156" fill="#fff" opacity=".9"/>` + rubrik('DIE STRECKE', { fill: INK3 })
      + zahl(R, '11,4 km', 'Strecke') + zahl(R + BR / 3, '860 m', 'hinauf') + zahl(R + 2 * BR / 3, '4 h 10', 'unterwegs')
      + zieh(sp.d, { w: M.strich.linie, c: INK, wackel: 0.4 }) + ring(sx, sy, 6, { w: 2.4, fill: '#fff', seed: 'start' })
      + `<rect x="${R}" y="612" width="118" height="20" rx="3" fill="#fff" opacity=".9"/>` + t(R + 8, 626, 'Karte: Anbieter', 'rubrik', { fill: INK3, ls: 0.4 })
      + schleier(596, 672) + spalte() + autor() + weg(4, 3) + leiste(0, true), { bg: NIGHT }); };

  // ====================== Regel 3 und 7: Reihe der Abstände, Stufen der Schrift ======================
  SCREENS.PZ_reihe = () => { let x = 24; return `<svg viewBox="0 0 400 96" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">` + M.reihe.map((v, i) => { const s = flaeche(x, 60 - v, v, v, i < 3 ? INK : i < 5 ? INK3 : '#B9C6D2', { r: Math.min(2, v / 4), amp: 0.3, ecke: 0.3, seed: 'rh' + i }) + txt(x + v / 2, 82, String(v), { size: 15, weight: 650, anchor: 'middle' }); x += v + 26; return s; }).join('') + `</svg>`; };
  SCREENS.PZ_schriftOrt = () => drueber(SCREENS.AB_ski(), [[366, 72, '11', 'end'], [366, 592, '17', 'end'], [366, 626, '28', 'end'], [366, 652, '15', 'end'], [366, 676, '13', 'end'], [212, 723, '17'], [212, 745, '13']]
    .map(([x, y, s2, a2]) => chip(x, y, s2, { size: 12, anchor: a2 })).join(''));
  SCREENS.PZ_schrift = () => { const Z = [['rubrik', 'SCHNEE · FRÜHSCHICHT', 'Rubrik', 'Caption 2', 'sagt, wo du bist'], ['klein', '4 Stunden · 780 Höhenmeter · Bus 06:18', 'Klein', 'Footnote', 'Angaben, Zeitstempel'], ['text', 'Um sieben los, um zehn Kaffee oben.', 'Text', 'Subhead', 'der Satz zum Bild, Listen'],
      ['titel', 'Skitour Dreibündenstein', 'Titel', 'Headline', 'Namen, Knöpfe'], ['kopf', 'Wie war’s?', 'Kopf', 'Title 2', 'eine Frage je Bildschirm'], ['zahl', 'Sa 5. Dez · 06:42', 'Zahl', 'Title 1', 'wann es losgeht']];
    let y = 8; return `<svg viewBox="0 0 770 276" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">` + Z.map(([art, bsp, name, apple, wofuer], i) => { y += M.zeile[art] + 14; const yy = y;
      return (i ? strecke(0, yy - M.zeile[art] - 6, 770, yy - M.zeile[art] - 6, { w: 0.8, c: HAIR, wackel: 0.4 }) : '') + t(0, yy, bsp, art) + txt(420, yy, name, { size: 10, weight: 650 }) + txt(468, yy, `${M.schrift[art]} auf ${M.zeile[art]}`, { size: 10, fill: INK2 }) + txt(540, yy, apple, { size: 10, fill: INK2 }) + txt(612, yy, wofuer, { size: 10, fill: INK3 }); }).join('') + `</svg>`; };

  // ====================== Gast und Anmeldung ======================
  SCREENS.AB_gast = () => SCREENS.AB_reel({ foto: 'r13-1', herz: false, geschrieben: true, satz: 'Der Grat nach der Hütte.', akt: 2,
    ueber: `<rect width="390" height="844" fill="rgba(8,16,26,.45)"/>` + flaeche(-4, 446, 398, 444, '#fff', { r: M.radius.blatt, amp: 1, ecke: 0.6, seed: 'gast' }) + strecke(177, 460, 213, 460, { w: 4, c: HAIR, wackel: 0.2 })
      + t(R, 500, 'ANMELDEN', 'rubrik', { fill: INK3 }) + t(R, 534, 'Damit du mitkommen kannst.', 'kopf')
      + t(R, 562, 'Mit einem Konto gibst du Herzen, schreibst', 'text', { fill: INK2 }) + t(R, 582, 'und sagst bei einem Treffen zu.', 'text', { fill: INK2 })
      + flaeche(R, 608, BR, 56, INK, { r: 28, amp: 0.5, seed: 'g1' }) + t(195, 642, 'Weiter mit Apple', 'titel', { fill: WHITE, anchor: 'middle' })
      + rahmen(R + 1, 677, BR - 2, 54, { r: 27, amp: 0.5, w: M.strich.klein, seed: 'g2' }) + t(195, 710, 'Weiter mit Google', 'titel', { anchor: 'middle' })
      + rahmen(R + 1, 745, BR - 2, 54, { r: 27, amp: 0.5, w: M.strich.klein, seed: 'g3' }) + t(195, 778, 'Weiter mit E-Mail', 'titel', { anchor: 'middle' })
      + `<rect x="0" y="806" width="390" height="38" fill="#fff"/>` + heim() });
  /** Wann kommt die Anmeldung: drei Wege auf derselben Zeitachse. */
  SCREENS.PZ_zeit = () => {
    const x = (s) => 130 + s * 11, reels = [0, 9, 17, 28, 36, 47, 58, 66];
    const achse = (y, name, wand, text) => bk(0, y - 22, name) + strecke(x(0), y, x(66), y, { w: 1.6, c: '#B9C6D2' })
      + reels.map((s) => strecke(x(s), y - 7, x(s), y + 7, { w: 1.4, c: INK3, wackel: 0, spitz: [false, false] })).join('')
      + wand.map(([s, art]) => (art === 'hart' ? flaeche(x(s) - 3, y - 20, 6, 40, RED, { r: 2, amp: 0.3, seed: 'w' + y + s }) : ring(x(s), y, 9, { w: 2.2, c: RED, seed: 'w' + y + s }))).join('') + b(x(66) + 16, y + 4, text, { fill: INK });
    const leg = 258;
    return blatt(272, [0, 20, 40, 60].map((s) => b(x(s), 22, s + ' s', { anchor: 'middle', fill: INK3 })).join('') + `<rect x="${x(20)}" y="32" width="${x(60) - x(20)}" height="196" fill="${SOFT}"/>` + b((x(20) + x(60)) / 2, 220, 'dein Fenster: 20 bis 60 Sekunden', { anchor: 'middle', fill: INK3 })
      + achse(68, 'A · NACH ZEIT', [[40, 'hart']], 'mitten im Video') + achse(124, 'B · BEIM TUN', [[13, 'ring'], [52, 'ring']], 'nie von selbst') + achse(180, 'C · BEIDES', [[13, 'ring'], [28, 'hart']], 'beim Wechsel')
      + strecke(130, leg - 11, 130, leg + 3, { w: 1.4, c: INK3, wackel: 0, spitz: [false, false] }) + b(140, leg, 'Wechsel zum nächsten Reel')
      + ring(338, leg - 4, 8, { w: 2.2, c: RED, seed: 'lg' }) + b(354, leg, 'fragt, weil du ein Herz geben, schreiben oder zusagen willst')
      + flaeche(718, leg - 18, 6, 28, RED, { r: 2, amp: 0.3, seed: 'lgw' }) + b(732, leg, 'fragt, weil die Zeit um ist'), { w: 1000 });
  };
  // ====================== Das Lederbuch: Aufschlagen, Wege, Takt ======================
  const { LEDER, LEDER_TIEF, SCHNITT, BUCH, leder, buch, buchZu, papier } = AB;
  const BY = (M.H - BUCH.h) / 2, BW = BUCH.b, BH = BUCH.h;   // Das grosse Buch steht mittig zwischen den Rändern
  let v = 0;
  /** Blauer Pfeil: gehört zum Heft und zeigt eine Bewegung. */
  const pfeil = (d, o = {}) => { const P = sample(d, 4), a = P[P.length - 2], e = P[P.length - 1], w = Math.atan2(e[1] - a[1], e[0] - a[0]), L = o.kopf ?? 13, sw = o.w ?? 2.6;
    const k = (dw) => `${f1(e[0] - L * Math.cos(w + dw))} ${f1(e[1] - L * Math.sin(w + dw))}`;
    return `<path d="${d}" fill="none" stroke="#fff" stroke-width="${sw + 3.4}" opacity=".85" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${BLAU}" stroke-width="${sw}" stroke-linecap="round"/>`
      + `<path d="M${k(0.5)}L${f1(e[0])} ${f1(e[1])}L${k(-0.5)}" fill="none" stroke="${BLAU}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`; };
  const finger = (x, y, r = 20) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${BLAU}" fill-opacity=".2" stroke="#fff" stroke-width="${r / 4}"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${BLAU}" stroke-width="${r / 8}"/>`;
  const umriss = () => schnitt(0, 0, BW, BH, { r: 22, amp: 1.5, ecke: 1.8, schritt: 9, seed: 'buch' });
  const schatten = (d, o = {}) => { const id = 'sc' + ++v; return `<defs><filter id="${id}" x="-20%" y="-10%" width="140%" height="125%"><feGaussianBlur stdDeviation="${o.weich ?? 9}"/></filter></defs><path d="${d}" transform="translate(5 16)" fill="#1c1208" opacity=".3" filter="url(#${id})"/>`; };
  /** Das Blatt im Buch, in voller Buchgrösse: Papier, darauf der Anfang des Blatts. */
  function seite(o = {}) {
    const id = 'se' + ++v, k = BW / M.B, d = schnitt(5, 7, BW - 11, BH - 14, { r: 10, amp: 0.7, seed: 'seite' });
    return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><path d="${d}" fill="${PAPIER}"/><g clip-path="url(#${id})">`
      + `<g transform="scale(${k.toFixed(4)})">${papier(M.B, BH / k)}${o.leer ? '' : SCREENS.AB_notiz({ nurInhalt: true })}</g>` + (o.ueber ?? '') + `</g>`;
  }
  /** Das aufgeschlagene Buch: hinten das Leder, darauf das Blatt. */
  const buchOffen = (o = {}) => schatten(umriss(), o) + leder(umriss()) + seite(o);
  /** Der Deckel dreht um den Rücken, `grad` weit. Man sieht noch seine Aussenseite: schmaler, und am freien Rand höher, weil er dem Auge näher kommt. */
  function halb(grad, o = {}) {
    const w = grad * Math.PI / 180, xf = BW * Math.cos(w), k = 34 * Math.sin(w), id = 'of' + ++v, e = 16;
    const deckel = `M0 5Q0 0 6 ${f1(-k * 6 / xf)}L${f1(xf - e)} ${f1(-k + 2)}Q${f1(xf)} ${f1(-k)} ${f1(xf)} ${f1(-k + e)}L${f1(xf)} ${f1(BH + k - e)}Q${f1(xf)} ${f1(BH + k)} ${f1(xf - e)} ${f1(BH + k - 2)}L6 ${f1(BH + k * 6 / xf)}Q0 ${BH} 0 ${BH - 5}Z`;
    return buchOffen(o)
      + `<defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#1c1208" stop-opacity=".46"/><stop offset="1" stop-color="#1c1208" stop-opacity="0"/></linearGradient>`
      + `<linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="#1c1208" stop-opacity=".4"/><stop offset=".72" stop-color="#1c1208" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".14"/></linearGradient></defs>`
      + `<rect x="${f1(xf)}" y="8" width="${f1(Math.min(84, BW - xf - 6))}" height="${BH - 16}" fill="url(#${id})"/>`
      + leder(deckel) + `<path d="${deckel}" fill="url(#${id}l)"/>`
      + `<path d="M${f1(xf - 1)} ${f1(-k + e)}L${f1(xf - 1)} ${f1(BH + k - e)}" stroke="#DDB486" stroke-width="2.6" stroke-linecap="round" opacity=".85"/>`;
  }
  const gross = (inner) => `<g transform="translate(${R} ${f1(BY)})">${inner}</g>`;
  SCREENS.PZ_buchNr = () => drueber(SCREENS.AB_buch(), nr(178, 519, 1) + nr(120, 594, 2) + nr(208, 722, 3) + nr(292, 598, 4) + nr(248, 648, 5) + nr(366, 672, 6) + nr(322, 706, 7));
  // 0,25 s: Das Buch ist hochgekommen, das Band rutscht von der Kante.
  SCREENS.PZ_auf1 = () => tel(gross(buch({ band: 0.4 })) + pfeil(`M${R + BW * 0.5} ${f1(BY + BH / 2 - 34)}L${RE + 2} ${f1(BY + BH / 2 - 34)}`));
  // 0,45 s: Der Deckel dreht nach links. Das Blatt liegt schon darunter.
  SCREENS.PZ_auf2 = () => tel(gross(halb(56)) + pfeil(`M${R + BW * 0.8} ${f1(BY + 250)}C${R + BW * 0.74} ${f1(BY + 200)} ${R + BW * 0.52} ${f1(BY + 188)} ${R + BW * 0.36} ${f1(BY + 214)}`));
  // Mit «Bewegung reduzieren»: Das Buch blendet ins Blatt über, nichts dreht und nichts wächst.
  SCREENS.PZ_aufRuhig = () => SCREENS.AB_buch({ ueber: `<g opacity=".62"><rect width="390" height="844" fill="${PAPIER}"/>${papier(390, 844)}${SCREENS.AB_notiz({ nurInhalt: true })}</g>` });

  // ---------- Wege: wie das Buch aufgeht ----------
  const mini = (x, y, w, inner) => `<g transform="translate(${x} ${y}) scale(${(w / BW).toFixed(4)})">${inner}</g>`;
  function wegAuf(art) {
    const w = 78, h = w * BH / BW, xs = [26, 156, 286], y = 16, my = y + h / 2, zw = (i) => ikon('weiter', (xs[i] + w + xs[i + 1]) / 2, my, 14, { c: INK3, w: 1.9 });
    const u3 = (i, s2) => b(xs[i] + w / 2, y + h + 26, s2, { anchor: 'middle', size: 12 });
    const zu = mini(xs[0], y, w, buch({ weich: 18, wolke: 0.26 })), auf = mini(xs[2], y, w, buchOffen({ weich: 18 }));
    let m = '', L = [];
    if (art === 'A') { m = mini(xs[1], y, w, halb(56, { weich: 18 })); L = ['Tipp', '0,45 s', '0,6 s']; }
    if (art === 'B') { m = mini(xs[1], y, w, buch({ weich: 18, band: 1 }) + `<g opacity=".58">${seite()}</g>`); L = ['Tipp', '0,15 s', '0,3 s']; }
    if (art === 'C') { m = mini(xs[1], y, w, halb(34, { weich: 18 })) + finger(xs[1] + w * Math.cos(34 * Math.PI / 180), my + 18, 13) + pfeil(`M${xs[1] + w + 14} ${my + 18}L${xs[1] + w * 0.92} ${my + 18}`, { kopf: 7, w: 2 }); L = ['Finger am Rand', 'Deckel folgt', 'losgelassen']; }
    return `<svg viewBox="0 0 390 ${f1(y + h + 40)}" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">` + zu + (art === 'C' ? finger(xs[0] + w - 4, my + 18, 13) : '') + zw(0) + m + zw(1) + auf + L.map((s2, i) => u3(i, s2)).join('') + `</svg>`;
  }
  SCREENS.PZ_aufA = () => wegAuf('A'); SCREENS.PZ_aufB = () => wegAuf('B'); SCREENS.PZ_aufC = () => wegAuf('C');

  // ---------- Wege: was der Einband trägt ----------
  function wegEinband(art) {
    const w = 96, h = w * BH / BW, y = 14, u2 = (x, s2) => b(x, y + h + 30, s2, { anchor: 'middle', size: 12 });
    let s = '';
    if (art === 'A') s = mini(147, y, w, buch({ weich: 16 })) + u2(195, 'für alle gleich');
    if (art === 'B') { const farben = [LEDER, '#5B3B27', '#2B2724'];
      s = mini(96, y, w, buch({ weich: 16, initialen: 'LD' })) + farben.map((c, i) => { const cx = 262, cy = y + 44 + i * 46; return leder(blob(cx, cy, 15, 'fl' + i), { farbe: c, korn: 0.7, wolke: 0.3 }) + (i === 0 ? ring(cx, cy, 20, { w: 1.9, seed: 'flr' }) : ''); }).join('')
        + u2(144, 'mit Initialen') + u2(262, 'drei Leder'); }
    if (art === 'C') { const rr = rng(hash('kratzer')), kr = Array.from({ length: 9 }, () => { const x = 30 + rr() * (BW - 80), y0 = 40 + rr() * (BH - 120), l = 24 + rr() * 60, a = -0.9 + rr() * 0.5;
        return strecke(x, y0, x + Math.cos(a) * l, y0 + Math.sin(a) * l, { w: 1.3, c: '#E4BE92', opacity: 0.34, wackel: 0.6 }); }).join('');
      s = mini(72, y, w, buch({ weich: 16, dicke: 1 })) + ikon('weiter', 195, y + h / 2, 14, { c: INK3, w: 1.9 })
        + mini(222, y, w, buch({ weich: 16, dicke: 6, farbe: '#7A4A28', wolke: 0.6, seed: 23, spuren: kr })) + u2(120, 'neu') + u2(270, 'nach einem Jahr'); }
    return `<svg viewBox="0 0 390 ${f1(y + h + 44)}" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">${s}</svg>`;
  }
  SCREENS.PZ_einbandA = () => wegEinband('A'); SCREENS.PZ_einbandB = () => wegEinband('B'); SCREENS.PZ_einbandC = () => wegEinband('C');

  // ---------- Regel 12: der Takt. Was man oft tut, ist kurz. Nur das Buch nimmt sich Zeit. ----------
  SCREENS.PZ_takt = () => {
    const T = M.bewegung, x0 = 250, sek = 900, X = (s2) => x0 + s2 * sek, R0 = [['ZEICHEN ANTWORTET', T.zeichen, 'Herz füllt sich, der Ort wird dicker, ein Wort steht da', 'bei jedem Tipp'], ['BLATT KOMMT, LINIE ZIEHT SICH', T.blatt, 'Kommentare, Anmeldung, Suche; Linie und Kreis auf dem Video', 'oft'], ['BUCH GEHT AUF', T.buch, 'nur beim Aufschlagen', 'selten']];
    let s = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((q) => strecke(X(q), 30, X(q), 196, { w: 0.9, c: HAIR, wackel: 0.2 }) + b(X(q), 20, de(q, 1) + ' s', { anchor: 'middle', size: 10, fill: INK3 })).join('');
    R0.forEach(([nm, d, was, oft], i) => { const y = 54 + i * 40;
      s += bk(0, y + 4, nm) + b(x0 - 16, y + 4, oft, { anchor: 'end', size: 10, fill: INK3 }) + flaeche(X(0), y - 7, d * sek, 14, i === 2 ? LEDER : INK, { r: 3, amp: 0.5, ecke: 0.6, seed: 'tk' + i }) + b(X(d) + 12, y + 4, de(d, 1) + ' s · ' + was); });
    const y = 54 + 3 * 40 + 6;
    s += bk(0, y + 4, 'BEWEGUNG REDUZIEREN', { fill: BLAU }) + rahmen(X(0), y - 7, T.ruhig * sek, 14, { r: 3, amp: 0.4, ecke: 0.5, w: 1.6, c: INK }) + b(X(T.ruhig) + 12, y + 4, de(T.ruhig, 1) + ' s · alles blendet über, nichts dreht, nichts wächst');
    return blatt(206, s);
  };
  // ====================== Fassung 3 · Startseite: Leute suchen ======================
  const { leiste4, V, BSP, vStrich, vLinie, vKreis, vWort, schnittBild } = AB;
  const TL = { x: M.B - M.tipp, y: M.oben };                  // Tippfläche der Lupe: unter dem Bereich des Systems, bis an den Rand
  const L4 = (i) => { const lk = (M.B - 4 * M.leiste.feld) / 5; return lk + M.leiste.feld / 2 + i * (M.leiste.feld + lk); };
  SCREENS.PZ_sucheA = () => SCREENS.AB_reel({ ueber: kasten(TL.x, TL.y, M.tipp, M.tipp, { r: 10 }) });
  SCREENS.PZ_sucheB = () => SCREENS.AB_reel({ lupe: false, leiste: leiste4(), ueber: kasten(L4(2) - 28, M.leiste.oben, 56, 56, { r: 10 }) });
  SCREENS.PZ_sucheC = () => SCREENS.AB_reel({ lupe: false, ueber: flaeche(R, 66, BR, 48, '#fff', { r: 24, amp: 0.5, seed: 'sz' }) + ikon('lupe', R + 26, 90, 18, { c: INK2 }) + t(R + 46, 95, 'Name …', 'text', { fill: INK3 })
    + pfeil('M195 150L195 262', { kopf: 16, w: 3.4 }) + finger(195, 140, 22) });
  SCREENS.PZ_sucheNr = () => drueber(SCREENS.AB_suche(), nr(250, 377, 1) + nr(196, 416, 2) + nr(334, 460, 3) + nr(310, 712, 4) + nr(334, 772, 5));
  /** Wen findet man: dieselben Leute dreimal. Voll heisst auffindbar, leer heisst nicht. Das kleine Hochformat heisst: zeigt ein öffentliches Reel. Linie: war mit dir in einer Runde. */
  function wer(art) {
    const r = rng(41), P = [], RUNDE = [14, 15, 19, 22], REEL = [1, 4, 6, 9, 11, 15, 20];
    for (let i = 0; i < 24; i++) { const c = i % 6, z = Math.floor(i / 6), dx = (r() - 0.5) * 14, dy = (r() - 0.5) * 10; if (z === 3 && (c === 2 || c === 3)) continue; P.push([30 + c * 48 + dx, 16 + z * 31 + dy, i]); }
    const da = (i) => art === 'A' || RUNDE.includes(i) || (art === 'B' && REEL.includes(i));
    return `<svg viewBox="0 0 300 156" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">`
      + P.filter(([, , i]) => RUNDE.includes(i)).map(([x, y]) => strecke(150, 140, x, y, { w: 1.2, c: INK3, wackel: 0.3 })).join('')
      + P.map(([x, y, i]) => (REEL.includes(i) ? flaeche(x + 7, y - 15, 8, 11, da(i) ? INK2 : '#C4CED7', { r: 2, amp: 0.3, seed: 'wr' + i }) : '')
        + (da(i) ? dot(x, y, 7.5, INK, 'wd' + i) : ring(x, y, 6.8, { w: 1.4, c: '#B4C0CB', fill: '#fff', seed: 'wd' + i }))).join('')
      + dot(150, 140, 9, RED, 'wdu') + `</svg>`;
  }
  SCREENS.PZ_werA = () => wer('A'); SCREENS.PZ_werB = () => wer('B'); SCREENS.PZ_werC = () => wer('C');

  // ====================== Fassung 3 · Video bearbeiten: Wort, Linie, Kreis ======================
  SCREENS.PZ_schnittNr = () => drueber(SCREENS.AB_schnitt(), nr(70, 220, 1) + nr(190, 68, 2) + nr(296, 68, 3) + nr(356, 616, 4) + nr(214, 704, 5) + nr(102, 745, 6) + nr(205, 770, 7));
  /** Wie viele Vorlagen: drei, neun oder keine (frei mit dem Finger). Dunkle Kacheln stehen für ein Bild. */
  function vorl(art) {
    const X = [0, 133, 266], W = 124, y0 = 24, H = 148, k = (x, y, w, h, seed) => flaeche(x, y, w, h, NIGHT, { r: 9, amp: 0.7, ecke: 0.8, seed });
    const kopf = (art === 'C' ? ['FREI, MIT DEM FINGER'] : ['WORT', 'LINIE', 'KREIS']).map((s2, i) => bk(X[i] + 2, 13, s2)).join('');
    let s = '';
    if (art === 'A') s = X.map((x, i) => k(x, y0, W, H, 'va' + i)).join('')
      + t(X[0] + 15, y0 + 82, 'Um zehn.', 'kopf', { fill: WHITE }) + vLinie([X[1] + 28, y0 + 114], [X[1] + 54, y0 + 66], [X[1] + 98, y0 + 36], { seed: 'vaL' }) + vKreis(X[2] + 62, y0 + 74, 34, { breit: 1.25, seed: 'vaK' });
    if (art === 'B') { const h = 44, yc = (j) => y0 + j * 52 + h / 2, ws = { w: 3, seed: 'vb' };
      s = X.map((x, i) => [0, 1, 2].map((j) => k(x, y0 + j * 52, W, h, 'vb' + i + j)).join('')).join('')
        + dot(X[0] + 17, yc(0), 3.6, WHITE, 'vbo') + t(X[0] + 28, yc(0) + 4.5, 'Piz Beverin', 'klein', { fill: WHITE, stark: true }) + t(X[0] + 14, yc(1) + 8, '2998 m', 'kopf', { fill: WHITE }) + t(X[0] + 14, yc(2) + 4.5, 'Kaffee um zehn.', 'klein', { fill: WHITE })
        + vLinie([X[1] + 20, yc(0) + 7], [X[1] + 62, yc(0) - 1], [X[1] + 104, yc(0) - 7], { ...ws, seed: 'vb1' })
        + vLinie([X[1] + 20, yc(1) + 7], [X[1] + 62, yc(1) - 1], [X[1] + 100, yc(1) - 7], { ...ws, seed: 'vb2' }) + zieh(`M${X[1] + 90} ${yc(1) - 13}L${X[1] + 104} ${yc(1) - 8}L${X[1] + 96} ${yc(1) + 4}`, { w: 3, c: WHITE, wackel: 0.2 })
        + zieh(`M${X[1] + 22} ${yc(2) + 8}C${X[1] + 44} ${yc(2) - 14} ${X[1] + 70} ${yc(2) + 16} ${X[1] + 100} ${yc(2) - 8}`, { w: 2.4, c: WHITE, wackel: 0.3 }) + ring(X[1] + 22, yc(2) + 8, 4, { w: 2, c: WHITE, fill: NIGHT, seed: 'vbr' }) + dot(X[1] + 100, yc(2) - 8, 4.6, WHITE, 'vbd')
        + vKreis(X[2] + 62, yc(0), 14, { breit: 1.6, w: 3, seed: 'vb3' }) + dot(X[2] + 62, yc(1), 9, WHITE, 'vbp') + `<path d="${blob(X[2] + 62, yc(2), 15, 'vbf')}" fill="#fff" opacity=".42"/>`; }
    if (art === 'C') s = k(0, y0, 390, H, 'vc')
      + zieh('M52 96C40 52 96 36 128 58C160 82 138 132 92 128C62 124 50 108 56 84', { w: 3.4, c: WHITE, wackel: 1.6 }) + zieh('M168 126C196 96 214 84 244 70M226 64L246 69L238 88', { w: 3.4, c: WHITE, wackel: 1.4 })
      + hand(250, 86, 'da oben!', { size: 30, fill: WHITE, rot: -5 }) + zieh('M252 102C278 98 300 106 334 95', { w: 3, c: WHITE, wackel: 1.2 }) + finger(338, 98, 15);
    return `<svg viewBox="0 0 390 ${y0 + H + 4}" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">${kopf}${s}</svg>`;
  }
  SCREENS.PZ_vorA = () => vorl('A'); SCREENS.PZ_vorB = () => vorl('B'); SCREENS.PZ_vorC = () => vorl('C');
  /** Wann ein Teil erscheint und wie lange es bleibt: das Video oben, darunter je Teil ein Balken. */
  function vzeit(art) {
    const X = (sek) => 62 + sek / 11 * 314, yv = 30, T = { A: [[0, 11], [0, 11], [0, 11]], B: [[4, 11], [1.5, 11], [1.5, 11]], C: [[4, 7.5], [1.5, 6], [8, 10.5]] }[art];
    let s = bk(0, yv + 3, 'VIDEO') + strecke(X(0), yv, X(11), yv, { w: 2, c: INK3, wackel: 0.3, spitz: [false, false] }) + strecke(X(0), yv, X(4), yv, { w: 3.6, c: INK, wackel: 0.3, spitz: [false, false] })
      + strecke(X(4), yv + 10, X(4), 112, { w: 1, c: INK3, wackel: 0.2 }) + dot(X(4), yv, 6, INK, 'vzp') + b(X(0), 14, '0:00', { size: 10, fill: INK3 }) + b(X(4), 14, '0:04', { size: 10, anchor: 'middle', fill: INK, weight: 650 }) + b(X(11), 14, '0:11', { size: 10, anchor: 'end', fill: INK3 });
    ['Kreis', 'Linie', 'Wort'].forEach((nm, i) => { const y = 62 + i * 22, [a, e] = T[i];
      s += b(0, y + 4, nm, { fill: INK }) + flaeche(X(a), y - 5, X(e) - X(a), 10, INK, { r: 3, amp: 0.4, ecke: 0.5, seed: 'vz' + art + i })
        + (art === 'A' ? '' : ring(X(a), y, 5.5, { w: 2, fill: '#fff', seed: 'vza' + art + i })) + (art === 'C' ? ring(X(e), y, 5.5, { w: 2, fill: '#fff', seed: 'vze' + i }) : ''); });
    return `<svg viewBox="0 0 390 120" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">${s}</svg>`;
  }
  SCREENS.PZ_vzeitA = () => vzeit('A'); SCREENS.PZ_vzeitB = () => vzeit('B'); SCREENS.PZ_vzeitC = () => vzeit('C');
  // Farbe und Schrift: dasselbe Bild dreimal, so wie es der Zuschauer sieht.
  SCREENS.PZ_vfarbeA = () => tel(schnittBild(), { bg: NIGHT });
  SCREENS.PZ_vfarbeB = () => tel(schnittBild([1, 1, 1], { kreis: { c: RED } }), { bg: NIGHT });
  SCREENS.PZ_vfarbeC = () => tel(schnittBild([1, 1, 0], { kreis: { c: '#FFD23F' }, linie: { c: '#5CC8FF' } }) + hand(R - 2, 652, 'Kaffee um zehn!', { size: 37, fill: '#FFD23F', rot: -4 }), { bg: NIGHT });
  // Dieselben Bewegungen: drei Augenblicke desselben Bildes.
  const augenblick = (teile, zeit) => tel(schnittBild(teile) + chip(R, 84, zeit, { size: 22 }), { bg: NIGHT });
  SCREENS.PZ_bew1 = () => augenblick([0.55, 0, 0], '0,15 s'); SCREENS.PZ_bew2 = () => augenblick([1, 0.55, 0], '0,45 s'); SCREENS.PZ_bew3 = () => augenblick([1, 1, 1], '0,7 s');
  /** Der Takt der Vorlagen: eine nach der anderen, Gezogenes 0,3, Gesetztes 0,1. */
  SCREENS.PZ_vtakt = () => {
    const T = M.bewegung, x0 = 250, sek = 760, X = (s2) => x0 + s2 * sek, R0 = [['KREIS', 0, T.blatt, 'schliesst sich', 'gezogen'], ['LINIE', T.blatt, T.blatt, 'zieht sich vom Anfang zum Ende', 'gezogen'], ['WORT', 2 * T.blatt, T.zeichen, 'steht da', 'gesetzt']];
    let s = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].map((q) => strecke(X(q), 30, X(q), 164, { w: 0.9, c: HAIR, wackel: 0.2 }) + b(X(q), 20, de(q, 1) + ' s', { anchor: 'middle', size: 10, fill: INK3 })).join('');
    R0.forEach(([nm, a, d, was, art], i) => { const y = 52 + i * 36;
      s += bk(0, y + 4, nm) + b(x0 - 16, y + 4, art, { anchor: 'end', size: 10, fill: INK3 }) + flaeche(X(a), y - 7, d * sek, 14, INK, { r: 3, amp: 0.5, ecke: 0.6, seed: 'vt' + i }) + b(X(a + d) + 12, y + 4, de(d, 1) + ' s · ' + was); });
    const y = 52 + 3 * 36 + 2;
    s += bk(0, y + 4, 'BEWEGUNG REDUZIEREN', { fill: BLAU }) + rahmen(X(0), y - 7, T.ruhig * sek, 14, { r: 3, amp: 0.4, ecke: 0.5, w: 1.6, c: INK }) + b(X(T.ruhig) + 12, y + 4, de(T.ruhig, 1) + ' s · alle drei blenden zusammen ein, nichts zieht sich');
    return blatt(176, s);
  };
})();
