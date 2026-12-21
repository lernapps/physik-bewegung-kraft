import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv | Naiv[]> = {
  // „Endtempo durch Zeit“: wer nicht auf das Anfangstempo achtet
  "beschleunigung-berechnen": (w) => Number(w["v1"]) / Number(w["t"]),
  // „Tempo durch Zeit“ ohne km/h in m/s umzurechnen
  "beschleunigung-kmh": (w) => (Number(w["v1"]) - Number(w["v0"])) / Number(w["t"]),
  // „Strecke = Tempo am Ende mal Zeit“: g · t · t, ohne den Faktor ½
  "fallstrecke-berechnen": (w) => {
    const e = w["e"] as Record<string, number>;
    return e["g"]! * Number(w["t"]) * Number(w["t"]);
  },
  "aufprall-tempo": [
    // „Je höher, desto schneller“: g mal Höhe
    (w) => {
      const e = w["e"] as Record<string, number>;
      return e["g"]! * e["h"]!;
    },
    // „Strecke durch Zeit“: das mittlere Tempo statt des Tempos am Ende
    (w) => {
      const e = w["e"] as Record<string, number>;
      return Math.round((e["h"]! / e["t"]!) * 10) / 10;
    },
  ],
  // „Das Tempo in m/s ist die Weite“: als flöge der Ball genau 1 s
  "wurfweite-berechnen": (w) => Number(w["v"]),
};
export default naiv;
