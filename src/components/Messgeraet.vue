<script setup lang="ts">
// Ein Messgerät zum Ablesen: Maßband, Stoppuhr, Waage (Zeiger oder Balken), Kraftmesser und Lichtschranke. Es ist nur
// eine Anzeige: was Lernende stellen, bestimmt `stellbar`. Stoppuhr und Lichtschranke laufen in echter Zeit (die Uhr
// zählt, nicht die Bilder). Die Aufgaben stehen in MessgeraetAufgabe.ts; dort steht, welche Zahlen ein Gerät zeigt.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { fest, lichtLaenge, marken, rund, skala, stuecke, zifferblatt } from "./Messen.ts";
import { zahl } from "./Mechanik.ts";

const props = defineProps<{
  /** Was das Gerät zeigt, für Bildschirmleser. Die Zahlen des Geräts stehen hier nicht; sie stehen im Bild. */
  name: string;
  /** Das Gerät. */
  art: "massband" | "stoppuhr" | "waage" | "kraftmesser" | "lichtschranke";
  /** Der Wert, den das Gerät zeigt. Maßband: Ende des Gegenstands. Stoppuhr: Zeit in s. Waage: Masse. Kraftmesser: Kraft in N. Lichtschranke: Tempo in m/s. */
  wert: number;
  /** Lernende stellen den Wert mit einem Regler (Lichtschranke: Tempo und Abstand). */
  stellbar?: boolean;
  /** Die Einheit der Skala. Standard: cm, s, kg, N, m. */
  einheit?: "cm" | "m" | "s" | "g" | "kg" | "N";
  /** Das Ende der Skala (Maßband: das Ende des gezeigten Ausschnitts). */
  bereich?: number;
  /** Maßband: Wert, an dem der Gegenstand beginnt (nicht 0; das Band zeigt dann nur einen Ausschnitt). Lichtschranke: Ort der ersten Schranke in m. */
  anfang?: number;
  /** Der Wert steht als Zeile unter dem Gerät (nicht bei der Stoppuhr: sie hat keine Ziffern). */
  zeigeWert?: boolean;
  /** Lichtschranke: Abstand der zwei Schranken in m. */
  abstand?: number;
  /** Lichtschranke: so viele Sekunden laufen die Uhren schon, bevor der Körper losfährt. */
  verzug?: number;
  /** Waage: Zeigerwaage oder Balkenwaage mit Gewichtsstücken. */
  variante?: "zeiger" | "balken";
  /** Abstand der kleinen Striche in der Einheit der Skala. */
  teilung?: number;
  /** Abstand der Zahlen an der Skala. */
  zahlen?: number;
  /** Zählt hoch, wenn das Gerät den Vorgang in Echtzeit vorführen soll (Stoppuhr, Lichtschranke), zum Beispiel nach „Prüfen“. */
  abspielen?: number;
  /** Blendet „Start“, „Stopp“ und „Los“ aus; die Aufgaben tun das und spielen selbst ab. */
  ohneKnopf?: boolean;
  /** Stoppuhr: der Minutenzähler ist verdeckt, nur das Zifferblatt ist zu sehen. */
  ohneMinuten?: boolean;
  /** Balkenwaage: Gewichtsstücke in g, die links neben dem Körper liegen. Der Körper hat dann `wert` minus diese Masse. */
  links?: number;
  /** Balkenwaage: der Name auf dem Körper links (Standard: Körper), zum Beispiel „Knete“. */
  koerper?: string;
}>();

const W = 320;
const STANDARD = { massband: "cm", stoppuhr: "s", waage: "kg", kraftmesser: "N", lichtschranke: "m" } as const;
const eh = computed(() => props.einheit ?? STANDARD[props.art]);

