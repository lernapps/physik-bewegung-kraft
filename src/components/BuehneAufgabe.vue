<script setup lang="ts">
// Aufgaben an der Bewegungsbühne. Die Logik steht in BuehneAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe:
// sie zeigt die Bühnen und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom
// Explainer.
import { computed, ref } from "vue";
import Bewegungsbuehne from "./Bewegungsbuehne.vue";
import { generate, weiteVon } from "./BuehneAufgabe.ts";
import type { Answer } from "./BuehneAufgabe.ts";
import { zahl } from "./Mechanik.ts";

const props = defineProps<{
  /** Die Art der Aufgabe. */
  art: "spuren";
  /** Die Frage über den Bühnen. */
  frage: string;
  /** Die Nummer der Aufgabe, die der Explainer gibt. */
  seed: number;
  /** Ob der Explainer die Antwort geprüft hat. */
  checked: boolean;
}>();
const emit = defineEmits<{ answer: [Answer | undefined] }>();

const task = computed(() => generate(props.seed, props));
const weite = computed(() => weiteVon(task.value));
const wahl = ref<Answer | undefined>(undefined);
const auswahl = (a: Answer) => {
  wahl.value = a;
  emit("answer", a);
};
const optionen: { wert: Answer; text: string }[] = [
  { wert: "A", text: "Auto A ist schneller" },
  { wert: "B", text: "Auto B ist schneller" },
  { wert: "gleich", text: "Beide sind gleich schnell" },
];
const spuren = computed(() => [
  { name: "A", s: task.value.a },
  { name: "B", s: task.value.b },
]);
</script>

<template>
  <div class="buehne-aufgabe">
    <p>{{ frage }}</p>
    <div v-for="sp in spuren" :key="sp.name" class="zeile">
      <p class="titel">
        Spur {{ sp.name }}: ein Punkt alle {{ zahl(sp.s.takt) }} s. Lies die Abstände an der Meterskala ab.
      </p>
      <Bewegungsbuehne
        :name="`Auto ${sp.name} mit Bewegungsspur`"
        art="boden"
        form="auto"
        boden="ohne"
        :tempo="sp.s.v"
        :takt="sp.s.takt"
        :dauer="sp.s.takt * 6"
        :weite="weite * 1.08"
        :zeigen="['zeiten', 'lineal']"
        :fertig="true"
        :zug="0"
      />
    </div>
    <fieldset class="wahl">
      <legend>Deine Antwort</legend>
      <label v-for="o in optionen" :key="o.wert">
        <input type="radio" name="spuren" :checked="wahl === o.wert" @change="auswahl(o.wert)" />
        <span>{{ o.text }}</span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped>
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
</style>
