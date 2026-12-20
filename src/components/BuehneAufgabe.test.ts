import { expect, test } from "vite-plus/test";
import {
  abstand,
  about,
  check,
  describe,
  generate,
  mistakes,
  nurAbstand,
  params,
  reason,
  solution,
  template,
  weiteVon,
  wrong,
} from "./BuehneAufgabe.ts";
import type { Task } from "./BuehneAufgabe.ts";

const props = { art: "spuren" as const, frage: "Welches Auto ist schneller?" };
const seeds = Array.from({ length: 67 }, (_, i) => i + 1);

test("die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest", () => {
  for (const seed of seeds) {
    const task = generate(seed, props);
    expect(generate(seed, props)).toEqual(task);
    expect(check(task, solution(task))).toBe(true);
    expect(check(task, wrong(task))).toBe(false);
    expect(weiteVon(task)).toBeGreaterThan(0);
  }
});

test("alle Abstände sind ganze Meter, damit man sie an der Skala ablesen kann", () => {
  for (const seed of seeds) {
    const task = generate(seed, props);
    expect(Number.isInteger(abstand(task.a))).toBe(true);
    expect(Number.isInteger(abstand(task.b))).toBe(true);
  }
});

test("jede Spur hat verschiedenen Takt, und der Abstand zeigt allein nicht den Sieger", () => {
  let verschieden = 0;
  for (const seed of seeds) {
    const task = generate(seed, props);
    if (task.a.takt !== task.b.takt) verschieden++;
    if (task.fall !== "gleicher-takt") expect(nurAbstand(task)).not.toBe(solution(task));
  }
  expect(verschieden).toBeGreaterThan(seeds.length * 0.8);
});

test("naiver Löser: größerer Abstand heißt schneller liegt auf den meisten Seeds falsch", () => {
  const falsch = seeds.filter((seed) => !check(generate(seed, props), nurAbstand(generate(seed, props)))).length;
  expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
});

test("beide Antworten A und B kommen als Lösung vor", () => {
  const lösungen = new Set(seeds.map((seed) => solution(generate(seed, props))));
  expect(lösungen).toEqual(new Set(["A", "B", "gleich"]));
});

test("die Rückmeldung nennt die Strecke je Sekunde und schweigt bei richtiger Antwort", () => {
  const task: Task = { art: "spuren", a: { v: 6, takt: 2 }, b: { v: 9, takt: 1 }, richtig: "B", fall: "umgekehrt" };
  expect(abstand(task.a)).toBe(12);
  expect(reason(task, "B", props)).toBeUndefined();
  expect(reason(task, "A", props)).toContain("Strecke in 1 s");
  expect(reason(task, "gleich", props)).toContain("nicht gleich schnell");
  expect(reason(task, "A", props)).not.toMatch(/\d m\b/);
  expect(describe(task, props, "de").solution).toContain("Auto B");
});

test("die Tutor-Tabelle: Schablone, Eingaben und Fehlantwort passen zur Prüfung", () => {
  for (const seed of seeds) {
    const task = generate(seed, props);
    const p = params(task, props, "de");
    for (const name of template(props, "de").match(/\{(\w+)\}/g) ?? []) expect(p).toHaveProperty(name.slice(1, -1));
    for (const answer of mistakes(task, props)) if (answer !== undefined) expect(check(task, answer)).toBe(false);
  }
  expect(about.mistakes).toHaveLength(1);
});
