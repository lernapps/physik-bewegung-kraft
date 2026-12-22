<script setup lang="ts">
// Die Bewegungsbühne: ein Körper fliegt, rollt oder gleitet, und die Bewegungsspur (Stroboskop) setzt in gleichen
// Zeitabständen Punkte. Sie ist nur eine Anzeige: was Lernende stellen, steht in `stellbar`. Die Rechnung steht in
// Mechanik.ts, dieselbe, mit der die Aufgabenkomponenten prüfen.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  BODENNAME,
  ORTSFAKTOR,
  ORTSNAME,
  REIBUNGSZAHL,
  ablauf,
  lesen,
  simuliere,
  szene,
  zahl,
  zeigeBei,
} from "./Mechanik.ts";
import type { Boden, Ort } from "./Mechanik.ts";

type Stell = "tempo" | "winkel" | "ort" | "takt" | "zug" | "boden" | "masse" | "hoehe";
type Zeige =
  | "zeiten"
  | "lineal"
  | "gewicht"
  | "zug"
  | "reibung"
  | "geschwindigkeit"
  | "schatten"
  | "ergebnis"
  | "tempo"
  | "orte"
  | "tempoWerte"
  | "angaben"
  | "hoehenlineal";

const props = defineProps<{
  /** Was die Bühne zeigt, für Bildschirmleser: zum Beispiel „Eine Kugel rollt vom Tisch“. */
  name: string;
  /** wurf: fliegt und landet; boden: bewegt sich auf dem Boden. */
  art: "wurf" | "boden";
  /** Die Form des Körpers. */
  form?: "kugel" | "klotz" | "auto";
  ort?: Ort;
  boden?: Boden;
  masse?: number;
  /** Starthöhe in m. */
  hoehe?: number;
  /** Anfangstempo in m/s. */
  tempo?: number;
  /** Ort des Körpers beim ersten Punkt in m (Standard 0) und die Zeit, die die Uhr beim ersten Punkt zeigt, in s. */
  start?: number;
  startZeit?: number;
  /** Abwurfwinkel in Grad über der Waagerechten. */
  winkel?: number;
  /** Zugkraft in N nach rechts, und bis wann sie wirkt in s (0: die ganze Zeit). */
  zug?: number;
  zugBis?: number;
  /** Zeit zwischen zwei Punkten der Spur in s. */
  takt?: number;
  /** Dauer in s, nach der die Bühne aufhört, wenn nichts landet oder hält. */
  dauer?: number;
  /** Was Lernende ändern dürfen. */
  stellbar?: Stell[];
  /** Was sichtbar ist. */
  zeigen?: Zeige[];
  /** Name des Reglers für den Zug, wenn „Zugkraft“ noch nicht passt (Standard: Zugkraft). */
  zugText?: string;
  /** Zählt hoch, wenn die Bühne den Ablauf in Echtzeit vorführen soll, zum Beispiel nach „Prüfen“. */
  abspielen?: number;
  /** Die ganze Spur steht von Anfang an da; „Los“ spielt sie noch einmal ab, wenn etwas stellbar ist. */
  fertig?: boolean;
  /** Blendet „Los“ und „Noch einmal ablaufen“ aus; die Aufgaben tun das und spielen selbst ab. */
  ohneKnopf?: boolean;
  /** Lernende tippen einen Landepunkt auf den Boden. */
  tippen?: boolean;
  /** Der Tipp, den die Aufgabe hält, in m. */
  tipp?: number;
  /** Größte Reichweite, die die Bühne zeigt, in m; 0: nach dem Lauf. */
  weite?: number;
  /** Grenzen der Regler. */
  tempoMax?: number;
  zugMax?: number;
  hoeheMax?: number;
}>();
const emit = defineEmits<{ tipp: [number] }>();

const st = (k: Stell) => (props.stellbar ?? []).includes(k);
const zg = (k: Zeige) => (props.zeigen ?? []).includes(k);

