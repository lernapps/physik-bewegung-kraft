import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Die Länge der Feder wächst im Verhältnis der Kraft“: die Länge ohne Zug wird mitvergrößert
  "feder-laenge": (w) => (Number(w["L1"]) * Number(w["F2"])) / Number(w["F1"]),
  // „Zahl der Zentimeter gleich Zahl der Newton“: der Maßstab bleibt unbeachtet
  "kraft-aus-pfeil": (w) => Number(w["L"]),
};
export default naiv;
