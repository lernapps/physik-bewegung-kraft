// Die Logik von KraefteAufgabe.vue: sechs Aufgabenarten zu Kraftpfeilen. Rein und deterministisch: gleicher Seed,
// gleiche Aufgabe. Die Zahlen einer Aufgabe stehen in der Zeichnung (Maßstab, Raster aus Kästchen, Boden, Massen),
// nicht im Aufgabentext. Die Pfeile tragen keine Zahl: den Betrag liest man an der Länge und am Maßstab ab. Gerechnet
// wird mit Mechanik.ts (Reibungszahlen, g) und Kraefte.ts.
import { BODENNAME, REIBUNGSZAHL, ORTSFAKTOR, wahl, zahl, zufall } from "./Mechanik.ts";
import type { Boden } from "./Mechanik.ts";

export type Art = "pfeil" | "ergebnis" | "gleichgewicht" | "gegenkraft" | "reibung" | "parallelogramm";

export interface Props {
  art: Art;
  /** Die Frage über der Zeichnung. */
  frage: string;
}

/** Eine Zahl (Länge in Kästchen, Kraft in N, bei der Gesamtkraft mit Vorzeichen: rechts positiv) oder die gewählte Option. */
export type Answer = string | number;

/** Die Zeichnung einer Aufgabe. */
export interface Szene {
  /** Wie viel N ein Kästchen ist, und wie viele Pixel ein Kästchen in der Zeichnung hat. */
  massstab: number;
  einheit: number;
  /** Über wie viele Kästchen der Balken des Maßstabs reicht; an ihm steht massstab · balken N. */
  balken: number;
  /** ergebnis, gleichgewicht: die Kräfte am Körper in N, rechts positiv; `fehlt`: die gesuchte Kraft (nur ihre Richtung ist bekannt). */
  kraefte: number[];
  fehlt: number;
  /** Masse des Körpers in kg (ergebnis: bestimmt die Bewegung nach „Prüfen“; reibung: steht am Klotz). */
  masse: number;
  /** gegenkraft: Massen der Körper A und B, die Kraft von A auf B und die Kraft der Hand auf A in N. */
  masseA: number;
  masseB: number;
  kraft: number;
  hand: number;
  /** reibung: Boden und Anfangstempo in m/s. */
  boden: Boden;
  v0: number;
  /** parallelogramm: die Kräfte nach rechts und nach oben in N (mit Vorzeichen). */
  rechts: number;
  hoch: number;
}

export interface Task {
  art: Art;
  szene: Szene;
  richtig: Answer;
  eingabe: "laenge" | "betrag" | "zahl" | "wahl";
  optionen: { wert: string; text: string }[];
  einheit: string;
  /** Die Zahlen der Aufgabe für den Tutor und die Rückmeldung. */
  daten: Record<string, number | string>;
  fall: string;
}

const leer: Szene = {
  massstab: 20,
  einheit: 20,
  balken: 1,
  kraefte: [],
  fehlt: 0,
  masse: 50,
  masseA: 0,
  masseB: 0,
  kraft: 0,
  hand: 0,
  boden: "holz",
  v0: 0,
  rechts: 0,
  hoch: 0,
};
const szene = (teil: Partial<Szene>): Szene => ({ ...leer, ...teil });

/** Die Zufallsfolge einer Aufgabe: der Seed wird durchmischt, denn Folgen aus nahen Seeds beginnen sonst gleich. */
function folge(seed: number): () => number {
  const next = zufall(Math.imul(seed + 1, 2654435761) >>> 0);
  for (let i = 0; i < 4; i++) next();
  return next;
}

/** Der Eintrag zu einem Seed aus einer festen Reihenfolge: bei 67 Seeds sind alle Aufgaben verschieden (37 ist teilerfremd zu n). */
const nummer = (seed: number, n: number): number => ((seed - 1) * 37) % n;

const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0);
const summeBetraege = (xs: number[]): number => sum(xs.map(Math.abs));
const richtungswort = (x: number): string => (x > 0 ? "nach rechts" : "nach links");
const r9 = (n: number): number => Math.round(n * 1e9) / 1e9;
/** Eine Länge in halben Kästchen von `von` bis `bis` (beide in Kästchen). */
const halbe = (next: () => number, von: number, bis: number): number =>
  (2 * von + Math.floor(next() * (2 * (bis - von) + 1))) / 2;

// ---------------------------------------------------------------------------------------------------------------
// pfeil: die Länge eines Kraftpfeils nach Maßstab. Der Balken des Maßstabs reicht über 1, 2 oder 4 Kästchen.

