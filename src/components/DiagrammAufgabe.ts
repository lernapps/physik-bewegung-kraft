// Die Logik von DiagrammAufgabe.vue: Aufgaben zu Weg-Zeit- und Geschwindigkeit-Zeit-Diagrammen. Rein und deterministisch:
// gleicher Seed, gleiche Aufgabe. Die Prüfung rechnet mit Diagramm.ts, wie die Anzeige. Die Zahlen einer Aufgabe stehen im
// Diagramm (Skala, Linie, markierte Zeit), nicht im Aufgabentext.
import {
  aufRaster,
  beschreibe,
  gesamtDauer,
  gesamtWeg,
  kurve,
  ortBei,
  skala,
  tempoBei,
  teile,
  tempoEnde,
  wegDes,
} from "./Diagramm.ts";
import type { Abschnitt, Beschl, Teil } from "./Diagramm.ts";
import { wahl, zahl, zufall } from "./Mechanik.ts";

export type Art = "weg-ablesen" | "tempo-ablesen" | "zuordnen" | "geschichte" | "beschleunigung-ablesen";

export interface Props {
  art: Art;
  /** Die Frage über dem Diagramm. */
  frage: string;
}

export type Answer = string | number;
export type Zeige = "werte" | "spur" | "raster" | "steigung";

/** Ein Diagramm, wie die Aufgabe es zeigt: die Props von Diagramm.vue. */
export interface Bild {
  name: string;
  art: "st" | "vt";
  abschnitte: Abschnitt[];
  beschleunigung?: Beschl;
  abschnitt?: number;
  marke?: number;
  marke2?: number;
  bis?: number;
  klein?: boolean;
  beschriftung?: string;
  smax?: number;
  vmax?: number;
}

export interface Task {
  art: Art;
  haupt: Bild;
  /** Was das Diagramm von Anfang an zeigt, und was erst nach „Prüfen“ dazukommt. */
  zeigen: Zeige[];
  nach: Zeige[];
  optionen: { wert: string; text: string; bild?: Bild }[];
  richtig: Answer;
  eingabe: "wahl" | "zahl";
  einheit: string;
  /** Die Zahlen der Aufgabe für den Tutor und die Rückmeldung. */
  daten: Record<string, number | string>;
  fall: string;
}

// ---------------------------------------------------------------------------------------------------------------
// Hilfen

/** Die Teile eines Bildes. */
export const teileVon = (b: Bild): Teil[] => teile(b.abschnitte, b.beschleunigung);

/** Ein Versuch nach dem anderen, bis einer eine Aufgabe liefert (die Zufallsfolge macht es für jeden Seed gleich). */
function ziehe<T>(versuch: () => T | undefined): T {
  for (let i = 0; i < 1000; i++) {
    const x = versuch();
    if (x !== undefined) return x;
  }
  throw new Error("keine Aufgabe gefunden");
}

/** Abschnitte mit ganzen Sekunden und Geschwindigkeiten; benachbarte verschieden, höchstens ein Stillstand. */
function folge(
  next: () => number,
  n: number,
  dauern: readonly number[],
  tempi: readonly number[],
  gesamt: number,
): Abschnitt[] | undefined {
  const liste: Abschnitt[] = [];
  for (let i = 0; i < n; i++) liste.push({ dauer: wahl(next, dauern), v: wahl(next, tempi) });
  if (liste.reduce((s, x) => s + x.dauer, 0) > gesamt) return undefined;
  if (liste.some((x, i) => i > 0 && x.v === (liste[i - 1] as Abschnitt).v)) return undefined;
  if (liste.filter((x) => x.v === 0).length > 1) return undefined;
  return liste;
}

const mischen = <T>(next: () => number, liste: readonly T[]): T[] => {
  const a = [...liste];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [a[i], a[j]] = [a[j] as T, a[i] as T];
  }
  return a;
};

const ST = "Weg-Zeit-Diagramm eines Fahrzeugs";
const TEMPI = [0, 1, 2, 3, 4, 5, 6];

