// Die Logik von KraftwandlerAufgabe.vue: Aufgaben zu Wippe, Hebel, Rollen und Flaschenzug. Rein und deterministisch:
// gleicher Seed, gleiche Aufgabe. Die Prüfung rechnet mit WandlerRechnung.ts, wie die Anzeige. Die Zahlen einer Aufgabe
// stehen nur in der Zeichnung (Masse, Platz, Skala, Last, Ziel), nicht im Aufgabentext und nicht im Namen der Zeichnung.
// Die Zahl der tragenden Seile steht nirgends: Lernende zählen sie an der Zeichnung.
//
// Fallen, die die Seiten vorher lehren: zwei Kinder oder zwei Lasten auf einer Seite (Summe der Produkte), Skala ohne
// Zahl an jedem Strich, Kraft nicht am Ende des Hebels (hebel); tragende Seile statt Rollen zählen, das freie Ende trägt
// nur, wenn es von einer unteren Rolle nach oben läuft, Masse in kg in N umrechnen (rollen-flaschenzug, goldene-regel).
import { plan, seileFuer } from "./WandlerRechnung.ts";
import type { Aufbau, Plan } from "./WandlerRechnung.ts";
import { wahl, zahl, zufall } from "./Mechanik.ts";

export type Art = "wippe" | "hebel" | "seile" | "seilweg" | "rolle" | "zugkraft";

export interface Props {
  art: Art;
  /** Die Frage über der Zeichnung. */
  frage: string;
}

export type Answer = number;

/** Die Zeichnung der Aufgabe: die Props von Kraftwandler.vue. */
export interface Bild {
  name: string;
  art: "wippe" | "hebel" | "feste-rolle" | "lose-rolle" | "flaschenzug";
  massLinks?: number;
  platzLinks?: number;
  massLinks2?: number;
  platzLinks2?: number;
  massRechts?: number;
  platzRechts?: number;
  wahlPlatz?: number | undefined;
  rechtsDa?: boolean;
  last?: number;
  last2?: number;
  hebelarmLast?: number;
  hebelarmLast2?: number;
  hebelarmKraft?: number;
  seile?: number;
  aufbau?: Aufbau;
  masse?: number;
  ohneSeil?: boolean;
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
  richtig: number;
  /** platz: ein Platz von 1 bis 5; zahl: eine Zahl. */
  eingabe: "platz" | "zahl";
  einheit: string;
  /** Die Zahlen der Aufgabe für den Tutor und die Rückmeldung. */
  daten: Record<string, number | string>;
  fall: string;
}

const NAMEN = ["Lisa", "Ben", "Tim"];
const rund = (x: number): number => Math.round(x * 100) / 100;
const nah = (a: number, b: number, tol = 0.05): boolean => Math.abs(a - b) <= tol;
/** Der Zufall eines Seeds; die ersten Zahlen kleiner Seeds liegen nah beieinander, darum drei verworfen. */
const zufallVon = (seed: number): (() => number) => {
  const next = zufall(seed * 7919 + 13);
  next();
  next();
  next();
  return next;
};

// ---------------------------------------------------------------------------------------------------------------
// Wippe: Bens Platz im Gleichgewicht. Links sitzt Lisa, meist dazu ihr Bruder Tim auf einem anderen Platz. Masse mal
// Platz zählt links zusammen. Wer nur Lisa nimmt, die Massen addiert oder gleich weit sitzt, liegt falsch.

const MASSEN = [20, 24, 25, 28, 30, 32, 35, 36, 40, 42, 45, 48, 50, 54, 60];
const KLEINE = [15, 16, 18, 20, 24, 25, 30];
/** Ben ist manchmal ein großer Bruder: bis 80 kg. */
const MASSEN_R = [...MASSEN, 64, 65, 70, 72, 75, 80];
interface Wippe {
  mL: number;
  pL: number;
  mT: number;
  pT: number;
  mR: number;
  pR: number;
}

/** Die naiven Plätze: gleich weit, nur Lisa umgekehrt, Massen links addiert auf Lisas Platz, Verhältnis falsch herum. */
const wippeNaiv = (w: Omit<Wippe, "pR">): number[] => [
  w.pL,
  Math.round((w.mL * w.pL) / w.mR),
  Math.round(((w.mL + w.mT) * w.pL) / w.mR),
  Math.round((w.pL * w.mR) / w.mL),
];

