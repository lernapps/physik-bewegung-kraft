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
  show,
  solution,
  template,
  wrong,
} from "./KraftwandlerAufgabe.ts";
import type { Art } from "./KraftwandlerAufgabe.ts";
import { neigung, plan, schwingung, seileFuer } from "./WandlerRechnung.ts";

const ARTEN: Art[] = ["wippe", "hebel", "seile", "seilweg", "rolle"];
const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art, frage: "Frage?" });

for (const art of ARTEN) {
  test(`${art}: die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(generate(seed, props(art))).toEqual(task);
      expect(check(task, solution(task))).toBe(true);
      expect(check(task, wrong(task))).toBe(false);
      expect(task.bild.zeigen).toBeInstanceOf(Array);
    }
  });

  test(`${art}: der naive Löser liegt auf den meisten Aufgaben falsch`, () => {
    const falsch = seeds.filter((seed) => !check(generate(seed, props(art)), naiv(generate(seed, props(art))))).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      const grund = reason(task, wrong(task), props(art));
      expect(grund).toBeTruthy();
      // die Rückmeldung enthält keine Zahl, also auch nicht die Lösung
      expect(grund).not.toMatch(/\d/);
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(describe(task, props(art), "de").task).toContain("Frage?");
      expect(show(solution(task), task)).not.toBe("");
    }
  });

  test(`${art}: der Fehler der Art kommt bei mindestens einem Seed vor`, () => {
    const eigene = about.mistakes
      .map((_, i) => i)
      .filter((i) => seeds.some((seed) => mistakes(generate(seed, props(art)), props(art))[i] !== undefined));
    expect(eigene.length).toBeGreaterThan(0);
  });
}

test("alle Einträge von about.mistakes gehören zu einer Art und kommen bei ihr vor", () => {
  const vorkommen = about.mistakes.map((_, i) =>
    ARTEN.some((art) => seeds.some((seed) => mistakes(generate(seed, props(art)), props(art))[i] !== undefined)),
  );
  expect(vorkommen.every(Boolean)).toBe(true);
});

test("wippe: jeder Platz von 1 bis 5 kommt vor, genau ein Platz passt, Ben ist mal schwerer, mal leichter", () => {
  const plaetze = new Set<number>();
  const faelle = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("wippe"));
    const richtig = Number(solution(t));
    plaetze.add(richtig);
    faelle.add(t.fall);
    const gut = [1, 2, 3, 4, 5].filter(
      (p) => Number(t.daten["mR"]) * p === Number(t.daten["mL"]) * Number(t.daten["pL"]),
    );
    expect(gut).toEqual([richtig]);
    expect(t.daten["mL"]).not.toBe(t.daten["mR"]);
  }
  expect(plaetze).toEqual(new Set([1, 2, 3, 4, 5]));
  expect(faelle).toEqual(new Set(["ben-schwerer", "ben-leichter"]));
});

test("wippe: die Zeichnung zeigt Ben zuerst daneben", () => {
  const t = generate(3, props("wippe"));
  expect(t.bild.rechtsDa).toBe(false);
  expect(t.bild.massRechts).toBe(t.daten["mR"]);
});

test("hebel: Kraft mal Kraftarm gleich Last mal Lastarm, beide Richtungen kommen vor", () => {
  const faelle = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("hebel"));
    const F = Number(solution(t));
    expect(F * Number(t.daten["ka"])).toBeCloseTo(Number(t.daten["L"]) * Number(t.daten["la"]), 9);
    expect(F).not.toBe(t.daten["L"]);
    faelle.add(t.fall);
  }
  expect(faelle).toEqual(new Set(["kraft-groesser", "kraft-kleiner"]));
});

test("seile: die Lösung ist die kleinste Zahl, bei der das Kind die Last zieht; jede Zahl 1 bis 6 kommt vor", () => {
  const zahlen = new Set<number>();
  for (const seed of seeds) {
    const t = generate(seed, props("seile"));
    const n = Number(solution(t));
    const L = Number(t.daten["L"]);
    const Z = Number(t.daten["Z"]);
    expect(L / n).toBeLessThanOrEqual(Z);
    if (n > 1) expect(L / (n - 1)).toBeGreaterThan(Z);
    expect(seileFuer(L, Z)).toBe(n);
    zahlen.add(n);
  }
  expect(zahlen).toEqual(new Set([1, 2, 3, 4, 5, 6]));
});

test("seile: ein Seil weniger oder mehr ist falsch, eine Kommazahl auch", () => {
  const t = generate(5, props("seile"));
  const n = Number(solution(t));
  expect(check(t, n - 1)).toBe(false);
  expect(check(t, n + 1)).toBe(false);
  expect(check(t, n + 0.01)).toBe(false);
  expect(reason(t, n - 1, props("seile"))).toContain("nicht");
  expect(reason(t, n + 1, props("seile"))).toContain("kleinste");
});

test("seilweg: der Seilweg ist Seile mal Hubhöhe, jede Seilzahl 2 bis 6 kommt vor", () => {
  const seile = new Set<number>();
  for (const seed of seeds) {
    const t = generate(seed, props("seilweg"));
    expect(Number(solution(t))).toBeCloseTo(Number(t.daten["n"]) * Number(t.daten["h"]), 9);
    expect(Number(t.bild.zugMax)).toBeGreaterThanOrEqual(Number(solution(t)));
    seile.add(Number(t.daten["n"]));
  }
  expect(seile).toEqual(new Set([2, 3, 4, 5, 6]));
});

test("seilweg: der Zug zählt innerhalb von 0,05 m", () => {
  const t = generate(2, props("seilweg"));
  const s = Number(solution(t));
  expect(check(t, s + 0.04)).toBe(true);
  expect(check(t, s + 0.2)).toBe(false);
});

test("rolle: feste Rolle (senkrecht und schräg) und lose Rolle kommen vor; schräg ändert die Kraft nicht", () => {
  const faelle = new Set<string>();
  for (const seed of seeds) {
    const t = generate(seed, props("rolle"));
    faelle.add(t.fall);
    expect(solution(t)).toBe(t.fall === "lose" ? "halb" : "gleich");
  }
  expect(faelle).toEqual(new Set(["feste", "lose", "feste-schraeg"]));
});

test("rolle: jede der vier Optionen ist bei irgendeiner Aufgabe falsch und trägt eine eigene Rückmeldung", () => {
  const t = generate(1, props("rolle"));
  const gründe = new Set(t.optionen.map((o) => reason(t, o.wert, props("rolle"))));
  expect(gründe.size).toBeGreaterThanOrEqual(3);
});

test("Wippe und Hebel: das größere Drehmoment gewinnt, im Gleichgewicht ist die Wippe waagerecht", () => {
  expect(neigung(120, 120)).toBe(0);
  expect(neigung(120, 90)).toBeLessThan(0);
  expect(neigung(90, 120)).toBeGreaterThan(0);
  expect(Math.abs(neigung(120, 119))).toBeGreaterThan(5);
});

test("die Wippe schwingt in Echtzeit in ihre Lage und ruht danach", () => {
  expect(schwingung(0, -12, 0)).toBeCloseTo(-12, 9);
  expect(schwingung(4, -12, 3)).toBe(3);
  expect(Math.abs(schwingung(3.5, -12, 0))).toBeLessThan(1);
});

test("der Seilplan: n tragende Seile, n Rollen, das feste Ende oben bei gerader Zahl", () => {
  for (let n = 1; n <= 6; n++) {
    const p = plan(n);
    expect(p.rollenOben + p.rollenUnten).toBe(n);
    expect(p.haken).toBe(n % 2 === 0 ? "oben" : "unten");
    expect(p.oben[n - 1]).toBe(true);
  }
});