const ort = ref<Ort>(props.ort ?? "erde");
const boden = ref<Boden>(props.boden ?? "holz");
const masse = ref(props.masse ?? 1);
const hoehe = ref(props.hoehe ?? 0);
const tempo = ref(props.tempo ?? 0);
const winkel = ref(props.winkel ?? 0);
const zug = ref(props.zug ?? 0);
const takt = ref(props.takt ?? 1);
const tippWert = ref<number | undefined>(props.tipp);
watch(
  () => props.tipp,
  (v) => (tippWert.value = v),
);

const dieSzene = computed(() => {
  const w = (winkel.value * Math.PI) / 180;
  return szene({
    masse: masse.value,
    x0: props.start ?? 0,
    y0: props.art === "wurf" ? hoehe.value : 0,
    vx: tempo.value * Math.cos(w),
    vy: props.art === "wurf" ? tempo.value * Math.sin(w) : 0,
    g: ORTSFAKTOR[ort.value],
    zug: zug.value,
    zugBis: props.zugBis ? props.zugBis : 1e9,
    mu: props.art === "boden" ? REIBUNGSZAHL[boden.value] : 0,
    takt: takt.value,
    dauer: props.dauer ?? 12,
  });
});
const lauf = computed(() => simuliere(dieSzene.value));
const ab = computed(() => ablauf(dieSzene.value));
const punkte = computed(() => ab.value.punkte);

// Echtzeit: `ms` ist die Zeit seit „Los“. Unendlich heißt: die ganze Spur steht da (Standbild).
const ms = ref(props.fertig ? Infinity : 0);
const laeuft = ref(false);
let uhr: ReturnType<typeof setInterval> | undefined;
const ruhig = ref(false);
const stoppen = () => {
  if (uhr !== undefined) clearInterval(uhr);
  uhr = undefined;
  laeuft.value = false;
};
function neuStart(): void {
  stoppen();
  ms.value = props.fertig ? Infinity : 0;
}
watch([ort, boden, masse, hoehe, tempo, winkel, zug, takt], neuStart);
function los(): void {
  stoppen();
  if (ruhig.value) {
    ms.value = Infinity;
    return;
  }
  ms.value = 0;
  laeuft.value = true;
  // die Zeit kommt von der Uhr, nicht vom Zählen der Bilder: so läuft die Bühne in Echtzeit
  const start = performance.now();
  uhr = setInterval(() => {
    ms.value = performance.now() - start;
    if (ms.value >= ab.value.ende * 1000) stoppen();
  }, 16);
}
watch(
  () => props.abspielen,
  () => los(),
);
onMounted(() => {
  ruhig.value = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (ruhig.value) ms.value = Infinity;
});
onBeforeUnmount(stoppen);

const zeigt = computed(() => zeigeBei(ab.value, ms.value));
const sichtbar = computed(() => punkte.value.slice(0, zeigt.value.sichtbar));
const fertigLauf = computed(() => ms.value >= ab.value.ende * 1000);
// das Standbild einer fertigen Spur zeigt den Körper am Start; ein Ablauf lässt ihn am Ende stehen
const aktuell = computed(() =>
  props.fertig && ms.value === Infinity && !ruhig.value ? punkte.value[0]! : zeigt.value.lage,
);
// steht die Spur fertig da, ist der Körper nur blass gezeichnet: kein Punkt verschwindet unter ihm
const blass = computed(() => !laeuft.value && sichtbar.value.length > 1 && fertigLauf.value);
const uhrzeit = (t: number) => t + (props.startZeit ?? 0);