const WIPPEN_EINZELN: Wippe[] = MASSEN.flatMap((mL) =>
  [1, 2, 3, 4, 5].flatMap((pL) =>
    MASSEN.flatMap((mR) => {
      const pR = (mL * pL) / mR;
      const w = { mL, pL, mT: 0, pT: 0, mR, pR };
      const ok = Number.isInteger(pR) && pR >= 1 && pR <= 5 && pR !== pL && mR !== mL;
      return ok && wippeNaiv(w)[3] !== pR ? [w] : [];
    }),
  ),
);
const WIPPEN_ZWEI: Wippe[] = MASSEN.flatMap((mL) =>
  [1, 2, 3, 4, 5].flatMap((pL) =>
    KLEINE.flatMap((mT) =>
      [1, 2, 3, 4, 5]
        .filter((pT) => Math.abs(pT - pL) >= 2)
        .flatMap((pT) =>
          MASSEN_R.flatMap((mR) => {
            const pR = (mL * pL + mT * pT) / mR;
            const w = { mL, pL, mT, pT, mR, pR };
            const ok = Number.isInteger(pR) && pR >= 1 && pR <= 5 && mR !== mL && mT < mL;
            return ok && !wippeNaiv(w).includes(pR) ? [w] : [];
          }),
        ),
    ),
  ),
);

