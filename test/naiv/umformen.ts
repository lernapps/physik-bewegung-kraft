import type { Naiv } from "./typ.ts";

const naiv: Record<string, Naiv> = {
  // „Die ganze Länge des Brecheisens ist der Kraftarm“: Last mal Lastarm durch die Gesamtlänge
  "brecheisen-kraft": (w) => (Number(w["L"]) * Number(w["la"])) / Number(w["g"]),
  // „Eine Rolle halbiert die Kraft“: die Last (Masse mal 10 N/kg) durch 2, egal wie viele Seile tragen
  "zugkraft-aus-seilen": (w) => (Number(w["m"]) * 10) / 2,
  // „Die Kiste steigt so weit, wie ich ziehe“: Seilweg gleich Hubhöhe
  "seilweg-berechnen": (w) => Number(w["h"]),
  // „Beide Enden des Hebels bewegen sich gleich weit“: der Weg der Hand gleich dem Weg der Last
  "hebel-weg": (w) => Number(w["s"]),
};
export default naiv;
