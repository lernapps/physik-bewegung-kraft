import type { Naiv } from "./typ.ts";

type Rec = Record<string, number | string>;
const e = (w: Record<string, unknown>): Rec => w["e"] as Rec;
const n = (r: Rec, k: string): number => Number(r[k]);

const naiv: Record<string, Naiv[]> = {
  "gewichtskraft-ort": [
    // „Zahl mal Ortsfaktor“: die Zahl der Angabe mit dem Ortsfaktor des Ortes malnehmen, ohne Einheit und Messgerät zu beachten
    (w) => Math.round(n(e(w), "zahl") * n(e(w), "g") * 100) / 100,
    // „Gewicht gleich Masse“: eine Federwaage oder Waage zeigt die Masse, die Zahl in kg mal 10 ist die Gewichtskraft
    (w) => {
      const r = e(w);
      return r["art"] === "gramm" ? n(r, "zahl") / 100 : r["art"] === "erde" ? n(r, "zahl") : n(r, "zahl") * n(r, "g");
    },
  ],
  "masse-aus-kraft": [
    // „Die Anzeige ist die Masse“: Federwaage und Kraftmesser zeigen die Masse direkt
    (w) => n(e(w), "anzeige"),
    // „Ein kg sind 10 N“: die Anzeige durch 10 teilen, auch auf Mond und Mars
    (w) => Math.round((n(e(w), "anzeige") / 10) * 100) / 100,
  ],
  "ortsfaktor-bestimmen": [
    // „Kraft durch Masse“, die Masse aber in g eingesetzt: ohne die Umrechnung in kg
    (w) => Number(w["F"]) / Number(w["m"]),
    // „1 kg sind 100 g“: falsch umgerechnet
    (w) => (Number(w["F"]) * 100) / Number(w["m"]),
  ],
};
export default naiv;
