<script setup lang="ts">
// Aufgaben am Messgerät. Die Logik steht in MessgeraetAufgabe.ts. Die Komponente ist nur die Eingabe der Aufgabe:
// sie zeigt das Gerät und sendet die Antwort mit `answer`; „Prüfen“, die Rückmeldung und „Neue Aufgabe“ kommen vom
// Explainer. Nach „Prüfen“ führen Stoppuhr und Lichtschranke den Vorgang in Echtzeit vor.
import { lesen } from "./Mechanik.ts";
import { computed, ref, watch } from "vue";
import Messgeraet from "./Messgeraet.vue";
import { angaben, generate } from "./MessgeraetAufgabe.ts";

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
// Stoppuhr und Kraftmesser: zwei Bilder desselben Geräts, vorher und nachher
const uhren = computed(() =>
  task.value.art === "kraftmesser"
    ? [
        { text: "Ohne Last", wert: task.value.geraet.start },
        { text: "Mit dem Körper", wert: task.value.geraet.wert },
      ]
    : [
        { text: "Beim Start", wert: task.value.geraet.start },
        { text: "Beim Stopp", wert: task.value.geraet.wert },
      ],
);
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
  const n = lesen(text.value);
  emit("answer", text.value.trim() === "" || Number.isNaN(n) ? undefined : n);
}
</script>

<template>
  <div class="messgeraet-aufgabe">
    <p>{{ frage }}</p>
    <div v-if="task.geraet.start >= 0" class="zwei-bilder">
      <figure v-for="u in uhren" :key="u.text" class="uhr">
        <figcaption>{{ u.text }}</figcaption>
        <Messgeraet
          :name="`${task.geraet.name} ${u.text}.`"
          :art="task.geraet.art"
          :wert="u.wert"
          :einheit="task.geraet.einheit"
          :bereich="task.geraet.bereich"
          :teilung="task.geraet.teilung"
          :zahlen="task.geraet.zahlen"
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
      :links="task.geraet.links"
      :verzug="task.geraet.verzug"
      :abspielen="abspielen"
      ohne-knopf
    />
    <!-- für Bildschirmleser: dieselben Angaben wie im Bild (Zeigerstand mit Skala, Marken, Gewichtsstücke) -->
    <p class="nur-vorlesen">{{ angaben(task) }}</p>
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
.zwei-bilder {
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
.nur-vorlesen {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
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
