// Gemeinsamer Code von Messgeraet.vue und MessgeraetAufgabe.ts: Skalen, Zifferblatt, Zeittext, Gewichtsstücke und
// der Lauf an der Lichtschranke. Rein, ohne Zufall und ohne Browser.
import { zahl } from "./Mechanik.ts";

export type Geraet = "massband" | "stoppuhr" | "waage" | "kraftmesser" | "lichtschranke";

/** Auf `n` Stellen gerundet, damit 3 · 0,1 genau 0,3 ist. */
export const rund = (x: number, n = 6): number => Math.round(x * 10 ** n) / 10 ** n + 0;

/** Eine Zahl mit Dezimalkomma und genau `stellen` Stellen: 2,50. */
export const fest = (wert: number, stellen: number): string => wert.toFixed(stellen).replace(".", ",");

/** Eine Zeit in s als Stoppuhr-Anzeige „m:ss,z“: 95,4 s ist 1:35,4. Die Zehntel werden abgeschnitten wie bei der Uhr. */
export function zeitText(sekunden: number): string {
  const zehntel = Math.floor(Math.max(0, sekunden) * 10 + 1e-6);
  const min = Math.floor(zehntel / 600);
  const sek = Math.floor((zehntel % 600) / 10);
  return `${min}:${String(sek).padStart(2, "0")},${zehntel % 10}`;
}

export interface Marke {
  wert: number;
  /** Ein langer Strich mit Zahl. */
  grob: boolean;
}

/** Die Striche einer Skala von `von` bis `bis`: alle `teilung`, lang und mit Zahl bei jedem Vielfachen von `zahlen`. */
export function marken(von: number, bis: number, teilung: number, zahlen: number): Marke[] {
  const erster = Math.ceil(von / teilung - 1e-9);
  const letzter = Math.floor(bis / teilung + 1e-9);
  const liste: Marke[] = [];
  for (let i = erster; i <= letzter; i++) {
    const wert = rund(i * teilung);
    const q = wert / zahlen;
    liste.push({ wert, grob: Math.abs(q - Math.round(q)) < 1e-6 });
  }
  return liste;
}

const SCHRITTE = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

/** Eine übliche Teilung für ein Skalenende: höchstens zehn Zahlen, dazwischen fünf (oder zwei) Striche. */
export function skala(bereich: number): { zahlen: number; teilung: number } {
  const zahlen = SCHRITTE.find((s) => bereich / s <= 10) ?? 1000;
  const mantisse = zahlen / 10 ** Math.floor(Math.log10(zahlen) + 1e-9);
  return { zahlen, teilung: rund(zahlen / (Math.round(mantisse) === 2 ? 2 : 5)) };
}

export interface Strich {
  wert: number;
  grob: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  tx: number;
  ty: number;
  text: string;
}

const r2 = (x: number): number => Math.round(x * 100) / 100;

/** Die Striche und Zahlen eines runden Zifferblatts. `winkel` gibt zu einem Wert den Winkel in Grad (0 = oben, rechts herum). */
export function zifferblatt(
  cx: number,
  cy: number,
  r: number,
  von: number,
  bis: number,
  teilung: number,
  zahlen: number,
  winkel: (wert: number) => number,
): Strich[] {
  return marken(von, bis, teilung, zahlen).map((m) => {
    const a = (winkel(m.wert) * Math.PI) / 180;
    const s = Math.sin(a);
    const c = -Math.cos(a);
    const innen = r - (m.grob ? 12 : 6);
    const text = r - 24;
    return {
      wert: m.wert,
      grob: m.grob,
      x1: r2(cx + r * s),
      y1: r2(cy + r * c),
      x2: r2(cx + innen * s),
      y2: r2(cy + innen * c),
      tx: r2(cx + text * s),
      ty: r2(cy + text * c + 4),
      text: m.grob ? zahl(m.wert, 2) : "",
    };
  });
}

/** Die Gewichtsstücke eines Satzes in g, vom größten zum kleinsten. */
export const STUECKE = [1000, 500, 200, 100, 50, 20, 10, 5];

/** Die Gewichtsstücke für eine Masse in g: so wenige wie möglich; ein Rest unter 5 g bleibt liegen. */
export function stuecke(gramm: number): number[] {
  const liste: number[] = [];
  let rest = Math.round(gramm);
  for (const s of STUECKE) {
    while (rest >= s) {
      liste.push(s);
      rest -= s;
    }
  }
  return liste;
}

/** Die Länge der Bahn an der Lichtschranke in m: bis hinter die zweite Schranke. */
export const lichtLaenge = (x1: number, abstand: number): number => x1 + abstand + 2;

/** Die Zeit in s, zu der ein Körper mit dem Tempo v den Ort x erreicht. */
export const lichtZeit = (x: number, v: number): number => rund(x / v, 4);
