import type { Naiv } from "./typ.ts";

const n = (w: Record<string, unknown>, k: string): number => Number(w[k]);

const naiv: Record<string, Naiv[]> = {
  "feder-laenge": [
    // „Die Länge der Feder wächst im Verhältnis der Kraft“: die Länge ohne Zug wird mitvergrößert
    (w) => (n(w, "L1") * n(w, "F2")) / n(w, "F1"),
    // „Ein Newton mehr, ein Zentimeter mehr“: die Differenz der Kräfte als Zentimeter dazuzählen
    (w) => n(w, "L1") + n(w, "F2") - n(w, "F1"),
  ],
  "kraft-aus-pfeil": [
    // „Zahl der Zentimeter gleich Zahl der Newton“: der Maßstab bleibt unbeachtet
    (w) => n(w, "L"),
    // „Ein Zentimeter ist die Zahl am Maßstab“: Länge mal Newton, die Zentimeter im Maßstab übersehen
    (w) => n(w, "L") * n(w, "N"),
  ],
};
export default naiv;