// stand: der gestellte Wert. lauf: die laufende Zeit in s (Stoppuhr: die Anzeige; Lichtschranke: die Zeit seit dem Start).
const stand = ref(props.wert);
const abst = ref(props.abstand ?? 6);
const lauf = ref<number | undefined>(undefined);
const laeuft = ref(false);
let uhr: ReturnType<typeof setInterval> | undefined;
let ruhig = false;
const stoppen = () => {
  if (uhr !== undefined) clearInterval(uhr);
  uhr = undefined;
  laeuft.value = false;
};
/** Die Zeit läuft in Echtzeit von `von` bis `bis` s. Sie kommt von der Uhr, nicht vom Zählen der Bilder. */
function ablaufen(von: number, bis: number, auchRuhig = false): void {
  stoppen();
  if (ruhig && !auchRuhig) {
    lauf.value = undefined;
    return;
  }
  lauf.value = von;
  laeuft.value = true;
  const start = performance.now();
  uhr = setInterval(() => {
    const t = von + (performance.now() - start) / 1000;
    lauf.value = Math.min(t, bis);
    if (t >= bis) stoppen();
  }, 16);
}
watch([stand, abst], () => {
  stoppen();
  lauf.value = undefined;
});
watch(
  () => props.wert,
  (v) => (stand.value = v),
);
watch(
  () => props.abstand,
  (v) => (abst.value = v ?? 6),
);
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(stoppen);

const stellt = computed(() => props.stellbar === true);
const mitKnopf = computed(() => props.ohneKnopf !== true);

// ---------------------------------------------------------------------------------------------------------------
// Maßband: ein Ausschnitt des Bands, der Gegenstand liegt von `anfang` bis `stand`

const bandVon = computed(() => props.anfang ?? 0);
const bandSkala = computed(() => {
  const s = skala(Math.max(1, (props.bereich ?? stand.value * 1.3) - bandVon.value));
  return { zahlen: props.zahlen ?? s.zahlen, teilung: props.teilung ?? s.teilung };
});
const bandHi = computed(
  () => props.bereich ?? Math.ceil((stand.value * 1.1) / bandSkala.value.zahlen) * bandSkala.value.zahlen,
);
const bandLo = computed(() => {
  if (bandVon.value <= 0) return 0;
  const z = bandSkala.value.zahlen;
  return rund(Math.max(0, Math.floor((bandVon.value - (bandHi.value - bandVon.value) * 0.2) / z + 1e-9) * z));
});
const bpx = (v: number) => 30 + ((v - bandLo.value) / (bandHi.value - bandLo.value)) * (W - 60);
const bandMarken = computed(() => marken(bandLo.value, bandHi.value, bandSkala.value.teilung, bandSkala.value.zahlen));
const gegenstand = computed(() => ({ a: bpx(bandVon.value), b: bpx(stand.value) }));

// ---------------------------------------------------------------------------------------------------------------
// Zeigerwaage: ein Zifferblatt mit 270 Grad

const waageBereich = computed(() => props.bereich ?? (eh.value === "g" ? 1000 : 5));
const waageSkala = computed(() => {
  const s = skala(waageBereich.value);
  return { zahlen: props.zahlen ?? s.zahlen, teilung: props.teilung ?? s.teilung };
});
const zeigerWinkel = (v: number) => -135 + (270 * Math.min(Math.max(v, 0), waageBereich.value)) / waageBereich.value;
const waageStriche = computed(() =>
  zifferblatt(160, 112, 88, 0, waageBereich.value, waageSkala.value.teilung, waageSkala.value.zahlen, zeigerWinkel),
);
const zeigerEnde = (winkel: number, laenge: number, cy = 112) => {
  const a = (winkel * Math.PI) / 180;
  return {
    x: Math.round((160 + laenge * Math.sin(a)) * 100) / 100,
    y: Math.round((cy - laenge * Math.cos(a)) * 100) / 100,
  };
};
const waageZeiger = computed(() => zeigerEnde(zeigerWinkel(stand.value), 84));

// ---------------------------------------------------------------------------------------------------------------
// Balkenwaage: Gewichtsstücke rechts, der Körper links; der Balken ist im Gleichgewicht

const gramm = computed(() => (eh.value === "kg" ? stand.value * 1000 : stand.value));
const stuckListe = computed(() =>
  stuecke(gramm.value).map((g, i) => ({ g, x: 227 + (i % 3) * 33, y: 89 - Math.floor(i / 3) * 17 })),
);
// links neben dem Körper: Gewichtsstücke übereinander
const linksListe = computed(() => stuecke(props.links ?? 0).map((g, i) => ({ g, x: 82, y: 89 - i * 17 })));

