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
} from "./KraftwandlerAufgabe.ts";
import type { Art } from "./KraftwandlerAufgabe.ts";
import { neigung, plan, schwingung, seileFuer } from "./WandlerRechnung.ts";

const ARTEN: Art[] = ["wippe", "hebel", "seile", "seilweg", "rolle", "zugkraft"];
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
      expect(task.bild.zeigen).toBeInstanceOf(Array);
    }
  });

  test(`${art}: jeder naive Löser liegt einzeln auf mindestens 70 % der Aufgaben falsch`, () => {
    const loeser = naiveLoeser(art);
    expect(loeser.length).toBeGreaterThanOrEqual(2);
    for (const l of loeser) {
      const falsch = seeds.filter((seed) => !check(gen(art, seed), l(gen(art, seed)))).length;
      expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
    }
    const falsch = seeds.filter((seed) => !check(gen(art, seed), naiv(gen(art, seed)))).length;
    expect(falsch / seeds.length).toBeGreaterThanOrEqual(0.7);
  });

  test(`${art}: keine Antwort ist bei mehr als 30 % der Aufgaben richtig`, () => {
    const zaehler = new Map<number, number>();
    for (const seed of seeds) {
      const r = solution(gen(art, seed));
      zaehler.set(r, (zaehler.get(r) ?? 0) + 1);
    }
    expect(Math.max(...zaehler.values()) / seeds.length).toBeLessThanOrEqual(0.3);
  });

  test(`${art}: mindestens 67 verschiedene Aufgaben`, () => {
    const alle = new Set(Array.from({ length: 1340 }, (_, i) => JSON.stringify(gen(art, i + 1).bild)));
    expect(alle.size).toBeGreaterThanOrEqual(67);
  });

  test(`${art}: der Name der Zeichnung und die Frage nennen keine Zahl der Aufgabe`, () => {
    for (const seed of seeds) {
      const name = gen(art, seed).bild.name.replace("von 1 bis 5", "");
      expect(name).not.toMatch(/\d/);
    }
  });

  test(`${art}: Rückmeldung nennt die Lösung nicht, Tutor-Tabelle passt zur Prüfung`, () => {
    for (const seed of seeds) {
      const task = gen(art, seed);
      expect(reason(task, solution(task), props(art))).toBeUndefined();
      for (const antwort of [wrong(task), naiv(task), ...naiveLoeser(art).map((l) => l(task))]) {
        if (check(task, antwort)) continue;
        const grund = reason(task, antwort, props(art));
        expect(grund).toBeTruthy();
        // die Rückmeldung enthält keine Zahl, also auch nicht die Lösung
        expect(grund).not.toMatch(/\d/);
      }
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(describe(task, props(art), "de").task).toContain("Frage?");
      expect(show(solution(task), task)).not.toBe("");
    }
  });
}

test("alle Einträge von about.mistakes gehören zu einer Art und kommen bei ihr vor", () => {
  const vorkommen = about.mistakes.map((_, i) =>
    ARTEN.some((art) => seeds.some((seed) => mistakes(gen(art, seed), props(art))[i] !== undefined)),
  );
  expect(vorkommen.every(Boolean)).toBe(true);
});

test("wippe: jeder Platz kommt vor, genau ein Platz passt, meist sitzen zwei Kinder links", () => {
  const plaetze = new Set<number>();
  let zwei = 0;
  for (const seed of seeds) {
    const t = gen("wippe", seed);
    const d = t.daten as Record<string, number>;
    const links = d["mL"]! * d["pL"]! + d["mT"]! * d["pT"]!;
    const gut = [1, 2, 3, 4, 5].filter((p) => d["mR"]! * p === links);
    expect(gut).toEqual([t.richtig]);
    plaetze.add(t.richtig);
    if (d["mT"]! > 0) {
      zwei++;
      expect(Math.abs(d["pL"]! - d["pT"]!)).toBeGreaterThanOrEqual(2);
      expect(t.bild.massLinks2).toBe(d["mT"]);
    }
    expect(t.bild.rechtsDa).toBe(false);
  }
  expect(plaetze).toEqual(new Set([1, 2, 3, 4, 5]));
  expect(zwei / seeds.length).toBeGreaterThanOrEqual(0.7);
});

