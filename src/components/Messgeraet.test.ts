import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";
import { marken, skala, stuecke, zeitText } from "./Messen.ts";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Messgeraet" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Messgeraet } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Messgeraet, props));
};

test("das Maßband zeigt einen Ausschnitt ohne Null, mit Gegenstand und Zahlen", async () => {
  const html = await render({ name: "Maßband", art: "massband", wert: 61, anfang: 23, bereich: 70, einheit: "cm" });
  expect(html).toContain("<svg");
  expect(html).toContain("Gegenstand");
  expect(html).toContain(">25<");
  expect(html).not.toContain(">0<");
  expect(html).not.toContain("Der Gegenstand reicht");
});

test("zeigeWert blendet die Zeile mit dem Wert ein", async () => {
  const html = await render({ name: "Maßband", art: "massband", wert: 61, anfang: 23, bereich: 70, zeigeWert: true });
  expect(html).toContain("Der Gegenstand reicht von 23 cm bis 61 cm.");
});

test("die Stoppuhr hat keine Ziffern, einen Minutenzähler (außer mit ohneMinuten) und Start", async () => {
  const uhr = await render({ name: "Uhr", art: "stoppuhr", wert: 95.4 });
  expect(uhr).not.toContain("1:35,4");
  expect(uhr).toContain("Minutenzähler in min");
  expect(uhr).toContain("Start");
  const verdeckt = await render({ name: "Uhr", art: "stoppuhr", wert: 95.4, ohneMinuten: true, ohneKnopf: true });
  expect(verdeckt).not.toContain("Minutenzähler in min");
  expect(verdeckt).not.toContain("Start");
});

test("die Zeigerwaage hat eine Skala bis zum Ende, die Balkenwaage Gewichtsstücke", async () => {
  const zeiger = await render({ name: "Waage", art: "waage", wert: 3.4, bereich: 5, einheit: "kg" });
  expect(zeiger).toContain(">4,5<");
  const balken = await render({ name: "Waage", art: "waage", variante: "balken", wert: 870, einheit: "g" });
  expect(balken).toContain(">500<");
  expect(balken).toContain(">200<");
  expect(balken).toContain(">100<");
  expect(balken).toContain(">50<");
  expect(balken).toContain(">20<");
  const beidseitig = await render({
    name: "Waage",
    art: "waage",
    variante: "balken",
    wert: 870,
    links: 50,
    einheit: "g",
  });
  expect(beidseitig.match(/>50</g)?.length).toBe(2);
});

test("der Kraftmesser hat Zahlen an der Teilung und einen Regler, wenn er stellbar ist", async () => {
  const html = await render({
    name: "Kraftmesser",
    art: "kraftmesser",
    wert: 3.75,
    bereich: 10,
    teilung: 1.25,
    zahlen: 5,
    stellbar: true,
  });
  expect(html).toContain(">5<");
  expect(html).toContain('type="range"');
  expect(html).toContain("3,75");
});

test("die Lichtschranke zeigt zwei Uhren mit Zeitskala und das Tempo nur mit zeigeWert", async () => {
  const html = await render({ name: "Bahn", art: "lichtschranke", wert: 4, abstand: 8, anfang: 2, ohneKnopf: true });
  expect(html).toContain("Uhr 1 (Schranke 1), Zeit in s");
  expect(html).toContain("Uhr 2 (Schranke 2), Zeit in s");
  expect(html).not.toContain("0,50 s");
  expect(html).not.toContain("Tempo 4");
  const mit = await render({ name: "Bahn", art: "lichtschranke", wert: 4, abstand: 8, anfang: 2, zeigeWert: true });
  expect(mit).toContain("Zeitunterschied 2,00 s bei 8 m Abstand: Tempo 4 m/s.");
  expect(mit).toContain("Los");
});

test("zeitText: Minuten, Sekunden und Zehntel", () => {
  expect(zeitText(0)).toBe("0:00,0");
  expect(zeitText(95.4)).toBe("1:35,4");
  expect(zeitText(180.1)).toBe("3:00,1");
});

test("skala und marken: Striche und Zahlen", () => {
  expect(skala(5)).toEqual({ zahlen: 0.5, teilung: 0.1 });
  expect(skala(10)).toEqual({ zahlen: 1, teilung: 0.2 });
  const m = marken(0, 10, 1.25, 5);
  expect(m.map((x) => x.wert)).toEqual([0, 1.25, 2.5, 3.75, 5, 6.25, 7.5, 8.75, 10]);
  expect(m.filter((x) => x.grob).map((x) => x.wert)).toEqual([0, 5, 10]);
});

test("stuecke: so wenige Gewichtsstücke wie möglich", () => {
  expect(stuecke(870)).toEqual([500, 200, 100, 50, 20]);
  expect(stuecke(1885)).toEqual([1000, 500, 200, 100, 50, 20, 10, 5]);
  expect(stuecke(1885).length).toBeLessThanOrEqual(9);
});
