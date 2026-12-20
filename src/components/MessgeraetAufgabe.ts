// Die Logik von MessgeraetAufgabe.vue: Messgeräte ablesen. Rein und deterministisch: gleicher Seed, gleiche Aufgabe.
// Die Zahlen einer Aufgabe stehen im Gerät (Skala, Zeiger, Anzeige), nicht im Aufgabentext. Die Antwort ist immer eine
// Zahl in der Einheit der Aufgabe, mit Komma oder Punkt.
import { wahl, zahl, zufall } from "./Mechanik.ts";
import { fest, lichtLaenge, lichtZeit, rund, zeitText } from "./Messen.ts";
import type { Geraet } from "./Messen.ts";

export type Art = Geraet;

export interface Props {
  art: Art;
  /** Die Frage über dem Gerät. */
  frage: string;
}

export type Answer = number;

/** Das Gerät, wie die Aufgabe es zeigt: die Props von Messgeraet.vue. */
export interface Anzeige {
  name: string;
  art: Art;
  wert: number;
  einheit: "cm" | "m" | "s" | "g" | "kg" | "N";
  bereich: number;
  anfang: number;
  zeigeWert: boolean;
  abstand: number;
  variante: "zeiger" | "balken";
  teilung: number;
  zahlen: number;
}

export interface Task {
  art: Art;
  /** Die Aufgabenform innerhalb der Art, zum Beispiel „zeiger“ oder „balken“. */
  form: string;
  geraet: Anzeige;
  richtig: number;
  /** Die Einheit der Antwort. */
  einheit: string;
  toleranz: number;
  /** Die Zahlen der Aufgabe für den Tutor und die Rückmeldung. */
  daten: Record<string, number | string>;
}

const standard: Anzeige = {
  name: "",
  art: "massband",
  wert: 0,
  einheit: "cm",
  bereich: 10,
  anfang: 0,
  zeigeWert: false,
  abstand: 6,
  variante: "zeiger",
  teilung: 1,
  zahlen: 5,
};
const geraet = (teil: Partial<Anzeige>): Anzeige => ({ ...standard, ...teil });

/** Eine ganze Zahl von `von` bis `bis` (mit), in Schritten. */
const ganz = (next: () => number, von: number, bis: number, schritt = 1): number =>
  von + schritt * Math.floor(next() * (Math.floor((bis - von) / schritt) + 1));

// ---------------------------------------------------------------------------------------------------------------
// Maßband: der Gegenstand beginnt nicht bei null; gefragt ist die Länge in der anderen Einheit

