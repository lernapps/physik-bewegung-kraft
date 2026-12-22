<script setup lang="ts">
// Der Kräfteplan: ein Körper mit Kraftpfeilen. Länge = Betrag nach Maßstab (Pixel je N fest, mit sichtbarem
// Maßstabsbalken), Richtung = Wirkrichtung, Fuß des Pfeils = Angriffspunkt. Nur Anzeige: was Lernende stellen, steht in
// `stellbar`. Tauziehen und Reibung laufen nach „Los“ in Echtzeit. Die Rechnung steht in Kraefte.ts und Mechanik.ts.
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { BODENNAME, ORTSFAKTOR, ORTSNAME, REIBUNGSZAHL, ablauf, szene, zahl, zeigeBei } from "./Mechanik.ts";
import type { Boden, Ort } from "./Mechanik.ts";
import {
  EINHEIT,
  TAUZIEH_DAUER,
  bodenKraefte,
  dehnung,
  federPfad,
  laenge,
  newton,
  pfeilPfad,
  startUhr,
  summe,
  tauziehen,
  weg,
} from "./Kraefte.ts";

const props = defineProps<{
  /** Was die Zeichnung zeigt, für Bildschirmleser: zum Beispiel „Zwei Mannschaften ziehen an einem Seil“. */
  name: string;
  /** Welche Anordnung gezeichnet wird. */
  art: "tauziehen" | "pfeilpaar" | "gewicht" | "feder" | "parallelogramm" | "reibung";
  /** Kraft von A (tauziehen: nach links), die Kraft F (pfeilpaar, feder) oder die erste Kraft (parallelogramm) in N. */
  kraftA?: number;
  /** Kraft von B (tauziehen: nach rechts) oder die zweite Kraft (parallelogramm) in N. */
  kraftB?: number;
  /** Masse in kg: Körper A (pfeilpaar), der Körper (gewicht, reibung) oder alle zusammen (tauziehen). */
  masse?: number;
  /** Masse von Körper B in kg (pfeilpaar). */
  masseB?: number;
  ort?: "erde" | "mond" | "mars";
  boden?: "ohne" | "eis" | "holz" | "gummi";
  /** Winkel zwischen den zwei Kräften in Grad (parallelogramm). */
  winkel?: number;
  /** Zugkraft in N nach rechts (reibung). */
  zug?: number;
  /** Wie viel N eine Maßstabs-Einheit (ein Kästchen) sind. */
  massstab?: number;
  /** Was Lernende ändern dürfen. */
  stellbar?: ("kraftA" | "kraftB" | "masse" | "masseB" | "ort" | "boden" | "winkel" | "zug")[];
  /** Was sichtbar ist: Zahlen an den Pfeilen (werte), die Gesamtkraft (ergebnis), Lauf mit Lineal und „Los“
   * (bewegung), Raster aus Kästchen (raster), der Maßstab oben links (massstab), Skala und Dehnung der Feder (dehnung). */
  zeigen?: ("ergebnis" | "werte" | "bewegung" | "raster" | "massstab" | "dehnung")[];
  /** Zählt hoch, wenn der Vorgang in Echtzeit ablaufen soll, zum Beispiel nach „Prüfen“. */
  abspielen?: number;
}>();

const st = (k: string) => (props.stellbar ?? []).some((s) => s === k);
const zg = (k: string) => (props.zeigen ?? ["werte"]).some((s) => s === k);

const STANDARD_A = { tauziehen: 300, pfeilpaar: 30, gewicht: 0, feder: 6, parallelogramm: 30, reibung: 0 };
const STANDARD_B = { tauziehen: 300, pfeilpaar: 0, gewicht: 0, feder: 0, parallelogramm: 40, reibung: 0 };
const STANDARD_MASSE = { tauziehen: 400, pfeilpaar: 2, gewicht: 5, feder: 1, parallelogramm: 1, reibung: 4 };
const STANDARD_MASSSTAB = { tauziehen: 100, pfeilpaar: 20, gewicht: 20, feder: 2, parallelogramm: 10, reibung: 20 };

const kraftA = ref(props.kraftA ?? STANDARD_A[props.art]);
const kraftB = ref(props.kraftB ?? STANDARD_B[props.art]);
const masse = ref(props.masse ?? STANDARD_MASSE[props.art]);
const masseB = ref(props.masseB ?? 6);
const ort = ref<Ort>(props.ort ?? "erde");
const boden = ref<Boden>(props.boden ?? "holz");
const winkel = ref(props.winkel ?? 90);
const zug = ref(props.zug ?? 0);

