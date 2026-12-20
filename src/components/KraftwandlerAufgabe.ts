// Die Logik von KraftwandlerAufgabe.vue: Aufgaben zu Wippe, Hebel, Rollen und Flaschenzug. Rein und deterministisch:
// gleicher Seed, gleiche Aufgabe. Die Prüfung rechnet mit WandlerRechnung.ts, wie die Anzeige. Die Zahlen einer Aufgabe stehen
// in der Zeichnung (Masse, Platz, Skala, Last, Zugkraft), nicht im Aufgabentext.
import { moment, seileFuer } from "./WandlerRechnung.ts";
import { wahl, zahl, zufall } from "./Mechanik.ts";

export type Art = "wippe" | "hebel" | "seile" | "seilweg" | "rolle";

export interface Props {
  art: Art;
  /** Die Frage über der Zeichnung. */
  frage: string;
}

export type Answer = string | number;

/** Die Zeichnung der Aufgabe: die Props von Kraftwandler.vue. */
export interface Bild {
  name: string;
  art: "wippe" | "hebel" | "feste-rolle" | "lose-rolle" | "flaschenzug";
  massLinks?: number;
  platzLinks?: number;
  massRechts?: number;
  platzRechts?: number;
  wahlPlatz?: number | undefined;
  rechtsDa?: boolean;
  last?: number;
  hebelarmLast?: number;
  hebelarmKraft?: number;
  seile?: number;
  zugMax?: number;
  ziel?: number;
  maxZug?: number;
  kraft?: number | undefined;
  bis?: number;
  richtung?: "unten" | "schraeg";
  zeigen: string[];
}

export interface Task {
  art: Art;
  bild: Bild;
  richtig: Answer;
  /** platz: ein Platz von 1 bis 5; zahl: eine Zahl; wahl: eine Auswahl. */
  eingabe: "platz" | "zahl" | "wahl";
  optionen: { wert: string; text: string }[];
  einheit: string;
  /** Die Zahlen der Aufgabe für den Tutor und die Rückmeldung. */
  daten: Record<string, number | string>;
  fall: string;
}

const NAMEN = ["Lisa", "Ben"];
const rund = (x: number): number => Math.round(x * 100) / 100;

// ---------------------------------------------------------------------------------------------------------------
// Wippe: Bens Platz im Gleichgewicht. Masse mal Platz muss links und rechts gleich sein; genau ein Platz passt.

const MASSEN = [15, 18, 20, 24, 25, 28, 30, 32, 35, 36, 40, 42, 45, 48, 50, 54, 60];
const WIPPEN = MASSEN.flatMap((mL) =>
  [1, 2, 3, 4, 5].flatMap((pL) =>
    MASSEN.flatMap((mR) => {
      const pR = (mL * pL) / mR;
      return Number.isInteger(pR) && pR >= 1 && pR <= 5 && pR !== pL && mR !== mL ? [{ mL, pL, mR, pR }] : [];
    }),
  ),
);