const PFEIL_MASSSTAEBE: readonly (readonly [number, number])[] = [
  // [N je Kästchen, Kästchen im Balken]
  [5, 1],
  [2.5, 2],
  [5, 4],
  [10, 4],
  [10, 2],
  [2, 4],
  [20, 1],
  [12.5, 2],
  [25, 4],
];
const LAENGEN = [2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8];

function pfeil(seed: number): Task {
  const i = nummer(seed, PFEIL_MASSSTAEBE.length * LAENGEN.length);
  const [massstab, balken] = PFEIL_MASSSTAEBE[i % PFEIL_MASSSTAEBE.length] as readonly [number, number];
  const laenge = LAENGEN[Math.floor(i / PFEIL_MASSSTAEBE.length)] as number;
  const F = r9(massstab * laenge);
  return {
    art: "pfeil",
    szene: szene({ massstab, balken, einheit: 28, kraft: F }),
    richtig: laenge,
    eingabe: "laenge",
    optionen: [],
    einheit: "Kästchen",
    daten: { F, massstab, balken, balkenN: r9(massstab * balken) },
    fall: balken === 1 ? "ein-kaestchen" : "balken",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Kräfte in einer Linie: ergebnis und gleichgewicht. Mehrere Pfeile je Seite, keine Zahl an den Pfeilen.

/** [N je Kästchen, Kästchen im Balken] für die Kräfte in einer Linie. */
const LINIE_MASSSTAEBE: readonly (readonly [number, number])[] = [
  [5, 1],
  [10, 1],
  [20, 1],
  [25, 1],
  [50, 1],
  [5, 2],
  [10, 2],
  [25, 2],
];

/** Zwei Seiten mit Pfeillängen in Kästchen, ohne Vorzeichen. */
interface Seiten {
  links: number[];
  rechts: number[];
}

function seitenZiehen(next: () => number, nL: number, nR: number): Seiten {
  return {
    links: Array.from({ length: nL }, () => halbe(next, 1, 6)),
    rechts: Array.from({ length: nR }, () => halbe(next, 1, 6)),
  };
}

/** Die Fälle der Art „ergebnis“: so gemischt, dass weder „mehr Pfeile gewinnen“ noch „der längste Pfeil gewinnt“ immer passt. */
const ERGEBNIS_FAELLE = [
  "mehr-verliert",
  "laengster-verliert",
  "normal",
  "mehr-verliert",
  "laengster-verliert",
  "gleich",
  "mehr-verliert",
  "laengster-verliert",
  "normal",
];

function passtErgebnis(s: Seiten, fall: string): boolean {
  const sl = sum(s.links);
  const sr = sum(s.rechts);
  const net = sr - sl;
  const alle = [...s.links, ...s.rechts];
  const laengster = Math.max(...alle);
  if (alle.filter((x) => x === laengster).length > 1) return false;
  if (fall === "gleich") return net === 0;
  if (Math.abs(net) < 0.5 || Math.abs(net) > 5) return false;
  // die Gesamtkraft ist nie so lang wie ein einzelner Pfeil oder eine ganze Seite
  if (alle.includes(Math.abs(net)) || Math.abs(net) === sl || Math.abs(net) === sr) return false;
  const gewinnt = net > 0 ? s.rechts : s.links;
  const verliert = net > 0 ? s.links : s.rechts;
  if (fall === "mehr-verliert") return verliert.length > gewinnt.length;
  if (fall === "laengster-verliert") return verliert.includes(laengster) && verliert.length <= gewinnt.length;
  return gewinnt.includes(laengster) && gewinnt.length >= verliert.length;
}

/** Die Zahl der Pfeile links und rechts: 3 bis 5 zusammen. */
const ANZAHLEN: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 1],
  [2, 2],
  [1, 3],
  [3, 1],
  [2, 3],
  [3, 2],
];

function ergebnis(seed: number): Task {
  const next = folge(seed);
  const fall = ERGEBNIS_FAELLE[(seed - 1) % ERGEBNIS_FAELLE.length] ?? "normal";
  const [massstab, balken] = wahl(next, LINIE_MASSSTAEBE) as readonly [number, number];
  let s: Seiten = { links: [2, 1.5], rechts: [4.5] };
  for (let i = 0; i < 2000; i++) {
    const [nL, nR] = wahl(next, ANZAHLEN) as readonly [number, number];
    const t = seitenZiehen(next, nL, nR);
    if (passtErgebnis(t, fall)) {
      s = t;
      break;
    }
  }
  // links und rechts nach dem Zufall tauschen
  if (next() < 0.5) s = { links: s.rechts, rechts: s.links };
  const kraefte = [...s.links.map((l) => -l * massstab), ...s.rechts.map((l) => l * massstab)];
  const net = r9(sum(kraefte));
  return {
    art: "ergebnis",
    // die Masse ist so gewählt, dass der Körper nach „Prüfen“ sichtbar, aber nicht aus dem Bild rollt
    szene: szene({ massstab, balken, einheit: 20, kraefte, masse: massstab * 8 }),
    richtig: net,
    eingabe: "betrag",
    optionen: [],
    einheit: "N",
    daten: { n: kraefte.length, summe: net, massstab, balken },
    fall,
  };
}

