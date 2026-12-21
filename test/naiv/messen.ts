import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv | Naiv[]> = {
  "strich-wert": [
    // „Striche zählen, so viele Stücke gibt es“ (Zaunpfahl): durch n statt n + 1 teilen
    (w) => {
      const p = w["p"] as Record<string, number>;
      return Number(w["Z"]) + (Number(w["k"]) * Number(p["d"])) / Number(p["n"]);
    },
    // „Ein Strich ist ein Zentimeter“
    (w) => Number(w["Z"]) + Number(w["k"]),
  ],
  "waage-strich": (w) => (Number(w["d"]) * 1000) / Number(w["n"]),
  // „Zahlen addieren, wie sie dastehen“: g plus kg
  "kaese-aepfel": (w) => Number(w["a"]) + Number(w["b"]),
};
export default naiv;
