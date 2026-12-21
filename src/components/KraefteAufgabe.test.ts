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
  naiveLoeser,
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

const ARTEN: Art[] = ["pfeil", "ergebnis", "gleichgewicht", "gegenkraft", "reibung", "parallelogramm"];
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

  test(`${art}: jeder naive Löser liegt einzeln auf mindestens 70 % der Aufgaben falsch`, () => {
    const loeser = naiveLoeser(art);
    expect(loeser.length).toBeGreaterThanOrEqual(2);
    for (const l of loeser) {
      const falsch = seeds.filter((seed) => {
        const task = generate(seed, props(art));
        return !check(task, l(task));
      }).length;
      expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
    }
  });

  test(`${art}: keine Antwort ist bei mehr als 30 % der Aufgaben richtig`, () => {
    const zaehler = new Map<string, number>();
    for (const seed of seeds) {
      const key = String(solution(generate(seed, props(art))));
      zaehler.set(key, (zaehler.get(key) ?? 0) + 1);
    }
    expect(Math.max(...zaehler.values()) / seeds.length).toBeLessThanOrEqual(0.3);
  });

  test(`${art}: mindestens 50 verschiedene Aufgaben unter den ersten 67`, () => {
    expect(new Set(seeds.map((seed) => JSON.stringify(generate(seed, props(art)).szene))).size).toBeGreaterThanOrEqual(
      50,
    );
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

test("die ersten 67 Aufgaben von pfeil, gegenkraft und parallelogramm sind alle verschieden", () => {
  for (const art of ["pfeil", "gegenkraft", "parallelogramm"] as const)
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

test("pfeil: die Länge in Kästchen ist Kraft durch Maßstab, der Balken reicht über 1, 2 oder 4 Kästchen", () => {
  const balken = new Set<number>();
  for (const seed of seeds) {
    const t = generate(seed, props("pfeil"));
    balken.add(t.szene.balken);
    expect(solution(t)).toBeCloseTo(t.szene.kraft / t.szene.massstab, 9);
    expect(Number.isInteger((solution(t) as number) * 2)).toBe(true);
  }
  expect([...balken].sort()).toEqual([1, 2, 4]);
  const t = generate(1, props("pfeil"));
  expect(check(t, (solution(t) as number) + 0.5)).toBe(false);
  expect(reason(t, naiv(t), props("pfeil"))).toContain("Maßstab");
});

test("ergebnis: Pfeile ohne Zahl, mehrere je Seite, gemischte Fälle, der Maßstab wechselt", () => {
  const faelle = new Set<string>();
  const vorzeichen = new Set<number>();
  const massstaebe = new Set<number>();
  let mehrVerliert = 0;
  let laengsterVerliert = 0;
  for (const seed of seeds) {
    const t = generate(seed, props("ergebnis"));
    const k = t.szene.kraefte;
    faelle.add(t.fall);
    massstaebe.add(t.szene.massstab);
    vorzeichen.add(Math.sign(solution(t) as number));
    expect(solution(t)).toBeCloseTo(
      k.reduce((a, b) => a + b, 0),
      9,
    );
    expect(k.length).toBeGreaterThanOrEqual(3);
    expect(k.length).toBeLessThanOrEqual(5);
    expect(k.some((x) => x > 0) && k.some((x) => x < 0)).toBe(true);
    // jeder Pfeil ist 1 bis 6 Kästchen lang, in halben Kästchen
    for (const x of k) {
      const l = Math.abs(x) / t.szene.massstab;
      expect(l).toBeGreaterThanOrEqual(1);
      expect(l).toBeLessThanOrEqual(6);
      expect(Number.isInteger(l * 2)).toBe(true);
    }
    const net = solution(t) as number;
    if (net !== 0) {
      const gewinner = k.filter((x) => Math.sign(x) === Math.sign(net));
      const verlierer = k.filter((x) => Math.sign(x) !== Math.sign(net));
      if (verlierer.length > gewinner.length) mehrVerliert++;
      const laengster = k.reduce((m, x) => (Math.abs(x) > Math.abs(m) ? x : m), 0);
      if (Math.sign(laengster) !== Math.sign(net)) laengsterVerliert++;
    }
  }
  expect(faelle).toEqual(new Set(["mehr-verliert", "laengster-verliert", "normal", "gleich"]));
  expect(vorzeichen).toEqual(new Set([-1, 0, 1]));
  expect(massstaebe.size).toBeGreaterThanOrEqual(4);
  // weder „mehr Pfeile gewinnen“ noch „der längste Pfeil gewinnt“ passt immer
  expect(mehrVerliert / seeds.length).toBeGreaterThan(0.25);
  expect(laengsterVerliert / seeds.length).toBeGreaterThan(0.25);
  const t = generate(1, props("ergebnis"));
  expect(check(t, -(solution(t) as number))).toBe(false);
  expect(reason(t, -(solution(t) as number), props("ergebnis"))).toContain("Richtung");
  expect(show(solution(t), t)).toMatch(/N nach (links|rechts)$/);
});

test("gleichgewicht: die fehlende Kraft gleicht aus, meist zeigt schon eine bekannte Kraft in ihre Richtung", () => {
  let gleicheSeite = 0;
  for (const seed of seeds) {
    const t = generate(seed, props("gleichgewicht"));
    const gezeigt = t.szene.kraefte.reduce((a, b) => a + b, 0);
    expect(t.szene.fehlt).toBeCloseTo(-gezeigt, 9);
    expect(solution(t)).toBeCloseTo(Math.abs(gezeigt), 9);
    expect(solution(t)).not.toBe(0);
    if (t.szene.kraefte.some((x) => Math.sign(x) === Math.sign(t.szene.fehlt))) gleicheSeite++;
  }
  expect(gleicheSeite / seeds.length).toBeGreaterThanOrEqual(0.7);
  const t = generate(1, props("gleichgewicht"));
  expect(reason(t, 0, props("gleichgewicht"))).toContain("ruht");
});

test("gegenkraft: die Kraft von B auf A ist so groß wie die von A auf B, nicht wie die der Hand", () => {
  const faelle = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("gegenkraft"));
    const s = t.szene;
    faelle.add(t.fall);
    expect(solution(t)).toBe(s.kraft);
    expect(s.masseA).not.toBe(s.masseB);
    // die Hand beschleunigt beide Körper: F_Hand = F_AB · (mA + mB) : mB
    expect(s.hand).toBeCloseTo((s.kraft * (s.masseA + s.masseB)) / s.masseB, 9);
    expect(check(t, s.hand)).toBe(false);
  }
  expect(faelle).toEqual(new Set(["leicht-drueckt", "schwer-drueckt"]));
});

test("reibung: Länge in Kästchen nach links, die Reibung wächst mit der Masse, nie die Tabelle für 4 kg", () => {
  const boeden = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("reibung"));
    boeden.add(t.fall);
    expect(solution(t)).toBeLessThan(0);
    expect(-(solution(t) as number) * t.szene.massstab).toBeCloseTo(reibungskraft(t.szene.masse, t.szene.boden), 9);
    expect(t.szene.masse).not.toBe(4);
    // der Klotz gleitet in höchstens 4,5 s zum Halt
    const lauf = ablauf(
      szene({ masse: t.szene.masse, vx: t.szene.v0, mu: reibungskraft(1, t.szene.boden) / 10, dauer: 8 }),
    );
    const ende = lauf.dicht[lauf.dicht.length - 1]?.t ?? 0;
    expect(ende).toBeLessThanOrEqual(4.5);
    expect(ende).toBeGreaterThan(1);
    expect(lauf.dicht[lauf.dicht.length - 1]?.vx).toBeLessThan(1e-6);
  }
  expect(boeden).toEqual(new Set(["eis", "holz", "gummi"]));
  const t = generate(1, props("reibung"));
  expect(reason(t, -(solution(t) as number), props("reibung"))).toContain("entgegen");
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
  expect(check(t, (solution(t) as number) + 0.4)).toBe(true);
  expect(check(t, naiv(t))).toBe(false);
});

