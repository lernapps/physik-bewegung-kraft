import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Die größere Zahl ist die größere Geschwindigkeit“, ohne die Einheiten zu beachten: der Läufer mit der Zahl in km/h
  "laeufer-vergleichen": (w) => (w["e"] as { kmhLaeufer: string }).kmhLaeufer,
  // „km geteilt durch km/h“ mit den Zahlen, wie sie dastehen (ergibt h, nicht s)
  "zeit-im-tunnel": (w) => Number(w["s"]) / Number(w["v"]),
  // „Strecke durch Zeit in der gegebenen Einheit“: km durch min, ohne auf Stunden umzurechnen
  "v-aus-km-und-min": (w) => Number(w["s"]) / Number(w["t"]),
  // „Strecke = Geschwindigkeit mal Zeit“ mit den Zahlen, wie sie dastehen (km/h mal s)
  "weg-aus-v-und-t": (w) => Number(w["v"]) * Number(w["t"]),
};
export default naiv;
