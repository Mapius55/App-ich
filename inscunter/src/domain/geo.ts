// Web-Mercator: rechnet Koordinaten auf die Bildpunkte eines Kartenausschnitts um.
// Reine Funktionen, ohne Browser und ohne React.

/** Ein Kartenbild, zusammengesetzt aus Kacheln einer Zoomstufe. */
export interface MapFrame {
  zoom: number;
  tileSize: number;
  /** Spalte und Zeile der Kachel oben links */
  x0: number;
  y0: number;
  /** Grösse des Bildes in Pixeln */
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Bildpunkt einer Koordinate. Der Punkt kann ausserhalb des Bildes liegen, siehe `inFrame`. */
export function project(lat: number, lon: number, map: MapFrame): Point {
  const world = 2 ** map.zoom * map.tileSize;
  const rad = (lat * Math.PI) / 180;
  return {
    x: ((lon + 180) / 360) * world - map.x0 * map.tileSize,
    y: ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * world - map.y0 * map.tileSize,
  };
}

export function inFrame(p: Point, map: MapFrame): boolean {
  return p.x >= 0 && p.y >= 0 && p.x <= map.width && p.y <= map.height;
}
