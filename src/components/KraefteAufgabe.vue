<script setup lang="ts">
// Aufgaben zu Kraftpfeilen. Die Logik steht in KraefteAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe: sie
// zeichnet die Kräfte und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom
// Explainer. Nach „Prüfen“ läuft bei „ergebnis“ und „reibung“ der Vorgang in Echtzeit, und die Lösung bleibt stehen.
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from "vue";
import { REIBUNGSZAHL, ablauf, lesen, szene as rechenSzene, zahl, zeigeBei } from "./Mechanik.ts";
import { TAUZIEH_DAUER, laenge, pfeilPfad, startUhr, weg } from "./Kraefte.ts";
import { angaben, check, generate, reibungskraft } from "./KraefteAufgabe.ts";
import type { Answer } from "./KraefteAufgabe.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "pfeil" | "ergebnis" | "gleichgewicht" | "gegenkraft" | "reibung" | "parallelogramm";
  /** Die Frage über der Zeichnung. */
  frage: string;
  /** Die Nummer der Aufgabe, die der Explainer gibt. */
  seed: number;
  /** Ob der Explainer die Antwort geprüft hat. */
  checked: boolean;
}>();
const emit = defineEmits<{ answer: [Answer | undefined] }>();

const uid = useId();
const task = computed(() => generate(props.seed, props));
const s = computed(() => task.value.szene);
const beschreibung = computed(() => angaben(task.value));
const L = (kraft: number) => laenge(kraft, s.value.massstab, s.value.einheit);

// ---------------------------------------------------------------------------------------------------------------
// Eingabe

const text = ref("");
const richtung = ref<"rechts" | "links" | undefined>(undefined);

const zahlWert = computed(() => {
  if (text.value.trim() === "") return undefined;
  const n = lesen(text.value);
  return Number.isFinite(n) ? n : undefined;
});
// die Zeichnung zeigt die Lösung erst, wenn die Antwort stimmt: nach einer falschen Antwort bleibt sie offen
const letzte = ref<Answer | undefined>(undefined);
const loest = computed(() => props.checked && letzte.value !== undefined && check(task.value, letzte.value));

function senden(): void {
  const art = task.value.eingabe;
  let a: Answer | undefined;
  const n = zahlWert.value;
  if (n === undefined) a = undefined;
  else if (art === "betrag") {
    const betrag = Math.abs(n);
    a = betrag === 0 ? 0 : richtung.value === undefined ? undefined : richtung.value === "rechts" ? betrag : -betrag;
  } else a = n;
  letzte.value = a;
  emit("answer", a);
}
function eingabe(e: Event): void {
  text.value = (e.target as HTMLInputElement).value;
  senden();
}
function schritt(d: number): void {
  const n = zahlWert.value;
  if (n === undefined && d < 0) return;
  text.value = zahl(Math.max(0, (n ?? 0) + d), 1);
  senden();
}
function richte(r: "rechts" | "links"): void {
  richtung.value = r;
  senden();
}

// ---------------------------------------------------------------------------------------------------------------
// Echtzeit: `ms` ist die Zeit seit „Prüfen“ nach der Uhr, nicht nach gezählten Bildern.