const massstab = computed(() => props.massstab ?? STANDARD_MASSSTAB[props.art]);
// ein Kästchen ist beim Parallelogramm etwas kleiner, damit auch die Summe auf den Bildschirm passt
const einheit = computed(() => (props.art === "parallelogramm" ? 16 : EINHEIT));
const L = (kraft: number) => laenge(kraft, massstab.value, einheit.value);

// ---------------------------------------------------------------------------------------------------------------
// Echtzeit: `ms` ist die Zeit seit „Los“ nach der Uhr, nicht nach gezählten Bildern.

const W = 320;
const HOEHE = { tauziehen: 160, pfeilpaar: 150, gewicht: 232, feder: 132, parallelogramm: 190, reibung: 226 };
const ms = ref(0);
const laeuft = ref(false);
let halt: (() => void) | undefined;
let ruhig = false;
const stoppen = () => {
  halt?.();
  halt = undefined;
  laeuft.value = false;
};
const neuStart = () => {
  stoppen();
  ms.value = 0;
};
watch([kraftA, kraftB, masse, masseB, ort, boden, winkel, zug], neuStart);

/** Die Zeit in ms, die der Vorgang dauert. */
const dauerMs = computed(() => {
  if (props.art === "tauziehen") return TAUZIEH_DAUER * 1000;
  if (props.art === "reibung") return reibung.value.endeMs;
  return 0;
});
function los(): void {
  stoppen();
  if (ruhig) {
    ms.value = dauerMs.value;
    return;
  }
  laeuft.value = true;
  halt = startUhr(dauerMs.value, (t) => {
    ms.value = t;
    if (t >= dauerMs.value) laeuft.value = false;
  });
}
watch(
  () => props.abspielen,
  () => los(),
);
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(stoppen);

const sekunden = computed(() => ms.value / 1000);

// ---------------------------------------------------------------------------------------------------------------
// Tauziehen: Seilmitte bei x = 160, 8 Pixel je m

const PX_JE_M = 8;
const tz = computed(() => {
  const { ergebnis, a } = tauziehen(kraftA.value, kraftB.value, masse.value);
  const t = Math.min(sekunden.value, TAUZIEH_DAUER);
  const s = weg(a, t);
  return { ergebnis, a, t, s, mitte: 160 + s * PX_JE_M };
});
const mannschaft = (x0: number) => [0, 18, 36].map((d) => x0 + d);
const ziehfiguren = computed(() => [
  ...mannschaft(44).map((x) => ({ x: x + tz.value.s * PX_JE_M, seite: 1 })),
  ...mannschaft(240).map((x) => ({ x: x + tz.value.s * PX_JE_M, seite: -1 })),
]);
const ruler = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

// ---------------------------------------------------------------------------------------------------------------
// Pfeilpaar: zwei Körper berühren sich bei x = 160

const koerperGroesse = (m: number) => ({ w: 28 + 14 * Math.sqrt(m), h: 20 + 6 * Math.sqrt(m) });
const paar = computed(() => {
  const a = koerperGroesse(masse.value);
  const b = koerperGroesse(masseB.value);
  return { a, b, y: 114 - Math.min(a.h, b.h) / 2 };
});

// ---------------------------------------------------------------------------------------------------------------
// Gewicht: Kraftmesser an einem Haken

const gewicht = computed(() => {
  const g = masse.value * ORTSFAKTOR[ort.value];
  // Kraftmesser mit Skala: die Feder wird je Newton 0,8 Pixel länger (bis 100 N), unbelastet ist sie 36 Pixel lang
  const feder = 36 + Math.min(g, 100) * 0.8;
  const koerperY = 26 + feder + 8;
  return { g, feder, koerperY, mitteY: koerperY + 17, pfeil: L(g) };
});

// ---------------------------------------------------------------------------------------------------------------
// Feder: Dehnung proportional zur Kraft, 12 Pixel je cm

const feder = computed(() => {
  const d = dehnung(kraftA.value);
  const x0 = 94;
  return { d, x0, ende: x0 + d * 12 };
});

// ---------------------------------------------------------------------------------------------------------------
// Parallelogramm: Ursprung bei (96, 150), y nach oben

