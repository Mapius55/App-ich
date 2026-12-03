"""Farbwelten aus dem Logo-Handbuch (Seite «Farbkombinationen") als CSS-Tokens.

Jede Kombination hat Grund, Linie und Punkt. Daraus werden die Tokens der App
abgeleitet und geprüft: Text mindestens 4,5:1, der Punkt mindestens 3:1,
Schrift auf dem Treffen-Knopf mindestens 4,5:1.

    python3 scripts/make-palettes.py   ->  src/ui/styles/palettes.css
"""
import pathlib

PALETTES = [
    # id, Name, Grund, Linie, Punkt (Handbuch, Seite «Farbkombinationen»)
    ("bergweg", "Bergweg", "#FFFFFF", "#1B2A3A", "#E2553F"),
    ("schneestange", "Schneestange", "#F3F6F8", "#1F2B37", "#D9530C"),
    ("haltestelle", "Haltestelle", "#F2C230", "#1F2328", "#B3261E"),
    ("arvenstube", "Arvenstube", "#7D5232", "#F4ECE2", "#FFB089"),
    ("schiefer", "Schiefer nach Regen", "#3C444B", "#CFD6DB", "#F0B552"),
    ("gletschermilch", "Gletschermilch", "#86BCB9", "#12343B", "#9C2F1C"),
    ("laerchen", "Lärchen im Oktober", "#D4952A", "#271D12", "#7A1E12"),
    ("foehnfenster", "Föhnfenster", "#B9C8D6", "#2B3949", "#B5480F"),
    ("hochnebel", "Hochnebel", "#D7DCE0", "#4A545F", "#A24F00"),
    ("sternennacht", "Sternennacht", "#0B1020", "#C9D4E6", "#FFD36E"),
    ("alpenrose", "Alpenrose", "#F2F5F1", "#1F3A2C", "#D6336C"),
    ("granit", "Bergeller Granit", "#C3BFBA", "#2A2725", "#1E6B5C"),
    ("sgraffito", "Sgraffito", "#E3E6E6", "#38332F", "#A8372A"),
    ("rheinschlucht", "Rheinschlucht", "#2F5C61", "#E9F1F0", "#F2A65A"),
    ("maiensaess", "Maiensäss", "#4A3A2C", "#EBE0CD", "#9CC46B"),
]


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) / 255 for i in (0, 2, 4))


def hexs(c):
    return "#" + "".join(f"{round(max(0, min(1, v)) * 255):02x}" for v in c)


def mix(a, b, t):
    a, b = rgb(a), rgb(b)
    return hexs(tuple(x + (y - x) * t for x, y in zip(a, b)))


def lum(h):
    def ch(v):
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4

    r, g, b = (ch(v) for v in rgb(h))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def cr(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def toward(color, target, other, need):
    """Schiebt `color` Richtung `target`, bis es gegen `other` den Kontrast `need` hat."""
    t = 0.0
    c = color
    while cr(c, other) < need and t < 1:
        t += 0.02
        c = mix(color, target, t)
    return c


def derive(ground, line, dot):
    dark = lum(ground) < lum(line)
    bg = mix(ground, line, 0.035 if not dark else 0.0)
    surface = mix(ground, "#FFFFFF", 0.55) if not dark else mix(ground, line, 0.07)
    if ground.upper() == "#FFFFFF":
        bg, surface = "#EDF2F6", "#FFFFFF"  # Seitengrund aus dem Handbuch
    surface2 = mix(bg, line, 0.10)
    rule = mix(bg, line, 0.2)
    ink = line
    ink2 = toward(mix(line, bg, 0.22), line, surface2, 6.0)
    ink3 = toward(mix(line, bg, 0.36), line, surface2, 4.6)
    # Rot = Punkt. Als Fläche für den Treffen-Knopf: weiss oder Linienfarbe drauf.
    # Weisse Schrift, wenn der Punkt dafür nur wenig dunkler werden muss, sonst dunkle.
    if cr(dot, "#FFFFFF") >= 3.6:
        on = "#FFFFFF"
        fill = toward(dot, "#000000", on, 4.5)
    else:
        on = ground if dark else line
        fill = toward(dot, "#FFFFFF" if dark else "#000000", on, 4.5)
    red = toward(dot, line, bg, 3.0)
    return dict(
        bg=bg, surface=surface, s2=surface2, line=rule, ink=ink, ink2=ink2, ink3=ink3,
        red=red, fill=fill, on=on, dark=dark, dot=dot, onink=bg,
    )


def css():
    out = [
        "/* Farbwelten aus dem Logo-Handbuch. Erzeugt von scripts/make-palettes.py, nicht von Hand ändern.",
        "   Bergweg ist die Standardfarbe und folgt dem Hell/Dunkel des Geräts (base.css).",
        "   Die anderen Farbwelten gelten fest, hell oder dunkel, wie im Handbuch. */",
        "",
    ]
    report = []
    for pid, name, ground, line, dot in PALETTES:
        if pid == "bergweg":
            continue
        t = derive(ground, line, dot)
        checks = {
            "ink/bg": cr(t["ink"], t["bg"]),
            "ink3/s2": cr(t["ink3"], t["s2"]),
            "ink2/surface": cr(t["ink2"], t["surface"]),
            "red/bg": cr(t["red"], t["bg"]),
            "on/fill": cr(t["on"], t["fill"]),
        }
        report.append((name, checks))
        out += [
            f"/* {name}: Grund {ground}, Linie {line}, Punkt {dot} */",
            f':root[data-palette="{pid}"] {{',
            f"  --bg: {t['bg']};",
            f"  --surface: {t['surface']};",
            f"  --surface-2: {t['s2']};",
            f"  --line: {t['line']};",
            f"  --ink: {t['ink']};",
            f"  --ink-2: {t['ink2']};",
            f"  --ink-3: {t['ink3']};",
            f"  --red: {t['red']};",
            f"  --red-fill: {t['fill']};",
            f"  --on-red: {t['on']};",
            f"  --on-ink: {t['onink']};",
            f"  --logo-line: {line};",
            f"  --logo-dot: {t['red']};",
            f"  --scrim: {'rgba(3, 6, 12, 0.66)' if t['dark'] else 'rgba(11, 24, 38, 0.55)'};",
            f"  color-scheme: {'dark' if t['dark'] else 'light'};",
            "}",
            "",
        ]
    return "\n".join(out), report


if __name__ == "__main__":
    text, report = css()
    root = pathlib.Path(__file__).resolve().parent.parent
    (root / "src/ui/styles/palettes.css").write_text(text)
    for name, checks in report:
        bad = [k for k, v in checks.items() if v < (3.0 if k == "red/bg" else 4.5)]
        print(f"{name:22}", " ".join(f"{k}={v:.2f}" for k, v in checks.items()), "FEHLER " + ",".join(bad) if bad else "ok")
