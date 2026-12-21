<script setup lang="ts">
// Aufgaben am Messgerät. Die Logik steht in MessgeraetAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe:
// sie zeigt das Gerät und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom
// Explainer. Nach „Prüfen“ führen Stoppuhr und Lichtschranke den Vorgang in Echtzeit vor.
import { computed, ref, watch } from "vue";
import Messgeraet from "./Messgeraet.vue";
import { generate } from "./MessgeraetAufgabe.ts";

const props = defineProps<{
  /** Das Gerät der Aufgabe. */
  art: "massband" | "stoppuhr" | "waage" | "kraftmesser" | "lichtschranke";
  /** Die Frage über dem Gerät. Die Zahlen stehen im Gerät, nicht hier. */
  frage: string;
  /** Die Nummer der Aufgabe, die der Explainer gibt. */
  seed: number;
  /** Ob der Explainer die Antwort geprüft hat. */
  checked: boolean;
}>();
const emit = defineEmits<{ answer: [number | undefined] }>();

const task = computed(() => generate(props.seed, props));
// Stoppuhr: zwei Bilder derselben Uhr, beim Start und beim Stopp
const uhren = computed(() => [
  { text: "Beim Start", wert: task.value.geraet.start },
  { text: "Beim Stopp", wert: task.value.geraet.wert },
]);
const text = ref("");
const abspielen = ref(0);
// nach „Prüfen“ läuft der Vorgang in Echtzeit ab
watch(
  () => props.checked,
  (ja) => {
    if (ja) abspielen.value += 1;
  },
);
function eingabe(e: Event): void {
  text.value = (e.target as HTMLInputElement).value;
  const n = Number(text.value.trim().replace(",", "."));
  emit("answer", text.value.trim() === "" || Number.isNaN(n) ? undefined : n);
}
</script>

<template>
  <div class="messgeraet-aufgabe">
    <p>{{ frage }}</p>
    <div v-if="task.geraet.start >= 0" class="zwei-uhren">
      <figure v-for="u in uhren" :key="u.text" class="uhr">
        <figcaption>{{ u.text }}</figcaption>
        <Messgeraet
          :name="`${task.geraet.name} ${u.text}.`"
          art="stoppuhr"
          :wert="u.wert"
          :bereich="task.geraet.bereich"
          ohne-knopf
        />
      </figure>
    </div>
    <Messgeraet
      v-else
      :name="task.geraet.name"
      :art="task.geraet.art"
      :wert="task.geraet.wert"
      :einheit="task.geraet.einheit"
      :bereich="task.geraet.bereich"
      :anfang="task.geraet.anfang"
      :zeige-wert="task.geraet.zeigeWert"
      :abstand="task.geraet.abstand"
      :variante="task.geraet.variante"
      :teilung="task.geraet.teilung"
      :zahlen="task.geraet.zahlen"
      :abspielen="abspielen"
      ohne-knopf
    />
    <!-- für Bildschirmleser: dieselben Angaben wie im Bild -->
    <label class="zahl">
      <span>Deine Antwort in {{ task.einheit }}</span>
      <input type="text" inputmode="decimal" autocomplete="off" :value="text" @input="eingabe" />
    </label>
  </div>
</template>

<style scoped>
.messgeraet-aufgabe {
  display: grid;
  gap: 0.75rem;
}
.zwei-uhren {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
  gap: 0.75rem;
}
.uhr {
  margin: 0;
}
.uhr figcaption {
  font-weight: 600;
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
