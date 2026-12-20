import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „1:35 min sind 135 s“: die Zeit wie eine Dezimalzahl lesen, Minuten mal 100
  "zeit-in-sekunden": (w) => Number(w["m"]) * 100 + Number(w["s"]),
  // „Zahlen abziehen, wie sie dastehen“: cm minus mm ohne Umrechnen
  "faden-rest-mm": (w) => Number(w["cm"]) - Number(w["mm"]),
  // „Die Zahl bleibt, nur die Einheit wechselt“ oder grob durch 100 teilen: g durch 100
  "g-in-kg": (w) => Number(w["g"]) / 100,
  // „Zahlen addieren, wie sie dastehen“: g plus kg
  "kaese-aepfel": (w) => Number(w["a"]) + Number(w["b"]),
};
export default naiv;
