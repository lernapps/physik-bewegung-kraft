<script setup lang="ts">
// Der Kraftwandler: Wippe, Hebel, feste und lose Rolle, Flaschenzug. Er ist nur eine Anzeige: was Lernende stellen,
// steht in `stellbar`. Die Rechnung (Drehmoment, Zugkraft, Hubhöhe) steht in WandlerRechnung.ts, dieselbe, mit der die
// Aufgabenkomponente prüft. Wippe und Hebel schwingen in Echtzeit in ihre Lage; das Seil läuft mit 0,5 m/s.
// Beispiele: Wippe mit zwei Kindern links (massLinks2, platzLinks2), Hebel mit zwei Lasten (last2, hebelarmLast2),
// Flaschenzug mit freiem Ende nach unten, nach oben oder über eine Umlenkrolle (aufbau), Kiste in kg (masse).
// Alle Seilstücke sind gleich dick: welche tragen, zeigen nur die Nummern (zeigen: kraefte).
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { Ref } from "vue";
import {
  SCHWING_DAUER,
  ZIEHTEMPO,
  hubhoehe,
  kraftVon,
  moment,
  neigung,
  plan,
  schwingung,
  zugkraft,
} from "./WandlerRechnung.ts";
import { zahl } from "./Mechanik.ts";

type Stell =
  | "massLinks"
  | "platzLinks"
  | "massRechts"
  | "platzRechts"
  | "kraft"
  | "last"
  | "seile"
  | "zug"
  | "richtung";
type Zeige = "rechnung" | "arbeit" | "lineale" | "marken" | "kraefte";

const props = defineProps<{
  /** Was die Zeichnung zeigt, für Bildschirmleser: zum Beispiel „Eine Wippe mit zwei Kindern“. */
  name: string;
  /** wippe, hebel: Drehpunkt mit zwei Seiten; feste-rolle, lose-rolle, flaschenzug: Seile und Rollen. */
  art: "wippe" | "hebel" | "feste-rolle" | "lose-rolle" | "flaschenzug";
  /** Wippe: Masse in kg und Platz (1 bis 5) links und rechts, mit den Namen der Kinder. */
  massLinks?: number;
  platzLinks?: number;
  massRechts?: number;
  platzRechts?: number;
  nameLinks?: string;
  nameRechts?: string;
  /** Wippe: ein zweites Kind links (Masse, Platz, Name). */
  massLinks2?: number;
  platzLinks2?: number;
  nameLinks2?: string;
  /** Wippe: das rechte Kind sitzt noch nicht, es steht daneben. */
  rechtsFehlt?: boolean;
  /** Wippe: ein Platz, den das rechte Kind nur andeutet (gestrichelt), solange es nicht sitzt. */
  wahlPlatz?: number;
  /** Hebel: die Last in N, ihr Hebelarm und der Hebelarm der Kraft in m, und die Kraft in N (fehlt: noch offen). */
  last?: number;
  hebelarmLast?: number;
  hebelarmKraft?: number;
  kraft?: number;
  /** Hebel: eine zweite Last links, in N, mit ihrem Hebelarm in m. */
  last2?: number;
  hebelarmLast2?: number;
  /** Flaschenzug: tragende Seile (1 bis 6), gezogenes Seil in m, größter Handweg der Lineale in m. */
  seile?: number;
  zug?: number;
  zugMax?: number;
  /** Flaschenzug: wohin das freie Seilende läuft (unten: von oben nach unten; oben: von der unteren Rolle nach oben;
   * umlenk: über eine Umlenkrolle an der Decke nach unten). */
  aufbau?: "unten" | "oben" | "umlenk";
  /** Die Masse der Kiste in kg: die Kiste zeigt kg, die Last ist Masse mal 10 N/kg. */
  masse?: number;
  /** Nur Decke, Kiste und Schild, noch ohne Seil und Rollen. */
  ohneSeil?: boolean;
  /** Ein Ziel der Hubhöhe in m, das das Lineal markiert. */
  ziel?: number;
  /** Die größte Zugkraft, die das Kind schafft, in N. Ist die Last durch die Seile größer, bewegt sich die Kiste nicht. */
  maxZug?: number;
  /** Feste Rolle: Zugrichtung. */
  richtung?: "unten" | "schraeg";
  /** Das Seil läuft bis zu diesem Handweg in m, wenn `abspielen` hochzählt (Standard: zugMax). */
  bis?: number;
  /** Zählt hoch, wenn das Seil in Echtzeit laufen soll, zum Beispiel nach „Prüfen“. */
  abspielen?: number;
  /** Ohne den Knopf „Seil ziehen“: die Aufgaben spielen selbst ab. */
  ohneKnopf?: boolean;
  /** Was Lernende ändern dürfen. */
  stellbar?: Stell[];
  /** Was sichtbar ist. */
  zeigen?: Zeige[];
}>();

const st = (k: Stell) => (props.stellbar ?? []).includes(k);
const zg = (k: Zeige) => (props.zeigen ?? []).includes(k);

/** Ein Wert, den Lernende stellen dürfen und den die Aufgabe von außen ändern darf. */
function sync<T>(get: () => T): Ref<T> {
  const r = ref(get()) as Ref<T>;
  watch(get, (v) => (r.value = v));
  return r;
}
const massL = sync(() => props.massLinks ?? 30);
const platzL = sync(() => props.platzLinks ?? 4);
const massR = sync(() => props.massRechts ?? 40);
const platzR = sync(() => props.platzRechts ?? 3);
const lastW = sync(() =>
  props.masse !== undefined ? props.masse * 10 : (props.last ?? (props.art === "hebel" ? 60 : 600)),
);
const kraftW = sync(() => props.kraft);
const seileW = sync(() => props.seile ?? 4);
const richtungW = sync(() => props.richtung ?? "unten");
const zugW = sync(() => props.zug ?? 0);
const rechtsDa = computed(() => !props.rechtsFehlt);