const PX_JE_M = 8;
const ms = ref(0);
let halt: (() => void) | undefined;
let ruhig = false;
const stoppen = () => {
  halt?.();
  halt = undefined;
};
const reib = computed(() => {
  const t = s.value;
  const roh = ablauf(rechenSzene({ masse: t.masse, vx: t.v0, mu: REIBUNGSZAHL[t.boden], takt: 1, dauer: 8 }));
  // das Ende liest die Komponente aus der dichten Bahn: die Spur mit Takt hält sonst manchmal einen Schritt zu früh an
  const ende = roh.dicht[roh.dicht.length - 1]?.t ?? 0;
  return { ab: { ...roh, ende }, ende: ende * 1000 };
});
/** Die Zeit in ms, die der Vorgang dauert; 0, wenn es keinen gibt. */
const dauerMs = computed(() => {
  if (props.art === "ergebnis") return task.value.richtig === 0 ? 0 : TAUZIEH_DAUER * 1000;
  if (props.art === "reibung") return reib.value.ende;
  return 0;
});
function zuruecksetzen(): void {
  stoppen();
  ms.value = 0;
}
watch(
  () => props.checked,
  (ja) => {
    zuruecksetzen();
    if (!ja || !loest.value || dauerMs.value <= 0) return;
    if (ruhig) ms.value = dauerMs.value;
    else halt = startUhr(dauerMs.value, (t) => (ms.value = t));
  },
);
watch(
  () => [props.seed, props.art],
  () => {
    zuruecksetzen();
    text.value = "";
    richtung.value = undefined;
    letzte.value = undefined;
    emit("answer", undefined);
  },
);
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(stoppen);

// ---------------------------------------------------------------------------------------------------------------
// Zeichnung

const W = 320;
const KIND = { pfeil: 150, ergebnis: 150, gleichgewicht: 118, gegenkraft: 180, reibung: 128 };

// Maßstab: ein Balken über `balken` Kästchen, daneben sein Wert in N
const massstabBalken = computed(() => {
  const u = s.value.einheit;
  const b = s.value.balken;
  const x = 70;
  const teile = Array.from({ length: b - 1 }, (_, i) => `M${x + (i + 1) * u} 7 v6`).join(" ");
  return {
    d: `M${x} 4 v12 M${x} 10 h${b * u} M${x + b * u} 4 v12 ${teile}`,
    tx: x + b * u + 6,
    wert: s.value.massstab * b,
  };
});

// pfeil: die eingestellte Länge in Kästchen, höchstens 9
const eingestellt = computed(() => Math.min(Math.max(zahlWert.value ?? 0, 0), 9));
const kaestchen = Array.from({ length: 10 }, (_, i) => i);

// ergebnis, gleichgewicht: Körper mit Pfeilen links und rechts, Raster aus Kästchen, keine Zahlen an den Pfeilen
const netto = computed(() => (props.art === "ergebnis" ? (task.value.richtig as number) : 0));
const verschiebung = computed(() => {
  if (props.art !== "ergebnis") return 0;
  const t = Math.min(ms.value / 1000, TAUZIEH_DAUER);
  return weg(netto.value / s.value.masse, t) * PX_JE_M;
});
const mitte = computed(() => 160 + verschiebung.value);
const pfeile = computed(() => {
  const liste = s.value.kraefte.map((w) => ({ w, bekannt: true }));
  if (props.art === "gleichgewicht") liste.push({ w: s.value.fehlt, bekannt: false });
  let links = 0;
  let rechts = 0;
  return liste.map((p) => {
    const nachRechts = p.w > 0;
    const reihe = nachRechts ? rechts++ : links++;
    const zeigt = p.bekannt || loest.value;
    return {
      rechts: nachRechts,
      y: 40 + 18 * reihe,
      px: zeigt ? L(Math.abs(p.w)) : 26,
      gestrichelt: !p.bekannt,
      frage: !zeigt,
    };
  });
});
const rasterLinie = Array.from({ length: 7 }, (_, i) => i);

// gegenkraft: A und B berühren sich bei x = 160; A ist eine ganze Zahl Kästchen breit, damit das Raster an seiner Kante beginnt
const groesse = (m: number) => ({ w: 28 + 14 * Math.sqrt(m), h: 20 + 6 * Math.sqrt(m) });
const CX = 176;
const paar = computed(() => {
  const u = s.value.einheit;
  const a = groesse(s.value.masseA);
  const b = groesse(s.value.masseB);
  const aw = Math.ceil(a.w / u) * u;
  return { a: { w: aw, h: a.h }, b, links: CX - aw };
});
const paarRaster = computed(() => {
  const u = s.value.einheit;
  return Array.from({ length: Math.floor(320 / u) + 1 }, (_, i) => CX - Math.floor(CX / u) * u + i * u).filter(
    (x) => x >= 6 && x <= 314,
  );
});

