// Rechenkern von Kraftwandler und KraftwandlerAufgabe: Hebel, Rollen, Flaschenzug. Rein und ohne Zufall.
// Größen in SI-Einheiten: m, N, kg; Kraft mal Weg in N·m.
import { gewichtskraft } from "./Mechanik.ts";

/** Das Tempo, mit dem das Seil gezogen wird, in m/s. */
export const ZIEHTEMPO = 0.5;
/** Der größte Ausschlag von Wippe und Hebel in Grad. */
export const GRAD_MAX = 12;
/** Wie lange die Wippe schwingt, bis sie ruht, in s. */
export const SCHWING_DAUER = 4;

/** Die Gewichtskraft eines Kindes auf der Erde in N. */
export const kraftVon = (masse: number): number => gewichtskraft(masse, "erde");

/** Das Drehmoment: Kraft mal Hebelarm (bei der Wippe: Masse mal Platz). */
export const moment = (kraft: number, arm: number): number => kraft * arm;

/** Ob zwei Drehmomente im Gleichgewicht sind. */
export const gleich = (a: number, b: number): boolean =>
  Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

/**
 * Der Ausschlag in Grad nach der Seite mit dem größeren Drehmoment: rechts unten ist positiv. Im Gleichgewicht 0.
 * Sonst mindestens die Hälfte des größten Ausschlags, damit man „kippt“ sofort sieht.
 */
export function neigung(links: number, rechts: number): number {
  const m = Math.max(links, rechts);
  if (m <= 0 || gleich(links, rechts)) return 0;
  const d = (rechts - links) / m;
  return Math.sign(d) * GRAD_MAX * (0.5 + 0.5 * Math.abs(d));
}

/** Der Ausschlag t Sekunden nach dem Loslassen: eine gedämpfte Schwingung von `von` nach `nach`, danach Ruhe. */
export function schwingung(t: number, von: number, nach: number): number {
  if (t >= SCHWING_DAUER) return nach;
  return nach + (von - nach) * Math.exp(-t / 0.9) * Math.cos((2 * Math.PI * t) / 1.2);
}

/** Die Zugkraft am Flaschenzug mit n tragenden Seilen: Last durch Seile. */
export const zugkraft = (last: number, seile: number): number => last / seile;
/** Die Hubhöhe: Handweg durch Seile. */
export const hubhoehe = (zug: number, seile: number): number => zug / seile;
/** Die wenigsten tragenden Seile, bei denen die Zugkraft höchstens `maxZug` ist. */
export const seileFuer = (last: number, maxZug: number): number => Math.max(1, Math.ceil(last / maxZug - 1e-9));

/**
 * Wie das Seil läuft, wenn die Rollen oben (am Haken an der Decke) und unten (an der Last) sitzen. Das Seil läuft von
 * Strang 0 bis Strang n−1 zwischen den Blöcken; Verbindung j verbindet Strang j mit Strang j+1 über eine Rolle. Die
 * letzte Verbindung (j = n−1) ist die Rolle, über die das Zugseil nach unten zur Hand läuft. Das Seil ist bei gerader
 * Zahl oben, bei ungerader unten fest. Rollen insgesamt = n, tragende Seile = n.
 */
export interface Plan {
  n: number;
  /** Je Verbindung j: ob die Rolle im oberen Block sitzt. */
  oben: boolean[];
  /** Wo das feste Seilende hängt. */
  haken: "oben" | "unten";
  rollenOben: number;
  rollenUnten: number;
}

export function plan(n: number): Plan {
  const oben = Array.from({ length: n }, (_, j) => (j + n) % 2 === 1);
  const rollenOben = oben.filter(Boolean).length;
  return { n, oben, haken: n % 2 === 0 ? "oben" : "unten", rollenOben, rollenUnten: n - rollenOben };
}
