import { describe, expect, it } from "vitest";
import { fundAus, liedLink, liedVonLink, liedZeile, sucheMusik, suchWorte } from "../src/data/musik";
import { songFrom, songRow } from "../src/app/sync";

const treffer = {
  title: "Le piano",
  creator: "Torley on Piano",
  license: "by-sa",
  license_version: "3.0",
  url: "https://prod-1.storage.jamendo.com/?trackid=150798&format=mp32",
  foreign_landing_url: "https://www.jamendo.com/track/150798",
  duration: 122000,
};

describe("Freie Musik", () => {
  it("nimmt einen passenden Treffer mit Urheber und Lizenz", () => {
    const f = fundAus(treffer)!;
    expect(f.sek).toBe(122);
    expect(f.song).toMatchObject({ title: "Le piano", von: "Torley on Piano", lizenz: "by-sa 3.0", quelle: "https://www.jamendo.com/track/150798" });
    expect(liedZeile(f.song)).toBe("Le piano · Torley on Piano · CC BY-SA");
  });

  it("lässt nicht-kommerzielle Lizenzen und fremde Quellen weg", () => {
    expect(fundAus({ ...treffer, license: "by-nc" })).toBeNull();
    expect(fundAus({ ...treffer, license: "by-nd" })).toBeNull();
    expect(fundAus({ ...treffer, url: "https://irgendwo.example/x.mp3" })).toBeNull();
    expect(fundAus({ ...treffer, url: "http://prod-1.storage.jamendo.com/x" })).toBeNull();
  });

  it("übersetzt häufige deutsche Wörter für die Suche", () => {
    expect(suchWorte("Ruhig Gitarre")).toBe("calm guitar");
    expect(suchWorte("lofi")).toBe("lofi");
  });

  it("sucht mit den erlaubten Lizenzen und prüft jeden Treffer", async () => {
    let gefragt = "";
    const f = (async (u: string) => {
      gefragt = u;
      return new Response(JSON.stringify({ page_count: 3, results: [treffer, { ...treffer, license: "by-nc" }] }));
    }) as unknown as typeof fetch;
    const r = await sucheMusik("klavier", 1, f);
    expect(gefragt).toContain("license=cc0%2Cpdm%2Cby%2Cby-sa");
    expect(gefragt).toContain("q=piano");
    expect(r.funde).toHaveLength(1);
    expect(r.mehr).toBe(true);
  });

  it("reist sauber über den Server", () => {
    const s = fundAus(treffer)!.song;
    const zurueck = songFrom(songRow(s));
    expect(zurueck).toMatchObject({ url: s.url, von: s.von, lizenz: s.lizenz, quelle: s.quelle });
    expect(songFrom({ url: "https://boese.example/x.mp3", title: "x", lizenz: "by" })).toBeUndefined();
  });
});

describe("Links zu Spotify und SoundCloud", () => {
  it("erkennt Links und macht sie sauber", () => {
    expect(liedLink("https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC?si=abc")).toEqual({ link: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", dienst: "spotify" });
    expect(liedLink("https://soundcloud.com/forss/flickermood?utm=x")).toEqual({ link: "https://soundcloud.com/forss/flickermood", dienst: "soundcloud" });
    expect(liedLink("https://soundcloud.com/discover/sets")).toBeNull();
    expect(liedLink("Gitarre")).toBeNull();
  });

  it("holt den Namen und spielt nie", async () => {
    const f = (async () => new Response(JSON.stringify({ title: "Flickermood by Forss" }))) as unknown as typeof fetch;
    const s = (await liedVonLink("https://soundcloud.com/forss/flickermood", f))!;
    expect(s).toMatchObject({ link: "https://soundcloud.com/forss/flickermood", dienst: "soundcloud", title: "Flickermood by Forss" });
    expect(s.url).toBeUndefined();
    expect(liedZeile(s)).toBe("Flickermood by Forss · SoundCloud");
    expect(songFrom(songRow(s))).toMatchObject({ link: s.link, dienst: "soundcloud" });
  });

  it("zeigt ohne Netz den Dienst", async () => {
    const f = (async () => {
      throw new Error("offline");
    }) as unknown as typeof fetch;
    expect((await liedVonLink("https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC", f))!.title).toBe("Lied auf Spotify");
  });
});
