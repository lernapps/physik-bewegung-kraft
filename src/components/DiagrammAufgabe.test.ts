import { createSSRApp } from "vue";
import { renderToString } from "vue/server-renderer";
import { expect, test } from "vite-plus/test";
import { gesamtDauer, ortBei, teile } from "./Diagramm.ts";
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
  teileVon,
  wrong,
} from "./DiagrammAufgabe.ts";
import type { Art } from "./DiagrammAufgabe.ts";

const ARTEN: Art[] = ["weg-ablesen", "tempo-ablesen", "zuordnen", "geschichte", "beschleunigung-ablesen"];
const seeds = Array.from({ length: 67 }, (_, i) => i + 1);
const props = (art: Art) => ({ art, frage: "Frage?" });

for (const art of ARTEN) {
  test(`${art}: die Lösung besteht, die falsche Antwort fällt durch, jede Aufgabe steht fest`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(generate(seed, props(art))).toEqual(task);
      expect(check(task, solution(task))).toBe(true);
      expect(check(task, wrong(task))).toBe(false);
      expect(check(task, Number.NaN)).toBe(false);
    }
  });

  test(`${art}: der naive Löser liegt auf den meisten Aufgaben falsch`, () => {
    const falsch = seeds.filter((seed) => {
      const task = generate(seed, props(art));
      return !check(task, naiv(task));
    }).length;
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
      for (const antwort of [wrong(task), naiv(task)]) {
        if (check(task, antwort)) continue;
        const grund = reason(task, antwort, props(art));
        expect(grund).toBeTruthy();
        const loes = String(solution(task)).replace(".", ",");
        expect(grund).not.toMatch(new RegExp(`(^|[^\\p{L}\\d])${loes}([^\\p{L}\\d]|$)`, "u"));
        expect(grund).not.toMatch(/\d/);
      }
      for (const platz of template(props(art), "de").match(/\{(\w+)\}/g) ?? [])
        expect(params(task, props(art), "de")).toHaveProperty(platz.slice(1, -1));
      const m = mistakes(task, props(art));
      expect(m).toHaveLength(about.mistakes.length);
      for (const answer of m) if (answer !== undefined) expect(check(task, answer)).toBe(false);
      expect(m.filter((x) => x !== undefined).length).toBeLessThanOrEqual(1);
      const d = describe(task, props(art), "de");
      expect(d.task).toContain("Frage?");
      expect(d.solution).not.toBe("");
      expect(show(solution(task), task)).not.toBe("");
    }
  });

  test(`${art}: Zahlen stehen im Diagramm, nicht in der Frage`, () => {
    for (const seed of seeds) {
      const task = generate(seed, props(art));
      expect(task.zeigen).toContain("raster");
      // nach „Prüfen“ kommt hinzu, was die Lösung zeigt; vorher nicht
      expect(task.zeigen).not.toContain("werte");
      expect(task.zeigen).not.toContain("steigung");
      expect(task.haupt.name).not.toMatch(/\d/);
    }
  });
}

test("weg-ablesen: zwei markierte Zeiten, beide Orte auf dem Raster, gefragt ist die Strecke dazwischen", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("weg-ablesen"));
    const ts = teileVon(task.haupt);
    const t1 = task.haupt.marke as number;
    const t2 = task.haupt.marke2 as number;
    expect(Number.isInteger(t1) && Number.isInteger(t2)).toBe(true);
    expect(t2 - t1).toBeGreaterThanOrEqual(2);
    expect(ortBei(ts, t1)).toBeGreaterThan(0);
    expect(solution(task)).toBe(ortBei(ts, t2) - ortBei(ts, t1));
  }
});

test("weg-ablesen: die Antwort zählt innerhalb eines halben Meters", () => {
  const task = generate(3, props("weg-ablesen"));
  const s = solution(task) as number;
  expect(check(task, s + 0.4)).toBe(true);
  expect(check(task, s + 1)).toBe(false);
  expect(reason(task, naiv(task), props("weg-ablesen"))).toContain("Ort");
});

