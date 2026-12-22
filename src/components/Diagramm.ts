// Der Kern von Diagramm.vue und DiagrammAufgabe.vue: eine Bewegung aus Abschnitten (gleichförmig oder gleichmäßig
// beschleunigt), ihr Weg und ihre Geschwindigkeit zu jeder Zeit, die Achsenskala und die Beschreibung in Worten.
// Rein und ohne Zufall: Anzeige und Prüfung rechnen mit demselben Code. Alle Größen in SI-Einheiten: m, s, m/s, m/s².
import { zahl } from "./Mechanik.ts";

/** Ein Abschnitt: `dauer` in s mit der Anfangsgeschwindigkeit `v` in m/s und (wenn gegeben) der Beschleunigung `a`. */
export interface Abschnitt {
  dauer: number;
  v: number;
  a?: number;
}

/** Eine gleichmäßig beschleunigte Bewegung aus der Anfangsgeschwindigkeit `v0`. */
export interface Beschl {
  v0: number;
  a: number;
  dauer: number;
}

/** Ein Abschnitt mit Start in s und m: eine Bewegung mit konstanter Beschleunigung `a` (0: gleichförmig). */
export interface Teil {
  t0: number;
  dauer: number;
  s0: number;
  v0: number;
  a: number;
}

/**
 * Die Teile einer Bewegung: erst die Abschnitte, dann (wenn gegeben) die Beschleunigung als letzter Teil.
 * shortcut: Rückwärts (v < 0) ist nicht vorgesehen, die Weg-Achse beginnt bei 0; bei Bedarf eine Achse mit Minimum ergänzen.
 */
export function teile(abschnitte?: readonly Abschnitt[], beschleunigung?: Beschl): Teil[] {
  const liste = (abschnitte ?? []).map((x) => ({ dauer: x.dauer, v: x.v, a: x.a ?? 0 }));
  if (beschleunigung) liste.push({ dauer: beschleunigung.dauer, v: beschleunigung.v0, a: beschleunigung.a });
  const aus: Teil[] = [];
  let t0 = 0;
  let s0 = 0;
  for (const x of liste) {
    if (!(x.dauer > 0) || !Number.isFinite(x.v) || !Number.isFinite(x.a)) continue;
    aus.push({ t0, dauer: x.dauer, s0, v0: x.v, a: x.a });
    s0 += x.v * x.dauer + 0.5 * x.a * x.dauer * x.dauer;
    t0 += x.dauer;
  }
  return aus;
}

/** Die Gesamtdauer in s. */
export const gesamtDauer = (ts: readonly Teil[]): number => {
  const l = ts[ts.length - 1];
  return l ? l.t0 + l.dauer : 0;
};

/** Der Teil, in dem die Zeit t liegt (an einer Grenze der spätere, nach dem Ende der letzte). */
function teilBei(ts: readonly Teil[], t: number): Teil | undefined {
  for (let i = ts.length - 1; i >= 0; i--) if (t >= (ts[i] as Teil).t0 - 1e-9) return ts[i];
  return ts[0];
}

/** Der Ort in m zur Zeit t. */
export function ortBei(ts: readonly Teil[], t: number): number {
  const p = teilBei(ts, t);
  if (!p) return 0;
  const tau = Math.min(Math.max(t - p.t0, 0), p.dauer);
  return p.s0 + p.v0 * tau + 0.5 * p.a * tau * tau;
}

/** Die Geschwindigkeit in m/s zur Zeit t. */
export function tempoBei(ts: readonly Teil[], t: number): number {
  const p = teilBei(ts, t);
  if (!p) return 0;
  return p.v0 + p.a * Math.min(Math.max(t - p.t0, 0), p.dauer);
}

/** Der Weg am Ende in m. */
export const gesamtWeg = (ts: readonly Teil[]): number => ortBei(ts, gesamtDauer(ts));

/** Die Geschwindigkeit am Ende eines Teils in m/s. */
export const tempoEnde = (p: Teil): number => p.v0 + p.a * p.dauer;

