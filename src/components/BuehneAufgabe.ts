// Die Logik von BuehneAufgabe.vue: Aufgaben an der Bewegungsbühne. Rein und deterministisch: gleicher Seed, gleiche
// Aufgabe. Die Prüfung rechnet mit Mechanik.ts, wie die Anzeige. Die Zahlen einer Aufgabe stehen in der Bühne
// (Spur, Zeitmarken, Orte, Skala), nicht im Aufgabentext.
import { ORTSFAKTOR, ORTSNAME, ablauf, nahe, simuliere, szene, wahl, zahl, zufall } from "./Mechanik.ts";
import type { Boden, Ort } from "./Mechanik.ts";

export type Art = "spuren" | "tempo" | "landepunkt" | "kraft" | "aenderung" | "beschleunigung" | "fall";

export interface Props {
  art: Art;
  /** Die Frage über der Bühne. */
  frage: string;
}

export type Answer = string | number;

/** Eine Bühne, wie die Aufgabe sie zeigt: die Props von Bewegungsbuehne.vue. */
export interface Buehne {
  name: string;
  art: "wurf" | "boden";
  form: "kugel" | "auto" | "klotz";
  ort: Ort;
  boden: Boden;
  masse: number;
  hoehe: number;
  tempo: number;
  zug: number;
  takt: number;
  dauer: number;
  weite: number;
  zeigen: string[];
  /** Die Spur steht von Anfang an da (sonst erst nach dem Ablauf). */
  fertig: boolean;
  tippen: boolean;
}

export interface Task {
  art: Art;
  buehnen: Buehne[];
  richtig: Answer;
  eingabe: "wahl" | "zahl" | "tipp";
  optionen: { wert: string; text: string }[];
  einheit: string;
  /** Die Zahlen der Aufgabe für den Tutor und die Rückmeldung. */
  daten: Record<string, number | string>;
  fall: string;
}

const standard: Buehne = {
  name: "",
  art: "boden",
  form: "auto",
  ort: "erde",
  boden: "ohne",
  masse: 2,
  hoehe: 0,
  tempo: 0,
  zug: 0,
  takt: 1,
  dauer: 4,
  weite: 0,
  zeigen: [],
  fertig: true,
  tippen: false,
};
const buehne = (teil: Partial<Buehne>): Buehne => ({ ...standard, ...teil });

/** Die Bühne als Szene der Rechnung. */
export const szeneVon = (b: Buehne) =>
  szene({
    masse: b.masse,
    y0: b.art === "wurf" ? b.hoehe : 0,
    vx: b.tempo,
    g: ORTSFAKTOR[b.ort],
    zug: b.zug,
    takt: b.takt,
    dauer: b.dauer,
  });

/** Der Abstand zweier Punkte einer Bühne in m: das Tempo mal der Takt (bei gleichförmiger Bewegung). */
export const abstand = (b: Buehne): number => b.tempo * b.takt;

/** Das Ende der Bahn in m. */
const endeX = (b: Buehne): number => simuliere(szeneVon(b)).ende.x;

// ---------------------------------------------------------------------------------------------------------------
// Spuren vergleichen: [Abstand A, Takt A, Abstand B, Takt B], ganze Meter

