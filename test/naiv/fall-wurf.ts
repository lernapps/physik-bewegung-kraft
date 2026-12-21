import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv | Naiv[]> = {
  "beschleunigung-berechnen": [
    // „Endtempo durch Zeit“: wer nicht auf das Anfangstempo und den Anfang der Uhr achtet
    (w) => Number(w["v1"]) / Number(w["t1"]),
    // „Änderung durch die Uhrzeit am Ende“: Δv : t statt Δv : Δt
    (w) => (Number(w["v1"]) - Number(w["v0"])) / Number(w["t1"]),
  ],
  "beschleunigung-kmh": [
    // „Tempo durch Zeit“ ohne km/h in m/s umzurechnen
    (w) => (Number(w["v1"]) - Number(w["v0"])) / Number(w["t"]),
    // „Endtempo durch Zeit“, richtig in m/s umgerechnet
    (w) => Number(w["v1"]) / 3.6 / Number(w["t"]),
  ],
  "fallstrecke-berechnen": [
    // „Strecke = Tempo am Ende mal Zeit“: g · t · t, ohne den Faktor ½
    (w) => {
      const e = w["e"] as Record<string, number>;
      return e["g"]! * Number(w["t"]) * Number(w["t"]);
    },
    // „Strecke = Beschleunigung mal Zeit“ (Dreisatz)
    (w) => (w["e"] as Record<string, number>)["g"]! * Number(w["t"]),
  ],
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
  "wurfweite-berechnen": [
    // „Das Tempo in m/s ist die Weite“: als flöge der Ball genau 1 s
    (w) => Number(w["v"]),
    // „t² = 2h : g“ und die Wurzel vergessen
    (w) => {
      const e = w["e"] as Record<string, number>;
      return Math.round(((Number(w["v"]) * 2 * e["h"]!) / e["g"]!) * 100) / 100;
    },
  ],
};
export default naiv;