const O = { x: 112, y: 150 };
/** Abstand eines Punktes von der Strecke O → O + v. */
function abstand(px: number, py: number, v: { x: number; y: number }): number {
  const l2 = v.x * v.x + v.y * v.y || 1;
  const t = Math.max(0, Math.min(1, (px * v.x + py * v.y) / l2));
  return Math.hypot(px - t * v.x, py - t * v.y);
}
/** Die Beschriftung von F: hinter der Spitze oder seitlich daneben, wo sie F1 und F2 am wenigsten nahe kommt. */
function beschriftungF(e: { x: number; y: number }, p2: { x: number; y: number }, le: number) {
  const ux = e.x / le;
  const uy = e.y / le;
  const p1 = { x: para1.value, y: 0 };
  const kandidaten = [
    { x: e.x + ux * 12, y: e.y + uy * 12 },
    { x: e.x + ux * 10 - uy * 10, y: e.y + uy * 10 + ux * 10 },
    { x: e.x + ux * 10 + uy * 10, y: e.y + uy * 10 - ux * 10 },
    { x: e.x - uy * 14, y: e.y + ux * 14 },
    { x: e.x + uy * 14, y: e.y - ux * 14 },
  ];
  let best = kandidaten[0] as { x: number; y: number };
  let weit = -1;
  for (const k of kandidaten) {
    const seite1 = abstand(k.x - p1.x, k.y - p1.y, { x: e.x - p1.x, y: e.y - p1.y });
    const seite2 = abstand(k.x - p2.x, k.y - p2.y, { x: e.x - p2.x, y: e.y - p2.y });
    const d = Math.min(abstand(k.x, k.y, p1), abstand(k.x, k.y, p2), abstand(k.x, k.y, e), seite1, seite2);
    if (d > weit) {
      weit = d;
      best = k;
    }
  }
  return { x: O.x + best.x, y: O.y + best.y + 4, anker: "middle" };
}
const para1 = computed(() => (kraftA.value * einheit.value) / massstab.value);
const para = computed(() => {
  const u = einheit.value / massstab.value;
  const w = (winkel.value * Math.PI) / 180;
  const s = summe(kraftA.value, kraftB.value, winkel.value);
  // liegen F1 und F2 auf einer Linie, werden die Pfeile untereinander gezeichnet: F2 darüber, F darunter
  const flach = winkel.value % 180 === 0;
  const p1 = { x: kraftA.value * u, y: 0 };
  const p2 = { x: kraftB.value * Math.cos(w) * u, y: -kraftB.value * Math.sin(w) * u };
  const e = { x: s.x * u, y: -s.y * u };
  const o2 = flach ? -22 : 0;
  const oe = flach ? 22 : 0;
  // Beschriftungen: F1 unter der Mitte von F1, F2 außen neben der Mitte von F2, F hinter der Spitze von F
  const n = { x: -Math.sin(w), y: -Math.cos(w) };
  const le = Math.hypot(e.x, e.y) || 1;
  return {
    s,
    flach,
    p1,
    p2,
    e,
    o2,
    oe,
    l1: { x: O.x + p1.x / 2, y: flach ? O.y - 6 : O.y + 16, anker: "middle" },
    l2: flach
      ? { x: O.x + p2.x / 2, y: O.y + o2 - 6, anker: "middle" }
      : {
          x: O.x + p2.x / 2 + n.x * 10,
          y: O.y + p2.y / 2 + n.y * 12 + 4,
          anker: n.x < -0.35 ? "end" : "middle",
        },
    le: flach ? { x: O.x + e.x / 2, y: O.y + oe - 6, anker: "middle" } : beschriftungF(e, p2, le),
  };
});
const bogen = computed(() => {
  const w = (winkel.value * Math.PI) / 180;
  const r = 18;
  return `M${O.x + r} ${O.y} A${r} ${r} 0 0 0 ${O.x + r * Math.cos(w)} ${O.y - r * Math.sin(w)}`;
});
const rasterX = Array.from({ length: 21 }, (_, i) => i - 7);
const rasterY = Array.from({ length: 11 }, (_, i) => i - 2);

// ---------------------------------------------------------------------------------------------------------------
// Reibung: ein Klotz auf einer Bahn von 16 m, 9 Pixel je m

const BAHN = 16;
const reibung = computed(() => {
  const k = bodenKraefte(masse.value, boden.value);
  const mu = REIBUNGSZAHL[boden.value];
  const steht = zug.value <= k.reibung;
  const ab = ablauf(szene({ masse: masse.value, zug: zug.value, mu, takt: 1, dauer: 4 }));
  const am = ab.dicht.find((p) => p.x >= BAHN);
  const ende = steht ? 0 : (am ? am.t : ab.ende) * 1000;
  const lage = Math.min(zeigeBei(ab, Math.min(ms.value, ende)).lage.x, BAHN);
  // steht der Klotz, hält die Reibung genau dagegen
  const reib = steht ? zug.value : k.reibung;
  return { ...k, steht, ab, endeMs: ende, lage, reib, x: 100 + lage * 9, t: Math.min(ms.value, ende) / 1000 };
});
const bodenMarken = Array.from({ length: 30 }, (_, i) => 8 + i * 10);
const bahnMarken = [0, 4, 8, 12, 16];

