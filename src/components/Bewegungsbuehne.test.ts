import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";
import { simuliere, szene } from "./Mechanik.ts";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Bewegungsbuehne" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Bewegungsbuehne } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Bewegungsbuehne, props));
};

test("die Bühne rendert auf dem Server mit Spur, Zeiten und Lineal", async () => {
  const html = await render({
    name: "Ein Auto fährt",
    art: "boden",
    form: "auto",
    boden: "ohne",
    tempo: 4,
    takt: 1,
    dauer: 5,
    fertig: true,
    zeigen: ["zeiten", "lineal"],
  });
  expect(html).toContain("<svg");
  expect(html).toContain("6 Punkte");
  expect(html).toContain("4 s");
  expect(html).not.toContain("Los");
});

test("stellbar bestimmt die Regler, die die Bühne zeigt", async () => {
  const html = await render({ name: "Wurf", art: "wurf", hoehe: 5, tempo: 6, stellbar: ["tempo", "ort"] });
  expect(html).toContain("Tempo");
  expect(html).toContain("Mars");
  expect(html).not.toContain("Winkel");
});

test("der Ergebnistext nennt Landepunkt und Zeit aus demselben Lauf", async () => {
  const lauf = simuliere(szene({ y0: 5, vx: 6, g: 10, takt: 0.5 }));
  expect(lauf.ende.x).toBeCloseTo(6, 9);
  const html = await render({ name: "Wurf", art: "wurf", hoehe: 5, tempo: 6, fertig: true, zeigen: ["ergebnis"] });
  expect(html).toContain("Landepunkt 6 m vom Start, nach 1 s.");
});

test("bei kurzem Takt stehen alle Zeiten hochkant genau über ihrem Punkt", async () => {
  const html = await render({
    name: "Ein Auto fährt",
    art: "boden",
    boden: "ohne",
    tempo: 4,
    takt: 0.5,
    dauer: 8,
    weite: 40,
    fertig: true,
    zeigen: ["zeiten", "lineal"],
  });
  // 17 Punkte, 17 Zeiten, jede um ihren eigenen Punkt gedreht
  expect(html.match(/rotate\(-90/g)?.length).toBe(17);
  expect(html).toContain("7,5 s");
  expect(html).toContain("0,5 s");
});

test("die Meterskala hat kleine Striche zwischen den Zahlen", async () => {
  const html = await render({
    name: "Auto",
    art: "boden",
    boden: "ohne",
    tempo: 4,
    takt: 1,
    dauer: 8,
    weite: 40,
    fertig: true,
    zeigen: ["lineal"],
  });
  // Zahlen alle 5 m (9 Striche von 0 bis 40 m), dazwischen je 4 kleine Striche (1 m): 32
  expect(html.match(/class="strich"/g)?.length).toBe(9 + 32);
});

test("Start und Startzeit verschieben Orte und Zeiten der Spur", async () => {
  const html = await render({
    name: "Auto",
    art: "boden",
    boden: "ohne",
    tempo: 2,
    takt: 1,
    dauer: 3,
    start: 3,
    startZeit: 2,
    weite: 12,
    fertig: true,
    zeigen: ["zeiten", "orte"],
  });
  expect(html).toContain("3 m");
  expect(html).toContain("9 m");
  expect(html).toContain("2 s");
  expect(html).toContain("5 s");
  expect(html).not.toContain(">0 s");
});

test("mit fester Weite liegen die Punkte bei größerem Antrieb weiter auseinander (Abstand wächst mit F : m)", async () => {
  const lage = async (zug: number): Promise<number[]> => {
    const html = await render({
      name: "Ein Auto fährt an",
      art: "boden",
      form: "auto",
      boden: "ohne",
      masse: 1,
      tempo: 0,
      zug,
      takt: 1,
      dauer: 5,
      weite: 52,
      fertig: true,
      zeigen: ["zeiten"],
    });
    return [...html.matchAll(/class="punkt[^"]*"[^>]*cx="([\d.]+)"|cx="([\d.]+)"[^>]*class="punkt/g)].map((m) =>
      Number(m[1] ?? m[2]),
    );
  };
  const eins = await lage(1);
  const zwei = await lage(2);
  const vier = await lage(4);
  expect(eins.length).toBeGreaterThan(2);
  const abstand = (xs: number[]) => (xs[2] as number) - (xs[0] as number);
  expect(abstand(zwei)).toBeCloseTo(2 * abstand(eins), 0);
  expect(abstand(vier)).toBeCloseTo(4 * abstand(eins), 0);
  // die Rechnung selbst: Weg nach 2 s ist ½ · (F : m) · t²
  for (const [zug, masse] of [
    [2, 1],
    [4, 2],
    [3, 1.5],
  ] as const) {
    const l = simuliere(szene({ masse, zug, takt: 1, dauer: 2 }));
    expect(l.punkte[2]?.x).toBeCloseTo(0.5 * (zug / masse) * 4, 2);
  }
});