// ---------------------------------------------------------------------------------------------------------------
// Uhr: Echtzeit. `ruhig` (prefers-reduced-motion) zeigt sofort das Standbild.
let ruhig = false;
let schwingUhr: ReturnType<typeof setInterval> | undefined;
let zugUhr: ReturnType<typeof setInterval> | undefined;
const laeuft = ref(false);
const stoppeSchwing = () => {
  if (schwingUhr !== undefined) clearInterval(schwingUhr);
  schwingUhr = undefined;
};
const stoppeZug = () => {
  if (zugUhr !== undefined) clearInterval(zugUhr);
  zugUhr = undefined;
  laeuft.value = false;
};
onMounted(() => {
  ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
});
onBeforeUnmount(() => {
  stoppeSchwing();
  stoppeZug();
});

// ---------------------------------------------------------------------------------------------------------------
// Wippe und Hebel: der Ausschlag folgt dem größeren Drehmoment und schwingt in Echtzeit in die neue Lage.
const armLast = computed(() => props.hebelarmLast ?? 0.4);
const armKraft = computed(() => props.hebelarmKraft ?? 0.6);
const zweiteLast = computed(() =>
  props.last2 !== undefined && props.hebelarmLast2 !== undefined
    ? { L: props.last2, a: props.hebelarmLast2 }
    : undefined,
);
const zweitesKind = computed(() =>
  props.massLinks2 !== undefined && props.platzLinks2 !== undefined
    ? { m: props.massLinks2, p: props.platzLinks2, name: props.nameLinks2 ?? "Tim" }
    : undefined,
);
const momentL = computed(() => {
  if (props.art === "wippe") {
    const k = zweitesKind.value;
    return moment(massL.value, platzL.value) + (k ? moment(k.m, k.p) : 0);
  }
  const z = zweiteLast.value;
  return moment(lastW.value, armLast.value) + (z ? moment(z.L, z.a) : 0);
});
const momentR = computed(() => {
  if (props.art === "wippe") return rechtsDa.value ? moment(massR.value, platzR.value) : 0;
  return kraftW.value === undefined ? 0 : moment(kraftW.value, armKraft.value);
});
const zielWinkel = computed(() =>
  props.art === "wippe" || props.art === "hebel" ? neigung(momentL.value, momentR.value) : 0,
);
const winkel = ref(zielWinkel.value);
watch(zielWinkel, (neu) => {
  stoppeSchwing();
  const von = winkel.value;
  if (ruhig) {
    winkel.value = neu;
    return;
  }
  const start = performance.now();
  schwingUhr = setInterval(() => {
    const t = (performance.now() - start) / 1000;
    winkel.value = schwingung(t, von, neu);
    if (t >= SCHWING_DAUER) stoppeSchwing();
  }, 16);
});
const bogen = computed(() => (winkel.value * Math.PI) / 180);
const PX = 160;
const PY = 104;
/** Ein Punkt der Wippe: d Pixel vom Drehpunkt entlang des Balkens, `ab` Pixel senkrecht darunter. */
const pt = (d: number, ab = 0): [number, number] => [
  PX + d * Math.cos(bogen.value) - ab * Math.sin(bogen.value),
  PY + d * Math.sin(bogen.value) + ab * Math.cos(bogen.value),
];
const gleichgewicht = computed(() => Math.abs(zielWinkel.value) < 1e-9);
const seiteText = computed(() =>
  zielWinkel.value < 0
    ? props.art === "wippe"
      ? "Die Wippe kippt nach links."
      : "Der Hebel kippt zur Last."
    : props.art === "wippe"
      ? "Die Wippe kippt nach rechts."
      : "Der Hebel kippt zur Kraft.",
);

// Wippe
const PLATZ = 25;
const namen = computed(() => [props.nameLinks ?? "Lisa", props.nameRechts ?? "Ben"]);
interface Kind {
  key: string;
  d: number;
  name: string;
  masse: number;
  art: "sitzt" | "geist" | "steht";
}
const kinder = computed<Kind[]>(() => {
  const liste: Kind[] = [
    { key: "l", d: -platzL.value * PLATZ, name: namen.value[0]!, masse: massL.value, art: "sitzt" },
  ];
  const k2 = zweitesKind.value;
  if (k2) liste.push({ key: "l2", d: -k2.p * PLATZ, name: k2.name, masse: k2.m, art: "sitzt" });
  if (rechtsDa.value) {
    liste.push({ key: "r", d: platzR.value * PLATZ, name: namen.value[1]!, masse: massR.value, art: "sitzt" });
  } else {
    liste.push({ key: "r", d: 140, name: namen.value[1]!, masse: massR.value, art: "steht" });
    if (props.wahlPlatz !== undefined)
      liste.push({
        key: "g",
        d: props.wahlPlatz * PLATZ,
        name: namen.value[1]! + "?",
        masse: massR.value,
        art: "geist",
      });
  }
  return liste;
});
const kindPos = (k: Kind): [number, number] => (k.art === "steht" ? [PX + k.d, PY + 50] : pt(k.d));
const kindWinkel = (k: Kind) => (k.art === "steht" ? 0 : winkel.value);
const kraftPfeil = (f: number) => Math.min(40, Math.max(14, f * 0.1));

