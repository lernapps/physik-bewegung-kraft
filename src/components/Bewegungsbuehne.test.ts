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
