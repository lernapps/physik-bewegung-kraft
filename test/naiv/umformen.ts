import type { Naiv } from "./typ.ts";

const n = (w: Record<string, unknown>, k: string): number => Number(w[k]);

const naiv: Record<string, Naiv[]> = {
  "brecheisen-kraft": [
    // „Die Hand ist am Ende“ (Dreisatz mit Länge minus Lastarm): der Kraftarm reicht bis zum Ende
    (w) => (n(w, "L") * n(w, "la")) / (n(w, "g") * 100 - n(w, "la")),
    // „Die ganze Länge ist der Kraftarm“
    (w) => (n(w, "L") * n(w, "la")) / (n(w, "g") * 100),
    // Längen nicht in dieselbe Einheit: die Länge in m mit den cm verrechnet
    (w) => (n(w, "L") * n(w, "la")) / (n(w, "g") - n(w, "la") - n(w, "d")),
  ],
  "seilweg-berechnen": [
    // „Die Kiste steigt so weit, wie ich ziehe“: Seilweg gleich Hubhöhe (in m)
    (w) => n(w, "h") / 100,
    // Dreisatz mit der Masse in kg statt der Last in N
    (w) => (n(w, "m") * n(w, "h")) / (n(w, "F") * 100),
    // Dreisatz richtig, aber die Hubhöhe in cm gelassen
    (w) => (n(w, "m") * 10 * n(w, "h")) / n(w, "F"),
  ],
  "hebel-weg": [
    // „Beide Enden des Hebels bewegen sich gleich weit“
    (w) => n(w, "s"),
    // Verhältnis der Arme mit der Hand am Ende
    (w) => (n(w, "s") * (n(w, "g") - n(w, "la"))) / n(w, "la"),
    // Verhältnis falsch herum
    (w) => (n(w, "s") * n(w, "la")) / (n(w, "g") - n(w, "la") - n(w, "d")),
  ],
};
export default naiv;