// reibung: der Klotz gleitet, 16 Pixel je m
const klotz = computed(() => {
  const x = loest.value ? zeigeBei(reib.value.ab, ms.value).lage.x : 0;
  return { x: 150 + x * 16 };
});
const eigene = computed(() => reibungskraft(s.value.masse, s.value.boden));
const bodenMarken = Array.from({ length: 30 }, (_, i) => 8 + i * 10);

// parallelogramm: ein Rechteck aus Kästchen, die Kräfte an der Ecke (ox, oy)
const para = computed(() => {
  const t = s.value;
  const u = t.einheit;
  const spalten = Math.abs(t.rechts) / t.massstab;
  const zeilen = Math.abs(t.hoch) / t.massstab;
  const gx = (W - spalten * u) / 2;
  const gy = 34;
  const ox = t.rechts > 0 ? gx : gx + spalten * u;
  const oy = t.hoch > 0 ? gy + zeilen * u : gy;
  const dx = Math.sign(t.rechts) * spalten * u;
  const dy = -Math.sign(t.hoch) * zeilen * u;
  return {
    u,
    spalten,
    zeilen,
    gx,
    gy,
    ox,
    oy,
    dx,
    dy,
    hoehe: gy + zeilen * u + 40,
    betrag: Math.hypot(t.rechts, t.hoch),
    vx: Array.from({ length: spalten + 1 }, (_, i) => gx + i * u),
    hy: Array.from({ length: zeilen + 1 }, (_, i) => gy + i * u),
  };
});

const hoehe = computed(() => (props.art === "parallelogramm" ? para.value.hoehe : KIND[props.art]));
const eingabeName = computed(
  () =>
    ({
      gleichgewicht: "Betrag der fehlenden Kraft in N",
      gegenkraft: "Betrag der Kraft von B auf A in N",
      parallelogramm: "Betrag der Gesamtkraft in N",
      ergebnis: "Betrag der Gesamtkraft in N",
      pfeil: "Länge des Pfeils in Kästchen",
      reibung: "Länge des Reibungspfeils in Kästchen",
    })[props.art],
);
</script>

