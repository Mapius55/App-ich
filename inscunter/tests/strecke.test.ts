// Eine Strecke aus einer GPX-Datei: nur die Form und drei Zahlen, Anfang und Ende weggeschnitten.

import { describe, expect, it } from "vitest";
import { STRECKE_PINS, STRECKE_PUNKTE, gpxPunkte, gpxZuStrecke } from "../src/domain/strecke";
import type { Track } from "../src/domain/types";

/** Eine erfundene Runde: n Punkte auf einem Kreis, Höhe steigt in der ersten Hälfte, 1 Sekunde je Punkt. */
function runde(n: number, o: { zeit?: boolean; ele?: boolean; tag?: string; lat0?: number } = {}): string {
  const tag = o.tag ?? "trkpt", lat0 = o.lat0 ?? 46.85;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI;
    const lat = (lat0 + 0.01 * Math.sin(a)).toFixed(6), lon = (9.53 + 0.015 * Math.cos(a)).toFixed(6);
    const ele = o.ele === false ? "" : `<ele>${(600 + (i < n / 2 ? i : n - i) * 0.5).toFixed(1)}</ele>`;
    const zeit = o.zeit === false ? "" : `<time>${new Date(Date.UTC(2026, 11, 6, 9, 0, i)).toISOString()}</time>`;
    return `<${tag} lon="${lon}" lat="${lat}">${ele}${zeit}</${tag}>`;
  });
  const huelle = tag === "trkpt" ? (s: string) => `<trk><name>Runde</name><trkseg>${s}</trkseg></trk>` : (s: string) => `<rte>${s}</rte>`;
  return `<?xml version="1.0" encoding="UTF-8"?><gpx creator="StravaGPX" version="1.1">${huelle(pts.join("\n"))}</gpx>`;
}

const istStrecke = (r: ReturnType<typeof gpxZuStrecke>): r is Track => !("fehler" in r);

describe("GPX lesen", () => {
  it("liest Punkte, Höhe und Zeit, egal in welcher Reihenfolge lat und lon stehen", () => {
    const P = gpxPunkte(runde(10));
    expect(P).toHaveLength(10);
    expect(P[0].lat).toBeCloseTo(46.85, 4);
    expect(P[0].ele).toBe(600);
    expect(P[0].zeit).toBe(Date.UTC(2026, 11, 6, 9, 0, 0));
  });
  it("nimmt eine geplante Route, wenn keine Spur da ist", () => {
    expect(gpxPunkte(runde(12, { tag: "rtept" }))).toHaveLength(12);
  });
  it("überspringt kaputte Punkte", () => {
    const text = runde(5).replace('lat="46.850000"', 'lat="abc"');
    expect(gpxPunkte(text)).toHaveLength(4);
  });
});

describe("Strecke daraus", () => {
  it("rechnet Länge, Höhenmeter und Minuten", () => {
    const r = gpxZuStrecke(runde(3600), 3);
    if (!istStrecke(r)) throw new Error(r.fehler);
    // Ein Kreis mit Halbmessern von etwa 1,1 km (Nord-Süd) und 1,1 km (Ost-West): gut 7 km.
    expect(r.km).toBeGreaterThan(6.5);
    expect(r.km).toBeLessThan(7.5);
    expect(r.up).toBe(900);
    expect(r.minutes).toBe(60);
  });
  it("speichert nur die Form im Feld von 0 bis 1, höchstens 200 Punkte, kurz genug für den Server", () => {
    const r = gpxZuStrecke(runde(5000), 4);
    if (!istStrecke(r)) throw new Error(r.fehler);
    expect(r.points.length).toBeGreaterThan(10);
    expect(r.points.length).toBeLessThanOrEqual(STRECKE_PUNKTE);
    for (const [x, y] of r.points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1);
    }
    // Keine Koordinaten im Gespeicherten.
    expect(JSON.stringify(r)).not.toContain("46.8");
    expect(JSON.stringify(r).length).toBeLessThan(6000);
  });
  it("schneidet Anfang und Ende weg: Die Linie schliesst sich nicht", () => {
    const r = gpxZuStrecke(runde(3600), 0);
    if (!istStrecke(r)) throw new Error(r.fehler);
    const [a, b] = [r.points[0], r.points[r.points.length - 1]];
    expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(0.05);
  });
  it("setzt eine Stelle je Bild entlang der Linie, höchstens acht", () => {
    const r = gpxZuStrecke(runde(2000), 3);
    if (!istStrecke(r)) throw new Error(r.fehler);
    expect(r.pins).toHaveLength(3);
    expect(r.pins[0]).toBeLessThan(r.pins[1]);
    expect(r.pins[1]).toBeLessThan(r.pins[2]);
    const viele = gpxZuStrecke(runde(2000), 12);
    if (!istStrecke(viele)) throw new Error(viele.fehler);
    expect(viele.pins).toHaveLength(STRECKE_PINS);
  });
  it("ohne Zeit und Höhe: null Minuten, null Meter", () => {
    const r = gpxZuStrecke(runde(500, { zeit: false, ele: false }), 1);
    if (!istStrecke(r)) throw new Error(r.fehler);
    expect(r.minutes).toBe(0);
    expect(r.up).toBe(0);
  });
  it("sagt, wenn keine Strecke in der Datei steht", () => {
    const r = gpxZuStrecke("<html>nichts</html>", 1);
    expect("fehler" in r && r.fehler).toMatch(/keine Strecke/);
    const kurz = gpxZuStrecke('<gpx><trk><trkseg><trkpt lat="46.85" lon="9.53"/><trkpt lat="46.8501" lon="9.53"/></trkseg></trk></gpx>', 1);
    expect("fehler" in kurz).toBe(true);
  });
});

describe("Höhenprofil", () => {
  it("hat 48 Werte von 0 bis 1, der tiefste Punkt ist 0", () => {
    const r = gpxZuStrecke(runde(400), 2);
    if (!istStrecke(r)) throw new Error(r.fehler);
    expect(r.hoehen).toHaveLength(48);
    expect(Math.min(...(r.hoehen ?? []))).toBe(0);
    expect(Math.max(...(r.hoehen ?? []))).toBeLessThanOrEqual(1);
  });
  it("eine flache Runde bleibt flach: unter 100 m Unterschied füllt das Profil nicht", () => {
    const r = gpxZuStrecke(runde(400), 0);
    if (!istStrecke(r)) throw new Error(r.fehler);
    // Die erfundene Runde steigt um rund 100 m (0,5 m je Punkt über 200 Punkte), weniger der weggeschnittene Anfang.
    expect(Math.max(...(r.hoehen ?? []))).toBeLessThan(1.01);
    const flach = gpxZuStrecke(runde(400).replace(/<ele>[^<]+<\/ele>/g, "<ele>600</ele>"), 0);
    if (!istStrecke(flach)) throw new Error(flach.fehler);
    expect(Math.max(...(flach.hoehen ?? [1]))).toBe(0);
  });
  it("ohne Höhen in der Datei gibt es kein Profil", () => {
    const r = gpxZuStrecke(runde(400, { ele: false }), 0);
    if (!istStrecke(r)) throw new Error(r.fehler);
    expect(r.hoehen).toBeUndefined();
  });
});
