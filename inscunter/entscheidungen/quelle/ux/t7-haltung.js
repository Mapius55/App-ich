// Teil 7 · Haltung. Skizzen: Sie zeigen die Richtung, nicht das fertige Design.
// Regeln wie in Teil 5: höchstens ein roter Punkt pro Bildschirm (du oder dein nächster Tipp), Knöpfe sind dunkel.
// Die Linie nur an ihren vier Orten (hier: das Treffen als Berg, die Landschaft im Profil, das Zeichen).
// Graue Schemas ohne Namen zeigen das Übliche.
(() => {
  let n = 0;
  const G = '#E3E9EF', G2 = '#C9D4DE', G3 = '#AEBBC8';
  const box = (x, y, w, h, r = 14, f = G) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;
  const bar = (x, y, w, f = G2, h = 9) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="${f}"/>`;
  const pill = (x, y, w, label, f = INK3, h = 46) => box(x, y, w, h, h / 2, f) + txt(x + w / 2, y + h / 2 + 6, label, { size: 16, weight: 650, fill: WHITE, anchor: 'middle' });
  /** Knopf: dunkler Kreis mit Pfeil. Werkzeug, darum nie rot. */
  function knopf(x, y, label, sub, o = {}) {
    const r = o.r ?? 24;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/>`
      + `<path d="M${x - 3.5} ${y - 7}L${x + 4} ${y}L${x - 3.5} ${y + 7}" fill="none" stroke="${WHITE}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
      + txt(x + r + 14, y + (sub ? -3 : 7), label, { size: o.size ?? 20, weight: 700, ls: -0.3 })
      + (sub ? txt(x + r + 14, y + 18, sub, { size: 12.5, fill: INK3 }) : '');
  }
  /** Antwort zum Antippen: Kreis, gewählt gefüllt. */
  const wahl = (x, y, label, an) => (an
    ? `<circle cx="${x}" cy="${y}" r="13" fill="${INK}"/><circle cx="${x}" cy="${y}" r="4.6" fill="${WHITE}"/>`
    : `<circle cx="${x}" cy="${y}" r="12.4" fill="none" stroke="${INK}" stroke-width="1.6"/>`)
    + txt(x + 28, y + 6, label, { size: 18, weight: an ? 700 : 500, ls: -0.2 });
  /** Strich unter einem Punkt: «draussen gesehen». */
  const gesehen = (x, y) => stroke(`M${x - 21} ${y + 22}C${x - 9} ${y + 20} ${x + 8} ${y + 23} ${x + 22} ${y + 21}`, { w: 3.8, profile: 'gleich', wobble: 0.3, step: 1, smooth: 1, taperLen: 6 });
  const stern = (cx, cy, r, f) => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.45 : r; p += (i ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); } return `<path d="${p}Z" fill="${f}"/>`; };
  const sterne = (x, y, wert) => [0, 1, 2, 3, 4].map((i) => stern(x + i * 15, y, 6.4, i < Math.round(wert) ? INK3 : G2)).join('');

  /** Ausschnitt eines Telefons: nur die Zeilen y0 bis y1 (oben mit Kamera). */
  function teil(inner, y0, y1, o = {}) {
    const id = 't7c' + ++n; const bg = o.bg ?? '#ffffff';
    return `<svg viewBox="-9 ${y0} 408 ${y1 - y0}" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${o.ink ?? INK}">
<defs><clipPath id="${id}"><rect x="0" y="0" width="390" height="844" rx="50"/></clipPath></defs>
<rect x="-6" y="-6" width="402" height="856" rx="55" fill="#1B2A3A"/>
<g clip-path="url(#${id})"><rect width="390" height="844" fill="${bg}"/>${inner}</g>
${y0 < 40 ? '<rect x="141" y="12" width="108" height="30" rx="15" fill="#10151c"/>' : ''}
</svg>`;
  }

  /** Ein Treffen als Berg (Ort der Linie): Gipfel bei xp, Leute auf dem Anstieg. */
  function berg(y0, h, leute, o = {}) {
    const base = y0 + h, top = y0 + 12, xl = o.xl ?? 26, xp = o.xp ?? 236, xr = o.xr ?? 330;
    const d = ridge([{ x: -30, y: base, k: 't' }, { x: xl, y: base - 4, k: 't' }, { x: xp, y: top, k: 'g' }, { x: xr, y: base, k: 't' }, { x: 430, y: base, k: 't' }]);
    const m = ridge([{ x: xl, y: base - 4, k: 't' }, { x: xp, y: top, k: 'g' }, { x: xr, y: base, k: 't' }]);
    return { d, svg: (o.foto ? clipTo(m, base + 2, img(o.foto, xl - 16, top - 8, xr - xl + 30, h + 14)) : '')
      + stroke(d, { w: o.w ?? 11, profile: byHeight(base, top), taper: [false, false], fill: INK })
      + crowd(d, leute, o.r ?? 12, INK, WHITE) };
  }

  // ====================== Sicher unter Fremden ======================

  /** Weg B beim Kennenlernen: Sterne für Menschen (graues Schema). */
  SCREENS.T7_sterne = () => {
    const zeile = (y, w, wert, n) => `<circle cx="44" cy="${y}" r="17" fill="${G2}"/>` + bar(74, y - 14, w, G3, 11)
      + (wert ? sterne(80, y + 10, wert) + txt(160, y + 15, `${String(wert).replace('.', ',')} (${n})`, { size: 13, fill: INK3 }) : txt(74, y + 15, 'Noch keine Bewertung', { size: 13, fill: INK3 }));
    return phone(
      bar(24, 70, 120, G2, 10) + txt(24, 118, 'Teilnehmende', { size: 26, weight: 700, fill: INK3, ls: -0.6 })
      + zeile(180, 128, 4.9, 31) + hair(24, 216, 366) + zeile(256, 104, 4.2, 12) + hair(24, 292, 366)
      + zeile(332, 140, 3.1, 5) + hair(24, 368, 366) + zeile(408, 96, 0, 0) + hair(24, 444, 366)
      + box(24, 480, 342, 118, 16) + txt(44, 514, 'Bewerte die Gruppe nach dem Treffen', { size: 14, weight: 600, fill: INK3 })
      + sterne(46, 548, 0) + bar(44, 572, 200, G2, 8)
      + pill(24, 680, 342, 'Anfragen'),
    );
  };

  /** Weg C: Wer kommt, und wie oft jede schon draussen gesehen wurde. Neue sind als neu erkennbar. */
  SCREENS.T7_wer_kommt = () => {
    const b = berg(150, 112, [[112, 'AC'], [142, 'LB'], [172, 'MR'], [202, 'GD']], { xl: 40, xp: 262, xr: 338, w: 10, r: 11.5 });
    const row = (y, ini, name, sub, gs) => (gs
      ? person(40, y, 15, ini, INK, WHITE) + gesehen(40, y)
      : `<circle cx="40" cy="${y}" r="14.4" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + txt(40, y + 4.6, ini, { size: 12.5, weight: 650, anchor: 'middle', ls: 0.2 }))
      + txt(76, y - 2, name, { size: 17.5, weight: 650, ls: -0.2 }) + txt(76, y + 18, sub, { size: 13.5, fill: INK2 });
    return phone(
      caps(24, 78, 'BOULDERN NACH FEIERABEND', { fill: INK3 }) + txt(24, 114, 'Wer kommt', { size: 30, weight: 750, ls: -0.9 })
      + b.svg + caps(262, 142, 'DO 18:15', { anchor: 'middle' })
      + row(316, 'AC', 'Andri Caduff', 'lädt ein · 14 Mal draussen gesehen', true)
      + row(378, 'LB', 'Luca Bundi', '6 Mal draussen gesehen', true)
      + row(440, 'MR', 'Mirjam Rageth', '3 Mal draussen gesehen', true)
      + row(502, 'GD', 'Gian Decurtins', 'neu hier · kommt zum ersten Mal', false)
      + hair(24, 542, 366)
      + txt(24, 572, 'Kletterhalle Chur. Offen bis 22 Uhr,', { size: 14, fill: INK2 }) + txt(24, 592, 'an der Theke ist immer jemand.', { size: 14, fill: INK2 })
      + dot(52, 680, 24, RED, 'cta7w') + txt(90, 677, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
      + txt(90, 698, 'Noch 2 Plätze frei.', { size: 12.5, fill: INK3 })
      + dreiOrte(1, { bg: WHITE }),
    );
  };

  /** Weg A beim Melden: hinter drei Punkten, dann eine Liste von Gründen (graues Schema). */
  SCREENS.T7_meldenA = () => phone(
    box(0, 0, 390, 844, 0, '#D5DDE4') + box(24, 96, 342, 300, 18, G2)
    + [0, 1, 2].map((i) => `<circle cx="${336 + i * 0}" cy="${70 + i * 9}" r="3" fill="${INK3}"/>`).join('')
    + `<rect x="0" y="420" width="390" height="430" rx="28" fill="#fff"/>` + bar(171, 434, 48, G2, 5)
    + txt(24, 478, 'Warum meldest du das?', { size: 18, weight: 650, fill: INK3 })
    + [150, 210, 120, 180, 240, 130].map((w, i) => `<circle cx="38" cy="${520 + i * 44}" r="9" fill="none" stroke="${G3}" stroke-width="1.6"/>` + bar(58, 515 + i * 44, w, G2, 10)).join('')
    + pill(24, 782, 342, 'Weiter', G3, 40),
  );

  /** Weg B beim Melden: Ein Tipp auf einen Menschen, zwei gleich grosse Antworten. Kein Rot. */
  SCREENS.T7_melden = () => {
    const ring = (y, sym) => `<circle cx="44" cy="${y}" r="19" fill="none" stroke="${INK}" stroke-width="1.8"/>` + sym;
    const sperr = (y) => `<circle cx="44" cy="${y}" r="8" fill="none" stroke="${INK}" stroke-width="2"/><path d="M38.5 ${y + 5.5}L49.5 ${y - 5.5}" stroke="${INK}" stroke-width="2"/>`;
    const fahne = (y) => `<path d="M39 ${y + 9}V${y - 9}M39 ${y - 8}H51L48 ${y - 4}L51 ${y}H39" fill="none" stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    return phone(
      caps(24, 78, 'BOULDERN NACH FEIERABEND', { fill: INK3 }) + txt(24, 114, 'Wer kommt', { size: 30, weight: 750, ls: -0.9 })
      + person(40, 186, 15, 'AC', INK, WHITE) + txt(76, 192, 'Andri Caduff', { size: 17.5, weight: 650 })
      + `<rect width="390" height="844" fill="${NIGHT}" opacity=".42"/>`
      + `<rect x="0" y="262" width="390" height="600" rx="30" fill="#fff"/>` + bar(171, 276, 48, G2, 5)
      + `<circle cx="50" cy="334" r="24" fill="#fff" stroke="${INK}" stroke-width="1.8"/>` + txt(50, 341, 'GD', { size: 17, weight: 650, anchor: 'middle' })
      + txt(88, 330, 'Gian Decurtins', { size: 22, weight: 750, ls: -0.5 }) + txt(88, 352, 'neu hier · kommt am Donnerstag', { size: 13.5, fill: INK2 })
      + hair(24, 388, 366)
      + ring(434, sperr(434)) + txt(80, 441, 'Sperren', { size: 20, weight: 700, ls: -0.3 })
      + txt(80, 470, 'Ihr seht einander nicht mehr: keine', { size: 13.5, fill: INK2 }) + txt(80, 488, 'Treffen, keine Reels, kein Gespräch.', { size: 13.5, fill: INK2 })
      + txt(80, 506, 'Gian erfährt nichts davon.', { size: 13.5, fill: INK2 })
      + hair(24, 532, 366)
      + ring(578, fahne(578)) + txt(80, 585, 'Melden', { size: 20, weight: 700, ls: -0.3 })
      + txt(80, 614, 'Ein Mensch bei inscunter liest es', { size: 13.5, fill: INK2 }) + txt(80, 632, 'und antwortet dir. Gian erfährt', { size: 13.5, fill: INK2 })
      + txt(80, 650, 'nicht, von wem es kommt.', { size: 13.5, fill: INK2 })
      + hair(24, 676, 366)
      + caps(24, 712, 'BEI GEFAHR SOFORT', { fill: INK3 }) + txt(24, 742, 'Polizei 117 · Notruf 112', { size: 20, weight: 750, ls: -0.4 }),
    );
  };

  /** Weg A beim Mitfahren: eine offene Börse für alle Treffen (graues Schema). */
  SCREENS.T7_mitfahrenA = () => {
    const zeile = (y, w, t, p) => box(24, y - 22, 54, 40, 10, G2) + `<circle cx="104" cy="${y - 2}" r="14" fill="${G2}"/>` + bar(128, y - 14, w, G3, 10)
      + txt(128, y + 12, t, { size: 13, fill: INK3 }) + txt(366, y - 4, p, { size: 15, weight: 650, fill: INK3, anchor: 'end' }) + hair(24, y + 34, 366);
    return phone(
      bar(24, 70, 110, G2, 10) + txt(24, 118, 'Fahrten', { size: 28, weight: 700, fill: INK3, ls: -0.6 })
      + box(24, 140, 342, 40, 20, G) + bar(44, 156, 160, G2, 8)
      + zeile(236, 120, 'Chur – Lenzerheide · 06:10', '12 Fr.') + zeile(312, 96, 'Landquart – Klosters · 07:00', '9 Fr.')
      + zeile(388, 140, 'Chur – Laax · 07:30', '10 Fr.') + zeile(464, 110, 'Thusis – Splügen · 08:15', '14 Fr.')
      + zeile(540, 128, 'Chur – Arosa · 08:40', '11 Fr.')
      + pill(24, 680, 342, 'Anfrage senden'),
    );
  };

  /** Weg B: Mitfahren hängt am Treffen. Zuerst Bus und Bahn, dann Plätze im Auto, nur für die Runde. */
  SCREENS.T7_mitfahren = () => phone(
    caps(24, 78, 'SKITOUR DREIBÜNDENSTEIN', { fill: INK3 }) + txt(24, 114, 'Hinkommen', { size: 30, weight: 750, ls: -0.9 })
    + caps(24, 160, 'MIT BUS UND BAHN', { fill: INK3 })
    + txt(24, 190, 'Bus 1 ab Bahnhof 06:18', { size: 19, weight: 700, ls: -0.3 }) + txt(24, 212, 'Ankunft an der Talstation 06:31.', { size: 13.5, fill: INK2 })
    + hair(24, 236, 366)
    + caps(24, 272, 'IM AUTO · SIEHT NUR DIE RUNDE', { fill: INK3 })
    + person(40, 314, 16, 'AC', INK, WHITE) + gesehen(40, 315)
    + txt(74, 310, 'Andri fährt ab Domat/Ems', { size: 17.5, weight: 650, ls: -0.2 })
    + txt(74, 330, 'Bahnhof 06:05 · 2 Plätze', { size: 13.5, fill: INK2 }) + txt(74, 348, '14 Mal draussen gesehen', { size: 13.5, fill: INK3 })
    + knopf(48, 410, 'Mitfahren fragen', 'Andri sagt Ja oder Nein.')
    + hair(24, 460, 366)
    + caps(24, 496, 'SO GILT ES FÜR ALLE', { fill: INK3 })
    + txt(24, 528, 'Abgeholt wird an einem Bahnhof oder', { size: 15 }) + txt(24, 548, 'Platz, nie vor einer Haustür.', { size: 15 })
    + txt(24, 582, 'Benzin teilen ja, verdienen nein:', { size: 15 }) + txt(24, 602, 'etwa 4 Fr. pro Person.', { size: 15 })
    + txt(24, 636, 'Wer fährt, sieht nur, wer fragt.', { size: 15 })
    + dreiOrte(1, { bg: WHITE }),
  );

  /** Altersgrenzen auf einer Linie. */
  SCREENS.T7_alter = () => {
    const x = (a) => 80 + (a - 14) * 92; const base = 150;
    const span = (y, a, label, o = {}) => stroke(`M${x(a)} ${y}C${x(a) + 120} ${y - 2} 560 ${y + 2} 690 ${y}`, { w: 5, profile: 'gleich', taper: [true, false], wobble: 0.5, opacity: o.opacity })
      + txt(x(a), y - 11, label, { size: 13, weight: 650, fill: o.fill });
    return svg(720, 186,
      span(42, 16, 'A ab 16', { opacity: 0.42, fill: INK2 }) + span(78, 18, 'B ab 18') + span(114, 14, 'C jünger, mit Einwilligung der Eltern', { opacity: 0.42, fill: INK2 })
      + `<path d="M40 ${base}H700" stroke="${HAIR}" stroke-width="1.2"/>`
      + [14, 15, 16, 17, 18, 19, 20].map((a) => `<path d="M${x(a)} ${base - 5}V${base + 5}" stroke="${INK3}" stroke-width="1.2"/>` + caps(x(a), base + 24, String(a), { anchor: 'middle', fill: a === 18 ? INK : INK3 })).join('')
      + caps(700, base + 24, 'JAHRE', { anchor: 'end', fill: INK3 }));
  };

  /** Wo die Frage nach dem Alter steht: eine Zeile im Schritt mit dem Namen, kein eigener Schritt. */
  SCREENS.T7_alterfrage = () => phone(
    caps(24, 80, 'FAST DABEI', { fill: INK3 }) + txt(24, 128, 'Wie heisst du?', { size: 32, weight: 780, ls: -1.1 })
    + txt(24, 156, 'Die anderen sehen deinen Vornamen.', { size: 14, fill: INK2 })
    + txt(24, 214, 'Vorname und erster Buchstabe', { size: 13, fill: INK3 }) + txt(24, 246, 'Seraina C.', { size: 21, weight: 600 }) + hair(24, 262, 366, INK)
    + txt(24, 306, 'Gemeinde', { size: 13, fill: INK3 }) + txt(24, 338, 'Chur', { size: 21, weight: 600 }) + hair(24, 354, 366, INK)
    + `<rect x="24" y="402" width="26" height="26" rx="7" fill="${INK}"/><path d="M30 415L35.5 420.5L44.5 409" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
    + txt(64, 421, 'Ich bin 18 oder älter.', { size: 18, weight: 700, ls: -0.2 })
    + txt(64, 444, 'Jünger geht noch nicht.', { size: 13.5, fill: INK2 }) + txt(64, 462, 'Warum, steht hier.', { size: 13.5, weight: 600, fill: INK2 })
    + `<path d="M64 466H183" stroke="${INK2}" stroke-width="1"/>`
    + cta(52, 700, 'Weiter', { sub: 'Dann noch deine Nummer.' }),
  );

  // ====================== Geld ======================

  /** Weg A bei Kosten: Bezahlen in der App, mit Gebühr und Regeln fürs Zurückgeben (graues Schema). */
  SCREENS.T7_zahlen = () => {
    const z = (y, a, b, f) => txt(44, y, a, { size: 15, fill: f ?? INK3 }) + txt(346, y, b, { size: 15, fill: f ?? INK3, anchor: 'end', weight: f ? 700 : 500 });
    return phone(
      box(0, 0, 390, 844, 0, '#D5DDE4') + box(24, 96, 342, 220, 18, G2)
      + `<rect x="0" y="352" width="390" height="500" rx="28" fill="#fff"/>` + bar(171, 366, 48, G2, 5)
      + txt(24, 412, 'Bezahlen', { size: 24, weight: 700, fill: INK3, ls: -0.5 })
      + z(456, 'Eintritt', '19.00') + z(484, 'Schuhe', '5.00') + z(512, 'Servicegebühr', '2.40') + hair(44, 530, 346) + z(560, 'Total', '26.40', INK2)
      + box(24, 590, 342, 56, 14, G) + box(40, 606, 40, 24, 5, G2) + bar(94, 613, 150, G2, 10)
      + txt(24, 676, 'Rückerstattung bei Absage bis 24 h vorher.', { size: 12.5, fill: INK3 })
      + pill(24, 706, 342, 'Jetzt bezahlen'),
    );
  };

  /** Weg B: Was es kostet, steht im Treffen. Bezahlt wird vor Ort. */
  SCREENS.T7_kosten = () => {
    const b = berg(150, 238, [[84, 'AC'], [114, 'LB'], [142, 'MR']], { foto: 'r07' });
    const zeile = (y, label, wert, sub) => txt(24, y, label, { size: 12.5, fill: INK3 }) + txt(24, y + 23, wert, { size: 16.5, weight: 650, ls: -0.2 })
      + (sub ? txt(24, y + 44, sub, { size: 13.5, fill: INK2 }) : '');
    return phone(
      caps(24, 78, 'BOULDERN NACH FEIERABEND', { fill: INK3 }) + txt(24, 112, 'Bouldern nach Feierabend', { size: 25, weight: 750, ls: -0.7 })
      + b.svg + dot(172, yAt(b.d, 172) - 19, 13, RED, 'ichk7') + caps(236, 152, 'DO 18:15', { anchor: 'middle' })
      + zeile(430, 'Kostet', 'Eintritt 19 Fr., Schuhe leihen 5 Fr.', 'Du zahlst an der Kasse, nicht in der App.')
      + hair(24, 492, 366)
      + zeile(518, 'Hinkommen', 'Bus ab Bahnhof 17:52', 'Zu Fuss 25 Minuten.')
      + hair(24, 580, 366)
      + zeile(606, 'Für wen', 'Einstieg. Niemand muss etwas können.')
      + hair(24, 650, 366)
      + `<circle cx="48" cy="700" r="22" fill="${INK}"/><path d="M38.5 700.5L45 707L57.5 693.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
      + txt(84, 697, 'Du bist dabei', { size: 20, weight: 700, ls: -0.3 }) + txt(84, 718, 'mit Andri, Luca und Mirjam', { size: 12.5, fill: INK3 })
      + txt(366, 704, 'Absagen', { size: 14, weight: 600, fill: INK2, anchor: 'end' })
      + dreiOrte(1, { bg: WHITE }),
    );
  };

  /** Weg A bei Firmen: Werbung zwischen den Videos (graues Schema). */
  SCREENS.T7_werbung = () => phone(
    box(0, 0, 390, 844, 0, '#C3CDD7') + box(0, 150, 390, 420, 0, G3)
    + `<circle cx="42" cy="86" r="16" fill="${G2}"/>` + bar(68, 76, 110, '#E9EEF2', 10) + txt(68, 104, 'Gesponsert', { size: 12, fill: INK2 })
    + [420, 486, 552].map((y) => `<circle cx="352" cy="${y}" r="15" fill="#E9EEF2"/>`).join('')
    + bar(24, 606, 260, '#E9EEF2', 16) + bar(24, 634, 190, '#E9EEF2', 12)
    + pill(24, 676, 342, 'Mehr erfahren', INK3, 48)
    + [0, 1, 2, 3, 4].map((i) => `<circle cx="${39 + i * 78}" cy="800" r="11" fill="${i === 0 ? INK3 : '#E9EEF2'}"/>`).join(''),
  );

  /** Weg B: Ein Angebot steht zwischen allen Treffen, nach Zeit und Nähe, mit Wort und Preis. */
  SCREENS.T7_angebot = () => {
    const tage = ['DO', 'FR', 'SA', 'SO', 'MO', 'DI', 'MI'];
    const zeile = (y, t, titel, sub, leute, tag) => txt(24, y, t, { size: 28, weight: 800, ls: -0.9 }) + txt(122, y - 10, titel, { size: 17, weight: 650, ls: -0.2 })
      + txt(122, y + 12, sub, { size: 13, fill: INK2 })
      + (tag ? `<rect x="122" y="${y + 22}" width="142" height="22" rx="5" fill="none" stroke="${INK}" stroke-width="1.2"/>` + caps(130, y + 37, tag, { size: 10, ls: 1 }) : '')
      + leute.map((ini, j) => person(354 - j * 21, y + 32, 10, ini, INK, WHITE)).join('') + hair(24, y + 56, 366);
    return phone(
      caps(24, 80, 'OFFEN IN DEINER GEGEND', { fill: INK3 })
      + txt(24, 150, 'Samstag', { size: 56, weight: 800, ls: -2.3 })
      + txt(24, 180, '5. Dezember · vier Treffen', { size: 14.5, fill: INK2 })
      + tage.map((t, i) => { const x = 40 + i * 52; const a = i === 2; return caps(x, 226, t, { anchor: 'middle', fill: a ? INK : INK3, size: a ? 12 : 10.5 }); }).join('')
      + hair(24, 242, 366) + `<path d="M130 242H158" stroke="${INK}" stroke-width="2.4"/>`
      + zeile(294, '06:42', 'Skitour Dreibündenstein', 'Talstation Brambrüesch · 2 frei', ['LD', 'NC'])
      + zeile(384, '08:00', 'Eisklettern für Neue', 'Pontresina · mit Bergführerin', ['UT'], 'ANGEBOT · 140 FR.')
      + zeile(474, '10:00', 'Velo putzen und flicken', 'Domat/Ems · 5 frei', ['FB'])
      + zeile(564, '14:00', 'Lismi-Runde', 'Thusis · Platz für alle', ['MT', 'UC'])
      + txt(24, 662, 'Angebote stehen wie alle nach Zeit und Nähe.', { size: 13.5, fill: INK2 })
      + txt(24, 684, 'Nach oben kaufen kann sich niemand.', { size: 13.5, weight: 650 })
      + dreiOrte(1, { bg: WHITE }),
    );
  };

  // ====================== Echt und gross ======================

  /** Weg A: Haken neben dem Namen, vergeben an Bekannte (graues Schema). */
  SCREENS.T7_haken = () => phone(
    box(0, 0, 390, 250, 0, G) + `<circle cx="74" cy="262" r="46" fill="${G2}" stroke="#fff" stroke-width="5"/>`
    + bar(24, 336, 150, G3, 14) + `<circle cx="192" cy="343" r="11" fill="${INK3}"/><path d="M186.5 343L190.5 347L198 339" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`
    + bar(24, 364, 220, G2, 9)
    + [['1204', 'Beiträge'], ['2,4 Mio.', 'Follower'], ['312', 'Gefolgt']].map(([a, b], i) => txt(70 + i * 125, 418, a, { size: 18, weight: 700, fill: INK3, anchor: 'middle' }) + txt(70 + i * 125, 438, b, { size: 12, fill: INK3, anchor: 'middle' })).join('')
    + pill(24, 462, 342, 'Folgen', INK3, 40)
    + [0, 1, 2].map((r) => [0, 1, 2].map((c) => box(24 + c * 116, 522 + r * 112, 110, 106, 4, r + c === 1 ? G2 : G)).join('')).join(''),
  );

  /** Weg C: Grosses Profil wie alle, mit zwei Worten «Name geprüft». Der rote Punkt bleibt der Knopf. */
  SCREENS.T7_echt = () => phone(profilSeite({
    sicht: 'alle', stufe: 4, treffen: 160, seed: 11, name: 'Ursina T.', ini: 'UT', unter: 'Pontresina · Bergführerin · Name geprüft',
    zeile: 'rund 240 000 folgen', naechstes: ['Sa 5. Dez · 08:00', 'Eisklettern für Neue · Angebot, 140 Fr.', 'Raum Engadin · 3 von 8 frei'], bild: 'r13-2', naechstesBild: 'p03',
  }));

  // ====================== Aufhören und schützen ======================

  /** Weg A: Abmelden tief in den Einstellungen, mit Bitte zu bleiben (graues Schema). */
  SCREENS.T7_tief = () => phone(
    txt(24, 80, 'Einstellungen › Konto › Verwaltung ›', { size: 12.5, fill: INK3 })
    + txt(24, 122, 'Deaktivieren', { size: 24, weight: 700, fill: INK3, ls: -0.5 }) + txt(24, 150, 'oder löschen', { size: 24, weight: 700, fill: INK3, ls: -0.5 })
    + box(24, 182, 342, 150, 16) + `<circle cx="195" cy="236" r="30" fill="${G2}"/>` + bar(120, 284, 150, G2, 10) + bar(140, 304, 110, G2, 8)
    + [280, 320, 250, 300, 210, 330, 260].map((w, i) => bar(24, 366 + i * 24, w, G, 10)).join('')
    + txt(24, 560, 'Du verlierst 1204 Beiträge und', { size: 14, fill: INK3 }) + txt(24, 580, 'alle deine Erinnerungen.', { size: 14, fill: INK3 })
    + pill(24, 640, 342, 'Doch bleiben', INK3, 52)
    + txt(195, 740, 'Weiter zum Löschen', { size: 12, fill: INK3, anchor: 'middle' }),
  );

  /** Weg B: Pause mit einem Tipp, nichts geht verloren. Löschen in zwei Tipps. */
  SCREENS.T7_pause = () => phone(
    caps(24, 80, 'ICH · PAUSE', { fill: INK3 }) + txt(24, 126, 'Pause', { size: 38, weight: 800, ls: -1.4 })
    + txt(24, 156, 'Für eine Weile still. Nichts geht verloren.', { size: 15, fill: INK2 })
    + wahl(38, 210, 'Eine Woche', true) + wahl(38, 260, 'Einen Monat') + wahl(38, 310, 'Bis ich zurückkomme')
    + hair(24, 352, 366)
    + caps(24, 388, 'WÄHREND DER PAUSE', { fill: INK3 })
    + ['Keine Mitteilungen, keine Reels.', 'Deine Zusagen bleiben, bis du absagst.', 'Niemand sieht, dass du Pause machst.', 'Deine Berge und dein Licht bleiben.']
      .map((t, i) => txt(24, 420 + i * 28, t, { size: 15.5 })).join('')
    + knopf(48, 568, 'Pause machen', 'Zurück mit einem Tipp, jederzeit.')
    + hair(24, 622, 366)
    + txt(24, 658, 'Konto löschen', { size: 16.5, weight: 700 })
    + txt(24, 680, 'Zwei Tipps, keine Fragen. Nach 30 Tagen', { size: 13, fill: INK2 }) + txt(24, 698, 'ist alles weg, bis dahin kannst du zurück.', { size: 13, fill: INK2 })
    + dreiOrte(2, { bg: WHITE }),
  );

  /** Weg C: Zeitlimit mit Sperre (graues Schema). */
  SCREENS.T7_limit = () => phone(
    box(0, 0, 390, 844, 0, '#D5DDE4') + box(24, 96, 342, 300, 18, G2) + bar(24, 420, 260, G2, 12) + bar(24, 444, 200, G2, 10)
    + `<rect width="390" height="844" fill="#F4F6F8" opacity=".86"/>`
    + box(30, 250, 330, 236, 26, G)
    + `<circle cx="195" cy="306" r="26" fill="none" stroke="${INK3}" stroke-width="3"/><path d="M195 290V306L206 313" fill="none" stroke="${INK3}" stroke-width="3" stroke-linecap="round"/>`
    + txt(195, 372, 'Limit erreicht', { size: 22, weight: 700, anchor: 'middle', fill: INK2 })
    + txt(195, 396, '15 von 15 Minuten', { size: 15, anchor: 'middle', fill: INK3 })
    + box(80, 416, 230, 11, 5.5, INK3)
    + pill(70, 444, 250, 'Gesperrt bis 06:00', G3, 30),
  );

  /** Weg A bei Daten: gleich am Anfang die Kontakte (graues Schema). */
  SCREENS.T7_kontakte = () => phone(
    box(0, 0, 390, 844, 0, '#F1F4F7')
    + [[150, 250, 34], [236, 236, 26], [196, 318, 30], [110, 334, 20], [282, 312, 18]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${G2}"/>`).join('')
    + txt(195, 432, 'Finde deine Freunde', { size: 24, weight: 700, fill: INK3, anchor: 'middle', ls: -0.5 })
    + bar(80, 456, 230, G2, 9) + bar(110, 476, 170, G2, 9)
    + pill(24, 640, 342, 'Kontakte erlauben', INK3, 52)
    + txt(195, 730, 'Später', { size: 12.5, fill: INK3, anchor: 'middle' }),
  );

  /** Weg B: Was die App von dir weiss, auf einer Seite. Und was nie. */
  SCREENS.T7_daten = () => {
    const z = (y, l, v) => caps(24, y, l, { fill: INK3 }) + txt(24, y + 23, v, { size: 15.5, weight: 600 }) + hair(24, y + 38, 366);
    return phone(
      caps(24, 80, 'ICH · DEINE DATEN', { fill: INK3 }) + txt(24, 120, 'Was inscunter', { size: 29, weight: 780, ls: -1 }) + txt(24, 152, 'von dir weiss', { size: 29, weight: 780, ls: -1 })
      + z(200, 'NAME', 'Seraina C., Chur') + z(258, 'NUMMER', 'Nur für den Code. Niemand sieht sie.')
      + z(316, 'TREFFEN', 'Deine 23, mit Ort und Tag.') + z(374, 'BILDER', 'Ohne Ortsangabe aus dem Telefon.')
      + caps(24, 452, 'NIE', { fill: INK })
      + ['Wo du gerade bist.', 'Deine Kontakte im Telefon.', 'Wie lange du dir etwas anschaust.'].map((t, i) => txt(24, 482 + i * 26, t, { size: 15.5 })).join('')
      + knopf(48, 618, 'Alles herunterladen', 'Eine Datei mit allem, was hier steht.')
      + dreiOrte(2, { bg: WHITE }),
    );
  };

  /** Ein Bild vom Treffen: Wer dabei war, kann es zurückziehen. Zwei gleich grosse Worte, keines rot. */
  SCREENS.T7_foto = () => phone(
    img('r07', 0, 0, 390, 844) + shade(0, 150, 'rgba(11,24,38,.55)', 'rgba(11,24,38,0)') + shade(430, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.95)')
    + txt(24, 80, 'Bild vom Donnerstag', { size: 14, weight: 600, fill: WHITE })
    + person(42, 588, 17, 'AC', WHITE, INK) + txt(68, 594, 'von Andri Caduff', { size: 16, weight: 650, fill: WHITE })
    + txt(24, 648, 'Du bist drauf.', { size: 30, weight: 750, fill: WHITE, ls: -0.9 })
    + txt(24, 678, 'Bis morgen früh sehen es nur die fünf,\ndie in der Halle waren.', { size: 15.5, fill: WHITE, lh: 21, opacity: 0.9 })
    + `<path d="M24 740H366" stroke="#fff" stroke-width="1" opacity=".35"/>`
    + txt(24, 788, 'Nicht mit mir', { size: 21, weight: 700, fill: WHITE, ls: -0.3 })
    + txt(366, 788, 'Passt', { size: 21, weight: 700, fill: WHITE, ls: -0.3, anchor: 'end' }),
    { bg: NIGHT, ink: WHITE },
  );

  // ====================== Wie die App spricht ======================

  /** Mitteilung auf dem Sperrbildschirm. zeilen: [[Text, fett], ...]. grau: das übliche Muster ohne Namen. */
  function sperr(zeit, datum, zeilen, o = {}) {
    const boxH = 62 + zeilen.length * 22;
    return teil(
      txt(195, 92, datum, { size: 15, weight: 600, anchor: 'middle', fill: INK2 })
      + txt(195, 156, zeit, { size: 62, weight: 650, anchor: 'middle', ls: -2 })
      + `<rect x="14" y="192" width="362" height="${boxH}" rx="24" fill="#fff" opacity=".94"/>`
      + (o.grau ? box(30, 208, 28, 28, 8, G3) + caps(68, 227, 'APP', { fill: INK3 })
        : `<rect x="30" y="208" width="28" height="28" rx="8" fill="#EDF2F6"/>` + mark(34, 215.5, 20, INK, RED) + caps(68, 227, 'INSCUNTER', { fill: INK3 }))
      + txt(360, 227, 'jetzt', { size: 12.5, fill: INK3, anchor: 'end' })
      + zeilen.map(([z, fett], i) => txt(30, 264 + i * 22, z, { size: fett ? 17 : 15.5, weight: fett ? 700 : 450, fill: o.grau ? (fett ? INK2 : INK3) : fett ? INK : INK2, ls: fett ? -0.2 : 0 })).join(''),
      -9, 372, { bg: o.grau ? '#D5DDE4' : '#DCE4EB' },
    );
  }
  SCREENS.T7_druck = () => sperr('16:12', 'Donnerstag, 3. Dezember', [['Nur noch 2 Plätze!', true], ['Sichere dir jetzt deinen Platz,', false], ['bevor es zu spät ist.', false], ['3 Freunde sind schon dabei.', false]], { grau: true });
  SCREENS.T7_sperr_fehlt = () => sperr('09:10', 'Sonntag, 6. Dezember', [['Du warst am Samstag', true], ['nicht am Treffpunkt.', true], ['Die anderen haben gewartet.', false], ['Absagen geht bis zuletzt mit einem Tipp.', false]]);
  SCREENS.T7_sperrschirm = () => sperr('19:00', 'Freitag, 4. Dezember', [['Morgen 06:42, Talstation.', true], ['Bus 1 ab Bahnhof 06:18.', false], ['Ladina wartet ab 06:35.', false], ['Nina, Luca und Andri kommen auch.', false]]);
})();
