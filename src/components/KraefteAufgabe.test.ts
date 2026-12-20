import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";
import {
  about,
  check,
  describe,
  generate,
  mistakes,
  naiv,
  params,
  reason,
  reibungskraft,
  show,
  solution,
  template,
  wrong,
} from "./KraefteAufgabe.ts";
import type { Art } from "./KraefteAufgabe.ts";
import { ablauf, szene } from "./Mechanik.ts";

const ARTEN: Art[] = ["pfeil", "ergebnis", "gleichgewicht", "gegenkraft", "angriff", "reibung", "parallelogramm"];
const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art, frage: "Frage?" });

// vp check kennt keine .vue-Dateien: die Komponente wird über einen berechneten Pfad geladen
const datei = "./KraefteAufgabe" + ".vue";
const render = async (p: Record<string, unknown>) => {
  const { default: KraefteAufgabe } = await import(/* @vite-ignore */ datei);
  return renderToString(createSSRApp(KraefteAufgabe, p));
};

for (const art of ARTEN) {
  test(`${art}: die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(generate(seed, props(art))).toEqual(task);
      expect(check(task, solution(task))).toBe(true);
      expect(check(task, wrong(task))).toBe(false);
    }
  });

  test(`${art}: der naive Löser liegt auf den meisten Aufgaben falsch`, () => {
    // Alltagsregel ohne die Seite, siehe naiv in KraefteAufgabe.ts
    const falsch = seeds.filter((seed) => {
      const task = generate(seed, props(art));
      return !check(task, naiv(task));
    }).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: Rückmeldung ohne Lösung und Zahlen, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      const grund = reason(task, wrong(task), props(art));
      expect(grund).toBeTruthy();
      expect(grund).not.toMatch(/\d/);
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      expect(m.some((a) => a !== undefined)).toBe(true);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      const d = describe(task, props(art), "de");
      expect(d.task).toContain("Frage?");
      expect(d.task).toMatch(/\d/);
      expect(d.solution).not.toBe("");
      expect(show(solution(task), task)).toBe(d.solution);
    }
  });

  test(`${art}: die Rückmeldung zu jedem Fehler aus mistakes gibt es und sie ist ein Text`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      for (const answer of mistakes(task, props(art)))
        if (answer !== undefined) expect(reason(task, answer, props(art))).toEqual(expect.any(String));
    }
  });
}

test("die ersten 67 Aufgaben von pfeil und parallelogramm sind alle verschieden", () => {
  for (const art of ["pfeil", "parallelogramm"] as const)
    expect(new Set(seeds.map((seed) => JSON.stringify(generate(seed, props(art)).szene))).size).toBe(67);
});

test("jeder Eintrag von about.mistakes kommt in mindestens einer Aufgabe vor", () => {
  const vorhanden = about.mistakes.map(() => false);
  for (const art of ARTEN)
    for (const seed of seeds) {
      const m = mistakes(generate(seed, props(art)), props(art));
      m.forEach((a, i) => {
        if (a !== undefined) vorhanden[i] = true;
      });
    }
  expect(vorhanden.every(Boolean)).toBe(true);
});

test("pfeil: die Länge in Kästchen ist Kraft durch Maßstab, in halben Kästchen, jeder Maßstab kommt vor", () => {
  const massstaebe = new Set<number>();
  for (const seed of seeds) {
    const t = generate(seed, props("pfeil"));
    massstaebe.add(t.szene.massstab);
    expect(solution(t)).toBe(t.szene.kraft / t.szene.massstab);
    expect(Number.isInteger((solution(t) as number) * 2)).toBe(true);
    expect(naiv(t)).toBe(t.szene.kraft);
  }
  expect([...massstaebe].sort((a, b) => a - b)).toEqual([2, 4, 5, 10, 20, 25]);
  const t = generate(1, props("pfeil"));
  expect(check(t, (solution(t) as number) + 0.5)).toBe(false);
  expect(reason(t, naiv(t), props("pfeil"))).toContain("Maßstab");
});

test("ergebnis: die Gesamtkraft ist die Summe mit Vorzeichen, alle Fälle und beide Richtungen kommen vor", () => {
  const faelle = new Set<string>();
  const vorzeichen = new Set<number>();
  for (const seed of seeds) {
    const t = generate(seed, props("ergebnis"));
    faelle.add(t.fall);
    vorzeichen.add(Math.sign(solution(t) as number));
    expect(solution(t)).toBe(t.szene.kraefte.reduce((a, b) => a + b, 0));
    expect(t.szene.kraefte.length).toBeGreaterThanOrEqual(2);
    expect(t.szene.kraefte.length).toBeLessThanOrEqual(3);
    // der Pfeil der Seite, die „gewinnt“, ist nicht die Gesamtkraft
    expect(check(t, naiv(t))).toBe(false);
    expect(Math.abs(solution(t) as number)).toBeLessThanOrEqual(50);
  }
  expect(faelle).toEqual(new Set(["zwei", "drei", "gleich"]));
  expect(vorzeichen).toEqual(new Set([-1, 0, 1]));
  const t = generate(1, props("ergebnis"));
  expect(check(t, -(solution(t) as number))).toBe(false);
  expect(reason(t, -(solution(t) as number), props("ergebnis"))).toContain("Richtung");
  expect(show(solution(t), t)).toMatch(/N nach (links|rechts)$/);
});

test("gleichgewicht: die fehlende Kraft gleicht die gezeigten Kräfte aus, ihre Richtung ist gegeben", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("gleichgewicht"));
    const gezeigt = t.szene.kraefte.reduce((a, b) => a + b, 0);
    expect(t.szene.fehlt).toBe(-gezeigt);
    expect(solution(t)).toBe(Math.abs(gezeigt));
    expect(solution(t)).not.toBe(0);
    expect(check(t, 0)).toBe(false);
  }
  const t = generate(1, props("gleichgewicht"));
  expect(reason(t, 0, props("gleichgewicht"))).toContain("ruht");
  expect(new Set(seeds.map((s) => generate(s, props("gleichgewicht")).szene.kraefte.length))).toEqual(new Set([2, 3]));
});

test("gegenkraft: Kraft und Gegenkraft sind gleich groß, die Körper nie gleich schwer, beide Fälle kommen vor", () => {
  const faelle = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("gegenkraft"));
    faelle.add(t.fall);
    expect(solution(t)).toBe(t.szene.kraft);
    expect(t.szene.masseA).not.toBe(t.szene.masseB);
    expect(Math.abs((naiv(t) as number) - t.szene.kraft)).toBeGreaterThan(1);
  }
  expect(faelle).toEqual(new Set(["leicht-drueckt", "schwer-drueckt"]));
});

test("angriff: die Gegenkraft greift am drückenden Körper an, A und B kommen vor", () => {
  const loesungen = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("angriff"));
    loesungen.add(solution(t) as string);
    expect(solution(t)).toBe(t.szene.drueckt);
    expect(naiv(t)).not.toBe(solution(t));
  }
  expect(loesungen).toEqual(new Set(["A", "B"]));
});

test("reibung: vier verschiedene Pfeile, die Lösung zeigt gegen die Bewegung und hat die Länge der Reibungskraft", () => {
  const boeden = new Set<string>();
  const buchstaben = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("reibung"));
    boeden.add(t.fall);
    buchstaben.add(solution(t) as string);
    const ks = t.szene.kandidaten;
    expect(ks.map((k) => k.id)).toEqual(["A", "B", "C", "D"]);
    const richtig = ks.find((k) => k.id === solution(t));
    expect(richtig?.richtung).toBe(-1);
    expect(richtig?.kraft).toBeCloseTo(reibungskraft(t.szene.masse, t.szene.boden), 9);
    // die Pfeile lassen sich an der Länge und der Richtung unterscheiden
    expect(new Set(ks.map((k) => `${k.richtung}:${k.kraft}`)).size).toBe(4);
    for (const k of ks) {
      const l = k.kraft / t.szene.massstab;
      expect(l).toBeGreaterThanOrEqual(0.75);
      expect(l).toBeLessThanOrEqual(7);
    }
    // der Klotz gleitet in höchstens 4,5 s zum Halt
    const lauf = ablauf(
      szene({ masse: t.szene.masse, vx: t.szene.v0, mu: reibungskraft(1, t.szene.boden) / 10, dauer: 8 }),
    );
    const ende = lauf.dicht[lauf.dicht.length - 1]?.t ?? 0;
    expect(ende).toBeLessThanOrEqual(4.5);
    expect(ende).toBeGreaterThan(1);
    // die Bahn endet im Stillstand
    expect(lauf.dicht[lauf.dicht.length - 1]?.vx).toBeLessThan(1e-6);
  }
  expect(boeden).toEqual(new Set(["eis", "holz", "gummi"]));
  expect(buchstaben).toEqual(new Set(["A", "B", "C", "D"]));
});

test("parallelogramm: die Gesamtkraft ist die Diagonale, alle vier Dreiecke kommen vor", () => {
  const diagonalen = new Set<number>();
  for (const seed of seeds) {
    const t = generate(seed, props("parallelogramm"));
    diagonalen.add(Math.round((solution(t) as number) / t.szene.massstab));
    expect(solution(t)).toBeCloseTo(Math.hypot(t.szene.rechts, t.szene.hoch), 9);
    expect(naiv(t)).toBe(Math.abs(t.szene.rechts) + Math.abs(t.szene.hoch));
  }
  expect(diagonalen).toEqual(new Set([5, 10, 13, 15]));
  const t = generate(1, props("parallelogramm"));
  expect(Math.abs(t.szene.rechts) * 2).toBeLessThanOrEqual(480);
  expect(check(t, (solution(t) as number) + 0.4)).toBe(true);
  expect(check(t, naiv(t))).toBe(false);
});

test("die Zahlen stehen in der Zeichnung, nicht im Text der Seite: die Komponente zeigt die Frage und die Werte", async () => {
  for (const art of ARTEN) {
    const t = generate(3, props(art));
    const html = await render({ art, frage: "Frage?", seed: 3, checked: false });
    expect(html).toContain("<svg");
    expect(html).toContain("Frage?");
    expect(html).toContain("Ein Kästchen");
    expect(html).toContain(`= ${String(t.szene.massstab).replace(".", ",")} N`);
    // vor „Prüfen“ steht die Lösung nicht in der Zeichnung
    expect(html).not.toContain("Richtige Länge");
    expect(html).not.toContain("Gesamtkraft 0 N");
  }
  const pfeil = generate(3, props("pfeil"));
  expect(await render({ art: "pfeil", frage: "?", seed: 3, checked: false })).toContain(
    `Kraft F = ${pfeil.szene.kraft} N`,
  );
});

test("nach „Prüfen“ zeigt die Zeichnung die Lösung: der richtige Pfeil, die Gesamtkraft, die Gegenkraft", async () => {
  expect(await render({ art: "pfeil", frage: "?", seed: 3, checked: true })).toContain("Richtige Länge");
  expect(await render({ art: "reibung", frage: "?", seed: 3, checked: true })).toContain("Reibung");
  expect(await render({ art: "ergebnis", frage: "?", seed: 3, checked: true })).toContain("Gesamtkraft 0 N");
  expect(await render({ art: "gegenkraft", frage: "?", seed: 1, checked: false })).toContain("? N");
  const nach = await render({ art: "parallelogramm", frage: "?", seed: 1, checked: true });
  const betrag = solution(generate(1, props("parallelogramm"))) as number;
  expect(nach).toContain(`F = ${String(betrag).replace(".", ",")} N`);
});

test("die Eingaben tragen eine Beschriftung und die Wahl ist eine Gruppe", async () => {
  expect(await render({ art: "pfeil", frage: "?", seed: 1, checked: false })).toContain("Pfeil länger");
  expect(await render({ art: "ergebnis", frage: "?", seed: 1, checked: false })).toContain("nach links");
  expect(await render({ art: "reibung", frage: "?", seed: 1, checked: false })).toContain("Pfeil D");
  expect(await render({ art: "angriff", frage: "?", seed: 1, checked: false })).toContain("Am Körper B");
});