// Maßstab: ein Wert für beide Achsen
const W = 320;
const X0 = 34;
const X1 = W - 14;
// beim Wurf steht der Boden fest bei 194; auf dem Boden richtet sich die Höhe nach den Beschriftungen (unten)
const YW = 194;
const xmax = computed(() => Math.max(1, ...punkte.value.map((p) => p.x)));
const ymax = computed(() => Math.max(0.5, ...punkte.value.map((p) => p.y), hoehe.value));
const breite = computed(() => {
  const noetig = props.weite && props.weite > 0 ? props.weite : xmax.value * 1.08;
  const m = Math.max(noetig, 1);
  return props.art === "wurf" ? Math.max(m, (ymax.value * 1.15 * (X1 - X0)) / (YW - 16)) : m;
});
const k = computed(() => (X1 - X0) / breite.value);
const schritt = computed(() => {
  const liste = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000];
  return liste.find((s) => breite.value / s <= 8) ?? 1000;
});
const marken = computed(() => {
  const n = Math.floor(breite.value / schritt.value + 1e-9);
  return Array.from({ length: n + 1 }, (_, i) => i * schritt.value);
});
// kleine Striche zwischen den Zahlen der Meterskala: ein Fünftel oder die Hälfte des Schritts, mindestens 5 px auseinander
const feinMarken = computed(() => {
  const fein = [schritt.value / 5, schritt.value / 2].find((f) => f * k.value >= 5);
  if (fein === undefined) return [];
  const n = Math.floor(breite.value / fein + 1e-9);
  return Array.from({ length: n + 1 }, (_, i) => i * fein).filter(
    (m) => Math.abs(m / schritt.value - Math.round(m / schritt.value)) > 1e-6,
  );
});
const px = (x: number) => X0 + x * k.value;

// Beschriftungen auf dem Boden: jede steht genau über (Zeit, Tempo) oder unter (Ort) ihrem Punkt. Passen sie waagerecht
// nicht nebeneinander, stehen sie hochkant; liegen Punkte so dicht, dass auch das nicht reicht, entfällt die Marke eines
// Punkts, der zu nah am vorigen liegt. Die Wahl gilt für die ganze Spur, damit sich beim Ablauf nichts verschiebt.
const textBreite = (t: string) => t.length * 6.8 + 6;
interface Reihe {
  quer: boolean;
  laenge: number;
  marken: { i: number; x: number; text: string }[];
}
function reihe(texte: string[]): Reihe {
  const xs = punkte.value.map((p) => px(p.x));
  const laenge = Math.max(0, ...texte.map(textBreite));
  const quer = xs.every((x, i) => i === 0 || x - xs[i - 1]! >= laenge);
  const marken: Reihe["marken"] = [];
  let letzte = -1e9;
  xs.forEach((x, i) => {
    if (x - letzte < (quer ? laenge : 13)) return;
    letzte = x;
    marken.push({ i, x, text: texte[i]! });
  });
  return { quer, laenge, marken };
}
const zeitReihe = computed(() => reihe(punkte.value.map((p) => `${zahl(uhrzeit(p.t), 2)} s`)));
const tempoReihe = computed(() => reihe(punkte.value.map((p) => `${zahl(Math.hypot(p.vx, p.vy), 1)} m/s`)));
const ortReihe = computed(() => reihe(punkte.value.map((p) => `${zahl(p.x, 1)} m`)));
const hoch = (r: Reihe) => (r.quer ? 14 : r.laenge);
// Abstand der Zeiten und der Tempowerte über dem Boden (Grundlinie der Schrift beziehungsweise Anfang der hochkant stehenden)
// Zeiten stehen über dem Zugpfeil (er liegt 22 Pixel über dem Boden), wenn die Bühne ihn zeigt
const zeitAb = computed(() => (zg("zug") && zug.value > 0 ? 44 : 22));
const tempoAb = computed(() => (zg("zeiten") ? zeitAb.value + hoch(zeitReihe.value) + 4 : zeitAb.value));
const oben = computed(() =>
  zg("tempoWerte") ? tempoAb.value + hoch(tempoReihe.value) : zg("zeiten") ? zeitAb.value + hoch(zeitReihe.value) : 30,
);
const unten = computed(() => (zg("orte") && !ortReihe.value.quer ? Math.max(36, 10 + ortReihe.value.laenge) : 36));
const H = computed(() => (props.art === "wurf" ? YW + 36 : Math.max(110, oben.value + 30 + unten.value)));
const Y0 = computed(() => (props.art === "wurf" ? YW : H.value - unten.value));
const py = (y: number) => Y0.value - y * k.value;
const sichtbarAb = (r: Reihe) => r.marken.filter((m) => m.i < sichtbar.value.length);

