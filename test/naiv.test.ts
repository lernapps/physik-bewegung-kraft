// Naiver Löser je generated-Block: rechnet nach Alltagsregeln, ohne die Seite zu kennen. Auf den meisten Aufgaben
// muss er falsch liegen, sonst ist der Bereich der Werte zu leicht (Regel exercise-needs-the-page).
// Jeder generated-Block der App braucht hier einen Eintrag; ein Block ohne Eintrag lässt den Test fehlschlagen.
import { parse } from "yaml";
import { expect, test } from "vite-plus/test";
import { generate } from "../node_modules/@lernapps/app-templates/runtime/explainer/generated/values.ts";
import { Fraction } from "../node_modules/@lernapps/app-templates/runtime/explainer/fraction.ts";

import type { Naiv, Wert } from "./naiv/typ.ts";

// Der naive Löser je Block steht in `test/naiv/<kapitel>.ts` (Standardexport: Block-ID → Löser; Dateien mit `_` am
// Anfang zählen nicht). Die Alltagsregel, die er anwendet, steht als Kommentar daneben.
// @ts-expect-error -- vp check kennt import.meta.glob nicht; Vite ersetzt den Aufruf beim Testlauf
const dateien = import.meta.glob(["./naiv/*.ts", "!./naiv/_*.ts", "!./naiv/typ.ts"], {
  eager: true,
  import: "default",
}) as Record<string, Record<string, Naiv | Naiv[]>>;
// Ein Block kann mehrere naive Löser haben (Alltagsregel, Dreisatz …); jeder muss für sich meistens falsch liegen.
const NAIV: Record<string, Naiv | Naiv[]> = Object.assign({}, ...Object.values(dateien));

const SCHWELLE = 0.7;
const SEEDS = Array.from({ length: 67 }, (_, i) => i + 1);

// @ts-expect-error -- vp check kennt import.meta.glob nicht; Vite ersetzt den Aufruf beim Testlauf
const yamlDateien = import.meta.glob("../src/**/*.yaml", { query: "?raw", import: "default", eager: true }) as Record<
  string,
  string
>;

function einfach(w: unknown): Wert {
  if (w instanceof Fraction) return w.toNumber();
  if (Array.isArray(w)) return w.map(einfach);
  if (w !== null && typeof w === "object")
    return Object.fromEntries(Object.entries(w).map(([k, x]) => [k, einfach(x)]));
  return w as Wert;
}
function bloecke(knoten: unknown, into: Record<string, unknown>[] = []): Record<string, unknown>[] {
  if (Array.isArray(knoten)) knoten.forEach((k) => bloecke(k, into));
  else if (knoten !== null && typeof knoten === "object") {
    const o = knoten as Record<string, unknown>;
    if (o.type === "generated") into.push(o);
    Object.values(o).forEach((k) => bloecke(k, into));
  }
  return into;
}

const daten: Record<string, Record<string, unknown>[]> = {};
const seiten: unknown[] = [];
for (const [pfad, text] of Object.entries(yamlDateien)) {
  if (pfad.includes("/src/data/")) daten[pfad.replace(/^.*\//, "").replace(".yaml", "")] = parse(text);
  else seiten.push(parse(text));
}
const alle = bloecke(seiten);

test("jeder generated-Block hat einen naiven Löser", () => {
  expect(alle.map((b) => b.id as string).filter((id) => !(id in NAIV))).toEqual([]);
});

for (const block of alle) {
  const eintrag = NAIV[block.id as string];
  if (eintrag === undefined) continue;
  const loeser = Array.isArray(eintrag) ? eintrag : [eintrag];
  loeser.forEach((naiv, nr) => {
    test(`naiver Löser ${nr + 1} liegt bei ${String(block.id)} meistens falsch`, () => {
      let falsch = 0;
      for (const seed of SEEDS) {
        const task = generate(
          block as unknown as Parameters<typeof generate>[0],
          seed,
          daten as unknown as Parameters<typeof generate>[2],
        );
        const richtig = einfach(task.answer);
        const werte = einfach(task.values) as Record<string, Wert>;
        if (naiv(werte) !== richtig) falsch++;
      }
      expect(falsch / SEEDS.length).toBeGreaterThanOrEqual(SCHWELLE);
    });
  });
}

// Zusatztest je Block: Keine feste Antwort und nicht „die größte Zahl der Aufgabe“ trifft bei mehr als 30 % der Seeds.
const zahlen = (w: Wert): number[] =>
  typeof w === "number"
    ? [w]
    : Array.isArray(w)
      ? w.flatMap(zahlen)
      : typeof w === "object"
        ? Object.values(w).flatMap(zahlen)
        : [];
for (const block of alle) {
  test(`${String(block.id)}: keine feste Antwort und nicht die größte Zahl bei mehr als 30 %`, () => {
    const antworten = new Map<string, number>();
    let groesste = 0;
    for (const seed of SEEDS) {
      const task = generate(
        block as unknown as Parameters<typeof generate>[0],
        seed,
        daten as unknown as Parameters<typeof generate>[2],
      );
      const richtig = einfach(task.answer);
      const key = JSON.stringify(richtig);
      antworten.set(key, (antworten.get(key) ?? 0) + 1);
      const z = zahlen(einfach(task.values));
      if (z.length > 0 && Math.max(...z) === richtig) groesste++;
    }
    expect(Math.max(...antworten.values()) / SEEDS.length).toBeLessThanOrEqual(0.3);
    expect(groesste / SEEDS.length).toBeLessThanOrEqual(0.3);
  });
}
