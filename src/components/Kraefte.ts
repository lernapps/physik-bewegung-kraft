// Gemeinsamer Code von Kraefteplan.vue und KraefteAufgabe.vue: Maßstab und Pfeile, Tauziehen, Kräfteparallelogramm,
// Feder, Reibung und die Echtzeit-Uhr. Alle Größen in SI-Einheiten (N, kg, m, s). Die Rechnung mit Zeitschritten
// (Reibung, Bewegung) bleibt in Mechanik.ts.
import { REIBUNGSZAHL, gewichtskraft } from "./Mechanik.ts";
import type { Boden, Ort } from "./Mechanik.ts";

/** Die Länge einer Maßstabs-Einheit (eines Kästchens) in Pixeln der Zeichnung. */
export const EINHEIT = 20;

/** Die Länge eines Pfeils in Pixeln: Kraft geteilt durch den Maßstab (N je Einheit), mal Pixel je Einheit. */
export const laenge = (kraft: number, massstab: number, einheit = EINHEIT): number => (kraft / massstab) * einheit;

const rund = (n: number): number => Math.round(n * 100) / 100;

/** Der Pfad eines Pfeils von (x, y) um (dx, dy): Schaft und Spitze in einem Zug. Ein Pfeil der Länge 0 hat keinen Pfad. */
export function pfeilPfad(x: number, y: number, dx: number, dy: number, kopf = 7): string {
  const l = Math.hypot(dx, dy);
  if (l < 0.5) return "";
  const ux = dx / l;
  const uy = dy / l;
  const k = Math.min(kopf, l * 0.7);
  const x2 = x + dx;
  const y2 = y + dy;
  const a = `${rund(x2 - k * ux + k * 0.5 * uy)} ${rund(y2 - k * uy - k * 0.5 * ux)}`;
  const b = `${rund(x2 - k * ux - k * 0.5 * uy)} ${rund(y2 - k * uy + k * 0.5 * ux)}`;
  return `M${rund(x)} ${rund(y)} L${rund(x2)} ${rund(y2)} M${a} L${rund(x2)} ${rund(y2)} L${b}`;
}

/** Eine Feder als Linienzug von (x, y) nach rechts, `laenge` Pixel lang, mit `windungen` Zacken. */
export function federPfad(x: number, y: number, laenge: number, windungen = 8, hub = 7): string {
  const ende = 8;
  const schritt = (laenge - 2 * ende) / windungen;
  let d = `M${rund(x)} ${rund(y)} L${rund(x + ende)} ${rund(y)}`;
  for (let i = 0; i < windungen; i++) {
    const links = x + ende + i * schritt;
    d += ` L${rund(links + schritt / 4)} ${rund(y - hub)} L${rund(links + (3 * schritt) / 4)} ${rund(y + hub)} L${rund(links + schritt)} ${rund(y)}`;
  }
  return `${d} L${rund(x + laenge)} ${rund(y)}`;
}

/** Eine Kraft mit Einheit, auf eine Nachkommastelle, mit Dezimalkomma. */
export const newton = (kraft: number): string => `${String(Math.round(kraft * 10) / 10).replace(".", ",")} N`;

// ---------------------------------------------------------------------------------------------------------------
// Tauziehen: A zieht nach links, B nach rechts. Rechts ist positiv.

/** Die Dauer des Laufs in s: kurz, aber in Echtzeit. */
export const TAUZIEH_DAUER = 3;

/** Die Gesamtkraft auf das Seil in N (rechts positiv) und die Beschleunigung in m/s². */
export function tauziehen(kraftA: number, kraftB: number, masse: number): { ergebnis: number; a: number } {
  const ergebnis = kraftB - kraftA;
  return { ergebnis, a: ergebnis / masse };
}

/** Der Weg der Seilmitte nach t s aus der Ruhe in m (nach rechts positiv). */
export const weg = (a: number, t: number): number => 0.5 * a * t * t;

// ---------------------------------------------------------------------------------------------------------------
// Kräfteparallelogramm: F1 zeigt nach rechts, F2 liegt um `winkel` Grad darüber.

export interface Summe {
  /** Die Teile der Gesamtkraft in N: x nach rechts, y nach oben. */
  x: number;
  y: number;
  betrag: number;
  /** Die Richtung in Grad über der Waagerechten. */
  richtung: number;
}

export function summe(f1: number, f2: number, winkel: number): Summe {
  const w = (winkel * Math.PI) / 180;
  const x = f1 + f2 * Math.cos(w);
  const y = f2 * Math.sin(w);
  // bei 90° und 180° ist der Wert auf 1e-9 genau 0; so bleibt die Anzeige glatt
  const sauber = (n: number) => (Math.abs(n) < 1e-9 ? 0 : n);
  return { x: sauber(x), y: sauber(y), betrag: sauber(Math.hypot(x, y)), richtung: (Math.atan2(y, x) * 180) / Math.PI };
}

// ---------------------------------------------------------------------------------------------------------------
// Feder: Dehnung proportional zur Kraft

/** Die Federhärte in N je cm. */
export const FEDER_N_JE_CM = 2;
export const dehnung = (kraft: number): number => kraft / FEDER_N_JE_CM;

// ---------------------------------------------------------------------------------------------------------------
// Reibung auf ebenem Boden

export interface Kraefte {
  gewicht: number;
  normal: number;
  /** Die größte Reibungskraft in N: Reibungszahl mal Gewichtskraft. */
  reibung: number;
}

export function bodenKraefte(masse: number, boden: Boden, ort: Ort = "erde"): Kraefte {
  const gewicht = gewichtskraft(masse, ort);
  return { gewicht, normal: gewicht, reibung: REIBUNGSZAHL[boden] * gewicht };
}

// ---------------------------------------------------------------------------------------------------------------
// Echtzeit

/**
 * Eine Uhr in Echtzeit: ruft `bei` alle 16 ms mit der Zeit seit dem Start in ms auf, nie schneller als die Wirklichkeit,
 * und hört nach `dauerMs` auf. Gibt die Funktion zurück, die sie anhält.
 */
export function startUhr(dauerMs: number, bei: (ms: number) => void): () => void {
  const start = performance.now();
  bei(0);
  if (dauerMs <= 0) return () => {};
  const id = setInterval(() => {
    const ms = performance.now() - start;
    bei(Math.min(ms, dauerMs));
    if (ms >= dauerMs) clearInterval(id);
  }, 16);
  return () => clearInterval(id);
}