// ---------------------------------------------------------------------------------------------------------------
// Kraftmesser: liegende Feder, der Zeiger wandert nach rechts

const kraftBereich = computed(() => props.bereich ?? 10);
const kraftSkala = computed(() => {
  const s = skala(kraftBereich.value);
  return { zahlen: props.zahlen ?? s.zahlen, teilung: props.teilung ?? s.teilung };
});
const KX0 = 44;
const KX1 = 262;
const kpx = (f: number) => KX0 + (Math.min(Math.max(f, 0), kraftBereich.value) / kraftBereich.value) * (KX1 - KX0);
const kraftMarken = computed(() => marken(0, kraftBereich.value, kraftSkala.value.teilung, kraftSkala.value.zahlen));
const feder = computed(() => {
  // 12 Windungen, die bei mehr Kraft weiter auseinander liegen
  const ende = kpx(stand.value);
  const punkte = ["24,38"];
  for (let i = 0; i < 12; i++) {
    const x = 24 + ((ende - 24) * (i + 0.5)) / 12;
    punkte.push(`${Math.round(x * 100) / 100},${i % 2 === 0 ? 26 : 50}`);
  }
  punkte.push(`${ende},38`);
  return punkte.join(" ");
});

// ---------------------------------------------------------------------------------------------------------------
// Stoppuhr ohne Ziffern: 60 Sekunden rund, die vollen Minuten zeigt der Minutenzähler

const zeitJetzt = computed(() => lauf.value ?? stand.value);
const uhrStriche = zifferblatt(160, 100, 84, 0, 59.999, 1, 5, (s) => (s / 60) * 360);
const uhrWinkel = computed(() => ((zeitJetzt.value % 60) / 60) * 360);
const uhrZeiger = computed(() => zeigerEnde(uhrWinkel.value, 80, 100));
const uhrZeigerHub = computed(() => zeigerEnde(uhrWinkel.value + 180, 14, 100));
// Minutenzähler: springt jede volle Minute weiter, höchstens bis 10
const minutenStand = computed(() => Math.min(10, Math.floor(zeitJetzt.value / 60)));
function start(): void {
  ablaufen(zeitJetzt.value, Math.max(props.bereich ?? 300, 10), true);
}
function stopp(): void {
  const jetzt = zeitJetzt.value;
  stoppen();
  stand.value = jetzt;
  lauf.value = undefined;
}
function nullen(): void {
  stoppen();
  stand.value = 0;
  lauf.value = undefined;
}

// ---------------------------------------------------------------------------------------------------------------
// Lichtschranke: der Körper fährt in Echtzeit durch zwei Schranken

const licht = computed(() => {
  const v = stand.value;
  const x1 = props.anfang ?? 2;
  const x2 = x1 + abst.value;
  const L = lichtLaenge(x1, abst.value);
  const k = (W - 22 - 14) / L;
  const t0 = props.verzug ?? 0;
  return { v, x1, x2, L, k, t0, t1: t0 + x1 / v, t2: t0 + x2 / v, dauer: t0 + L / v };
});
const lpx = (x: number) => 22 + x * licht.value.k;
const ort = computed(() =>
  lauf.value === undefined ? 0 : Math.min(licht.value.v * Math.max(0, lauf.value - licht.value.t0), licht.value.L),
);
const gesehen1 = computed(() => lauf.value === undefined || lauf.value >= licht.value.t1);
const gesehen2 = computed(() => lauf.value === undefined || lauf.value >= licht.value.t2);
const lichtMarken = computed(() => marken(0, licht.value.L, 1, licht.value.k >= 22 ? 1 : 2));
// Die Uhren der Schranken: je eine Zeitskala mit Zeiger, Striche alle 0,1 s, Zahlen jede Sekunde
const uhrEnde = computed(() => Math.max(2, Math.ceil(licht.value.dauer)));
const tpx = (t: number) => 22 + (Math.min(Math.max(t, 0), uhrEnde.value) / uhrEnde.value) * (W - 44);
const uhrMarken = computed(() =>
  marken(0, uhrEnde.value, 0.1, 1).map((m) => ({ ...m, halb: Math.abs(m.wert * 2 - Math.round(m.wert * 2)) < 1e-6 })),
);
const uhren = computed(() => [
  { t: licht.value.t1, da: gesehen1.value },
  { t: licht.value.t2, da: gesehen2.value },
]);
function los(): void {
  ablaufen(0, licht.value.dauer);
}
watch(
  () => props.abspielen,
  () => {
    // die Stoppuhr zeigt nur ihren Stand; ein Vorgang läuft nur bei der Lichtschranke
    if (props.art === "lichtschranke") los();
  },
);