// ---------------------------------------------------------------------------------------------------------------
// Texte

const beschreibung = computed(() => `${props.name}. ${text.value}`);
const text = computed(() => {
  switch (props.art) {
    case "tauziehen": {
      const e = tz.value.ergebnis;
      const wer =
        e === 0
          ? "Die Kräfte heben sich auf, das Seil bleibt in Ruhe"
          : `Gesamtkraft ${newton(Math.abs(e))} nach ${e > 0 ? "rechts" : "links"}`;
      return `Mannschaft A zieht mit ${newton(kraftA.value)} nach links, Mannschaft B mit ${newton(kraftB.value)} nach rechts. ${wer}.`;
    }
    case "pfeilpaar":
      return `A drückt B mit ${newton(kraftA.value)}. B drückt A mit ${newton(kraftA.value)} zurück. Die zwei Pfeile sind gleich lang, zeigen entgegengesetzt und greifen an verschiedenen Körpern an.`;
    case "gewicht":
      return `Masse ${zahl(masse.value)} kg auf ${ORTSNAME[ort.value]}: Gewichtskraft ${newton(gewicht.value.g)} nach unten.`;
    case "feder":
      return `Bei ${newton(kraftA.value)} dehnt sich die Feder um ${zahl(feder.value.d)} cm. Das sind 2 N je cm.`;
    case "parallelogramm": {
      const s = para.value.s;
      return `Zwei Kräfte, ${newton(kraftA.value)} und ${newton(kraftB.value)}, mit ${zahl(winkel.value, 0)}° dazwischen. Gesamtkraft ${newton(s.betrag)}.`;
    }
    default: {
      const r = reibung.value;
      const bewegung = r.steht
        ? "Der Klotz bleibt stehen, denn der Zug ist nicht größer als die Reibung."
        : "Der Klotz setzt sich in Bewegung.";
      return `Boden: ${BODENNAME[boden.value]}. Gewichtskraft ${newton(r.gewicht)}, Normalkraft ${newton(r.normal)}, Zug ${newton(zug.value)}, Reibung ${newton(r.reib)}. ${bewegung}`;
    }
  }
});
/** Was unter der Zeichnung steht: die Zahlen, wenn „werte“, das Ergebnis, wenn „ergebnis“, die Bewegung, wenn „bewegung“. */
const zeilen = computed(() => {
  const z: string[] = [];
  if (props.art === "tauziehen") {
    const t = tz.value;
    if (zg("werte")) z.push(`A: ${newton(kraftA.value)} nach links. B: ${newton(kraftB.value)} nach rechts.`);
    if (zg("ergebnis"))
      z.push(
        t.ergebnis === 0
          ? "Gesamtkraft: 0 N. Die Kräfte heben sich auf."
          : `Gesamtkraft: ${newton(Math.abs(t.ergebnis))} nach ${t.ergebnis > 0 ? "rechts (B gewinnt)" : "links (A gewinnt)"}.`,
      );
    if (zg("bewegung")) {
      z.push(
        `Beschleunigung: a = ${zahl(Math.abs(t.ergebnis))} N : ${zahl(masse.value, 0)} kg = ${zahl(Math.abs(t.a), 2)} m/s².`,
      );
      z.push(
        `Nach ${zahl(t.t)} s ist die Seilmitte ${zahl(Math.abs(t.s), 2)} m ${t.s === 0 ? "vom Start" : t.s > 0 ? "nach rechts" : "nach links"}.`,
      );
    }
  } else if (props.art === "pfeilpaar") {
    if (zg("werte")) z.push(`A drückt B mit ${newton(kraftA.value)}. B drückt A mit ${newton(kraftA.value)}.`);
    if (zg("ergebnis"))
      z.push(
        "Die Pfeile sind gleich lang und zeigen entgegengesetzt. Sie greifen an verschiedenen Körpern an und heben sich nicht auf.",
      );
  } else if (props.art === "gewicht") {
    if (zg("werte"))
      z.push(`${zahl(masse.value)} kg · ${zahl(ORTSFAKTOR[ort.value])} N/kg = ${newton(gewicht.value.g)}.`);
    if (zg("ergebnis")) z.push(`Die Masse bleibt ${zahl(masse.value)} kg. Nur die Gewichtskraft hängt vom Ort ab.`);
  } else if (props.art === "feder") {
    if (zg("werte")) z.push(`${newton(kraftA.value)} dehnen die Feder um ${zahl(feder.value.d)} cm.`);
    if (zg("ergebnis")) z.push("Doppelte Kraft, doppelte Dehnung: die Dehnung ist proportional zur Kraft.");
  } else if (props.art === "parallelogramm") {
    if (zg("werte"))
      z.push(`F1 = ${newton(kraftA.value)}, F2 = ${newton(kraftB.value)}, Winkel ${zahl(winkel.value, 0)}°.`);
    if (zg("ergebnis")) {
      const s = para.value.s;
      z.push(
        `Gesamtkraft F = ${newton(s.betrag)}${winkel.value === 0 ? " (Summe)" : winkel.value === 180 ? " (Differenz)" : ""}.`,
      );
    }
  } else {
    const r = reibung.value;
    if (zg("werte"))
      z.push(
        `G ${newton(r.gewicht)} nach unten, N ${newton(r.normal)} nach oben, Z ${newton(zug.value)} nach rechts, R ${newton(r.reib)} nach links.`,
      );
    if (zg("ergebnis"))
      z.push(
        r.steht
          ? "Der Zug ist nicht größer als die Reibung: der Klotz bleibt stehen."
          : `Gesamtkraft nach rechts: ${newton(zug.value - r.reibung)}.`,
      );
    if (zg("bewegung") && !r.steht) z.push(`Nach ${zahl(r.t)} s ist der Klotz ${zahl(r.lage, 2)} m weit.`);
  }
  return z;
});
const hatLos = computed(() => zg("bewegung") && (props.art === "tauziehen" || props.art === "reibung"));
</script>