/** Der Weg eines Teils in m. */
export const wegDes = (p: Teil): number => p.v0 * p.dauer + 0.5 * p.a * p.dauer * p.dauer;

/** Die Kurve des Diagramms als Linienzug aus (t, Wert): s über t oder v über t (mit senkrechten Sprüngen). */
export function kurve(ts: readonly Teil[], art: "st" | "vt"): [number, number][] {
  const punkte: [number, number][] = [];
  for (const p of ts) {
    if (art === "vt") {
      punkte.push([p.t0, p.v0], [p.t0 + p.dauer, tempoEnde(p)]);
    } else {
      const n = p.a === 0 ? 1 : 24;
      if (punkte.length === 0) punkte.push([p.t0, p.s0]);
      for (let i = 1; i <= n; i++) {
        const tau = (p.dauer * i) / n;
        punkte.push([p.t0 + tau, p.s0 + p.v0 * tau + 0.5 * p.a * tau * tau]);
      }
    }
  }
  return punkte;
}

export interface Skala {
  schritt: number;
  max: number;
  marken: number[];
}

const SCHRITTE = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];

/** Eine Achse von 0 bis mindestens `max` mit glatten Schritten und höchstens `maxMarken` Strichen nach 0. */
export function skala(max: number, maxMarken = 8): Skala {
  const m = Math.max(max, 1e-9);
  const schritt = SCHRITTE.find((s) => Math.ceil(m / s - 1e-9) <= maxMarken) ?? 2000;
  const n = Math.max(1, Math.ceil(m / schritt - 1e-9));
  return { schritt, max: n * schritt, marken: Array.from({ length: n + 1 }, (_, i) => i * schritt) };
}

/** Die Höhe der Wert-Achse eines großen Diagramms in px (viewBox), für die feinen Rasterlinien. */
export const ACHSE_PX = 150;

/**
 * Der Abstand der feinen Rasterlinien zwischen zwei Zahlen einer Achse: ein Fünftel oder die Hälfte des Schritts, wenn sie
 * mindestens 6 px auseinander liegen; sonst keiner (dann gilt der Schritt selbst).
 */
export function feinSchritt(s: Skala, px = ACHSE_PX): number {
  const proEinheit = px / s.max;
  return [s.schritt / 5, s.schritt / 2].find((f) => f * proEinheit >= 6) ?? s.schritt;
}

/** Ob ein Wert genau auf einer Rasterlinie (fein oder grob) liegt: dann kann man ihn ablesen. */
export const aufRaster = (wert: number, s: Skala, px = ACHSE_PX): boolean => {
  const f = feinSchritt(s, px);
  return Math.abs(wert / f - Math.round(wert / f)) < 1e-9;
};

/** Der Teil mit der Steigung, die „Steigung“ markiert, wenn nichts gewählt ist: der erste, der sich bewegt. */
export const ersterBewegter = (ts: readonly Teil[]): number => {
  const i = ts.findIndex((p) => p.v0 > 0 || p.a !== 0);
  return i < 0 ? 0 : i;
};

/** Ein Teil in Worten, für Bildschirmleser und die Beschreibung ohne JavaScript. */
export function beschreibeTeil(p: Teil): string {
  if (p.a !== 0)
    return `${zahl(p.dauer, 2)} s, das Tempo ändert sich gleichmäßig von ${zahl(p.v0, 2)} m/s auf ${zahl(p.v0 + p.a * p.dauer, 2)} m/s`;
  if (p.v0 === 0) return `${zahl(p.dauer, 2)} s Stillstand`;
  return `${zahl(p.dauer, 2)} s mit ${zahl(p.v0, 2)} m/s`;
}

/** Die ganze Bewegung in Worten: „3 s mit 4 m/s, dann 2 s Stillstand“. */
export const beschreibe = (ts: readonly Teil[]): string => ts.map(beschreibeTeil).join(", dann ");