const gewichtsKraft = computed(() => masse.value * ORTSFAKTOR[ort.value]);
const reibKraft = computed(() => (props.art === "boden" ? REIBUNGSZAHL[boden.value] * gewichtsKraft.value : 0));
const pfeilLaenge = (f: number) => Math.min(70, Math.max(10, f * 1.6));
// beim Wurf liegen die Punkte auch übereinander (freier Fall): die Zeiten stehen neben dem Punkt, mit Abstand in der Fläche
const wurfMarken = computed(() => {
  const liste: (typeof sichtbar.value)[number][] = [];
  let vorher: { x: number; y: number } | undefined;
  for (const p of sichtbar.value) {
    const x = px(p.x);
    const y = py(p.y);
    if (vorher !== undefined && Math.hypot(x - vorher.x, y - vorher.y) < 26) continue;
    vorher = { x, y };
    liste.push(p);
  }
  return liste;
});
const hoehenMarken = computed(() => {
  const liste = [0.5, 1, 2, 5, 10, 20, 50, 100];
  const s = liste.find((x) => (Y0.value - 16) / k.value / x <= 6) ?? 100;
  const n = Math.floor((Y0.value - 16) / k.value / s);
  return Array.from({ length: n + 1 }, (_, i) => i * s);
});
const angaben = computed(() => {
  const teile = [ORTSNAME[ort.value]];
  if (tempo.value > 0) teile.push(`Tempo ${zahl(tempo.value)} m/s`);
  if (props.art === "wurf" && hoehe.value > 0) teile.push(`Höhe ${zahl(hoehe.value, 2)} m`);
  return teile.join(" · ");
});

function tippAuf(e: MouseEvent): void {
  if (!props.tippen) return;
  const r = (e.currentTarget as SVGElement).getBoundingClientRect();
  const x = (((e.clientX - r.left) * W) / r.width - X0) / k.value;
  setzeTipp(Math.max(0, Math.round(x)));
}
function setzeTipp(x: number): void {
  tippWert.value = x;
  emit("tipp", x);
}
function tippEingabe(e: Event): void {
  const v = (e.target as HTMLInputElement).value;
  if (v === "") return;
  setzeTipp(lesen(v));
}

const ergebnis = computed(() => {
  const e = lauf.value.ende;
  if (lauf.value.endeArt === "landung") return `Landepunkt ${zahl(e.x)} m vom Start, nach ${zahl(e.t, 2)} s.`;
  if (lauf.value.endeArt === "stillstand") return `Der Körper hält nach ${zahl(e.x)} m an, nach ${zahl(e.t, 2)} s.`;
  return `Nach ${zahl(e.t)} s ist der Körper ${zahl(e.x)} m weit und hat ${zahl(Math.hypot(e.vx, e.vy))} m/s.`;
});
const beschreibung = computed(
  () => `${props.name}. ${sichtbar.value.length} Punkte der Spur, einer alle ${zahl(takt.value, 2)} s.`,
);
const pfeilKopf = (x: number, y: number, dx: number, dy: number) => {
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  return `M${x - 5 * ux + 3 * uy} ${y - 5 * uy - 3 * ux} L${x} ${y} L${x - 5 * ux - 3 * uy} ${y - 5 * uy + 3 * ux}`;
};
</script>