test("die Zahlen stehen in der Zeichnung, nicht im Text der Seite: die Komponente zeigt die Frage und die Werte", async () => {
  for (const art of ARTEN) {
    const t = generate(3, props(art));
    const html = await render({ art, frage: "Frage?", seed: 3, checked: false });
    expect(html).toContain("<svg");
    expect(html).toContain("Frage?");
    expect(html).toContain("Maßstab");
    expect(html).toContain(`= ${String(t.szene.massstab * t.szene.balken).replace(".", ",")} N`);
    // an den Pfeilen steht keine Zahl: außer im Maßstab (und bei pfeil der Kraft) kein „N“ in der Zeichnung
    if (art !== "pfeil") expect(html.match(/\d N</g) ?? []).toHaveLength(1);
    // vor „Prüfen“ steht die Lösung nicht in der Zeichnung
    expect(html).not.toContain("Richtige Länge");
    expect(html).not.toContain("Gesamtkraft 0 N");
  }
  const pfeil = generate(3, props("pfeil"));
  expect(await render({ art: "pfeil", frage: "?", seed: 3, checked: false })).toContain(
    `Kraft F = ${pfeil.szene.kraft} N`,
  );
});

test("nach „Prüfen“ ohne richtige Antwort bleibt die Lösung aus der Zeichnung heraus", async () => {
  // die Zeichnung zeigt die Lösung erst, wenn die Antwort stimmt (sonst wäre ein zweiter Versuch geschenkt)
  expect(await render({ art: "pfeil", frage: "?", seed: 3, checked: true })).not.toContain("Richtige Länge");
  expect(await render({ art: "ergebnis", frage: "?", seed: 3, checked: true })).not.toContain("Gesamtkraft 0 N");
  expect(await render({ art: "gegenkraft", frage: "?", seed: 1, checked: true })).toContain("B auf A: ?");
  const betrag = solution(generate(1, props("parallelogramm"))) as number;
  expect(await render({ art: "parallelogramm", frage: "?", seed: 1, checked: true })).not.toContain(
    `F = ${String(betrag).replace(".", ",")} N`,
  );
});

test("die Eingaben tragen eine Beschriftung und die Wahl ist eine Gruppe", async () => {
  expect(await render({ art: "pfeil", frage: "?", seed: 1, checked: false })).toContain("Pfeil länger");
  expect(await render({ art: "ergebnis", frage: "?", seed: 1, checked: false })).toContain("nach links");
  expect(await render({ art: "reibung", frage: "?", seed: 1, checked: false })).toContain("Reibungspfeils in Kästchen");
});
