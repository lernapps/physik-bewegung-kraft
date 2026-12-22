<script setup lang="ts">
// Aufgaben an der Bewegungsbühne. Die Logik steht in BuehneAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe:
// sie zeigt die Bühnen und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom
// Explainer. Nach „Prüfen“ führt die Bühne den Vorgang in Echtzeit vor, und das Ergebnis bleibt stehen.
import { lesen } from "./Mechanik.ts";
import { computed, ref, watch } from "vue";
import Bewegungsbuehne from "./Bewegungsbuehne.vue";
import { angaben, check, generate } from "./BuehneAufgabe.ts";
import type { Answer } from "./BuehneAufgabe.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "spuren" | "tempo" | "landepunkt" | "kraft" | "aenderung" | "beschleunigung" | "fall";
  /** Die Frage über den Bühnen. */
  frage: string;
  /** Die Nummer der Aufgabe, die der Explainer gibt. */
  seed: number;
  /** Ob der Explainer die Antwort geprüft hat. */
  checked: boolean;
}>();
const emit = defineEmits<{ answer: [Answer | undefined] }>();

const task = computed(() => generate(props.seed, props));
const wahl = ref<Answer | undefined>(undefined);
const text = ref("");
const abspielen = ref(0);
// die zuletzt gesendete Antwort: Nur eine richtige Antwort sperrt den Tipp und zeigt die Lösung in der Zeichnung.
// Nach einer falschen Antwort bleibt alles offen für einen zweiten Versuch.
const antwort = ref<Answer | undefined>(undefined);
const richtig = computed(() => props.checked && antwort.value !== undefined && check(task.value, antwort.value));
const senden = (a: Answer | undefined) => {
  antwort.value = a;
  emit("answer", a);
};
// eine neue Aufgabe beginnt leer
watch(
  () => props.seed,
  () => {
    wahl.value = undefined;
    text.value = "";
    antwort.value = undefined;
  },
);
// nach „Prüfen“ läuft der Vorgang in Echtzeit ab
watch(
  () => props.checked,
  (ja) => {
    if (ja && richtig.value) abspielen.value += 1;
  },
);
// „ergebnis“ zeigt die Lösung erst nach „Prüfen“
const zeigenVon = (liste: string[]) => liste.filter((z) => z !== "ergebnis" || richtig.value) as never;
const auswahl = (a: string) => {
  wahl.value = a;
  senden(a);
};
function eingabe(e: Event): void {
  text.value = (e.target as HTMLInputElement).value;
  const n = lesen(text.value);
  senden(text.value.trim() === "" || Number.isNaN(n) ? undefined : n);
}
const tipp = (x: number) => {
  text.value = String(x);
  senden(x);
};
</script>

<template>
  <div class="buehne-aufgabe">
    <p>{{ frage }}</p>
    <div v-for="(b, i) in task.buehnen" :key="i" class="zeile">
      <p v-if="task.buehnen.length > 1" class="titel">Spur {{ "ABC"[i] }}</p>
      <Bewegungsbuehne
        :name="b.name"
        :art="b.art"
        :form="b.form"
        :boden="b.boden"
        :ort="b.ort"
        :masse="b.masse"
        :hoehe="b.hoehe"
        :tempo="b.tempo"
        :start="b.start"
        :start-zeit="b.startZeit"
        :zug="b.zug"
        :takt="b.takt"
        :dauer="b.dauer"
        :weite="b.weite"
        :zeigen="zeigenVon(b.zeigen)"
        :fertig="b.fertig"
        :tippen="b.tippen && !richtig"
        :ohne-knopf="true"
        :abspielen="abspielen"
        @tipp="tipp"
      />
    </div>
    <p class="nur-vorlesen">{{ angaben(task) }}</p>
    <fieldset v-if="task.eingabe === 'wahl'" class="wahl">
      <legend>{{ task.art === "spuren" ? "Deine Reihenfolge, das schnellste Auto zuerst" : "Deine Antwort" }}</legend>
      <label v-for="o in task.optionen" :key="o.wert">
        <input type="radio" :name="`buehne-wahl-${art}`" :checked="wahl === o.wert" @change="auswahl(o.wert)" />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
    <label v-else-if="task.eingabe === 'zahl'" class="zahl">
      <span>Deine Antwort in {{ task.einheit }}</span>
      <input type="text" inputmode="decimal" autocomplete="off" :value="text" @input="eingabe" />
    </label>
  </div>
</template>

<style scoped>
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
.buehne-aufgabe {
  display: grid;
  gap: 0.75rem;
}
.titel {
  margin: 0 0 0.25rem;
}
.wahl {
  display: grid;
  gap: 0.25rem;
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
.zahl {
  display: grid;
  gap: 0.25rem;
  max-width: 16rem;
}
.zahl input {
  min-height: 2.75rem;
}
</style>