// Hebel: die Skala reicht über den größten Hebelarm hinaus; die Zahlen stehen links über, rechts unter dem Balken.
const hebelMax = computed(() => {
  const arme = [armLast.value, armKraft.value, zweiteLast.value?.a ?? 0];
  return Math.floor(Math.max(...arme) * 2 + 1e-9) / 2 + 0.5;
});
const hebelPx = computed(() => 120 / hebelMax.value);
const hebelStrich = computed(() => [0.05, 0.1, 0.25, 0.5].find((x) => x * hebelPx.value >= 7) ?? 0.5);
const hebelTicks = computed(() => {
  const s = hebelStrich.value;
  const zahlen =
    [0.1, 0.2, 0.25, 0.5, 1].find((x) => x * hebelPx.value >= 28 && Math.abs(x / s - Math.round(x / s)) < 1e-6) ?? 1;
  const n = Math.floor(hebelMax.value / s + 1e-9);
  return Array.from({ length: n }, (_, i) => {
    const w = Math.round((i + 1) * s * 1000) / 1000;
    return { w, zahl: Math.abs(w / zahlen - Math.round(w / zahlen)) < 1e-6 };
  });
});
/** Die Lasten links: die äußere hängt tiefer, damit die Kisten sich nicht verdecken. */
const lasten = computed(() => {
  const liste = [{ L: lastW.value, a: armLast.value }];
  if (zweiteLast.value) liste.push(zweiteLast.value);
  const aussen = Math.max(...liste.map((x) => x.a));
  return liste.map((x, i) => ({ ...x, key: i, tief: liste.length > 1 && x.a === aussen ? 62 : 30 }));
});
const kraftMax = computed(() => Math.max(10, Math.ceil(((momentL.value / armKraft.value) * 2) / 10) * 10));

// ---------------------------------------------------------------------------------------------------------------
// Flaschenzug
const D = 26;
const R = 13;
const YUP = 42;
const GROUND = 252;
const KH = 36;
const KW = 46;
const HAND0 = 118;
const HB0 = 120;
const aufbau = computed(() => (props.art === "flaschenzug" ? (props.aufbau ?? "unten") : "unten"));
const nS = computed(() => {
  if (props.art === "feste-rolle") return 1;
  if (props.art === "lose-rolle") return 2;
  return Math.min(6, Math.max(aufbau.value === "oben" ? 2 : 1, Math.round(seileW.value)));
});
const pl = computed(() => plan(nS.value, aufbau.value));
const mS = computed(() => pl.value.m);
const x0 = computed(() =>
  aufbau.value === "umlenk" ? Math.min(150 - 13 * (mS.value - 1), 166 - 26 * (mS.value - 1)) : 150 - 13 * mS.value,
);
const sx = (j: number) => x0.value + j * D;
const mitteX = (j: number) => sx(j) + R;
const UX = computed(() => mitteX(mS.value - 1) + 2 * R + 10);
const zugMax = computed(() => props.zugMax ?? 4);
const ps = computed(() => Math.min(24, 100 / zugMax.value));
const geht = computed(() => props.maxZug === undefined || lastW.value / nS.value <= props.maxZug + 1e-9);
const hub = computed(() => hubhoehe(zugW.value, nS.value));
const yLow = computed(() => GROUND - KH - 31 - hub.value * ps.value);
const kisteTop = computed(() => GROUND - KH - hub.value * ps.value);
const phi = computed(() => (props.art === "feste-rolle" && richtungW.value === "schraeg" ? (35 * Math.PI) / 180 : 0));
const auf = computed(() => aufbau.value === "oben");
/** Wo das freie Seilende die letzte Rolle verlässt, und die Richtung zur Hand. */
const start = computed<[number, number]>(() => {
  if (aufbau.value === "oben") return [sx(mS.value), yLow.value];
  if (aufbau.value === "umlenk") return [UX.value + R, YUP];
  return [mitteX(mS.value - 1) + R * Math.cos(phi.value), YUP - R * Math.sin(phi.value)];
});
const richtungsvektor = computed<[number, number]>(() =>
  auf.value ? [0, -1] : [Math.sin(phi.value), Math.cos(phi.value)],
);
const hand = computed<[number, number]>(() => {
  if (auf.value) return [sx(mS.value), HB0 - zugW.value * ps.value];
  const l = HAND0 - YUP + zugW.value * ps.value;
  return [start.value[0] + richtungsvektor.value[0] * l, start.value[1] + richtungsvektor.value[1] * l];
});
const bogenPfad = (j: number): string => {
  const oben = pl.value.oben[j]!;
  const y = oben ? YUP : yLow.value;
  const letzte = j === mS.value - 1;
  if (letzte && aufbau.value === "umlenk")
    return `M${sx(j)} ${YUP} A${R} ${R} 0 0 1 ${mitteX(j)} ${YUP - R} H${UX.value} A${R} ${R} 0 0 1 ${UX.value + R} ${YUP}`;
  const ende: [number, number] = letzte && !auf.value ? start.value : [sx(j + 1), y];
  return `M${sx(j)} ${y} A${R} ${R} 0 0 ${oben ? 1 : 0} ${ende[0]} ${ende[1]}`;
};
const rollen = computed(() => pl.value.oben.map((oben, j) => ({ j, x: mitteX(j), y: oben ? YUP : yLow.value, oben })));
const blockX = (oben: boolean) => {
  const xs = rollen.value.filter((r) => r.oben === oben).map((r) => r.x);
  if (pl.value.haken === (oben ? "oben" : "unten")) xs.push(sx(0));
  if (xs.length === 0) xs.push(sx(0));
  return { von: Math.min(...xs) - R, bis: Math.max(...xs) + R, mitte: (Math.min(...xs) + Math.max(...xs)) / 2 };
};
const oberBlock = computed(() => blockX(true));
const unterBlock = computed(() => (props.ohneSeil ? { von: 127, bis: 173, mitte: 150 } : blockX(false)));
const unterBalken = computed(() => yLow.value + R + 8);
const marken = computed(() => {
  const liste: { x: number; y: number; px: number; py: number; text: string }[] = [];
  const dx = start.value[0] - hand.value[0];
  const dy = start.value[1] - hand.value[1];
  const laenge = Math.hypot(dx, dy);
  for (let k = 1; k * 0.5 * ps.value < laenge - 26; k++) {
    const c = k * 0.5 * ps.value;
    liste.push({
      x: hand.value[0] + (dx / laenge) * c,
      y: hand.value[1] + (dy / laenge) * c,
      px: Math.cos(phi.value),
      py: -Math.sin(phi.value),
      text: k % 2 === 0 ? `${k / 2} m` : "",
    });
  }
  return liste;
});
/** Eine Skala von 0 bis max in m mit Strichen: bei Platz für Zahlen eine Zahl je Strich. */
const skala = (max: number) => {
  const liste = [0.05, 0.1, 0.25, 0.5, 1, 2];
  const strich = liste.find((s) => s * ps.value >= 6) ?? 2;
  const zahlen = liste.find((s) => s * ps.value >= 17 && Math.abs(s / strich - Math.round(s / strich)) < 1e-6) ?? 2;
  const n = Math.floor(max / strich + 1e-9);
  return Array.from({ length: n + 1 }, (_, i) => {
    const w = Math.round(i * strich * 1000) / 1000;
    return { w, beschriftet: Math.abs(w / zahlen - Math.round(w / zahlen)) < 1e-6 };
  });
};
const handSkala = computed(() => skala(zugMax.value));
const hubSkala = computed(() => skala(zugMax.value / nS.value));
const hubOben = computed(() => GROUND - KH - (zugMax.value / nS.value) * ps.value);
/** Der Handweg auf dem Lineal: abwärts ab HAND0 oder, wenn die Hand nach oben zieht, aufwärts ab HB0. */
const handY = (w: number) => (auf.value ? HB0 - w * ps.value : HAND0 + w * ps.value);
const zugKraft = computed(() => zugkraft(lastW.value, nS.value));
const zuSchwer = computed(() => !geht.value);
/** Die tragenden Seilstücke: alle zwischen den Blöcken, beim Zug nach oben auch das freie Ende. */
const nummern = computed(() => {
  const mitte = (YUP + yLow.value) / 2;
  const liste = Array.from({ length: mS.value }, (_, j) => ({ x: sx(j), y: mitte }));
  if (auf.value) liste.push({ x: sx(mS.value), y: (yLow.value + hand.value[1]) / 2 });
  return liste;
});

