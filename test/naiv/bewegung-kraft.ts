import type { Naiv } from "./typ.ts";

const n = (w: Record<string, unknown>, k: string): number => Number(w[k]);

const naiv: Record<string, Naiv[]> = {
  "vierte-kraft": [
    // „Beträge einfach addieren“: alle Pfeile zusammenzählen und mit dem Maßstab umrechnen, ohne auf die Richtung zu achten
    (w) => (n(w, "a") + n(w, "b") + n(w, "c")) * n(w, "M"),
    // „Ein Kästchen ist ein Newton“: den Unterschied der Kästchen ohne Maßstab angeben
    (w) => Math.abs(n(w, "a") + n(w, "b") - n(w, "c")),
  ],
};
export default naiv;
