<script setup lang="ts">
// Weg-Zeit- und Geschwindigkeit-Zeit-Diagramm einer Bewegung, mit einem Wagen auf der Bahn darunter. Das Diagramm ist nur
// eine Anzeige. Die Bewegung besteht aus Abschnitten (gleichförmig oder gleichmäßig beschleunigt); die Rechnung steht in
// Diagramm.ts, dieselbe, mit der DiagrammAufgabe.vue prüft. „Los“ oder der Zeitregler setzen die Zeit t: die Marke auf
// beiden Diagrammen und der Wagen laufen mit. Die Zeit kommt von der Uhr (Echtzeit), nie schneller als die Wirklichkeit.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {
  beschreibe,
  feinSchritt,
  ersterBewegter,
  gesamtDauer,
  gesamtWeg,
  kurve,
  ortBei,
  skala,
  tempoBei,
  tempoEnde,
  teile,
  wegDes,
} from "./Diagramm.ts";
import { zahl } from "./Mechanik.ts";

const props = defineProps<{
  /** Was das Diagramm zeigt, für Bildschirmleser: zum Beispiel „Ein Fahrrad fährt, hält an und fährt weiter“. */
  name: string;
  /** st: Weg-Zeit-Diagramm, vt: Geschwindigkeit-Zeit-Diagramm, beide: beide nebeneinander oder untereinander. */
  art: "st" | "vt" | "beide";
  /** Die Abschnitte nacheinander: Dauer in s, Geschwindigkeit in m/s (0: Stillstand), optional `a` in m/s² (beschleunigt). */
  abschnitte?: { dauer: number; v: number; a?: number }[];
  /** Eine gleichmäßig beschleunigte Bewegung, hinter den Abschnitten. */
  beschleunigung?: { v0: number; a: number; dauer: number };
  /** Ob ein Regler die Zeit t einstellt. */
  zeitregler?: boolean;
  /** Was sichtbar ist (ohne Angabe: raster, werte und spur). */
  zeigen?: ("werte" | "spur" | "raster" | "steigung")[];
  /** Der Abschnitt (ab 0), der markiert ist und dessen Steigungsdreieck „steigung“ zeigt. */
  abschnitt?: number;
  /** Eine feste Zeit in s, die eine senkrechte Linie im Bild markiert, und eine zweite. */
  marke?: number;
  marke2?: number;
  /** Die Zeit in s, bei der „Los“ aufhört (ohne Angabe: das Ende der Bewegung). */
  bis?: number;
  /** Ein kleines Diagramm ohne Wagen, zum Auswählen. */
  klein?: boolean;
  /** Ein Name über dem Bild, zum Beispiel „A“. */
  beschriftung?: string;
  /** Gemeinsame Skala mehrerer Diagramme: Mindestgröße der s- und der v-Achse. */
  smax?: number;
  vmax?: number;
  /** Bildschirmleser hören nur den Namen, nicht die Abschnitte in Worten: die Aufgaben nennen ihre Angaben selbst. */
  nurName?: boolean;
  /** „Los“ weglassen: die Aufgaben spielen selbst ab. */
  ohneKnopf?: boolean;
  /** Zählt hoch, wenn die Bewegung in Echtzeit ablaufen soll, zum Beispiel nach „Prüfen“. */
  abspielen?: number;
}>();

const zg = (k: "werte" | "spur" | "raster" | "steigung") => (props.zeigen ?? ["raster", "werte", "spur"]).includes(k);

const ts = computed(() => teile(props.abschnitte, props.beschleunigung));
const dauer = computed(() => gesamtDauer(ts.value));
const ende = computed(() => Math.min(Math.max(props.bis ?? dauer.value, 0), dauer.value));

