// Die Logik von BuehneAufgabe.vue: Aufgaben an der Bewegungsbühne. Rein und deterministisch: gleicher Seed, gleiche
// Aufgabe. Die Prüfung rechnet mit Mechanik.ts, wie die Anzeige. Die Zahlen einer Aufgabe stehen in der Bühne
// (Spur, Zeitmarken, Orte, Skala), nicht im Aufgabentext.
import { ORTSFAKTOR, ORTSNAME, nahe, simuliere, szene, wahl, zahl, zufall } from "./Mechanik.ts";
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
  /** Ort und Uhrzeit beim ersten Punkt in m und s. */
  start: number;
  startZeit: number;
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
  start: 0,
  startZeit: 0,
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
    x0: b.start,
    vx: b.tempo,
    g: ORTSFAKTOR[b.ort],
    zug: b.zug,
    takt: b.takt,
    dauer: b.dauer,
  });

/** Der Abstand zweier Punkte einer Bühne in m: das Tempo mal der Takt (bei gleichförmiger Bewegung). */
export const abstand = (b: Buehne): number => b.tempo * b.takt;

/** Ein Versuch nach dem anderen, bis einer passt (die Zufallsfolge macht es für jeden Seed gleich). */
function ziehe<T>(versuch: () => T | undefined): T {
  for (let i = 0; i < 2000; i++) {
    const x = versuch();
    if (x !== undefined) return x;
  }
  throw new Error("keine Aufgabe gefunden");
}

/** Das Ende der Bahn in m. */
const endeX = (b: Buehne): number => simuliere(szeneVon(b)).ende.x;

// ---------------------------------------------------------------------------------------------------------------
// Spuren vergleichen: drei Autos, jedes mit eigenem Takt. Gefragt ist die Reihenfolge vom schnellsten zum langsamsten.
// Der größere Abstand gehört nicht immer zum schnelleren Auto, und der kürzere Takt auch nicht.

const BUCHSTABEN = ["A", "B", "C"] as const;
/** Alle sechs Reihenfolgen, als Text „BCA“: das schnellste Auto zuerst. */
export const REIHENFOLGEN = ["ABC", "ACB", "BAC", "BCA", "CAB", "CBA"] as const;
const reihenfolgeText = (r: string) => r.split("").join(", ");

/** Die Reihenfolge der Indizes 0 bis 2 nach einem Wert, der größte zuerst (bei Gleichstand der kleinere Index). */
const absteigend = (werte: readonly number[]): number[] =>
  [0, 1, 2].sort((i, j) => (werte[j] as number) - (werte[i] as number) || i - j);

function spuren(seed: number): Task {
  const next = zufall(seed);
  const ziel = REIHENFOLGEN[(seed - 1) % REIHENFOLGEN.length] as string;
  const z = ziehe(() => {
    const takte = [0, 1, 2].map(() => wahl(next, [0.5, 1, 1.5, 2]));
    const tempi = [0, 1, 2].map(() => wahl(next, [2, 3, 4, 5, 6, 7, 8, 9, 10]));
    const abst = tempi.map((v, i) => v * (takte[i] as number));
    if (new Set(tempi).size < 3 || new Set(abst).size < 3) return undefined;
    // ganze Meter, und keine Spur so dicht, dass man ihre Punkte nicht mehr auseinanderhält
    if (abst.some((d) => !Number.isInteger(d) || d > 16 || d < 0.3 * Math.max(...abst))) return undefined;
    const echt = absteigend(tempi).join("");
    // größerer Abstand = schneller, und kürzerer Takt = schneller: beides darf nicht die Lösung geben
    if (absteigend(abst).join("") === echt) return undefined;
    if (absteigend(takte.map((t) => -t)).join("") === echt) return undefined;
    return { takte, tempi, abst };
  });
  // die Autos so auf A, B und C verteilen, dass die Lösung die Reihenfolge `ziel` ist
  const rang = absteigend(z.tempi);
  const auto = [0, 1, 2].map((platz) => ziel.indexOf(BUCHSTABEN[platz] as string));
  // Auto mit Buchstabe `platz` ist das, das in der Lösung an Stelle auto[platz] steht
  const index = auto.map((stelle) => rang[stelle] as number);
  const weite = Math.max(...z.abst) * 4 * 1.08;
  const daten: Record<string, number> = {};
  const buehnen = index.map((i, platz) => {
    const name = BUCHSTABEN[platz] as string;
    daten[`d${name}`] = z.abst[i] as number;
    daten[`t${name}`] = z.takte[i] as number;
    return buehne({
      name: `Auto ${name} mit Bewegungsspur`,
      tempo: z.tempi[i] as number,
      takt: z.takte[i] as number,
      dauer: (z.takte[i] as number) * 4,
      weite,
      zeigen: ["zeiten", "orte"],
    });
  });
  return {
    art: "spuren",
    buehnen,
    richtig: ziel,
    eingabe: "wahl",
    optionen: REIHENFOLGEN.map((r) => ({ wert: r, text: reihenfolgeText(r) })),
    einheit: "",
    daten,
    fall: "reihenfolge",
  };
}

