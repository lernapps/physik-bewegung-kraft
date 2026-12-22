import { expect, test } from "vite-plus/test";
import {
  ORTSFAKTOR,
  ablauf,
  zeigeBei,
  fallzeit,
  gewichtskraft,
  lesen,
  nahe,
  simuliere,
  szene,
  wurfweite,
  zahl,
} from "./Mechanik.ts";

test("gleichförmige Bewegung: gleiche Abstände je Takt", () => {
  const lauf = simuliere(szene({ vx: 4, takt: 0.5, dauer: 2 }));
  expect(lauf.punkte.map((p) => p.x)).toEqual([0, 2, 4, 6, 8].map((x) => expect.closeTo(x, 9)));
  expect(lauf.endeArt).toBe("dauer");
});

test("waagerechter Wurf stimmt mit der Formel überein", () => {
  const g = ORTSFAKTOR.erde;
  const lauf = simuliere(szene({ x0: 0, y0: 20, vx: 6, g, takt: 0.5, dauer: 10 }));
  expect(lauf.endeArt).toBe("landung");
  expect(lauf.ende.t).toBeCloseTo(fallzeit(20, g), 9);
  expect(lauf.ende.x).toBeCloseTo(wurfweite(6, 20, g), 9);
  expect(lauf.ende.y).toBe(0);
});

test("der Wurf nach oben landet nach der Wurfparabel", () => {
  const lauf = simuliere(szene({ vx: 8, vy: 6, g: 10, takt: 0.2, dauer: 10 }));
  expect(lauf.ende.t).toBeCloseTo(1.2, 9);
  expect(lauf.ende.x).toBeCloseTo(9.6, 9);
});

test("auf dem Mond fällt dieselbe Höhe langsamer", () => {
  const erde = simuliere(szene({ y0: 5, g: ORTSFAKTOR.erde, takt: 0.5 }));
  const mond = simuliere(szene({ y0: 5, g: ORTSFAKTOR.mond, takt: 0.5 }));
  expect(erde.ende.t).toBeCloseTo(1, 9);
  expect(mond.ende.t).toBeCloseTo(Math.sqrt(10 / 1.6), 9);
});

test("Reibung bremst gleichmäßig und hält den Körper an", () => {
  // 2 kg, Reibungszahl 0,25: Reibungskraft 5 N, Bremsbeschleunigung 2,5 m/s², Bremsweg v²/(2a) = 10
  const lauf = simuliere(szene({ masse: 2, vx: 5, mu: 0.25, takt: 0.5, dauer: 10 }));
  expect(lauf.endeArt).toBe("stillstand");
  expect(lauf.ende.x).toBeCloseTo(5, 6);
  expect(lauf.ende.t).toBeCloseTo(2, 6);
  expect(lauf.ende.vx).toBe(0);
});

test("ohne Reibung und ohne Kraft bleibt die Geschwindigkeit", () => {
  const lauf = simuliere(szene({ vx: 3, takt: 1, dauer: 20 }));
  expect(lauf.ende.vx).toBe(3);
  expect(lauf.ende.x).toBeCloseTo(60, 6);
});

test("eine Zugkraft beschleunigt: a = F : m", () => {
  const lauf = simuliere(szene({ masse: 4, zug: 8, takt: 1, dauer: 3 }));
  expect(lauf.ende.vx).toBeCloseTo(6, 9);
  expect(lauf.ende.x).toBeCloseTo(9, 9);
});

test("ein Zug kleiner als die Reibung bewegt den ruhenden Körper nicht", () => {
  const lauf = simuliere(szene({ masse: 2, zug: 4, mu: 0.25, takt: 1, dauer: 5 }));
  expect(lauf.endeArt).toBe("stillstand");
  expect(lauf.ende.x).toBe(0);
});

test("der Lauf ist bei gleicher Szene gleich", () => {
  const s = szene({ y0: 3, vx: 2, vy: 1, luft: 0.1, takt: 0.3 });
  expect(simuliere(s)).toEqual(simuliere(s));
});

test("Hilfen: Gewichtskraft, Zahl, Lesen, Toleranz", () => {
  expect(gewichtskraft(5, "mond")).toBe(8);
  expect(zahl(2.5)).toBe("2,5");
  expect(zahl(3, 2)).toBe("3");
  expect(lesen("12,5")).toBe(12.5);
  expect(lesen("abc")).toBeNaN();
  expect(lesen("6 e")).toBe(6);
  expect(lesen("+6")).toBe(6);
  expect(lesen("\u22122")).toBe(-2);
  expect(lesen("-2,5")).toBe(-2.5);
  expect(lesen(" 0,5 m/s ")).toBe(0.5);
  expect(lesen("3 N")).toBe(3);
  expect(lesen(",5")).toBe(0.5);
  expect(lesen("")).toBeNaN();
  expect(nahe(19, 20)).toBe(true);
  expect(nahe(15, 20)).toBe(false);
});

test("Echtzeit: bei Takt 2 s erscheint der nächste Punkt nach 2000 ms, bei 0,5 s nach 500 ms", () => {
  for (const takt of [2, 1, 0.5]) {
    const a = ablauf(szene({ vx: 4, takt, dauer: takt * 4 }));
    expect(zeigeBei(a, 0).sichtbar).toBe(1);
    expect(zeigeBei(a, takt * 1000 - 1).sichtbar).toBe(1);
    expect(zeigeBei(a, takt * 1000).sichtbar).toBe(2);
    expect(zeigeBei(a, takt * 2000).sichtbar).toBe(3);
    // die Zeit zwischen zwei Punkten der Animation ist der Takt in ms
    const zeiten = a.punkte.map((p) => Math.round(p.t * 1000));
    for (let i = 1; i < zeiten.length; i++) expect(zeiten[i]! - zeiten[i - 1]!).toBe(takt * 1000);
  }
});

test("Echtzeit: 4 m bei 4 m/s dauern 1 s, nie schneller", () => {
  const a = ablauf(szene({ vx: 4, takt: 1, dauer: 3 }));
  expect(zeigeBei(a, 500).lage.x).toBeCloseTo(2, 6);
  expect(zeigeBei(a, 1000).lage.x).toBeCloseTo(4, 6);
  expect(zeigeBei(a, 2500).lage.x).toBeCloseTo(10, 6);
  expect(zeigeBei(a, 99999).lage.x).toBeCloseTo(12, 6);
});

test("Echtzeit: der Wurf braucht die Fallzeit, und der Körper landet danach", () => {
  const a = ablauf(szene({ y0: 5, vx: 6, g: 10, takt: 0.5, dauer: 10 }));
  expect(a.ende).toBeCloseTo(1, 9);
  expect(zeigeBei(a, 500).lage.y).toBeCloseTo(3.75, 6);
  expect(zeigeBei(a, 1000).lage.y).toBe(0);
  expect(zeigeBei(a, 5000).lage.x).toBeCloseTo(6, 9);
});

test("Reibung: der Halt zählt als letzter Punkt, auch wenn er zwischen zwei Takten liegt", () => {
  // 1 kg, Reibungszahl 0,6: Bremsbeschleunigung 6 m/s², aus 9 m/s steht der Körper nach 1,5 s
  const lauf = simuliere(szene({ masse: 1, vx: 9, mu: 0.6, takt: 1, dauer: 10 }));
  expect(lauf.endeArt).toBe("stillstand");
  expect(lauf.ende.t).toBeCloseTo(1.5, 6);
  expect(lauf.ende.x).toBeCloseTo(6.75, 6);
});