/** Die Fälle der Art „gleichgewicht“: meist zeigt schon eine bekannte Kraft in die Richtung der fehlenden. */
const GLEICHGEWICHT_FAELLE = ["gleiche-seite", "gleiche-seite", "gegenseite", "gleiche-seite", "gleiche-seite"];

function gleichgewicht(seed: number): Task {
  const next = folge(seed);
  const fall = GLEICHGEWICHT_FAELLE[(seed - 1) % GLEICHGEWICHT_FAELLE.length] ?? "gleiche-seite";
  const [massstab, balken] = wahl(next, LINIE_MASSSTAEBE) as readonly [number, number];
  // `mit`: bekannte Pfeile auf der Seite der fehlenden Kraft; `gegen`: auf der Gegenseite (in Kästchen)
  let mit: number[] = [1.5];
  let gegen: number[] = [2, 2.5];
  for (let i = 0; i < 2000; i++) {
    const nMit = fall === "gegenseite" ? 0 : next() < 0.6 ? 1 : 2;
    const nGegen = fall === "gegenseite" ? 2 : next() < 0.5 ? 1 : 2;
    const a = Array.from({ length: nMit }, () => halbe(next, 1, 5));
    const b = Array.from({ length: nGegen }, () => halbe(next, 1, 6));
    const fehlt = sum(b) - sum(a);
    if (fehlt < 1 || fehlt > 5) continue;
    if ([...a, ...b].includes(fehlt) || nMit + nGegen < 2) continue;
    mit = a;
    gegen = b;
    break;
  }
  const seite = next() < 0.5 ? 1 : -1; // Richtung der fehlenden Kraft
  const kraefte = [...gegen.map((l) => -seite * l * massstab), ...mit.map((l) => seite * l * massstab)];
  const fehlt = r9(-sum(kraefte));
  return {
    art: "gleichgewicht",
    szene: szene({ massstab, balken, einheit: 20, kraefte, fehlt }),
    richtig: Math.abs(fehlt),
    eingabe: "zahl",
    optionen: [],
    einheit: "N",
    daten: { n: kraefte.length, fehlt, massstab, balken },
    fall,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// gegenkraft: eine Hand schiebt A, A schiebt B auf glattem Boden. Gesucht: die Kraft von B auf A.

/** [Masse von A, Masse von B] in kg: nie gleich schwer. */
const MASSENPAARE: readonly (readonly [number, number])[] = [
  [1, 2],
  [2, 4],
  [3, 6],
  [2, 1],
  [4, 2],
  [1, 3],
  [3, 2],
  [3, 1],
  [1, 4],
];
const PAAR_MASSSTAEBE = [5, 10, 20, 25];

interface Paar {
  mA: number;
  mB: number;
  /** Kraft von A auf B und Kraft der Hand auf A in Kästchen. */
  fab: number;
  fh: number;
  massstab: number;
}

/** Alle Paare, bei denen beide Pfeile in halben Kästchen enden und höchstens 5,5 Kästchen lang sind. */
const PAARE: Paar[] = (() => {
  const liste: Paar[] = [];
  for (const massstab of PAAR_MASSSTAEBE)
    for (const [mA, mB] of MASSENPAARE)
      for (let h = 2; h <= 9; h++) {
        const fab = h / 2;
        const fh = (fab * (mA + mB)) / mB;
        if (Number.isInteger(fh * 2) && fh <= 5.5) liste.push({ mA, mB, fab, fh, massstab });
      }
  return liste;
})();

function gegenkraft(seed: number): Task {
  const p = PAARE[nummer(seed, PAARE.length)] as Paar;
  const F = r9(p.fab * p.massstab);
  return {
    art: "gegenkraft",
    szene: szene({
      massstab: p.massstab,
      einheit: 14,
      masseA: p.mA,
      masseB: p.mB,
      kraft: F,
      hand: r9(p.fh * p.massstab),
    }),
    richtig: F,
    eingabe: "zahl",
    optionen: [],
    einheit: "N",
    daten: { F, hand: r9(p.fh * p.massstab), mA: p.mA, mB: p.mB, massstab: p.massstab },
    fall: p.mA < p.mB ? "leicht-drueckt" : "schwer-drueckt",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// reibung: wie lang ist der Reibungspfeil, und wohin zeigt er? Die Reibung wächst mit der Masse (Seite „Reibung“:
// Tabelle für einen Klotz von 4 kg). Antwort: Länge in Kästchen mit Vorzeichen (rechts positiv).

const BODEN3: Boden[] = ["eis", "holz", "gummi"];
const REIB_MASSEN = [2, 3, 5, 6, 8, 10, 12, 14, 16, 18, 20];
const REIB_MASSSTAEBE = [2, 2.5, 4, 5, 8, 10, 20, 25];
/** Die Masse des Klotzes in der Tabelle der Seite „Reibung“. */
export const TABELLEN_MASSE = 4;
/** Das Anfangstempo in m/s, bei dem der Klotz in etwa 1,5 bis 4 s anhält: v0 = μ · g · t. */
const ANFANGSTEMPO: Record<Boden, number> = { ohne: 0, eis: 2, holz: 5, gummi: 9 };

/** Die Reibungskraft auf dem Boden in N. */
export const reibungskraft = (masse: number, boden: Boden): number => r9(REIBUNGSZAHL[boden] * masse * ORTSFAKTOR.erde);

interface Kombi {
  boden: Boden;
  masse: number;
  massstab: number;
}

/** Alle Böden, Massen und Maßstäbe, bei denen der Pfeil 1 bis 7 Kästchen lang ist, in Vierteln, und sich vom Wert der Tabelle unterscheidet. */
const REIB_KOMBIS: Kombi[] = (() => {
  const liste: Kombi[] = [];
  for (const massstab of REIB_MASSSTAEBE)
    for (const masse of REIB_MASSEN)
      for (const boden of BODEN3) {
        const l = reibungskraft(masse, boden) / massstab;
        const t = reibungskraft(TABELLEN_MASSE, boden) / massstab;
        if (l >= 1 && l <= 7 && Number.isInteger(l * 4) && Math.abs(l - t) >= 0.5)
          liste.push({ boden, masse, massstab });
      }
  return liste;
})();

function reibung(seed: number): Task {
  const { masse, massstab, boden } = REIB_KOMBIS[nummer(seed, REIB_KOMBIS.length)] as Kombi;
  const eigene = reibungskraft(masse, boden);
  return {
    art: "reibung",
    szene: szene({ massstab, einheit: 18, masse, boden, v0: ANFANGSTEMPO[boden] }),
    richtig: -r9(eigene / massstab),
    eingabe: "betrag",
    optionen: [],
    einheit: "Kästchen",
    daten: { boden: BODENNAME[boden], masse, massstab, eigene },
    fall: boden,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// parallelogramm: zwei Kräfte im rechten Winkel, ihre Beträge nur über Raster und Maßstab

/** Kästchen nach rechts und nach oben: die Diagonale ist 5, 10, 13 oder 15 Kästchen lang. */
const RECHTWINKLIG: readonly (readonly [number, number])[] = [
  [3, 4],
  [4, 3],
  [6, 8],
  [8, 6],
  [5, 12],
  [12, 5],
  [9, 12],
  [12, 9],
];

const KAESTCHEN_N = [5, 10, 20];

function parallelogramm(seed: number): Task {
  const i = nummer(seed, RECHTWINKLIG.length * KAESTCHEN_N.length * 4);
  const [a, b] = RECHTWINKLIG[i % RECHTWINKLIG.length] as readonly [number, number];
  const massstab = KAESTCHEN_N[Math.floor(i / RECHTWINKLIG.length) % KAESTCHEN_N.length] as number;
  const vorzeichen = Math.floor(i / (RECHTWINKLIG.length * KAESTCHEN_N.length));
  const rechts = (vorzeichen % 2 === 0 ? 1 : -1) * a * massstab;
  const hoch = (vorzeichen < 2 ? 1 : -1) * b * massstab;
  const betrag = Math.hypot(rechts, hoch);
  const groesstes = Math.max(a, b);
  return {
    art: "parallelogramm",
    szene: szene({ massstab, einheit: Math.min(24, Math.floor(160 / groesstes)), rechts, hoch }),
    richtig: r9(betrag),
    eingabe: "zahl",
    optionen: [],
    einheit: "N",
    daten: { rechts, hoch, massstab },
    fall: `${a}-${b}`,
  };
}

// ---------------------------------------------------------------------------------------------------------------

/** Die Aufgabe zu einer Nummer. */
export function generate(seed: number, props?: Props): Task {
  switch (props?.art ?? "pfeil") {
    case "ergebnis":
      return ergebnis(seed);
    case "gleichgewicht":
      return gleichgewicht(seed);
    case "gegenkraft":
      return gegenkraft(seed);
    case "reibung":
      return reibung(seed);
    case "parallelogramm":
      return parallelogramm(seed);
    default:
      return pfeil(seed);
  }
}

/** Ob die Antwort richtig ist: Zahlen auf 0,5 N genau, die Länge eines Pfeils auf 0,01 Kästchen (Reibung: 0,1 Kästchen). */
export function check(task: Task, answer: Answer): boolean {
  if (typeof task.richtig === "string") return answer === task.richtig;
  if (typeof answer !== "number" || !Number.isFinite(answer)) return false;
  return Math.abs(answer - task.richtig) <= (task.art === "pfeil" ? 0.01 : task.art === "reibung" ? 0.1 : 0.5);
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (typeof task.richtig === "number") {
    if (task.art === "ergebnis" || task.art === "reibung") return task.richtig === 0 ? 10 : -task.richtig;
    return task.richtig + (task.art === "pfeil" ? 1.5 : 10);
  }
  return (task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "A") as Answer;
}

/** Die Summe der Pfeile einer Seite in N (rechts: 1, links: −1), ohne Vorzeichen. */
const seitenSumme = (kraefte: number[], seite: 1 | -1): number =>
  summeBetraege(kraefte.filter((k) => Math.sign(k) === seite));

/**
 * Die Fehler, die man ohne die Seite macht (Alltagsregel, Dreisatz, Zählen). `about.mistakes` und die naiven Löser
 * kommen von hier; jeder liegt auf mindestens 70 % der Aufgaben seiner Art falsch.
 */
const FEHLER: { art: Art; text: string; antwort: (t: Task) => Answer }[] = [
  {
    art: "pfeil",
    text: "Die Zahl der Newton als Länge in Kästchen genommen: den Maßstab nicht beachtet.",
    antwort: (t) => t.szene.kraft,
  },
  {
    art: "pfeil",
    text: "Die Kraft durch die Zahl am Maßstab geteilt, obwohl der Balken des Maßstabs über mehrere Kästchen reicht.",
    antwort: (t) => r9(t.szene.kraft / (t.szene.massstab * t.szene.balken)),
  },
  {
    art: "ergebnis",
    text: "Die Kästchen als Newton gezählt: den Unterschied der Pfeillängen ohne den Maßstab angegeben.",
    antwort: (t) => r9(sum(t.szene.kraefte) / t.szene.massstab),
  },
  {
    art: "ergebnis",
    text: "„Die stärkere Seite gewinnt mit ihrer ganzen Kraft“: die Summe der stärkeren Seite als Gesamtkraft genommen.",
    antwort: (t) => {
      const k = t.szene.kraefte;
      const r = seitenSumme(k, 1);
      const l = seitenSumme(k, -1);
      return r >= l ? r : -l;
    },
  },
  {
    art: "ergebnis",
    text: "Alle Beträge addiert, ohne auf die Richtung der Kräfte zu achten.",
    antwort: (t) => summeBetraege(t.szene.kraefte) * (sum(t.szene.kraefte) < 0 ? -1 : 1),
  },
  {
    art: "gleichgewicht",
    text: "„Der Körper ruht, also wirkt keine Kraft“: für die fehlende Kraft 0 N angegeben.",
    antwort: () => 0,
  },
  {
    art: "gleichgewicht",
    text: "Die Kästchen als Newton gezählt: die Länge der fehlenden Kraft ohne den Maßstab angegeben.",
    antwort: (t) => r9(Math.abs(t.szene.fehlt) / t.szene.massstab),
  },
  {
    art: "gleichgewicht",
    text: "Nur die Kräfte der Gegenseite ausgeglichen und die bekannte Kraft vergessen, die schon in die Richtung der fehlenden zeigt.",
    antwort: (t) => seitenSumme(t.szene.kraefte, t.szene.fehlt > 0 ? -1 : 1),
  },
  {
    art: "gegenkraft",
    text: "„Die Gegenkraft gleicht die Hand aus“: die Kraft der Hand auf A genommen, die am selben Körper angreift.",
    antwort: (t) => t.szene.hand,
  },
  {
    art: "gegenkraft",
    text: "„Der schwerere Körper drückt stärker“: die Gegenkraft nach der Masse der Körper verteilt.",
    antwort: (t) => r9((t.szene.kraft * t.szene.masseB) / t.szene.masseA),
  },
  {
    art: "gegenkraft",
    text: "Die Kästchen als Newton gezählt: die Länge des Pfeils von A auf B ohne den Maßstab angegeben.",
    antwort: (t) => r9(t.szene.kraft / t.szene.massstab),
  },
  {
    art: "reibung",
    text: "Den Reibungspfeil in Bewegungsrichtung gezeichnet, statt gegen sie.",
    antwort: (t) => -(t.richtig as number),
  },
  {
    art: "reibung",
    text: "Die Reibung aus der Tabelle für 4 kg genommen, ohne die Masse des Klotzes zu beachten.",
    antwort: (t) => -r9(reibungskraft(TABELLEN_MASSE, t.szene.boden) / t.szene.massstab),
  },
  {
    art: "reibung",
    text: "Die Reibung in Newton statt in Kästchen angegeben: den Maßstab nicht beachtet.",
    antwort: (t) => -reibungskraft(t.szene.masse, t.szene.boden),
  },
  {
    art: "parallelogramm",
    text: "Die Beträge der zwei Kräfte addiert, als zeigten sie in dieselbe Richtung.",
    antwort: (t) => Math.abs(t.szene.rechts) + Math.abs(t.szene.hoch),
  },
  {
    art: "parallelogramm",
    text: "Die Kästchen als Newton gezählt: die Länge der Diagonale ohne den Maßstab angegeben.",
    antwort: (t) => r9(Math.hypot(t.szene.rechts, t.szene.hoch) / t.szene.massstab),
  },
];

/** Die Antwort nach der ersten Alltagsregel der Art, ohne die Seite. */
export function naiv(task: Task): Answer {
  return (FEHLER.find((f) => f.art === task.art) as (typeof FEHLER)[number]).antwort(task);
}

/** Alle naiven Löser der Art (Alltagsregel, Kästchen als Newton, Dreisatz). Jeder liegt einzeln meist falsch. */
export function naiveLoeser(art: Art): ((task: Task) => Answer)[] {
  return FEHLER.filter((f) => f.art === art).map((f) => f.antwort);
}

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur für die Art dieser Aufgabe, sonst `undefined`. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  return FEHLER.map((f) => {
    if (f.art !== task.art) return undefined;
    const a = f.antwort(task);
    return check(task, a) ? undefined : a;
  });
}

const gleich = (task: Task, a: Answer, b: Answer): boolean =>
  typeof a === "number" && typeof b === "number"
    ? Math.abs(a - b) <= (task.art === "reibung" ? 0.1 : 0.5) && !check(task, a)
    : a === b;

/** Die Rückmeldung zu einer falschen Antwort: was nicht passt, ohne Zahlen und ohne die Lösung. */
export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const fehler = FEHLER.filter((f) => f.art === task.art);
  const treffer = fehler.findIndex((f) => gleich(task, answer, f.antwort(task)));
  switch (task.art) {
    case "pfeil":
      if (treffer === 0)
        return "Du hast die Zahl der Newton als Länge genommen. Lies am Maßstab ab, wie viele Newton ein Kästchen sind, und teile die Kraft dadurch.";
      if (treffer === 1)
        return "Sieh dir den Balken des Maßstabs genau an: Er reicht über mehr als ein Kästchen. Bestimme zuerst, wie viel ein einziges Kästchen ist.";
      return typeof answer === "number" && answer > (task.richtig as number)
        ? "Der Pfeil ist zu lang. Bestimme, wie viele Newton ein Kästchen ist, und teile die Kraft dadurch."
        : "Der Pfeil ist zu kurz. Bestimme, wie viele Newton ein Kästchen ist, und teile die Kraft dadurch.";
    case "ergebnis":
      if (treffer === 0)
        return "Du hast Kästchen gezählt, aber keine Newton angegeben. Rechne den Unterschied mit dem Maßstab in Newton um.";
      if (treffer === 1)
        return "So zieht nur eine Seite. Die Kräfte der Gegenseite nehmen etwas weg. Zähle die Kästchen nach rechts und nach links getrennt zusammen und bilde den Unterschied.";
      if (treffer === 2)
        return "Du hast alle Pfeile zusammengezählt. Kräfte in entgegengesetzte Richtungen ziehen sich voneinander ab.";
      if (typeof answer === "number" && task.richtig !== 0 && Math.abs(answer + (task.richtig as number)) <= 0.5)
        return "Die Richtung stimmt nicht. Die Gesamtkraft zeigt dorthin, wo die Pfeile zusammen länger sind, nicht dorthin, wo mehr Pfeile sind.";
      return "Miss jeden Pfeil in Kästchen. Zähle die Kästchen nach rechts und die nach links getrennt zusammen, bilde den Unterschied und rechne ihn mit dem Maßstab in Newton um.";
    case "gleichgewicht":
      if (treffer === 0)
        return "Der Körper ruht, aber nicht, weil keine Kraft wirkt. Es wirken Kräfte, und sie heben sich auf.";
      if (treffer === 1)
        return "Du hast Kästchen gezählt, aber keine Newton angegeben. Rechne mit dem Maßstab in Newton um.";
      if (treffer === 2)
        return "In die Richtung der fehlenden Kraft zeigt schon eine bekannte Kraft. Die fehlende muss nur noch ausgleichen, was dann übrig bleibt.";
      return "Zähle die Kästchen auf beiden Seiten zusammen. Die fehlende Kraft gleicht den Unterschied aus. Rechne ihn mit dem Maßstab in Newton um.";
    case "gegenkraft":
      if (treffer === 0)
        return "Die Hand drückt auf A. Diese Kraft und die gesuchte greifen beide an A an, sie sind kein Paar aus Kraft und Gegenkraft. Suche die Kraft, zu der die gesuchte gehört.";
      if (treffer === 1)
        return "Die Masse der Körper bestimmt nicht, wie groß die Gegenkraft ist. Lies auf der Seite nach, wie Kraft und Gegenkraft zusammenhängen.";
      if (treffer === 2)
        return "Du hast Kästchen gezählt, aber keine Newton angegeben. Rechne die Länge mit dem Maßstab in Newton um.";
      return "Suche die Kraft, die zur gesuchten das Paar bildet: Sie greift am anderen Körper an. Miss sie am Raster und rechne mit dem Maßstab um.";
    case "reibung":
      if (treffer === 0) return "Die Reibung bremst den Klotz: Sie zeigt der Bewegung entgegen.";
      if (treffer === 1)
        return "Die Tabelle auf der Seite gilt für einen Klotz von vier Kilogramm. Dieser Klotz hat eine andere Masse, und die Reibung wächst mit der Masse.";
      if (treffer === 2)
        return "Das ist die Reibung in Newton. Gefragt ist die Länge des Pfeils: Rechne mit dem Maßstab in Kästchen um.";
      return "Nimm die Reibung des Bodens aus der Tabelle und passe sie an die Masse des Klotzes an. Rechne dann mit dem Maßstab in Kästchen um, und überlege, wohin die Reibung zeigt.";
    default:
      if (treffer === 0)
        return "Die Kräfte zeigen nicht in dieselbe Richtung, darum darfst du ihre Beträge nicht addieren. Die Gesamtkraft ist die Diagonale des Rechtecks aus den zwei Kräften.";
      if (treffer === 1) return "Du hast die Diagonale in Kästchen angegeben. Rechne sie mit dem Maßstab in Newton um.";
      return "Zähle die Kästchen jeder Kraft am Raster. Die Gesamtkraft ist die Diagonale des Rechtecks; rechne sie mit dem Maßstab in Newton um.";
  }
}

const liste = (kraefte: number[], massstab: number): string =>
  kraefte.map((k) => `${zahl(Math.abs(k) / massstab, 1)} Kästchen ${richtungswort(k)}`).join(", ");

/** Der Maßstab als Text. */
const massstabText = (s: Szene): string =>
  s.balken === 1
    ? `Maßstab: ein Kästchen sind ${zahl(s.massstab, 2)} N.`
    : `Maßstab: ${s.balken} Kästchen sind ${zahl(s.massstab * s.balken, 2)} N.`;

/** Die Zeichnung als Text: die Zahlen der Aufgabe für Lesende ohne JavaScript und für den Tutor. */
export const angaben = (task: Task): string => {
  const s = task.szene;
  switch (task.art) {
    case "pfeil":
      return `Die Kraft ist ${zahl(s.kraft, 2)} N. ${massstabText(s)}`;
    case "ergebnis":
      return `An einem Körper ziehen ${s.kraefte.length} Kräfte in einer Linie. Die Pfeile sind ${liste(s.kraefte, s.massstab)} lang. ${massstabText(s)}`;
    case "gleichgewicht":
      return `Der Körper ruht. Die bekannten Pfeile sind ${liste(s.kraefte, s.massstab)} lang. Die fehlende Kraft zeigt ${richtungswort(s.fehlt)}. ${massstabText(s)}`;
    case "gegenkraft":
      return `Körper A hat ${zahl(s.masseA)} kg, Körper B ${zahl(s.masseB)} kg, sie stehen auf glattem Boden. Eine Hand schiebt A nach rechts, ihr Pfeil ist ${zahl(s.hand / s.massstab)} Kästchen lang. A schiebt B, der Pfeil der Kraft von A auf B ist ${zahl(s.kraft / s.massstab)} Kästchen lang. ${massstabText(s)} Gesucht ist die Kraft von B auf A.`;
    case "reibung":
      return `Ein Klotz von ${zahl(s.masse)} kg gleitet auf ${BODENNAME[s.boden]} nach rechts. ${massstabText(s)}`;
    default:
      return `Zwei Kräfte im rechten Winkel: ${zahl(Math.abs(s.rechts) / s.massstab)} Kästchen ${richtungswort(s.rechts)} und ${zahl(Math.abs(s.hoch) / s.massstab)} Kästchen ${s.hoch > 0 ? "nach oben" : "nach unten"}. ${massstabText(s)}`;
  }
};

export function show(answer: Answer, task?: Task, _props?: Props, _lang?: string): string {
  if (typeof answer === "string") return answer;
  if (task?.art === "pfeil") return `${zahl(answer, 2)} Kästchen`;
  if (task?.art === "reibung") return `${zahl(Math.abs(answer), 2)} Kästchen ${richtungswort(answer)}`;
  if (task?.art === "ergebnis") return answer === 0 ? "0 N" : `${zahl(Math.abs(answer), 2)} N ${richtungswort(answer)}`;
  return `${zahl(answer, 2)} N`;
}

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${props.frage} ${angaben(task)}`, solution: show(task.richtig, task) };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;

export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  return { angaben: angaben(task) };
}

const ABOUT: Record<Art, string> = {
  pfeil:
    "Eine Kraft in N steht an einem Körper, oben steht der Maßstab: ein Balken über 1, 2 oder 4 Kästchen mit seinem Wert in N. Das Kind stellt mit „+“ und „−“ die Länge des Pfeils in Kästchen ein.",
  ergebnis:
    "Drei bis fünf Kräfte ziehen in einer Linie an einem Körper, nach links und nach rechts. Die Pfeile tragen keine Zahl; ein Raster aus Kästchen und der Maßstab geben den Betrag. Das Kind gibt die Gesamtkraft an: Betrag in N und Richtung. Nach „Prüfen“ läuft der Körper in Echtzeit los.",
  gleichgewicht:
    "Ein Körper ruht, an ihm greifen Kräfte ohne Zahl an (Raster und Maßstab), eine ist nur als gestrichelter Pfeil mit Richtung gezeigt. Meist zeigt schon eine bekannte Kraft in ihre Richtung. Das Kind gibt den Betrag der fehlenden Kraft in N an.",
  gegenkraft:
    "Eine Hand schiebt Körper A, A schiebt Körper B auf glattem Boden; beide Pfeile ohne Zahl über einem Raster, mit Maßstab. Das Kind gibt die Kraft von B auf A in N an.",
  reibung:
    "Ein Klotz gleitet über einen Boden nach rechts; Boden, Masse und Maßstab stehen in der Zeichnung. Das Kind gibt die Länge des Reibungspfeils in Kästchen und seine Richtung an (Tabelle der Seite für 4 kg, an die Masse angepasst). Nach „Prüfen“ gleitet der Klotz in Echtzeit bis zum Halt.",
  parallelogramm:
    "Zwei Kräfte im rechten Winkel auf einem Raster, ohne Zahl an den Pfeilen, mit Maßstab. Das Kind gibt den Betrag der Gesamtkraft in N an.",
};

export const about = {
  task: Object.values(ABOUT).join(" Oder: "),
  answer: "Eine Zahl (Länge in Kästchen oder Betrag in N; bei Gesamtkraft und Reibung mit Richtung); danach „Prüfen“.",
  correct:
    "Richtig ist, was die Rechnung für die gezeigte Zeichnung ergibt: Länge = Kraft : Maßstab, Gesamtkraft = Unterschied der Kräfte in einer Linie, Gegenkraft gleich groß wie die Kraft, zu der sie gehört, Reibung = Wert der Tabelle mal Masse durch 4 kg, gegen die Bewegung, Diagonale des Kräfterechtecks.",
  mistakes: FEHLER.map((f) => f.text),
};
