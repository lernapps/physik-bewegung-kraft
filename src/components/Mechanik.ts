// Rechenkern der Mechanik-Komponenten: feste Zeitschritte, ohne Zufall. Anzeige und Prüfung rechnen mit diesem Code.
// Alle Größen in SI-Einheiten: m, s, kg, N. Der Ortsfaktor g ist auf 10 N/kg (Erde), 1,6 (Mond) und 3,7 (Mars) gerundet.

/** Der feste Zeitschritt der Rechnung in s. */
export const DT = 0.01;

export type Ort = "erde" | "mond" | "mars";
export type Boden = "ohne" | "eis" | "holz" | "gummi";

/** Der Ortsfaktor g in N/kg. */
export const ORTSFAKTOR: Record<Ort, number> = { erde: 10, mond: 1.6, mars: 3.7 };
export const ORTSNAME: Record<Ort, string> = { erde: "Erde", mond: "Mond", mars: "Mars" };

/** Die Reibungszahl: Reibungskraft = Reibungszahl · Gewichtskraft. */
export const REIBUNGSZAHL: Record<Boden, number> = { ohne: 0, eis: 0.05, holz: 0.25, gummi: 0.6 };
export const BODENNAME: Record<Boden, string> = { ohne: "ohne Reibung", eis: "Eis", holz: "Holz", gummi: "Gummi" };

/** Die Gewichtskraft in N. */
export const gewichtskraft = (masse: number, ort: Ort): number => masse * ORTSFAKTOR[ort];

/** Eine Zahl mit Dezimalkomma, auf `stellen` Stellen gerundet, ohne überflüssige Nullen. */
export function zahl(wert: number, stellen = 1): string {
  const f = 10 ** stellen;
  const gerundet = Math.round(wert * f) / f;
  return String(Object.is(gerundet, -0) ? 0 : gerundet).replace(".", ",");
}

/** Die Szene eines Körpers: Start, Kräfte, Ort und der Takt, in dem die Spur Punkte setzt. */
export interface Szene {
  masse: number;
  /** Start in m: x längs, y Höhe über dem Boden. */
  x0: number;
  y0: number;
  /** Anfangsgeschwindigkeit in m/s. */
  vx: number;
  vy: number;
  /** Ortsfaktor in N/kg. */
  g: number;
  /** Zugkraft in N, waagerecht (nach rechts positiv), wirkt bis `zugBis` Sekunden. */
  zug: number;
  zugBis: number;
  /** Reibungszahl auf dem Boden; 0 = ohne Reibung. */
  mu: number;
  /** Luftwiderstand: Kraft = −luft · v. */
  luft: number;
  /** Zeit zwischen zwei Punkten der Spur und Gesamtdauer in s. */
  takt: number;
  dauer: number;
}

/** Ein Zustand des Körpers zu einer Zeit. */
export interface Punkt {
  t: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Beschleunigung an dieser Stelle in m/s². */
  ax: number;
  ay: number;
}

export interface Lauf {
  /** Die Punkte der Spur: einer je Takt, mit dem Start, und am Ende der Landepunkt oder Stillstand. */
  punkte: Punkt[];
  /** Der letzte Zustand: Landung, Stillstand oder Ende der Dauer. */
  ende: Punkt;
  endeArt: "landung" | "stillstand" | "dauer";
}

export const standardSzene: Szene = {
  masse: 1,
  x0: 0,
  y0: 0,
  vx: 0,
  vy: 0,
  g: 10,
  zug: 0,
  zugBis: 1e9,
  mu: 0,
  luft: 0,
  takt: 1,
  dauer: 10,
};

/** Eine Szene aus Teilangaben. */
export const szene = (teil: Partial<Szene>): Szene => ({ ...standardSzene, ...teil });

const EPS = 1e-9;

/**
 * Die Bewegung in festen Zeitschritten von DT. Bei konstanter Beschleunigung rechnet jeder Schritt genau
 * (s = v·t + a·t²/2), die Landung auf den Zeitpunkt genau.
 */
