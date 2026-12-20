import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./Kraftwandler" + ".vue";
const render = async (props: Record<string, unknown>) => {
  const { default: Kraftwandler } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(Kraftwandler, props));
};

test("die Wippe rendert auf dem Server mit Rechnung und Gleichgewicht", async () => {
  const html = await render({
    name: "Eine Wippe",
    art: "wippe",
    massLinks: 30,
    platzLinks: 4,
    massRechts: 40,
    platzRechts: 3,
    zeigen: ["rechnung", "kraefte"],
  });
  expect(html).toContain("<svg");
  expect(html).toContain("Lisa: 30 kg · Platz 4 = 120");
  expect(html).toContain("Ben: 40 kg · Platz 3 = 120");
  expect(html).toContain("Gleichgewicht");
  expect(html).toContain("300 N");
});

test("die Wippe kippt zur Seite mit dem größeren Produkt", async () => {
  const html = await render({
    name: "Wippe",
    art: "wippe",
    massLinks: 30,
    platzLinks: 4,
    massRechts: 40,
    platzRechts: 4,
  });
  expect(html).toContain("Die Wippe kippt nach rechts.");
});

test("der Hebel rechnet N·m und nennt sie nicht Arbeit", async () => {
  const html = await render({
    name: "Hebel",
    art: "hebel",
    last: 60,
    hebelarmLast: 0.4,
    hebelarmKraft: 0.6,
    kraft: 40,
    zeigen: ["rechnung"],
  });
  expect(html).toContain("60 N · 0,4 m = 24 N·m");
  expect(html).toContain("40 N · 0,6 m = 24 N·m");
  expect(html).not.toContain("Arbeit");
});

test("der Flaschenzug: Zugkraft Last durch Seile, Handweg und Hubhöhe, Kraft mal Weg gleich", async () => {
  const html = await render({
    name: "Flaschenzug",
    art: "flaschenzug",
    last: 600,
    seile: 4,
    zug: 2,
    zeigen: ["rechnung", "lineale", "marken"],
    stellbar: ["seile", "zug"],
  });
  expect(html).toContain("600 N : 4 = 150 N");
  expect(html).toContain("Hubhöhe = Handweg : Seile = 2 m : 4 = 0,5 m");
  expect(html).toContain("150 N · 2 m = 300 N·m");
  expect(html).toContain("600 N · 0,5 m = 300 N·m");
  expect(html).toContain("Seil ziehen");
  expect(html).toContain("Tragende Seile");
});

test("feste Rolle: kein Kraftgewinn; lose Rolle: halbe Kraft, doppelter Weg", async () => {
  const fest = await render({ name: "Feste Rolle", art: "feste-rolle", last: 200, zug: 1, zeigen: ["rechnung"] });
  expect(fest).toContain("200 N : 1 = 200 N");
  expect(fest).toContain("Handweg = 1 m, Hubhöhe = Handweg : Seile = 1 m : 1 = 1 m");
  const lose = await render({ name: "Lose Rolle", art: "lose-rolle", last: 200, zug: 1, zeigen: ["rechnung"] });
  expect(lose).toContain("200 N : 2 = 100 N");
  expect(lose).toContain("1 m : 2 = 0,5 m");
});

test("das Kind, das zu schwach ist, wird gemeldet", async () => {
  const html = await render({ name: "Flaschenzug", art: "flaschenzug", last: 420, seile: 4, maxZug: 100 });
  expect(html).toContain("Das Kind schafft die Last nicht");
  const gut = await render({ name: "Flaschenzug", art: "flaschenzug", last: 420, seile: 5, maxZug: 100 });
  expect(gut).not.toContain("Das Kind schafft die Last nicht");
});