test("hebel: Kraft mal Kraftarm gleich Summe der Produkte links, die Kraft drückt nie am Ende der Skala", () => {
  let zwei = 0;
  for (const seed of seeds) {
    const t = gen("hebel", seed);
    const d = t.daten as Record<string, number>;
    expect(t.richtig * d["ka"]!).toBeCloseTo(d["L1"]! * d["a1"]! + d["L2"]! * d["a2"]!, 9);
    const max = Math.floor(Math.max(d["a1"]!, d["a2"]!, d["ka"]!) * 2 + 1e-9) / 2 + 0.5;
    expect(d["ka"]).toBeLessThan(max);
    if (d["L2"]! > 0) zwei++;
  }
  expect(zwei / seeds.length).toBeGreaterThanOrEqual(0.7);
});

test("seile: die Lösung ist die kleinste Zahl, bei der das Kind die Last zieht; jede Zahl 1 bis 6 kommt vor", () => {
  const zahlen = new Set<number>();
  for (const seed of seeds) {
    const t = gen("seile", seed);
    const L = Number(t.daten["m"]) * 10;
    const Z = Number(t.daten["Z"]);
    expect(seileFuer(L, Z)).toBe(t.richtig);
    expect(t.bild.ohneSeil).toBe(true);
    zahlen.add(t.richtig);
  }
  expect(zahlen).toEqual(new Set([1, 2, 3, 4, 5, 6]));
  const t = gen("seile", 5);
  expect(check(t, t.richtig - 1)).toBe(false);
  expect(check(t, t.richtig + 0.01)).toBe(false);
  expect(reason(t, t.richtig + 1, props("seile"))).toContain("kleinste");
});

test("Flaschenzüge: das freie Ende läuft nach unten, nach oben und über eine Umlenkrolle; Rollen und Seilstücke passen nicht immer", () => {
  for (const art of ["seilweg", "zugkraft", "rolle"] as Art[]) {
    const aufbauten = new Set(seeds.map((s) => gen(art, s).bild.aufbau));
    expect(aufbauten).toEqual(new Set(["unten", "oben", "umlenk"]));
  }
  for (const seed of seeds) {
    const t = gen("seilweg", seed);
    expect(t.richtig).toBeCloseTo(Number(t.daten["n"]) * Number(t.daten["h"]), 9);
    expect(Number(t.bild.zugMax)).toBeGreaterThan(t.richtig);
    const z = gen("zugkraft", seed);
    expect(z.richtig).toBeCloseTo((Number(z.daten["m"]) * 10) / Number(z.daten["n"]), 9);
  }
});

test("seilweg: der Zug zählt innerhalb von 0,05 m, das Freie Ende nach oben hat eine eigene Rückmeldung", () => {
  const t = seeds.map((s) => gen("seilweg", s)).find((x) => x.daten["aufbau"] === "oben" && Number(x.daten["n"]) > 2)!;
  expect(check(t, t.richtig + 0.04)).toBe(true);
  expect(check(t, t.richtig + 0.2)).toBe(false);
  expect(reason(t, t.richtig - Number(t.daten["h"]))).toContain("nach oben");
});

test("der Seilplan: n tragende Seile; Rollen n (unten), n − 1 (oben), n + 1 (umlenk)", () => {
  for (let n = 1; n <= 6; n++) {
    const p = plan(n);
    expect(p.rollenOben + p.rollenUnten).toBe(n);
    expect(p.haken).toBe(n % 2 === 0 ? "oben" : "unten");
    expect(p.oben[n - 1]).toBe(true);
    expect(p.seilstuecke).toBe(n + 1);
    expect(plan(n, "umlenk").rollen).toBe(n + 1);
    if (n >= 2) {
      const auf = plan(n, "oben");
      expect(auf.rollen).toBe(n - 1);
      expect(auf.oben[auf.m - 1]).toBe(false);
      expect(auf.seilstuecke).toBe(n);
    }
  }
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
