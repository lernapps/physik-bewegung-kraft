import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Gewicht gleich Masse“: die Zahl der kg als Zahl der N, ohne den Ortsfaktor
  "gewichtskraft-ort": (w) => Number(w["m"]),
  // „Ein kg sind 10 N“: die Kraft durch 10 teilen, auch auf Mond und Mars
  "masse-aus-kraft": (w) => Number((w["e"] as Record<string, number>)["kraft"]) / 10,
  // „Kraft durch Masse“, die Masse aber in g eingesetzt: ohne die Umrechnung in kg
  "ortsfaktor-bestimmen": (w) => Number(w["F"]) / Number(w["m"]),
};
export default naiv;