// Echtzeit: t ist die Zeit seit „Los“ in s. Die erste Darstellung ist t = 0, auf Server und Browser gleich.
const t = ref(0);
const laeuft = ref(false);
let uhr: ReturnType<typeof setInterval> | undefined;
let ruhig = false;
const stoppen = () => {
  if (uhr !== undefined) clearInterval(uhr);
  uhr = undefined;
  laeuft.value = false;
};
function los(): void {
  stoppen();
  if (ruhig) {
    t.value = ende.value;
    return;
  }
  t.value = 0;
  laeuft.value = true;
  // die Zeit kommt von der Uhr, nicht vom Zählen der Bilder
  const start = performance.now();
  uhr = setInterval(() => {
    t.value = Math.min((performance.now() - start) / 1000, ende.value);
    if (t.value >= ende.value) stoppen();
  }, 16);
}
function reglerEingabe(e: Event): void {
  stoppen();
  t.value = Number((e.target as HTMLInputElement).value);
}
watch(
  () => props.abspielen,
  () => los(),
);
watch(ts, () => {
  stoppen();
  t.value = 0;
});
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(stoppen);

// Achsen: Zeit gemeinsam, Weg und Geschwindigkeit je Diagramm
const tS = computed(() => skala(dauer.value, props.klein ? 6 : 12));
const sS = computed(() => skala(Math.max(gesamtWeg(ts.value), props.smax ?? 0), props.klein ? 4 : 8));
const vS = computed(() =>
  skala(Math.max(0, props.vmax ?? 0, ...ts.value.map((p) => Math.max(p.v0, tempoEnde(p)))), props.klein ? 4 : 8),
);

const W = 320;
// kleine Diagramme (Auswahl) haben größere Schrift: mehr Rand oben und unten, weniger Zahlen an der Hochachse
const H = computed(() => (props.klein ? 176 : 206));
const X0 = 42;
const X1 = 306;
const YT = props.klein ? 34 : 22;
const Y0 = computed(() => H.value - (props.klein ? 42 : 34));
const f = (x: number) => Math.round(x * 100) / 100;
const px = (zeit: number) => f(X0 + (zeit / tS.value.max) * (X1 - X0));

const markiert = computed(() => props.abschnitt ?? ersterBewegter(ts.value));

function bauen(art: "st" | "vt") {
  const y = art === "st" ? sS.value : vS.value;
  const py = (w: number) => f(Y0.value - (w / y.max) * (Y0.value - YT));
  const wert = (zeit: number) => (art === "st" ? ortBei(ts.value, zeit) : tempoBei(ts.value, zeit));
  const pfad = (liste: [number, number][]) =>
    liste.map(([zeit, w], i) => `${i ? "L" : "M"}${px(zeit)} ${py(w)}`).join(" ");
  const p = ts.value[props.abschnitt ?? -1];
  const q = ts.value[markiert.value];
  let dreieck: { x0: number; y0: number; x1: number; y1: number; dt: string; dw: string; links: boolean } | undefined;
  if (zg("steigung") && q) {
    const w0 = art === "st" ? q.s0 : q.v0;
    const w1 = art === "st" ? q.s0 + wegDes(q) : tempoEnde(q);
    if (Math.abs(w1 - w0) > 1e-9)
      dreieck = {
        x0: px(q.t0),
        y0: py(w0),
        x1: px(q.t0 + q.dauer),
        y1: py(w1),
        dt: `Δt = ${zahl(q.dauer, 2)} s`,
        dw: art === "st" ? `Δs = ${zahl(w1 - w0, 2)} m` : `Δv = ${zahl(w1 - w0, 2)} m/s`,
        links: px(q.t0 + q.dauer) > X1 - 60,
      };
  }
  const markeVon = (m: number | undefined) =>
    m !== undefined && m >= 0
      ? { x: px(m), text: `t = ${zahl(m, 2)} s`, mitte: Math.min(Math.max(px(m), X0 + 30), X1 - 30) }
      : undefined;
  // feine Rasterlinien zwischen den Zahlen, in großen Diagrammen
  const fein = (s: { schritt: number; max: number; marken: number[] }, hoehe: number) => {
    const f = feinSchritt(s, hoehe);
    if (f >= s.schritt) return [];
    const n = Math.round(s.max / f);
    return Array.from({ length: n + 1 }, (_, i) => i * f).filter(
      (m) => Math.abs(m / s.schritt - Math.round(m / s.schritt)) > 1e-6,
    );
  };
  const m1 = markeVon(props.marke);
  const m2 = markeVon(props.marke2);
  // stehen beide Marken nah beieinander, rücken ihre Beschriftungen auseinander
  if (m1 && m2 && Math.abs(m1.mitte - m2.mitte) < 64) {
    const mitte = (m1.mitte + m2.mitte) / 2;
    const links = m1.x <= m2.x ? m1 : m2;
    const rechts = links === m1 ? m2 : m1;
    links.mitte = Math.max(X0 + 30, mitte - 32);
    rechts.mitte = Math.min(X1 - 30, links.mitte + 64);
  }
  return {
    art,
    titel: art === "st" ? "s in m" : "v in m/s",
    label: props.nurName
      ? props.name
      : `${props.name}. ${art === "st" ? "Weg-Zeit-Diagramm" : "Geschwindigkeit-Zeit-Diagramm"}: ${beschreibe(ts.value)}.`,
    x: tS.value.marken.map((m) => ({ m, x: px(m) })),
    y: y.marken.map((m) => ({ m, y: py(m) })),
    pfad: pfad(kurve(ts.value, art)),
    dick: p ? pfad(kurve([p], art)) : undefined,
    band: p ? { x0: px(p.t0), x1: px(p.t0 + p.dauer) } : undefined,
    dreieck,
    punkt: { x: px(t.value), y: py(wert(t.value)) },
    marken: [m1, m2].filter((m) => m !== undefined),
    feinY: props.klein ? [] : fein(y, Y0.value - YT).map((m) => py(m)),
  };
}
const diagramme = computed(() => (props.art === "beide" ? (["st", "vt"] as const) : ([props.art] as const)).map(bauen));
const markeSichtbar = computed(() => props.zeitregler || !props.ohneKnopf || t.value > 0);

