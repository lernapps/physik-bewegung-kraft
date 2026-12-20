// Die Logik von KraefteAufgabe.vue: sieben Aufgabenarten zu Kraftpfeilen. Rein und deterministisch: gleicher Seed,
// gleiche Aufgabe. Die Zahlen einer Aufgabe stehen in der Zeichnung (Maßstab, Beträge an den Pfeilen, Raster, Boden),
// nicht im Aufgabentext. Gerechnet wird mit Mechanik.ts (Reibungszahlen, g, Ablauf) und Kraefte.ts.
import { BODENNAME, REIBUNGSZAHL, ORTSFAKTOR, wahl, zahl, zufall } from "./Mechanik.ts";
import type { Boden } from "./Mechanik.ts";

export type Art = "pfeil" | "ergebnis" | "gleichgewicht" | "gegenkraft" | "angriff" | "reibung" | "parallelogramm";

export interface Props {
  art: Art;
  /** Die Frage über der Zeichnung. */
  frage: string;
}

/** Eine Zahl (Länge in Kästchen, Kraft in N, mit Vorzeichen: rechts positiv) oder die gewählte Option. */
export type Answer = string | number;

/** Ein Pfeil zur Wahl bei der Reibung: Richtung (1 nach rechts, −1 nach links) und Länge als Kraft. */
export interface Kandidat {
  id: string;
  art: "richtig" | "naiv" | "andereL" | "andereR";
  richtung: 1 | -1;
  kraft: number;
}