<template>
  <div class="buehne">
    <svg :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="beschreibung" :class="{ tippbar: tippen }" @click="tippAuf">
      <!-- Boden und Lineal -->
      <line :x1="0" :y1="Y0" :x2="W" :y2="Y0" class="boden" />
      <g v-if="zg('lineal') || tippen">
        <line v-for="m in feinMarken" :key="'f' + m" :x1="px(m)" :y1="Y0" :x2="px(m)" :y2="Y0 + 3" class="strich" />
        <g v-for="m in marken" :key="m">
          <line :x1="px(m)" :y1="Y0" :x2="px(m)" :y2="Y0 + 6" class="strich" />
          <text v-if="!zg('orte')" :x="px(m)" :y="Y0 + 17" text-anchor="middle" class="klein">{{ zahl(m, 1) }}</text>
        </g>
        <text :x="W - 14" :y="Y0 + 31" text-anchor="end" class="klein">m</text>
      </g>
      <g v-if="zg('orte') && art === 'boden'">
        <text
          v-for="m in sichtbarAb(ortReihe)"
          :key="'o' + m.i"
          :x="ortReihe.quer ? m.x : m.x + 4"
          :y="ortReihe.quer ? Y0 + 17 : Y0 + 8"
          :text-anchor="ortReihe.quer ? 'middle' : 'end'"
          :transform="ortReihe.quer ? undefined : `rotate(-90 ${m.x + 4} ${Y0 + 8})`"
          class="klein"
        >
          {{ m.text }}
        </text>
      </g>
      <g v-if="zg('hoehenlineal') && art === 'wurf'">
        <line
          :x1="X0 - 4"
          :y1="py(0)"
          :x2="X0 - 4"
          :y2="py(hoehenMarken[hoehenMarken.length - 1] ?? 0)"
          class="strich"
        />
        <g v-for="h in hoehenMarken" :key="'h' + h">
          <line :x1="X0 - 8" :y1="py(h)" :x2="X0 - 4" :y2="py(h)" class="strich" />
          <text :x="X0 - 10" :y="py(h) + 4" text-anchor="end" class="klein">{{ zahl(h, 1) }}</text>
        </g>
      </g>
      <text v-if="zg('angaben')" :x="W - 6" y="13" text-anchor="end" class="klein">{{ angaben }}</text>
      <line v-if="zg('schatten')" :x1="12" :y1="14" :x2="12" :y2="Y0" class="strich punktiert" />

      <!-- Körper -->
      <g :class="{ blass }">
        <circle
          v-if="(form ?? 'kugel') === 'kugel'"
          :cx="px(aktuell.x)"
          :cy="py(aktuell.y) - (art === 'boden' ? 9 : 0)"
          r="6"
          class="koerper"
        />
        <rect
          v-else-if="form === 'klotz'"
          :x="px(aktuell.x) - 8"
          :y="py(aktuell.y) - 16"
          width="16"
          height="16"
          class="koerper"
        />
        <g v-else>
          <rect :x="px(aktuell.x) - 14" :y="py(aktuell.y) - 14" width="28" height="9" rx="2" class="koerper" />
          <circle :cx="px(aktuell.x) - 8" :cy="py(aktuell.y) - 4" r="3.5" class="koerper" />
          <circle :cx="px(aktuell.x) + 8" :cy="py(aktuell.y) - 4" r="3.5" class="koerper" />
        </g>
      </g>

      <!-- Spur -->
      <g v-for="(p, i) in sichtbar" :key="i">
        <circle v-if="zg('schatten')" :cx="px(p.x)" :cy="Y0 + 2" r="2" class="schatten" />
        <circle v-if="zg('schatten')" cx="12" :cy="py(p.y)" r="2" class="schatten" />
        <circle
          v-if="i < sichtbar.length - 1 || fertigLauf"
          :cx="px(p.x)"
          :cy="py(p.y) - (art === 'boden' ? 9 : 0)"
          r="3.5"
          class="punkt"
        />
        <g v-if="zg('geschwindigkeit') && i < sichtbar.length && (p.vx !== 0 || p.vy !== 0)">
          <line
            :x1="px(p.x)"
            :y1="py(p.y) - (art === 'boden' ? 9 : 0)"
            :x2="px(p.x) + p.vx * 2.2"
            :y2="py(p.y) - (art === 'boden' ? 9 : 0) - p.vy * 2.2"
            class="pfeil duenn"
          />
        </g>
      </g>
      <g v-if="zg('zeiten') && art === 'wurf'">
        <text v-for="(p, i) in wurfMarken" :key="'t' + i" :x="px(p.x) + 9" :y="py(p.y) + 4" class="klein">
          {{ zahl(uhrzeit(p.t), 2) }} s
        </text>
      </g>
      <g v-if="zg('zeiten') && art === 'boden'">
        <text
          v-for="m in sichtbarAb(zeitReihe)"
          :key="'t' + m.i"
          :x="zeitReihe.quer ? m.x : m.x + 4"
          :y="Y0 - zeitAb"
          :text-anchor="zeitReihe.quer ? 'middle' : 'start'"
          :transform="zeitReihe.quer ? undefined : `rotate(-90 ${m.x + 4} ${Y0 - zeitAb})`"
          class="klein"
        >
          {{ m.text }}
        </text>
      </g>
      <g v-if="zg('tempoWerte') && art === 'boden'">
        <text
          v-for="m in sichtbarAb(tempoReihe)"
          :key="'v' + m.i"
          :x="tempoReihe.quer ? m.x : m.x + 4"
          :y="Y0 - tempoAb"
          :text-anchor="tempoReihe.quer ? 'middle' : 'start'"
          :transform="tempoReihe.quer ? undefined : `rotate(-90 ${m.x + 4} ${Y0 - tempoAb})`"
          class="klein"
        >
          {{ m.text }}
        </text>
      </g>

      <!-- Kraftpfeile am Körper -->
      <g v-if="zg('gewicht')">
        <line
          :x1="px(aktuell.x)"
          :y1="py(aktuell.y) - (art === 'boden' ? 9 : 0)"
          :x2="px(aktuell.x)"
          :y2="py(aktuell.y) - (art === 'boden' ? 9 : 0) + pfeilLaenge(gewichtsKraft)"
          class="pfeil"
        />
        <path
          :d="pfeilKopf(px(aktuell.x), py(aktuell.y) - (art === 'boden' ? 9 : 0) + pfeilLaenge(gewichtsKraft), 0, 1)"
          class="pfeil kopf"
        />
        <text
          :x="px(aktuell.x) + 6"
          :y="py(aktuell.y) - (art === 'boden' ? 9 : 0) + pfeilLaenge(gewichtsKraft) / 2 + 4"
          class="klein"
        >
          {{ zahl(gewichtsKraft) }} N
        </text>
      </g>
      <g v-if="zg('zug') && zug > 0">
        <line
          :x1="px(aktuell.x)"
          :y1="py(aktuell.y) - 22"
          :x2="px(aktuell.x) + pfeilLaenge(zug)"
          :y2="py(aktuell.y) - 22"
          class="pfeil"
        />
        <path :d="pfeilKopf(px(aktuell.x) + pfeilLaenge(zug), py(aktuell.y) - 22, 1, 0)" class="pfeil kopf" />
        <text :x="px(aktuell.x) + 4" :y="py(aktuell.y) - 26" class="klein">Zug {{ zahl(zug) }} N</text>
      </g>
      <g v-if="zg('reibung') && reibKraft > 0">
        <line
          :x1="px(aktuell.x)"
          :y1="Y0 - 3"
          :x2="px(aktuell.x) - pfeilLaenge(reibKraft)"
          :y2="Y0 - 3"
          class="pfeil punktiert"
        />
        <path :d="pfeilKopf(px(aktuell.x) - pfeilLaenge(reibKraft), Y0 - 3, -1, 0)" class="pfeil kopf" />
        <text :x="px(aktuell.x) - pfeilLaenge(reibKraft)" :y="Y0 - 7" class="klein">
          Reibung {{ zahl(reibKraft) }} N
        </text>
      </g>

      <!-- Tipp -->
      <g v-if="tippWert !== undefined">
        <path :d="`M${px(tippWert)} ${Y0} l-6 -11 h12 z`" class="tipp" />
        <text :x="px(tippWert)" :y="Y0 - 14" text-anchor="middle" class="klein">Tipp</text>
      </g>
    </svg>

    <div class="regler">
      <label v-if="st('tempo')">
        <span
          >Tempo: <b>{{ zahl(tempo) }}</b> m/s</span
        >
        <input v-model.number="tempo" type="range" min="1" :max="tempoMax ?? 20" step="1" />
      </label>
      <label v-if="st('winkel')">
        <span
          >Winkel: <b>{{ winkel }}</b
          >°</span
        >
        <input v-model.number="winkel" type="range" min="0" max="80" step="5" />
      </label>
      <label v-if="st('hoehe')">
        <span
          >Höhe: <b>{{ zahl(hoehe) }}</b> m</span
        >
        <input v-model.number="hoehe" type="range" min="0" :max="hoeheMax ?? 20" step="1" />
      </label>
      <label v-if="st('masse')">
        <span
          >Masse: <b>{{ zahl(masse) }}</b> kg</span
        >
        <input v-model.number="masse" type="range" min="1" max="10" step="1" />
      </label>
      <label v-if="st('zug')">
        <span
          >{{ zugText ?? "Zugkraft" }}: <b>{{ zahl(zug) }}</b> N</span
        >
        <input v-model.number="zug" type="range" min="0" :max="zugMax ?? 20" step="1" />
      </label>
      <label v-if="st('takt')">
        <span
          >Takt: <b>{{ zahl(takt, 2) }}</b> s</span
        >
        <input v-model.number="takt" type="range" min="0.5" max="2" step="0.5" />
      </label>
      <label v-if="st('ort')">
        <span>Ort</span>
        <select v-model="ort">
          <option v-for="(n, key) in ORTSNAME" :key="key" :value="key">{{ n }}</option>
        </select>
      </label>
      <label v-if="st('boden')">
        <span>Boden</span>
        <select v-model="boden">
          <option v-for="(n, key) in BODENNAME" :key="key" :value="key">{{ n }}</option>
        </select>
      </label>
      <label v-if="tippen">
        <span>Dein Tipp in m</span>
        <input type="text" inputmode="decimal" autocomplete="off" :value="tippWert" @input="tippEingabe" />
      </label>
    </div>
    <div class="aktionen">
      <button v-if="!ohneKnopf && (!fertig || (stellbar ?? []).length > 0)" type="button" @click="los">
        {{ laeuft ? "Neu starten" : fertig ? "Noch einmal ablaufen" : "Los" }}
      </button>
    </div>
    <p v-if="zg('ergebnis') && fertigLauf" class="ergebnis" aria-live="polite">{{ ergebnis }}</p>
    <p v-else-if="zg('tempo') && fertigLauf" class="ergebnis" aria-live="polite">
      Tempo am Ende: {{ zahl(Math.hypot(aktuell.vx, aktuell.vy)) }} m/s.
    </p>
  </div>