function wippe(seed: number): Task {
  const next = zufall(seed);
  // der gesuchte Platz läuft durch 1 bis 5, damit jeder vorkommt
  const ziel = ((seed - 1) % 5) + 1;
  const w = wahl(
    next,
    WIPPEN.filter((x) => x.pR === ziel),
  );
  return {
    art: "wippe",
    bild: {
      name: `Eine Wippe. ${NAMEN[0]} (${zahl(w.mL)} kg) sitzt auf Platz ${w.pL}. ${NAMEN[1]} (${zahl(w.mR)} kg) steht daneben und setzt sich auf einen Platz auf der anderen Seite.`,
      art: "wippe",
      massLinks: w.mL,
      platzLinks: w.pL,
      massRechts: w.mR,
      rechtsDa: false,
      zeigen: [],
    },
    richtig: w.pR,
    eingabe: "platz",
    optionen: [],
    einheit: "",
    daten: { mL: w.mL, pL: w.pL, mR: w.mR },
    fall: w.mR > w.mL ? "ben-schwerer" : "ben-leichter",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Hebel: die nötige Kraft aus Last, Lastarm und Kraftarm. F · Kraftarm = Last · Lastarm.

const LASTARME = [2, 3, 4, 5, 6, 8, 12, 15]; // in Zehntelmetern
const KRAFTARME = [2, 3, 4, 5, 6, 8, 10, 12, 15, 20];
const LASTEN = [30, 40, 45, 60, 75, 90, 120, 150, 180];
const HEBEL = LASTARME.flatMap((la) =>
  KRAFTARME.flatMap((ka) =>
    LASTEN.flatMap((L) => {
      const F = (L * la) / ka;
      const ok =
        la !== ka && la !== 10 && Number.isInteger(F) && F >= 10 && F <= 300 && Math.max(la / ka, ka / la) <= 5;
      return ok ? [{ la: la / 10, ka: ka / 10, L, F }] : [];
    }),
  ),
);

function hebel(seed: number): Task {
  const next = zufall(seed);
  const h = wahl(next, HEBEL);
  return {
    art: "hebel",
    bild: {
      name: "Ein Hebel mit Drehpunkt in der Mitte. Links hängt eine Last, rechts drückt die gesuchte Kraft nach unten.",
      art: "hebel",
      last: h.L,
      hebelarmLast: h.la,
      hebelarmKraft: h.ka,
      zeigen: [],
    },
    richtig: h.F,
    eingabe: "zahl",
    optionen: [],
    einheit: "N",
    daten: { L: h.L, la: h.la, ka: h.ka },
    fall: h.F > h.L ? "kraft-groesser" : "kraft-kleiner",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Seile: wie viele tragende Seile braucht das Kind mindestens? Zugkraft = Last : Seile ≤ größte Zugkraft.

const ZUEGE = [50, 60, 80, 100, 120, 150, 200];
const SEILE_FAELLE = Array.from({ length: 6 }, (_, i) => i + 1).flatMap((n) =>
  ZUEGE.flatMap((Z) =>
    [0.1, 0.2, 0.3, 0.4, 0.6, 0.7, 0.8, 0.9]
      .map((f) => ({ n, Z, L: Math.round((Z * (n - 1 + f)) / 5) * 5 }))
      .filter((x) => x.L > 0 && seileFuer(x.L, x.Z) === x.n && x.L % x.Z !== 0 && (x.n > 1 || x.L >= 0.6 * x.Z)),
  ),
);

function seile(seed: number): Task {
  const next = zufall(seed);
  const n = ((seed - 1) % 6) + 1;
  const s = wahl(
    next,
    SEILE_FAELLE.filter((x) => x.n === n),
  );
  return {
    art: "seile",
    bild: {
      name: `Eine Kiste mit ${zahl(s.L)} N Gewicht soll an einem Flaschenzug mit bis zu sechs Seilen hochgezogen werden. Das Kind schafft höchstens ${zahl(s.Z)} N Zugkraft.`,
      art: "flaschenzug",
      last: s.L,
      seile: 6,
      maxZug: s.Z,
      zugMax: 2,
      zeigen: [],
    },
    richtig: s.n,
    eingabe: "zahl",
    optionen: [],
    einheit: "Seile",
    daten: { L: s.L, Z: s.Z },
    fall: s.n === 1 ? "ohne-kraftgewinn" : "mit-kraftgewinn",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Seilweg: n tragende Seile, die Kiste soll h m steigen: Seilweg = n · h.

const HOEHEN = [0.4, 0.5, 0.6, 0.8, 1, 1.2];

function seilweg(seed: number): Task {
  const next = zufall(seed);
  const n = ((seed - 1) % 5) + 2;
  const h = wahl(
    next,
    HOEHEN.filter((x) => n * x <= 6),
  );
  const L = wahl(next, [200, 300, 400, 500, 600]);
  return {
    art: "seilweg",
    bild: {
      name: `Ein Flaschenzug mit ${n} tragenden Seilen. Die Kiste soll ${zahl(h, 2)} m steigen.`,
      art: "flaschenzug",
      last: L,
      seile: n,
      ziel: h,
      zugMax: Math.ceil(n * h + 0.5),
      zeigen: ["lineale", "marken"],
    },
    richtig: rund(n * h),
    eingabe: "zahl",
    optionen: [],
    einheit: "m",
    daten: { n, h, L },
    fall: `seile-${n}`,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Rolle: feste oder lose Rolle, welche Kraft braucht man?

const ROLLE_OPTIONEN = [
  { wert: "gleich", text: "So groß wie die Last" },
  { wert: "halb", text: "Halb so groß wie die Last" },
  { wert: "doppelt", text: "Doppelt so groß wie die Last" },
  { wert: "richtung", text: "Das hängt davon ab, in welche Richtung man zieht" },
];
const ROLLE_FAELLE = ["feste", "lose", "feste-schraeg", "feste", "feste-schraeg", "lose", "feste", "feste"];

function rolle(seed: number): Task {
  const next = zufall(seed);
  const fall = ROLLE_FAELLE[(seed - 1) % ROLLE_FAELLE.length] ?? "feste";
  const L = wahl(next, [30, 40, 50, 60, 70, 80, 90, 100, 120, 150, 180, 200, 250, 300]);
  const lose = fall === "lose";
  return {
    art: "rolle",
    bild: {
      name: lose
        ? `Eine Kiste (${zahl(L)} N) hängt an einer losen Rolle. Das Seil ist an der Decke befestigt und läuft über eine feste Rolle zur Hand.`
        : `Eine Kiste (${zahl(L)} N) hängt an einem Seil, das über eine feste Rolle zur Hand läuft${fall === "feste-schraeg" ? ", schräg nach unten gezogen" : ""}.`,
      art: lose ? "lose-rolle" : "feste-rolle",
      last: L,
      richtung: fall === "feste-schraeg" ? "schraeg" : "unten",
      zugMax: 2,
      zeigen: ["lineale", "marken"],
    },
    richtig: lose ? "halb" : "gleich",
    eingabe: "wahl",
    optionen: ROLLE_OPTIONEN,
    einheit: "",
    daten: { L, fall },
    fall,
  };
}

// ---------------------------------------------------------------------------------------------------------------

/** Die Aufgabe zu einer Nummer. */
export function generate(seed: number, props?: Props): Task {
  switch (props?.art ?? "wippe") {
    case "hebel":
      return hebel(seed);
    case "seile":
      return seile(seed);
    case "seilweg":
      return seilweg(seed);
    case "rolle":
      return rolle(seed);
    default:
      return wippe(seed);
  }
}

/** Ob die Antwort richtig ist. Zahlen: innerhalb der Toleranz der Art; Plätze und Seile sind ganze Zahlen. */
export function check(task: Task, answer: Answer): boolean {
  if (typeof task.richtig === "string") return answer === task.richtig;
  if (typeof answer !== "number" || !Number.isFinite(answer)) return false;
  if (task.art === "wippe" || task.art === "seile") return answer === task.richtig;
  return Math.abs(answer - task.richtig) <= 0.05;
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (task.art === "wippe") return (Number(task.richtig) % 5) + 1;
  if (typeof task.richtig === "number") return task.richtig + (task.art === "seile" ? 1 : 7);
  return (task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "gleich") as Answer;
}

const d = (task: Task, key: string): number => Number(task.daten[key]);

/**
 * Die Antwort, die ein Mensch nach einer Alltagsregel gibt, ohne die Seite: Wippe: der gleiche Abstand wie das andere
 * Kind. Hebel: ein Hebel ändert die Kraft nicht. Seile: jede Rolle halbiert die Kraft. Seilweg: das Seil wird so weit
 * gezogen, wie die Kiste steigt. Rolle: eine Rolle spart immer die halbe Kraft.
 */
export function naiv(task: Task): Answer {
  switch (task.art) {
    case "wippe":
      return d(task, "pL");
    case "hebel":
      return d(task, "L");
    case "seile":
      return Math.ceil(Math.log2(d(task, "L") / d(task, "Z")));
    case "seilweg":
      return d(task, "h");
    default:
      return "halb";
  }
}

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const falsch = answer === naiv(task);
  const a = Number(answer);
  switch (task.art) {
    case "wippe": {
      if (falsch)
        return `Gleich weit weg sitzt man nur, wenn beide gleich schwer sind. Hier haben ${NAMEN[0]} und ${NAMEN[1]} verschiedene Massen. Masse mal Platz muss auf beiden Seiten gleich sein.`;
      const links = moment(d(task, "mL"), d(task, "pL"));
      const rechts = moment(d(task, "mR"), a);
      return rechts > links
        ? `Auf diesem Platz ist ${NAMEN[1]} im Vorteil: Masse mal Platz ist bei ${NAMEN[1]} größer als bei ${NAMEN[0]}. Die Wippe kippt zu ${NAMEN[1]}.`
        : `Auf diesem Platz ist ${NAMEN[0]} im Vorteil: Masse mal Platz ist bei ${NAMEN[0]} größer als bei ${NAMEN[1]}. Die Wippe kippt zu ${NAMEN[0]}.`;
    }
    case "hebel": {
      if (falsch)
        return "Ein Hebel verändert die Kraft, wenn die Hebelarme verschieden lang sind. Vergleiche die beiden Hebelarme.";
      return moment(a, d(task, "ka")) > moment(d(task, "L"), d(task, "la"))
        ? "Mit dieser Kraft ist Kraft mal Kraftarm größer als Last mal Lastarm. Der Hebel kippt zur Kraft."
        : "Mit dieser Kraft ist Kraft mal Kraftarm kleiner als Last mal Lastarm. Der Hebel kippt zur Last.";
    }
    case "seile":
      if (falsch)
        return "Es kommt auf die Zahl der Seile an, die die Kiste tragen, nicht auf die Zahl der Rollen. Die Zugkraft ist die Last durch diese Zahl.";
      return a < Number(task.richtig)
        ? "So wenige Seile reichen nicht: Die Last durch die Zahl der Seile ist dann immer noch mehr, als das Kind ziehen kann."
        : "Mit so vielen Seilen schafft das Kind die Kiste, aber es geht mit weniger. Gesucht ist die kleinste Zahl.";
    case "seilweg":
      if (falsch)
        return "So weit steigt die Kiste, aber gezogen wird mehr Seil. Jedes tragende Seil wird um die Hubhöhe kürzer, und das ganze Seil muss die Hand nachliefern.";
      return a < Number(task.richtig)
        ? "Das ist zu kurz. Alle tragenden Seile zusammen werden so viel kürzer, wie du Seil ziehst."
        : "Das ist zu lang. Alle tragenden Seile zusammen werden so viel kürzer, wie du Seil ziehst.";
    default:
      if (answer === "halb") return "Eine feste Rolle lenkt das Seil nur um. Prüfe, wie viele Seile die Kiste tragen.";
      if (answer === "richtung")
        return "Die Richtung ändert nur, wohin man zieht. Die Kraft hängt von der Zahl der Seile ab, die die Kiste tragen.";
      if (answer === "doppelt")
        return "An der Rolle wird die Kraft nie größer als die Last. Bei der losen Rolle wird sie kleiner, dafür ist der Weg länger.";
      return "An der losen Rolle tragen zwei Seile die Kiste. Zähle die Seile, die an der Kiste ziehen.";
  }
}

const lang = (task: Task): string => {
  switch (task.art) {
    case "wippe":
      return `${NAMEN[0]} (${zahl(d(task, "mL"))} kg) sitzt auf Platz ${d(task, "pL")}, ${NAMEN[1]} hat ${zahl(d(task, "mR"))} kg. Die Plätze sind von 1 bis 5 nummeriert.`;
    case "hebel":
      return `Die Last von ${zahl(d(task, "L"))} N hängt ${zahl(d(task, "la"), 2)} m vom Drehpunkt, die Kraft wirkt ${zahl(d(task, "ka"), 2)} m vom Drehpunkt auf der anderen Seite.`;
    case "seile":
      return `Die Kiste wiegt ${zahl(d(task, "L"))} N. Das Kind schafft höchstens ${zahl(d(task, "Z"))} N. Der Flaschenzug darf bis zu sechs Seile haben.`;
    case "seilweg":
      return `Der Flaschenzug hat ${d(task, "n")} tragende Seile. Die Kiste soll ${zahl(d(task, "h"), 2)} m steigen.`;
    default:
      return `Die Last ist ${zahl(d(task, "L"))} N. Die Rolle ist ${task.fall === "lose" ? "lose, die Kiste hängt an ihr" : "fest"}${task.fall === "feste-schraeg" ? ", gezogen wird schräg nach unten" : ""}.`;
  }
};

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string => {
  const option = task?.optionen.find((o) => o.wert === answer);
  if (option) return option.text;
  if (typeof answer === "number") {
    if (task?.art === "wippe") return `Platz ${zahl(answer)}`;
    if (task?.art === "seile") return answer === 1 ? "1 Seil" : `${zahl(answer)} Seile`;
    return `${zahl(answer, 2)} ${task?.einheit ?? ""}`.trim();
  }
  return String(answer);
};

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${props.frage} ${lang(task)}`, solution: show(task.richtig, task) };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;

export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  return { angaben: lang(task) };
}

/** Ein typischer Fehler: für welche Art, und welche Antwort er gibt (undefined, wenn er bei dieser Aufgabe nicht vorkommt). */
interface Fehler {
  art: Art;
  text: string;
  antwort: (task: Task) => Answer | undefined;
}

const FEHLER: Fehler[] = [
  {
    art: "wippe",
    text: "Gleich weit weg wie das andere Kind gesetzt, obwohl die Massen verschieden sind.",
    antwort: (t) => d(t, "pL"),
  },
  {
    art: "wippe",
    text: "„Je schwerer, desto weiter außen“: den Platz im Verhältnis der Massen gewählt statt umgekehrt.",
    antwort: (t) => {
      const p = Math.round((d(t, "pL") * d(t, "mR")) / d(t, "mL"));
      return p >= 1 && p <= 5 ? p : undefined;
    },
  },
  {
    art: "hebel",
    text: "Die Kraft gleich der Last gesetzt, als änderte der Hebel nichts.",
    antwort: (t) => d(t, "L"),
  },
  {
    art: "hebel",
    text: "Die Last durch den Kraftarm geteilt und den Lastarm vergessen.",
    antwort: (t) => rund(d(t, "L") / d(t, "ka")),
  },
  {
    art: "hebel",
    text: "Die Hebelarme vertauscht: Last mal Kraftarm durch Lastarm.",
    antwort: (t) => rund((d(t, "L") * d(t, "ka")) / d(t, "la")),
  },
  {
    art: "seile",
    text: "„Jede Rolle halbiert die Kraft“: die Rollen gezählt statt die tragenden Seile.",
    antwort: (t) => naiv(t),
  },
  {
    art: "seile",
    text: "Abgerundet statt aufgerundet: ein Seil zu wenig, die Zugkraft bleibt zu groß.",
    antwort: (t) => Math.floor(d(t, "L") / d(t, "Z")),
  },
  {
    art: "seilweg",
    text: "Den Seilweg gleich der Hubhöhe gesetzt: „Die Kiste steigt so weit, wie ich ziehe“.",
    antwort: (t) => d(t, "h"),
  },
  {
    art: "seilweg",
    text: "Die Hubhöhe durch die Zahl der Seile geteilt statt mit ihr malgenommen.",
    antwort: (t) => rund(d(t, "h") / d(t, "n")),
  },
  {
    art: "rolle",
    text: "„Eine Rolle spart immer Kraft“: bei der festen Rolle die halbe Kraft gewählt.",
    antwort: (t) => (t.richtig === "gleich" ? "halb" : undefined),
  },
  {
    art: "rolle",
    text: "„Die Zugrichtung ändert die Kraft“: bei schräger Zugrichtung eine andere Kraft gewählt.",
    antwort: (t) => (t.fall === "feste-schraeg" ? "richtung" : undefined),
  },
  {
    art: "rolle",
    text: "Bei der losen Rolle die doppelte Kraft gewählt, weil man mehr Seil zieht.",
    antwort: (t) => (t.richtig === "halb" ? "doppelt" : undefined),
  },
];

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur Einträge der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  return FEHLER.map((f) => {
    if (f.art !== task.art) return undefined;
    const a = f.antwort(task);
    return a === undefined || check(task, a) ? undefined : a;
  });
}

export const about = {
  task: "Eine Zeichnung zu Wippe, Hebel, Rolle oder Flaschenzug mit den Zahlen darin (Masse, Platz, Last, Hebelarm, Zugkraft). Das Kind liest sie ab und gibt Platz, Kraft, Zahl der Seile, Seilweg oder eine Auswahl an. Nach „Prüfen“ läuft der Vorgang in Echtzeit mit seiner Antwort.",
  answer: "Ein Platz von 1 bis 5, eine Zahl oder eine Auswahl; danach „Prüfen“.",
  correct:
    "Richtig ist, was die Rechnung aus WandlerRechnung.ts für die gezeigte Zeichnung ergibt: Masse mal Platz gleich, Kraft mal Hebelarm gleich, Zugkraft gleich Last durch Seile, Seilweg gleich Seile mal Hubhöhe.",
  mistakes: FEHLER.map((f) => f.text),
};
