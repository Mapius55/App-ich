#!/usr/bin/env python3
"""Die sechs Lieder der App: eigene Stücke, hier gerechnet. Keine fremde Aufnahme, kein fremdes Stück.

    python3 scripts/make-lieder.py            # schreibt public/lied/l01.mp3 bis l06.mp3

Jedes Stück ist eine Schleife: Der Nachhall des Schlusses liegt auf dem Anfang, so beginnt es ohne Bruch von vorn.
Braucht numpy und ffmpeg.
"""
import os
import subprocess
import sys
import wave

import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "lied")


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


NAMEN = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def n(name):
    """«F#4» → MIDI-Zahl"""
    ton, rest = name[0], name[1:]
    halb = 0
    if rest[0] == "#":
        halb, rest = 1, rest[1:]
    elif rest[0] == "b":
        halb, rest = -1, rest[1:]
    return 12 * (int(rest) + 1) + NAMEN[ton] + halb


def zeit(dur):
    return np.arange(int(SR * dur)) / SR


def aus(sig, sek=0.05):
    k = min(len(sig), int(SR * sek))
    if k > 0:
        sig[-k:] *= np.linspace(1, 0, k)
    return sig


# ---------- Instrumente ----------

def zupf(m, dur, hell=0.5, halt=0.996):
    """Gezupfte Saite (Karplus-Strong), Periode um Periode gerechnet."""
    f = hz(m)
    total = int(SR * dur)
    N = max(2, int(round(SR / f)))
    rng = np.random.default_rng(m * 7 + 1)
    buf = rng.uniform(-1, 1, N)
    for _ in range(int((1 - hell) * 8)):
        buf = 0.5 * (buf + np.roll(buf, 1))
    buf -= buf.mean()
    out = np.empty(total)
    pos = 0
    while pos < total:
        k = min(N, total - pos)
        out[pos:pos + k] = buf[:k]
        buf = halt * 0.5 * (buf + np.roll(buf, 1))
        pos += N
    return aus(out / (np.abs(out).max() + 1e-9), 0.08)


def taste(m, dur, kraft=0.8):
    """Warmes Tastenspiel: ein Träger, der sich selbst leicht färbt, dazu ein kurzer heller Anschlag."""
    f = hz(m)
    t = zeit(dur)
    index = 1.5 * kraft * np.exp(-t * 5.5) + 0.22
    grund = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    anschlag = 0.16 * kraft * np.sin(2 * np.pi * f * 7 * t) * np.exp(-t * 26)
    huell = np.exp(-t * 1.5) * np.minimum(1, t / 0.004)
    return aus((grund + anschlag) * huell, 0.09)


def glocke(m, dur):
    """Spieldose: Grundton und zwei schiefe Obertöne, die schnell vergehen."""
    f = hz(m)
    t = zeit(dur)
    s = np.sin(2 * np.pi * f * t) + 0.42 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 9) + 0.2 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 16)
    return aus(s * np.exp(-t * 3.2) * np.minimum(1, t / 0.002), 0.05)


def flaeche(m, dur, verstimmt=0.0, an=1.2, ab=1.6):
    """Ein weicher, stehender Klang: wenige Obertöne, langsam an, langsam ab."""
    f = hz(m) * 2 ** (verstimmt / 1200)
    t = zeit(dur)
    s = np.zeros_like(t)
    for k in range(1, 7):
        s += np.sin(2 * np.pi * f * k * t + k * 0.7) / k ** 1.7
    s *= 1 + 0.12 * np.sin(2 * np.pi * 0.23 * t + m)
    huell = np.minimum(1, t / an) * np.minimum(1, (dur - t) / ab)
    return s * np.clip(huell, 0, 1)


def bass(m, dur):
    f = hz(m)
    t = zeit(dur)
    s = np.sin(2 * np.pi * f * t) + 0.32 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 3 * f * t)
    return aus(s * np.exp(-t * 3.4) * np.minimum(1, t / 0.006), 0.05)


def stich(m, dur, hell=1.0):
    """Kurzer, heller Ton für Akkorde im Takt: viele Obertöne, die sofort leiser werden."""
    f = hz(m)
    t = zeit(dur)
    s = np.zeros_like(t)
    for k in range(1, 10):
        s += np.sin(2 * np.pi * f * k * t) / k * np.exp(-t * (5 + k * 4.5 / hell))
    return aus(s * np.minimum(1, t / 0.003), 0.04)


