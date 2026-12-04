// Bilder der App für die Präsentation: feiner als die Skizzen im Handbuch.
// Nicht Teil des PDFs (liegt bewusst nicht in ux/). Nutzt die Helfer aus kit.js.
(() => {
  const GRAU = '#9AA8B5', SOFT = '#EEF2F5';
  let n = 0;

  /** Telefon mit dünnem Rand. */
  function tel(inner, o = {}) {
    const id = 'ab' + ++n;
    return `<svg viewBox="-5 -5 400 854" xmlns="${NS}" font-family="Inter, sans-serif" style="color:${INK}">
<defs><clipPath id="${id}"><rect width="390" height="844" rx="48"/></clipPath></defs>
<rect x="-3" y="-3" width="396" height="850" rx="51" fill="#1B2A3A"/>
<g clip-path="url(#${id})"><rect width="390" height="844" fill="${o.bg ?? '#fff'}"/>${inner}</g>
<rect x="150" y="12" width="90" height="26" rx="13" fill="#0d1117"/></svg>`;
  }
  const strich = (o = {}) => `fill="none" stroke="${o.c ?? INK}" stroke-width="${o.w ?? 2.3}" stroke-linecap="round" stroke-linejoin="round"`;

  /** Leiste unten: nur Zeichen, kein Text. */
  function leiste(aktiv, dunkel) {
    const on = dunkel ? WHITE : INK, off = dunkel ? 'rgba(255,255,255,.6)' : '#8494A3', y = 804, xs = [105, 195, 285];
    const ic = [
      (x, c) => `<path d="M${x - 6} ${y - 9}L${x + 8.5} ${y}L${x - 6} ${y + 9}Z" ${strich({ c, w: 2.4 })}/>`,
      (x, c) => `<path d="M${x - 13} ${y + 8}L${x - 3.5} ${y - 8}L${x + 2} ${y - 0.5}L${x + 4.5} ${y - 4}L${x + 13} ${y + 8}" ${strich({ c, w: 2.4 })}/>`,
      (x, c) => `<circle cx="${x}" cy="${y}" r="9.5" ${strich({ c, w: 2.4 })}/>`,
    ];
    return (dunkel ? '' : `<rect x="0" y="784" width="390" height="60" fill="#fff"/><path d="M0 784.5H390" stroke="${HAIR}"/>`)
      + ic.map((f, i) => f(xs[i], i === aktiv ? on : off)).join('') + `<circle cx="${xs[aktiv]}" cy="${y + 18}" r="2.2" fill="${on}"/>` + heim(on);
  }
  const heim = (c = INK) => `<rect x="135" y="830" width="120" height="4" rx="2" fill="${c}" opacity=".8"/>`;

  /** Ein echtes Herz, fein gezeichnet. voll: rot gefüllt. */
  function herz(x, y, s, o = {}) {
    const c = o.voll ? RED : (o.c ?? WHITE), w = 2.1 / s;
    const koerper = 'M8 3.4H10.3V6.5C10.7 5.1 11.8 4.2 13.3 4.2C15.3 4.2 16.6 5.6 16.6 7.4L18.9 5.6L20.3 7.4L18.2 9.2C20 10.4 20.6 12.6 20 14.8C19.2 17.8 16.4 20.4 13.2 21.6C9.2 20.6 5.4 17.6 4.6 13.6C4.1 11 5.4 8.6 8 7.8Z';
    const adern = 'M12.7 8.8C12.7 7.4 13.2 6.6 14.2 6.6M14.8 10.2C13.4 13 12.8 16.6 13.2 20.4M10.4 12.4C9.6 13.8 9.4 15.4 9.8 17';
    return `<g transform="translate(${x - 12 * s} ${y - 12 * s}) scale(${s})">`
      + `<path d="${koerper}" fill="${o.voll ? RED : 'none'}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`
      + `<path d="${adern}" fill="none" stroke="${o.voll ? 'rgba(255,255,255,.8)' : c}" stroke-width="${w * 0.8}" stroke-linecap="round"/></g>`;
  }
  const blase = (x, y, s, c = WHITE) => `<g transform="translate(${x - 12 * s} ${y - 12 * s}) scale(${s})"><path d="M5 6.5C5 5.1 6.1 4 7.5 4H16.5C17.9 4 19 5.1 19 6.5V13.5C19 14.9 17.9 16 16.5 16H10.4L6.6 19.4V15.9C5.7 15.6 5 14.6 5 13.5Z" fill="none" stroke="${c}" stroke-width="${2.1 / s}" stroke-linejoin="round"/></g>`;
  const merken = (x, y, s, o = {}) => `<g transform="translate(${x - 12 * s} ${y - 12 * s}) scale(${s})"><path d="M7 3.8H17V20.2L12 16.6L7 20.2Z" fill="${o.voll ? (o.c ?? WHITE) : 'none'}" stroke="${o.c ?? WHITE}" stroke-width="${2.1 / s}" stroke-linejoin="round"/></g>`;
  const pfeil = (x, y, c = WHITE) => `<path d="M${x - 3} ${y - 6}L${x + 3.5} ${y}L${x - 3} ${y + 6}" ${strich({ c, w: 2.9 })}/>`;
  const knopf = (x, y, label, sub, o = {}) => `<circle cx="${x}" cy="${y}" r="17" fill="${o.fill ?? INK}"/>` + pfeil(x, y)
    + txt(x + 30, y + (sub ? -2 : 5), label, { size: 15, weight: 650, ls: -0.2 }) + (sub ? txt(x + 30, y + 15, sub, { size: 11, fill: INK3 }) : '');
  const kopf = (y0, y1, a = 0.45) => shade(y0, y1, `rgba(8,16,26,${a})`, 'rgba(8,16,26,0)');
  const fuss = (y0, y1, a = 0.5) => shade(y0, y1, 'rgba(8,16,26,0)', `rgba(8,16,26,${a})`);
  const kl = (x, y, s, o = {}) => txt(x, y, s, { size: 9.5, weight: 650, ls: 1.2, ...o });
  const mensch = (x, y, ini, o = {}) => `<circle cx="${x}" cy="${y}" r="${o.r ?? 10}" fill="${o.fill ?? WHITE}"/>` + txt(x, y + (o.r ?? 10) * 0.36, ini, { size: (o.r ?? 10) * 0.84, weight: 650, fill: o.ink ?? INK, anchor: 'middle' });

  /** Die Linie liegt fein über dem Foto, das Foto bleibt ganz. */
  function linie(form, x0, x1, base, hh) {
    const fk = formKeys(form, x0, x1, base, hh);
    return ridge([{ x: -30, y: base, k: 't' }, { x: x0, y: base, k: 't' }, ...fk.keys, { x: 430, y: base, k: 't' }]);
  }
  const zug = (d, c = WHITE, w = 3.6) => stroke(d, { w, profile: 'gleich', taper: [false, false], fill: c, wobble: 0.25 });
  const SKI = [[1618, 1380], ...GELAENDE.dreibuendenstein.filter(([x]) => x > 1618)];

  // ====================== 1, 2 · Reel: Fotos, am Schluss die Strecke ======================
  // Die Spur ist ein Entwurf, keine echte Aufzeichnung. Hin über Kehren, zurück auf dem anderen Weg.
  const SPUR = [[.10, .94], [.15, .87], [.19, .80], [.27, .76], [.32, .68], [.38, .62], [.45, .58], [.55, .54], [.43, .49], [.56, .44], [.44, .39], [.58, .34],
    [.47, .29], [.60, .24], [.66, .18], [.74, .13], [.82, .08], [.88, .17], [.90, .29], [.85, .40], [.78, .50], [.70, .59], [.61, .66], [.49, .72], [.37, .80], [.24, .87], [.13, .93]];
  const FOTOS = [['r13-1', 4], ['r13-2', 10], ['r13-3', 16]]; // Foto und Stelle auf der Spur
  function spur(x, y, w, h, o = {}) {
    const r = rng(o.seed ?? 21), amp = o.amp ?? 1, P = SPUR.map(([a, b]) => [x + a * w, y + b * h]);
    const bis = o.bis ?? P.length - 1, pts = [];
    for (let i = 0; i < bis; i++) {
      const [a, b] = P[i], [c, d] = P[i + 1], k = Math.max(2, Math.round(Math.hypot(c - a, d - b) / (o.schritt ?? 5)));
      for (let j = 0; j < k; j++) { const t = j / k; pts.push([a + (c - a) * t + (r() - 0.5) * amp, b + (d - b) * t + (r() - 0.5) * amp]); }
    }
    pts.push(P[bis]);
    return { d: 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), P };
  }
  const segs = (n, akt) => Array.from({ length: n }, (_, i) => { const w = (350 - (n - 1) * 4) / n;
    return `<rect x="${20 + i * (w + 4)}" y="54" width="${w}" height="3" rx="1.5" fill="${WHITE}" opacity="${i <= akt ? 1 : 0.4}"/>`; }).join('');
  const aktionen = (y, o = {}) => herz(38, y, 1.3, { voll: true }) + txt(60, y + 5, '48', { size: 13, weight: 600, fill: WHITE })
    + blase(108, y, 1.3) + txt(130, y + 5, '12', { size: 13, weight: 600, fill: WHITE }) + merken(o.mx ?? 352, y, 1.3, { voll: true });
  const autor = (y) => mensch(36, y, 'AC', { r: 13 }) + txt(58, y - 4, 'Andri C.', { size: 13.5, weight: 650, fill: WHITE }) + txt(58, y + 12, 'Wanderung zur Hütte', { size: 11, fill: WHITE, opacity: 0.78 });
  const naechstes = (y) => `<path d="M24 ${y - 18.5}H366" stroke="rgba(255,255,255,.22)"/>` + txt(24, y, 'Nächstes mit Andri · Sa 5. Dez, Skitour', { size: 11.5, fill: WHITE, opacity: 0.88 })
    + `<path d="M${362} ${y - 8}L${366} ${y - 4}L${362} ${y}" ${strich({ c: WHITE, w: 1.9 })}/>`;

  SCREENS.AB_reel = () => {
    const kx = 280, ky = 548, s = spur(kx, ky, 88, 84, { amp: 0.35, schritt: 3 }), b = spur(kx, ky, 88, 84, { amp: 0.35, schritt: 3, bis: FOTOS[1][1] }), [px, py] = s.P[FOTOS[1][1]];
    return tel(img('r13-2', 0, 0, 390, 844) + kopf(0, 150) + fuss(470, 844, 0.85) + segs(4, 1)
      + `<path d="${s.d}" ${strich({ c: 'rgba(255,255,255,.42)', w: 1.6 })}/><path d="${b.d}" ${strich({ c: WHITE, w: 2.0 })}/>`
      + `<circle cx="${px}" cy="${py}" r="3" fill="${WHITE}"/><circle cx="${px}" cy="${py}" r="6" fill="none" stroke="${WHITE}" stroke-width="1.2" opacity=".7"/>`
      + autor(606) + txt(24, 650, 'Um sieben los, um zehn Kaffee oben.', { size: 14, fill: WHITE })
      + aktionen(690) + naechstes(752) + leiste(0, true), { bg: NIGHT });
  };

  SCREENS.AB_strecke = () => {
    const s = spur(46, 128, 298, 380, { amp: 1.1, schritt: 5 });
    const blur = `<filter id="abBlur"><feGaussianBlur stdDeviation="18"/></filter>`;
    const pins = FOTOS.map(([f, i], k) => { const [x, y] = s.P[i], dx = k === 1 ? -34 : 30;
      return `<path d="M${x} ${y}L${x + dx * 0.62} ${y - 14}" stroke="${WHITE}" stroke-width="1.3" opacity=".7"/><circle cx="${x}" cy="${y}" r="2.6" fill="${WHITE}"/>`
        + img(f, x + dx - 18, y - 36, 36, 36, 'clip-path="inset(0 round 50%)"') + `<circle cx="${x + dx}" cy="${y - 18}" r="18" fill="none" stroke="${WHITE}" stroke-width="2.0"/>`; }).join('');
    const prof = ridge([{ x: 24, y: 640, k: 't' }, { x: 70, y: 634, k: 't' }, { x: 132, y: 612, k: 'g' }, { x: 150, y: 618, k: 't' }, { x: 198, y: 592, k: 'g' }, { x: 222, y: 606, k: 't' }, { x: 280, y: 624, k: 't' }, { x: 366, y: 640, k: 't' }]);
    const [sx, sy] = s.P[0];
    const zahl = (x, a, b) => txt(x, 562, a, { size: 20, weight: 650, ls: -0.5, fill: WHITE }) + txt(x, 580, b, { size: 10.5, fill: WHITE, opacity: 0.72 });
    return tel(`<defs>${blur}</defs><g filter="url(#abBlur)" opacity=".55">${img('r13-3', -40, -40, 470, 924)}</g><rect width="390" height="844" fill="rgba(8,16,26,.55)"/>`
      + segs(4, 3) + kl(24, 92, 'DIE STRECKE', { fill: WHITE, opacity: 0.85 })
      + `<path d="${s.d}" ${strich({ c: WHITE, w: 3.4 })}/>` + `<circle cx="${sx}" cy="${sy}" r="5" fill="${NIGHT}" stroke="${WHITE}" stroke-width="2.2"/>` + pins
      + zahl(24, '11,4 km', 'Strecke') + zahl(138, '860 m', 'hinauf') + zahl(246, '4 h 10', 'unterwegs')
      + `<path d="${prof}" ${strich({ c: 'rgba(255,255,255,.7)', w: 1.7 })}/>`
      + txt(24, 666, 'Aus der Uhr übernommen. Anfang und Ende verwischt.', { size: 11, fill: WHITE, opacity: 0.7 })
      + aktionen(708) + naechstes(764) + leiste(0, true), { bg: NIGHT });
  };

  // ====================== 2 · Kommentare mit GIF ======================
  SCREENS.AB_kommentare = () => {
    const zeile = (y, ini, name, zeit, text) => mensch(38, y, ini, { r: 14, fill: INK, ink: WHITE })
      + txt(62, y - 4, name, { size: 12.5, weight: 650 }) + txt(332, y - 4, zeit, { size: 11, fill: GRAU, anchor: 'end' }) + herz(358, y - 2, 0.8, { c: INK3 })
      + (text ? txt(62, y + 14, text, { size: 13.5, fill: INK2 }) : '');
    return tel(img('r13-2', 0, 0, 390, 844) + `<rect width="390" height="844" fill="rgba(8,16,26,.38)"/>` + segs(4, 1)
      + `<g transform="translate(0 34)"><rect x="0" y="292" width="390" height="570" rx="22" fill="#fff"/><rect x="171" y="302" width="48" height="4" rx="2" fill="${HAIR}"/>`
      + txt(195, 336, '12 Kommentare', { size: 13.5, weight: 650, anchor: 'middle' })
      + zeile(380, 'NC', 'Nina C.', '2 Std', 'Die Kehren unter dem Fels. So schön.')
      + zeile(436, 'LB', 'Luca B.', '1 Std', '')
      + img('r09', 62, 446, 168, 112, 'clip-path="inset(0 round 10)"') + `<rect x="70" y="534" width="32" height="17" rx="8.5" fill="#fff" opacity=".92"/>` + txt(86, 546, 'GIF', { size: 9.5, weight: 750, anchor: 'middle' })
      + zeile(594, 'LD', 'Ladina D.', '40 Min', 'Nächstes Mal komm ich mit.')
      + zeile(652, 'AC', 'Andri C.', '12 Min', 'Sa 5. Dez, Skitour. Zwei Plätze frei.') + txt(62, 686, 'Treffen ansehen', { size: 12, weight: 650 })
      + `<path d="M0 724.5H390" stroke="${HAIR}"/>`
      + `<rect x="16" y="740" width="296" height="42" rx="21" fill="${SOFT}"/>` + txt(36, 766, 'Schreib etwas …', { size: 13.5, fill: GRAU })
      + `<rect x="258" y="749" width="44" height="24" rx="12" fill="none" stroke="${INK}" stroke-width="1.7"/>` + txt(280, 765, 'GIF', { size: 10.5, weight: 750, anchor: 'middle' })
      + `<circle cx="344" cy="761" r="19" fill="${INK}"/><path d="M344 769V753M337.5 759L344 752.5L350.5 759" ${strich({ c: WHITE, w: 2.6 })}/></g>`
      + heim(), { bg: NIGHT });
  };

  // ====================== 3, 4 · Treffen ======================
  function treffen(o) {
    const base = 500, d = linie(o.form, o.x0 ?? 24, o.x1 ?? 366, base, o.hh ?? 210);
    const xs = o.xs ?? o.leute.map((_, i) => 70 + i * 26);
    return tel(img(o.foto, 0, 0, 390, 556) + kopf(0, 150, 0.5) + fuss(396, 556, 0.3)
      + kl(24, 72, o.gruppe, { fill: WHITE })
      + zug(d) + o.leute.map((ini, i) => mensch(xs[i], yAt(d, xs[i]) - 15, ini)).join('')
      + txt(24, 594, o.titel, { size: 17, weight: 650, ls: -0.3 })
      + txt(24, 630, o.zeit, { size: 27, weight: 700, ls: -0.9 })
      + txt(24, 656, o.ort, { size: 13.5, weight: 600 }) + txt(24, 676, o.angabe, { size: 12, fill: INK3 })
      + dot(39, 736, 15, RED, 'ab' + o.titel) + txt(66, 732, 'Ich komm mit', { size: 15, weight: 650, ls: -0.2 }) + txt(66, 749, o.frei, { size: 11, fill: INK3 })
      + merken(354, 736, 1.25, { c: INK })
      + leiste(1));
  }
  SCREENS.AB_ski = () => treffen({ form: SKI, hh: 220, foto: 'r02', gruppe: 'SCHNEE · FRÜHSCHICHT', titel: 'Skitour Dreibündenstein', leute: ['LD', 'NC', 'LB', 'AC'], xs: [70, 96, 122, 148], zeit: 'Sa 5. Dez · 06:42', ort: 'Talstation Brambrüesch', angabe: '4 Stunden · 780 Höhenmeter · Bus 06:18', frei: 'Noch 2 Plätze' });
  SCREENS.AB_ton = () => treffen({ form: 'd', hh: 170, x0: 96, x1: 294, foto: 'r12-poster', gruppe: 'HANDWERK · OFFENE WERKSTATT', titel: 'Töpfern am Abend', leute: ['MT', 'SC', 'NC'], xs: [148, 170, 192], zeit: 'Mi 9. Dez · 19:00', ort: 'Werkstatt, Thusis', angabe: '2 Stunden · ohne Vorkenntnis · 8 Franken', frei: 'Noch 3 Plätze' });

  // ====================== 5 · Deine Woche ======================
  SCREENS.AB_woche = () => {
    const d = linie(SKI, 150, 366, 262, 120);
    const tage = [['DO', '2'], ['FR', '3'], ['SA', '1'], ['SO', '–'], ['MO', '1'], ['DI', '2'], ['MI', '–']];
    const reihe = (y, foto, zeit, titel, ort, leute) => img(foto, 24, y - 22, 54, 54, 'clip-path="inset(0 round 9)"')
      + txt(92, y - 2, zeit, { size: 15, weight: 650 }) + txt(146, y - 4, titel, { size: 13.5, weight: 600 }) + txt(146, y + 13, ort, { size: 11.5, fill: INK3 })
      + leute.map((ini, i) => mensch(352 - (leute.length - 1 - i) * 14, y + 4, ini, { r: 7.5, fill: INK, ink: WHITE })).join('');
    const V = 46;
    return tel(img('r02', 0, 0, 390, 292 + V) + kopf(0, 230, 0.62) + fuss(240, 292 + V, 0.25)
      + kl(24, 72, 'DEIN NÄCHSTES', { fill: WHITE }) + txt(24, 108, 'Sa 06:42', { size: 26, weight: 700, ls: -0.8, fill: WHITE })
      + txt(24, 130, 'Skitour Dreibündenstein · übermorgen', { size: 12, fill: WHITE, opacity: 0.95 })
      + `<g transform="translate(0 ${V})">` + zug(d, WHITE, 3.2) + ['LD', 'NC', 'LB'].map((ini, i) => mensch(172 + i * 24, yAt(d, 172 + i * 24) - 13, ini, { r: 9 })).join('') + dot(250, yAt(d, 250) - 13, 9, RED, 'wo')
      + kl(24, 330, 'OFFEN IN DEINER GEGEND', { fill: INK3 }) + `<circle cx="357" cy="326" r="6" ${strich({ c: INK, w: 2.2 })}/><path d="M361.5 330.5L366 335" ${strich({ c: INK, w: 2.2 })}/>`
      + tage.map(([t, z], i) => { const x = 40 + i * 51.7, a = i === 1; return kl(x, 362, t, { anchor: 'middle', fill: a ? INK : GRAU, size: 9 }) + txt(x, 380, z, { size: 12, anchor: 'middle', weight: a ? 650 : 400, fill: a ? INK : GRAU }) + (a ? `<rect x="${x - 9}" y="388" width="18" height="2" rx="1" fill="${INK}"/>` : ''); }).join('')
      + `<path d="M24 398.5H366" stroke="${HAIR}"/>`
      + reihe(442, 'r06-poster', '18:00', 'Velo-Werkstatt', 'Domat/Ems · 4 frei', ['FB']) + `<path d="M92 482.5H366" stroke="${HAIR}"/>`
      + reihe(522, 'r08', '19:30', 'Spielabend', 'Bei Mirjam, Chur · 3 frei', ['AC', 'MR']) + `<path d="M92 562.5H366" stroke="${HAIR}"/>`
      + reihe(602, 'r09', '20:15', 'Mondscheinlauf', 'Rossboden, Chur · 6 frei', ['NC', 'MT', 'GD'])
      + `<circle cx="41" cy="690" r="17" fill="${INK}"/><path d="M41 683V697M34 690H48" ${strich({ c: WHITE, w: 2.6 })}/>`
      + txt(71, 688, 'Selbst einladen', { size: 15, weight: 650, ls: -0.2 }) + txt(71, 705, 'Ein Satz genügt.', { size: 11, fill: INK3 }) + '</g>'
      + leiste(1));
  };

  // ====================== 6 · Einladen in eigenen Worten ======================
  SCREENS.AB_einladen = () => {
    const satz = 'Samstag früh Skitour auf den Dreibünden-\nstein. Wir treffen uns 6:42 bei der Tal-\nstation Brambrüesch, zurück gegen Mittag.';
    const z = (y, a, b) => txt(24, y, a, { size: 11.5, fill: INK3 }) + txt(84, y, b, { size: 13.5, weight: 600 }) + `<path d="M351 ${y - 4}L355 ${y}L362 ${y - 8}" ${strich({ c: INK, w: 2.3 })}/>`;
    const fotos = [['r02', 'Januar · Nina C.'], ['r13-1', 'Juli · Luca B.'], ['r13-3', 'Juli · Andri C.']];
    return tel(kl(24, 72, 'EINLADEN', { fill: INK3 })
      + `<rect x="16" y="88" width="358" height="104" rx="14" fill="${SOFT}"/>` + txt(32, 118, satz, { size: 13.5, lh: 20 })
      + `<rect x="345" y="168" width="7" height="11" rx="3.5" fill="none" stroke="${INK}" stroke-width="1.9"/><path d="M341.5 175a7 7 0 0 0 14 0M348.5 182v3" ${strich({ c: INK, w: 1.9 })}/>`
      + kl(24, 226, 'DARAUS GEMACHT · STIMMT ES?', { fill: INK3 })
      + z(256, 'Was', 'Skitour Dreibündenstein') + `<path d="M24 268.5H366" stroke="${HAIR}"/>`
      + z(290, 'Wann', 'Sa 5. Dez, 06:42 bis etwa 12') + `<path d="M24 302.5H366" stroke="${HAIR}"/>`
      + z(324, 'Wo', 'Talstation Brambrüesch, Chur') + `<path d="M24 336.5H366" stroke="${HAIR}"/>`
      + txt(24, 368, 'Wie viele können mit?', { size: 15, weight: 650, ls: -0.2 }) + txt(24, 386, 'Das fehlt noch, sonst nichts.', { size: 11.5, fill: INK3 })
      + `<circle cx="356" cy="370" r="8" fill="none" stroke="${INK}" stroke-width="2.0"/>`
      + kl(24, 428, 'FOTOS VOM ORT', { fill: INK3 })
      + fotos.map(([f, l], i) => img(f, 24 + i * 116, 440, 110, 196, 'clip-path="inset(0 round 10)"') + txt(24 + i * 116, 652, l, { size: 10.5, fill: INK3 })).join('')
      + `<rect x="24.75" y="440.75" width="108.5" height="194.5" rx="10" fill="none" stroke="${INK}" stroke-width="2.2"/>`
      + txt(24, 684, 'Foto vom Ort, nicht von diesem Treffen.', { size: 12, weight: 600 }) + txt(24, 702, 'Mit Namen, und nur, wenn es erlaubt wurde.', { size: 11, fill: INK3 })
      + knopf(41, 766, 'Weiter', 'Als Nächstes: der Treffpunkt im Foto.') + heim());
  };

  // ====================== 7 · Hinkommen ======================
  SCREENS.AB_hinkommen = () => {
    const halt = (y, zeit, a, b) => `<circle cx="34" cy="${y}" r="5" fill="#fff" stroke="${INK}" stroke-width="2.2"/>` + txt(54, y + 5, zeit, { size: 14, weight: 650 })
      + txt(108, y + 5, a, { size: 13.5, weight: 600 }) + (b ? txt(108, y + 22, b, { size: 11.5, fill: INK3 }) : '');
    return tel(img('r02', 0, 0, 390, 176) + `<rect width="390" height="176" fill="rgba(8,16,26,.3)"/>` + kopf(0, 110, 0.45) + fuss(90, 176, 0.45)
      + kl(24, 72, 'SA 5. DEZ · HINKOMMEN', { fill: WHITE }) + txt(24, 150, 'Skitour Dreibündenstein', { size: 15, weight: 650, fill: WHITE })
      + txt(24, 238, '05:46', { size: 36, weight: 700, ls: -1.2 }) + txt(134, 222, 'los', { size: 15, weight: 650 }) + txt(134, 239, 'ab Domat/Ems, Crusch', { size: 12, fill: INK3 })
      + `<path d="M34 290V510" stroke="${INK}" stroke-width="2.2"/>`
      + dot(34, 290, 7, RED, 'hk') + txt(54, 295, '05:46', { size: 14, weight: 650 }) + txt(108, 295, 'zu Fuss, 10 Minuten', { size: 13.5, weight: 600 })
      + halt(362, '05:56', 'Bus 10', 'ab Domat/Ems, Unterdorf') + halt(436, '06:07', 'an Brambrüeschbahn', '35 Minuten Zeit')
      + halt(510, '06:42', 'Talstation', 'mit Ladina und Nina') + mensch(330, 512, 'LD', { r: 9, fill: INK, ink: WHITE }) + mensch(352, 512, 'NC', { r: 9, fill: INK, ink: WHITE })
      + `<path d="M24 562.5H366" stroke="${HAIR}"/>`
      + txt(24, 590, 'Dein Einstieg', { size: 11, fill: INK3 }) + txt(24, 610, 'Domat/Ems, Crusch', { size: 14, weight: 600 }) + txt(366, 610, 'Ändern', { size: 12.5, weight: 600, fill: INK2, anchor: 'end' })
      + txt(24, 628, 'Nur die App kennt ihn.', { size: 11, fill: INK3 })
      + `<path d="M24 650.5H366" stroke="${HAIR}"/>`
      + txt(24, 678, 'Billett', { size: 11, fill: INK3 }) + txt(24, 698, 'Im Fahrplan der SBB öffnen', { size: 14, weight: 600 })
      + `<path d="M356 699L364 691M358 691H364V697" ${strich({ c: INK, w: 2.2 })}/>`
      + leiste(1));
  };

  // ====================== 8 · Danach ======================
  SCREENS.AB_danach = () => {
    const d = linie('g', 70, 320, 484, 150);
    return tel(img('r13-1', 0, 0, 390, 540) + kopf(0, 150, 0.5) + fuss(390, 540, 0.3)
      + kl(24, 72, 'ZURÜCK VON DER HÜTTE', { fill: WHITE })
      + zug(d) + [['LD', 122], ['NC', 148], ['LB', 174], ['AC', 228]].map(([ini, x]) => mensch(x, yAt(d, x) - 15, ini)).join('') + dot(254, yAt(d, 254) - 15, 10, RED, 'dn')
      + txt(24, 586, 'Wie war’s?', { size: 22, weight: 700, ls: -0.6 })
      + img('r13-3', 24, 608, 60, 60, 'clip-path="inset(0 round 9)"') + txt(98, 630, 'Kaffee um zehn, Nebel erst im Abstieg.', { size: 13.5, weight: 600 })
      + txt(98, 648, 'Für die Runde. Sonst sieht es niemand.', { size: 11, fill: INK3 })
      + knopf(41, 716, 'Gern wieder', 'Die vier sehen es mit deinem Namen.')
      + `<circle cx="41" cy="766" r="16.5" fill="none" stroke="${INK}" stroke-width="1.9"/>` + txt(71, 771, 'Nichts sagen', { size: 15, weight: 600, ls: -0.2 })
      + heim());
  };

  // ====================== 9, 10 · Profil ======================
  /** Die Bergkette fein über dem Foto: jedes Treffen ein Gipfel, ein Tal sinkt unter die Linie. */
  function kette(base, o = {}) {
    const r = rng(o.seed ?? 3), n = o.n ?? 8, sp = 362 / n, P = [[-10, base]]; let x = 14;
    for (let i = 0; i < n; i++) {
      const tal = (o.taeler || []).includes(i), h = tal ? -16 : 14 + r() * 34, gx = x + sp * (0.38 + r() * 0.24);
      if (tal) P.push([x + sp * 0.18, base], [gx - 5, base + 13], [gx + 6, base + 16], [x + sp * 0.86, base]);
      else P.push([x + sp * 0.06, base - r() * 3], [gx - sp * 0.16, base - h * (0.55 + r() * 0.2)], [gx - sp * 0.1, base - h * 0.62], [gx, base - h], [gx + sp * 0.14, base - h * (0.5 + r() * 0.2)], [gx + sp * 0.22, base - h * 0.56]);
      x += sp;
    }
    P.push([400, base]);
    const d = 'M' + P.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
    const lichter = Array.from({ length: o.lichter ?? 0 }, () => `<circle cx="${(10 + r() * 370).toFixed(1)}" cy="${(base + 9 + r() * 16).toFixed(1)}" r="${(0.9 + r() * 0.8).toFixed(2)}" fill="#fff" opacity="${(0.5 + r() * 0.45).toFixed(2)}"/>`).join('');
    return `<path d="${d}" ${strich({ c: WHITE, w: 2.6 })}/>` + lichter;
  }
  SCREENS.AB_profil = () => tel(img('p03', 0, 0, 390, 430) + kopf(0, 120, 0.4) + fuss(300, 430, 0.55)
    + kette(392, { seed: 5, lichter: 34 })
    + txt(24, 466, 'Ladina D.', { size: 19, weight: 650, ls: -0.3 }) + txt(24, 486, 'Chur · leitet die Frühschicht · rund 800 folgen', { size: 12, fill: INK3 })
    + `<rect x="296" y="450" width="70" height="28" rx="14" fill="none" stroke="${INK}" stroke-width="1.7"/>` + txt(331, 468, 'Folgen', { size: 12.5, weight: 600, anchor: 'middle' })
    + kl(24, 524, 'NÄCHSTES OFFENES TREFFEN', { fill: INK3 })
    + img('r02', 24, 536, 342, 84, 'clip-path="inset(0 round 12)"') + `<rect x="24" y="536" width="342" height="84" rx="12" fill="rgba(8,16,26,.32)"/>`
    + txt(40, 574, 'Sa 5. Dez · 06:42', { size: 16, weight: 700, fill: WHITE, ls: -0.3 }) + txt(40, 594, 'Skitour Dreibündenstein', { size: 11.5, fill: WHITE, opacity: 0.92 })
    + dot(36, 648, 11, RED, 'pf') + txt(56, 653, 'Ich komm mit', { size: 14, weight: 650 }) + txt(366, 653, '2 von 6 frei', { size: 11, fill: INK3, anchor: 'end' })
    + kl(24, 690, 'REELS', { fill: INK3 })
    + ['r13-1', 'r13-2', 'r17'].map((f, i) => img(f, 24 + i * 116, 702, 110, 90, 'clip-path="inset(0 round 9)"')).join('')
    + leiste(0));

  SCREENS.AB_ich = () => {
    const tiles = [['r10', 0], ['r13-2', 0], ['r06-poster', 0], ['r17', 1], ['r14', 0], ['p02', 0]];
    return tel(img('r02', 0, 0, 390, 420) + kopf(0, 120, 0.4) + fuss(290, 420, 0.55)
      + kette(386, { seed: 7, taeler: [5], lichter: 30 })
      + txt(24, 456, 'Ladina D.', { size: 19, weight: 650, ls: -0.3 }) + txt(24, 476, 'Das Tal siehst nur du.', { size: 12, fill: INK3 })
      + txt(366, 462, 'Bearbeiten', { size: 12.5, weight: 600, fill: INK2, anchor: 'end' })
      + txt(105, 518, 'Abenteuer', { size: 13, weight: 500, fill: GRAU, anchor: 'middle' }) + txt(285, 518, 'Gespeichert', { size: 13, weight: 650, anchor: 'middle' })
      + `<path d="M0 532.5H390" stroke="${HAIR}"/><rect x="245" y="531" width="80" height="2" rx="1" fill="${INK}"/>`
      + tiles.map(([f, t], i) => { const x = 24 + (i % 3) * 116, y = 548 + Math.floor(i / 3) * 122;
        return img(f, x, y, 110, 116, 'clip-path="inset(0 round 9)"') + merken(x + 94, y + 17, 0.8, { voll: true })
          + (t ? `<rect x="${x}" y="${y}" width="110" height="116" rx="9" fill="rgba(8,16,26,.35)"/>` + `<path d="M${x + 10} ${y + 98}L${x + 20} ${y + 84}L${x + 26} ${y + 91}L${x + 30} ${y + 87}L${x + 38} ${y + 98}" ${strich({ c: WHITE, w: 2.0 })}/>` + txt(x + 10, y + 74, 'Sa 20. Dez', { size: 11, weight: 650, fill: WHITE }) : ''); }).join('')
      + leiste(2));
  };
})();