/** Die Reihenfolge, die eine Faustregel aus den Daten einer Spur-Aufgabe gibt: der größte Wert zuerst. */
const reihenfolgeNach = (wert: (name: string) => number): string =>
  absteigend(BUCHSTABEN.map(wert))
    .map((i) => BUCHSTABEN[i])
    .join("");

// ---------------------------------------------------------------------------------------------------------------
// Tempo aus einer Spur lesen: die Spur beginnt nicht bei 0 m und nicht bei 0 s, der Takt ist nicht 1 s. Die Zeiten stehen
// über den Punkten, die Orte liest man an der Meterskala ab.

function tempo(seed: number): Task {
  const next = zufall(seed);
  const z = ziehe(() => {
    const takt = wahl(next, [0.5, 1.5, 2, 2, 0.5]);
    const v = wahl(next, [2, 3, 4, 5, 6, 7, 8, 9]);
    const d = v * takt;
    const x0 = wahl(next, [1, 2, 3, 4, 5, 6, 7, 8]);
    const t0 = takt * wahl(next, [1, 2, 3, 4]);
    const n = wahl(next, [4, 5, 6]);
    const ende = x0 + (n - 1) * d;
    if (!Number.isInteger(d) || ende > 48 || ende < 14) return undefined;
    // „Ort durch Uhrzeit“ darf nicht zufällig das Tempo geben
    if (Math.abs(x0 / t0 - v) < 0.05) return undefined;
    return { takt, v, d, x0, t0, n, ende };
  });
  const weite = Math.ceil((z.ende + 2) / 5) * 5;
  return {
    art: "tempo",
    buehnen: [
      buehne({
        name: "Ein Auto mit Bewegungsspur über einer Meterskala, über den Punkten die Zeiten",
        tempo: z.v,
        takt: z.takt,
        dauer: z.takt * (z.n - 1),
        start: z.x0,
        startZeit: z.t0,
        weite,
        zeigen: ["zeiten", "lineal"],
      }),
    ],
    richtig: z.v,
    eingabe: "zahl",
    optionen: [],
    einheit: "m/s",
    daten: { d: z.d, t: z.takt, x0: z.x0, t0: z.t0, n: z.n, xEnde: z.ende, tEnde: z.t0 + (z.n - 1) * z.takt },
    fall: "tempo",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Landepunkt eines waagerechten Wurfs vorhersagen

// Höhen, aus denen die Fallzeit ganz oder halb aufgeht; h = 2g fehlt, weil dort „Fallzeit = h : g“ zufällig stimmt
// keine Fallzeit von genau 1 s: dort wäre „Weite = Tempo“ (die Fehlvorstellung) zufällig richtig
const WUERFE: readonly (readonly [Ort, number])[] = [
  ["erde", 1.25],
  ["erde", 7.2],
  ["erde", 11.25],
  ["erde", 31.25],
  ["erde", 45],
  ["mond", 5],
  ["mond", 7.2],
  ["mond", 12.8],
  ["mond", 20],
  ["mars", 7.4],
  ["mars", 16.65],
  ["mars", 29.6],
];

function landepunkt(seed: number): Task {
  const next = zufall(seed);
  const [ort, hoehe] = wahl(next, WUERFE) as readonly [Ort, number];
  const v = wahl(next, [3, 4, 5, 6, 7, 8, 9, 10]);
  const b = buehne({
    name: "Eine Kugel verlässt eine Kante waagerecht und fliegt",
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
    daten: { ort: ORTSNAME[ort], h: hoehe, v, g: ORTSFAKTOR[ort] },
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
    b = buehne({
      masse: m,
      tempo: wahl(next, [1, 2, 3, 4, 5]),
      zug: wahl(next, [2, 4, 6, 8]),
      takt: wahl(next, [1, 1, 1.5]),
      dauer: 4,
    });
  } else if (fall === "gegen") {
    b = buehne({
      masse: m,
      tempo: wahl(next, [9, 10, 11, 12, 14]),
      zug: -wahl(next, [2, 4, 6]),
      takt: wahl(next, [1, 1, 0.5]),
      dauer: 4,
    });
  } else if (fall === "quer") {
    b = buehne({
      art: "wurf",
      form: "kugel",
      tempo: wahl(next, [3, 4, 5, 6, 7, 8]),
      hoehe: wahl(next, [11.25, 20, 31.25]),
      takt: 0.5,
      dauer: 3,
    });
  } else {
    b = buehne({ masse: m, tempo: wahl(next, [2, 3, 4, 5, 6, 7, 8]), takt: wahl(next, [0.5, 1, 1.5]), dauer: 4 });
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
  // Die Uhr zeigt beim ersten Punkt nicht 0 s, das Auto fährt schon, der Takt ist nicht 1 s: Wer das Tempo am Ende durch
  // die Uhrzeit teilt oder nur von Punkt zu Punkt schaut, liegt falsch. Gefragt ist Δv : Δt.
  const next = zufall(seed);
  const m = 2;
  const z = ziehe(() => {
    const a = wahl(next, [0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6, 2, 2.4, 3, 4]);
    const takt = wahl(next, [0.5, 1.5, 2]);
    const v0 = wahl(next, [1, 2, 3, 4, 5, 6, 7, 8]);
    const t0 = wahl(next, [1, 2, 3, 4]);
    const dv = a * takt;
    if (Math.abs(dv * 10 - Math.round(dv * 10)) > 1e-9) return undefined;
    const vEnde = v0 + 3 * dv;
    if (Math.abs(vEnde / (t0 + 3 * takt) - a) <= 0.1) return undefined;
    return { a, takt, v0, t0, vEnde };
  });
  const b = buehne({
    name: "Ein Auto wird schneller, über den Punkten stehen Zeit und Tempo",
    masse: m,
    tempo: z.v0,
    zug: z.a * m,
    takt: z.takt,
    dauer: z.takt * 3,
    startZeit: z.t0,
    zeigen: ["zeiten", "tempoWerte"],
  });
  return {
    art: "beschleunigung",
    buehnen: [{ ...b, weite: Math.ceil(endeX(b) * 1.08) + 1 }],
    richtig: z.a,
    eingabe: "zahl",
    optionen: [],
    einheit: "m/s²",
    daten: { a: z.a, v0: z.v0, takt: z.takt, t0: z.t0, vEnde: z.vEnde, tEnde: z.t0 + 3 * z.takt },
    fall: "mit-anfangstempo",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Fallzeit aus der Höhe

function fall(seed: number): Task {
  const next = zufall(seed);
  const ort = (["erde", "mond", "mars"] as const)[(seed - 1) % 3] as Ort;
  const hoehe = ziehe(() => {
    const h = wahl(
      next,
      Array.from({ length: 56 }, (_, i) => i + 5),
    );
    const t = Math.sqrt((2 * h) / ORTSFAKTOR[ort]);
    // weder „h : 10“ noch „2h : g“ ohne Wurzel dürfen zufällig passen
    return Math.abs(h / 10 - t) > 0.15 && Math.abs((2 * h) / ORTSFAKTOR[ort] - t) > 0.15 ? h : undefined;
  });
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
    daten: { ort: ORTSNAME[ort], h: hoehe, g: ORTSFAKTOR[ort] },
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

const n = (task: Task, k: string): number => Number(task.daten[k]);

/**
 * Die naiven Löser je Art: Antworten nach einer Alltagsregel oder einem Dreisatz, ohne die Seite. Der erste ist der
 * typische Fehler (`naiv`), jeder liegt für sich auf den meisten Aufgaben falsch.
 */
const LOESER: Record<Art, ((task: Task) => Answer)[]> = {
  spuren: [
    // „Größerer Abstand heißt schneller“
    (t) => reihenfolgeNach((x) => n(t, `d${x}`)),
    // „Die Kamera mit dem kürzeren Takt filmt das schnellere Auto“
    (t) => reihenfolgeNach((x) => -n(t, `t${x}`)),
  ],
  tempo: [
    // „Der Abstand zweier Punkte ist das Tempo“
    (t) => n(t, "d"),
    // „Ort durch Uhrzeit“ am letzten Punkt, als begänne die Spur bei 0 m und 0 s
    (t) => n(t, "xEnde") / n(t, "tEnde"),
    // „Punkte zählen statt Abstände“: Strecke durch (Zahl der Punkte mal Takt)
    (t) => (n(t, "xEnde") - n(t, "x0")) / (n(t, "n") * n(t, "t")),
  ],
  landepunkt: [
    // „Die Kugel fliegt so weit wie ihr Tempo“
    (t) => n(t, "v"),
    // „Fallzeit = Höhe durch g“, ohne Wurzel und Faktor 2
    (t) => (n(t, "v") * n(t, "h")) / n(t, "g"),
  ],
  kraft: [
    // „Jede Bewegung braucht eine Kraft in Bewegungsrichtung“
    () => "mit",
    // „Was sich bewegt, wird von selbst langsamer“: immer eine Kraft gegen die Bewegung
    () => "gegen",
  ],
  aenderung: [
    // „In der Spur bleibt alles gleich“
    () => "gleich",
    // „Die Orte werden größer, also wird er schneller“
    () => "schneller",
  ],
  beschleunigung: [
    // „Tempo am Ende minus Tempo am Anfang“, aber durch die Uhrzeit am Ende geteilt (Δv : t statt Δv : Δt)
    (t) => (n(t, "vEnde") - n(t, "v0")) / n(t, "tEnde"),
    // „Was von Punkt zu Punkt dazukommt, ist die Beschleunigung“, ohne auf den Takt zu achten
    (t) => n(t, "a") * n(t, "takt"),
    // „Endtempo durch Endzeit“ mit der Uhrzeit, ohne das Anfangstempo
    (t) => n(t, "vEnde") / n(t, "tEnde"),
  ],
  fall: [
    // „Die Fallzeit wächst gleichmäßig mit der Höhe“: 10 m in 1 s
    (t) => n(t, "h") / 10,
    // „t² = 2h/g“ und dann die Wurzel vergessen
    (t) => (2 * n(t, "h")) / n(t, "g"),
  ],
};

/** Alle naiven Löser einer Art. */
export const naiveLoeser = (art: Art): ((task: Task) => Answer)[] => LOESER[art];

/** Die Antwort des typischen Fehlers: der erste naive Löser der Art. */
export const naiv = (task: Task): Answer => (LOESER[task.art][0] as (t: Task) => Answer)(task);

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const falsch = answer === naiv(task);
  switch (task.art) {
    case "spuren":
      if (answer === naiveLoeser("spuren")[0]!(task))
        return "Du hast nach dem Abstand der Punkte geordnet. Zwischen den Punkten vergeht aber nicht bei jedem Auto gleich viel Zeit. Rechne für jedes Auto die Strecke in 1 s aus: Abstand geteilt durch Takt.";
      if (answer === naiveLoeser("spuren")[1]!(task))
        return "Wie oft die Kamera blitzt, sagt nichts über das Auto. Rechne für jedes Auto die Strecke in 1 s aus: Abstand geteilt durch Takt.";
      return "Rechne für jedes Auto die Strecke in 1 s aus: Abstand zweier Punkte geteilt durch den Takt. Dann ordne die drei Zahlen.";
    case "tempo":
      if (falsch)
        return "Das ist der Abstand zweier Punkte, also die Strecke in einem Takt. Die Geschwindigkeit ist die Strecke in 1 s.";
      if (answer === naiveLoeser("tempo")[1]!(task))
        return "Du hast den Ort durch die Uhrzeit geteilt. Die Spur beginnt aber nicht bei 0 m und 0 s. Nimm die Strecke zwischen zwei Punkten (Ende minus Anfang) und die Zeit dazwischen.";
      return "Lies an zwei Punkten Ort und Zeit ab. Teile die Strecke dazwischen durch die Zeit dazwischen. Zähle Abstände, nicht Punkte.";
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
      if (falsch)
        return "Du hast durch die Uhrzeit am letzten Punkt geteilt. Die Uhr stand am ersten Punkt aber nicht auf 0 s. Teile die Änderung des Tempos durch die Zeit, die zwischen den beiden Punkten vergeht.";
      if (answer === naiveLoeser("beschleunigung")[1]!(task))
        return "Das ist die Änderung des Tempos von einem Punkt zum nächsten, also in einem Takt. Die Beschleunigung ist die Änderung in 1 s.";
      return "Nimm zwei Punkte: Endtempo minus Anfangstempo ist Δv, Uhrzeit am Ende minus Uhrzeit am Anfang ist Δt. Dann a = Δv : Δt.";
    default:
      return falsch
        ? "Die Fallzeit wächst nicht gleichmäßig mit der Höhe. Eine doppelt so hohe Fallhöhe heißt nicht doppelt so lange."
        : "Die Fallzeit hängt von der Höhe und vom Ort ab. Der Ort bestimmt, wie stark die Kugel beschleunigt wird.";
  }
}

/**
 * Was die Bühnen zeigen, für Bildschirmleser: dieselben Zahlen wie in der Zeichnung (Punkte mit Ort, Höhe, Uhrzeit und
 * Tempo, soweit die Bühne sie zeigt), keine Lösung. Eine Spur, die erst nach „Prüfen“ abläuft, nennt nur die Angaben.
 */
export const angaben = (task: Task): string =>
  task.buehnen
    .map((b, i) => {
      const kopf = task.buehnen.length > 1 ? `Spur ${BUCHSTABEN[i] ?? ""}: ` : "";
      if (!b.fertig)
        return `${kopf}${ORTSNAME[b.ort]}, Höhe ${zahl(b.hoehe, 2)} m${b.tempo > 0 ? `, Tempo beim Abwurf ${zahl(b.tempo)} m/s` : ""}.`;
      const punkte = simuliere(szeneVon(b)).punkte.map((p) => {
        const teile = [`${zahl(p.x, 1)} m`];
        if (b.art === "wurf") teile.push(`Höhe ${zahl(p.y, 1)} m`);
        if (b.zeigen.includes("zeiten")) teile.push(`${zahl(p.t + b.startZeit, 2)} s`);
        if (b.zeigen.includes("tempoWerte")) teile.push(`${zahl(Math.hypot(p.vx, p.vy), 1)} m/s`);
        return teile.join(", ");
      });
      return `${kopf}${punkte.length} Punkte, je Punkt Ort${b.zeigen.includes("zeiten") ? " und Zeit" : ""}${b.zeigen.includes("tempoWerte") ? " und Tempo" : ""}: ${punkte.join("; ")}.`;
    })
    .join(" ");

const lang = (task: Task): string => {
  const d = task.daten;
  switch (task.art) {
    case "spuren":
      return BUCHSTABEN.map(
        (x) => `Spur ${x}: Abstand ${zahl(Number(d[`d${x}`]))} m, Takt ${zahl(Number(d[`t${x}`]), 2)} s.`,
      ).join(" ");
    case "tempo":
      return `${zahl(Number(d["n"]))} Punkte, der erste bei ${zahl(Number(d["x0"]))} m und ${zahl(Number(d["t0"]), 2)} s, der letzte bei ${zahl(Number(d["xEnde"]))} m und ${zahl(Number(d["tEnde"]), 2)} s.`;
    case "landepunkt":
      return `Ort ${String(d["ort"])}, Höhe ${zahl(Number(d["h"]), 2)} m, Tempo ${zahl(Number(d["v"]))} m/s.`;
    case "kraft":
    case "aenderung":
      return `Die Spur zeigt eine Bewegung mit dem Fall „${String(d["fall"])}“.`;
    case "beschleunigung":
      return `Vier Punkte im Takt ${zahl(Number(d["takt"]), 2)} s, der erste bei ${zahl(Number(d["t0"]))} s mit ${zahl(Number(d["v0"]))} m/s, der letzte bei ${zahl(Number(d["tEnde"]), 2)} s mit ${zahl(Number(d["vEnde"]), 2)} m/s.`;
    default:
      return `Ort ${String(d["ort"])}, Fallhöhe ${zahl(Number(d["h"]))} m.`;
  }
};

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string => {
  if (typeof answer === "number") return `${zahl(answer, 2)} ${task?.einheit ?? ""}`.trim();
  const option = task?.optionen.find((o) => o.wert === answer);
  if (option) return option.text;
  return String(answer);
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
    task: "Drei Autos fahren gleichförmig, jedes mit einer Bewegungsspur mit eigenem Takt (Zeiten und Orte an den Punkten). Das Kind wählt die Reihenfolge vom schnellsten zum langsamsten.",
    mistake: "Nur auf den Abstand der Punkte geschaut, nicht auf die Zeit zwischen den Punkten.",
  },
  tempo: {
    task: "Eine Bewegungsspur über einer Meterskala, die nicht bei 0 m und 0 s beginnt; die Zeiten stehen über den Punkten. Das Kind gibt die Geschwindigkeit in m/s an.",
    mistake: "Den Abstand der Punkte als Geschwindigkeit genommen, ohne durch den Takt zu teilen.",
  },
  landepunkt: {
    task: "Eine Kugel verlässt waagerecht eine Kante. Ort, Höhe und Tempo stehen an der Bühne. Das Kind tippt den Landepunkt oder gibt ihn in m ein; danach läuft die Bühne in Echtzeit.",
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
    task: "Ein Auto beschleunigt. Über den Punkten stehen Uhrzeit und Tempo; die Uhr zeigt beim ersten Punkt nicht 0 s, der Takt ist nicht 1 s. Das Kind gibt die Beschleunigung in m/s² an.",
    mistake: "Die Änderung des Tempos durch die Uhrzeit am Ende geteilt statt durch die Zeit zwischen den Punkten.",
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