export function simuliere(s: Szene): Lauf {
  const m = s.masse;
  let x = s.x0;
  let y = Math.max(0, s.y0);
  let vx = s.vx;
  let vy = s.vy;
  let t = 0;
  const schritteJeTakt = Math.max(1, Math.round(s.takt / DT));
  const schritte = Math.round(s.dauer / DT);
  const beschl = (): { ax: number; ay: number; stehen: boolean } => {
    const zug = t < s.zugBis - EPS ? s.zug : 0;
    const luftX = -s.luft * vx;
    const luftY = -s.luft * vy;
    const amBoden = y <= EPS && Math.abs(vy) <= EPS;
    if (!amBoden) return { ax: (zug + luftX) / m, ay: -s.g + luftY / m, stehen: false };
    const reibung = s.mu * m * s.g;
    const antrieb = zug + luftX;
    if (Math.abs(vx) <= EPS) {
      if (Math.abs(antrieb) <= reibung + EPS) return { ax: 0, ay: 0, stehen: true };
      return { ax: (antrieb - Math.sign(antrieb) * reibung) / m, ay: 0, stehen: false };
    }
    return { ax: (antrieb - Math.sign(vx) * reibung) / m, ay: 0, stehen: false };
  };
  const zustand = (): Punkt => {
    const b = beschl();
    return { t, x, y, vx, vy, ax: b.ax, ay: b.ay };
  };
  const punkte: Punkt[] = [zustand()];
  let endeArt: Lauf["endeArt"] = "dauer";
  for (let i = 1; i <= schritte; i++) {
    const b = beschl();
    if (b.stehen) {
      // der Körper ist in diesem Schritt zum Stehen gekommen: auch sein Halt gehört zur Spur
      if (punkte[punkte.length - 1]!.t < t - 1e-9) punkte.push({ t, x, y, vx: 0, vy: 0, ax: 0, ay: 0 });
      endeArt = "stillstand";
      break;
    }
    const amBoden = y <= EPS && Math.abs(vy) <= EPS;
    if (!amBoden && y <= EPS && vy < 0) {
      // der Körper kommt genau auf dem Boden an
      y = 0;
      if (punkte[punkte.length - 1]!.t < t - 1e-9) punkte.push({ t, x, y, vx, vy, ax: 0, ay: 0 });
      else punkte[punkte.length - 1] = { t, x, y, vx, vy, ax: 0, ay: 0 };
      endeArt = "landung";
      break;
    }
    if (amBoden && Math.abs(vx) > EPS && Math.sign(vx + b.ax * DT) !== Math.sign(vx)) {
      // die Reibung hält den Körper in diesem Schritt an
      const tau = -vx / b.ax;
      x += vx * tau + 0.5 * b.ax * tau * tau;
      t += tau;
      vx = 0;
      punkte.push({ t, x, y, vx: 0, vy: 0, ax: 0, ay: 0 });
      endeArt = "stillstand";
      break;
    }
    if (!amBoden) {
      const a = 0.5 * b.ay;
      if (y + vy * DT + a * DT * DT < 0) {
        // Landung: genau der Zeitpunkt, an dem y = 0
        const tau = (-vy - Math.sqrt(vy * vy - 4 * a * y)) / (2 * a);
        x += vx * tau + 0.5 * b.ax * tau * tau;
        vx += b.ax * tau;
        vy += b.ay * tau;
        y = 0;
        t += tau;
        if (punkte[punkte.length - 1]!.t < t - 1e-9) punkte.push({ t, x, y, vx, vy, ax: 0, ay: 0 });
        else punkte[punkte.length - 1] = { t, x, y, vx, vy, ax: 0, ay: 0 };
        endeArt = "landung";
        break;
      }
    }
    x += vx * DT + 0.5 * b.ax * DT * DT;
    y += vy * DT + 0.5 * b.ay * DT * DT;
    vx += b.ax * DT;
    vy += b.ay * DT;
    t = i * DT;
    if (i % schritteJeTakt === 0) punkte.push(zustand());
  }
  return { punkte, ende: punkte[punkte.length - 1] as Punkt, endeArt };
}

