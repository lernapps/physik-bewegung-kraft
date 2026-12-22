<script setup lang="ts">
// Aufgaben zu Weg-Zeit- und Geschwindigkeit-Zeit-Diagrammen. Die Logik steht in DiagrammAufgabe.ts. Die Komponente ist nur
// die Eingabe der Aufgabe: sie zeigt das Diagramm und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue
// Aufgabe“ kommen vom Explainer. Nach „Prüfen“ fährt der Wagen die Bewegung in Echtzeit ab, und das Ergebnis bleibt stehen.
import { lesen } from "./Mechanik.ts";
import { computed, ref, watch } from "vue";
import Diagramm from "./Diagramm.vue";
import { angaben, check, generate } from "./DiagrammAufgabe.ts";
import type { Answer } from "./DiagrammAufgabe.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "weg-ablesen" | "tempo-ablesen" | "zuordnen" | "geschichte" | "beschleunigung-ablesen";
  /** Die Frage über dem Diagramm. */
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
// nach „Prüfen“ fährt der Wagen die Bewegung in Echtzeit ab
watch(
  () => props.checked,
  (ja) => {
    if (ja && richtig.value) abspielen.value += 1;
  },
);
const zeigen = computed(() => (richtig.value ? [...task.value.zeigen, ...task.value.nach] : task.value.zeigen));
const auswahl = (a: string) => {
  wahl.value = a;
  senden(a);
};
function eingabe(e: Event): void {
  text.value = (e.target as HTMLInputElement).value;
  const n = lesen(text.value);
  senden(text.value.trim() === "" || Number.isNaN(n) ? undefined : n);
}
</script>

<template>
  <div class="diagramm-aufgabe">
    <p>{{ frage }}</p>
    <Diagramm
      :name="task.haupt.name"
      :art="task.haupt.art"
      :abschnitte="task.haupt.abschnitte as never"
      :beschleunigung="task.haupt.beschleunigung as never"
      :abschnitt="task.haupt.abschnitt as never"
      :marke="task.haupt.marke as never"
      :marke2="task.haupt.marke2 as never"
      nur-name
      :bis="task.haupt.bis as never"
      :zeigen="zeigen"
      ohne-knopf
      :abspielen="abspielen"
    />
    <p class="nur-vorlesen">{{ angaben(task) }}</p>
    <fieldset v-if="task.eingabe === 'wahl'" class="wahl">
      <legend>Deine Antwort</legend>
      <label v-for="o in task.optionen" :key="o.wert" :class="{ mitbild: o.bild }">
        <input type="radio" :name="`diagramm-wahl-${art}`" :checked="wahl === o.wert" @change="auswahl(o.wert)" />
        <span v-if="!o.bild">{{ o.wert }}) {{ o.text }}</span>
        <span v-else>{{ o.text }}</span>
        <Diagramm
          v-if="o.bild"
          :name="o.bild.name"
          :art="o.bild.art"
          :abschnitte="o.bild.abschnitte as never"
          :klein="true as never"
          :beschriftung="o.bild.beschriftung as never"
          :vmax="o.bild.vmax as never"
          nur-name
          :zeigen="['raster']"
          ohne-knopf
        />
      </label>
    </fieldset>
    <label v-else class="zahl">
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
.diagramm-aufgabe {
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
.wahl label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2.75rem;
}
.wahl label.mitbild {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  padding: 0.25rem 0;
}
.wahl label.mitbild > :last-child {
  grid-column: 1 / -1;
  min-width: 0;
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
