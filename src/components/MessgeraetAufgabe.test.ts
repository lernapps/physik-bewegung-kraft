import { expect, test } from "vite-plus/test";
import {
  about,
  angaben,
  check,
  describe,
  generate,
  mistakes,
  naiv,
  naiveLoeser,
  params,
  reason,
  show,
  solution,
  template,
  wrong,
} from "./MessgeraetAufgabe.ts";
import type { Art } from "./MessgeraetAufgabe.ts";
import { zeitText } from "./Messen.ts";

const ARTEN: Art[] = ["massband", "stoppuhr", "waage", "kraftmesser", "lichtschranke"];
const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art, frage: "Frage?" });
const gen = (art: Art, seed: number) => generate(seed, props(art));

for (const art of ARTEN) {
  test(`${art}: die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest`, () => {
    for (const seed of seeds) {
      const task = gen(art, seed);
      expect(gen(art, seed)).toEqual(task);
      expect(check(task, solution(task))).toBe(true);
      expect(check(task, wrong(task))).toBe(false);
      expect(check(task, Number.NaN)).toBe(false);
      expect(task.geraet.art).toBe(art);
    }
  });

  test(`${art}: der naive Löser liegt auf den meisten Aufgaben falsch`, () => {
    const falsch = seeds.filter((seed) => !check(gen(art, seed), naiv(gen(art, seed)))).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: jeder naive Löser liegt einzeln auf mindestens 70 % der Aufgaben falsch`, () => {
    const loeser = naiveLoeser(art);
    expect(loeser.length).toBeGreaterThan(0);
    for (const l of loeser) {
      const falsch = seeds.filter((seed) => !check(gen(art, seed), l(gen(art, seed)))).length;
      expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
    }
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = gen(art, seed);
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      for (const antwort of [wrong(task), naiv(task), task.richtig * 3 + 1]) {
        const grund = reason(task, antwort, props(art));
        expect(grund).toBeTruthy();
        // die Lösung steht nicht im Text, weder als 0,38 noch als 0.38
        expect(grund).not.toContain(String(task.richtig).replace(".", ","));
        expect(grund).not.toContain(String(task.richtig));
      }
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      expect(m.some((a) => a !== undefined)).toBe(true);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(describe(task, props(art), "de").task).toContain("Frage?");
      expect(describe(task, props(art), "de").task).toContain(angaben(task));
      expect(show(solution(task), task)).toContain(task.einheit);
    }
  });

  test(`${art}: die Frage nennt keine Zahl, die Daten stehen im Gerät`, () => {
    const task = gen(art, 1);
    expect(task.geraet.name).not.toMatch(/\d\s*(cm|m|s|g|kg)\b/);
    expect(task.geraet.name.length).toBeGreaterThan(10);
  });

  test(`${art}: Toleranz lässt Komma-Rundung zu, aber keine Nachbarwerte`, () => {
    for (const seed of seeds) {
      const task = gen(art, seed);
      expect(check(task, task.richtig + task.toleranz / 2)).toBe(true);
      expect(check(task, task.richtig + task.toleranz * 3)).toBe(false);
    }
  });
}

test("massband: beide Richtungen kommen vor, der Gegenstand beginnt nie bei null und nie auf einer Zahl", () => {
  const formen = new Set(seeds.map((s) => gen("massband", s).form));
  expect(formen).toEqual(new Set(["cm", "m"]));
  for (const seed of seeds) {
    const t = gen("massband", seed);
    expect(t.geraet.anfang).toBeGreaterThan(0);
    expect(t.geraet.wert).toBeGreaterThan(t.geraet.anfang);
    expect(t.geraet.bereich).toBeGreaterThan(t.geraet.wert);
    // Anfang und Ende stehen auf Strichen, nicht auf Zahlen
    for (const x of [t.geraet.anfang, t.geraet.wert]) {
      const q = x / t.geraet.zahlen;
      expect(Math.abs(q - Math.round(q))).toBeGreaterThan(1e-6);
      const k = x / t.geraet.teilung;
      expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-6);
    }
    // die Antwort ist die Länge in der anderen Einheit
    expect(t.einheit).toBe(t.form === "cm" ? "m" : "cm");
    const laenge = t.geraet.wert - t.geraet.anfang;
    expect(t.richtig).toBeCloseTo(t.form === "cm" ? laenge / 100 : laenge * 100, 6);
  }
  const t = gen("massband", 1);
  expect(reason(t, naiv(t))).toContain("Anfang");
  expect(reason(t, (t.geraet.wert - t.geraet.anfang) as number)).toContain("Einheit");
  expect(reason(t, naiveLoeser("massband")[2]!(t))).toContain("Strich");
});

test("stoppuhr: zwei Stände ohne Ziffern, die Dauer ist länger als eine Minute, meist mit Übertrag", () => {
  let ueber = 0;
  for (const seed of seeds) {
    const t = gen("stoppuhr", seed);
    expect(t.geraet.zeigeWert).toBe(false);
    expect(t.geraet.start).toBeGreaterThan(0);
    expect(t.richtig).toBe(t.geraet.wert - t.geraet.start);
    expect(t.richtig).toBeGreaterThan(60);
    if (t.form === "ueber-die-minute") {
      ueber++;
      expect(Number(t.daten["s2"])).toBeLessThan(Number(t.daten["s1"]));
    }
  }
  expect(ueber / seeds.length).toBeGreaterThan(0.6);
  expect(ueber).toBeLessThan(seeds.length);
  expect(zeitText(95.4)).toBe("1:35,4");
  expect(zeitText(59.99)).toBe("0:59,9");
});

test("waage: Zeiger in kg und in g und die Balkenwaage kommen vor, gefragt ist immer die andere Einheit", () => {
  const formen = new Set(seeds.map((s) => gen("waage", s).form));
  expect(formen).toEqual(new Set(["balken", "balken-beidseitig", "zeiger-kg", "zeiger-g"]));
  for (const seed of seeds) {
    const t = gen("waage", seed);
    if (t.form.startsWith("balken")) {
      expect(t.richtig).toBeCloseTo((t.geraet.wert - t.geraet.links) / 1000, 6);
      continue;
    }
    if (t.form === "zeiger-kg") {
      expect(t.einheit).toBe("g");
      expect(t.richtig).toBeCloseTo(t.geraet.wert * 1000, 6);
    } else {
      expect(t.einheit).toBe("kg");
      expect(t.richtig).toBeCloseTo(t.geraet.wert / 1000, 6);
    }
    // der Zeiger steht auf einem Strich der Teilung
    if (t.geraet.variante === "zeiger") {
      const n = t.geraet.wert / t.geraet.teilung;
      expect(Math.abs(n - Math.round(n))).toBeLessThan(1e-6);
      expect(t.geraet.wert).toBeLessThan(t.geraet.bereich);
    }
  }
});

test("kraftmesser: jede Teilung kommt vor, der Zeiger steht nie auf einer Zahl, Striche zählen hilft nicht", () => {
  const teilungen = new Set(seeds.map((s) => gen("kraftmesser", s).geraet.teilung));
  expect(teilungen).toEqual(new Set([0.5, 1.25, 2, 0.4, 2.5, 0.2]));
  for (const seed of seeds) {
    const t = gen("kraftmesser", seed);
    const q = t.richtig / t.geraet.zahlen;
    expect(Math.abs(q - Math.round(q))).toBeGreaterThan(1e-6);
    expect(t.geraet.teilung).not.toBe(1);
    expect(t.richtig).toBeLessThan(t.geraet.bereich);
    expect(t.geraet.wert).toBeLessThan(t.geraet.bereich);
    expect(t.richtig).toBeCloseTo(t.geraet.wert - t.geraet.start, 6);
  }
  const verschoben = seeds.filter((s) => gen("kraftmesser", s).geraet.start > 0).length;
  expect(verschoben / seeds.length).toBeGreaterThan(0.7);
});

test("lichtschranke: Tempo 1 bis 8 m/s, Abstand 2 bis 12 m, Zeiten gehen auf, der Lauf dauert höchstens 8 s", () => {
  const tempi = new Set<number>();
  for (const seed of seeds) {
    const t = gen("lichtschranke", seed);
    const d = t.daten as Record<string, number>;
    tempi.add(t.richtig);
    expect(t.richtig).toBeGreaterThanOrEqual(1);
    expect(t.richtig).toBeLessThanOrEqual(8);
    expect(d["d"]).toBeGreaterThanOrEqual(2);
    expect(d["d"]).toBeLessThanOrEqual(12);
    expect((d["d"] as number) / ((d["t2"] as number) - (d["t1"] as number))).toBeCloseTo(t.richtig, 6);
    expect(((d["x2"] as number) + 2) / t.richtig).toBeLessThanOrEqual(8);
    expect(naiv(t)).toBeCloseTo((d["d"] as number) / (d["t2"] as number), 3);
  }
  expect(tempi.size).toBeGreaterThanOrEqual(5);
  expect(reason(gen("lichtschranke", 1), naiv(gen("lichtschranke", 1)))).toContain("zweite Uhrzeit");
});