// ---------------------------------------------------------------------------------------------------------------
// Weg ablesen: die Strecke zwischen zwei markierten Zeiten (Ort später minus Ort früher)

/** Die Skala der Weg-Achse eines Bildes, wie Diagramm.vue sie zeichnet. */
const wegSkala = (ts: readonly Teil[]) => skala(gesamtWeg(ts), 8);

function wegAblesen(seed: number): Task {
  const next = zufall(seed);
  const z = ziehe(() => {
    const ab = folge(next, wahl(next, [2, 3]), [2, 3, 4], TEMPI, 11);
    if (!ab) return undefined;
    const ts = teile(ab);
    const dauer = gesamtDauer(ts);
    const t1 = 1 + Math.floor(next() * (dauer - 2));
    const t2 = t1 + 2 + Math.floor(next() * (dauer - t1 - 1));
    if (t2 > dauer) return undefined;
    const s1 = ortBei(ts, t1);
    const s2 = ortBei(ts, t2);
    const sk = wegSkala(ts);
    // beide Orte liegen auf einer Rasterlinie; der frühere ist nicht 0, die Strecke nicht gleich dem späteren Ort oder der Zeit
    if (s1 < 2 || !aufRaster(s1, sk) || !aufRaster(s2, sk)) return undefined;
    if (s2 - s1 < 2 || Math.abs(s2 - s1 - (t2 - t1)) < 1) return undefined;
    return { ab, t1, t2, s1, s2 };
  });
  return {
    art: "weg-ablesen",
    haupt: { name: ST, art: "st", abschnitte: z.ab, marke: z.t1, marke2: z.t2, bis: z.t2 },
    zeigen: ["raster"],
    nach: ["spur", "werte"],
    optionen: [],
    richtig: z.s2 - z.s1,
    eingabe: "zahl",
    einheit: "m",
    daten: { t1: z.t1, t2: z.t2, s1: z.s1, s2: z.s2 },
    fall: "weg",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Tempo ablesen: die Steigung in einem markierten Abschnitt, der nicht bei 0 s und 0 m beginnt

function tempoAblesen(seed: number): Task {
  const next = zufall(seed);
  const z = ziehe(() => {
    const ab = folge(next, wahl(next, [2, 3, 3]), [2, 3, 4], TEMPI, 11);
    if (!ab) return undefined;
    const i = 1 + Math.floor(next() * (ab.length - 1));
    const v = (ab[i] as Abschnitt).v;
    const ts = teile(ab);
    const p = ts[i] as Teil;
    const sEnde = p.s0 + wegDes(p);
    const tEnde = p.t0 + p.dauer;
    const sk = wegSkala(ts);
    // Anfang und Ende des Abschnitts liegen auf Rasterlinien, der Abschnitt beginnt nicht bei 0 m
    if (p.s0 < 2 || !aufRaster(p.s0, sk) || !aufRaster(sEnde, sk)) return undefined;
    // „höher ist schneller“ und „Ort durch Zeit vom Ursprung“ dürfen nicht zufällig stimmen
    if (Math.abs(sEnde - v) < 2 || Math.abs(sEnde / tEnde - v) < 0.3) return undefined;
    return { ab, i, v, sEnde, tEnde };
  });
  return {
    art: "tempo-ablesen",
    haupt: { name: ST, art: "st", abschnitte: z.ab, abschnitt: z.i },
    zeigen: ["raster"],
    nach: ["steigung", "spur", "werte"],
    optionen: [],
    richtig: z.v,
    eingabe: "zahl",
    einheit: "m/s",
    daten: { abschnitt: z.i + 1, sEnde: z.sEnde, tEnde: z.tEnde },
    fall: z.v === 0 ? "stillstand" : "fahrt",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Zuordnen: zu einem Weg-Zeit-Diagramm das Geschwindigkeit-Zeit-Diagramm wählen

function zuordnen(seed: number): Task {
  const next = zufall(seed);
  const ab = ziehe(() => {
    const x = folge(next, 3, [2, 3, 4], TEMPI, 11);
    // drei verschiedene Tempi: dann sind „umgekehrt“ und „vertauscht“ verschieden von der Lösung und voneinander
    return x && new Set(x.map((a) => a.v)).size === 3 ? x : undefined;
  });
  const ts = teile(ab);
  const vTop = Math.max(...ab.map((x) => x.v));
  // das Bild mit der Form des Weg-Zeit-Diagramms: seine Werte sind der Weg durch k, die Steigung steigt mit der Geschwindigkeit
  const k = Math.max(1, Math.ceil(gesamtWeg(ts) / vTop));
  const form: Abschnitt[] = ts.map((p) => ({ dauer: p.dauer, v: p.s0 / k, a: p.v0 / k }));
  const umgekehrt: Abschnitt[] = ab.map((x, i) => ({ dauer: x.dauer, v: (ab[ab.length - 1 - i] as Abschnitt).v }));
  // die Tempi der ersten beiden Abschnitte vertauscht: die Dauern stimmen, die Reihenfolge nicht
  const vertauscht: Abschnitt[] = ab.map((x, i) => ({
    dauer: x.dauer,
    v: (ab[i === 0 ? 1 : i === 1 ? 0 : i] as Abschnitt).v,
  }));
  const reihe: { fall: string; ab: Abschnitt[] }[] = mischen(next, [
    { fall: "umgekehrt", ab: umgekehrt },
    { fall: "form", ab: form },
    { fall: "vertauscht", ab: vertauscht },
  ]);
  // die richtige Wahl steht reihum an jeder Stelle: A, B, C und D sind gleich oft richtig
  reihe.splice((seed - 1) % 4, 0, { fall: "richtig", ab });
  const vmax = vTop;
  const optionen = reihe.map((r, i) => {
    const wert = "ABCD"[i] as string;
    return {
      wert,
      text: `Diagramm ${wert}`,
      bild: {
        name: `Geschwindigkeit-Zeit-Diagramm ${wert}`,
        art: "vt" as const,
        abschnitte: r.ab,
        klein: true,
        beschriftung: wert,
        vmax,
      },
    };
  });
  return {
    art: "zuordnen",
    haupt: { name: ST, art: "st", abschnitte: ab },
    zeigen: ["raster"],
    nach: ["spur", "werte"],
    optionen,
    richtig: optionen[reihe.findIndex((r) => r.fall === "richtig")]?.wert ?? "A",
    eingabe: "wahl",
    einheit: "",
    daten: { k, umgekehrt: optionen[reihe.findIndex((r) => r.fall === "umgekehrt")]?.wert ?? "A" },
    fall: "zuordnen",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Geschichte: welche Aussage passt sicher zum Weg-Zeit-Diagramm?

interface Aussage {
  id: string;
  text: string;
  /** Die Aussage liest die Linie als Bild der Strecke („bergauf“). */
  bild: boolean;
  gilt: (ts: readonly Teil[]) => boolean;
}

const still = (p: Teil | undefined): boolean => p !== undefined && p.v0 === 0 && p.a === 0;
const AUSSAGEN: Aussage[] = [
  {
    id: "steht-mitte",
    text: "Das Fahrzeug bleibt zwischendurch stehen und fährt dann weiter.",
    bild: false,
    gilt: (ts) => ts.some((p, i) => i > 0 && i < ts.length - 1 && still(p)),
  },
  {
    id: "steht-ende",
    text: "Das Fahrzeug fährt zuerst und bleibt am Ende stehen.",
    bild: false,
    gilt: (ts) => ts.length > 1 && still(ts[ts.length - 1]) && !still(ts[0]),
  },
  {
    id: "steht-anfang",
    text: "Das Fahrzeug steht zuerst und fährt dann los.",
    bild: false,
    gilt: (ts) => ts.length > 1 && still(ts[0]) && !still(ts[ts.length - 1]),
  },
  {
    id: "gleich",
    text: "Das Fahrzeug fährt die ganze Zeit gleich schnell.",
    bild: false,
    gilt: (ts) => ts.every((p) => p.a === 0 && p.v0 === (ts[0] as Teil).v0) && (ts[0]?.v0 ?? 0) > 0,
  },
  {
    id: "schneller-spaeter",
    text: "Das Fahrzeug fährt am Schluss schneller als am Anfang.",
    bild: false,
    // Tempo am Schluss (Ende des letzten Abschnitts) gegen Tempo am Anfang, auch bei gleichmäßig schneller werdenden Abschnitten
    gilt: (ts) => ts.length > 0 && tempoEnde(ts[ts.length - 1] as Teil) > (ts[0] as Teil).v0 + 1e-9,
  },
  {
    id: "langsamer-spaeter",
    text: "Das Fahrzeug fährt am Schluss langsamer als am Anfang.",
    bild: false,
    gilt: (ts) => ts.length > 0 && tempoEnde(ts[ts.length - 1] as Teil) < (ts[0] as Teil).v0 - 1e-9,
  },
  {
    id: "wird-schneller",
    text: "Das Fahrzeug wird immer schneller.",
    bild: false,
    gilt: (ts) => ts.length > 0 && ts.every((p) => p.a > 0),
  },
  {
    id: "zurueck",
    text: "Das Fahrzeug fährt zwischendurch ein Stück zurück.",
    bild: false,
    gilt: () => false,
  },
  {
    id: "bergauf",
    text: "Das Fahrzeug fährt einen Berg hinauf.",
    bild: true,
    gilt: () => false,
  },
  {
    id: "huegel",
    text: "Das Fahrzeug fährt über einen Hügel: hinauf und auf der anderen Seite wieder hinunter.",
    bild: true,
    gilt: () => false,
  },
  {
    id: "bergauf-eben",
    text: "Das Fahrzeug fährt erst einen Berg hinauf und dann auf einer ebenen Strecke weiter.",
    bild: true,
    gilt: () => false,
  },
  {
    id: "kurve",
    text: "Das Fahrzeug fährt um eine Kurve.",
    bild: true,
    gilt: () => false,
  },
];

const FAELLE: readonly ((next: () => number) => Abschnitt[])[] = [
  (n) => [
    { dauer: 3, v: wahl(n, [2, 3, 4]) },
    { dauer: wahl(n, [3, 4]), v: 0 },
    { dauer: 3, v: wahl(n, [3, 4, 5]) },
  ],
  (n) => {
    const v = wahl(n, [1, 2, 3]);
    return [
      { dauer: 4, v },
      { dauer: 4, v: v + wahl(n, [2, 3]) },
    ];
  },
  (n) => {
    const v = wahl(n, [4, 5, 6]);
    return [
      { dauer: 4, v },
      { dauer: 4, v: v - wahl(n, [2, 3]) },
    ];
  },
  (n) => [
    { dauer: 4, v: wahl(n, [2, 3, 4, 5]) },
    { dauer: wahl(n, [3, 4]), v: 0 },
  ],
  (n) => [
    { dauer: wahl(n, [2, 3]), v: 0 },
    { dauer: 5, v: wahl(n, [3, 4, 5]) },
  ],
  (n) => [{ dauer: wahl(n, [6, 8]), v: 0, a: wahl(n, [0.5, 1, 1.5]) }],
  (n) => [{ dauer: 8, v: wahl(n, [2, 3, 4]) }],
  (n) => {
    const v = wahl(n, [1, 2]);
    return [
      { dauer: 3, v },
      { dauer: 3, v: v + 2 },
      { dauer: 3, v: v + 4 },
    ];
  },
];

function geschichte(seed: number): Task {
  const next = zufall(seed);
  const nr = (seed - 1) % FAELLE.length;
  const ab = (FAELLE[nr] as (n: () => number) => Abschnitt[])(next);
  const ts = teile(ab);
  const wahr = AUSSAGEN.filter((a) => !a.bild && a.gilt(ts));
  const falsch = mischen(
    next,
    AUSSAGEN.filter((a) => !a.bild && !a.gilt(ts)),
  );
  const richtig = wahl(next, wahr);
  const bild = wahl(
    next,
    AUSSAGEN.filter((a) => a.bild),
  );
  const reihe = mischen(next, [bild, falsch[0] as Aussage, falsch[1] as Aussage]);
  // die richtige Aussage steht reihum an jeder Stelle (A bis D gleich oft); die Fälle wechseln im Takt 8, die Stelle im Takt 4
  reihe.splice(Math.floor((seed - 1) / FAELLE.length) % 4, 0, richtig);
  const optionen = reihe.map((a, i) => ({ wert: "ABCD"[i] as string, text: a.text }));
  return {
    art: "geschichte",
    haupt: { name: ST, art: "st", abschnitte: ab },
    zeigen: ["raster"],
    nach: ["spur", "werte"],
    optionen,
    richtig: optionen[reihe.indexOf(richtig)]?.wert ?? "A",
    eingabe: "wahl",
    einheit: "",
    daten: { fall: nr, bild: bild.id, richtig: richtig.id },
    fall: richtig.id,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Beschleunigung ablesen: die Steigung im Geschwindigkeit-Zeit-Diagramm

function beschleunigungAblesen(seed: number): Task {
  const next = zufall(seed);
  const z = ziehe(() => {
    const v0 = wahl(next, [2, 3, 4, 5, 6]);
    const a = wahl(next, [0.5, 1, 1.5, 2, 2.5, 3]);
    const dauer = wahl(next, [4, 6, 8]);
    // Endwert durch Endzeit darf nicht in die Nähe der Beschleunigung kommen
    return v0 / dauer < 0.4 ? undefined : { v0, a, dauer };
  });
  return {
    art: "beschleunigung-ablesen",
    haupt: {
      name: "Geschwindigkeit-Zeit-Diagramm eines Fahrzeugs",
      art: "vt",
      abschnitte: [],
      beschleunigung: { v0: z.v0, a: z.a, dauer: z.dauer },
    },
    zeigen: ["raster"],
    nach: ["steigung", "spur", "werte"],
    optionen: [],
    richtig: z.a,
    eingabe: "zahl",
    einheit: "m/s²",
    daten: { v0: z.v0, vEnde: z.v0 + z.a * z.dauer, dauer: z.dauer },
    fall: z.v0 > 0 ? "mit-anfangstempo" : "aus-dem-stand",
  };
}

// ---------------------------------------------------------------------------------------------------------------

/** Die Aufgabe zu einer Nummer. */
export function generate(seed: number, props?: Props): Task {
  switch (props?.art ?? "weg-ablesen") {
    case "tempo-ablesen":
      return tempoAblesen(seed);
    case "zuordnen":
      return zuordnen(seed);
    case "geschichte":
      return geschichte(seed);
    case "beschleunigung-ablesen":
      return beschleunigungAblesen(seed);
    default:
      return wegAblesen(seed);
  }
}

const TOLERANZ: Record<Art, number> = {
  "weg-ablesen": 0.5,
  "tempo-ablesen": 0.1,
  zuordnen: 0,
  geschichte: 0,
  "beschleunigung-ablesen": 0.1,
};

/** Ob die Antwort richtig ist. Zahlen: innerhalb der Ablesegenauigkeit der Art. */
export function check(task: Task, answer: Answer): boolean {
  if (typeof task.richtig === "string") return answer === task.richtig;
  if (typeof answer !== "number" || !Number.isFinite(answer)) return false;
  return Math.abs(answer - task.richtig) <= TOLERANZ[task.art] + 1e-9;
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (typeof task.richtig === "number") return task.richtig + 7;
  return task.optionen.map((o) => o.wert).find((w) => w !== task.richtig) ?? "A";
}

/** Wie ähnlich zwei Kurven in ihrer Form sind (auf ihren größten Wert bezogen): kleiner ist ähnlicher. */
function formAbstand(a: readonly Teil[], artA: "st" | "vt", b: readonly Teil[], artB: "st" | "vt"): number {
  const dauer = Math.max(gesamtDauer(a), gesamtDauer(b));
  const wert = (ts: readonly Teil[], art: "st" | "vt", t: number) => (art === "st" ? ortBei(ts, t) : tempoBei(ts, t));
  const n = 48;
  const proben = Array.from({ length: n + 1 }, (_, i) => (dauer * i) / n);
  const hoch = (ts: readonly Teil[], art: "st" | "vt") => Math.max(1e-9, ...proben.map((t) => wert(ts, art, t)));
  const ha = hoch(a, artA);
  const hb = hoch(b, artB);
  return proben.reduce((s, t) => s + (wert(a, artA, t) / ha - wert(b, artB, t) / hb) ** 2, 0);
}

const num = (task: Task, k: string): number => Number(task.daten[k]);

/** Die Option, die eine Regel wählt: die Aussage oder das Bild mit der gegebenen Eigenschaft. */
const optionMitFall = (task: Task, fall: string): Answer =>
  task.optionen.find((o) => (o.bild?.name ?? "") === fall || AUSSAGEN.find((a) => a.text === o.text)?.id === fall)
    ?.wert ?? "A";

/**
 * Die naiven Löser je Art: Antworten nach einer Alltagsregel, ohne die Seite. Der erste ist der typische Fehler (`naiv`).
 * Die Linie ist ein Bild der Strecke, das v-t-Diagramm sieht aus wie das s-t-Diagramm, „höher heißt schneller“, Ort
 * statt Strecke, Ort durch Zeit vom Ursprung, Endwert durch Endzeit.
 */
const LOESER: Record<Art, ((task: Task) => Answer)[]> = {
  "weg-ablesen": [
    // „Der Ort zur späteren Zeit ist die Strecke“
    (t) => num(t, "s2"),
    // „Die Zeitachse ablesen“: der Abstand der beiden Zeiten
    (t) => num(t, "t2") - num(t, "t1"),
  ],
  "tempo-ablesen": [
    // „Höher heißt schneller“: der Weg am Ende des Abschnitts
    (t) => num(t, "sEnde"),
    // „Ort durch Zeit“ vom Ursprung aus, als begänne der Abschnitt bei 0 s und 0 m
    (t) => num(t, "sEnde") / num(t, "tEnde"),
  ],
  zuordnen: [
    // „Das v-t-Diagramm sieht aus wie das s-t-Diagramm“
    (t) => {
      const haupt = teileVon(t.haupt);
      let best = t.optionen[0];
      let bestAbstand = Infinity;
      for (const o of t.optionen) {
        if (!o.bild) continue;
        const x = formAbstand(haupt, "st", teileVon(o.bild), "vt");
        if (x < bestAbstand) {
          best = o;
          bestAbstand = x;
        }
      }
      return best?.wert ?? "A";
    },
    // „Die Stufen in umgekehrter Reihenfolge“: das Bild, das von rechts nach links gelesen ist
    (t) => String(t.daten["umgekehrt"] ?? "A"),
  ],
  geschichte: [
    // „Die Linie ist ein Bild der Strecke“: die Aussage mit Berg, Hügel oder Kurve
    (t) => optionMitFall(t, String(t.daten["bild"])),
    // „Immer die erste Aussage“
    () => "A",
  ],
  "beschleunigung-ablesen": [
    // „Endwert durch Endzeit“
    (t) => num(t, "vEnde") / num(t, "dauer"),
    // „Zunahme der Geschwindigkeit“, ohne durch die Zeit zu teilen
    (t) => num(t, "vEnde") - num(t, "v0"),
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
    case "weg-ablesen":
      if (falsch)
        return "Das ist der Ort zur späteren Zeit, also wie weit das Fahrzeug dann vom Start entfernt ist. Gefragt ist die Strecke zwischen den beiden Zeiten: Ort später minus Ort früher.";
      if (answer === naiveLoeser("weg-ablesen")[1]!(task))
        return "Das ist der Abstand der beiden Zeiten auf der waagerechten Achse. Gefragt ist der Weg: Lies an beiden Linien den Ort an der s-Achse ab.";
      return "Gehe von jeder markierten Zeit senkrecht nach oben bis zur Kurve und von dort waagerecht zur s-Achse. Ziehe den früheren Ort vom späteren ab.";
    case "tempo-ablesen":
      if (falsch)
        return "Das ist ein Wert von der s-Achse, also ein Ort. Die Geschwindigkeit steckt in der Steigung: Weg in diesem Abschnitt geteilt durch seine Dauer. Ein Abschnitt, der höher liegt, ist nicht schneller.";
      if (answer === naiveLoeser("tempo-ablesen")[1]!(task))
        return "Du hast den Ort am Ende durch die Zeit am Ende geteilt, als finge der Abschnitt bei null an. Nimm nur den Weg, der im Abschnitt dazukommt, und nur seine Dauer.";
      return "Lies für den markierten Abschnitt ab, wie viel Weg dazukommt und wie lange er dauert. Teile den Weg durch die Zeit.";
    case "zuordnen":
      return falsch
        ? "Dieses Diagramm sieht nur so aus wie das Weg-Zeit-Diagramm. Die Form des einen Diagramms ist aber nicht die Form des anderen. Die Steigung im Weg-Zeit-Diagramm ist die Geschwindigkeit: ein steiler Abschnitt gehört zu einem hohen Wert, ein waagerechter zu null."
        : "Bestimme für jeden Abschnitt des Weg-Zeit-Diagramms die Steigung. Vergleiche diese Werte und ihre Reihenfolge mit dem Geschwindigkeit-Zeit-Diagramm.";
    case "geschichte":
      return falsch
        ? "Das Diagramm ist kein Bild der Strecke. Es zeigt nur den Weg über der Zeit. Ob die Strecke bergauf, bergab oder eben ist, steht darin nicht."
        : "Prüfe die Aussage am Diagramm. Eine waagerechte Linie heißt Stillstand, und je steiler die Linie, desto schneller ist das Fahrzeug.";
    default:
      return falsch
        ? "Du hast den Endwert durch die Endzeit geteilt. Das Fahrzeug startet aber nicht bei null. Die Beschleunigung ist die Steigung: die Zunahme der Geschwindigkeit geteilt durch die Zeit dafür."
        : "Lies zwei Punkte der Linie ab. Die Beschleunigung ist die Zunahme der Geschwindigkeit geteilt durch die Zeit dazwischen.";
  }
}

/** Die Punkte (t | Wert) einer Kurve: an den Knicken, bei Krümmung jede Sekunde. */
function tabelle(ts: readonly Teil[], art: "st" | "vt"): string {
  const krumm = ts.some((p) => p.a !== 0);
  const punkte: [number, number][] = krumm
    ? Array.from({ length: Math.floor(gesamtDauer(ts)) + 1 }, (_, t) => [
        t,
        art === "st" ? ortBei(ts, t) : tempoBei(ts, t),
      ])
    : art === "st"
      ? [...ts.map((p) => [p.t0, p.s0] as [number, number]), [gesamtDauer(ts), gesamtWeg(ts)]]
      : kurve(ts, "vt");
  const einheit = art === "st" ? "m" : "m/s";
  return punkte.map(([t, w]) => `${zahl(t, 2)} s | ${zahl(w, 2)} ${einheit}`).join("; ");
}

const stText = (b: Bild): string => {
  const ts = teileVon(b);
  return `Weg-Zeit-Diagramm mit den Punkten (t | s): ${tabelle(ts, "st")}${ts.some((p) => p.a !== 0) ? "; dazwischen gekrümmt" : "; dazwischen gerade Linien"}.`;
};

/** Was das Diagramm zeigt, für Bildschirmleser: dieselben Zahlen wie in der Zeichnung, keine Lösung. */
export const angaben = (task: Task): string => lang(task);

const lang = (task: Task): string => {
  const ts = teileVon(task.haupt);
  switch (task.art) {
    case "weg-ablesen":
      return `${stText(task.haupt)} Markiert sind die Zeiten ${zahl(num(task, "t1"), 2)} s und ${zahl(num(task, "t2"), 2)} s.`;
    case "tempo-ablesen":
      return `${stText(task.haupt)} Markiert ist Abschnitt ${String(task.daten["abschnitt"])} (von links gezählt).`;
    case "zuordnen":
      return `${stText(task.haupt)} Zur Wahl: ${task.optionen
        .map((o) => `Diagramm ${o.wert}, Geschwindigkeit-Zeit-Diagramm: ${beschreibe(teileVon(o.bild as Bild))}`)
        .join("; ")}.`;
    case "geschichte":
      return `${stText(task.haupt)} Zur Wahl: ${task.optionen.map((o) => `${o.wert}) ${o.text}`).join(" ")}`;
    default:
      return `Geschwindigkeit-Zeit-Diagramm mit der Linie von ${zahl(Number(task.daten["v0"]), 2)} m/s bei 0 s bis ${zahl(Number(task.daten["vEnde"]), 2)} m/s bei ${zahl(gesamtDauer(ts), 2)} s.`;
  }
};

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string => {
  if (typeof answer === "number") return `${zahl(answer, 2)} ${task?.einheit ?? ""}`.trim();
  const option = task?.optionen.find((o) => o.wert === answer);
  if (!option) return answer;
  return task?.art === "geschichte" ? `${option.wert}) ${option.text}` : option.text;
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

export const ARTEN: Art[] = ["weg-ablesen", "tempo-ablesen", "zuordnen", "geschichte", "beschleunigung-ablesen"];

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur der Eintrag der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  const n = naiv(task);
  const gilt = !check(task, n);
  return ARTEN.map((art) => (art === task.art && gilt ? n : undefined));
}

const ABOUT: Record<Art, { task: string; mistake: string }> = {
  "weg-ablesen": {
    task: "Ein Weg-Zeit-Diagramm mit zwei markierten Zeiten. Das Kind liest an beiden den Ort ab und gibt die Strecke dazwischen in m an; nach richtiger Antwort läuft das Fahrzeug in Echtzeit.",
    mistake: "Den Ort zur späteren Zeit statt der Strecke angegeben.",
  },
  "tempo-ablesen": {
    task: "Ein Weg-Zeit-Diagramm mit einem markierten Abschnitt. Das Kind gibt die Geschwindigkeit in diesem Abschnitt in m/s an (die Steigung).",
    mistake: "„Höher heißt schneller“: den Weg am Ende des Abschnitts statt der Steigung genommen.",
  },
  zuordnen: {
    task: "Ein Weg-Zeit-Diagramm und vier Geschwindigkeit-Zeit-Diagramme A bis D. Das Kind wählt das Diagramm, das zur selben Bewegung gehört.",
    mistake: "Das Diagramm gewählt, das so aussieht wie das Weg-Zeit-Diagramm (gleiche Form).",
  },
  geschichte: {
    task: "Ein Weg-Zeit-Diagramm und vier Aussagen. Das Kind wählt die Aussage, die sich sicher aus dem Diagramm ablesen lässt.",
    mistake: "Die Linie als Bild der Strecke gelesen („fährt bergauf“).",
  },
  "beschleunigung-ablesen": {
    task: "Ein Geschwindigkeit-Zeit-Diagramm einer gleichmäßig beschleunigten Bewegung mit Anfangsgeschwindigkeit. Das Kind gibt die Beschleunigung in m/s² an (die Steigung).",
    mistake: "Endwert durch Endzeit gerechnet, obwohl die Bewegung nicht bei null beginnt.",
  },
};

export const about = {
  task: Object.values(ABOUT)
    .map((a) => a.task)
    .join(" Oder: "),
  answer: "Eine Zahl oder eine Auswahl; danach „Prüfen“.",
  correct:
    "Richtig ist, was die Rechnung aus Diagramm.ts für das gezeigte Diagramm ergibt; Zahlen innerhalb der Ablesegenauigkeit (0,5 m, 0,1 m/s, 0,1 m/s²).",
  mistakes: ARTEN.map((a) => ABOUT[a].mistake),
};
