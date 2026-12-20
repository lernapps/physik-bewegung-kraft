// Die Logik von BuehneAufgabe.vue: Aufgaben an der Bewegungsbühne. Rein und deterministisch: gleicher Seed, gleiche
// Aufgabe. Die Prüfung rechnet mit Mechanik.ts, wie die Anzeige.
import { simuliere, szene, wahl, zahl, zufall } from "./Mechanik.ts";

export type Art = "spuren";

export interface Props {
  art: Art;
  /** Die Frage über der Bühne. */
  frage: string;
}

/** Eine Spur: ein Wagen mit Tempo v, ein Punkt alle `takt` Sekunden. */
export interface SpurDef {
  v: number;
  takt: number;
}

export interface Task {
  art: Art;
  a: SpurDef;
  b: SpurDef;
  richtig: Answer;
  fall: "gleich" | "umgekehrt" | "gleicher-takt";
}

export type Answer = "A" | "B" | "gleich";

/** Der Abstand zweier Punkte einer Spur in m. */
export const abstand = (s: SpurDef): number => s.v * s.takt;

/** Die Spur als Szene der Bühne: sechs Punkte. */
export const spurSzene = (s: SpurDef) => szene({ vx: s.v, takt: s.takt, dauer: s.takt * 6 });

/** Die Länge der längeren Spur, damit beide Bühnen denselben Maßstab haben. */
export const weiteVon = (task: Task): number =>
  Math.max(...[task.a, task.b].map((s) => simuliere(spurSzene(s)).ende.x));

/** Paare von Spuren als [Abstand A, Takt A, Abstand B, Takt B] in m und s; die Abstände sind ganze Meter. */
const PAARE: Record<Task["fall"], readonly (readonly [number, number, number, number])[]> = {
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

const FAELLE: Task["fall"][] = ["gleich", "umgekehrt", "gleich", "umgekehrt", "umgekehrt", "gleicher-takt"];

/** Die Aufgabe zu einer Nummer. */
export function generate(seed: number, _props?: Props): Task {
  const next = zufall(seed);
  const fall = FAELLE[(seed - 1) % FAELLE.length] ?? "gleich";
  const [dx, tx, dy, ty] = wahl(next, PAARE[fall]);
  const x: SpurDef = { v: dx / tx, takt: tx };
  const y: SpurDef = { v: dy / ty, takt: ty };
  const vertauschen = next() < 0.5;
  const a = vertauschen ? y : x;
  const b = vertauschen ? x : y;
  const richtig: Answer = Math.abs(a.v - b.v) < 1e-9 ? "gleich" : a.v > b.v ? "A" : "B";
  return { art: "spuren", a, b, richtig, fall };
}

/** Ob die Antwort zum Aufgabenfall passt: das schnellere Tempo oder „gleich“. */
export function check(task: Task, answer: Answer): boolean {
  const va = task.a.v;
  const vb = task.b.v;
  const richtig: Answer = Math.abs(va - vb) < 1e-9 ? "gleich" : va > vb ? "A" : "B";
  return answer === richtig;
}

export const solution = (task: Task): Answer => task.richtig;

export function wrong(task: Task): Answer {
  return (["A", "B", "gleich"] as Answer[]).find((a) => a !== task.richtig) ?? "A";
}

/** Die Wahl, die nur auf den Abstand der Punkte schaut: „der größere Abstand ist der schnellere Wagen“. */
export function nurAbstand(task: Task): Answer {
  const da = abstand(task.a);
  const db = abstand(task.b);
  return da === db ? "gleich" : da > db ? "A" : "B";
}

const lieber = (s: SpurDef) => `${zahl(abstand(s))} m alle ${zahl(s.takt)} s`;

export function reason(task: Task, answer: Answer, _props?: Props, _lang?: string): string | undefined {
  if (check(task, answer)) return undefined;
  if (answer === nurAbstand(task) && task.fall !== "gleicher-takt") {
    return "Der Abstand der Punkte allein sagt es nicht, denn zwischen den Punkten vergeht bei beiden Spuren nicht gleich viel Zeit. Rechne für beide die Strecke in 1 s aus und vergleiche.";
  }
  if (answer === "gleich")
    return "Die beiden Autos sind nicht gleich schnell. Rechne für beide die Strecke in 1 s aus.";
  return "Rechne für beide Autos die Strecke in 1 s aus. Der Vergleich geht anders aus.";
}

export function describe(task: Task, _props: Props, _lang: string): { task: string; solution: string } {
  return {
    task: `Zwei Autos haben je eine Bewegungsspur. Spur A: ${lieber(task.a)} (Abstand der Punkte und Takt). Spur B: ${lieber(task.b)}. Welches Auto ist schneller: A, B oder beide gleich?`,
    solution: `${show(task.richtig)}: A legt in 1 s ${zahl(task.a.v)} m zurück, B ${zahl(task.b.v)} m.`,
  };
}

export const template = (_props: Props, _lang: string): string =>
  "Zwei Autos haben je eine Bewegungsspur. Spur A: {dA} m alle {tA} s. Spur B: {dB} m alle {tB} s. Welches Auto ist schneller: A, B oder beide gleich?";

export function params(task: Task, _props: Props, _lang: string): Record<string, number> {
  return { dA: abstand(task.a), tA: task.a.takt, dB: abstand(task.b), tB: task.b.takt };
}

/** Der Typ-Fehler der Aufgabe: nur auf den Abstand schauen; kein Fehler, wo er stimmt oder nichts unterscheidet. */
export function mistakes(task: Task, _props?: Props): (Answer | undefined)[] {
  const n = nurAbstand(task);
  return [task.fall !== "gleicher-takt" && n !== task.richtig ? n : undefined];
}

export const show = (answer: Answer, _task?: Task, _props?: Props, _lang?: string): string =>
  answer === "gleich" ? "beide gleich schnell" : `Auto ${answer}`;

export const about = {
  task: "Zwei Autos fahren gleichförmig, jedes mit einer Bewegungsspur: Ein Punkt alle t Sekunden, mit dem Abstand d zwischen den Punkten. Die Takte der Spuren sind verschieden. Das Kind wählt, welches Auto schneller ist, oder dass beide gleich schnell sind.",
  answer: "Auto A, Auto B oder beide gleich schnell; danach „Prüfen“.",
  correct:
    "Richtig ist das Auto mit der größeren Strecke je Sekunde, also dem größeren Quotienten d : t. Bei gleichem Quotienten sind beide gleich schnell.",
  mistakes: [
    "Nur auf den Abstand der Punkte geschaut, nicht auf die Zeit zwischen den Punkten: „Größerer Abstand heißt schneller.“",
  ],
};
