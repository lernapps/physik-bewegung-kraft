import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";
import { beschreibe, gesamtDauer, gesamtWeg, kurve, ortBei, skala, tempoBei, teile } from "./Diagramm.ts";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Diagramm" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Diagramm } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Diagramm, props));
};

const fahrt = [
  { dauer: 3, v: 4 },
  { dauer: 2, v: 0 },
  { dauer: 4, v: 2 },
];

test("Ort und Tempo folgen den Abschnitten, auch an den Grenzen und nach dem Ende", () => {
  const ts = teile(fahrt);
  expect(gesamtDauer(ts)).toBe(9);
  expect(ortBei(ts, 0)).toBe(0);
  expect(ortBei(ts, 3)).toBe(12);
  expect(ortBei(ts, 5)).toBe(12);
  expect(ortBei(ts, 7)).toBe(16);
  expect(gesamtWeg(ts)).toBe(20);
  expect(ortBei(ts, 20)).toBe(20);
  expect(tempoBei(ts, 1)).toBe(4);
  expect(tempoBei(ts, 4)).toBe(0);
  expect(tempoBei(ts, 5)).toBe(2);
});

test("eine beschleunigte Bewegung folgt s = v0·t + a·t²/2 und v = v0 + a·t", () => {
  const ts = teile([], { v0: 2, a: 3, dauer: 4 });
  expect(ortBei(ts, 4)).toBe(2 * 4 + 1.5 * 16);
  expect(tempoBei(ts, 4)).toBe(14);
  expect(tempoBei(ts, 2)).toBe(8);
  // hinter den Abschnitten
  const beide = teile(fahrt, { v0: 0, a: 1, dauer: 2 });
  expect(gesamtDauer(beide)).toBe(11);
  expect(ortBei(beide, 11)).toBe(22);
});

test("ungültige Abschnitte entfallen", () => {
  expect(
    teile([
      { dauer: 0, v: 3 },
      { dauer: -1, v: 3 },
      { dauer: 2, v: 1 },
    ]),
  ).toHaveLength(1);
});

test("die Kurve des Weg-Zeit-Diagramms ist stetig, die des Geschwindigkeit-Zeit-Diagramms springt zwischen Abschnitten", () => {
  const ts = teile(fahrt);
  expect(kurve(ts, "st")).toEqual([
    [0, 0],
    [3, 12],
    [5, 12],
    [9, 20],
  ]);
  expect(kurve(ts, "vt")).toEqual([
    [0, 4],
    [3, 4],
    [3, 0],
    [5, 0],
    [5, 2],
    [9, 2],
  ]);
});

test("die Skala hat glatte Schritte und reicht bis zum Maximum", () => {
  expect(skala(20)).toEqual({ schritt: 5, max: 20, marken: [0, 5, 10, 15, 20] });
  expect(skala(16).schritt).toBe(2);
  expect(skala(12, 12).schritt).toBe(1);
  expect(skala(21).max).toBeGreaterThanOrEqual(21);
  expect(skala(144).marken.length).toBeLessThanOrEqual(9);
});

test("die Beschreibung nennt Dauer und Tempo jedes Abschnitts", () => {
  expect(beschreibe(teile(fahrt))).toBe("3 s mit 4 m/s, dann 2 s Stillstand, dann 4 s mit 2 m/s");
});

test("beide Diagramme haben Achsenbeschriftung, Zahlen und die Bahn mit dem Hinweis", async () => {
  const html = await render({ name: "Ein Fahrrad", art: "beide", abschnitte: fahrt, zeitregler: true });
  expect(html.match(/<svg/g)).toHaveLength(3);
  expect(html).toContain("t in s");
  expect(html).toContain("s in m");
  expect(html).toContain("v in m/s");
  expect(html).toContain("t = 0 s, s = 0 m, v = 4 m/s");
  expect(html).toContain("Zeit t:");
  expect(html).toContain("Los");
  expect(html).toContain("Die Bahn bleibt eine gerade Linie");
});

test("zeigen steuert Raster, Spur und Steigungsdreieck; der markierte Abschnitt trägt sein Dreieck", async () => {
  const ohne = await render({ name: "x", art: "st", abschnitte: fahrt, zeigen: [] });
  expect(ohne).not.toContain('class="raster"');
  expect(ohne).not.toContain("Bahn (gerade)");
  expect(ohne).toContain("Los");
  const mit = await render({
    name: "x",
    art: "st",
    abschnitte: fahrt,
    zeigen: ["raster", "steigung"],
    abschnitt: 2,
    ohneKnopf: true,
  });
  expect(mit).toContain('class="raster"');
  expect(mit).toContain("Δt = 4 s");
  expect(mit).toContain("Δs = 8 m");
  expect(mit).toContain("Abschnitt");
  expect(mit).not.toContain("<button");
});

test("die feste Zeitmarke steht im Bild; im Geschwindigkeit-Zeit-Diagramm mit Beschleunigung zeigt die Steigung Δv", async () => {
  const html = await render({ name: "x", art: "st", abschnitte: fahrt, marke: 6, ohneKnopf: true });
  expect(html).toContain("t = 6 s");
  const vt = await render({
    name: "x",
    art: "vt",
    beschleunigung: { v0: 3, a: 2, dauer: 4 },
    zeigen: ["raster", "steigung"],
    ohneKnopf: true,
  });
  expect(vt).toContain("Δv = 8 m/s");
  expect(vt).toContain("Δt = 4 s");
});