// ---------------------------------------------------------------------------------------------------------------
// Regler und Text unter dem Gerät

const regler = computed(() => {
  switch (props.art) {
    case "massband":
      return {
        min: bandVon.value + bandSkala.value.teilung * 2,
        max: bandHi.value,
        step: bandSkala.value.teilung,
        text: "Ende des Gegenstands",
      };
    case "stoppuhr":
      return { min: 0, max: Math.max(props.bereich ?? 300, 10), step: 0.1, text: "Zeit" };
    case "waage":
      return props.variante === "balken"
        ? {
            min: (props.links ?? 0) + (eh.value === "kg" ? 0.01 : 10),
            max: props.bereich ?? (eh.value === "kg" ? 2 : 2000),
            step: eh.value === "kg" ? 0.01 : 10,
            text: "Masse rechts",
          }
        : { min: 0, max: waageBereich.value, step: waageSkala.value.teilung, text: "Masse" };
    case "kraftmesser":
      return { min: 0, max: kraftBereich.value, step: kraftSkala.value.teilung, text: "Kraft" };
    default:
      return { min: 1, max: 8, step: 0.5, text: "Tempo" };
  }
});
const einheitText = computed(() => (props.art === "lichtschranke" ? "m/s" : props.art === "stoppuhr" ? "s" : eh.value));
const wertZeile = computed(() => {
  switch (props.art) {
    case "massband":
      return `Der Gegenstand reicht von ${zahl(bandVon.value, 3)} ${eh.value} bis ${zahl(stand.value, 3)} ${eh.value}.`;
    case "waage":
      return props.variante === "balken"
        ? `Gewichtsstücke rechts: ${stuckListe.value.length > 0 ? stuckListe.value.map((s) => s.g).join(" g + ") : "0"} g = ${zahl(gramm.value, 3)} g.`
        : `Die Waage zeigt ${zahl(stand.value, 3)} ${eh.value}.`;
    case "kraftmesser":
      return `Der Kraftmesser zeigt ${zahl(stand.value, 3)} N.`;
    case "lichtschranke":
      return `Zeitunterschied ${fest(licht.value.t2 - licht.value.t1, 2)} s bei ${zahl(abst.value)} m Abstand: Tempo ${zahl(stand.value, 3)} m/s.`;
    default:
      return `Die Stoppuhr zeigt ${zahl(zeitJetzt.value, 1)} s.`;
  }
});
const zeigeZeile = computed(() => props.zeigeWert === true && props.art !== "stoppuhr");
</script>