/** Das Seil läuft in Echtzeit mit ZIEHTEMPO bis zum Ende; reduced-motion zeigt sofort das Ende. */
function ziehen(): void {
  stoppeZug();
  const ende = props.bis ?? zugMax.value;
  if (zuSchwer.value) {
    zugW.value = 0;
    return;
  }
  if (ruhig) {
    zugW.value = ende;
    return;
  }
  const von = zugW.value >= ende - 1e-9 ? 0 : zugW.value;
  zugW.value = von;
  laeuft.value = true;
  const t0 = performance.now();
  zugUhr = setInterval(() => {
    zugW.value = Math.min(ende, von + (ZIEHTEMPO * (performance.now() - t0)) / 1000);
    if (zugW.value >= ende) stoppeZug();
  }, 16);
}
// nextTick: die Aufgabe ändert Seile und Handweg im selben Takt wie `abspielen`; der Lauf startet danach
watch(
  () => props.abspielen,
  () =>
    void nextTick(() => {
      if (props.art === "wippe" || props.art === "hebel" || props.ohneSeil) return;
      zugW.value = 0;
      ziehen();
    }),
);

const seilArt = computed(() => props.art !== "wippe" && props.art !== "hebel");
const pfeilKopf = (x: number, y: number, dx: number, dy: number) => {
  const l = Math.hypot(dx, dy) || 1;
  const ux = dx / l;
  const uy = dy / l;
  return `M${x - 6 * ux + 3.5 * uy} ${y - 6 * uy - 3.5 * ux} L${x} ${y} L${x - 6 * ux - 3.5 * uy} ${y - 6 * uy + 3.5 * ux}`;
};
const hoehe = computed(() => (seilArt.value ? 262 : props.art === "hebel" ? 236 : 210));
const beschreibung = computed(() => props.name);
const kisteText = computed(() => (props.masse !== undefined ? `${zahl(props.masse)} kg` : `${zahl(lastW.value)} N`));

/** „=“ bei einem Wert, der auf zwei Stellen genau ist, sonst „≈“ (gerundet). */
const gl = (x: number): string => (Math.abs(Math.round(x * 100) - x * 100) < 1e-6 ? "=" : "≈");

