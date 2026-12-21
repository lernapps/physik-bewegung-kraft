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
  "zeit-im-tunnel": [
    // „Tunnel durch Geschwindigkeit“, die Zuglänge vergessen (richtig umgerechnet)
    (w) => (w["e"] as Record<string, number>)["ohne"]!,
    // „Die Zahlen, wie sie dastehen“: m durch km/h
    (w) => {
      const e = w["e"] as Record<string, number>;
      return Math.round((e["tunnel"]! / e["v"]!) * 10) / 10;
    },
  ],
  "v-aus-km-und-min": [
    // „Das Mittel der beiden Geschwindigkeiten“
    (w) => ((Number(w["s1"]) * 60) / Number(w["t1"]) + (Number(w["s2"]) * 60) / Number(w["t2"])) / 2,
    // „Strecke durch Zeit in der gegebenen Einheit“: km durch min
    (w) => (Number(w["s1"]) + Number(w["s2"])) / (Number(w["t1"]) + Number(w["t2"])),
  ],
  "weg-aus-v-und-t": [
    // „Geschwindigkeit mal Zeit“ mit den Zahlen, wie sie dastehen
    (w) => {
      const e = w["e"] as Record<string, number>;
      return e["v"]! * e["t"]!;
    },
    // „Immer km/h durch 3,6, dann mal die Zeit“ (wie im Beispiel mit Sekunden), ohne auf die Einheiten zu schauen
    (w) => {
      const e = w["e"] as Record<string, number>;
      return Math.round((e["v"]! / 3.6) * e["t"]!);
    },
  ],
};
export default naiv;
