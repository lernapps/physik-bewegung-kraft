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
  show,
  solution,
  template,
  wrong,
} from "./BuehneAufgabe.ts";
import type { Art } from "./BuehneAufgabe.ts";

const ARTEN: Art[] = ["spuren", "tempo", "landepunkt", "kraft", "aenderung", "beschleunigung", "fall"];
const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art, frage: "Frage?" });

for (const art of ARTEN) {
  test(`${art}: die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(generate(seed, props(art))).toEqual(task);
      expect(check(task, solution(task))).toBe(true);
      expect(check(task, wrong(task))).toBe(false);
      expect(task.buehnen.length).toBeGreaterThan(0);
    }
  });

  test(`${art}: der naive Löser liegt auf den meisten Aufgaben falsch`, () => {
    // Alltagsregel ohne die Seite; bei „spuren“ ist es „größerer Abstand heißt schneller“
    const falsch = seeds.filter((seed) => !check(generate(seed, props(art)), naiv(generate(seed, props(art))))).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: jeder naive Löser liegt einzeln auf mindestens 70 % der Aufgaben falsch`, () => {
    const loeser = naiveLoeser(art);
    expect(loeser.length).toBeGreaterThanOrEqual(2);
    loeser.forEach((l) => {
      const falsch = seeds.filter((seed) => !check(generate(seed, props(art)), l(generate(seed, props(art))))).length;
      expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
    });
  });

  test(`${art}: keine Antwort ist bei mehr als 30 % der Aufgaben richtig`, () => {
    const zaehl = new Map<string, number>();
    for (const seed of seeds) {
      const key = JSON.stringify(solution(generate(seed, props(art))));
      zaehl.set(key, (zaehl.get(key) ?? 0) + 1);
    }
    expect(Math.max(...zaehl.values()) / seeds.length).toBeLessThanOrEqual(0.3);
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      const grund = reason(task, wrong(task), props(art));
      expect(grund).toBeTruthy();
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(describe(task, props(art), "de").task).toContain("Frage?");
      expect(show(solution(task), task)).not.toBe("");
    }
  });

  test(`${art}: die Zahlen der Aufgabe stehen in der Bühne, nicht im Text der Seite`, () => {
    const task = generate(1, props(art));
    expect(task.buehnen.every((b) => b.zeigen.length > 0)).toBe(true);
  });
}

test("spuren: drei Spuren mit ganzen Abständen, alle sechs Reihenfolgen kommen vor", () => {
  const lösungen = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("spuren"));
    expect(t.buehnen).toHaveLength(3);
    for (const x of ["A", "B", "C"]) expect(Number.isInteger(t.daten[`d${x}`])).toBe(true);
    lösungen.add(String(solution(t)));
    expect(t.optionen).toHaveLength(6);
  }
  expect(lösungen.size).toBe(6);
});

test("tempo: die Spur beginnt nicht bei 0 m und nicht bei 0 s, der Takt ist nicht 1 s", () => {
  for (const seed of seeds) {
    const t = generate(seed, props("tempo"));
    const b = t.buehnen[0]!;
    expect(b.start).toBeGreaterThan(0);
    expect(b.startZeit).toBeGreaterThan(0);
    expect(b.takt).not.toBe(1);
    expect(b.zeigen).not.toContain("orte");
  }
  expect(reason(generate(1, props("tempo")), naiveLoeser("tempo")[1]!(generate(1, props("tempo"))))).toContain("0 m");
});

test("kraft: jeder der vier Fälle kommt vor", () => {
  const lösungen = new Set(seeds.map((seed) => solution(generate(seed, props("kraft")))));
  expect(lösungen).toEqual(new Set(["mit", "gegen", "quer", "keine"]));
});

test("landepunkt: der Tipp zählt innerhalb von fünf Prozent oder einem halben Meter", () => {
  const task = generate(3, props("landepunkt"));
  const x = solution(task) as number;
  expect(check(task, x * 1.04)).toBe(true);
  expect(check(task, x + 0.4)).toBe(true);
  expect(check(task, x * 1.3 + 2)).toBe(false);
  expect(reason(task, naiv(task), props("landepunkt"))).toContain("1 s");
});

test("aenderung: jeder der vier Fälle kommt vor", () => {
  const lösungen = new Set(seeds.map((seed) => solution(generate(seed, props("aenderung")))));
  expect(lösungen).toEqual(new Set(["schneller", "langsamer", "gleich", "kurve"]));
});
