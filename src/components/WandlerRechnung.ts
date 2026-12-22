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
 * Wie ein Flaschenzug aufgebaut ist: Wohin läuft das freie Seilende zur Hand?
 * - `unten`: von einer oberen (festen) Rolle nach unten. Dieses Stück trägt nicht.
 * - `oben`: von einer unteren (losen) Rolle nach oben. Dieses Stück trägt mit.
 * - `umlenk`: von einer oberen Rolle über eine eigene Umlenkrolle an der Decke nach unten. Trägt nicht.
 */
export type Aufbau = "unten" | "oben" | "umlenk";

/**
 * Wie das Seil läuft. Zwischen den Blöcken hängen die Seilstücke 0 bis m−1; Rolle j verbindet Stück j mit Stück j+1,
 * Stück m ist das freie Ende zur Hand. Die letzte Rolle (j = m−1) sitzt oben (Aufbau unten, umlenk) oder unten (Aufbau
 * oben). Das feste Seilende hängt am anderen Block als die erste Rolle. Tragende Seile: alle Stücke am unteren Block.
 */
export interface Plan {
  n: number;
  m: number;
  aufbau: Aufbau;
  /** Je Rolle j: ob sie im oberen Block sitzt. */
  oben: boolean[];
  /** Wo das feste Seilende hängt. */
  haken: "oben" | "unten";
  rollenOben: number;
  rollenUnten: number;
  /** Alle Rollen, die man sieht, mit der Umlenkrolle. */
  rollen: number;
  /** Alle senkrechten Seilstücke, die man sieht, auch das freie Ende. */
  seilstuecke: number;
}

export function plan(n: number, aufbau: Aufbau = "unten"): Plan {
  const m = aufbau === "oben" ? Math.max(1, n - 1) : n;
  const oben = Array.from({ length: m }, (_, j) => ((j + m) % 2 === 1) === (aufbau !== "oben"));
  const rollenOben = oben.filter(Boolean).length;
  return {
    n,
    m,
    aufbau,
    oben,
    haken: oben[0] ? "unten" : "oben",
    rollenOben,
    rollenUnten: m - rollenOben,
    rollen: m + (aufbau === "umlenk" ? 1 : 0),
    seilstuecke: m + 1,
  };
}
