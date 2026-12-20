import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Beträge einfach addieren“: alle drei gegebenen Kräfte zusammenzählen, ohne auf die Richtung zu achten
  "vierte-kraft": (w) => Number(w["a"]) + Number(w["b"]) + Number(w["c"]),
  // „Ohne Kraft bleibt es stehen“: der Eisstock legt keine Strecke zurück
  "eisstock-strecke": () => 0,
};
export default naiv;