// Bahn mit Wagen: die Bahn ist immer eine Gerade
const bahn = computed(() => skala(gesamtWeg(ts.value), 10));
const bx = (s: number) => f(20 + (s / bahn.value.max) * 280);
const spurPunkte = computed(() => {
  const n = Math.floor(dauer.value + 1e-9);
  const liste: number[] = [];
  for (let k = 0; k <= n; k++) if (k <= t.value + 1e-9) liste.push(bx(ortBei(ts.value, k)));
  return liste;
});
const wagenX = computed(() => bx(ortBei(ts.value, t.value)));

const werte = computed(
  () =>
    `t = ${zahl(t.value, 1)} s, s = ${zahl(ortBei(ts.value, t.value), 1)} m, v = ${zahl(tempoBei(ts.value, t.value), 1)} m/s`,
);
const bahnText = computed(
  () =>
    `Bahn des Wagens, eine gerade Linie. ${spurPunkte.value.length} ${spurPunkte.value.length === 1 ? "Punkt" : "Punkte"} der Spur, einer je Sekunde.`,
);
</script>

<template>
  <div class="diagramm">
    <div class="bilder" :class="{ klein }">
      <svg v-for="d in diagramme" :key="d.art" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="d.label" class="bild">
        <!-- markierter Abschnitt: Band mit gestrichelten Rändern und Beschriftung -->
        <g v-if="d.band">
          <rect :x="d.band.x0" :y="YT" :width="d.band.x1 - d.band.x0" :height="Y0 - YT" class="band" />
          <line :x1="d.band.x0" :y1="YT" :x2="d.band.x0" :y2="Y0" class="rand" />
          <line :x1="d.band.x1" :y1="YT" :x2="d.band.x1" :y2="Y0" class="rand" />
        </g>
        <g v-if="zg('raster')">
          <line v-for="m in d.x" :key="'gx' + m.m" :x1="m.x" :y1="YT" :x2="m.x" :y2="Y0" class="raster" />
          <line v-for="(fy, i) in d.feinY" :key="'fy' + i" :x1="X0" :y1="fy" :x2="X1" :y2="fy" class="raster fein" />
          <line v-for="m in d.y" :key="'gy' + m.m" :x1="X0" :y1="m.y" :x2="X1" :y2="m.y" class="raster" />
        </g>
        <!-- Achsen und Zahlen -->
        <line :x1="X0" :y1="YT - 4" :x2="X0" :y2="Y0" class="achse" />
        <line :x1="X0" :y1="Y0" :x2="X1 + 4" :y2="Y0" class="achse" />
        <g v-for="m in d.x" :key="'x' + m.m">
          <line :x1="m.x" :y1="Y0" :x2="m.x" :y2="Y0 + 4" class="achse" />
          <text :x="m.x" :y="Y0 + 16" text-anchor="middle" class="klein-schrift">{{ zahl(m.m, 1) }}</text>
        </g>
        <g v-for="m in d.y" :key="'y' + m.m">
          <line :x1="X0 - 4" :y1="m.y" :x2="X0" :y2="m.y" class="achse" />
          <text :x="X0 - 7" :y="m.y + 4" text-anchor="end" class="klein-schrift">{{ zahl(m.m, 1) }}</text>
        </g>
        <text :x="X1" :y="H - 4" text-anchor="end" class="klein-schrift">t in s</text>
        <text x="4" y="12" class="klein-schrift">{{ d.titel }}</text>
        <text v-if="beschriftung" :x="W / 2 + 20" y="12" text-anchor="middle" class="klein-schrift fett">
          Diagramm {{ beschriftung }}
        </text>
        <text
          v-if="d.band"
          :x="(d.band.x0 + d.band.x1) / 2"
          :y="YT + 13"
          text-anchor="middle"
          class="klein-schrift halo"
        >
          Abschnitt
        </text>

        <!-- Kurve -->
        <path :d="d.pfad" class="kurve" />
        <path v-if="d.dick" :d="d.dick" class="kurve dick" />

        <!-- Steigungsdreieck -->
        <g v-if="d.dreieck">
          <path
            :d="`M${d.dreieck.x0} ${d.dreieck.y0} L${d.dreieck.x1} ${d.dreieck.y0} L${d.dreieck.x1} ${d.dreieck.y1}`"
            class="dreieck"
          />
          <text
            :x="(d.dreieck.x0 + d.dreieck.x1) / 2"
            :y="d.dreieck.y0 > Y0 - 20 ? d.dreieck.y0 - 5 : d.dreieck.y0 + 14"
            text-anchor="middle"
            class="klein-schrift halo"
          >
            {{ d.dreieck.dt }}
          </text>
          <text
            :x="d.dreieck.links ? d.dreieck.x1 - 5 : d.dreieck.x1 + 5"
            :y="(d.dreieck.y0 + d.dreieck.y1) / 2 + 4"
            :text-anchor="d.dreieck.links ? 'end' : 'start'"
            class="klein-schrift halo"
          >
            {{ d.dreieck.dw }}
          </text>
        </g>

        <!-- feste Zeitmarken -->
        <g v-for="(mk, i) in d.marken" :key="'m' + i">
          <line :x1="mk.x" :y1="YT - 6" :x2="mk.x" :y2="Y0" class="markelinie" />
          <text :x="mk.mitte" :y="YT - 8" text-anchor="middle" class="klein-schrift fett halo">
            {{ mk.text }}
          </text>
        </g>

        <!-- die laufende Marke -->
        <g v-if="markeSichtbar">
          <line :x1="d.punkt.x" :y1="d.punkt.y" :x2="d.punkt.x" :y2="Y0" class="fuehrung" />
          <line :x1="X0" :y1="d.punkt.y" :x2="d.punkt.x" :y2="d.punkt.y" class="fuehrung" />
          <circle :cx="d.punkt.x" :cy="d.punkt.y" r="5" class="punkt" />
        </g>
      </svg>
    </div>

    <svg v-if="zg('spur') && !klein" :viewBox="`0 0 ${W} 74`" role="img" :aria-label="bahnText" class="bild bahn">
      <text x="4" y="12" class="klein-schrift">Bahn (gerade), Ort s in m</text>
      <line x1="12" y1="46" :x2="W - 12" y2="46" class="achse dickstrich" />
      <g v-for="m in bahn.marken" :key="'b' + m">
        <line :x1="bx(m)" y1="46" :x2="bx(m)" y2="52" class="achse" />
        <text :x="bx(m)" y="66" text-anchor="middle" class="klein-schrift">{{ zahl(m, 1) }}</text>
      </g>
      <circle v-for="(x, i) in spurPunkte" :key="'p' + i" :cx="x" cy="46" r="3.5" class="spurpunkt" />
      <g>
        <rect :x="wagenX - 13" y="30" width="26" height="9" rx="2" class="wagen" />
        <circle :cx="wagenX - 7" cy="42" r="3.5" class="wagen" />
        <circle :cx="wagenX + 7" cy="42" r="3.5" class="wagen" />
      </g>
    </svg>
    <p v-if="zg('spur') && !klein" class="hinweis">
      {{
        art === "vt"
          ? "Das Diagramm zeigt die Geschwindigkeit über der Zeit, nicht die Bahn. Die Bahn bleibt eine gerade Linie."
          : "Das Diagramm zeigt den Weg über der Zeit, nicht die Bahn. Ein Anstieg im Diagramm ist kein Berg: Die Bahn bleibt eine gerade Linie."
      }}
    </p>
    <div v-if="!klein && (zeitregler || !ohneKnopf)" class="steuerung">
      <button v-if="!ohneKnopf" type="button" @click="los">{{ laeuft ? "Neu starten" : "Los" }}</button>
      <label v-if="zeitregler" class="regler">
        <span
          >Zeit t: <b>{{ zahl(t, 1) }}</b> s</span
        >
        <input type="range" min="0" :max="dauer" step="0.1" :value="t" @input="reglerEingabe" />
      </label>
    </div>
    <p v-if="zg('werte') && !klein" class="werte" aria-live="off">{{ werte }}</p>
  </div>
