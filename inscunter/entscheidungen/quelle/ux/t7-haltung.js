// Teil 7 · Skizzen zur Haltung (Sprache, weniger Bildschirm, Sicherheit, gerecht, lesbar, Privatsphäre).
// Alles Skizzen: Sie zeigen die Richtung, nicht das fertige Design.
(() => {
  let n = 0;
  const G = '#E3E9EF', G2 = '#C9D4DE';

  /** Ausschnitt eines Telefons: nur die Zeilen y0 bis y1 (oben mit Kamera, unten mit runden Ecken). */
  function teil(inner, y0, y1, o = {}) {
    const id = 't7c' + ++n; const bg = o.bg ?? '#ffffff';
    return `<svg viewBox="-9 ${y0} 408 ${y1 - y0}" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${o.ink ?? INK}">
<defs><clipPath id="${id}"><rect x="0" y="0" width="390" height="844" rx="50"/></clipPath></defs>
<rect x="-6" y="-6" width="402" height="856" rx="55" fill="#1B2A3A"/>
<g clip-path="url(#${id})"><rect width="390" height="844" fill="${bg}"/>${inner}</g>
${y0 < 40 ? '<rect x="141" y="12" width="108" height="30" rx="15" fill="#10151c"/>' : ''}
</svg>`;
  }

  // ---------- Sprache: die Mitteilung auf dem Sperrbildschirm ----------

  /** zeilen: [[Text, fett], ...]. Der Kasten gehört dem Telefon, die Worte der App. */
  function sperr(zeit, datum, zeilen, hoch) {
    const boxH = 62 + zeilen.length * 22;
    return teil(
      txt(195, 92, datum, { size: 15, weight: 600, anchor: 'middle', fill: INK2 })
      + txt(195, 156, zeit, { size: 62, weight: 650, anchor: 'middle', ls: -2 })
      + `<rect x="14" y="192" width="362" height="${boxH}" rx="24" fill="#fff" opacity=".94"/>`
      + `<rect x="30" y="208" width="28" height="28" rx="8" fill="#EDF2F6"/>` + mark(34, 215.5, 20, INK, RED)
      + caps(68, 227, 'INSCUNTER', { fill: INK3 }) + txt(360, 227, 'jetzt', { size: 12.5, fill: INK3, anchor: 'end' })
      + zeilen.map(([z, fett], i) => txt(30, 264 + i * 22, z, { size: fett ? 17 : 15.5, weight: fett ? 700 : 450, fill: fett ? INK : INK2, ls: fett ? -0.2 : 0 })).join(''),
      -9, hoch, { bg: '#DCE4EB' },
    );
  }
  SCREENS.T7_sperrschirm = () => sperr('20:00', 'Freitag, 4. Dezember', [['Morgen 06:42.', true], ['Bus 1 ab Bahnhof 06:18.', false], ['Ladina, Nina, Luca und Andri gehen.', false]], 344);
  SCREENS.T7_sperr_fehlt = () => sperr('09:10', 'Sonntag, 6. Dezember', [['Du warst am Samstag', true], ['nicht am Treffpunkt.', true], ['Die anderen haben gewartet.', false], ['Absagen geht bis zuletzt mit einem Tipp.', false]], 366);

  // ---------- Wörter: derselbe Bildschirmkopf mit drei Namen ----------

  const wort = (w) => () => teil(
    img('r07', 0, 0, 390, 844) + shade(0, 180, 'rgba(11,24,38,.78)', 'rgba(11,24,38,.3)')
    + txt(24, 94, w, { size: 26, weight: 750, fill: WHITE, ls: -0.5 })
    + txt(366, 94, '3 von 7', { size: 19, weight: 600, fill: WHITE, anchor: 'end', opacity: 0.86 }),
    -9, 122, { bg: NIGHT, ink: WHITE },
  );
  SCREENS.T7_wortA = wort('Reels');
  SCREENS.T7_wortB = wort('Einladungen');
  SCREENS.T7_wortC = wort('Blicke');

  // ---------- Weniger Bildschirm ----------

  /** Das App-Symbol auf dem Startbildschirm des Telefons: mit Zähler (Standard, grau) und ohne. */
  SCREENS.T7_symbol = () => svg(560, 178,
    `<rect x="60" y="16" width="104" height="104" rx="25" fill="${G}"/><circle cx="112" cy="68" r="23" fill="${G2}"/>`
    + `<circle cx="162" cy="22" r="21" fill="${INK3}"/>` + txt(162, 29, '12', { size: 19, weight: 700, fill: WHITE, anchor: 'middle' })
    + caps(112, 146, 'STANDARD', { anchor: 'middle', fill: INK3 }) + txt(112, 166, 'Roter Zähler am Symbol', { size: 13.5, anchor: 'middle', fill: INK2 })
    + `<rect x="352" y="16" width="104" height="104" rx="25" fill="#EDF2F6" stroke="${HAIR}"/>` + mark(367, 45, 74, INK, RED)
    + caps(404, 146, 'INSCUNTER', { anchor: 'middle' }) + txt(404, 166, 'Kein Zähler', { size: 13.5, anchor: 'middle', fill: INK2 }));

  /** Unterer Rand nach der letzten Einladung des Tages: ohne Zeit, mit Zeit, mit Sperre. */
  const schluss = (extra) => caps(24, 678, '7 VON 7 · HEUTE', { fill: INK3 })
    + txt(24, 706, 'Das war die letzte für heute.', { size: 19, weight: 700, ls: -0.3 }) + extra + miniLine(800, INK3, RED);
  SCREENS.T7_zeitA = () => teil(schluss(''), 652, 853);
  SCREENS.T7_zeitB = () => teil(schluss(txt(24, 733, 'Heute 6 Minuten im Telefon.', { size: 15, fill: INK2 }) + txt(24, 754, 'Diese Woche 4 Stunden draussen.', { size: 15, fill: INK2 })), 652, 853);
  SCREENS.T7_zeitC = () => teil(
    `<rect x="0" y="640" width="390" height="210" fill="#F4F6F8"/><rect x="30" y="670" width="330" height="150" rx="26" fill="${G}"/>`
    + txt(195, 708, 'Limit erreicht', { size: 22, weight: 700, anchor: 'middle', fill: INK2 })
    + txt(195, 731, '15 von 15 Minuten', { size: 15, anchor: 'middle', fill: INK3 })
    + `<rect x="80" y="746" width="230" height="11" rx="5.5" fill="${INK3}"/>`
    + `<rect x="100" y="772" width="190" height="32" rx="16" fill="${G2}"/>` + txt(195, 793, 'Gesperrt bis 06:00', { size: 13.5, weight: 600, anchor: 'middle', fill: INK2 }),
    652, 853,
  );

  // ---------- Fremde treffen ----------

  /** Wer kommt: Ein Strich unter dem Punkt heisst «draussen gesehen». Neue haben noch keinen. */
  SCREENS.T7_wer_kommt = () => {
    const d = ridge([{ x: -30, y: 262, k: 't' }, { x: 40, y: 258, k: 't' }, { x: 262, y: 158, k: 'g' }, { x: 338, y: 262, k: 't' }, { x: 430, y: 262, k: 't' }]);
    const strich = (y) => stroke(`M19 ${y + 22}C31 ${y + 20} 48 ${y + 23} 62 ${y + 21}`, { w: 3.8, profile: 'gleich', wobble: 0.3, step: 1, smooth: 1, taperLen: 6 });
    const row = (y, ini, name, sub, gesehen) => (gesehen
      ? person(40, y, 15, ini, INK, WHITE) + strich(y)
      : `<circle cx="40" cy="${y}" r="14.4" fill="#fff" stroke="${INK}" stroke-width="1.6"/>` + txt(40, y + 4.6, ini, { size: 12.5, weight: 650, anchor: 'middle', ls: 0.2 }))
      + txt(76, y - 2, name, { size: 17.5, weight: 650, ls: -0.2 }) + txt(76, y + 18, sub, { size: 13.5, fill: INK2 });
    return phone(
      caps(24, 78, 'BOULDERN NACH FEIERABEND', { fill: INK3 }) + txt(24, 114, 'Wer kommt', { size: 30, weight: 750, ls: -0.9 })
      + stroke(d, { w: 10, profile: byHeight(262, 158), taper: [false, false], fill: INK })
      + crowd(d, [[112, 'AC'], [142, 'LB'], [172, 'MR'], [202, 'GD']], 11.5, INK, WHITE)
      + dot(30, 236, 12, RED, 'du7') + caps(262, 140, 'DO 18:15', { anchor: 'middle' })
      + row(328, 'AC', 'Andri Caduff', 'lädt ein · 14 Mal draussen gesehen', true)
      + row(394, 'LB', 'Luca Bundi', '6 Mal draussen gesehen', true)
      + row(460, 'MR', 'Mirjam Rageth', '3 Mal draussen gesehen', true)
      + row(526, 'GD', 'Gian Decurtins', 'neu hier · kommt zum ersten Mal', false)
      + hair(24, 566, 366)
      + txt(24, 596, 'Kletterhalle Chur. Offen bis 22 Uhr,', { size: 14, fill: INK2 }) + txt(24, 616, 'an der Theke ist immer jemand.', { size: 14, fill: INK2 })
      + dot(52, 716, 26, RED, 'cta7w') + txt(90, 713, 'Ich komm mit', { size: 21, weight: 700, ls: -0.3 })
      + txt(90, 734, 'Noch 2 Plätze frei.', { size: 12.5, fill: INK3 })
      + miniLine(798, INK3, RED),
    );
  };

  /** Altersgrenzen auf einer Linie. */
  SCREENS.T7_alter = () => {
    const x = (a) => 80 + (a - 14) * 92; const base = 150;
    const span = (y, a, label, o = {}) => stroke(`M${x(a)} ${y}C${x(a) + 120} ${y - 2} 560 ${y + 2} 690 ${y}`, { w: 5, profile: 'gleich', taper: [true, false], wobble: 0.5, opacity: o.opacity })
      + txt(x(a), y - 11, label, { size: 13, weight: 650 });
    return svg(720, 186,
      span(42, 16, 'A ab 16') + span(78, 18, 'B ab 18') + span(114, 14, 'C jünger, mit Einwilligung der Eltern', { opacity: 0.42 })
      + `<path d="M40 ${base}H700" stroke="${HAIR}" stroke-width="1.2"/>`
      + [14, 15, 16, 17, 18, 19, 20].map((a) => `<path d="M${x(a)} ${base - 5}V${base + 5}" stroke="${INK3}" stroke-width="1.2"/>` + caps(x(a), base + 24, String(a), { anchor: 'middle', fill: a === 18 ? INK : INK3 })).join('')
      + person(x(19), base - 15, 11, 'SC', INK, WHITE)
      + caps(700, base + 24, 'JAHRE', { anchor: 'end', fill: INK3 }));
  };

  // ---------- Gerecht ----------

  /** Ein Treffen mit Kostenzeile: Die Zahl steht da, bezahlt wird vor Ort. */
  SCREENS.T7_kosten = () => {
    const d = ridge([{ x: -30, y: 392, k: 't' }, { x: 26, y: 388, k: 't' }, { x: 236, y: 196, k: 'g' }, { x: 330, y: 392, k: 't' }, { x: 430, y: 392, k: 't' }]);
    const m = ridge([{ x: 26, y: 388, k: 't' }, { x: 236, y: 196, k: 'g' }, { x: 330, y: 392, k: 't' }]);
    const zeile = (y, label, wert, sub) => txt(24, y, label, { size: 12.5, fill: INK3 }) + txt(24, y + 23, wert, { size: 16.5, weight: 650, ls: -0.2 })
      + (sub ? txt(24, y + 44, sub, { size: 13.5, fill: INK2 }) : '');
    return phone(
      caps(24, 78, 'FEIERABEND-BOULDER', { fill: INK3 }) + txt(24, 112, 'Bouldern nach Feierabend', { size: 25, weight: 750, ls: -0.7 })
      + clipTo(m, 394, img('r07', 10, 150, 340, 260))
      + stroke(d, { w: 12, profile: byHeight(392, 196), taper: [false, false], fill: INK })
      + crowd(d, [[84, 'AC'], [114, 'LB'], [142, 'MR']], 12, INK, WHITE) + dot(172, yAt(d, 172) - 19, 13, RED, 'ichk7')
      + caps(236, 172, 'DO 18:15', { anchor: 'middle' })
      + zeile(434, 'Kostet', 'Eintritt 19 Fr., Schuhe leihen 5 Fr.', 'Du zahlst an der Kasse, nicht in der App.')
      + hair(24, 496, 366)
      + zeile(524, 'Hinkommen', 'Bus ab Bahnhof 17:52', 'Zu Fuss 25 Minuten.')
      + hair(24, 586, 366)
      + zeile(614, 'Für wen', 'Einstieg. Niemand muss etwas können.')
      + hair(24, 660, 366)
      + dot(48, 728, 24, RED, 'ctak7') + txt(84, 725, 'Du bist dabei', { size: 20, weight: 700, ls: -0.3 }) + txt(84, 746, 'mit Andri, Luca und Mirjam', { size: 12.5, fill: INK3 })
      + txt(366, 732, 'Absagen', { size: 14, weight: 600, fill: INK2, anchor: 'end' })
      + miniLine(798, INK3, RED),
    );
  };

  // ---------- Für alle lesbar ----------

  /** Dieselbe Linie, gerade gezogen: grosse Schrift, gleiche Reihenfolge, der rote Punkt bleibt der Knopf. */
  SCREENS.T7_liste = () => {
    const eintrag = (y, zeit, was, wer) => dot(40, y - 9, 6.5, INK, 'l' + y)
      + txt(66, y, zeit, { size: 27, weight: 800, ls: -0.9 }) + txt(66, y + 27, was, { size: 18.5, weight: 650, ls: -0.2 })
      + txt(66, y + 50, wer, { size: 15.5, fill: INK2 })
      + dot(80, y + 86, 14, RED, 'lc' + y) + txt(104, y + 92, 'Ich komm mit', { size: 18, weight: 700, ls: -0.2 });
    return phone(
      caps(24, 78, 'DONNERSTAG, 3. DEZEMBER', { fill: INK3 })
      + stroke('M40 118C43 300 37 520 40 768', { w: 4.6, profile: 'gleich', wobble: 0.8, taper: [true, true] })
      + dot(40, 124, 13, RED, 'ldu') + txt(66, 131, 'Jetzt', { size: 20, weight: 700 })
      + eintrag(214, 'HEUTE 14:00', 'Lismi-Runde Thusis', '5 gehen. Platz für alle.')
      + eintrag(404, 'HEUTE 18:15', 'Bouldern nach Feierabend', '4 gehen. 2 Plätze frei.')
      + eintrag(594, 'SA 06:42', 'Skitour Dreibündenstein', '4 gehen. 2 Plätze frei.')
      + hair(24, 780, 366)
      + txt(24, 812, 'Hinter dir', { size: 15, weight: 600, fill: INK2 }) + txt(195, 812, 'Jetzt', { size: 15, weight: 700, anchor: 'middle' })
      + txt(366, 812, 'Vor dir', { size: 15, weight: 600, fill: INK2, anchor: 'end' }),
    );
  };

  // ---------- Privatsphäre ----------

  /** Ein Bild vom Treffen: Wer dabei war, kann es zurückziehen. Zwei gleich grosse Worte, keines rot. */
  SCREENS.T7_foto = () => phone(
    img('r07', 0, 0, 390, 844) + shade(0, 150, 'rgba(11,24,38,.55)', 'rgba(11,24,38,0)') + shade(430, 844, 'rgba(11,24,38,0)', 'rgba(11,24,38,.95)')
    + txt(24, 80, 'Bild vom Donnerstag', { size: 14, weight: 600, fill: WHITE })
    + person(42, 588, 17, 'AC', WHITE, INK) + txt(68, 594, 'von Andri Caduff', { size: 16, weight: 650, fill: WHITE })
    + txt(24, 648, 'Du warst dabei.', { size: 30, weight: 750, fill: WHITE, ls: -0.9 })
    + txt(24, 678, 'Bis morgen früh sehen es nur die fünf,\ndie in der Halle waren.', { size: 15.5, fill: WHITE, lh: 21, opacity: 0.9 })
    + `<path d="M24 740H366" stroke="#fff" stroke-width="1" opacity=".35"/>`
    + txt(24, 788, 'Zurückziehen', { size: 21, weight: 700, fill: WHITE, ls: -0.3 })
    + txt(366, 788, 'Passt', { size: 21, weight: 700, fill: WHITE, ls: -0.3, anchor: 'end' }),
    { bg: NIGHT, ink: WHITE },
  );
})();