function wippe(seed: number): Task {
  const next = zufallVon(seed);
  // jede vierte Aufgabe hat nur ein Kind links, ihr Platz läuft durch 1 bis 5; mit zwei Kindern links (Platz 1 geht
  // dann nicht, ohne dass „gleich weit“ passt) läuft er durch 2 bis 5
  const einzeln = seed % 4 === 0;
  const ziel = einzeln ? ((seed / 4 - 1) % 5) + 1 : ((seed - Math.floor(seed / 4) - 1) % 4) + 2;
  const w = wahl(
    next,
    (einzeln ? WIPPEN_EINZELN : WIPPEN_ZWEI).filter((x) => x.pR === ziel),
  );
  return {
    art: "wippe",
    bild: {
      name: einzeln
        ? `Eine Wippe mit Plätzen von 1 bis 5 auf jeder Seite. Links sitzt ${NAMEN[0]}, über ihr steht ihre Masse. ${NAMEN[1]} steht rechts daneben, auch über ihm steht seine Masse.`
        : `Eine Wippe mit Plätzen von 1 bis 5 auf jeder Seite. Links sitzen ${NAMEN[0]} und ${NAMEN[2]} auf zwei Plätzen, über jedem steht die Masse. ${NAMEN[1]} steht rechts daneben, auch über ihm steht seine Masse.`,
      art: "wippe",
      massLinks: w.mL,
      platzLinks: w.pL,
      ...(einzeln ? {} : { massLinks2: w.mT, platzLinks2: w.pT }),
      massRechts: w.mR,
      rechtsDa: false,
      zeigen: [],
    },
    richtig: w.pR,
    eingabe: "platz",
    einheit: "",
    daten: { mL: w.mL, pL: w.pL, mT: w.mT, pT: w.pT, mR: w.mR },
    fall: einzeln ? "ein-kind" : "zwei-kinder",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Hebel: die nötige Kraft. Links hängen meist zwei Lasten, rechts drückt die Kraft, nicht am Ende des Hebels. Die
// Hebelarme liest man an der Skala ab (Zahlen nicht an jedem Strich).

const LASTEN = [20, 30, 40, 50, 60, 80, 90, 100, 120, 150];
const ARME = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]; // in Zehntelmetern
interface Hebel {
  L1: number;
  a1: number;
  L2: number;
  a2: number;
  ka: number;
  F: number;
}
const hebelMax = (...arme: number[]): number => Math.floor(Math.max(...arme) * 2 + 1e-9) / 2 + 0.5;
/** Die Lasten der Aufgabe: die äußere zuletzt. */
const aussen = (h: Pick<Hebel, "L1" | "a1" | "L2" | "a2">) =>
  h.L2 > 0 && h.a2 > h.a1 ? { L: h.L2, a: h.a2 } : { L: h.L1, a: h.a1 };
const hebelNaiv = (h: Hebel): number[] => {
  const o = aussen(h);
  const summe = h.L1 + h.L2;
  const M = h.L1 * h.a1 + h.L2 * h.a2;
  return [summe, (o.L * o.a) / h.ka, (summe * o.a) / h.ka, M / hebelMax(h.a1, h.a2, h.ka), (summe * h.ka) / o.a];
};
/** Passt die Zeichnung: Lasten nicht am Drehpunkt, Kisten nicht übereinander, Pfeil nicht am Drehpunkt. */
const hebelPasst = (h: Hebel): boolean => {
  const px = 120 / hebelMax(h.a1, h.a2, h.ka);
  const innen = h.L2 > 0 ? Math.min(h.a1, h.a2) : h.a1;
  return innen * px >= 44 && h.ka * px >= 30 && (h.L2 === 0 || Math.abs(h.a2 - h.a1) * px >= 26);
};

const HEBEL_EINZELN: Hebel[] = ARME.flatMap((a) =>
  ARME.flatMap((k) =>
    LASTEN.flatMap((L) => {
      const h = { L1: L, a1: a / 10, L2: 0, a2: 0, ka: k / 10, F: (L * a) / k };
      const ok = a !== k && Number.isInteger(h.F) && h.F >= 10 && h.F <= 400 && hebelPasst(h);
      return ok && !nah(hebelNaiv(h)[3]!, h.F, 0.5) && !nah(hebelNaiv(h)[4]!, h.F, 0.5) ? [h] : [];
    }),
  ),
);
const HEBEL_ZWEI: Hebel[] = ARME.flatMap((a1) =>
  ARME.filter((a2) => a2 > a1).flatMap((a2) =>
    ARME.flatMap((k) =>
      LASTEN.flatMap((L1) =>
        LASTEN.filter((L2) => L2 !== L1).flatMap((L2) => {
          const h = { L1, a1: a1 / 10, L2, a2: a2 / 10, ka: k / 10, F: (L1 * a1 + L2 * a2) / k };
          const ok = Number.isInteger(h.F) && h.F >= 10 && h.F <= 400 && hebelPasst(h);
          return ok && !hebelNaiv(h).some((x) => nah(x, h.F, 0.5)) ? [h] : [];
        }),
      ),
    ),
  ),
);

function hebel(seed: number): Task {
  const next = zufallVon(seed);
  const einzeln = seed % 4 === 0;
  const h = wahl(next, einzeln ? HEBEL_EINZELN : HEBEL_ZWEI);
  // die beiden Lasten in zufälliger Reihenfolge: mal hängt die schwerere innen, mal außen
  return {
    art: "hebel",
    bild: {
      name: einzeln
        ? "Ein Hebel mit Drehpunkt und einer Skala in m. Links hängt eine Last, rechts drückt die gesuchte Kraft nach unten."
        : "Ein Hebel mit Drehpunkt und einer Skala in m. Links hängen zwei Lasten an verschiedenen Stellen, rechts drückt die gesuchte Kraft nach unten.",
      art: "hebel",
      last: h.L1,
      hebelarmLast: h.a1,
      ...(einzeln ? {} : { last2: h.L2, hebelarmLast2: h.a2 }),
      hebelarmKraft: h.ka,
      zeigen: [],
    },
    richtig: h.F,
    eingabe: "zahl",
    einheit: "N",
    daten: { L1: h.L1, a1: h.a1, L2: h.L2, a2: h.a2, ka: h.ka },
    fall: einzeln ? "eine-last" : "zwei-lasten",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Seile: Wie viele tragende Seile braucht es mindestens? Die Kiste zeigt ihre Masse in kg, das Schild die größte
// Zugkraft des Kindes in N. Meist liegt Last durch Zugkraft knapp über einer ganzen Zahl: Runden führt zu wenig Seilen.

const ZUEGE = [50, 60, 80, 100, 120, 150, 200];
const SEILE_FAELLE = Array.from({ length: 6 }, (_, i) => i + 1).flatMap((n) =>
  ZUEGE.flatMap((Z) =>
    Array.from({ length: 86 }, (_, i) => i + 5).flatMap((m) => {
      const L = m * 10;
      const f = L / Z - (n - 1);
      const ok = seileFuer(L, Z) === n && L % Z !== 0 && f >= 0.1;
      return ok ? [{ n, Z, m, L, klein: f <= 0.45 }] : [];
    }),
  ),
);

function seile(seed: number): Task {
  const next = zufallVon(seed);
  const n = ((seed - 1) % 6) + 1;
  const klein = seed % 4 !== 0;
  const s = wahl(
    next,
    SEILE_FAELLE.filter((x) => x.n === n && x.klein === klein),
  );
  return {
    art: "seile",
    bild: {
      name: "Eine Kiste steht unter der Decke, auf ihr steht ihre Masse. Ein Schild sagt, wie viel Kraft das Kind höchstens schafft. Der Flaschenzug fehlt noch.",
      art: "flaschenzug",
      masse: s.m,
      seile: 1,
      ohneSeil: true,
      maxZug: s.Z,
      zugMax: 2,
      zeigen: [],
    },
    richtig: s.n,
    eingabe: "zahl",
    einheit: "Seile",
    daten: { m: s.m, Z: s.Z },
    fall: klein ? "knapp-darueber" : "weit-darueber",
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Flaschenzüge in der Zeichnung: Das freie Seilende läuft nach unten, nach oben oder über eine Umlenkrolle. Wer die
// Rollen zählt, liegt bei „oben“ und „umlenk“ falsch; wer jedes Seilstück zählt, bei „unten“ und „umlenk“.

const AUFBAU_FOLGE: Aufbau[] = ["unten", "oben", "umlenk", "umlenk"];
const aufbauText = (p: Plan): string => {
  const umlenk = p.aufbau === "umlenk" ? " und eine Umlenkrolle" : "";
  const frei =
    p.aufbau === "oben"
      ? "von einer unteren Rolle nach oben"
      : p.aufbau === "umlenk"
        ? "über die Umlenkrolle nach unten"
        : "von einer oberen Rolle nach unten";
  return `Rollen: ${p.rollenOben} oben, ${p.rollenUnten} unten${umlenk}. ${p.m} ${p.m === 1 ? "Seilstück" : "Seilstücke"} zwischen den Blöcken, festes Ende ${p.haken}. Das freie Ende läuft ${frei} zur Hand.`;
};

// Seilweg: die Kiste soll bis zur Linie „Ziel“ steigen. Seilweg = tragende Seile mal Hubhöhe.
const HOEHEN = [0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5];

function seilweg(seed: number): Task {
  const next = zufallVon(seed);
  const aufbau = AUFBAU_FOLGE[(seed - 1) % 4]!;
  const n = wahl(next, aufbau === "umlenk" ? [2, 3, 4] : [2, 3, 4, 5, 6]);
  const h = wahl(
    next,
    HOEHEN.filter((x) => n * x <= 4.8),
  );
  const L = wahl(next, [200, 300, 400, 500, 600]);
  const extra = wahl(next, [1, 2]);
  const p = plan(n, aufbau);
  return {
    art: "seilweg",
    bild: {
      name: "Ein Flaschenzug mit einer Kiste. Links zeigt eine gestrichelte Linie mit ihrer Höhe das Ziel der Kiste.",
      art: "flaschenzug",
      last: L,
      seile: n,
      aufbau,
      ziel: h,
      zugMax: Math.min(6, Math.ceil(n * h - 1e-9) + extra),
      zeigen: [],
    },
    richtig: rund(n * h),
    eingabe: "zahl",
    einheit: "m",
    daten: { n, h, L, aufbau, rollen: p.rollen, stuecke: p.seilstuecke, plan: aufbauText(p) },
    fall: aufbau,
  };
}

// Rolle: eine feste oder lose Rolle, auch mit Umlenkrolle oder mit der Hand nach oben. Die Kiste zeigt kg.
interface RolleFall {
  name: string;
  art: Bild["art"];
  aufbau: Aufbau;
  n: number;
  richtung: "unten" | "schraeg";
}
const ROLLEN: Record<string, RolleFall> = {
  fest: { name: "feste Rolle", art: "feste-rolle", aufbau: "unten", n: 1, richtung: "unten" },
  schraeg: { name: "feste Rolle, schräg gezogen", art: "feste-rolle", aufbau: "unten", n: 1, richtung: "schraeg" },
  "fest-umlenk": { name: "feste Rolle mit Umlenkrolle", art: "flaschenzug", aufbau: "umlenk", n: 1, richtung: "unten" },
  lose: { name: "lose Rolle mit fester Rolle", art: "lose-rolle", aufbau: "unten", n: 2, richtung: "unten" },
  "lose-auf": { name: "lose Rolle, Hand nach oben", art: "flaschenzug", aufbau: "oben", n: 2, richtung: "unten" },
  "lose-umlenk": { name: "lose Rolle mit Umlenkrolle", art: "flaschenzug", aufbau: "umlenk", n: 2, richtung: "unten" },
  "zwei-auf": {
    name: "feste und lose Rolle, Hand nach oben",
    art: "flaschenzug",
    aufbau: "oben",
    n: 3,
    richtung: "unten",
  },
  "zwei-umlenk": {
    name: "feste und lose Rollen mit Umlenkrolle",
    art: "flaschenzug",
    aufbau: "umlenk",
    n: 3,
    richtung: "unten",
  },
};
// Reihenfolge so, dass keine Faustregel (gleich, halb, Rollen zählen) auf mehr als 30 % der Aufgaben 1 bis 67 passt
const ROLLE_FOLGE = [
  "zwei-auf",
  "zwei-umlenk",
  "fest-umlenk",
  "zwei-auf",
  "lose-umlenk",
  "zwei-umlenk",
  "lose",
  "fest",
  "schraeg",
  "lose-auf",
];
const ROLLE_MASSEN = [6, 9, 12, 15, 18, 21, 24, 27, 30, 36, 42, 45, 48, 54, 60, 66, 72];

function zugAufgabe(art: "rolle" | "zugkraft", fallName: string, f: RolleFall, m: number, aria: string): Task {
  const p = plan(f.n, f.aufbau);
  return {
    art,
    bild: {
      name: aria,
      art: f.art,
      seile: f.n,
      aufbau: f.aufbau,
      masse: m,
      richtung: f.richtung,
      zugMax: 2,
      zeigen: [],
    },
    richtig: (m * 10) / f.n,
    eingabe: "zahl",
    einheit: "N",
    daten: { m, n: f.n, rollen: p.rollen, stuecke: p.seilstuecke, aufbau: f.aufbau, plan: aufbauText(p), name: f.name },
    fall: fallName,
  };
}

function rolle(seed: number): Task {
  const next = zufallVon(seed);
  const name = ROLLE_FOLGE[(seed - 1) % ROLLE_FOLGE.length]!;
  const f = ROLLEN[name]!;
  const m = wahl(
    next,
    ROLLE_MASSEN.filter((x) => (x * 10) % f.n === 0),
  );
  return zugAufgabe(
    "rolle",
    name,
    f,
    m,
    "Eine Kiste hängt an einem Seil mit einer oder zwei Rollen. Auf der Kiste steht ihre Masse. Eine Hand hält das freie Seilende.",
  );
}

// Zugkraft: ein Flaschenzug mit drei bis sechs tragenden Seilen, die Kiste in kg.
function zugkraft(seed: number): Task {
  const next = zufallVon(seed);
  const aufbau = AUFBAU_FOLGE[(seed - 1) % 4]!;
  const n = wahl(next, aufbau === "umlenk" ? [3, 4] : [3, 4, 5, 6]);
  const m = wahl(
    next,
    Array.from({ length: 79 }, (_, i) => i + 12).filter((x) => (x * 10) % n === 0),
  );
  return zugAufgabe(
    "zugkraft",
    aufbau,
    { name: "Flaschenzug", art: "flaschenzug", aufbau, n, richtung: "unten" },
    m,
    "Ein Flaschenzug mit einem oberen und einem unteren Rollenblock. Die Kiste hängt am unteren Block, auf ihr steht ihre Masse. Eine Hand hält das freie Seilende.",
  );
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
    case "zugkraft":
      return zugkraft(seed);
    default:
      return wippe(seed);
  }
}

/** Ob die Antwort richtig ist. Plätze und Seile sind ganze Zahlen, Kräfte auf 0,5 N, Seilwege auf 0,05 m. */
export function check(task: Task, answer: Answer): boolean {
  if (typeof answer !== "number" || !Number.isFinite(answer)) return false;
  if (task.art === "wippe" || task.art === "seile") return answer === task.richtig;
  return Math.abs(answer - task.richtig) <= (task.art === "seilweg" ? 0.05 : 0.5);
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  if (task.art === "wippe") return (task.richtig % 5) + 1;
  return task.richtig + (task.art === "seile" ? 1 : 7);
}

const d = (task: Task, key: string): number => Number(task.daten[key]);
const hebelVon = (t: Task): Hebel => ({
  L1: d(t, "L1"),
  a1: d(t, "a1"),
  L2: d(t, "L2"),
  a2: d(t, "a2"),
  ka: d(t, "ka"),
  F: t.richtig,
});
const wippeVon = (t: Task) => ({ mL: d(t, "mL"), pL: d(t, "pL"), mT: d(t, "mT"), pT: d(t, "pT"), mR: d(t, "mR") });

/** Ein typischer Fehler: für welche Art, und welche Antwort er gibt (undefined, wenn er bei dieser Aufgabe nicht vorkommt). */
interface Fehler {
  art: Art;
  text: string;
  antwort: (task: Task) => Answer | undefined;
}

const zugFehler = (art: "rolle" | "zugkraft"): Fehler[] => [
  {
    art,
    text: "„Eine Rolle halbiert die Kraft“: die Last in N halbiert, egal wie viele Seile tragen.",
    antwort: (t) => d(t, "m") * 5,
  },
  {
    art,
    text: "Die Rollen gezählt statt der tragenden Seile und die Last durch die Zahl der Rollen geteilt.",
    antwort: (t) => (d(t, "m") * 10) / d(t, "rollen"),
  },
  {
    art,
    text: "Jedes senkrechte Seilstück gezählt, auch das freie Ende, das von einer oberen Rolle nach unten zur Hand läuft.",
    antwort: (t) => (d(t, "m") * 10) / d(t, "stuecke"),
  },
  {
    art,
    text: "Die Masse in kg nicht in die Last in N umgerechnet.",
    antwort: (t) => d(t, "m") / d(t, "n"),
  },
  ...(art === "rolle"
    ? [
        {
          art,
          text: "„Eine Rolle ändert die Kraft nicht“: die ganze Last in N genommen.",
          antwort: (t: Task) => d(t, "m") * 10,
        },
      ]
    : [
        {
          art,
          text: "„Jede Rolle halbiert die Kraft“: die Last so oft halbiert, wie es Rollen gibt.",
          antwort: (t: Task) => rund((d(t, "m") * 10) / 2 ** d(t, "rollen")),
        },
      ]),
];

const FEHLER: Fehler[] = [
  {
    art: "wippe",
    text: "Gleich weit weg wie Lisa gesetzt, obwohl die Massen verschieden sind.",
    antwort: (t) => d(t, "pL"),
  },
  {
    art: "wippe",
    text: "Nur Lisa genommen und Tim auf der linken Seite vergessen (Verhältnis der Massen umgekehrt).",
    antwort: (t) => wippeNaiv(wippeVon(t))[1],
  },
  {
    art: "wippe",
    text: "Die Massen links zusammengezählt, als säßen beide auf Lisas Platz.",
    antwort: (t) => wippeNaiv(wippeVon(t))[2],
  },
  {
    art: "wippe",
    text: "„Je schwerer, desto weiter außen“: den Platz im Verhältnis der Massen gewählt statt umgekehrt.",
    antwort: (t) => wippeNaiv(wippeVon(t))[3],
  },
  {
    art: "hebel",
    text: "Die Kraft gleich der Summe der Lasten gesetzt, als änderte der Hebel nichts.",
    antwort: (t) => hebelNaiv(hebelVon(t))[0],
  },
  {
    art: "hebel",
    text: "Nur eine Last (die äußere) genommen und die zweite Last vergessen.",
    antwort: (t) => rund(hebelNaiv(hebelVon(t))[1]!),
  },
  {
    art: "hebel",
    text: "Die Lasten addiert und mit dem Hebelarm der äußeren Last gerechnet.",
    antwort: (t) => rund(hebelNaiv(hebelVon(t))[2]!),
  },
  {
    art: "hebel",
    text: "Als Kraftarm das Ende der Skala genommen statt der Stelle, an der die Kraft drückt.",
    antwort: (t) => rund(hebelNaiv(hebelVon(t))[3]!),
  },
  {
    art: "hebel",
    text: "Die Hebelarme vertauscht.",
    antwort: (t) => rund(hebelNaiv(hebelVon(t))[4]!),
  },
  {
    art: "seile",
    text: "„Jede Rolle halbiert die Kraft“: so oft halbiert, bis die Kraft reicht.",
    antwort: (t) => Math.ceil(Math.log2((d(t, "m") * 10) / d(t, "Z")) - 1e-9),
  },
  {
    art: "seile",
    text: "Last durch Zugkraft gerundet statt aufgerundet: ein Seil zu wenig, die Zugkraft bleibt zu groß.",
    antwort: (t) => Math.round((d(t, "m") * 10) / d(t, "Z")),
  },
  {
    art: "seile",
    text: "Last durch Zugkraft abgerundet.",
    antwort: (t) => Math.floor((d(t, "m") * 10) / d(t, "Z")),
  },
  {
    art: "seile",
    text: "Die Masse in kg wie eine Kraft in N genommen.",
    antwort: (t) => Math.max(1, Math.ceil(d(t, "m") / d(t, "Z"))),
  },
  {
    art: "seilweg",
    text: "Den Seilweg gleich der Hubhöhe gesetzt: „Die Kiste steigt so weit, wie ich ziehe“.",
    antwort: (t) => d(t, "h"),
  },
  {
    art: "seilweg",
    text: "Die Rollen gezählt statt der tragenden Seile.",
    antwort: (t) => rund(d(t, "rollen") * d(t, "h")),
  },
  {
    art: "seilweg",
    text: "Jedes senkrechte Seilstück gezählt, auch das freie Ende, das nach unten zur Hand läuft.",
    antwort: (t) => rund(d(t, "stuecke") * d(t, "h")),
  },
  {
    art: "seilweg",
    text: "Die Hubhöhe durch die Zahl der Seile geteilt statt mit ihr malgenommen.",
    antwort: (t) => rund(d(t, "h") / d(t, "n")),
  },
  ...zugFehler("rolle"),
  ...zugFehler("zugkraft"),
];

/** Alle naiven Löser der Art (Alltagsregel, Rollen zählen, Verhältnis, Runden). Jeder liegt meist falsch. */
export function naiveLoeser(art: Art): ((task: Task) => Answer)[] {
  return FEHLER.filter((f) => f.art === art).map((f) => (t: Task) => f.antwort(t) ?? Number.NaN);
}

/** Die Antwort nach der ersten Alltagsregel der Art: gleich weit, Hebel ändert nichts, jede Rolle halbiert, Seil = Hub. */
export function naiv(task: Task): Answer {
  return naiveLoeser(task.art)[0]!(task);
}

/** Welcher typische Fehler zur Antwort passt (Index in FEHLER der Art), sonst -1. */
const treffer = (task: Task, answer: Answer): number =>
  FEHLER.filter((f) => f.art === task.art).findIndex((f) => {
    const a = f.antwort(task);
    return a !== undefined && !check(task, a) && nah(answer, a, task.art === "seilweg" ? 0.01 : 0.5);
  });

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  const i = treffer(task, answer);
  const a = Number(answer);
  switch (task.art) {
    case "wippe": {
      if (i === 0)
        return `Gleich weit weg sitzt man nur, wenn beide Seiten gleich schwer sind. Masse mal Platz muss auf beiden Seiten gleich sein.`;
      if (i === 1 && d(task, "mT") > 0)
        return `Auf der linken Seite sitzt auch ${NAMEN[2]}. Rechne Masse mal Platz für jedes Kind links und zähle zusammen, wie im Abschnitt „Das Hebelgesetz“.`;
      if (i === 2)
        return `${NAMEN[0]} und ${NAMEN[2]} sitzen auf verschiedenen Plätzen. Rechne Masse mal Platz für jedes Kind einzeln und zähle erst dann zusammen.`;
      if (i === 3)
        return `Das schwerere Kind muss näher an den Drehpunkt, nicht weiter weg. Vergleiche Masse mal Platz auf beiden Seiten.`;
      const w = wippeVon(task);
      const links = w.mL * w.pL + w.mT * w.pT;
      return w.mR * a > links
        ? `Auf diesem Platz ist Masse mal Platz bei ${NAMEN[1]} größer als links zusammen. Die Wippe kippt zu ${NAMEN[1]}.`
        : `Auf diesem Platz ist Masse mal Platz bei ${NAMEN[1]} kleiner als links zusammen. Die Wippe kippt nach links.`;
    }
    case "hebel": {
      const zwei = d(task, "L2") > 0;
      if (i === 0)
        return "Ein Hebel verändert die Kraft, wenn die Hebelarme verschieden lang sind. Rechne Kraft mal Hebelarm auf beiden Seiten.";
      if ((i === 1 || i === 2) && zwei)
        return "Links hängen zwei Lasten an verschiedenen Stellen. Rechne für jede Last Kraft mal Hebelarm und zähle die Produkte zusammen.";
      if (i === 3)
        return "Der Kraftarm reicht vom Drehpunkt bis zur Stelle, an der die Kraft drückt, nicht bis zum Ende der Skala. Lies diese Stelle an der Skala ab.";
      if (i === 4) return "Du hast die Hebelarme vertauscht. Jede Kraft gehört zu ihrem eigenen Hebelarm.";
      const h = hebelVon(task);
      return a * h.ka > h.L1 * h.a1 + h.L2 * h.a2
        ? "Mit dieser Kraft ist Kraft mal Kraftarm größer als links zusammen. Der Hebel kippt zur Kraft. Prüfe die Hebelarme an der Skala: Nicht jeder Strich hat eine Zahl."
        : "Mit dieser Kraft ist Kraft mal Kraftarm kleiner als links zusammen. Der Hebel kippt zur Last. Prüfe die Hebelarme an der Skala: Nicht jeder Strich hat eine Zahl.";
    }
    case "seile":
      if (i === 0)
        return "Es kommt auf die Zahl der tragenden Seile an, nicht auf die Rollen. Die Zugkraft ist die Last durch diese Zahl.";
      if (i === 3)
        return "Auf der Kiste steht die Masse in kg. Die Last in N ist die Masse mal zehn Newton je Kilogramm.";
      return a < task.richtig
        ? "So wenige Seile reichen nicht: Die Last durch die Zahl der Seile ist dann immer noch mehr, als das Kind ziehen kann. Runde nicht ab."
        : "Mit so vielen Seilen schafft das Kind die Kiste, aber es geht mit weniger. Gesucht ist die kleinste Zahl.";
    case "seilweg":
      if (i === 0)
        return "So weit steigt die Kiste, aber gezogen wird mehr Seil. Jedes tragende Seil wird um die Hubhöhe kürzer, und das ganze Seil muss die Hand nachliefern.";
      // nur bei zu kurzem Seilweg: dann wurden zu wenige Seile gezählt
      if (task.daten["aufbau"] === "oben" && (i === 1 || i === -1) && a < Number(task.richtig))
        return "Läuft das freie Seilende von einer unteren Rolle nach oben zur Hand, trägt es mit. Zähle es zu den tragenden Seilen.";
      if (i === 1) return "Du hast die Rollen gezählt. Es zählen die tragenden Seile am unteren Block.";
      if (i === 2)
        return "Du hast auch das freie Seilende gezählt. Es trägt nicht, wenn es von einer oberen Rolle nach unten zur Hand läuft.";
      if (i === 3)
        return "Mehr tragende Seile heißen mehr Seilweg, nicht weniger. Nimm die Hubhöhe mal die Zahl der Seile.";
      return a < task.richtig
        ? "Das ist zu kurz. Zähle die tragenden Seile am unteren Block und lies die Höhe des Ziels am Lineal ab."
        : "Das ist zu lang. Zähle die tragenden Seile am unteren Block und lies die Höhe des Ziels am Lineal ab.";
    default: {
      const f = FEHLER.filter((x) => x.art === task.art)[i];
      if (f?.text.startsWith("„Eine Rolle halbiert"))
        return "Nicht jede Rolle halbiert die Kraft. Zähle die Seilstücke, die die Kiste oder den unteren Block halten, auch ein freies Ende, das nach oben zur Hand läuft.";
      if (f?.text.startsWith("Die Rollen gezählt"))
        return "Du hast die Rollen gezählt. Es zählen nicht die Rollen, sondern die Seilstücke, die die Kiste oder den unteren Block tragen.";
      if (f?.text.startsWith("Jedes senkrechte"))
        return "Du hast das freie Seilende mitgezählt. Es trägt nicht, wenn es von einer oberen Rolle nach unten zur Hand läuft.";
      if (f?.text.startsWith("Die Masse in kg"))
        return "Auf der Kiste steht die Masse in kg. Die Last in N ist die Masse mal zehn Newton je Kilogramm.";
      if (f?.text.startsWith("„Eine Rolle ändert"))
        return "Hier trägt mehr als ein Seilstück die Kiste. Zähle die Seilstücke, die die Kiste oder die lose Rolle halten.";
      if (f?.text.startsWith("„Jede Rolle halbiert"))
        return "Die Kraft wird nicht je Rolle halbiert. Teile die Last durch die Zahl der tragenden Seile.";
      if (typeof task.richtig === "number" && a > 0 && a < task.richtig / 4)
        return "Auf der Kiste steht die Masse in kg. Die Last in N ist die Masse mal zehn Newton je Kilogramm.";
      // nur bei zu großer Kraft: dann wurden zu wenige Seile gezählt
      if (task.daten["aufbau"] === "oben" && a > Number(task.richtig))
        return "Läuft das freie Seilende von einer unteren Rolle nach oben zur Hand, trägt es mit. Zähle es zu den tragenden Seilen.";
      return "Rechne zuerst die Last in N aus. Teile sie dann durch die Zahl der Seilstücke, die die Kiste oder den unteren Block tragen.";
    }
  }
}

/** Die Angaben der Zeichnung als Text: für Bildschirmleser (visuell versteckt), den Tutor und ohne JavaScript. */
export const angaben = (task: Task): string => lang(task);

function lang(task: Task): string {
  switch (task.art) {
    case "wippe":
      return d(task, "mT") > 0
        ? `Links sitzen ${NAMEN[0]} (${zahl(d(task, "mL"))} kg) auf Platz ${d(task, "pL")} und ${NAMEN[2]} (${zahl(d(task, "mT"))} kg) auf Platz ${d(task, "pT")}. ${NAMEN[1]} hat ${zahl(d(task, "mR"))} kg. Die Plätze sind von 1 bis 5 nummeriert.`
        : `Links sitzt ${NAMEN[0]} (${zahl(d(task, "mL"))} kg) auf Platz ${d(task, "pL")}. ${NAMEN[1]} hat ${zahl(d(task, "mR"))} kg. Die Plätze sind von 1 bis 5 nummeriert.`;
    case "hebel":
      return d(task, "L2") > 0
        ? `Links hängen ${zahl(d(task, "L1"))} N bei ${zahl(d(task, "a1"), 2)} m und ${zahl(d(task, "L2"))} N bei ${zahl(d(task, "a2"), 2)} m vom Drehpunkt. Rechts drückt die Kraft bei ${zahl(d(task, "ka"), 2)} m.`
        : `Links hängen ${zahl(d(task, "L1"))} N bei ${zahl(d(task, "a1"), 2)} m vom Drehpunkt. Rechts drückt die Kraft bei ${zahl(d(task, "ka"), 2)} m.`;
    case "seile":
      return `Die Kiste hat ${zahl(d(task, "m"))} kg. Das Kind schafft höchstens ${zahl(d(task, "Z"))} N.`;
    case "seilweg":
      return `${String(task.daten["plan"])} Das Ziel liegt ${zahl(d(task, "h"), 2)} m über dem Boden.`;
    default:
      return `Die Kiste hat ${zahl(d(task, "m"))} kg. ${String(task.daten["plan"])}`;
  }
}

export const show = (answer: Answer, task?: Task, _props?: Props, _lang?: string): string => {
  if (task?.art === "wippe") return `Platz ${zahl(answer)}`;
  if (task?.art === "seile") return answer === 1 ? "1 Seil" : `${zahl(answer)} Seile`;
  return `${zahl(answer, 2)} ${task?.einheit ?? ""}`.trim();
};

export function describe(task: Task, props: Props, _lang: string): { task: string; solution: string } {
  return { task: `${props.frage} ${lang(task)}`, solution: show(task.richtig, task) };
}

export const template = (props: Props, _l: string): string => `${props.frage} {angaben}`;

export function params(task: Task, _props: Props, _l: string): Record<string, string | number> {
  return { angaben: lang(task) };
}

/** Je Eintrag von about.mistakes die Antwort, die dieser Fehler gibt: nur Einträge der Art dieser Aufgabe. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  return FEHLER.map((f) => {
    if (f.art !== task.art) return undefined;
    const a = f.antwort(task);
    return a === undefined || !Number.isFinite(a) || check(task, a) ? undefined : a;
  });
}

export const about = {
  task: "Eine Zeichnung zu Wippe, Hebel, Rolle oder Flaschenzug; die Zahlen stehen nur in der Zeichnung (Masse, Platz, Skala, Last, Ziel). Die Zahl der tragenden Seile steht nirgends, das Kind zählt sie. Es gibt Platz, Kraft, Zahl der Seile oder Seilweg an. Nach „Prüfen“ läuft der Vorgang in Echtzeit mit seiner Antwort.",
  answer: "Ein Platz von 1 bis 5 oder eine Zahl; danach „Prüfen“.",
  correct:
    "Richtig ist, was die Rechnung aus WandlerRechnung.ts für die gezeigte Zeichnung ergibt: Masse mal Platz links zusammen gleich rechts, Kraft mal Hebelarm gleich, Zugkraft gleich Last (Masse mal 10 N/kg) durch tragende Seile, Seilweg gleich Seile mal Hubhöhe.",
  mistakes: FEHLER.map((f) => f.text),
};