/** Der Ablauf einer Szene in Echtzeit: die Punkte der Spur und die dichte Bahn, aus der die Animation die Lage liest. */
export interface Ablauf {
  /** Die Punkte der Spur, jeder zu seiner Zeit t in s. */
  punkte: Punkt[];
  /** Die Lage in jedem festen Zeitschritt DT. */
  dicht: Punkt[];
  /** Die Dauer bis zum letzten Punkt in s. */
  ende: number;
}

export function ablauf(s: Szene): Ablauf {
  const lauf = simuliere(s);
  const dicht = simuliere({ ...s, takt: DT }).punkte;
  return { punkte: lauf.punkte, dicht, ende: lauf.ende.t };
}

/**
 * Was die Animation nach `ms` Millisekunden zeigt. Die Zeit läuft in Echtzeit: ein Punkt erscheint genau nach der
 * Taktzeit, der Körper fährt in einer Sekunde so weit, wie seine Geschwindigkeit sagt.
 */
export function zeigeBei(a: Ablauf, ms: number): { sichtbar: number; lage: Punkt } {
  const t = Math.min(Math.max(ms, 0) / 1000, a.ende);
  const sichtbar = a.punkte.filter((p) => p.t <= t + 1e-9).length;
  const letzte = a.dicht[a.dicht.length - 1] as Punkt;
  if (t >= letzte.t) return { sichtbar, lage: letzte };
  const i = Math.min(Math.floor(t / DT + 1e-9), a.dicht.length - 2);
  const von = a.dicht[i] as Punkt;
  const bis = a.dicht[i + 1] as Punkt;
  const w = bis.t === von.t ? 0 : (t - von.t) / (bis.t - von.t);
  const mix = (x: number, y: number) => x + (y - x) * w;
  return {
    sichtbar,
    lage: { ...von, t, x: mix(von.x, bis.x), y: mix(von.y, bis.y), vx: mix(von.vx, bis.vx), vy: mix(von.vy, bis.vy) },
  };
}

/** Die Punkte der Spur: ein Punkt je Takt. Der letzte Punkt eines Laufs ist der Landepunkt oder Stillstand. */
export const spur = (s: Szene): Punkt[] => simuliere(s).punkte;

/** Die Fallzeit aus der Höhe h in s: t = √(2h/g). */
export const fallzeit = (h: number, g: number): number => Math.sqrt((2 * h) / g);

/** Die Wurfweite eines waagerechten Wurfs aus der Höhe h in m. */
export const wurfweite = (v: number, h: number, g: number): number => v * fallzeit(h, g);

/** Ob zwei Zahlen im Rahmen der Toleranz gleich sind: absolut oder relativ, was größer ist. */
export const nahe = (a: number, b: number, relativ = 0.05, absolut = 0.5): boolean =>
  Math.abs(a - b) <= Math.max(absolut, Math.abs(b) * relativ);

/**
 * Ein Zahlen-Wert aus der Eingabe von Lernenden, sonst NaN. Liest Komma und Punkt, ein Plus- oder Minuszeichen (auch
 * „−“, U+2212), Leerzeichen und eine Einheit dahinter („6 N“, „0,5 m/s“, „6 e“).
 */
export function lesen(text: string): number {
  const t = text
    .trim()
    .replace(/[\u2212\u2013]/g, "-")
    .replace(/\s+/g, "");
  const m = /^([+-]?)(\d+(?:[.,]\d*)?|[.,]\d+)([^\d.,].*)?$/.exec(t);
  if (m === null) return Number.NaN;
  const n = Number(((m[1] ?? "") + (m[2] ?? "")).replace(",", "."));
  return n === 0 ? 0 : n;
}

/** Eine einfache Zufallsfolge aus einem Seed (mulberry32): dieselbe Aufgabe je Seed. */
export function zufall(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ein Element aus einer Liste nach der Zufallsfolge. */
export const wahl = <T>(next: () => number, liste: readonly T[]): T => liste[Math.floor(next() * liste.length)] as T;
