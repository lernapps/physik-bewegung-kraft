import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Die Striche zwischen zwei Zahlen zählen, so viele Stücke gibt es“ (Zaunpfahl): durch n statt n + 1 teilen
  "strich-wert": (w) => (Number(w["d"]) * 10) / Number(w["n"]),
  "waage-strich": (w) => (Number(w["d"]) * 1000) / Number(w["n"]),
  // „Zahlen addieren, wie sie dastehen“: g plus kg
  "kaese-aepfel": (w) => Number(w["a"]) + Number(w["b"]),
};
export default naiv;