/** Die Zeichnung einer Aufgabe. */
export interface Szene {
  /** Wie viel N ein Kästchen ist, und wie viele Pixel es in der Zeichnung hat. */
  massstab: number;
  einheit: number;
  /** ergebnis, gleichgewicht: die Kräfte am Körper in N, rechts positiv; `fehlt`: die gesuchte Kraft (nur ihre Richtung ist bekannt). */
  kraefte: number[];
  fehlt: number;
  /** Masse des Körpers in kg (ergebnis: bestimmt die Beschleunigung nach „Prüfen“). */
  masse: number;
  /** gegenkraft, angriff: Massen der Körper A und B, wer drückt und mit welcher Kraft. */
  masseA: number;
  masseB: number;
  drueckt: "A" | "B";
  kraft: number;
  /** reibung: Boden, Anfangstempo in m/s und die Pfeile zur Wahl. */
  boden: Boden;
  v0: number;
  kandidaten: Kandidat[];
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
  kraefte: [],
  fehlt: 0,
  masse: 50,
  masseA: 0,
  masseB: 0,
  drueckt: "A",
  kraft: 0,
  boden: "holz",
  v0: 0,
  kandidaten: [],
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
/** Die Kraft mit dem größten Betrag, mit Vorzeichen; bei Gleichstand die erste. */
const groesste = (xs: number[]): number => xs.reduce((m, x) => (Math.abs(x) > Math.abs(m) ? x : m), xs[0] ?? 0);
const summeBetraege = (xs: number[]): number => sum(xs.map(Math.abs));
const richtungswort = (x: number): string => (x > 0 ? "nach rechts" : "nach links");

// ---------------------------------------------------------------------------------------------------------------
// pfeil: die Länge eines Kraftpfeils nach Maßstab

const MASSSTAEBE = [2, 4, 5, 10, 20, 25];
const LAENGEN = [2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8];

function pfeil(seed: number): Task {
  const i = nummer(seed, MASSSTAEBE.length * LAENGEN.length);
  const massstab = MASSSTAEBE[i % MASSSTAEBE.length] as number;
  const laenge = LAENGEN[Math.floor(i / MASSSTAEBE.length)] as number;
  const F = massstab * laenge;
  return {
    art: "pfeil",
    szene: szene({ massstab, einheit: 28, kraft: F }),
    richtig: laenge,
    eingabe: "laenge",
    optionen: [],
    einheit: "Kästchen",
    daten: { F, massstab },
    fall: `massstab-${massstab}`,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Kräfte in einer Linie: ergebnis und gleichgewicht

const BETRAEGE = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];

/** Zwei Kräfte gegeneinander, verschieden groß, Unterschied höchstens 50 N: [links, rechts]. */
function zwei(next: () => number): number[] {
  for (let i = 0; i < 200; i++) {
    const a = wahl(next, BETRAEGE.slice(1));
    const b = wahl(next, BETRAEGE.slice(1));
    if (a !== b && Math.abs(a - b) <= 50) return [-a, b];
  }
  return [-40, 70];
}

/** Drei Kräfte: zwei nach rechts, eine nach links, alle verschieden groß, Gesamtkraft zwischen 10 und 50 N. */
function drei(next: () => number): number[] {
  for (let i = 0; i < 400; i++) {
    const a = wahl(next, BETRAEGE.slice(0, 6));
    const b = wahl(next, BETRAEGE.slice(0, 6));
    const c = wahl(next, BETRAEGE.slice(2));
    const net = a + b - c;
    if (new Set([a, b, c]).size === 3 && Math.abs(net) >= 10 && Math.abs(net) <= 50) return [a, b, -c];
  }
  return [30, 40, -60];
}

/** Die Kräfte der Art „ergebnis“ je Fall; links/rechts wird nach dem Zufall gespiegelt. */
const ERGEBNIS_FAELLE = ["zwei", "drei", "gleich", "zwei", "drei", "zwei"];

function kraefteListe(next: () => number, fall: string): number[] {
  const a = wahl(next, BETRAEGE.slice(1));
  const liste = fall === "drei" ? drei(next) : fall === "gleich" ? [-a, a] : zwei(next);
  return next() < 0.5 ? liste.map((x) => -x) : liste;
}

function ergebnis(seed: number): Task {
  const next = folge(seed);
  const fall = ERGEBNIS_FAELLE[(seed - 1) % ERGEBNIS_FAELLE.length] ?? "zwei";
  const kraefte = kraefteListe(next, fall);
  const net = sum(kraefte);
  return {
    art: "ergebnis",
    szene: szene({ kraefte }),
    richtig: net,
    eingabe: "betrag",
    optionen: [],
    einheit: "N",
    daten: { n: kraefte.length, summe: net },
    fall,
  };
}

const GLEICHGEWICHT_FAELLE = ["zwei", "drei", "zwei", "zwei", "drei"];

function gleichgewicht(seed: number): Task {
  const next = folge(seed);
  const fall = GLEICHGEWICHT_FAELLE[(seed - 1) % GLEICHGEWICHT_FAELLE.length] ?? "zwei";
  const kraefte = kraefteListe(next, fall);
  const fehlt = -sum(kraefte);
  return {
    art: "gleichgewicht",
    szene: szene({ kraefte, fehlt }),
    richtig: Math.abs(fehlt),
    eingabe: "zahl",
    optionen: [],
    einheit: "N",
    daten: { n: kraefte.length, fehlt },
    fall,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// gegenkraft und angriff: zwei Körper, A drückt B oder B drückt A

/** [Masse des drückenden Körpers, Masse des gedrückten]: nie gleich schwer. */
const MASSENPAARE: readonly (readonly [number, number])[] = [
  [2, 4],
  [3, 6],
  [1, 2],
  [2, 6],
  [1, 3],
  [1, 4],
  [4, 2],
  [6, 3],
  [2, 1],
  [6, 2],
  [3, 1],
  [4, 1],
];
const KRAEFTE_PAAR = [20, 30, 40, 60, 80];

function koerperPaar(seed: number, art: "gegenkraft" | "angriff"): Task {
  const next = folge(seed);
  const [mx, my] = wahl(next, MASSENPAARE) as readonly [number, number];
  const F = wahl(next, KRAEFTE_PAAR);
  const drueckt = next() < 0.5 ? "A" : "B";
  const masseA = drueckt === "A" ? mx : my;
  const masseB = drueckt === "A" ? my : mx;
  const s = szene({ masseA, masseB, drueckt, kraft: F });
  const daten = { F, mx, my, drueckt };
  if (art === "gegenkraft")
    return {
      art,
      szene: s,
      richtig: F,
      eingabe: "zahl",
      optionen: [],
      einheit: "N",
      daten,
      fall: mx < my ? "leicht-drueckt" : "schwer-drueckt",
    };
  return {
    art,
    szene: s,
    richtig: drueckt,
    eingabe: "wahl",
    optionen: [
      { wert: "A", text: "Am Körper A" },
      { wert: "B", text: "Am Körper B" },
    ],
    einheit: "",
    daten,
    fall: drueckt,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// reibung: welcher Pfeil ist die Reibungskraft?

const BODEN3: Boden[] = ["eis", "holz", "gummi"];
const REIB_MASSEN = [2, 3, 4, 5, 6, 8, 10];
const REIB_MASSSTAEBE = [1, 2, 5, 10, 20];
/** Das Anfangstempo in m/s, bei dem der Klotz in etwa 1,5 bis 4 s anhält: v0 = μ · g · t. */
const ANFANGSTEMPO: Record<Boden, number> = { ohne: 0, eis: 2, holz: 5, gummi: 9 };
const IDS = ["A", "B", "C", "D"];

/** Die Reibungskraft auf dem Boden in N. */
export const reibungskraft = (masse: number, boden: Boden): number => REIBUNGSZAHL[boden] * masse * ORTSFAKTOR.erde;

interface Kombi {
  masse: number;
  massstab: number;
  anderer: Boden;
}

/** Alle Massen, Maßstäbe und anderen Böden, bei denen alle Pfeile zwischen 0,75 und 7 Kästchen lang sind und sich unterscheiden. */
function kombinationen(boden: Boden): Kombi[] {
  const liste: Kombi[] = [];
  for (const anderer of BODEN3.filter((b) => b !== boden))
    for (const masse of REIB_MASSEN)
      for (const massstab of REIB_MASSSTAEBE) {
        const a = reibungskraft(masse, boden) / massstab;
        const b = reibungskraft(masse, anderer) / massstab;
        if ([a, b].every((l) => l >= 0.75 && l <= 7) && Math.abs(a - b) >= 1) liste.push({ masse, massstab, anderer });
      }
  return liste;
}

function mischen<T>(next: () => number, liste: readonly T[]): T[] {
  const kopie = [...liste];
  for (let i = kopie.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [kopie[i], kopie[j]] = [kopie[j] as T, kopie[i] as T];
  }
  return kopie;
}

function reibung(seed: number): Task {
  const next = folge(seed);
  const boden = BODEN3[(seed - 1) % BODEN3.length] ?? "holz";
  const { masse, massstab, anderer } = wahl(next, kombinationen(boden));
  const eigene = reibungskraft(masse, boden);
  const andere = reibungskraft(masse, anderer);
  const rohe: Omit<Kandidat, "id">[] = [
    { art: "richtig", richtung: -1, kraft: eigene },
    { art: "naiv", richtung: 1, kraft: eigene },
    { art: "andereL", richtung: -1, kraft: andere },
    { art: "andereR", richtung: 1, kraft: andere },
  ];
  const kandidaten = mischen(next, rohe).map((k, i) => ({ ...k, id: IDS[i] ?? "A" }));
  return {
    art: "reibung",
    szene: szene({ massstab, einheit: 18, masse, boden, v0: ANFANGSTEMPO[boden], kandidaten }),
    richtig: (kandidaten.find((k) => k.art === "richtig") as Kandidat).id,
    eingabe: "wahl",
    optionen: IDS.map((id) => ({ wert: id, text: `Pfeil ${id}` })),
    einheit: "",
    daten: { boden: BODENNAME[boden], masse, massstab, eigene },
    fall: boden,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// parallelogramm: zwei Kräfte im rechten Winkel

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
    richtig: Math.round(betrag * 1e9) / 1e9,
    eingabe: "zahl",
    optionen: [],
    einheit: "N",
    daten: { rechts, hoch },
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
      return koerperPaar(seed, "gegenkraft");
    case "angriff":
      return koerperPaar(seed, "angriff");
    case "reibung":
      return reibung(seed);
    case "parallelogramm":
      return parallelogramm(seed);
    default:
      return pfeil(seed);
  }
}

/** Ob die Antwort richtig ist: Optionen genau, Zahlen auf 0,5 N (die Länge des Pfeils auf 0,01 Kästchen) genau. */
export function check(task: Task, answer: Answer): boolean {
  if (typeof task.richtig === "string") return answer === task.richtig;
  if (typeof answer !== "number" || !Number.isFinite(answer)) return false;
  return Math.abs(answer - task.richtig) <= (task.art === "pfeil" ? 0.01 : 0.5);
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (typeof task.richtig === "number") {
    if (task.art === "ergebnis") return task.richtig === 0 ? 10 : -task.richtig;
    return task.richtig + (task.art === "pfeil" ? 1.5 : 10);
  }
  return (task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "A") as Answer;
}

const kandidat = (task: Task, art: Kandidat["art"]): Kandidat | undefined =>
  task.szene.kandidaten.find((k) => k.art === art);

/** Die Antwort nach der Alltagsregel, ohne die Seite: siehe die Fehlvorstellungen in `about.mistakes`. */
export function naiv(task: Task): Answer {
  const s = task.szene;
  const d = task.daten;
  switch (task.art) {
    // Pfeil so lang wie die Zahl der Newton: der Maßstab bleibt unbeachtet
    case "pfeil":
      return s.kraft;
    // die größere Mannschaft gewinnt mit ihrer ganzen Kraft
    case "ergebnis":
      return groesste(s.kraefte);
    // der Körper ruht, also wirkt keine Kraft
    case "gleichgewicht":
      return 0;
    // der größere Körper drückt stärker: die Gegenkraft wächst mit der Masse
    case "gegenkraft":
      return (s.kraft * Number(d["my"])) / Number(d["mx"]);
    // die Gegenkraft hebt die Kraft auf: sie greift am selben Körper an
    case "angriff":
      return s.drueckt === "A" ? "B" : "A";
    // die Reibung zeigt in Bewegungsrichtung
    case "reibung":
      return kandidat(task, "naiv")?.id ?? "A";
    // die Beträge werden addiert
    default:
      return Math.abs(s.rechts) + Math.abs(s.hoch);
  }
}

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur für die Art dieser Aufgabe, sonst `undefined`. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  const s = task.szene;
  const fehler: [Art, Answer | undefined][] = [
    ["pfeil", naiv(task)],
    ["ergebnis", groesste(s.kraefte)],
    ["ergebnis", summeBetraege(s.kraefte)],
    ["gleichgewicht", 0],
    ["gleichgewicht", summeBetraege(s.kraefte)],
    ["gegenkraft", naiv(task)],
    ["angriff", naiv(task)],
    ["reibung", kandidat(task, "naiv")?.id],
    ["reibung", kandidat(task, "andereL")?.id],
    ["parallelogramm", naiv(task)],
  ];
  return fehler.map(([art, antwort]) =>
    art === task.art && antwort !== undefined && !check(task, antwort) ? antwort : undefined,
  );
}

/** Die Rückmeldung zu einer falschen Antwort: was nicht passt, ohne Zahlen und ohne die Lösung. */
export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const s = task.szene;
  switch (task.art) {
    case "pfeil":
      if (answer === s.kraft)
        return "Du hast die Zahl der Newton als Länge genommen. Lies am Maßstab ab, wie viele Newton ein Kästchen sind, und teile die Kraft dadurch.";
      return typeof answer === "number" && answer > (task.richtig as number)
        ? "Der Pfeil ist zu lang. Teile die Kraft durch die Newton, die ein Kästchen hat."
        : "Der Pfeil ist zu kurz. Teile die Kraft durch die Newton, die ein Kästchen hat.";
    case "ergebnis":
      if (answer === groesste(s.kraefte) && task.richtig !== answer)
        return "So zieht nur eine Seite. Die Kräfte der Gegenseite nehmen etwas weg. Zähle die Kräfte nach rechts und die nach links getrennt zusammen und bilde den Unterschied.";
      if (answer === summeBetraege(s.kraefte))
        return "Du hast alle Beträge addiert. Kräfte in entgegengesetzte Richtungen ziehen sich voneinander ab.";
      if (typeof answer === "number" && task.richtig !== 0 && answer === -(task.richtig as number))
        return "Die Richtung stimmt nicht. Die Gesamtkraft zeigt dorthin, wo die Kräfte zusammen stärker sind.";
      return "Zähle die Kräfte nach rechts zusammen und die nach links. Die Gesamtkraft ist der Unterschied, in Richtung der größeren Summe.";
    case "gleichgewicht":
      if (answer === 0)
        return "Der Körper ruht, aber nicht, weil keine Kraft wirkt. Es wirken Kräfte, und sie heben sich auf.";
      if (answer === summeBetraege(s.kraefte))
        return "Du hast alle gezeigten Beträge addiert. Die fehlende Kraft muss das ausgleichen, was die gezeigten Kräfte zusammen übrig lassen.";
      return "Bilde die Gesamtkraft der gezeigten Kräfte. Die fehlende Kraft muss sie genau ausgleichen.";
    case "gegenkraft":
      if (answer === naiv(task))
        return "Die Masse der Körper bestimmt nicht, wie groß die Gegenkraft ist. Lies auf der Seite nach, wie Kraft und Gegenkraft zusammenhängen.";
      return "Überlege, wie Kraft und Gegenkraft zusammenhängen. Lies es auf der Seite nach.";
    case "angriff":
      return "Überlege, wer die Gegenkraft ausübt. Hebt sie die Kraft auf, wenn beide am selben Körper angreifen? Dann könnte sich kein Körper in Bewegung setzen.";
    case "reibung": {
      const k = s.kandidaten.find((x) => x.id === answer);
      if (k?.art === "andereL")
        return "Die Richtung stimmt. Die Länge gehört aber zu einem anderen Boden. Die Reibungskraft ist die Reibungszahl des Bodens mal die Gewichtskraft.";
      return "Die Reibung bremst den Klotz: sie zeigt der Bewegung entgegen. Außerdem hängt ihre Länge vom Boden ab.";
    }
    default:
      if (answer === naiv(task))
        return "Die Kräfte zeigen nicht in dieselbe Richtung, darum darfst du ihre Beträge nicht addieren. Die Gesamtkraft ist die Diagonale des Rechtecks aus den zwei Kräften.";
      return "Die Gesamtkraft ist die Diagonale des Rechtecks aus den zwei Kräften. Rechne sie aus oder miss sie am Raster.";
  }
}

const liste = (kraefte: number[]): string =>
  kraefte.map((k) => `${zahl(Math.abs(k))} N ${richtungswort(k)}`).join(", ");

/** Die Zeichnung als Text: die Zahlen der Aufgabe für Lesende ohne JavaScript und für den Tutor. */
const lang = (task: Task): string => {
  const s = task.szene;
  const d = task.daten;
  switch (task.art) {
    case "pfeil":
      return `Die Kraft ist ${zahl(s.kraft)} N. Ein Kästchen sind ${zahl(s.massstab)} N.`;
    case "ergebnis":
      return `Am Körper ziehen ${s.kraefte.length} Kräfte in einer Linie: ${liste(s.kraefte)}. Ein Kästchen sind ${zahl(s.massstab)} N.`;
    case "gleichgewicht":
      return `Der Körper ruht. Bekannte Kräfte: ${liste(s.kraefte)}. Die fehlende Kraft zeigt ${richtungswort(s.fehlt)}.`;
    case "gegenkraft":
      return `Körper A hat ${zahl(s.masseA)} kg, Körper B ${zahl(s.masseB)} kg. ${String(d["drueckt"])} drückt ${s.drueckt === "A" ? "B" : "A"} mit ${zahl(s.kraft)} N. Gesucht ist die Gegenkraft.`;
    case "angriff":
      return `Körper A hat ${zahl(s.masseA)} kg, Körper B ${zahl(s.masseB)} kg. ${String(d["drueckt"])} drückt ${s.drueckt === "A" ? "B" : "A"} mit ${zahl(s.kraft)} N. Gesucht ist der Körper, an dem die Gegenkraft angreift.`;
    case "reibung": {
      const pfeile = s.kandidaten
        .map((k) => `Pfeil ${k.id}: ${zahl(k.kraft / s.massstab)} Kästchen nach ${k.richtung > 0 ? "rechts" : "links"}`)
        .join("; ");
      return `Ein Klotz von ${zahl(s.masse)} kg gleitet auf ${BODENNAME[s.boden]} nach rechts. Ein Kästchen sind ${zahl(s.massstab)} N. ${pfeile}.`;
    }
    default:
      return `Zwei Kräfte im rechten Winkel: ${zahl(Math.abs(s.rechts))} N ${richtungswort(s.rechts)} und ${zahl(Math.abs(s.hoch))} N ${s.hoch > 0 ? "nach oben" : "nach unten"}. Ein Kästchen sind ${zahl(s.massstab)} N.`;
  }
};

export function show(answer: Answer, task?: Task, _props?: Props, _lang?: string): string {
  if (typeof answer === "string") return task?.art === "reibung" ? `Pfeil ${answer}` : `Körper ${answer}`;
  if (task?.art === "pfeil") return `${zahl(answer, 2)} Kästchen`;
  if (task?.art === "ergebnis") return answer === 0 ? "0 N" : `${zahl(Math.abs(answer))} N ${richtungswort(answer)}`;
  return `${zahl(answer, 2)} N`;
}

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${props.frage} ${lang(task)}`, solution: show(task.richtig, task) };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;

export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  return { angaben: lang(task) };
}

const ABOUT: Record<Art, string> = {
  pfeil:
    "Eine Kraft in N steht an einem Körper, im Bild steht der Maßstab (1 Kästchen sind soundso viele N). Das Kind stellt mit „+“ und „−“ die Länge des Pfeils in Kästchen ein.",
  ergebnis:
    "Zwei bis drei Kräfte ziehen in einer Linie an einem Körper, jeder Pfeil trägt seinen Betrag. Das Kind gibt die Gesamtkraft an: Betrag in N und Richtung (rechts oder links). Nach „Prüfen“ läuft der Körper in Echtzeit los.",
  gleichgewicht:
    "Ein Körper ruht, an ihm greifen Kräfte an, eine ist nur als gestrichelter Pfeil mit Richtung gezeigt. Das Kind gibt den Betrag der fehlenden Kraft in N an.",
  gegenkraft:
    "Zwei Körper mit verschiedener Masse berühren sich, einer drückt den anderen mit einer Kraft. Das Kind gibt den Betrag der Gegenkraft in N an.",
  angriff:
    "Zwei Körper mit verschiedener Masse berühren sich, einer drückt den anderen. Das Kind wählt, an welchem Körper die Gegenkraft angreift.",
  reibung:
    "Ein Klotz gleitet über einen Boden. Vier Pfeile (A bis D) zeigen verschiedene Richtungen und Längen. Das Kind wählt die Reibungskraft. Nach „Prüfen“ gleitet der Klotz in Echtzeit bis zum Halt.",
  parallelogramm:
    "Zwei Kräfte im rechten Winkel auf einem Raster, an jedem Pfeil steht sein Betrag. Das Kind gibt den Betrag der Gesamtkraft in N an.",
};

export const about = {
  task: Object.values(ABOUT).join(" Oder: "),
  answer:
    "Eine Zahl (Länge in Kästchen, Betrag in N, bei der Gesamtkraft mit Richtung) oder eine Auswahl; danach „Prüfen“.",
  correct:
    "Richtig ist, was die Rechnung für die gezeigte Zeichnung ergibt: Länge = Kraft : Maßstab, Gesamtkraft = Unterschied der Kräfte in einer Linie, Gegenkraft gleich groß am anderen Körper, Reibung = Reibungszahl · Gewichtskraft gegen die Bewegung, Diagonale des Kräfterechtecks.",
  mistakes: [
    "Die Zahl der Newton als Länge in Kästchen genommen: den Maßstab nicht beachtet.",
    "Die größte Kraft als Gesamtkraft genommen: „wer stärker zieht, gewinnt mit seiner ganzen Kraft“.",
    "Alle Beträge addiert, ohne auf die Richtung der Kräfte zu achten.",
    "„Der Körper ruht, also wirkt keine Kraft“: für die fehlende Kraft 0 N angegeben.",
    "Die Beträge aller gezeigten Kräfte addiert, statt die fehlende Kraft als Ausgleich der Gesamtkraft zu bestimmen.",
    "„Der größere Körper drückt stärker“: die Gegenkraft nach der Masse der Körper verteilt.",
    "„Die Gegenkraft hebt die Kraft auf“: sie am selben Körper angesetzt, an dem die Kraft schon angreift.",
    "Den Reibungspfeil in Bewegungsrichtung gewählt, statt gegen sie.",
    "Die Richtung gegen die Bewegung gewählt, aber die Länge eines anderen Bodens: die Reibungszahl des Bodens nicht beachtet.",
    "Die Beträge der zwei Kräfte addiert, als zeigten sie in dieselbe Richtung.",
  ],
};