def kick(dur=0.32):
    t = zeit(dur)
    f = 46 + 95 * np.exp(-t * 34)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10.5)


def rauschen(dur, seed, hoch=2):
    r = np.random.default_rng(seed).normal(0, 1, int(SR * dur))
    for _ in range(hoch):
        r = np.diff(r, prepend=0)
    return r / (np.abs(r).max() + 1e-9)


def hut(seed=3, dur=0.07):
    t = zeit(dur)
    return rauschen(dur, seed, 2) * np.exp(-t * 70)


def schuettel(seed=5, dur=0.11):
    t = zeit(dur)
    return rauschen(dur, seed, 1) * np.exp(-((t - 0.03) ** 2) / 0.0006)


def rand(seed=9, dur=0.16):
    t = zeit(dur)
    return 0.55 * rauschen(dur, seed, 1) * np.exp(-t * 34) + 0.6 * np.sin(2 * np.pi * 205 * t) * np.exp(-t * 30)


def klatsch(seed=11, dur=0.22):
    t = zeit(dur)
    r = rauschen(dur, seed, 1)
    huell = sum(np.exp(-np.maximum(0, t - d) * 60) * (t >= d) for d in (0.0, 0.011, 0.023))
    return r * huell / 3


# ---------- Mischen ----------

class Band:
    def __init__(self, takte, schlaege, bpm, nach=4.0):
        self.schlag = 60.0 / bpm
        self.lang = int(round(takte * schlaege * self.schlag * SR))
        self.trocken = np.zeros((2, self.lang + int(nach * SR)))
        self.hall = np.zeros_like(self.trocken)

    def setz(self, sig, schlag, laut=1.0, pan=0.0, hall=0.2):
        """Legt einen Klang an seine Stelle. pan −1 links bis 1 rechts; hall: Anteil, der in den Raum geht."""
        a = int(round(schlag * self.schlag * SR))
        if a < 0 or a >= self.trocken.shape[1]:
            return
        sig = sig[: self.trocken.shape[1] - a]
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        self.trocken[0, a:a + len(sig)] += sig * laut * l
        self.trocken[1, a:a + len(sig)] += sig * laut * r
        self.hall[0, a:a + len(sig)] += sig * laut * hall * l
        self.hall[1, a:a + len(sig)] += sig * laut * hall * r

    def fertig(self, raum=1.7, dumpf=0, laut=0.16):
        total = self.trocken.shape[1]
        t = zeit(raum)
        nass = np.zeros_like(self.hall)
        for c in (0, 1):
            ir = np.random.default_rng(40 + c).normal(0, 1, len(t)) * np.exp(-t * 6.9 / raum)
            ir[: int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
            for _ in range(3):
                ir = 0.5 * (ir + np.roll(ir, 1))
            ir /= np.sqrt((ir ** 2).sum())
            size = 1 << int(np.ceil(np.log2(total + len(ir))))
            nass[c] = np.fft.irfft(np.fft.rfft(self.hall[c], size) * np.fft.rfft(ir, size), size)[:total]
        mix = self.trocken + nass
        for _ in range(dumpf):
            mix = 0.5 * (mix + np.roll(mix, 1, axis=1))
        # Der Schluss klingt in den Anfang hinein.
        schleife = mix[:, : self.lang].copy()
        rest = mix[:, self.lang:]
        schleife[:, : rest.shape[1]] += rest[:, : self.lang]
        schleife -= schleife.mean(axis=1, keepdims=True)
        spitze = np.abs(schleife).max()
        rms = np.sqrt((schleife ** 2).mean())
        k = min(0.89 / spitze, laut / rms)
        return schleife * k


# ---------- Die Stücke ----------

def erste_bahn():
    """Ruhig, früh: Tasten in D-Dur, 76 Schläge."""
    b = Band(8, 4, 76)
    akkorde = [("D3", "A3", "D4", "F#4"), ("B2", "F#3", "B3", "D4"), ("G2", "D3", "G3", "B3"), ("A2", "E3", "A3", "C#4")] * 2
    muster = [0, 1, 2, 3, 2, 1, 2, 3]
    for takt, ak in enumerate(akkorde):
        b.setz(flaeche(n(ak[0]) + 12, 4 * b.schlag + 2.2, -4), takt * 4, 0.05, -0.5, 0.5)
        b.setz(flaeche(n(ak[2]), 4 * b.schlag + 2.2, 5), takt * 4, 0.045, 0.5, 0.5)
        for i, stelle in enumerate(muster):
            b.setz(taste(n(ak[stelle]), 1.6, 0.55 + 0.2 * (i == 0)), takt * 4 + i * 0.5, 0.15 if i else 0.2, (-0.25, 0.1, 0.3, -0.1)[stelle], 0.3)
    melodie = [("F#5", 0, 3), ("A5", 3, 1), ("F#5", 4, 2), ("D5", 6, 2), ("B4", 8, 2), ("D5", 10, 1), ("E5", 11, 1), ("E5", 12, 3), ("C#5", 15, 1),
               ("F#5", 16, 2), ("A5", 18, 1), ("B5", 19, 1), ("A5", 20, 2), ("F#5", 22, 2), ("G5", 24, 2), ("F#5", 26, 1), ("E5", 27, 1), ("E5", 28, 4)]
    for ton, wo, lang in melodie:
        b.setz(glocke(n(ton), lang * b.schlag + 1.2), wo, 0.3, 0.15, 0.55)
    return b.fertig(2.2)


def znueni():
    """Fröhlich, draussen: gezupft in G-Dur, 104 Schläge."""
    b = Band(12, 4, 104)
    G, C, Em, D = ("G2", "D3", "B3", "D4", "G4"), ("C3", "G3", "C4", "E4", "G4"), ("E2", "B2", "B3", "E4", "G4"), ("D3", "A3", "A3", "D4", "F#4")
    folge = [G, C, Em, D, G, C, D, D, G, Em, C, D]
    for takt, ak in enumerate(folge):
        for i, stelle in enumerate([0, 4, 2, 3, 1, 4, 2, 3]):
            tief = stelle < 2
            b.setz(zupf(n(ak[stelle]), 1.5 if tief else 1.0, 0.45 if tief else 0.7), takt * 4 + i * 0.5, 0.34 if tief else 0.2, -0.3 if tief else (0.2 if i % 2 else 0.4), 0.18)
        for i in range(8):
            b.setz(schuettel(5 + i % 2), takt * 4 + i * 0.5, 0.05 if i % 2 else 0.028, 0.55, 0.1)
        b.setz(bass(n(ak[0]) - (12 if n(ak[0]) > 43 else 0), 1.2), takt * 4, 0.2, 0, 0.05)
        b.setz(bass(n(ak[0]) - (12 if n(ak[0]) > 43 else 0), 0.7), takt * 4 + 2.5, 0.13, 0, 0.05)
    melodie = [("B4", 0, 1), ("D5", 1, 2), ("B4", 3, 1), ("E5", 4, 2), ("C5", 6, 2), ("B4", 8, 2), ("G4", 10, 1), ("B4", 11, 1), ("A4", 12, 3), ("D5", 15, 1),
               ("B4", 16, 1), ("D5", 17, 2), ("G5", 19, 1), ("E5", 20, 2), ("C5", 22, 2), ("D5", 24, 1), ("E5", 25, 1), ("F#5", 26, 2), ("D5", 28, 4),
               ("G5", 32, 2), ("D5", 34, 2), ("E5", 36, 2), ("B4", 38, 2), ("C5", 40, 1), ("E5", 41, 1), ("G5", 42, 2), ("F#5", 44, 2), ("D5", 46, 2)]
    for ton, wo, lang in melodie:
        b.setz(zupf(n(ton), lang * b.schlag + 0.8, 0.85, 0.997), wo, 0.3, -0.1, 0.3)
    return b.fertig(1.3)


def foehn():
    """Warm, gemächlich: Tasten und ein weicher Takt, 84 Schläge, leicht verschleppt."""
    b = Band(8, 4, 84)
    akkorde = [("F2", "F3", "A3", "C4", "E4"), ("E2", "E3", "G3", "B3", "D4"), ("D2", "D3", "F3", "A3", "C4"), ("C2", "C3", "E3", "G3", "B3")] * 2
    spaet = 0.62  # die zweite Achtel kommt spät
    for takt, ak in enumerate(akkorde):
        t0 = takt * 4
        for wo, kraft in ((0, 0.7), (1 + spaet, 0.5), (3, 0.45)):
            for j, ton in enumerate(ak[1:]):
                b.setz(taste(n(ton), 2.2, kraft), t0 + wo + j * 0.012, 0.1, (-0.4, -0.1, 0.2, 0.45)[j], 0.28)
        b.setz(bass(n(ak[0]) + 12, 1.4), t0, 0.3, 0, 0.03)
        b.setz(bass(n(ak[0]) + 12, 0.6), t0 + 2 + spaet, 0.24, 0, 0.03)
        b.setz(bass(n(ak[0]) + 19, 0.5), t0 + 3 + spaet, 0.18, 0, 0.03)
        for s in (0, 2 + spaet):
            b.setz(kick(), t0 + s, 0.5, 0, 0.02)
        for s in (1, 3):
            b.setz(rand(9 + s), t0 + s, 0.2, 0.1, 0.25)
        for i in range(4):
            b.setz(hut(3), t0 + i, 0.06, -0.35, 0.08)
            b.setz(hut(4), t0 + i + spaet, 0.035, -0.35, 0.08)
    melodie = [("A4", 0.0, 1.5), ("C5", 1 + spaet, 1), ("E5", 3, 1.5), ("D5", 5 + spaet, 1.5), ("B4", 7, 1), ("A4", 8, 2), ("F4", 10 + spaet, 1), ("A4", 12, 1), ("G4", 13 + spaet, 2),
               ("C5", 16, 1.5), ("E5", 17 + spaet, 1), ("G5", 19, 1.5), ("D5", 21 + spaet, 1.5), ("B4", 23, 1), ("C5", 24, 1), ("A4", 25 + spaet, 1.5), ("G4", 28, 1), ("E4", 29 + spaet, 2)]
    for ton, wo, lang in melodie:
        b.setz(taste(n(ton) + 12, lang * b.schlag + 1.0, 0.9), wo, 0.22, 0.25, 0.4)
    # ein Hauch Rauschen, wie von einer alten Platte
    rausch = np.random.default_rng(77).normal(0, 1, b.trocken.shape[1])
    for _ in range(4):
        rausch = 0.5 * (rausch + np.roll(rausch, 1))
    b.trocken += rausch * 0.006
    return b.fertig(1.4, dumpf=1)


def nebelmeer():
    """Weit, still: stehende Klänge in a-Moll, ohne Takt."""
    b = Band(8, 4, 60)
    akkorde = [("A2", "E3", "B3", "C4", "G4"), ("F2", "C3", "A3", "C4", "E4"), ("C3", "G3", "E4", "G4", "D5"), ("G2", "D3", "B3", "D4", "A4")]
    for i, ak in enumerate(akkorde):
        for j, ton in enumerate(ak):
            b.setz(flaeche(n(ton), 8 + 3.2, (j % 3 - 1) * 6, 2.6, 3.2), i * 8, 0.085 if j else 0.12, (-0.6, 0.5, -0.3, 0.3, 0.0)[j], 0.6)
            b.setz(flaeche(n(ton) + 12, 8 + 3.2, (1 - j % 3) * 7, 3.4, 3.2), i * 8, 0.022, (0.6, -0.5, 0.3, -0.3, 0.0)[j], 0.7)
    tropfen = [("E5", 1.5), ("A5", 3.0), ("G5", 6.5), ("C5", 9.0), ("E5", 11.5), ("D5", 14.0), ("G5", 17.0), ("E5", 19.5), ("C6", 22.0), ("A5", 25.5), ("D5", 27.0), ("E5", 30.0)]
    for k, (ton, wo) in enumerate(tropfen):
        b.setz(glocke(n(ton), 3.5), wo, 0.11, 0.5 if k % 2 else -0.5, 0.9)
    return b.fertig(3.4, laut=0.13)


def feierabend():
    """Beschwingt: vier Schläge im Takt, a-Moll, 116 Schläge."""
    b = Band(12, 4, 116)
    akkorde = [("A2", "A3", "C4", "E4"), ("F2", "A3", "C4", "F4"), ("C3", "G3", "C4", "E4"), ("G2", "G3", "B3", "D4")] * 3
    for takt, ak in enumerate(akkorde):
        t0 = takt * 4
        voll = takt >= 4
        for i in range(4):
            b.setz(kick(0.28), t0 + i, 0.46, 0, 0.02)
            b.setz(hut(3 + i % 2), t0 + i + 0.5, 0.075, 0.3, 0.1)
            if voll:
                b.setz(hut(6), t0 + i + 0.25, 0.022, -0.3, 0.1)
                b.setz(hut(7), t0 + i + 0.75, 0.03, -0.3, 0.1)
        for s in (1, 3):
            b.setz(klatsch(11 + s), t0 + s, 0.3, 0, 0.35)
        for i in range(8):
            b.setz(bass(n(ak[0]) + (12 if i % 4 == 3 else 0), 0.3), t0 + i * 0.5, 0.24 if i % 2 == 0 else 0.17, 0, 0.02)
        for wo in (0.5, 1.5, 2.25, 3.5):
            for j, ton in enumerate(ak[1:]):
                b.setz(stich(n(ton) + 12, 0.5), t0 + wo, 0.075, (-0.5, 0.0, 0.5)[j], 0.3)
    haken = [("E5", 0, 1), ("D5", 1, 0.5), ("C5", 1.5, 1), ("A4", 2.5, 1.5), ("C5", 4, 1), ("A4", 5, 0.5), ("C5", 5.5, 1), ("D5", 6.5, 1.5),
             ("E5", 8, 1), ("G5", 9, 0.5), ("E5", 9.5, 1), ("C5", 10.5, 1.5), ("D5", 12, 1), ("B4", 13, 0.5), ("D5", 13.5, 1), ("B4", 14.5, 1.5)]
    for runde in (1, 2):
        for ton, wo, lang in haken:
            b.setz(stich(n(ton) + (12 if runde == 2 and wo >= 8 else 0), lang * b.schlag + 0.25, 1.8), runde * 16 + wo, 0.26, 0.1, 0.4)
            b.setz(glocke(n(ton) + 12, 0.8), runde * 16 + wo, 0.045, -0.2, 0.5)
    return b.fertig(1.2, laut=0.17)


def heimweg():
    """Leicht, im Dreitakt: eine Spieldose in C-Dur, 96 Schläge."""
    b = Band(16, 3, 96)
    akkorde = [("C3", "E4", "G4"), ("B2", "D4", "G4"), ("A2", "C4", "E4"), ("F2", "A3", "C4"), ("C3", "E4", "G4"), ("G2", "B3", "D4"), ("C3", "E4", "G4"), ("C3", "C4", "E4")] * 2
    for takt, ak in enumerate(akkorde):
        t0 = takt * 3
        b.setz(zupf(n(ak[0]), 1.8, 0.4), t0, 0.36, -0.15, 0.2)
        for s in (1, 2):
            for j, ton in enumerate(ak[1:]):
                b.setz(taste(n(ton), 0.9, 0.45), t0 + s, 0.085, 0.2 + j * 0.2, 0.3)
    weise = [("E5", 0, 2), ("G5", 2, 1), ("D5", 3, 2), ("B4", 5, 1), ("C5", 6, 2), ("E5", 8, 1), ("A4", 9, 3),
             ("E5", 12, 2), ("G5", 14, 1), ("B5", 15, 2), ("A5", 17, 1), ("G5", 18, 2), ("E5", 20, 1), ("C5", 21, 3)]
    for runde in (0, 1):
        for ton, wo, lang in weise:
            b.setz(glocke(n(ton) + 12, lang * b.schlag + 1.0), runde * 24 + wo, 0.24, 0.05, 0.5)
            if runde:
                b.setz(glocke(n(ton), lang * b.schlag + 1.0), runde * 24 + wo + 0.02, 0.1, -0.3, 0.5)
                if lang >= 2:
                    b.setz(glocke(n(ton) + 16 if ton[0] in "CFG" else n(ton) + 15, 0.9), runde * 24 + wo + 1, 0.07, 0.4, 0.6)
    return b.fertig(1.9)


STUECKE = [("l01", erste_bahn), ("l02", znueni), ("l03", foehn), ("l04", nebelmeer), ("l05", feierabend), ("l06", heimweg)]


def main():
    os.makedirs(OUT, exist_ok=True)
    nur = set(sys.argv[1:])
    for name, bau in STUECKE:
        if nur and name not in nur:
            continue
        klang = bau()
        roh = os.path.join(OUT, name + ".wav")
        with wave.open(roh, "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((np.clip(klang.T, -1, 1) * 32767).astype("<i2").tobytes())
        ziel = os.path.join(OUT, name + ".mp3")
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", roh, "-codec:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", ziel], check=True)
        os.remove(roh)
        print(f"{name}: {klang.shape[1] / SR:.1f} s, {os.path.getsize(ziel) // 1024} KB")


if __name__ == "__main__":
    main()
