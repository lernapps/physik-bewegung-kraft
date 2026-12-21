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
  "waage-strich": [
    // Zaunpfahl: Abstand der Zahlen durch die Zahl der Striche
    (w) => {
      const p = w["p"] as Record<string, number>;
      return (Number(w["z"]) * Number(p["d"]) + (Number(w["k"]) * Number(p["d"])) / Number(p["n"])) * 1000;
    },
    // „Ein Strich ist 100 g“: die übliche Küchenwaage im Kopf
    (w) => {
      const p = w["p"] as Record<string, number>;
      return (Number(w["z"]) * Number(p["d"]) + Number(w["k"]) * 0.1) * 1000;
    },
  ],
  "kaese-aepfel": [
    // „Zahlen addieren, wie sie dastehen“: g plus kg
    (w) => Number(w["a"]) + Number(w["b"]),
    // „1 kg sind 100 g“
    (w) => Number(w["a"]) / 100 + Number(w["b"]),
  ],
};
export default naiv;