const PAARE: Record<string, readonly (readonly [number, number, number, number])[]> = {
  // dasselbe Tempo, verschiedener Takt: der Abstand täuscht
  gleich: [
    [3, 0.5, 6, 1],
    [4, 1, 8, 2],
    [5, 1, 10, 2],
    [6, 1, 12, 2],
    [4, 0.5, 8, 1],
    [6, 2, 9, 3],
    [8, 2, 12, 3],
    [5, 0.5, 10, 1],
  ],
  // der größere Abstand gehört zum langsameren Wagen, weil dort mehr Zeit zwischen den Punkten vergeht
  umgekehrt: [
    [6, 2, 4, 1],
    [10, 2, 6, 1],
    [8, 2, 5, 1],
    [5, 1, 3, 0.5],
    [12, 2, 7, 1],
    [9, 2, 5, 1],
    [8, 1, 5, 0.5],
    [14, 2, 8, 1],
    [9, 3, 4, 1],
    [6, 1, 4, 0.5],
  ],
  // gleicher Takt: der größere Abstand ist der schnellere Wagen
  "gleicher-takt": [
    [4, 1, 5, 1],
    [6, 1, 8, 1],
    [3, 0.5, 4, 0.5],
    [8, 2, 10, 2],
    [5, 1, 7, 1],
  ],
};
const SPUR_FAELLE = ["gleich", "umgekehrt", "gleich", "umgekehrt", "umgekehrt", "gleicher-takt"];

