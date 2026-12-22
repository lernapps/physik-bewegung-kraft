// Die Logik von MessgeraetAufgabe.vue: Messgeräte ablesen. Rein und deterministisch: gleicher Seed, gleiche Aufgabe.
// Die Zahlen einer Aufgabe stehen im Gerät (Skala, Zeiger, Anzeige), nicht im Aufgabentext. Die Antwort ist immer eine
// Zahl in der Einheit der Aufgabe, mit Komma oder Punkt.
import { wahl, zahl, zufall } from "./Mechanik.ts";
import { fest, lichtLaenge, lichtZeit, rund } from "./Messen.ts";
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
  /** Lichtschranke: Sekunden, die die Uhren schon laufen, bevor der Körper losfährt. */
  verzug: number;
  /** Stoppuhr: der Stand beim Start in s; Kraftmesser: der Zeigerstand ohne Last in N. Die Aufgabe zeigt dann zwei
   * Bilder desselben Geräts (vorher und nachher). -1: nur ein Bild. */
  start: number;
  /** Balkenwaage: Gewichtsstücke in g links neben dem Körper. */
  links: number;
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
  start: -1,
  links: 0,
  verzug: 0,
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
  // Band in cm: Zahlen alle 2 cm, Striche alle 0,5 cm. Band in m: Zahlen alle 20 cm, Striche alle 5 cm. Beide Male
  // liegen 3 Striche zwischen zwei Zahlen. Anfang und Ende stehen auf verschiedenen Strichen nach der letzten Zahl,
  // damit der Wert eines Strichs zählt (wer durch die Zahl der Striche teilt, liegt falsch).
  const teil = 5; // in mm (cm-Band) oder cm (m-Band)
  const zahlAbstand = 20;
  const proZahl = zahlAbstand / teil;
  let a = 0;
  let b = 0;
  for (let i = 0; i < 50; i++) {
    a = cm ? ganz(next, 100, 400, 5) : ganz(next, 20, 80, 5);
    b = a + (cm ? ganz(next, 60, 200, 5) : ganz(next, 15, 60, 5));
    const ka = (a % zahlAbstand) / teil;
    const kb = (b % zahlAbstand) / teil;
    if (ka !== kb && ka !== 0 && kb !== 0) break;
  }
  const laenge = b - a;
  if (cm) {
    // a und b in mm; das Band zeigt cm
    return {
      art: "massband",
      form: "cm",
      geraet: geraet({
        name: "Ein Maßband in Zentimetern. Ein Gegenstand liegt daran, sein Anfang und sein Ende stehen an der Skala.",
        art: "massband",
        wert: b / 10,
        anfang: a / 10,
        einheit: "cm",
        bereich: Math.ceil((b / 10 + 3) / 2) * 2,
        teilung: 0.5,
        zahlen: 2,
      }),
      richtig: rund(laenge / 1000, 4),
      einheit: "m",
      toleranz: 0.001,
      daten: { a: a / 10, b: b / 10, band: "cm", faktor: 0.01, proZahl, zahlen: 2 },
    };
  }
  return {
    art: "massband",
    form: "m",
    geraet: geraet({
      name: "Ein Maßband in Metern. Ein Gegenstand liegt daran, sein Anfang und sein Ende stehen an der Skala.",
      art: "massband",
      wert: b / 100,
      anfang: a / 100,
      einheit: "m",
      bereich: rund((Math.ceil((b + 10) / 20) * 20) / 100, 4),
      teilung: 0.05,
      zahlen: 0.2,
    }),
    richtig: laenge,
    einheit: "cm",
    toleranz: 1,
    daten: { a: a / 100, b: b / 100, band: "m", faktor: 100, proZahl, zahlen: 0.2 },
  };
}

/** Wer den Wert eines Strichs als Zahlenabstand durch die Zahl der Striche nimmt (Zaunpfahl), liest `x` so ab. */
function zaunpfahl(x: number, zahlen: number, proZahl: number): number {
  const n = Math.floor(x / zahlen + 1e-9) * zahlen;
  const k = Math.round(((x - n) / zahlen) * proZahl);
  return n + (k * zahlen) / (proZahl - 1);
}

// ---------------------------------------------------------------------------------------------------------------
// Stoppuhr: „m:ss,z“ in Sekunden