<template>
  <div class="geraet">
    <!-- Maßband -->
    <svg v-if="art === 'massband'" :viewBox="`0 0 ${W} 118`" role="img" :aria-label="name">
      <rect :x="gegenstand.a" y="14" :width="Math.max(gegenstand.b - gegenstand.a, 1)" height="30" class="gegenstand" />
      <text
        v-if="gegenstand.b - gegenstand.a >= 80"
        :x="(gegenstand.a + gegenstand.b) / 2"
        y="33"
        text-anchor="middle"
        class="klein"
      >
        Gegenstand
      </text>
      <line :x1="gegenstand.a" y1="44" :x2="gegenstand.a" y2="64" class="fuehrung" />
      <line :x1="gegenstand.b" y1="44" :x2="gegenstand.b" y2="64" class="fuehrung" />
      <rect x="18" y="64" :width="W - 36" height="38" class="band" />
      <g v-if="bandLo > 0">
        <polyline points="18,64 13,70 18,76 13,82 18,88 13,94 18,100" class="riss" />
        <polyline
          :points="`${W - 18},64 ${W - 13},70 ${W - 18},76 ${W - 13},82 ${W - 18},88 ${W - 13},94 ${W - 18},100`"
          class="riss"
        />
      </g>
      <g v-for="m in bandMarken" :key="m.wert">
        <line :x1="bpx(m.wert)" y1="64" :x2="bpx(m.wert)" :y2="m.grob ? 82 : 73" class="strich" />
        <text v-if="m.grob" :x="bpx(m.wert)" y="96" text-anchor="middle" class="klein">{{ zahl(m.wert, 2) }}</text>
      </g>
      <text :x="W - 18" y="114" text-anchor="end" class="klein">{{ eh }}</text>
    </svg>

    <!-- Zeigerwaage -->
    <svg v-else-if="art === 'waage' && variante !== 'balken'" :viewBox="`0 0 ${W} 222`" role="img" :aria-label="name">
      <circle cx="160" cy="112" r="96" class="platte" />
      <!-- der Zeiger liegt unter den Zahlen, damit er keine Zahl verdeckt -->
      <line x1="160" y1="112" :x2="waageZeiger.x" :y2="waageZeiger.y" class="zeiger" />
      <g v-for="s in waageStriche" :key="s.wert">
        <line :x1="s.x1" :y1="s.y1" :x2="s.x2" :y2="s.y2" class="strich" />
        <text v-if="s.grob" :x="s.tx" :y="s.ty" text-anchor="middle" class="klein">{{ s.text }}</text>
      </g>
      <text x="160" y="160" text-anchor="middle" class="klein">{{ eh }}</text>
      <circle cx="160" cy="112" r="5" class="nabe" />
      <rect x="90" y="208" width="140" height="10" rx="3" class="platte" />
    </svg>

    <!-- Balkenwaage -->
    <svg v-else-if="art === 'waage'" :viewBox="`0 0 ${W} 190`" role="img" :aria-label="name">
      <line x1="160" y1="170" x2="160" y2="30" class="strich dick" />
      <line x1="120" y1="172" x2="200" y2="172" class="boden" />
      <path d="M150 32 L160 20 L170 32 z" class="nabe" />
      <line x1="60" y1="28" x2="260" y2="28" class="boden" />
      <!-- Schalen mit Aufhängung -->
      <g v-for="s in [60, 260]" :key="s">
        <polyline :points="`${s - 46},106 ${s - 46},46 ${s},28 ${s + 46},46 ${s + 46},106`" class="strich" />
        <rect :x="s - 50" y="106" width="100" height="6" class="platte" />
      </g>
      <!-- links der Körper, daneben vielleicht Gewichtsstücke -->
      <rect :x="linksListe.length > 0 ? 16 : 38" y="68" width="44" height="38" class="gegenstand" />
      <text :x="linksListe.length > 0 ? 38 : 60" y="92" text-anchor="middle" class="klein">
        {{ koerper ?? "Körper" }}
      </text>
      <g v-for="(s, i) in linksListe" :key="'l' + i">
        <rect :x="s.x - (s.g >= 1000 ? 16 : 14)" :y="s.y" :width="s.g >= 1000 ? 32 : 28" height="16" class="stueck" />
        <text :x="s.x" :y="s.y + 12" text-anchor="middle" class="klein">{{ s.g }}</text>
      </g>
      <!-- rechts die Gewichtsstücke -->
      <g v-for="(s, i) in stuckListe" :key="i">
        <rect :x="s.x - (s.g >= 1000 ? 16 : 14)" :y="s.y" :width="s.g >= 1000 ? 32 : 28" height="16" class="stueck" />
        <text :x="s.x" :y="s.y + 12" text-anchor="middle" class="klein">{{ s.g }}</text>
      </g>
      <text x="260" y="128" text-anchor="middle" class="klein">Gewichtsstücke in g</text>
    </svg>

    <!-- Kraftmesser -->
    <svg v-else-if="art === 'kraftmesser'" :viewBox="`0 0 ${W} 100`" role="img" :aria-label="name">
      <circle cx="12" cy="38" r="6" class="ring" />
      <rect x="18" y="16" width="250" height="44" rx="3" class="platte" />
      <polyline :points="feder" class="feder" />
      <line :x1="kpx(stand)" y1="38" x2="296" y2="38" class="strich dick" />
      <circle cx="304" cy="38" r="6" class="ring" />
      <line :x1="kpx(stand)" y1="12" :x2="kpx(stand)" y2="72" class="zeiger" />
      <path :d="`M${kpx(stand) - 5} 8 h10 l-5 7 z`" class="nabe" />
      <line :x1="KX0" y1="60" :x2="KX1" y2="60" class="strich" />
      <g v-for="m in kraftMarken" :key="m.wert">
        <line :x1="kpx(m.wert)" y1="60" :x2="kpx(m.wert)" :y2="m.grob ? 74 : 67" class="strich" />
        <text v-if="m.grob" :x="kpx(m.wert)" y="90" text-anchor="middle" class="klein">{{ zahl(m.wert, 2) }}</text>
      </g>
      <text :x="KX1 + 14" y="90" class="klein">N</text>
    </svg>

    <!-- Stoppuhr -->
    <svg v-else-if="art === 'stoppuhr'" :viewBox="`0 0 ${W} 256`" role="img" :aria-label="name">
      <rect x="148" y="0" width="24" height="9" class="platte" />
      <circle cx="160" cy="100" r="96" class="platte" />
      <line :x1="uhrZeigerHub.x" :y1="uhrZeigerHub.y" :x2="uhrZeiger.x" :y2="uhrZeiger.y" class="zeiger" />
      <g v-for="s in uhrStriche" :key="s.wert">
        <line :x1="s.x1" :y1="s.y1" :x2="s.x2" :y2="s.y2" class="strich" />
        <text v-if="s.grob" :x="s.tx" :y="s.ty" text-anchor="middle" class="klein">{{ s.text }}</text>
      </g>
      <text x="160" y="140" text-anchor="middle" class="klein">s</text>
      <!-- Minutenzähler: springt jede volle Minute einen Strich weiter (0 bis 10 min) -->
      <g v-if="!ohneMinuten">
        <line x1="40" y1="226" x2="280" y2="226" class="strich" />
        <g v-for="m in 11" :key="m">
          <line :x1="40 + (m - 1) * 24" :y1="226" :x2="40 + (m - 1) * 24" :y2="234" class="strich" />
          <text :x="40 + (m - 1) * 24" y="250" text-anchor="middle" class="klein">
            {{ m - 1 }}
          </text>
        </g>
        <path :d="`M${40 + minutenStand * 24} 227 l-6 -11 h12 z`" class="zeiger" />
        <text x="160" y="214" text-anchor="middle" class="klein">Minutenzähler in min</text>
      </g>
      <circle cx="160" cy="100" r="5" class="nabe" />
    </svg>

    <!-- Lichtschranke: oben die Uhren der beiden Schranken als Zeitskalen, unten die Bahn -->
    <svg v-else :viewBox="`0 0 ${W} 268`" role="img" :aria-label="name">
      <g v-for="(u, i) in uhren" :key="'u' + i" :transform="`translate(0 ${i * 54})`">
        <text x="10" y="11" class="klein">Uhr {{ i + 1 }} (Schranke {{ i + 1 }}), Zeit in s</text>
        <line x1="22" y1="26" :x2="W - 22" y2="26" class="strich" />
        <g v-for="m in uhrMarken" :key="m.wert">
          <line :x1="tpx(m.wert)" y1="26" :x2="tpx(m.wert)" :y2="m.grob ? 36 : m.halb ? 33 : 30" class="strich" />
          <text v-if="m.grob" :x="tpx(m.wert)" y="47" text-anchor="middle" class="klein">{{ m.wert }}</text>
        </g>
        <path v-if="u.da" :d="`M${tpx(u.t)} 26 l-5 -9 h10 z`" class="zeiger" />
      </g>
      <g transform="translate(0 108)">
        <line x1="10" y1="118" :x2="W - 10" y2="118" class="boden" />
        <g v-for="m in lichtMarken" :key="m.wert">
          <line :x1="lpx(m.wert)" y1="118" :x2="lpx(m.wert)" :y2="m.grob ? 126 : 122" class="strich" />
          <text v-if="m.grob" :x="lpx(m.wert)" y="139" text-anchor="middle" class="klein">{{ m.wert }}</text>
        </g>
        <text :x="W - 12" y="157" text-anchor="end" class="klein">m</text>
        <!-- Schranke 1 und 2: Mast mit Nummer und Strahl auf den Betrachter zu -->
        <g v-for="(x, i) in [licht.x1, licht.x2]" :key="i">
          <line :x1="lpx(x)" y1="70" :x2="lpx(x)" y2="118" class="strich dick" />
          <text :x="lpx(x)" y="64" text-anchor="middle" class="klein">{{ i + 1 }}</text>
          <circle :cx="lpx(x)" cy="104" r="5" class="ring" />
          <circle :cx="lpx(x)" cy="104" r="1.5" class="nabe" />
        </g>
        <!-- der Körper -->
        <g>
          <rect :x="lpx(ort) - 14" y="100" width="28" height="9" rx="2" class="koerper" />
          <circle :cx="lpx(ort) - 8" cy="113" r="4" class="koerper" />
          <circle :cx="lpx(ort) + 8" cy="113" r="4" class="koerper" />
        </g>
      </g>
    </svg>

    <div v-if="stellt || (mitKnopf && (art === 'stoppuhr' || art === 'lichtschranke'))" class="regler">
      <label v-if="stellt">
        <span
          >{{ regler.text }}: <b>{{ art === "stoppuhr" ? zahl(zeitJetzt, 1) : zahl(stand, 3) }}</b>
          {{ einheitText }}</span
        >
        <input
          v-model.number="stand"
          type="range"
          :min="regler.min"
          :max="regler.max"
          :step="regler.step"
          :disabled="laeuft"
        />
      </label>
      <label v-if="stellt && art === 'lichtschranke'">
        <span
          >Abstand der Schranken: <b>{{ zahl(abst) }}</b> m</span
        >
        <input v-model.number="abst" type="range" min="2" max="12" step="1" />
      </label>
    </div>
    <div v-if="mitKnopf && (art === 'stoppuhr' || art === 'lichtschranke')" class="aktionen">
      <template v-if="art === 'stoppuhr'">
        <button v-if="!laeuft" type="button" @click="start">Start</button>
        <button v-else type="button" @click="stopp">Stopp</button>
        <button type="button" class="zweit" :disabled="laeuft" @click="nullen">Auf 0 stellen</button>
      </template>
      <button v-else type="button" @click="los">
        {{ laeuft ? "Neu starten" : lauf === undefined ? "Los" : "Noch einmal ablaufen" }}
      </button>
    </div>
    <p v-if="zeigeZeile" class="wert" aria-live="polite">{{ wertZeile }}</p>
  </div>
