import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";
import { bodenKraefte, dehnung, laenge, newton, pfeilPfad, summe, tauziehen, weg } from "./Kraefte.ts";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Kraefteplan" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Kraefteplan } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Kraefteplan, props));
};

test("die Länge eines Pfeils folgt dem Maßstab: 40 N bei 20 N je Kästchen sind zwei Kästchen", () => {
  expect(laenge(40, 20, 20)).toBe(40);
  expect(laenge(40, 10, 20)).toBe(80);
  expect(pfeilPfad(0, 0, 0, 0)).toBe("");
  expect(pfeilPfad(10, 10, 30, 0)).toContain("L40 10");
});

test("tauziehen: die Gesamtkraft ist die Differenz, der Weg wächst mit dem Quadrat der Zeit", () => {
  const { ergebnis, a } = tauziehen(300, 400, 400);
  expect(ergebnis).toBe(100);
  expect(a).toBeCloseTo(0.25, 12);
  expect(weg(a, 2)).toBeCloseTo(0.5, 12);
  expect(weg(a, 3)).toBeCloseTo(1.125, 12);
  expect(tauziehen(300, 300, 400).a).toBe(0);
});

test("parallelogramm: 0° ist die Summe, 180° die Differenz, 90° der Satz des Pythagoras", () => {
  expect(summe(30, 40, 0).betrag).toBeCloseTo(70, 9);
  expect(summe(30, 40, 180).betrag).toBeCloseTo(10, 9);
  expect(summe(30, 40, 90).betrag).toBeCloseTo(50, 9);
  expect(summe(30, 40, 90).richtung).toBeCloseTo(Math.atan2(40, 30) * (180 / Math.PI), 9);
});

test("feder, Gewicht und Reibung rechnen mit den Werten von Mechanik.ts", () => {
  expect(dehnung(6)).toBe(3);
  const k = bodenKraefte(4, "holz");
  expect(k.gewicht).toBe(40);
  expect(k.reibung).toBe(10);
  expect(bodenKraefte(5, "ohne", "mond").gewicht).toBeCloseTo(8, 9);
  expect(newton(2.5)).toBe("2,5 N");
});

test("tauziehen rendert mit Pfeilen, Maßstab und Ergebnis", async () => {
  const html = await render({
    name: "Zwei Mannschaften ziehen",
    art: "tauziehen",
    kraftA: 300,
    kraftB: 400,
    zeigen: ["werte", "ergebnis", "bewegung"],
    stellbar: ["kraftA", "kraftB"],
  });
  expect(html).toContain("<svg");
  expect(html).toContain("Maßstab");
  expect(html).toContain("Gesamtkraft: 100 N nach rechts (B gewinnt).");
  expect(html).toContain("a = 100 N : 400 kg = 0,25 m/s²");
  expect(html).toContain("Los");
  expect(html).toContain("Kraft von A");
});

test("pfeilpaar zeigt zwei gleich lange Pfeile an verschiedenen Körpern", async () => {
  const html = await render({
    name: "Wagen",
    art: "pfeilpaar",
    kraftA: 40,
    masse: 2,
    masseB: 6,
    zeigen: ["werte", "ergebnis"],
  });
  expect(html).toContain("Kraft auf A");
  expect(html).toContain("Kraft auf B");
  expect(html).toContain("von B: 40 N");
  expect(html).toContain("verschiedenen Körpern");
});

test("gewicht: die Masse bleibt, die Gewichtskraft hängt vom Ort ab", async () => {
  const mond = await render({
    name: "Kraftmesser",
    art: "gewicht",
    masse: 5,
    ort: "mond",
    zeigen: ["werte", "ergebnis"],
    stellbar: ["masse", "ort"],
  });
  expect(mond).toContain("5 kg · 1,6 N/kg = 8 N");
  expect(mond).toContain("Die Masse bleibt 5 kg");
  expect(mond).toContain("Mars");
  const erde = await render({ name: "Kraftmesser", art: "gewicht", masse: 5, zeigen: ["werte"] });
  expect(erde).toContain("5 kg · 10 N/kg = 50 N");
});

test("feder: Dehnung proportional zur Kraft", async () => {
  const html = await render({
    name: "Feder",
    art: "feder",
    kraftA: 8,
    zeigen: ["werte", "dehnung"],
    stellbar: ["kraftA"],
  });
  expect(html).toContain("8 N dehnen die Feder um 4 cm");
  expect(html).toContain("Dehnung 4 cm");
  expect(html).not.toContain(">Maßstab<");
  // ohne „dehnung“ keine Skala, mit „massstab“ der Maßstab
  const pfeil = await render({
    name: "Feder",
    art: "feder",
    kraftA: 8,
    massstab: 2,
    zeigen: ["werte", "massstab", "raster"],
  });
  expect(pfeil).not.toContain("Dehnung");
  expect(pfeil).toContain(">Maßstab<");
});

test("parallelogramm: bei 180° die Differenz, bei 0° die Summe", async () => {
  const differenz = await render({
    name: "Zwei Kräfte",
    art: "parallelogramm",
    kraftA: 30,
    kraftB: 40,
    winkel: 180,
    zeigen: ["werte", "ergebnis", "raster"],
  });
  expect(differenz).toContain("F = 10 N (Differenz)");
  const summeHtml = await render({
    name: "Zwei Kräfte",
    art: "parallelogramm",
    kraftA: 30,
    kraftB: 40,
    winkel: 0,
    zeigen: ["ergebnis"],
    stellbar: ["winkel"],
  });
  expect(summeHtml).toContain("F = 70 N (Summe)");
  expect(summeHtml).toContain("Winkel");
});

test("reibung: der Klotz bleibt stehen, wenn der Zug nicht größer als die Reibung ist", async () => {
  const steht = await render({
    name: "Klotz",
    art: "reibung",
    boden: "holz",
    masse: 4,
    zug: 10,
    zeigen: ["werte", "ergebnis", "bewegung"],
  });
  expect(steht).toContain("Der Zug ist nicht größer als die Reibung: der Klotz bleibt stehen.");
  const faehrt = await render({
    name: "Klotz",
    art: "reibung",
    boden: "holz",
    masse: 4,
    zug: 30,
    zeigen: ["ergebnis", "bewegung"],
    stellbar: ["boden", "zug", "masse"],
  });
  expect(faehrt).toContain("Gesamtkraft nach rechts: 20 N.");
  expect(faehrt).toContain("Gummi");
});

test("die erste Darstellung ist auf Server und im Browser dieselbe: zweimal rendern gibt denselben Text", async () => {
  const props = { name: "Zug", art: "tauziehen", kraftA: 200, kraftB: 200, zeigen: ["bewegung"] };
  expect(await render(props)).toBe(await render(props));
});