function stoppuhr(seed: number): Task {
  // Zwei Stände derselben Stoppuhr ohne Ziffern: beim Start und beim Stopp. Gefragt ist die Dauer. Meist steht der
  // Sekundenzeiger beim Stopp vor dem beim Start (Übertrag über die volle Minute); die Dauer ist immer länger als eine
  // Minute, damit der Zeiger allein nicht reicht.
  const next = zufall(seed);
  const m1 = ganz(next, 0, 2);
  const s1 = ganz(next, 8, 57);
  const ueber = seed % 4 !== 0;
  const s2 = ueber ? ganz(next, 2, s1 - 4) : ganz(next, Math.min(s1 + 3, 58), 59);
  const m2 = m1 + (ueber ? ganz(next, 2, 3) : ganz(next, 1, 2));
  const start = 60 * m1 + s1;
  const stopp = 60 * m2 + s2;
  return {
    art: "stoppuhr",
    form: ueber ? "ueber-die-minute" : "ohne-uebertrag",
    geraet: geraet({
      name: "Zwei Bilder derselben Stoppuhr mit Sekundenzeiger und Minutenzähler: beim Start und beim Stopp.",
      art: "stoppuhr",
      wert: stopp,
      start,
      einheit: "s",
      bereich: 300,
      teilung: 1,
      zahlen: 5,
    }),
    richtig: stopp - start,
    einheit: "s",
    // eine Sekunde daneben zählt noch: bei 360 px liegen die Sekundenstriche eng
    toleranz: 1,
    daten: { m1, s1, m2, s2 },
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
  if (seed % 4 !== 1) {
    // Balkenwaage (drei von vier Aufgaben): rechts Gewichtsstücke, links der Körper und meist noch Gewichtsstücke. Im
    // Gleichgewicht ist links so viel Masse wie rechts: Körper = rechts minus links. Gefragt in kg.
    const koerper = ganz(next, 105, 1385, 5);
    const links = seed % 4 === 0 ? 0 : wahl(next, [20, 50, 100, 200, 500]);
    const rechts = koerper + links;
    return {
      art: "waage",
      form: links > 0 ? "balken-beidseitig" : "balken",
      geraet: geraet({
        name:
          links > 0
            ? "Eine Balkenwaage im Gleichgewicht. Links liegen ein Körper und ein Gewichtsstück, rechts liegen Gewichtsstücke."
            : "Eine Balkenwaage im Gleichgewicht. Links liegt ein Körper, rechts liegen Gewichtsstücke.",
        art: "waage",
        variante: "balken",
        wert: rechts,
        links,
        einheit: "g",
        bereich: 2000,
      }),
      richtig: rund(koerper / 1000, 4),
      einheit: "kg",
      toleranz: 0.0006,
      daten: { gramm: rechts, links, anzeige: koerper, einheit: "g" },
    };
  }
  const s = ZEIGER[Math.floor(seed / 4) % ZEIGER.length] as ZeigerSkala;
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
  // Der Zeiger steht ohne Last meist nicht auf 0 (Nullpunkt verschoben, 1 bis 3 Striche); jede fünfte Aufgabe stimmt.
  const o = seed % 5 === 0 ? 0 : ganz(next, 1, 3);
  if (n + o > bis) n = bis - o;
  while (aufZahl(n)) n = n - 1 < von ? bis - o : n - 1;
  const null0 = rund(o * s.teilung, 4);
  const mit = rund((n + o) * s.teilung, 4);
  return {
    art: "kraftmesser",
    form: o > 0 ? `${s.bereich}-N-verschoben` : `${s.bereich}-N`,
    geraet: geraet({
      name: `Zwei Bilder desselben Federkraftmessers mit einer Skala bis ${s.bereich} N: ohne Last und mit dem Körper.`,
      art: "kraftmesser",
      wert: mit,
      start: null0,
      einheit: "N",
      bereich: s.bereich,
      teilung: s.teilung,
      zahlen: s.zahlen,
    }),
    richtig: rund(n * s.teilung, 4),
    einheit: "N",
    toleranz: rund(s.teilung * 0.1, 4),
    daten: { n: n + o, o, null0, mit, teilung: s.teilung, zahlen: s.zahlen, bereich: s.bereich },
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
  for (const v of [1, 2, 2.5, 4, 5, 8])
    for (const x1 of [1, 2, 3, 4])
      for (let d = 2; d <= 12; d++) {
        const t1 = x1 / v;
        const t2 = (x1 + d) / v;
        // die Uhren haben Striche alle 0,1 s: die Zeiten liegen auf einem Strich
        const glatt = (t: number) => Math.abs(rund(t, 1) - t) < 1e-9;
        if (glatt(t1) && glatt(t2) && lichtLaenge(x1, d) / v <= 8 && Math.abs(d / t2 - v) > 0.2)
          liste.push({ v, x1, d });
      }
  return liste;
})();

function lichtschranke(seed: number): Task {
  const next = zufall(seed);
  const { v, x1, d } = wahl(next, LICHT);
  // Die Uhren laufen schon, bevor der Körper losfährt: Ort durch Uhrzeit ist nicht das Tempo.
  const t0 = rund(ganz(next, 2, 10) / 10, 1);
  const t1 = rund(t0 + lichtZeit(x1, v), 4);
  const t2 = rund(t0 + lichtZeit(x1 + d, v), 4);
  return {
    art: "lichtschranke",
    form: "tempo",
    geraet: geraet({
      name: "Eine Bahn mit zwei Lichtschranken. Ein Körper fährt hindurch. Über der Bahn zeigt für jede Schranke eine Uhr mit Zeiger und Skala die Zeit, unten zeigt die Skala den Ort.",
      art: "lichtschranke",
      wert: v,
      einheit: "m",
      anfang: x1,
      abstand: d,
      verzug: t0,
    }),
    richtig: v,
    einheit: "m/s",
    toleranz: 0.05,
    daten: { x1, x2: x1 + d, d, t1, t2, t0 },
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

const istBalken = (t: Task): boolean => t.form.startsWith("balken");

/** Typische Fehler mit der Antwort, die sie geben: je Eintrag von `about.mistakes` einer. */
const FEHLER: { art: Art; text: string; antwort: (t: Task) => number }[] = [
  {
    art: "massband",
    text: "Nur die Marke am Ende des Gegenstands abgelesen, obwohl der Gegenstand nicht bei null beginnt.",
    antwort: (t) => rund(num(t, "b") * num(t, "faktor"), 4),
  },
  {
    art: "massband",
    text: "Ende minus Anfang gerechnet, aber nicht in die gefragte Einheit umgerechnet.",
    antwort: (t) => rund(num(t, "b") - num(t, "a"), 4),
  },
  {
    art: "massband",
    text: "Den Wert eines Strichs falsch bestimmt: den Abstand zweier Zahlen durch die Zahl der Striche geteilt statt durch die Zahl der Stücke.",
    antwort: (t) =>
      rund(
        (zaunpfahl(num(t, "b"), num(t, "zahlen"), num(t, "proZahl")) -
          zaunpfahl(num(t, "a"), num(t, "zahlen"), num(t, "proZahl"))) *
          num(t, "faktor"),
        4,
      ),
  },
  {
    art: "stoppuhr",
    text: "Die Zeiten wie Dezimalzahlen abgezogen: 2:05 minus 0:50 als 205 − 50.",
    antwort: (t) => 100 * num(t, "m2") + num(t, "s2") - (100 * num(t, "m1") + num(t, "s1")),
  },
  {
    art: "stoppuhr",
    text: "Nur den Stand beim Stopp abgelesen und den Stand beim Start vergessen.",
    antwort: (t) => 60 * num(t, "m2") + num(t, "s2"),
  },
  {
    art: "stoppuhr",
    text: "Nur die Sekundenzeiger verglichen und die Minuten vergessen.",
    antwort: (t) => (((num(t, "s2") - num(t, "s1")) % 60) + 60) % 60,
  },
  {
    art: "waage",
    text: "Die Masse abgelesen, aber nicht in die gefragte Einheit umgerechnet (g und kg).",
    antwort: (t) => num(t, "anzeige"),
  },
  {
    art: "waage",
    text: "Bei der Balkenwaage nur die Gewichtsstücke rechts zusammengezählt und die Gewichtsstücke neben dem Körper vergessen.",
    antwort: (t) => (istBalken(t) ? rund(num(t, "gramm") / 1000, 4) : num(t, "anzeige")),
  },
  {
    art: "kraftmesser",
    text: "Teilstriche gezählt und die Zahl der Striche als Newton genommen.",
    antwort: (t) => num(t, "n"),
  },
  {
    art: "kraftmesser",
    text: "Nur das Bild mit dem Körper abgelesen und den verschobenen Nullpunkt nicht abgezogen.",
    antwort: (t) => num(t, "mit"),
  },
  {
    art: "lichtschranke",
    text: "Den Abstand der Schranken durch die zweite Uhrzeit geteilt, obwohl die Uhr schon vor der ersten Schranke lief.",
    antwort: (t) => rund(num(t, "d") / num(t, "t2"), 4),
  },
  {
    art: "lichtschranke",
    text: "Den Ort der zweiten Schranke durch ihre Uhrzeit geteilt, obwohl die Uhren schon vor dem Losfahren liefen.",
    antwort: (t) => rund(num(t, "x2") / num(t, "t2"), 4),
  },
];

/**
 * Die Antwort, die ein Mensch nach einer Alltagsregel gibt, ohne die Seite: nur das Ende des Maßbands, die Anzeige
 * wie eine Dezimalzahl, die Zahl ohne Umrechnen, die gezählten Striche, Strecke durch die zweite Uhrzeit.
 */
export function naiv(task: Task): Answer {
  return (FEHLER.find((f) => f.art === task.art) as (typeof FEHLER)[number]).antwort(task);
}

/** Alle naiven Löser der Art dieser Aufgabe (Alltagsregel, Dreisatz, Zählen ohne die Seite). Jeder liegt meist falsch. */
export function naiveLoeser(art: Art): ((task: Task) => Answer)[] {
  return FEHLER.filter((f) => f.art === art).map((f) => f.antwort);
}

const nahAn = (a: number, b: number): boolean => Math.abs(a - b) <= Math.max(Math.abs(b) * 0.01, 1e-6);

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const fehler = FEHLER.filter((f) => f.art === task.art);
  const treffer = fehler.findIndex((f) => nahAn(answer, f.antwort(task)));
  switch (task.art) {
    case "massband":
      if (treffer === 1)
        return "Die Länge stimmt, aber in der Einheit des Maßbands. Gefragt ist eine andere Einheit: rechne um. Ein Meter hat hundert Zentimeter.";
      if (treffer === 0)
        return "Das ist die Marke am Ende des Gegenstands. Der Gegenstand beginnt aber nicht bei null. Lies auch die Marke am Anfang ab und ziehe sie ab.";
      if (treffer === 2)
        return "Ein Strich ist hier weniger wert, als du rechnest. Zwischen zwei Zahlen teilen die Striche die Strecke in ein Stück mehr, als es Striche sind.";
      return "Lies die Marke am Anfang und die Marke am Ende des Gegenstands ab. Die Länge ist der Unterschied. Rechne danach in die gefragte Einheit um.";
    case "stoppuhr":
      if (treffer === 0)
        return "Eine Minute hat sechzig Sekunden, nicht hundert. Rechne beide Stände erst ganz in Sekunden um und ziehe dann ab.";
      if (treffer === 1)
        return "Das ist der Stand beim Stopp. Die Uhr stand beim Start aber nicht auf null. Ziehe den Stand beim Start ab.";
      if (treffer === 2)
        return "Du hast nur die Sekundenzeiger verglichen. Sieh auch auf den Minutenzähler: Zwischen Start und Stopp liegt mehr als eine Runde.";
      return "Lies beide Stände ab: Minutenzähler und Sekundenzeiger. Rechne jeden in Sekunden um und ziehe den Start vom Stopp ab.";
    case "waage":
      if (treffer === 0)
        return "Die Masse stimmt, aber sie steht in der anderen Einheit als in der Frage. Rechne um: In einem Kilogramm stecken tausend Gramm.";
      if (treffer === 1 && istBalken(task))
        return "Links liegt neben dem Körper noch ein Gewichtsstück. Im Gleichgewicht ist links so viel Masse wie rechts. Ziehe das Gewichtsstück neben dem Körper ab.";
      return istBalken(task)
        ? "Zähle die Gewichtsstücke rechts zusammen und ziehe die Gewichtsstücke links neben dem Körper ab. Sie stehen in Gramm. Rechne dann in die gefragte Einheit um."
        : "Lies zuerst ab, wo der Zeiger steht: Zähle die Striche seit der letzten Zahl und frage dich, was ein Strich wert ist. Rechne dann um.";
    case "kraftmesser":
      if (treffer === 0)
        return "Du hast Striche gezählt. Ein Strich ist hier nicht ein Newton. Sieh nach, wie viele Striche zwischen zwei Zahlen liegen.";
      if (treffer === 1)
        return "Sieh dir das Bild ohne Last an: Der Zeiger steht dort nicht auf 0. Die Kraft ist nur der Weg des Zeigers ab dieser Stelle.";
      return "Bestimme, was ein Strich wert ist. Lies beide Bilder ab und ziehe den Stand ohne Last vom Stand mit dem Körper ab.";
    default:
      if (treffer === 0)
        return "Du hast durch die zweite Uhrzeit geteilt. Die Uhr lief schon, bevor der Körper die erste Schranke erreichte. Zähle nur die Zeit zwischen den Schranken.";
      if (treffer === 1)
        return "Die Uhren liefen schon, bevor der Körper losfuhr. Ort durch Uhrzeit ist darum nicht sein Tempo. Nimm die Strecke und die Zeit zwischen den beiden Schranken.";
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
      return `Beim Start steht der Minutenzähler auf ${zahl(num(task, "m1"))} min und der Sekundenzeiger auf ${zahl(num(task, "s1"))} s. Beim Stopp steht der Minutenzähler auf ${zahl(num(task, "m2"))} min und der Sekundenzeiger auf ${zahl(num(task, "s2"))} s.`;
    case "waage":
      return istBalken(task)
        ? `Die Balkenwaage ist im Gleichgewicht. Auf der rechten Schale liegen Gewichtsstücke mit zusammen ${zahl(num(task, "gramm"))} g${num(task, "links") > 0 ? `, auf der linken neben dem Körper ein Gewichtsstück mit ${zahl(num(task, "links"))} g` : ""}.`
        : `Der Zeiger der Waage steht bei ${zahl(num(task, "anzeige"), 3)} ${String(d["einheit"])}.`;
    case "kraftmesser":
      return `Die Skala geht bis ${zahl(num(task, "bereich"))} N, die Zahlen stehen alle ${zahl(num(task, "zahlen"))} N, ein Strich ist ${zahl(num(task, "teilung"), 3)} N. Ohne Last steht der Zeiger bei ${zahl(num(task, "null0"), 3)} N, mit dem Körper bei ${zahl(num(task, "mit"), 3)} N.`;
    default:
      return `Die Uhren laufen schon, bevor der Körper losfährt. Der Körper passiert die erste Schranke bei ${zahl(num(task, "x1"))} m; ihre Uhr zeigt ${fest(num(task, "t1"), 1)} s. Die zweite steht bei ${zahl(num(task, "x2"))} m; ihre Uhr zeigt ${fest(num(task, "t2"), 1)} s.`;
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
    "Ein Maßband in cm (Zahlen alle 2 cm, Striche alle 0,5 cm) oder in m (Zahlen alle 0,2 m, Striche alle 5 cm), Ausschnitt ohne Null. Ein Gegenstand liegt zwischen zwei Strichen. Das Kind bestimmt den Wert eines Strichs, liest beide Marken ab und gibt die Länge in der anderen Einheit an.",
  stoppuhr:
    "Zwei Bilder einer Stoppuhr ohne Ziffern (Sekundenzeiger und Minutenzähler): beim Start und beim Stopp. Das Kind gibt die Dauer in s an; meist geht sie über eine volle Minute hinweg.",
  waage:
    "Eine Zeigerwaage in kg oder g, oder eine Balkenwaage mit Gewichtsstücken in g, oft auch links neben dem Körper. Das Kind gibt die Masse des Körpers in der anderen Einheit an.",
  kraftmesser:
    "Zwei Bilder eines Federkraftmessers mit ungewöhnlicher Teilung (zum Beispiel 4 Striche auf 5 N): ohne Last (Zeiger meist nicht auf 0) und mit dem Körper. Das Kind gibt die Kraft in N an.",
  lichtschranke:
    "Eine Bahn mit zwei Lichtschranken. Für jede Schranke zeigt eine Uhr mit Zeiger und Skala die Zeit, den Ort zeigt die Skala der Bahn. Das Kind gibt das Tempo in m/s an; danach fährt der Körper in Echtzeit durch.",
};

export const about = {
  task: Object.values(ABOUT).join(" Oder: "),
  answer: "Eine Zahl in der Einheit, nach der gefragt ist (Komma oder Punkt); danach „Prüfen“.",
  correct:
    "Richtig ist der Wert, den das gezeigte Gerät anzeigt, umgerechnet in die gefragte Einheit, innerhalb der Toleranz der Aufgabe (ein Viertel Teilstrich bei Zeigern, etwa ein halbes Zentimeter beim Maßband).",
  mistakes: FEHLER.map((f) => f.text),
};