<template>
  <div class="kraefte-aufgabe">
    <p>{{ frage }}</p>
    <svg :viewBox="`0 0 ${W} ${hoehe}`" aria-hidden="true">
      <!-- Maßstab: ein Balken über ein oder mehr Kästchen -->
      <g>
        <text x="8" y="14" class="klein">Maßstab</text>
        <path :d="massstabBalken.d" class="linie" />
        <text :x="massstabBalken.tx" y="14" class="klein">= {{ zahl(massstabBalken.wert, 2) }} N</text>
      </g>

      <!-- pfeil: Kraft und Maßstab, der Pfeil wird eingestellt -->
      <g v-if="art === 'pfeil'">
        <rect x="8" y="50" width="46" height="36" class="koerper" />
        <text x="31" y="72" text-anchor="middle" class="klein">Körper</text>
        <text x="8" y="40" class="klein">Kraft F = {{ zahl(s.kraft, 2) }} N</text>
        <g v-for="i in kaestchen" :key="i">
          <line :x1="54 + i * s.einheit" y1="56" :x2="54 + i * s.einheit" y2="106" class="raster" />
          <text :x="54 + i * s.einheit" y="120" text-anchor="middle" class="klein">{{ i }}</text>
        </g>
        <line x1="54" y1="106" :x2="54 + 9 * s.einheit" y2="106" class="linie" />
        <text x="54" y="138" class="klein">Länge in Kästchen</text>
        <path :d="pfeilPfad(54, 68, eingestellt * s.einheit, 0)" class="pfeil" />
        <text v-if="zahlWert === undefined" x="62" y="72" class="klein muted halo">Noch kein Pfeil</text>
        <g v-if="loest">
          <path :d="pfeilPfad(54, 90, L(s.kraft), 0)" class="pfeil gestrichelt" />
          <text x="58" y="102" class="klein halo">Richtige Länge</text>
        </g>
      </g>

      <!-- ergebnis, gleichgewicht: ein Körper mit Kräften in einer Linie, ohne Zahlen an den Pfeilen -->
      <g v-else-if="art === 'ergebnis' || art === 'gleichgewicht'">
        <g>
          <line
            v-for="k in rasterLinie"
            :key="'r' + k"
            :x1="mitte + 20 + k * s.einheit"
            y1="28"
            :x2="mitte + 20 + k * s.einheit"
            y2="96"
            class="raster"
          />
          <line
            v-for="k in rasterLinie"
            :key="'l' + k"
            :x1="mitte - 20 - k * s.einheit"
            y1="28"
            :x2="mitte - 20 - k * s.einheit"
            y2="96"
            class="raster"
          />
        </g>
        <line x1="8" y1="96" x2="312" y2="96" class="boden" />
        <g v-if="art === 'ergebnis'">
          <path d="M160 98 l-5 8 h10 z" class="koerper" />
          <text x="160" y="118" text-anchor="middle" class="klein">Start</text>
        </g>
        <rect :x="mitte - 20" y="28" width="40" height="68" class="koerper" />
        <text v-if="art === 'gleichgewicht'" :x="mitte" y="104" text-anchor="middle" class="klein">ruht</text>
        <g v-for="(p, i) in pfeile" :key="i">
          <path
            :d="pfeilPfad(mitte + (p.rechts ? 20 : -20), p.y, (p.rechts ? 1 : -1) * p.px, 0)"
            class="pfeil"
            :class="{ gestrichelt: p.gestrichelt }"
          />
          <text
            v-if="p.frage"
            :x="mitte + (p.rechts ? 20 + p.px + 6 : -20 - p.px - 6)"
            :y="p.y + 4"
            :text-anchor="p.rechts ? 'start' : 'end'"
            class="beschriftung"
          >
            ?
          </text>
        </g>
        <g v-if="loest && art === 'ergebnis' && netto !== 0">
          <path :d="pfeilPfad(mitte, 128, L(netto), 0)" class="pfeil gestrichelt" />
          <text :x="mitte" y="145" text-anchor="middle" class="klein halo">
            Gesamtkraft {{ zahl(Math.abs(netto), 2) }} N {{ netto > 0 ? "→" : "←" }}
          </text>
        </g>
        <text v-else-if="loest && art === 'ergebnis'" :x="mitte" y="138" text-anchor="middle" class="klein">
          Gesamtkraft 0 N
        </text>
      </g>

      <!-- gegenkraft: eine Hand schiebt A, A schiebt B; die Pfeile liegen über den Körpern auf einem Raster -->
      <g v-else-if="art === 'gegenkraft'">
        <line v-for="x in paarRaster" :key="'g' + x" :x1="x" y1="40" :x2="x" y2="84" class="raster" />
        <line x1="8" y1="154" x2="312" y2="154" class="linie" />
        <rect :x="paar.links" :y="150 - paar.a.h" :width="paar.a.w" :height="paar.a.h" class="koerper" />
        <rect :x="CX" :y="150 - paar.b.h" :width="paar.b.w" :height="paar.b.h" class="koerper muster" />
        <circle :cx="paar.links + 8" cy="150" r="4" class="koerper" />
        <circle :cx="CX - 8" cy="150" r="4" class="koerper" />
        <circle :cx="CX + 8" cy="150" r="4" class="koerper" />
        <circle :cx="CX + paar.b.w - 8" cy="150" r="4" class="koerper" />
        <text :x="CX - 4" y="172" text-anchor="end" class="klein">A: {{ zahl(s.masseA) }} kg</text>
        <text :x="CX + 4" y="172" text-anchor="start" class="klein">B: {{ zahl(s.masseB) }} kg</text>
        <!-- Angriffspunkte: linke Kante von A, Berührstelle von A und B -->
        <line :x1="paar.links" y1="50" :x2="paar.links" :y2="150 - paar.a.h" class="linie duenn punktiert" />
        <line :x1="CX" y1="74" :x2="CX" :y2="150 - Math.min(paar.a.h, paar.b.h)" class="linie duenn punktiert" />
        <path :d="pfeilPfad(paar.links, 50, L(s.hand), 0)" class="pfeil" />
        <text :x="paar.links" y="34" class="klein">Hand auf A</text>
        <path :d="pfeilPfad(CX, 74, L(s.kraft), 0)" class="pfeil" />
        <text :x="CX + 4" y="102" class="klein">A auf B</text>
        <path :d="pfeilPfad(CX, 74, -(loest ? L(s.kraft) : 24), 0)" class="pfeil gestrichelt" />
        <text :x="CX - 4" y="102" text-anchor="end" class="klein">B auf A{{ loest ? "" : ": ?" }}</text>
      </g>

      <!-- reibung: ein gleitender Klotz; der Reibungspfeil erscheint nach der richtigen Antwort -->
      <g v-else-if="art === 'reibung'">
        <text x="8" y="34" class="klein">Boden: {{ task.daten["boden"] }}. Klotz: {{ zahl(s.masse) }} kg.</text>
        <line x1="8" y1="90" x2="312" y2="90" class="boden" />
        <g v-if="s.boden === 'holz'">
          <path v-for="x in bodenMarken" :key="x" :d="`M${x} 91 l4 6`" class="linie duenn" />
        </g>
        <g v-else-if="s.boden === 'gummi'">
          <circle v-for="x in bodenMarken" :key="x" :cx="x" cy="95" r="2" class="punkt" />
        </g>
        <line v-else x1="8" y1="95" x2="312" y2="95" class="linie duenn punktiert" />
        <rect :x="klotz.x - 14" y="68" width="28" height="22" class="koerper" />
        <path :d="pfeilPfad(klotz.x + 18, 79, 34, 0, 5)" class="bewegung" />
        <text :x="klotz.x + 20" y="64" class="klein muted">gleitet</text>
        <g v-if="loest">
          <path :d="pfeilPfad(klotz.x, 112, -L(eigene), 0)" class="pfeil gestrichelt" />
          <text :x="klotz.x + 6" y="116" class="klein halo">Reibung</text>
        </g>
      </g>

      <!-- parallelogramm: zwei Kräfte auf einem Raster, ohne Zahlen an den Pfeilen -->
      <g v-else>
        <line
          v-for="x in para.vx"
          :key="'x' + x"
          :x1="x"
          :y1="para.gy"
          :x2="x"
          :y2="para.gy + para.zeilen * para.u"
          class="raster"
        />
        <line
          v-for="y in para.hy"
          :key="'y' + y"
          :x1="para.gx"
          :y1="y"
          :x2="para.gx + para.spalten * para.u"
          :y2="y"
          class="raster"
        />
        <g v-if="loest">
          <path
            :d="`M${para.ox + para.dx} ${para.oy} L${para.ox + para.dx} ${para.oy + para.dy}`"
            class="pfeil gestrichelt duenn"
          />
          <path
            :d="`M${para.ox} ${para.oy + para.dy} L${para.ox + para.dx} ${para.oy + para.dy}`"
            class="pfeil gestrichelt duenn"
          />
          <path :d="pfeilPfad(para.ox, para.oy, para.dx, para.dy)" class="pfeil gestrichelt" />
          <text :x="para.ox + para.dx / 2" :y="para.oy + para.dy / 2" text-anchor="middle" class="klein halo">
            F = {{ zahl(para.betrag) }} N
          </text>
        </g>
        <path :d="pfeilPfad(para.ox, para.oy, para.dx, 0)" class="pfeil" />
        <path :d="pfeilPfad(para.ox, para.oy, 0, para.dy)" class="pfeil" />
        <circle :cx="para.ox" :cy="para.oy" r="3" class="punkt" />
        <text
          :x="para.ox + para.dx / 2"
          :y="s.hoch > 0 ? para.oy + 16 : para.oy - 6"
          text-anchor="middle"
          class="klein"
        >
          F1
        </text>
        <text
          :x="para.ox + (s.rechts > 0 ? -6 : 6)"
          :y="para.oy + para.dy / 2 + 4"
          :text-anchor="s.rechts > 0 ? 'end' : 'start'"
          class="klein"
        >
          F2
        </text>
      </g>
    </svg>
    <p class="nur-vorlesen">{{ beschreibung }}</p>

    <div v-if="task.eingabe === 'laenge'" class="zeile schritte">
      <button type="button" aria-label="Pfeil kürzer" @click="schritt(-0.5)">−</button>
      <label>
        <span>{{ eingabeName }}</span>
        <input
          type="text"
          inputmode="decimal"
          autocomplete="off"
          :value="text"
          @input="eingabe"
          @keydown.up.prevent="schritt(0.5)"
          @keydown.down.prevent="schritt(-0.5)"
        />
      </label>
      <button type="button" aria-label="Pfeil länger" @click="schritt(0.5)">+</button>
    </div>
    <div v-else class="zeile">
      <label>
        <span>{{ eingabeName }}</span>
        <input type="text" inputmode="decimal" autocomplete="off" :value="text" @input="eingabe" />
      </label>
      <fieldset v-if="task.eingabe === 'betrag'" class="wahl richtung">
        <legend>Richtung</legend>
        <label>
          <input type="radio" :name="'richtung' + uid" :checked="richtung === 'links'" @change="richte('links')" />
          <span>nach links</span>
        </label>
        <label>
          <input type="radio" :name="'richtung' + uid" :checked="richtung === 'rechts'" @change="richte('rechts')" />
          <span>nach rechts</span>
        </label>
      </fieldset>
    </div>
  </div>
