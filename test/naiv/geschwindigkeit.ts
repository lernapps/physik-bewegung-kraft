import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv | Naiv[]> = {
  "laeufer-vergleichen": [
    // „Zahlen abziehen, wie sie dastehen“: km/h minus m/s
    (w) => {
      const e = w["e"] as Record<string, number>;
      return Math.round((e["kmh"]! - e["vm"]!) * 10) / 10;
    },
    // „Umrechnen falsch herum“: km/h mal 3,6 und dann mit den m/s vergleichen
    (w) => {
      const e = w["e"] as Record<string, number>;
      return Math.round(Math.abs(e["kmh"]! * 3.6 - e["vm"]!) * 10) / 10;
    },
  ],
  // „km geteilt durch km/h“ mit den Zahlen, wie sie dastehen (ergibt h, nicht s)
  "zeit-im-tunnel": (w) => Number(w["s"]) / Number(w["v"]),
  // „Strecke durch Zeit in der gegebenen Einheit“: km durch min, ohne auf Stunden umzurechnen
  "v-aus-km-und-min": (w) => Number(w["s"]) / Number(w["t"]),
  // „Strecke = Geschwindigkeit mal Zeit“ mit den Zahlen, wie sie dastehen (km/h mal s)
  "weg-aus-v-und-t": (w) => Number(w["v"]) * Number(w["t"]),
};
export default naiv;