</template>

<style scoped>
.buehne {
  display: grid;
  gap: 0.5rem;
  max-width: 40rem;
}
svg {
  width: 100%;
  height: auto;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  background: var(--page-surface);
  color: var(--page-text);
}
svg.tippbar {
  cursor: crosshair;
}
.boden {
  stroke: currentColor;
  stroke-width: 2;
}
.strich {
  stroke: currentColor;
  stroke-width: 1;
}
.punktiert {
  stroke-dasharray: 3 3;
  opacity: 0.6;
}
.klein {
  font-size: 12px;
  fill: currentColor;
}
.punkt {
  fill: var(--page-accent);
}
.schatten {
  fill: var(--page-muted);
}
.koerper {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2;
}
.blass {
  opacity: 0.3;
}
.pfeil {
  stroke: var(--page-accent);
  stroke-width: 2.5;
  fill: none;
}
.pfeil.duenn {
  stroke-width: 1.5;
}
.pfeil.kopf {
  stroke-width: 2.5;
}
.tipp {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}
.regler {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.5rem;
}
.regler label {
  display: grid;
  gap: 0.25rem;
}
.regler input,
.regler select {
  min-height: 2.75rem;
  max-width: 100%;
}
.aktionen {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.aktionen button {
  min-height: 2.75rem;
  padding: 0 1rem;
  border: 1px solid var(--page-accent);
  border-radius: 0.25rem;
  background: var(--page-accent);
  color: var(--page-on-accent);
}
.ergebnis {
  margin: 0;
}
</style>