function spuren(seed: number): Task {
  const next = zufall(seed);
  const fall = SPUR_FAELLE[(seed - 1) % SPUR_FAELLE.length] ?? "gleich";
  const [dx, tx, dy, ty] = wahl(next, PAARE[fall] ?? []) as readonly [number, number, number, number];
  const vertauschen = next() < 0.5;
  const [da, ta, db, tb] = vertauschen ? [dy, ty, dx, tx] : [dx, tx, dy, ty];
  const va = da / ta;
  const vb = db / tb;
  const weite = Math.max(da * 4, db * 4) * 1.08;
  const mach = (name: string, v: number, takt: number) =>
    buehne({
      name: `Auto ${name} mit Bewegungsspur`,
      tempo: v,
      takt,
      dauer: takt * 4,
      weite,
      zeigen: ["zeiten", "orte"],
    });
  return {
    art: "spuren",
    buehnen: [mach("A", va, ta), mach("B", vb, tb)],
    richtig: Math.abs(va - vb) < 1e-9 ? "gleich" : va > vb ? "A" : "B",
    eingabe: "wahl",
    optionen: [
      { wert: "A", text: "Auto A ist schneller" },
      { wert: "B", text: "Auto B ist schneller" },
      { wert: "gleich", text: "Beide sind gleich schnell" },
    ],
    einheit: "",
    daten: { dA: da, tA: ta, dB: db, tB: tb },
    fall,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Tempo aus einer Spur lesen

const TEMPO_PAARE: readonly (readonly [number, number])[] = [
  [4, 0.5],
  [6, 0.5],
  [8, 2],
  [9, 3],
  [10, 2],
  [12, 3],
  [15, 3],
  [5, 0.5],
  [14, 2],
  [7, 0.5],
  [12, 2],
  [18, 3],
  [6, 2],
  [10, 0.5],
];

function tempo(seed: number): Task {
  const next = zufall(seed);
  const [d, t] = wahl(next, TEMPO_PAARE) as readonly [number, number];
  const v = d / t;
  return {
    art: "tempo",
    buehnen: [
      buehne({ name: "Ein Auto mit Bewegungsspur", tempo: v, takt: t, dauer: t * 4, zeigen: ["zeiten", "orte"] }),
    ],
    richtig: v,
    eingabe: "zahl",
    optionen: [],
    einheit: "m/s",
    daten: { d, t },
    fall: "tempo",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Landepunkt eines waagerechten Wurfs vorhersagen

const WUERFE: readonly (readonly [Ort, number])[] = [
  ["erde", 1.25],
  ["erde", 11.25],
  ["erde", 20],
  ["mond", 3.2],
  ["mond", 7.2],
  ["mars", 7.4],
  ["mars", 18.5],
];

function landepunkt(seed: number): Task {
  const next = zufall(seed);
  const [ort, hoehe] = wahl(next, WUERFE) as readonly [Ort, number];
  const v = wahl(next, [3, 4, 5, 6, 8, 10]);
  const b = buehne({
    name: "Eine Kugel verlässt einen Tisch waagerecht und fliegt",
    art: "wurf",
    form: "kugel",
    ort,
    hoehe,
    tempo: v,
    takt: 0.5,
    dauer: 12,
    fertig: false,
    tippen: true,
    zeigen: ["angaben", "hoehenlineal", "lineal", "ergebnis"],
  });
  const x = simuliere(szeneVon(b)).ende.x;
  return {
    art: "landepunkt",
    buehnen: [{ ...b, weite: Math.ceil(x * 1.35) }],
    richtig: x,
    eingabe: "tipp",
    optionen: [],
    einheit: "m",
    daten: { ort: ORTSNAME[ort], h: hoehe, v },
    fall: ort,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Welche Kraft wirkt? Aus der Spur

const KRAFT_OPTIONEN = [
  { wert: "mit", text: "Eine Kraft in Bewegungsrichtung" },
  { wert: "gegen", text: "Eine Kraft gegen die Bewegungsrichtung" },
  { wert: "quer", text: "Eine Kraft quer zur Bewegungsrichtung" },
  { wert: "keine", text: "Keine Kraft, oder die Kräfte heben sich auf" },
];
const AENDERUNG_OPTIONEN = [
  { wert: "schneller", text: "Das Tempo wächst, die Bahn bleibt gerade" },
  { wert: "langsamer", text: "Das Tempo sinkt, die Bahn bleibt gerade" },
  { wert: "gleich", text: "Tempo und Richtung bleiben gleich" },
  { wert: "kurve", text: "Die Bahn ist gekrümmt: die Richtung ändert sich" },
];
const KRAFT_FAELLE = ["gegen", "keine", "mit", "quer", "keine", "gegen", "quer", "mit"];

function kraft(seed: number, art: "kraft" | "aenderung" = "kraft"): Task {
  const next = zufall(seed);
  const fall = KRAFT_FAELLE[(seed - 1) % KRAFT_FAELLE.length] ?? "keine";
  const m = 2;
  let b: Buehne;
  if (fall === "mit") {
    b = buehne({ masse: m, tempo: wahl(next, [2, 3, 4]), zug: wahl(next, [4, 6, 8]), takt: 1, dauer: 4 });
  } else if (fall === "gegen") {
    b = buehne({ masse: m, tempo: wahl(next, [10, 12]), zug: -wahl(next, [4, 6]), takt: 1, dauer: 4 });
  } else if (fall === "quer") {
    b = buehne({
      art: "wurf",
      form: "kugel",
      tempo: wahl(next, [4, 5, 6]),
      hoehe: wahl(next, [11.25, 20]),
      takt: 0.5,
      dauer: 3,
    });
  } else {
    b = buehne({ masse: m, tempo: wahl(next, [3, 4, 5, 6]), takt: wahl(next, [0.5, 1]), dauer: 4 });
  }
  const dauer = fall === "quer" ? b.dauer : b.takt * 4;
  const ende = endeX({ ...b, dauer });
  const aend = art === "aenderung";
  return {
    art,
    buehnen: [
      { ...b, dauer, name: "Ein Körper mit Bewegungsspur", zeigen: ["zeiten", "orte"], weite: Math.ceil(ende * 1.1) },
    ],
    richtig: aend ? ({ mit: "schneller", gegen: "langsamer", keine: "gleich", quer: "kurve" }[fall] ?? "gleich") : fall,
    eingabe: "wahl",
    optionen: aend ? AENDERUNG_OPTIONEN : KRAFT_OPTIONEN,
    einheit: "",
    daten: { fall },
    fall,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Beschleunigung aus den Tempowerten der Spur

function beschleunigung(seed: number): Task {
  const next = zufall(seed);
  const a = wahl(next, [2, 3, 4]);
  const v0 = wahl(next, [2, 3, 4, 4, 6, 0, 2, 6]);
  const takt = wahl(next, [1, 2]);
  const m = 2;
  const b = buehne({
    name: "Ein Auto beschleunigt, die Bühne zeigt die Tempowerte an den Punkten",
    masse: m,
    tempo: v0,
    zug: a * m,
    takt,
    dauer: takt * 3,
    zeigen: ["zeiten", "tempoWerte", "orte"],
  });
  return {
    art: "beschleunigung",
    buehnen: [b],
    richtig: a,
    eingabe: "zahl",
    optionen: [],
    einheit: "m/s²",
    daten: { a, v0, takt },
    fall: v0 === 0 ? "aus-dem-stand" : "mit-anfangstempo",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Fallzeit aus der Höhe

const FAELLE_HOEHE: readonly (readonly [Ort, number])[] = [
  ["erde", 5],
  ["erde", 20],
  ["erde", 45],
  ["mond", 5],
  ["mond", 20],
  ["mond", 45],
];

function fall(seed: number): Task {
  const next = zufall(seed);
  const [ort, hoehe] = wahl(next, FAELLE_HOEHE) as readonly [Ort, number];
  const b = buehne({
    name: "Eine Kugel fällt aus der Ruhe",
    art: "wurf",
    form: "kugel",
    ort,
    hoehe,
    takt: 0.5,
    dauer: 12,
    fertig: false,
    zeigen: ["angaben", "hoehenlineal", "zeiten"],
  });
  const t = simuliere(szeneVon(b)).ende.t;
  return {
    art: "fall",
    buehnen: [{ ...b, weite: 1 }],
    richtig: t,
    eingabe: "zahl",
    optionen: [],
    einheit: "s",
    daten: { ort: ORTSNAME[ort], h: hoehe },
    fall: ort,
  };
}

// ---------------------------------------------------------------------------------------------------------------

/** Die Aufgabe zu einer Nummer. */
export function generate(seed: number, props?: Props): Task {
  switch (props?.art ?? "spuren") {
    case "tempo":
      return tempo(seed);
    case "landepunkt":
      return landepunkt(seed);
    case "kraft":
      return kraft(seed);
    case "aenderung":
      return kraft(seed, "aenderung");
    case "beschleunigung":
      return beschleunigung(seed);
    case "fall":
      return fall(seed);
    default:
      return spuren(seed);
  }
}

/** Ob die Antwort richtig ist. Zahlen: innerhalb der Toleranz der Art. */
export function check(task: Task, answer: Answer): boolean {
  if (typeof task.richtig === "string") return answer === task.richtig;
  if (typeof answer !== "number" || !Number.isFinite(answer)) return false;
  if (task.art === "landepunkt") return nahe(answer, task.richtig, 0.05, 0.5);
  if (task.art === "fall") return Math.abs(answer - task.richtig) <= 0.1;
  return Math.abs(answer - task.richtig) <= 0.05;
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (typeof task.richtig === "number") return task.richtig + 7;
  return (task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "A") as Answer;
}

/**
 * Die Antwort, die ein Mensch nach einer Alltagsregel gibt, ohne die Seite: größerer Abstand heißt schneller, der Abstand
 * ist das Tempo, die Kugel fliegt so weit wie ihr Tempo, jede Bewegung hat eine Kraft in Bewegungsrichtung, das
 * Tempo am Ende durch die Zeit, die Fallzeit wächst mit der Höhe in gleichen Schritten.
 */
export function naiv(task: Task): Answer {
  const d = task.daten;
  switch (task.art) {
    case "spuren": {
      const da = Number(d["dA"]);
      const db = Number(d["dB"]);
      return da === db ? "gleich" : da > db ? "A" : "B";
    }
    case "tempo":
      return Number(d["d"]);
    case "landepunkt":
      return Number(d["v"]);
    case "kraft":
      return "mit";
    case "aenderung":
      return "gleich";
    case "beschleunigung": {
      const b = task.buehnen[0] as Buehne;
      const lauf = ablauf(szeneVon(b));
      const ende = lauf.punkte[lauf.punkte.length - 1];
      return ende ? Math.hypot(ende.vx, ende.vy) / ende.t : 0;
    }
    default:
      return Number(d["h"]) / 10;
  }
}

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const falsch = answer === naiv(task);
  switch (task.art) {
    case "spuren":
      if (answer === "gleich")
        return "Die beiden Autos sind nicht gleich schnell. Rechne für beide die Strecke in 1 s aus.";
      if (falsch && task.fall !== "gleicher-takt")
        return "Der Abstand der Punkte allein sagt es nicht, denn zwischen den Punkten vergeht bei beiden Spuren nicht gleich viel Zeit. Rechne für beide die Strecke in 1 s aus und vergleiche.";
      return "Rechne für beide Autos die Strecke in 1 s aus. Der Vergleich geht anders aus.";
    case "tempo":
      return falsch
        ? "Das ist der Abstand zweier Punkte, also die Strecke eines Takts. Die Geschwindigkeit ist die Strecke in 1 s."
        : "Teile den Abstand zweier Punkte durch die Zeit, die zwischen ihnen vergeht.";
    case "landepunkt":
      return falsch
        ? "So weit käme die Kugel, wenn sie genau 1 s flöge. Wie lange sie fliegt, hängt von der Fallhöhe und vom Ort ab, nicht vom Tempo."
        : "Die Flugzeit ist die Fallzeit aus der Höhe. Waagerecht fliegt die Kugel in dieser Zeit mit ihrem Tempo weiter.";
    case "kraft":
      if (answer === "mit")
        return "Bei einer Kraft in Bewegungsrichtung würden die Abstände der Punkte immer größer. Vergleiche die Abstände.";
      if (answer === "gegen")
        return "Bei einer Kraft gegen die Bewegungsrichtung würden die Abstände kleiner. Vergleiche die Abstände.";
      if (answer === "quer") return "Eine Kraft quer lenkt die Bahn ab. Prüfe, ob die Spur eine Kurve macht.";
      return "Ohne Kraft bleiben die Abstände gleich und die Spur bleibt eine Gerade. Prüfe beides.";
    case "aenderung":
      return "Vergleiche die Abstände der Punkte und schau, ob die Punkte auf einer Geraden liegen. Gleiche Abstände auf einer Geraden heißen: gleichbleibende Geschwindigkeit.";
    case "beschleunigung":
      return falsch
        ? "Du hast das Tempo am Ende durch die Zeit geteilt. Die Beschleunigung ist die Änderung des Tempos in einer Sekunde, nicht das Tempo selbst."
        : "Die Beschleunigung ist die Änderung des Tempos geteilt durch die Zeit dafür. Nimm zwei Punkte und ihre Tempowerte.";
    default:
      return falsch
        ? "Die Fallzeit wächst nicht gleichmäßig mit der Höhe. Eine doppelt so hohe Fallhöhe heißt nicht doppelt so lange."
        : "Die Fallzeit hängt von der Höhe und vom Ort ab. Der Ort bestimmt, wie stark die Kugel beschleunigt wird.";
  }
}

const lang = (task: Task): string => {
  const d = task.daten;
  switch (task.art) {
    case "spuren":
      return `Spur A: Abstand ${zahl(Number(d["dA"]))} m, Takt ${zahl(Number(d["tA"]))} s. Spur B: Abstand ${zahl(Number(d["dB"]))} m, Takt ${zahl(Number(d["tB"]))} s.`;
    case "tempo":
      return `Die Punkte liegen ${zahl(Number(d["d"]))} m auseinander, der Takt ist ${zahl(Number(d["t"]))} s.`;
    case "landepunkt":
      return `Ort ${String(d["ort"])}, Höhe ${zahl(Number(d["h"]))} m, Tempo ${zahl(Number(d["v"]))} m/s.`;
    case "kraft":
    case "aenderung":
      return `Die Spur zeigt eine Bewegung mit dem Fall „${String(d["fall"])}“.`;
    case "beschleunigung":
      return `Anfangstempo ${zahl(Number(d["v0"]))} m/s, Takt ${zahl(Number(d["takt"]))} s; die Tempowerte stehen an den Punkten.`;
    default:
      return `Ort ${String(d["ort"])}, Fallhöhe ${zahl(Number(d["h"]))} m.`;
  }
};

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string => {
  if (typeof answer === "number") return `${zahl(answer, 2)} ${task?.einheit ?? ""}`.trim();
  const option = task?.optionen.find((o) => o.wert === answer);
  if (option) return option.text;
  return answer === "gleich" ? "beide gleich schnell" : `Auto ${answer}`;
};

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return {
    task: `${props.frage} ${lang(task)}`,
    solution: show(task.richtig, task),
  };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;

export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  return { angaben: lang(task) };
}

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur der Eintrag der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  const n = naiv(task);
  const gilt = !check(task, n);
  return ARTEN.map((art) => (art === task.art && gilt ? n : undefined));
}

const ARTEN: Art[] = ["spuren", "tempo", "landepunkt", "kraft", "aenderung", "beschleunigung", "fall"];

const ABOUT: Record<Art, { task: string; mistake: string }> = {
  spuren: {
    task: "Zwei Autos fahren gleichförmig, jedes mit einer Bewegungsspur (ein Punkt je Takt, mit Zeit und Ort). Das Kind wählt das schnellere Auto oder „gleich“.",
    mistake: "Nur auf den Abstand der Punkte geschaut, nicht auf die Zeit zwischen den Punkten.",
  },
  tempo: {
    task: "Eine Bewegungsspur mit Zeit und Ort an jedem Punkt. Das Kind gibt die Geschwindigkeit in m/s an.",
    mistake: "Den Abstand der Punkte als Geschwindigkeit genommen, ohne durch den Takt zu teilen.",
  },
  landepunkt: {
    task: "Eine Kugel verlässt waagerecht einen Tisch. Ort, Höhe und Tempo stehen an der Bühne. Das Kind tippt den Landepunkt oder gibt ihn in m ein; danach läuft die Bühne in Echtzeit.",
    mistake: "Das Tempo in m/s als Weite genommen: als flöge die Kugel genau 1 s.",
  },
  kraft: {
    task: "Eine Bewegungsspur ohne Kraftpfeile. Das Kind wählt, welche Kraft wirkt: mit, gegen, quer zur Bewegung oder keine.",
    mistake: "„Jede Bewegung hat eine Kraft in Bewegungsrichtung“: ohne Kraft müsste der Körper anhalten.",
  },
  aenderung: {
    task: "Eine Bewegungsspur. Das Kind wählt, was sich ändert: das Tempo (größer oder kleiner), die Richtung oder nichts.",
    mistake: "Jede Bewegung bleibt in der Spur gleich: Tempo und Richtung ändern sich nicht von selbst.",
  },
  beschleunigung: {
    task: "Ein Auto beschleunigt. An den Punkten stehen Zeit und Tempo. Das Kind gibt die Beschleunigung in m/s² an.",
    mistake: "Das Endtempo durch die Zeit geteilt, obwohl das Auto nicht aus dem Stand startet.",
  },
  fall: {
    task: "Eine Kugel fällt aus der Ruhe aus einer Höhe, auf Erde oder Mond. Das Kind gibt die Fallzeit in s an; danach fällt die Kugel in Echtzeit.",
    mistake: "Die Fallzeit gleichmäßig mit der Höhe wachsen lassen.",
  },
};

export const about = {
  task: Object.values(ABOUT)
    .map((a) => a.task)
    .join(" Oder: "),
  answer: "Eine Auswahl, eine Zahl oder ein Tipp auf den Boden; danach „Prüfen“.",
  correct:
    "Richtig ist, was die Rechnung aus Mechanik.ts für die gezeigte Bühne ergibt, bei Zahlen innerhalb der Toleranz.",
  mistakes: Object.values(ABOUT).map((a) => a.mistake),
};