function massband(seed: number): Task {
  const next = zufall(seed);
  const cm = seed % 2 === 1;
  if (cm) {
    // Band in cm, Länge in m
    const a = ganz(next, 10, 50);
    const laenge = ganz(next, 12, 45);
    const b = a + laenge;
    return {
      art: "massband",
      form: "cm",
      geraet: geraet({
        name: "Ein Maßband in Zentimetern. Ein Gegenstand liegt daran, sein Anfang und sein Ende stehen an der Skala.",
        art: "massband",
        wert: b,
        anfang: a,
        einheit: "cm",
        bereich: Math.ceil((b + 6) / 5) * 5,
        teilung: 1,
        zahlen: 5,
      }),
      richtig: rund(laenge / 100, 4),
      einheit: "m",
      toleranz: 0.005,
      daten: { a, b, band: "cm", faktor: 0.01 },
    };
  }
  // Band in m mit Strichen alle 2 cm, Länge in cm
  const a = ganz(next, 20, 80, 2);
  const laenge = ganz(next, 14, 44, 2);
  const b = a + laenge;
  return {
    art: "massband",
    form: "m",
    geraet: geraet({
      name: "Ein Maßband in Metern. Ein Gegenstand liegt daran, sein Anfang und sein Ende stehen an der Skala.",
      art: "massband",
      wert: b / 100,
      anfang: a / 100,
      einheit: "m",
      bereich: rund((Math.ceil((b + 8) / 10) * 10) / 100, 4),
      teilung: 0.02,
      zahlen: 0.1,
    }),
    richtig: laenge,
    einheit: "cm",
    toleranz: 1,
    daten: { a: a / 100, b: b / 100, band: "m", faktor: 100 },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Stoppuhr: „m:ss,z“ in Sekunden

function stoppuhr(seed: number): Task {
  const next = zufall(seed);
  const m = ganz(next, 1, 3);
  const s = ganz(next, 3, 58);
  const z0 = ganz(next, 0, 9);
  // jede dritte Aufgabe hat die Digitalanzeige; sonst lesen Lernende Zeiger und Minutenzähler ab (ganze Sekunden)
  const digital = seed % 3 === 1;
  const z = digital ? z0 : 0;
  const wert = rund(60 * m + s + z / 10, 1);
  return {
    art: "stoppuhr",
    form: digital ? `${m}-min-digital` : `${m}-min-zeiger`,
    geraet: geraet({
      name: digital
        ? "Eine Stoppuhr mit Zeiger und Digitalanzeige. Die Anzeige zeigt Minuten, Sekunden und Zehntelsekunden."
        : "Eine Stoppuhr mit Sekundenzeiger und einem kleinen Minutenzähler.",
      art: "stoppuhr",
      wert,
      einheit: "s",
      bereich: 300,
      zeigeWert: digital,
      teilung: 1,
      zahlen: 5,
    }),
    richtig: wert,
    einheit: "s",
    toleranz: digital ? 0.05 : 0.5,
    daten: { m, s, z },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Waage: Zeiger in kg oder g, oder Balkenwaage mit Gewichtsstücken; gefragt in der anderen Einheit

interface ZeigerSkala {
  einheit: "kg" | "g";
  bereich: number;
  teilung: number;
  zahlen: number;
  /** Der Zeiger steht auf dem n-ten Strich: n von … bis … */
  von: number;
  bis: number;
}
const ZEIGER: readonly ZeigerSkala[] = [
  { einheit: "kg", bereich: 5, teilung: 0.1, zahlen: 0.5, von: 7, bis: 48 },
  { einheit: "kg", bereich: 10, teilung: 0.2, zahlen: 1, von: 6, bis: 48 },
  { einheit: "g", bereich: 1000, teilung: 20, zahlen: 100, von: 7, bis: 48 },
  { einheit: "g", bereich: 500, teilung: 10, zahlen: 50, von: 11, bis: 49 },
];

function waage(seed: number): Task {
  const next = zufall(seed);
  if (seed % 2 === 0) {
    // Balkenwaage: die Gewichtsstücke in g zusammenzählen, gefragt in kg
    const gramm = ganz(next, 105, 1885, 5);
    return {
      art: "waage",
      form: "balken",
      geraet: geraet({
        name: "Eine Balkenwaage im Gleichgewicht. Links liegt ein Körper, rechts liegen Gewichtsstücke.",
        art: "waage",
        variante: "balken",
        wert: gramm,
        einheit: "g",
        bereich: 2000,
      }),
      richtig: rund(gramm / 1000, 4),
      einheit: "kg",
      toleranz: 0.0006,
      daten: { gramm, anzeige: gramm, einheit: "g" },
    };
  }
  const s = ZEIGER[Math.floor(seed / 2) % ZEIGER.length] as ZeigerSkala;
  const n = ganz(next, s.von, s.bis);
  const wert = rund(n * s.teilung, 4);
  const inKg = s.einheit === "g";
  return {
    art: "waage",
    form: `zeiger-${s.einheit}`,
    geraet: geraet({
      name: `Eine Zeigerwaage mit einer Skala in ${s.einheit === "kg" ? "Kilogramm" : "Gramm"}.`,
      art: "waage",
      variante: "zeiger",
      wert,
      einheit: s.einheit,
      bereich: s.bereich,
      teilung: s.teilung,
      zahlen: s.zahlen,
    }),
    richtig: inKg ? rund(wert / 1000, 4) : rund(wert * 1000, 4),
    einheit: inKg ? "kg" : "g",
    toleranz: inKg ? rund((s.teilung / 1000) * 0.25, 6) : s.teilung * 1000 * 0.25,
    daten: { anzeige: wert, einheit: s.einheit },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Kraftmesser: ein ungewöhnlicher Teilstrich; gezählte Striche sind nicht die Newton

interface KraftSkala {
  bereich: number;
  zahlen: number;
  teilung: number;
}
const KRAFT: readonly KraftSkala[] = [
  { bereich: 10, zahlen: 1, teilung: 0.5 },
  { bereich: 10, zahlen: 5, teilung: 1.25 },
  { bereich: 50, zahlen: 10, teilung: 2 },
  { bereich: 10, zahlen: 2, teilung: 0.4 },
  { bereich: 50, zahlen: 10, teilung: 2.5 },
  { bereich: 5, zahlen: 1, teilung: 0.2 },
];

function kraftmesser(seed: number): Task {
  const next = zufall(seed);
  const s = KRAFT[(seed - 1) % KRAFT.length] as KraftSkala;
  const von = Math.ceil((0.12 * s.bereich) / s.teilung);
  const bis = Math.floor((0.95 * s.bereich) / s.teilung);
  let n = ganz(next, von, bis);
  // nie genau auf einer Zahl: dort bräuchte man die Teilung nicht
  const aufZahl = (k: number) => Math.abs((k * s.teilung) / s.zahlen - Math.round((k * s.teilung) / s.zahlen)) < 1e-6;
  while (aufZahl(n)) n = n + 1 > bis ? von : n + 1;
  return {
    art: "kraftmesser",
    form: `${s.bereich}-N`,
    geraet: geraet({
      name: `Ein Federkraftmesser mit einer Skala bis ${s.bereich} N. Der Zeiger steht auf einem Strich.`,
      art: "kraftmesser",
      wert: rund(n * s.teilung, 4),
      einheit: "N",
      bereich: s.bereich,
      teilung: s.teilung,
      zahlen: s.zahlen,
    }),
    richtig: rund(n * s.teilung, 4),
    einheit: "N",
    toleranz: rund(s.teilung * 0.1, 4),
    daten: { n, teilung: s.teilung, zahlen: s.zahlen, bereich: s.bereich },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Lichtschranke: zwei Uhrzeiten und der Abstand an der Skala; das Tempo aus dem Zeitunterschied

interface Licht {
  v: number;
  x1: number;
  d: number;
}
/** Alle Messungen, bei denen die Zeiten auf zwei Stellen aufgehen, der Lauf höchstens 8 s dauert und der naive Weg abweicht. */
const LICHT: readonly Licht[] = (() => {
  const liste: Licht[] = [];
  for (const v of [1, 2, 2.5, 3, 4, 5, 6, 8])
    for (const x1 of [1, 2, 3, 4])
      for (let d = 2; d <= 12; d++) {
        const t1 = x1 / v;
        const t2 = (x1 + d) / v;
        const glatt = (t: number) => Math.abs(rund(t, 2) - t) < 1e-9;
        if (glatt(t1) && glatt(t2) && lichtLaenge(x1, d) / v <= 8 && Math.abs(d / t2 - v) > 0.2)
          liste.push({ v, x1, d });
      }
  return liste;
})();

function lichtschranke(seed: number): Task {
  const next = zufall(seed);
  const { v, x1, d } = wahl(next, LICHT);
  const t1 = lichtZeit(x1, v);
  const t2 = lichtZeit(x1 + d, v);
  return {
    art: "lichtschranke",
    form: "tempo",
    geraet: geraet({
      name: "Eine Bahn mit zwei Lichtschranken. Ein Körper fährt hindurch. An jeder Schranke steht die Zeit der Uhr, an der Skala der Ort.",
      art: "lichtschranke",
      wert: v,
      einheit: "m",
      anfang: x1,
      abstand: d,
    }),
    richtig: v,
    einheit: "m/s",
    toleranz: 0.05,
    daten: { x1, x2: x1 + d, d, t1, t2 },
  };
}

// ---------------------------------------------------------------------------------------------------------------

/** Die Aufgabe zu einer Nummer. */
export function generate(seed: number, props?: Props): Task {
  switch (props?.art ?? "massband") {
    case "stoppuhr":
      return stoppuhr(seed);
    case "waage":
      return waage(seed);
    case "kraftmesser":
      return kraftmesser(seed);
    case "lichtschranke":
      return lichtschranke(seed);
    default:
      return massband(seed);
  }
}

/** Ob die Antwort richtig ist: eine Zahl innerhalb der Toleranz der Aufgabe. */
export function check(task: Task, answer: Answer): boolean {
  return (
    typeof answer === "number" && Number.isFinite(answer) && Math.abs(answer - task.richtig) <= task.toleranz + 1e-9
  );
}

export const solution = (task: Task): Answer => task.richtig;

/** Eine falsche Antwort: die Antwort des naiven Lösers, sonst eine Zahl daneben. */
export function wrong(task: Task): Answer {
  const n = naiv(task);
  return check(task, n) ? task.richtig + 7 : n;
}

const num = (task: Task, key: string): number => Number(task.daten[key]);

/** Typische Fehler mit der Antwort, die sie geben: je Eintrag von `about.mistakes` einer. */
const FEHLER: { art: Art; text: string; antwort: (t: Task) => number }[] = [
  {
    art: "massband",
    text: "Nur die Marke am Ende des Gegenstands abgelesen, obwohl der Gegenstand nicht bei null beginnt.",
    antwort: (t) => rund(num(t, "b") * num(t, "faktor"), 4),
  },
  {
    art: "stoppuhr",
    text: "Minuten und Sekunden wie eine Dezimalzahl gelesen: 1:35,4 als 1,35 s.",
    antwort: (t) => rund(num(t, "m") + num(t, "s") / 100, 2),
  },
  {
    art: "stoppuhr",
    text: "Eine Minute als hundert Sekunden gerechnet: 1:35,4 als 135 s.",
    antwort: (t) => 100 * num(t, "m") + num(t, "s"),
  },
  {
    art: "waage",
    text: "Die Zahl an der Waage genommen, ohne in die gefragte Einheit umzurechnen (g und kg).",
    antwort: (t) => num(t, "anzeige"),
  },
  {
    art: "kraftmesser",
    text: "Teilstriche gezählt und die Zahl der Striche als Newton genommen.",
    antwort: (t) => num(t, "n"),
  },
  {
    art: "lichtschranke",
    text: "Den Abstand der Schranken durch die zweite Uhrzeit geteilt, obwohl die Uhr schon vor der ersten Schranke lief.",
    antwort: (t) => rund(num(t, "d") / num(t, "t2"), 4),
  },
];

/**
 * Die Antwort, die ein Mensch nach einer Alltagsregel gibt, ohne die Seite: nur das Ende des Maßbands, die Anzeige
 * wie eine Dezimalzahl, die Zahl ohne Umrechnen, die gezählten Striche, Strecke durch die zweite Uhrzeit.
 */
export function naiv(task: Task): Answer {
  return (FEHLER.find((f) => f.art === task.art) as (typeof FEHLER)[number]).antwort(task);
}

const nahAn = (a: number, b: number): boolean => Math.abs(a - b) <= Math.max(Math.abs(b) * 0.01, 1e-6);

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const fehler = FEHLER.filter((f) => f.art === task.art);
  const treffer = fehler.findIndex((f) => nahAn(answer, f.antwort(task)));
  switch (task.art) {
    case "massband": {
      const laengeAnzeige = num(task, "b") - num(task, "a");
      if (nahAn(answer, laengeAnzeige))
        return "Die Länge stimmt, aber in der Einheit des Maßbands. Gefragt ist eine andere Einheit: rechne um. Ein Meter hat hundert Zentimeter.";
      if (treffer === 0)
        return "Das ist die Marke am Ende des Gegenstands. Der Gegenstand beginnt aber nicht bei null. Lies auch die Marke am Anfang ab und ziehe sie ab.";
      return "Lies die Marke am Anfang und die Marke am Ende des Gegenstands ab. Die Länge ist der Unterschied. Rechne danach in die gefragte Einheit um.";
    }
    case "stoppuhr":
      if (treffer === 0)
        return "Der Doppelpunkt trennt Minuten und Sekunden, es ist keine Dezimalzahl. Rechne die Minuten in Sekunden um.";
      if (treffer === 1) return "Eine Minute hat sechzig Sekunden, nicht hundert.";
      return "Rechne die Minuten in Sekunden um und zähle die Sekunden dazu. Die Ziffer nach dem Komma sind Zehntelsekunden.";
    case "waage":
      if (treffer === 0)
        return "Die Zahl an der Waage stimmt, aber sie steht in der anderen Einheit als in der Frage. Rechne um: In einem Kilogramm stecken tausend Gramm.";
      return task.form === "balken"
        ? "Zähle die Zahlen auf den Gewichtsstücken zusammen. Sie stehen in Gramm. Rechne dann in die gefragte Einheit um."
        : "Lies zuerst ab, wo der Zeiger steht: Zähle die Striche seit der letzten Zahl und frage dich, was ein Strich wert ist. Rechne dann um.";
    case "kraftmesser":
      if (treffer === 0)
        return "Du hast Striche gezählt. Ein Strich ist hier nicht ein Newton. Sieh nach, wie viele Striche zwischen zwei Zahlen liegen.";
      return "Sieh dir zwei Zahlen an der Skala an und zähle die Striche dazwischen. Daraus folgt, was ein Strich wert ist. Zähle dann ab der letzten Zahl.";
    default:
      if (treffer === 0)
        return "Du hast durch die zweite Uhrzeit geteilt. Die Uhr lief schon, bevor der Körper die erste Schranke erreichte. Zähle nur die Zeit zwischen den Schranken.";
      return "Das Tempo ist die Strecke zwischen den Schranken geteilt durch die Zeit dafür. Die Zeit ist der Unterschied der beiden Uhrzeiten. Die Strecke liest du an der Skala ab.";
  }
}

/** Die Zahlen der Aufgabe als Text, für alle ohne die Zeichnung (und für den Tutor). */
export const angaben = (task: Task): string => {
  const d = task.daten;
  switch (task.art) {
    case "massband":
      return `Das Maßband zeigt ${String(d["band"])}. Der Gegenstand beginnt bei ${zahl(num(task, "a"), 3)} ${String(d["band"])} und endet bei ${zahl(num(task, "b"), 3)} ${String(d["band"])}.`;
    case "stoppuhr":
      return `Die Stoppuhr zeigt ${zeitText(task.geraet.wert)} (Minuten, Sekunden, Zehntelsekunden).`;
    case "waage":
      return task.form === "balken"
        ? `Die Balkenwaage ist im Gleichgewicht. Auf der rechten Schale liegen Gewichtsstücke mit zusammen ${zahl(num(task, "gramm"))} g.`
        : `Der Zeiger der Waage steht bei ${zahl(num(task, "anzeige"), 3)} ${String(d["einheit"])}.`;
    case "kraftmesser":
      return `Die Skala geht bis ${zahl(num(task, "bereich"))} N, die Zahlen stehen alle ${zahl(num(task, "zahlen"))} N, ein Strich ist ${zahl(num(task, "teilung"), 3)} N. Der Zeiger steht bei ${zahl(task.richtig, 3)} N.`;
    default:
      return `Der Körper passiert die erste Schranke bei ${zahl(num(task, "x1"))} m nach ${fest(num(task, "t1"), 2)} s und die zweite bei ${zahl(num(task, "x2"))} m nach ${fest(num(task, "t2"), 2)} s.`;
  }
};

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string =>
  `${zahl(answer, 4)} ${task?.einheit ?? ""}`.trim();

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return {
    task: `${props.frage} ${angaben(task)}`,
    solution: show(task.richtig, task),
  };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;

export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  return { angaben: angaben(task) };
}

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur Einträge der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  return FEHLER.map((f) => {
    if (f.art !== task.art) return undefined;
    const a = f.antwort(task);
    return check(task, a) ? undefined : a;
  });
}

const ABOUT: Record<Art, string> = {
  massband:
    "Ein Maßband in cm oder m, Ausschnitt ohne Null. Ein Gegenstand liegt von einer Marke zur anderen. Das Kind liest beide Marken ab und gibt die Länge in der anderen Einheit an (cm in m oder m in cm).",
  stoppuhr:
    "Eine Stoppuhr mit Zeiger und Digitalanzeige „m:ss,z“. Das Kind gibt die Zeit in s an. Nach „Prüfen“ läuft die Uhr die letzten Sekunden in Echtzeit.",
  waage:
    "Eine Zeigerwaage in kg oder g, oder eine Balkenwaage mit Gewichtsstücken in g. Das Kind gibt die Masse in der anderen Einheit an.",
  kraftmesser:
    "Ein Federkraftmesser mit ungewöhnlicher Teilung (zum Beispiel 4 Striche auf 5 N). Das Kind gibt die Kraft in N an.",
  lichtschranke:
    "Eine Bahn mit zwei Lichtschranken. An den Schranken stehen zwei Uhrzeiten, der Ort an der Skala. Das Kind gibt das Tempo in m/s an; danach fährt der Körper in Echtzeit durch.",
};

export const about = {
  task: Object.values(ABOUT).join(" Oder: "),
  answer: "Eine Zahl in der Einheit, nach der gefragt ist (Komma oder Punkt); danach „Prüfen“.",
  correct:
    "Richtig ist der Wert, den das gezeigte Gerät anzeigt, umgerechnet in die gefragte Einheit, innerhalb der Toleranz der Aufgabe (ein Viertel Teilstrich bei Zeigern, etwa ein halbes Zentimeter beim Maßband).",
  mistakes: FEHLER.map((f) => f.text),
};
