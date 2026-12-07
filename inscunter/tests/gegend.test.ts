import { describe, expect, it } from "vitest";
import { GEGENDEN, gegendVon, ortsnamen } from "../src/domain/gegend";

describe("Gegenden", () => {
  it("zeigt jeden Ort nur einmal, auch wenn er zwei Schreibweisen hat", () => {
    const sg = GEGENDEN.find((g) => g.name === "St. Gallen")!;
    const namen = ortsnamen(sg);
    expect(namen).toContain("Wil");
    expect(namen).not.toContain("Wil SG");
    expect(namen).not.toContain("Buchs SG");
    // Appenzell steht unter den ersten fünf, die man in der Liste liest.
    expect(namen.filter((o) => o !== sg.name).slice(0, 5)).toContain("Appenzell");
    const biel = GEGENDEN.find((g) => g.name === "Biel und Solothurn")!;
    expect(ortsnamen(biel)).not.toContain("Biel/Bienne");
    // Ähnliche, aber andere Orte bleiben.
    const lu = GEGENDEN.find((g) => g.name === "Luzern")!;
    expect(ortsnamen(lu)).toEqual(expect.arrayContaining(["Emmen", "Emmenbrücke"]));
  });
  it("findet die Gegend auch über die zweite Schreibweise", () => {
    expect(gegendVon("Wil SG")).toBe("St. Gallen");
    expect(gegendVon("Appenzell")).toBe("St. Gallen");
  });
});