</template>

<style scoped>
.geraet {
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
.boden {
  stroke: currentColor;
  stroke-width: 2;
}
.strich {
  stroke: currentColor;
  stroke-width: 1;
  fill: none;
}
.strich.dick {
  stroke-width: 3;
}
.fuehrung {
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 3 3;
}
.klein {
  font-size: 12px;
  fill: currentColor;
}
.platte {
  fill: var(--page-background);
  stroke: currentColor;
  stroke-width: 2;
}
.band {
  fill: var(--page-background);
  stroke: currentColor;
  stroke-width: 2;
}
.riss {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}
.gegenstand {
  fill: var(--page-background);
  stroke: currentColor;
  stroke-width: 3;
  stroke-dasharray: 8 3;
}
.stueck {
  fill: var(--page-background);
  stroke: currentColor;
  stroke-width: 1.5;
}
.zeiger {
  stroke: var(--page-accent);
  stroke-width: 3;
  stroke-linecap: round;
}
.nabe {
  fill: var(--page-accent);
  stroke: currentColor;
  stroke-width: 1;
}
.feder {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
}
.ring {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}
.koerper {
  fill: var(--page-surface);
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
.regler input {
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
.aktionen button.zweit {
  background: var(--page-surface);
  color: var(--page-text);
}
.aktionen button:disabled {
  opacity: 0.5;
}
.wert {
  margin: 0;
}
</style>
