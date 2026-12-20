import { expect, test } from "vite-plus/test";
import { ORTSFAKTOR, fallzeit, gewichtskraft, lesen, nahe, simuliere, szene, wurfweite, zahl } from "./Mechanik.ts";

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
  expect(nahe(19, 20)).toBe(true);
  expect(nahe(15, 20)).toBe(false);
});