test("tempo-ablesen: die Lösung ist die Steigung des markierten Abschnitts, auch bei Stillstand", () => {
  const stand = seeds.filter((s) => solution(generate(s, props("tempo-ablesen"))) === 0);
  expect(stand.length).toBeGreaterThan(0);
  for (const seed of seeds) {
    const task = generate(seed, props("tempo-ablesen"));
    const ts = teileVon(task.haupt);
    const p = ts[task.haupt.abschnitt as number]!;
    expect(solution(task)).toBe(p.v0);
    // der Abschnitt beginnt nicht bei 0 s und 0 m
    expect(p.t0).toBeGreaterThan(0);
    expect(p.s0).toBeGreaterThan(0);
    expect(task.nach).toContain("steigung");
  }
});

test("zuordnen: vier verschiedene Diagramme, alle vier Buchstaben kommen als Lösung vor, die Form-Wahl ist falsch", () => {
  const lösungen = new Set(seeds.map((s) => solution(generate(s, props("zuordnen")))));
  expect(lösungen).toEqual(new Set(["A", "B", "C", "D"]));
  for (const seed of seeds) {
    const task = generate(seed, props("zuordnen"));
    expect(task.optionen).toHaveLength(4);
    const texte = task.optionen.map((o) => JSON.stringify(o.bild?.abschnitte));
    expect(new Set(texte).size).toBe(4);
    // die richtige Option folgt der Steigung des Weg-Zeit-Diagramms in jedem Abschnitt
    const richtig = task.optionen.find((o) => o.wert === solution(task));
    const ts = teileVon(task.haupt);
    expect(richtig?.bild?.abschnitte.map((x) => x.v)).toEqual(ts.map((p) => p.v0));
    expect(naiv(task)).not.toBe(solution(task));
  }
});

test("geschichte: mindestens sechs verschiedene Diagramme, vier verschiedene Aussagen, eine davon liest die Linie als Bild", () => {
  const diagramme = new Set(seeds.map((s) => JSON.stringify(generate(s, props("geschichte")).haupt.abschnitte)));
  expect(diagramme.size).toBeGreaterThanOrEqual(6);
  const gelöst = new Set<string>();
  for (const seed of seeds) {
    const task = generate(seed, props("geschichte"));
    expect(task.optionen).toHaveLength(4);
    expect(new Set(task.optionen.map((o) => o.text)).size).toBe(4);
    expect(task.optionen.map((o) => o.wert)).toEqual(["A", "B", "C", "D"]);
    gelöst.add(task.fall);
    expect(naiv(task)).not.toBe(solution(task));
  }
  // jede Art von Aussage kommt als richtige vor
  for (const fall of ["steht-mitte", "steht-ende", "steht-anfang", "gleich", "schneller-spaeter", "langsamer-spaeter"])
    expect([...gelöst]).toContain(fall);
  expect([...gelöst]).toContain("wird-schneller");
});

test("beschleunigung-ablesen: Anfangsgeschwindigkeit ist nicht null, die Lösung ist die Steigung", () => {
  for (const seed of seeds) {
    const task = generate(seed, props("beschleunigung-ablesen"));
    const b = task.haupt.beschleunigung!;
    expect(b.v0).toBeGreaterThan(0);
    expect(solution(task)).toBe(b.a);
    expect(Math.abs((naiv(task) as number) - b.a)).toBeGreaterThanOrEqual(0.39);
    const ts = teile(task.haupt.abschnitte, b);
    expect(gesamtDauer(ts)).toBe(b.dauer);
  }
  const task = generate(2, props("beschleunigung-ablesen"));
  expect(check(task, (solution(task) as number) + 0.05)).toBe(true);
  expect(check(task, (solution(task) as number) + 0.3)).toBe(false);
});

const datei = "./DiagrammAufgabe" + ".vue";
test("die Aufgabe rendert auf dem Server mit dem Diagramm und der Eingabe", async () => {
  const { default: Aufgabe } = await import(/* @vite-ignore */ datei);
  const zahlHtml = await renderToString(
    createSSRApp(Aufgabe, { art: "weg-ablesen", frage: "Wo ist das Fahrzeug?", seed: 1, checked: false }),
  );
  expect(zahlHtml).toContain("<svg");
  expect(zahlHtml).toContain("Deine Antwort in m");
  expect(zahlHtml).not.toContain("Bahn (gerade)");
  const wahlHtml = await renderToString(
    createSSRApp(Aufgabe, { art: "zuordnen", frage: "Welches?", seed: 1, checked: false }),
  );
  expect(wahlHtml.match(/type="radio"/g)).toHaveLength(4);
  expect(wahlHtml).toContain("Diagramm A");
  expect(wahlHtml).not.toContain("Los");
});