const rechnung = computed<string[]>(() => {
  if (props.art === "wippe") {
    const z = [
      `${namen.value[0]}: ${zahl(massL.value)} kg · Platz ${platzL.value} = ${zahl(massL.value * platzL.value)}`,
    ];
    const k = zweitesKind.value;
    if (k) {
      z.push(`${k.name}: ${zahl(k.m)} kg · Platz ${k.p} = ${zahl(k.m * k.p)}`);
      z.push(`Links zusammen: ${zahl(momentL.value)}`);
    }
    if (rechtsDa.value)
      z.push(`${namen.value[1]}: ${zahl(massR.value)} kg · Platz ${platzR.value} = ${zahl(momentR.value)}`);
    return z;
  }
  if (props.art === "hebel") {
    const z = lasten.value.map((l) => `Last · Lastarm: ${zahl(l.L)} N · ${zahl(l.a, 2)} m = ${zahl(l.L * l.a, 2)} N·m`);
    if (lasten.value.length > 1) z.push(`Links zusammen: ${zahl(momentL.value, 2)} N·m`);
    if (kraftW.value !== undefined)
      z.push(
        `Kraft · Kraftarm: ${zahl(kraftW.value)} N · ${zahl(armKraft.value, 2)} m = ${zahl(momentR.value, 2)} N·m`,
      );
    return z;
  }
  const n = nS.value;
  const p = pl.value;
  const arbeit = zg("arbeit")
    ? [
        `Kraft · Weg an der Hand: ${zahl(zugKraft.value, 1)} N · ${zahl(zugW.value, 2)} m = ${zahl(zugKraft.value * zugW.value, 1)} N·m`,
        `Kraft · Weg an der Kiste: ${zahl(lastW.value)} N · ${zahl(hub.value, 2)} m ${gl(hub.value)} ${zahl(lastW.value * hub.value, 1)} N·m`,
      ]
    : [];
  return [
    `Zugkraft = Last : Seile = ${zahl(lastW.value)} N : ${n} = ${zahl(zugKraft.value, 1)} N`,
    `Handweg = ${zahl(zugW.value, 2)} m, Hubhöhe = Handweg : Seile = ${zahl(zugW.value, 2)} m : ${n} ${gl(hub.value)} ${zahl(hub.value, 2)} m`,
    ...arbeit,
    `Seile, die die Kiste tragen: ${n}. Rollen: ${p.rollenOben} oben, ${p.rollenUnten} unten${p.aufbau === "umlenk" ? ", dazu eine Umlenkrolle" : ""}.`,
  ];
});
const status = computed(() => {
  if (props.art === "wippe" || props.art === "hebel") {
    if (props.art === "hebel" && kraftW.value === undefined) return "";
    return gleichgewicht.value ? "Gleichgewicht: beide Seiten sind gleich." : seiteText.value;
  }
  if (props.ohneSeil) return "";
  return zuSchwer.value
    ? `Das Kind schafft die Last nicht: Es braucht ${zahl(zugKraft.value, 1)} N, es hat höchstens ${zahl(props.maxZug ?? 0)} N.`
    : "";
});
</script>

