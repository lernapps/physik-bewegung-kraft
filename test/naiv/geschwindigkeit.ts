import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Die größere Zahl ist die größere Geschwindigkeit“, ohne die Einheiten zu beachten
  "laeufer-vergleichen": (w) => (Number(w["vm"]) > Number(w["kmh"]) ? "A" : "B"),
  "laeufer-vergleichen-b": (w) => (Number(w["kmh"]) > Number(w["vm"]) ? "A" : "B"),
  // „Strecke mal Geschwindigkeit“, ohne die Formel zu kennen (Zeit = s mal v)
  "zeit-aus-s-und-v": (w) => Number(w["s"]) * Number(w["v"]),
  // „Strecke durch Zeit in der gegebenen Einheit“: km durch min, ohne auf Stunden umzurechnen
  "v-aus-km-und-min": (w) => Number(w["s"]) / Number(w["t"]),
  // „Strecke = Geschwindigkeit mal Zeit“ mit den Zahlen, wie sie dastehen (km/h mal s)
  "weg-aus-v-und-t": (w) => Number(w["v"]) * Number(w["t"]),
};
export default naiv;
