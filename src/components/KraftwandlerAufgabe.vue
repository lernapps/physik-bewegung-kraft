<script setup lang="ts">
// Aufgaben am Kraftwandler. Die Logik steht in KraftwandlerAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe:
// sie zeigt die Zeichnung und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom
// Explainer. Nach „Prüfen“ läuft der Vorgang in Echtzeit mit der Antwort der Lernenden: die Wippe schwingt, das Seil
// läuft. Die Lösung steht dabei nicht in der Zeichnung.
import { lesen } from "./Mechanik.ts";
import { computed, ref, useId, watch } from "vue";
import Kraftwandler from "./Kraftwandler.vue";
import { generate } from "./KraftwandlerAufgabe.ts";
import type { Answer, Bild } from "./KraftwandlerAufgabe.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "wippe" | "hebel" | "seile" | "seilweg" | "rolle";
  /** Die Frage über der Zeichnung. */
  frage: string;
  /** Die Nummer der Aufgabe, die der Explainer gibt. */
  seed: number;
  /** Ob der Explainer die Antwort geprüft hat. */
  checked: boolean;
}>();
const emit = defineEmits<{ answer: [Answer | undefined] }>();

const gruppe = useId();
const task = computed(() => generate(props.seed, props));
const wahl = ref<Answer | undefined>(undefined);
const text = ref("");
const abspielen = ref(0);
// nach „Prüfen“ läuft der Vorgang in Echtzeit ab
watch(
  () => props.checked,
  (ja) => {
    if (ja) abspielen.value += 1;
  },
);
const zahlAntwort = computed(() => (typeof wahl.value === "number" ? wahl.value : undefined));

/** Die Zeichnung: vor „Prüfen“ offen, danach mit der Antwort der Lernenden. */
const bild = computed<Bild>(() => {
  const b = task.value.bild;
  const a = zahlAntwort.value;
  const ja = props.checked && a !== undefined;
  const zugMax = b.zugMax ?? 2;
  switch (props.art) {
    case "wippe":
      return { ...b, rechtsDa: ja, platzRechts: a ?? 3, wahlPlatz: a };
    case "hebel":
      return { ...b, kraft: ja ? a : undefined };
    case "seile":
      return {
        ...b,
        seile: ja ? Math.min(6, Math.max(1, Math.round(a))) : 6,
        bis: 1.5,
        zeigen: ja ? ["lineale", "marken"] : [],
      };
    case "seilweg":
      return { ...b, bis: ja ? Math.min(zugMax, Math.max(0, a)) : zugMax };
    default:
      return { ...b, bis: 1.5 };
  }
});

const auswahl = (a: string | number) => {
  wahl.value = a;
  emit("answer", a);
};
function eingabe(e: Event): void {
  text.value = (e.target as HTMLInputElement).value;
  const n = lesen(text.value);
  const ok = text.value.trim() !== "" && Number.isFinite(n);
  wahl.value = ok ? n : undefined;
  emit("answer", ok ? n : undefined);
}
const beschriftung = computed(() => {
  if (props.art === "seile") return "Deine Antwort: Zahl der tragenden Seile";
  return `Deine Antwort in ${task.value.einheit}`;
});
</script>

<template>
  <div class="wandler-aufgabe">
    <p>{{ frage }}</p>
    <Kraftwandler
      :name="bild.name"
      :art="bild.art"
      :mass-links="bild.massLinks as never"
      :platz-links="bild.platzLinks as never"
      :mass-rechts="bild.massRechts as never"
      :platz-rechts="bild.platzRechts as never"
      :rechts-fehlt="bild.rechtsDa === (false as never)"
      :wahl-platz="bild.wahlPlatz as never"
      :last="bild.last as never"
      :hebelarm-last="bild.hebelarmLast as never"
      :hebelarm-kraft="bild.hebelarmKraft as never"
      :kraft="bild.kraft as never"
      :seile="bild.seile as never"
      :zug-max="bild.zugMax as never"
      :ziel="bild.ziel as never"
      :max-zug="bild.maxZug as never"
      :richtung="bild.richtung as never"
      :bis="bild.bis as never"
      :abspielen="abspielen"
      :ohne-knopf="true"
      :zeigen="bild.zeigen as never"
    />
    <fieldset v-if="task.eingabe === 'platz'" class="wahl reihe">
      <legend>Auf welchen Platz setzt sich Ben?</legend>
      <label v-for="p in 5" :key="p">
        <input type="radio" :name="gruppe" :checked="wahl === p" @change="auswahl(p)" />
        <span>Platz {{ p }}</span>
      </label>
    </fieldset>
    <fieldset v-else-if="task.eingabe === 'wahl'" class="wahl">
      <legend>Deine Antwort</legend>
      <label v-for="o in task.optionen" :key="o.wert">
        <input type="radio" :name="gruppe" :checked="wahl === o.wert" @change="auswahl(o.wert)" />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
    <label v-else class="zahl">
      <span>{{ beschriftung }}</span>
      <input type="text" inputmode="decimal" autocomplete="off" :value="text" @input="eingabe" />
    </label>
  </div>
</template>

<style scoped>
.wandler-aufgabe {
  display: grid;
  gap: 0.75rem;
}
.wahl {
  display: grid;
  gap: 0.25rem;
  border: 1px solid var(--page-border);
  border-radius: 0.25rem;
  padding: 0.5rem 0.75rem;
}
.wahl.reihe {
  grid-auto-flow: row;
  grid-template-columns: repeat(auto-fit, minmax(5.5rem, 1fr));
}
.wahl label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}
.zahl {
  display: grid;
  gap: 0.25rem;
  max-width: 16rem;
}
.zahl input {
  min-height: 2.75rem;
}
</style>
