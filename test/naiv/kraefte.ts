import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Mehr Kraft heißt ein Stück mehr Dehnung“: den Unterschied der Newton zur Dehnung dazuzählen
  "feder-dehnung": (w) => Number(w["d1"]) + Number(w["F2"]) - Number(w["F1"]),
  // „Zahl der Newton gleich Länge des Pfeils“: der Maßstab bleibt unbeachtet
  "pfeillaenge-berechnen": (w) => Number(w["F"]),
  // „Die Reibung ist so groß wie die Gewichtskraft“: der Boden bleibt unbeachtet
  "reibungskraft-berechnen": (w) => Number(w["m"]) * 10,
};
export default naiv;