<template>
  <div class="kraefteplan">
    <svg :viewBox="`0 0 ${W} ${HOEHE[art]}`" role="img" :aria-label="beschreibung">
      <!-- Maßstab: ein Balken über ein Kästchen und sein Wert -->
      <g v-if="zg('massstab')">
        <text x="8" y="14" class="klein">Maßstab</text>
        <path :d="`M70 4 v12 M70 10 h${einheit} M${70 + einheit} 4 v12`" class="linie" />
        <text :x="70 + einheit + 6" y="14" class="klein">= {{ zahl(massstab) }} N</text>
      </g>

      <!-- Tauziehen -->
      <g v-if="art === 'tauziehen'">
        <line x1="8" y1="104" x2="312" y2="104" class="seil" />
        <line x1="8" y1="126" x2="312" y2="126" class="linie" />
        <g v-if="zg('bewegung')">
          <g v-for="k in ruler" :key="'r' + k">
            <line :x1="160 + k * PX_JE_M" y1="126" :x2="160 + k * PX_JE_M" y2="131" class="linie" />
            <text v-if="k % 4 === 0" :x="160 + k * PX_JE_M" y="144" text-anchor="middle" class="klein">
              {{ k === 0 ? "Start" : Math.abs(k) + " m" }}
            </text>
          </g>
        </g>
        <text x="64" y="144" text-anchor="middle" class="klein">Mannschaft A</text>
        <text x="256" y="144" text-anchor="middle" class="klein">Mannschaft B</text>
        <g v-for="(f, i) in ziehfiguren" :key="'f' + i">
          <circle :cx="f.x" cy="95" r="4" class="koerper" />
          <path
            :d="`M${f.x} 99 V114 M${f.x} 114 L${f.x - 4} 126 M${f.x} 114 L${f.x + 4} 126 M${f.x} 106 L${f.x + 9 * f.seite} 104`"
            class="linie"
          />
        </g>
        <!-- Marke der Seilmitte -->
        <path :d="`M${tz.mitte - 5} 90 L${tz.mitte + 5} 90 L${tz.mitte} 103 Z`" class="koerper" />
        <line :x1="tz.mitte" y1="46" :x2="tz.mitte" y2="90" class="linie punktiert" />
        <!-- Kraftpfeile an der Seilmitte -->
        <path :d="pfeilPfad(tz.mitte, 62, -L(kraftA), 0)" class="pfeil" />
        <path :d="pfeilPfad(tz.mitte, 62, L(kraftB), 0)" class="pfeil" />
        <text :x="tz.mitte - 4" y="56" text-anchor="end" class="klein">
          A{{ zg("werte") ? " " + newton(kraftA) : "" }}
        </text>
        <text :x="tz.mitte + 4" y="56" text-anchor="start" class="klein">
          B{{ zg("werte") ? " " + newton(kraftB) : "" }}
        </text>
        <g v-if="zg('ergebnis')">
          <path :d="pfeilPfad(tz.mitte, 36, L(tz.ergebnis), 0)" class="pfeil gestrichelt" />
          <text :x="tz.mitte" y="30" text-anchor="middle" class="klein">
            Gesamtkraft {{ zahl(Math.abs(tz.ergebnis), 0) }} N{{
              tz.ergebnis === 0 ? "" : tz.ergebnis > 0 ? " →" : " ←"
            }}
          </text>
        </g>
      </g>

      <!-- Pfeilpaar -->
      <g v-else-if="art === 'pfeilpaar'">
        <line x1="8" y1="118" x2="312" y2="118" class="linie" />
        <rect :x="160 - paar.a.w" :y="118 - paar.a.h - 4" :width="paar.a.w" :height="paar.a.h" class="koerper" />
        <rect :x="160" :y="118 - paar.b.h - 4" :width="paar.b.w" :height="paar.b.h" class="koerper muster" />
        <circle :cx="160 - paar.a.w + 8" cy="114" r="4" class="koerper" />
        <circle cx="152" cy="114" r="4" class="koerper" />
        <circle cx="168" cy="114" r="4" class="koerper" />
        <circle :cx="160 + paar.b.w - 8" cy="114" r="4" class="koerper" />
        <text x="158" y="134" text-anchor="end" class="klein">A: {{ zahl(masse) }} kg</text>
        <text x="162" y="134" text-anchor="start" class="klein">B: {{ zahl(masseB) }} kg</text>
        <path :d="pfeilPfad(160, paar.y, L(kraftA), 0)" class="pfeil" />
        <path :d="pfeilPfad(160, paar.y, -L(kraftA), 0)" class="pfeil" />
        <circle cx="160" :cy="paar.y" r="3" class="punkt" />
        <text x="156" y="36" text-anchor="end" class="klein">Kraft auf A</text>
        <text x="164" y="36" text-anchor="start" class="klein">Kraft auf B</text>
        <text x="156" y="53" text-anchor="end" class="klein">von B{{ zg("werte") ? ": " + newton(kraftA) : "" }}</text>
        <text x="164" y="53" text-anchor="start" class="klein">
          von A{{ zg("werte") ? ": " + newton(kraftA) : "" }}
        </text>
      </g>

      <!-- Gewicht -->
      <g v-else-if="art === 'gewicht'">
        <line x1="70" y1="26" x2="150" y2="26" class="linie dick" />
        <path :d="federPfad(110, 26, gewicht.feder, 7, 7)" class="linie" transform="rotate(90 110 26)" />
        <line x1="110" :y1="26 + gewicht.feder" x2="110" :y2="gewicht.koerperY" class="linie" />
        <rect x="90" :y="gewicht.koerperY" width="40" height="34" class="koerper" />
        <text x="110" :y="gewicht.mitteY - 4" text-anchor="middle" class="klein">{{ zahl(masse) }} kg</text>
        <path :d="pfeilPfad(110, gewicht.mitteY, 0, gewicht.pfeil)" class="pfeil" />
        <circle cx="110" :cy="gewicht.mitteY" r="3" class="punkt" />
        <text x="118" :y="gewicht.mitteY + Math.max(gewicht.pfeil / 2, 28) + 4" class="klein">
          G{{ zg("werte") ? " = " + newton(gewicht.g) : "" }}
        </text>
        <!-- Skala des Kraftmessers links der Feder: 0 N am Ende der unbelasteten Feder, Striche alle 10 N, Zahlen alle 20 N -->
        <line x1="80" y1="62" x2="80" y2="142" class="linie" />
        <g v-for="i in 11" :key="'s' + i">
          <line :x1="(i - 1) % 2 === 0 ? 72 : 75" :y1="62 + (i - 1) * 8" x2="80" :y2="62 + (i - 1) * 8" class="linie" />
          <text v-if="(i - 1) % 2 === 0" x="69" :y="66 + (i - 1) * 8" text-anchor="end" class="klein">
            {{ (i - 1) * 10 }}
          </text>
        </g>
        <text x="69" y="50" text-anchor="end" class="klein">N</text>
        <line x1="80" :y1="26 + gewicht.feder" x2="107" :y2="26 + gewicht.feder" class="linie dick" />
        <text x="156" y="44" class="klein">Kraftmesser</text>
        <text x="156" y="62" class="klein">Ort: {{ ORTSNAME[ort] }}</text>
        <text x="156" y="76" class="klein">{{ zahl(ORTSFAKTOR[ort]) }} N je kg</text>
      </g>

      <!-- Feder -->
      <g v-else-if="art === 'feder'">
        <rect x="4" y="34" width="10" height="44" class="koerper muster" />
        <path :d="federPfad(14, 56, feder.x0 - 14 + feder.d * 12, 8, 8)" class="linie" />
        <circle :cx="feder.ende + 3" cy="56" r="3" class="koerper" />
        <g v-if="zg('raster')">
          <line
            v-for="k in 8"
            :key="'k' + k"
            :x1="feder.ende + 6 + (k - 1) * einheit"
            y1="47"
            :x2="feder.ende + 6 + (k - 1) * einheit"
            y2="65"
            class="raster"
          />
        </g>
        <path :d="pfeilPfad(feder.ende + 6, 56, L(kraftA), 0)" class="pfeil" />
        <text :x="feder.ende + 8" y="42" class="klein">F{{ zg("werte") ? " = " + newton(kraftA) : "" }}</text>
        <g v-if="zg('dehnung')">
          <line :x1="feder.x0" y1="38" :x2="feder.x0" y2="88" class="linie punktiert" />
          <line :x1="feder.ende" y1="64" :x2="feder.ende" y2="88" class="linie punktiert" />
          <g v-for="i in 7" :key="'z' + i">
            <line :x1="feder.x0 + (i - 1) * 12" y1="88" :x2="feder.x0 + (i - 1) * 12" y2="93" class="linie" />
            <text v-if="(i - 1) % 2 === 0" :x="feder.x0 + (i - 1) * 12" y="106" text-anchor="middle" class="klein">
              {{ i - 1 }}
            </text>
          </g>
          <line :x1="feder.x0" y1="88" :x2="feder.x0 + 72" y2="88" class="linie" />
          <text :x="feder.x0 + 80" y="106" class="klein">cm</text>
          <path :d="pfeilPfad(feder.x0, 118, feder.d * 12, 0, 5)" class="pfeil duenn" />
          <text :x="feder.x0 + feder.d * 12 + 6" y="122" class="klein">Dehnung {{ zahl(feder.d) }} cm</text>
        </g>
      </g>

      <!-- Parallelogramm -->
      <g v-else-if="art === 'parallelogramm'">
        <g v-if="zg('raster')">
          <line
            v-for="k in rasterX"
            :key="'x' + k"
            :x1="O.x + k * einheit"
            y1="22"
            :x2="O.x + k * einheit"
            y2="190"
            class="raster"
          />
          <line
            v-for="k in rasterY"
            :key="'y' + k"
            x1="0"
            :y1="O.y - k * einheit"
            x2="320"
            :y2="O.y - k * einheit"
            class="raster"
          />
        </g>
        <g v-if="!para.flach">
          <path
            :d="`M${O.x + para.p1.x} ${O.y} L${O.x + para.e.x} ${O.y + para.e.y}`"
            class="pfeil gestrichelt duenn"
          />
          <path
            :d="`M${O.x + para.p2.x} ${O.y + para.p2.y} L${O.x + para.e.x} ${O.y + para.e.y}`"
            class="pfeil gestrichelt duenn"
          />
        </g>
        <path :d="pfeilPfad(O.x, O.y, para.p1.x, 0)" class="pfeil" />
        <path :d="pfeilPfad(O.x, O.y + para.o2, para.p2.x, para.p2.y)" class="pfeil" />
        <path v-if="winkel > 0 && winkel < 180" :d="bogen" class="linie duenn" />
        <g v-if="zg('ergebnis')">
          <path :d="pfeilPfad(O.x, O.y + para.oe, para.e.x, para.e.y)" class="pfeil gestrichelt" />
          <text
            v-if="para.s.betrag > 0.01"
            :x="para.le.x"
            :y="para.le.y"
            :text-anchor="para.le.anker"
            class="klein halo"
          >
            F
          </text>
        </g>
        <text :x="para.l1.x" :y="para.l1.y" :text-anchor="para.l1.anker" class="klein halo">F1</text>
        <text :x="para.l2.x" :y="para.l2.y" :text-anchor="para.l2.anker" class="klein halo">F2</text>
        <circle :cx="O.x" :cy="O.y" r="3" class="punkt" />
      </g>

      <!-- Reibung -->
      <g v-else>
        <text x="312" y="11" text-anchor="end" class="klein">Boden: {{ BODENNAME[boden] }}</text>
        <line x1="8" y1="118" x2="312" y2="118" class="boden" />
        <g v-if="boden === 'holz'">
          <path v-for="x in bodenMarken" :key="x" :d="`M${x} 119 l4 6`" class="linie duenn" />
        </g>
        <g v-else-if="boden === 'gummi'">
          <circle v-for="x in bodenMarken" :key="x" :cx="x" cy="123" r="2" class="punkt" />
        </g>
        <line v-else-if="boden === 'eis'" x1="8" y1="123" x2="312" y2="123" class="linie duenn punktiert" />
        <g>
          <line x1="100" y1="204" :x2="100 + BAHN * 9" y2="204" class="linie" />
          <g v-for="m in bahnMarken" :key="'b' + m">
            <line :x1="100 + m * 9" y1="204" :x2="100 + m * 9" y2="209" class="linie" />
            <text :x="100 + m * 9" y="222" text-anchor="middle" class="klein">{{ m }}{{ m === BAHN ? " m" : "" }}</text>
          </g>
        </g>
        <rect :x="reibung.x - 14" y="96" width="28" height="22" class="koerper" />
        <path :d="pfeilPfad(reibung.x, 107, 0, L(reibung.gewicht))" class="pfeil" />
        <path :d="pfeilPfad(reibung.x, 107, 0, -L(reibung.normal))" class="pfeil" />
        <path v-if="zug > 0" :d="pfeilPfad(reibung.x + 14, 107, L(zug), 0)" class="pfeil" />
        <path v-if="reibung.reib > 0" :d="pfeilPfad(reibung.x, 121, -L(reibung.reib), 0)" class="pfeil gestrichelt" />
        <circle :cx="reibung.x" cy="107" r="3" class="punkt" />
        <text :x="reibung.x + 8" :y="Math.max(137, 107 + L(reibung.gewicht) - 6)" class="klein">
          G{{ zg("werte") ? " = " + zahl(reibung.gewicht) + " N" : "" }}
        </text>
        <text :x="reibung.x - 8" :y="Math.min(90, 107 - L(reibung.normal) / 2 + 4)" text-anchor="end" class="klein">
          N{{ zg("werte") ? " = " + zahl(reibung.normal) + " N" : "" }}
        </text>
        <text v-if="zug > 0" :x="reibung.x + 18" y="100" class="klein">
          Z{{ zg("werte") ? " = " + zahl(zug) + " N" : "" }}
        </text>
        <text v-if="reibung.reib > 0" :x="reibung.x - 8" y="140" text-anchor="end" class="klein">
          R{{ zg("werte") ? " = " + zahl(reibung.reib) + " N" : "" }}
        </text>
      </g>
    </svg>

    <div class="regler">
      <label v-if="st('kraftA')">
        <span>
          {{ art === "tauziehen" ? "Kraft von A" : art === "parallelogramm" ? "Kraft F1" : "Kraft" }}:
          <b>{{ zahl(kraftA) }}</b> N
        </span>
        <input
          v-model.number="kraftA"
          type="range"
          :min="art === 'tauziehen' ? 100 : art === 'feder' ? 0 : 10"
          :max="art === 'tauziehen' ? 500 : art === 'feder' ? 10 : 50"
          :step="art === 'tauziehen' ? 50 : art === 'feder' ? 1 : 10"
        />
      </label>
      <label v-if="st('kraftB')">
        <span>
          {{ art === "tauziehen" ? "Kraft von B" : "Kraft F2" }}: <b>{{ zahl(kraftB) }}</b> N
        </span>
        <input
          v-model.number="kraftB"
          type="range"
          :min="art === 'tauziehen' ? 100 : 10"
          :max="art === 'tauziehen' ? 500 : 50"
          :step="art === 'tauziehen' ? 50 : 10"
        />
      </label>
      <label v-if="st('masse')">
        <span
          >Masse{{ art === "pfeilpaar" ? " von A" : "" }}: <b>{{ zahl(masse) }}</b> kg</span
        >
        <input
          v-model.number="masse"
          type="range"
          :min="art === 'reibung' ? 2 : 1"
          :max="art === 'reibung' ? 8 : 10"
          step="1"
        />
      </label>
      <label v-if="st('masseB')">
        <span
          >Masse von B: <b>{{ zahl(masseB) }}</b> kg</span
        >
        <input v-model.number="masseB" type="range" min="1" max="10" step="1" />
      </label>
      <label v-if="st('winkel')">
        <span
          >Winkel: <b>{{ zahl(winkel, 0) }}</b
          >°</span
        >
        <input v-model.number="winkel" type="range" min="0" max="180" step="15" />
      </label>
      <label v-if="st('zug')">
        <span
          >Zugkraft: <b>{{ zahl(zug) }}</b> N</span
        >
        <input v-model.number="zug" type="range" min="0" max="40" step="5" />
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
    </div>
    <div v-if="hatLos" class="aktionen">
      <button type="button" @click="los">{{ laeuft ? "Neu starten" : "Los" }}</button>
    </div>
    <p v-for="(z, i) in zeilen" :key="i" class="zeile">{{ z }}</p>
  </div>
</template>

<style scoped>
.kraefteplan {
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
.linie {
  stroke: currentColor;
  stroke-width: 1.5;
  fill: none;
}
.linie.dick {
  stroke-width: 3;
}
.linie.duenn {
  stroke-width: 1;
}
.boden {
  stroke: currentColor;
  stroke-width: 2;
}
.seil {
  stroke: currentColor;
  stroke-width: 3;
  stroke-dasharray: 2 2;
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
.zeile {
  margin: 0;
}
</style>