</template>

<style scoped>
.diagramm {
  display: grid;
  gap: 0.5rem;
  max-width: 44rem;
}
.bilder {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: 0.5rem;
}
.bilder.klein {
  max-width: 24rem;
}
svg.bild {
  width: 100%;
  height: auto;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  background: var(--page-surface);
  color: var(--page-text);
}
.raster {
  stroke: var(--page-border);
  stroke-width: 1;
}
.raster.fein {
  stroke-dasharray: 2 2;
}
.achse {
  stroke: currentColor;
  stroke-width: 1.5;
}
.dickstrich {
  stroke-width: 2;
}
.klein-schrift {
  font-size: 12px;
  fill: currentColor;
}
/* in den kleinen Auswahl-Diagrammen ist das Bild schmaler: die Schrift muss größer sein */
.klein .klein-schrift {
  font-size: 14px;
}
.fett {
  font-weight: 700;
}
.halo {
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 3px;
  stroke-linejoin: round;
}
.kurve {
  fill: none;
  stroke: var(--page-accent);
  stroke-width: 2.5;
  stroke-linejoin: round;
}
.kurve.dick {
  stroke-width: 5;
}
.band {
  fill: var(--page-border);
  opacity: 0.25;
}
.rand {
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 4 3;
}
.dreieck {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-dasharray: 5 3;
}
.markelinie {
  stroke: currentColor;
  stroke-width: 2;
  stroke-dasharray: 6 3;
}
.fuehrung {
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 2 3;
}
.punkt {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2.5;
}
.spurpunkt {
  fill: var(--page-accent);
  stroke: var(--page-surface);
  stroke-width: 1;
}
.wagen {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2;
}
.bahn {
  max-width: 26rem;
}
.hinweis,
.werte {
  margin: 0;
}
.steuerung {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem 1rem;
}
.steuerung button {
  min-height: 2.75rem;
  padding: 0 1rem;
  border: 1px solid var(--page-accent);
  border-radius: 0.25rem;
  background: var(--page-accent);
  color: var(--page-on-accent);
}
.regler {
  display: grid;
  gap: 0.25rem;
  flex: 1 1 14rem;
}
.regler input {
  min-height: 2.75rem;
  max-width: 100%;
}
</style>