<template>
  <div class="wandler">
    <svg :viewBox="`0 0 320 ${hoehe}`" role="img" :aria-label="beschreibung">
      <!-- Wippe und Hebel -->
      <g v-if="!seilArt">
        <path :d="`M${PX - 16} ${PY + 50} H${PX + 16} L${PX} ${PY + 4} Z`" class="stuetze" />
        <line
          :x1="PX - (art === 'hebel' ? 22 : 40)"
          :y1="PY + 50"
          :x2="PX + (art === 'hebel' ? 22 : 40)"
          :y2="PY + 50"
          class="boden"
        />
        <line
          v-if="art === 'wippe' && !rechtsDa"
          :x1="PX + 125"
          :y1="PY + 50"
          :x2="PX + 160"
          :y2="PY + 50"
          class="boden"
        />
        <line :x1="pt(-140)[0]" :y1="pt(-140)[1]" :x2="pt(140)[0]" :y2="pt(140)[1]" class="balken" />
        <circle :cx="PX" :cy="PY" r="4" class="achse" />

        <template v-if="art === 'wippe'">
          <g v-for="p in 5" :key="'p' + p">
            <text :x="pt(-p * PLATZ, 16)[0]" :y="pt(-p * PLATZ, 16)[1] + 4" text-anchor="middle" class="klein">
              {{ p }}
            </text>
            <text :x="pt(p * PLATZ, 16)[0]" :y="pt(p * PLATZ, 16)[1] + 4" text-anchor="middle" class="klein">
              {{ p }}
            </text>
            <line
              :x1="pt(-p * PLATZ, 0)[0]"
              :y1="pt(-p * PLATZ, 0)[1]"
              :x2="pt(-p * PLATZ, 6)[0]"
              :y2="pt(-p * PLATZ, 6)[1]"
              class="strich"
            />
            <line
              :x1="pt(p * PLATZ, 0)[0]"
              :y1="pt(p * PLATZ, 0)[1]"
              :x2="pt(p * PLATZ, 6)[0]"
              :y2="pt(p * PLATZ, 6)[1]"
              class="strich"
            />
          </g>
          <text :x="PX" :y="PY + 68" text-anchor="middle" class="klein">Platz</text>
          <g v-for="k in kinder" :key="k.key">
            <g
              :transform="`translate(${kindPos(k)[0]} ${kindPos(k)[1]}) rotate(${kindWinkel(k)})`"
              :class="{ geist: k.art === 'geist' }"
            >
              <rect :x="-(5 + k.masse / 12)" y="-22" :width="10 + k.masse / 6" height="22" rx="3" class="kind" />
              <circle cx="0" cy="-29" r="7" class="kind" />
            </g>
            <text
              :x="kindPos(k)[0]"
              :y="kindPos(k)[1] + (k.art === 'steht' ? 16 : -63)"
              text-anchor="middle"
              class="klein"
            >
              {{ k.name }}
            </text>
            <text
              :x="kindPos(k)[0]"
              :y="kindPos(k)[1] + (k.art === 'steht' ? 31 : -48)"
              text-anchor="middle"
              class="klein"
            >
              {{ zahl(k.masse) }} kg
            </text>
            <g v-if="zg('kraefte') && k.art === 'sitzt'">
              <line
                :x1="pt(k.d, 26)[0]"
                :y1="pt(k.d, 26)[1]"
                :x2="pt(k.d, 26)[0]"
                :y2="pt(k.d, 26)[1] + kraftPfeil(kraftVon(k.masse))"
                class="pfeil"
              />
              <path
                :d="pfeilKopf(pt(k.d, 26)[0], pt(k.d, 26)[1] + kraftPfeil(kraftVon(k.masse)), 0, 1)"
                class="pfeil kopf"
              />
              <text :x="pt(k.d, 26)[0] + 5" :y="pt(k.d, 26)[1] + kraftPfeil(kraftVon(k.masse)) / 2 + 4" class="klein">
                {{ zahl(kraftVon(k.masse)) }} N
              </text>
            </g>
          </g>
        </template>

        <template v-else>
          <g v-for="t in hebelTicks" :key="'h' + t.w">
            <line
              :x1="pt(-t.w * hebelPx, t.zahl ? -6 : -4)[0]"
              :y1="pt(-t.w * hebelPx, t.zahl ? -6 : -4)[1]"
              :x2="pt(-t.w * hebelPx, 0)[0]"
              :y2="pt(-t.w * hebelPx, 0)[1]"
              class="strich"
            />
            <line
              :x1="pt(t.w * hebelPx)[0]"
              :y1="pt(t.w * hebelPx)[1]"
              :x2="pt(t.w * hebelPx, t.zahl ? 6 : 4)[0]"
              :y2="pt(t.w * hebelPx, t.zahl ? 6 : 4)[1]"
              class="strich"
            />
            <text
              v-if="t.zahl"
              :x="pt(-t.w * hebelPx, -12)[0]"
              :y="pt(-t.w * hebelPx, -12)[1]"
              text-anchor="middle"
              class="klein"
            >
              {{ zahl(t.w, 2) }}
            </text>
            <text
              v-if="t.zahl"
              :x="pt(t.w * hebelPx, 17)[0]"
              :y="pt(t.w * hebelPx, 17)[1] + 4"
              text-anchor="middle"
              class="klein"
            >
              {{ zahl(t.w, 2) }}
            </text>
          </g>
          <text :x="PX" :y="hoehe - 8" text-anchor="middle" class="klein">Abstand vom Drehpunkt in m</text>
          <!-- Lasten links: jede hängt an ihrem Hebelarm -->
          <g v-for="l in lasten" :key="'l' + l.key">
            <line
              :x1="pt(-l.a * hebelPx)[0]"
              :y1="pt(-l.a * hebelPx)[1]"
              :x2="pt(-l.a * hebelPx)[0]"
              :y2="pt(-l.a * hebelPx)[1] + l.tief"
              class="seil"
            />
            <rect
              :x="pt(-l.a * hebelPx)[0] - 21"
              :y="pt(-l.a * hebelPx)[1] + l.tief"
              width="42"
              height="22"
              class="kiste"
            />
            <text
              :x="pt(-l.a * hebelPx)[0]"
              :y="pt(-l.a * hebelPx)[1] + l.tief + 15"
              text-anchor="middle"
              class="klein"
            >
              {{ zahl(l.L) }} N
            </text>
          </g>
          <!-- Kraft rechts: drückt am Hebelarm nach unten -->
          <line
            :x1="pt(armKraft * hebelPx)[0]"
            :y1="pt(armKraft * hebelPx)[1] - 44"
            :x2="pt(armKraft * hebelPx)[0]"
            :y2="pt(armKraft * hebelPx)[1] - 4"
            class="pfeil"
          />
          <path :d="pfeilKopf(pt(armKraft * hebelPx)[0], pt(armKraft * hebelPx)[1] - 4, 0, 1)" class="pfeil kopf" />
          <text :x="pt(armKraft * hebelPx)[0]" :y="pt(armKraft * hebelPx)[1] - 50" text-anchor="middle" class="klein">
            Kraft {{ kraftW === undefined ? "?" : zahl(kraftW) + " N" }}
          </text>
        </template>
      </g>

      <!-- Rollen und Seile -->
      <g v-else>
        <line x1="30" y1="8" x2="290" y2="8" class="boden" />
        <line x1="40" :y1="GROUND" x2="280" :y2="GROUND" class="boden" />
        <template v-if="ohneSeil">
          <line x1="150" y1="8" x2="150" y2="30" class="strich" />
          <circle cx="150" cy="34" r="4" class="rolle" />
        </template>
        <template v-else>
          <!-- oberer Block -->
          <line :x1="oberBlock.von" y1="8" :x2="oberBlock.von" y2="19" class="strich" />
          <line :x1="oberBlock.bis" y1="8" :x2="oberBlock.bis" y2="19" class="strich" />
          <line :x1="oberBlock.von" y1="19" :x2="oberBlock.bis" y2="19" class="balken" />
          <line
            v-for="r in rollen.filter((x) => x.oben)"
            :key="'so' + r.j"
            :x1="r.x"
            y1="19"
            :x2="r.x"
            :y2="YUP"
            class="strich"
          />
          <line v-if="pl.haken === 'oben'" :x1="sx(0)" y1="19" :x2="sx(0)" :y2="YUP" class="strich" />
          <line v-if="aufbau === 'umlenk'" :x1="UX" y1="8" :x2="UX" :y2="YUP" class="strich" />
          <!-- unterer Block mit Kiste -->
          <line :x1="unterBlock.von" :y1="unterBalken" :x2="unterBlock.bis" :y2="unterBalken" class="balken" />
          <line
            v-for="r in rollen.filter((x) => !x.oben)"
            :key="'su' + r.j"
            :x1="r.x"
            :y1="r.y"
            :x2="r.x"
            :y2="unterBalken"
            class="strich"
          />
          <line v-if="pl.haken === 'unten'" :x1="sx(0)" :y1="yLow" :x2="sx(0)" :y2="unterBalken" class="strich" />
          <line :x1="unterBlock.mitte" :y1="unterBalken" :x2="unterBlock.mitte" :y2="kisteTop" class="seil" />

          <!-- Rollen -->
          <g v-for="r in rollen" :key="'r' + r.j">
            <circle :cx="r.x" :cy="r.y" :r="R" class="rolle" />
            <circle :cx="r.x" :cy="r.y" r="2.5" class="achse" />
          </g>
          <g v-if="aufbau === 'umlenk'">
            <circle :cx="UX" :cy="YUP" :r="R" class="rolle" />
            <circle :cx="UX" :cy="YUP" r="2.5" class="achse" />
          </g>
          <circle v-if="pl.haken === 'oben'" :cx="sx(0)" :cy="YUP" r="3" class="achse" />
          <circle v-else :cx="sx(0)" :cy="yLow" r="3" class="achse" />

          <!-- Seil: alle Stücke gleich dick -->
          <line v-for="j in mS" :key="'s' + j" :x1="sx(j - 1)" :y1="YUP" :x2="sx(j - 1)" :y2="yLow" class="seil" />
          <path v-for="j in mS" :key="'b' + j" :d="bogenPfad(j - 1)" class="seil" />
          <line :x1="start[0]" :y1="start[1]" :x2="hand[0]" :y2="hand[1]" class="seil" />
          <g v-if="zg('kraefte')">
            <g v-for="(z, i) in nummern" :key="'n' + i">
              <rect :x="z.x - 15" :y="z.y - 8" width="12" height="14" class="nummer" />
              <text :x="z.x - 9" :y="z.y + 3" text-anchor="middle" class="klein">{{ i + 1 }}</text>
            </g>
            <text v-if="!auf" :x="start[0] + 8" :y="YUP + 18" class="klein">Zugseil</text>
          </g>

          <!-- Marken alle 0,5 m auf dem Seil zur Hand -->
          <g v-if="zg('marken')">
            <g v-for="(mk, i) in marken" :key="'m' + i">
              <line
                :x1="mk.x - mk.px * 5"
                :y1="mk.y - mk.py * 5"
                :x2="mk.x + mk.px * 5"
                :y2="mk.y + mk.py * 5"
                class="strich"
              />
              <text v-if="mk.text" :x="mk.x + 9" :y="mk.y + 4" class="klein">{{ mk.text }}</text>
            </g>
          </g>
          <rect :x="hand[0] - 7" :y="hand[1] - 5" width="14" height="14" rx="4" class="hand" />
          <g v-if="zg('kraefte')">
            <template v-if="auf">
              <line :x1="hand[0]" :y1="hand[1] - 7" :x2="hand[0]" :y2="hand[1] - 35" class="pfeil" />
              <path :d="pfeilKopf(hand[0], hand[1] - 35, 0, -1)" class="pfeil kopf" />
              <text :x="hand[0] + 10" :y="hand[1] - 25" class="klein">Zug</text>
              <text :x="hand[0] + 10" :y="hand[1] - 10" class="klein">{{ zahl(zugKraft, 1) }} N</text>
            </template>
            <template v-else>
              <line
                :x1="hand[0]"
                :y1="hand[1] + 9"
                :x2="hand[0] + richtungsvektor[0] * 30"
                :y2="hand[1] + 9 + richtungsvektor[1] * 30"
                class="pfeil"
              />
              <path
                :d="
                  pfeilKopf(
                    hand[0] + richtungsvektor[0] * 30,
                    hand[1] + 9 + richtungsvektor[1] * 30,
                    richtungsvektor[0],
                    richtungsvektor[1],
                  )
                "
                class="pfeil kopf"
              />
              <text :x="hand[0] + 10" :y="hand[1] + 24" class="klein">Zug</text>
              <text :x="hand[0] + 10" :y="hand[1] + 39" class="klein">{{ zahl(zugKraft, 1) }} N</text>
            </template>
          </g>

          <!-- Lineale: Handweg rechts, Hubhöhe links -->
          <g v-if="zg('lineale')">
            <g v-if="phi === 0">
              <line x1="302" :y1="handY(0)" x2="302" :y2="handY(zugMax)" class="strich" />
              <g v-for="t in handSkala" :key="'hs' + t.w">
                <line :x1="t.beschriftet ? 296 : 299" :y1="handY(t.w)" x2="302" :y2="handY(t.w)" class="strich" />
                <text v-if="t.beschriftet" x="293" :y="handY(t.w) + 4" text-anchor="end" class="klein">
                  {{ zahl(t.w, 2) }}
                </text>
              </g>
              <line :x1="hand[0] + 8" :y1="hand[1]" x2="302" :y2="hand[1]" class="strich punktiert" />
              <path :d="`M302 ${hand[1]} l8 -5 v10 z`" class="marker" />
            </g>
            <text x="316" :y="auf ? HB0 + 20 : HAND0 - 25" text-anchor="end" class="klein">Handweg</text>
            <text x="316" :y="auf ? HB0 + 35 : HAND0 - 10" text-anchor="end" class="klein">{{ zahl(zugW, 2) }} m</text>
            <line x1="22" :y1="GROUND - KH" x2="22" :y2="hubOben" class="strich" />
            <g v-for="t in hubSkala" :key="'hb' + t.w">
              <line
                x1="22"
                :y1="GROUND - KH - t.w * ps"
                :x2="t.beschriftet ? 28 : 25"
                :y2="GROUND - KH - t.w * ps"
                class="strich"
              />
              <text v-if="t.beschriftet" x="31" :y="GROUND - KH - t.w * ps + 4" class="klein">
                {{ zahl(t.w, 2) }}
              </text>
            </g>
            <line x1="22" :y1="kisteTop" :x2="unterBlock.mitte - KW / 2" :y2="kisteTop" class="strich punktiert" />
            <path :d="`M22 ${kisteTop} l-8 -5 v10 z`" class="marker" />
            <text x="4" :y="hubOben - 29" class="klein">Hubhöhe</text>
            <text x="4" :y="hubOben - 14" class="klein">{{ zahl(hub, 2) }} m</text>
          </g>
          <g v-if="ziel !== undefined">
            <line
              x1="4"
              :y1="GROUND - KH - ziel * ps"
              :x2="unterBlock.mitte - KW / 2"
              :y2="GROUND - KH - ziel * ps"
              class="strich punktiert"
            />
            <text x="4" :y="GROUND - KH - ziel * ps - 20" class="klein">Ziel</text>
            <text x="4" :y="GROUND - KH - ziel * ps - 5" class="klein">{{ zahl(ziel, 2) }} m höher</text>
          </g>
        </template>
        <rect :x="unterBlock.mitte - KW / 2" :y="kisteTop" :width="KW" :height="KH" class="kiste" />
        <text :x="unterBlock.mitte" :y="kisteTop + 22" text-anchor="middle" class="klein">{{ kisteText }}</text>
        <g v-if="maxZug !== undefined">
          <rect x="204" y="190" width="110" height="34" class="schild" />
          <text x="210" y="204" class="klein">Kind: höchstens</text>
          <text x="210" y="219" class="klein">{{ zahl(maxZug) }} N</text>
        </g>
      </g>
    </svg>

    <div class="regler">
      <label v-if="st('massLinks')">
        <span
          >{{ namen[0] }}: <b>{{ zahl(massL) }}</b> kg</span
        >
        <input v-model.number="massL" type="range" min="10" max="70" step="1" />
      </label>
      <label v-if="st('platzLinks')">
        <span
          >Platz von {{ namen[0] }}: <b>{{ platzL }}</b></span
        >
        <input v-model.number="platzL" type="range" min="1" max="5" step="1" />
      </label>
      <label v-if="st('massRechts')">
        <span
          >{{ namen[1] }}: <b>{{ zahl(massR) }}</b> kg</span
        >
        <input v-model.number="massR" type="range" min="10" max="70" step="1" />
      </label>
      <label v-if="st('platzRechts')">
        <span
          >Platz von {{ namen[1] }}: <b>{{ platzR }}</b></span
        >
        <input v-model.number="platzR" type="range" min="1" max="5" step="1" />
      </label>
      <label v-if="st('kraft') && art === 'hebel'">
        <span
          >Kraft: <b>{{ zahl(kraftW ?? 0) }}</b> N</span
        >
        <input v-model.number="kraftW" type="range" min="0" :max="kraftMax" step="1" />
      </label>
      <label v-if="st('last') && art === 'hebel'">
        <span
          >Last: <b>{{ zahl(lastW) }}</b> N</span
        >
        <input v-model.number="lastW" type="range" min="10" max="200" step="5" />
      </label>
      <label v-if="st('last') && art !== 'hebel' && seilArt">
        <span
          >Last: <b>{{ zahl(lastW) }}</b> N</span
        >
        <input v-model.number="lastW" type="range" min="100" max="1200" step="50" />
      </label>
      <label v-if="st('seile') && art === 'flaschenzug'">
        <span
          >Tragende Seile: <b>{{ nS }}</b></span
        >
        <input v-model.number="seileW" type="range" min="1" max="6" step="1" />
      </label>
      <label v-if="st('zug') && seilArt">
        <span
          >Seil ziehen: <b>{{ zahl(zugW, 2) }}</b> m</span
        >
        <input v-model.number="zugW" type="range" min="0" :max="zugMax" step="0.05" @input="stoppeZug" />
      </label>
      <label v-if="st('richtung') && art === 'feste-rolle'">
        <span>Zugrichtung</span>
        <select v-model="richtungW">
          <option value="unten">senkrecht nach unten</option>
          <option value="schraeg">schräg nach unten</option>
        </select>
      </label>
    </div>
    <div v-if="seilArt && !ohneKnopf && st('zug')" class="aktionen">
      <button type="button" @click="ziehen">{{ laeuft ? "Neu starten" : "Seil ziehen" }}</button>
    </div>
    <ul v-if="zg('rechnung')" class="rechnung">
      <li v-for="(z, i) in rechnung" :key="i">{{ z }}</li>
    </ul>
    <p v-if="status" class="status" aria-live="polite">{{ status }}</p>
  </div>
</template>

<style scoped>
.wandler {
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
.balken {
  stroke: currentColor;
  stroke-width: 6;
  stroke-linecap: round;
}
.strich {
  stroke: currentColor;
  stroke-width: 1;
}
.punktiert {
  stroke-dasharray: 3 3;
}
.stuetze {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2;
}
.achse {
  fill: currentColor;
}
.klein {
  font-size: 12px;
  fill: currentColor;
}
.kind {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2;
}
.geist {
  opacity: 0.7;
}
.geist .kind {
  stroke-dasharray: 3 3;
}
.kiste {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2;
}
.schild {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 1;
  stroke-dasharray: 4 2;
}
.rolle {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2;
}
.seil {
  stroke: var(--page-accent);
  stroke-width: 2;
  fill: none;
}
.seil.tragend {
  stroke-width: 3.5;
}
.nummer {
  fill: var(--page-surface);
}
.hand {
  fill: var(--page-surface);
  stroke: currentColor;
  stroke-width: 2;
}
.marker {
  fill: currentColor;
}
.pfeil {
  stroke: var(--page-accent);
  stroke-width: 2.5;
  fill: none;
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
.rechnung {
  margin: 0;
  padding-left: 1.25rem;
}
.status {
  margin: 0;
}
</style>
