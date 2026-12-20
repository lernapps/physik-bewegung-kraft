// Beispiel für den Aufbau einer Datei je Kapitel: `test/naiv/<kapitel>.ts`, Standardexport = Zuordnung Block-ID → Löser.
// Die Datei beginnt mit `_`, damit der Test sie überspringt.
import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Weiter gekommen heißt schneller“, ohne auf die Zeit zu achten
  "block-id": (w) => (Number(w["sA"]) > Number(w["sB"]) ? "A" : "B"),
};
export default naiv;