</template>

<style scoped>
.kraefte-aufgabe {
  display: grid;
  gap: 0.75rem;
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
.linie {
  stroke: currentColor;
  stroke-width: 1.5;
  fill: none;
}
.linie.duenn {
  stroke-width: 1;
}
.boden {
  stroke: currentColor;
  stroke-width: 2;
}
.punktiert {
  stroke-dasharray: 3 3;
}
.raster {
  stroke: var(--page-border);
  stroke-width: 1;
}
.klein {
  font-size: 12px;
  fill: currentColor;
}
.beschriftung {
  font-size: 13px;
  font-weight: 700;
  fill: currentColor;
}
.muted {
  fill: var(--page-muted);
}
.halo {
  paint-order: stroke;
  stroke: var(--page-surface);
  stroke-width: 3px;
}
.koerper {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2;
}
.koerper.muster {
  stroke-dasharray: 5 2;
}
.punkt {
  fill: var(--page-text);
}
.pfeil {
  stroke: var(--page-accent);
  stroke-width: 3;
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.pfeil.gestrichelt {
  stroke-dasharray: 6 4;
}
.pfeil.duenn {
  stroke-width: 1.5;
}
.bewegung {
  stroke: var(--page-muted);
  stroke-width: 1.5;
  fill: none;
  stroke-dasharray: 2 3;
}
.wahl {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1rem;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  padding: 0.5rem 0.75rem;
}
.wahl label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}
.zeile {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 0.5rem;
}
.zeile > label {
  display: grid;
  flex: 1 1 8rem;
  gap: 0.25rem;
}
.zeile.schritte {
  flex-wrap: nowrap;
}
.zeile input[type="text"] {
  min-height: 2.75rem;
  width: 100%;
  max-width: 14rem;
  box-sizing: border-box;
}
.zeile button {
  min-width: 2.75rem;
  min-height: 2.75rem;
  border: 1px solid var(--page-accent);
  border-radius: 0.25rem;
  background: var(--page-accent);
  color: var(--page-on-accent);
  font-size: 1.25rem;
}
.nur-vorlesen {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.richtung {
  padding-block: 0.25rem;
}
</style>
