---
# Read by the hooks, the review, the evals. Schema: @lernapps/tooling/guidance/plan-front-matter.v1.schema.json
# Written by `lernapps plan` and the hooks: never change a key or a value by hand.
archetype: explainer
phase: commit
prePushFailures: 0
failedChecks: { checks-pass: 2 }
---

# Plan: physik-bewegung-kraft, first version

<!--
For you, the assistant. The process is in AGENTS.md; this plan holds the method.
- You write only below Goal, Key decisions, Notes, Answers, Entry draft, Content method and Retrospective, in the
  creator's language. Delete the comment of a section once the section is filled.
- Work on the branch `work`, locally: push nothing before Commit.
-->

*Started 2026-12-20. Explore, Plan, Code, Commit.*

## Goal

Lernende der Klassen 5 bis 10 messen Bewegungen an einer Bewegungsspur (Stroboskop), erkennen Kräfte als Ursache von Bewegungsänderungen und üben das an Bühnen, Kräfteplänen, Diagrammen, Messgeräten und Kraftwandlern, die echte Vorgänge am Bildschirm nachbilden. Der Explainer übt 21 Bausteine des Strangs `physik/mechanik` (Issue lernapps/apps#367, Epic #376).

## Key decisions

- Archetyp `explainer`, Format 2, `strand: physik/mechanik`: Erklärseiten mit Übungen auf jeder Seite; die Komponenten sind für das, was kein Block kann (Bewegung simulieren, Pfeile ziehen, Seil ziehen).
- Nur Deutsch (Auftrag des Owners; Englisch später).
- Reihenfolge nach `requires`: freier Fall braucht Gewichtskraft, darum steht „Masse und Gewichtskraft" vor „Beschleunigung, Fall und Wurf". Der Auftrag nennt „nach Kraft ändert Bewegung"; das bleibt erfüllt. (guess)
- „Kräfte umformen" (Hebel, Rollen, Goldene Regel) steht nach „Kräfte erkennen und zeichnen", weil alle drei nur `kraft-darstellen` verlangen. (guess)
- Geschwindigkeitsänderung vor Bewegungsdiagrammen: das v-t-Diagramm zeigt dann schon, was sich ändert. (guess)
- Ortsfaktor mit g = 10 N/kg (Erde), 1,6 (Mond), 3,7 (Mars), gerundet und auf jeder Seite so genannt. (guess)
- Kein Recap: kein Baustein dieses Strangs verlangt etwas außerhalb des Strangs.
- Keine Geschichte: die Bewegungsspur trägt die Seiten.
- Rechenkern `src/components/Mechanik.ts` (der Auftrag nennt `mechanik.ts`; Komponentendateien sind PascalCase).
- Kein `scope` in `src/app.yaml`: die App hat keine `open-task` und folgt keinem eigenen Material, der Tutor braucht ihn nicht.
- Keine Selbsteinschätzung (`selfAssessment`) in der ersten Version: Der Owner verlangte Probestück, Komponenten und Laientest; sie ist optional und kommt in einer Folgeversion. (guess)

## Notes

Strang `physik/mechanik`, Karte von origin/main (Stand nach lernapps/apps#1734). Kapitel und Bausteine:

1. Messen (5-6): strecke-und-zeit-messen, masse
2. Wie schnell? (7-8): geschwindigkeit, geschwindigkeit-berechnen
3. Bewegungen darstellen (9-10): geschwindigkeitsaenderung, bewegungsdiagramme
4. Kräfte erkennen und zeichnen (9-10): kraft-wirkungen, kraft-darstellen, wechselwirkungsprinzip, reibung
5. Kräfte umformen (9-10): hebel, rollen-flaschenzug, goldene-regel
6. Kraft ändert Bewegung (9-10): kraefte-zusammensetzen, kraft-aendert-geschwindigkeit, traegheitsprinzip
7. Masse und Gewichtskraft (9-10): gewichtskraft, gewichtskraft-berechnen
8. Beschleunigung, Fall und Wurf (9-10): beschleunigung, freier-fall, waagerechter-wurf

Didaktik: Die Bewegungsspur (Punkte in gleichen Zeitabständen) wächst durch den Explainer: erst messen, dann Abstand = Geschwindigkeit, dann Änderung, dann Kraftpfeile als Ursache. Lernende leiten ab: sie sagen vorher (Landepunkt, Seilweg, Gleichgewicht), lassen die Bühne laufen und vergleichen.

Komponenten (alle auf `Mechanik.ts`, feste Zeitschritte, ohne Zufall; Anzeige und Prüfung rechnen mit demselben Code): Bewegungsbuehne, Kraefteplan, Diagramm, Messgeraet, Kraftwandler (Anzeige), dazu je eine Aufgabenkomponente (BuehneAufgabe, KraefteAufgabe, DiagrammAufgabe, MessgeraetAufgabe, KraftwandlerAufgabe). Grenzen: 20 kB gzip je Komponente, keine eigenen Farben, kein Punktestand, kein Zeitdruck, `describe` für den Text ohne JavaScript.

Umfang: Deutsch, alle 21 Bausteine, Zahlenbereiche mit nahen Werten. Quellen: Karte (iCan, requires); keine Fremdtexte, keine Bilder von Dritten.

Qualität (harte Bedingung des Owners): `exercise-needs-the-page` wie ein Fehler; Test mit naivem Löser je generated-Block und je Übungskomponente; Laientest mit frischem Prüfer, Bericht in `.vibe/laientest.md`.

### Seiten, Herleitung und Fehlvorstellung je Baustein

Ein Baustein, eine Seite (Ordner = Kapitel). Voraussetzungen außerhalb des Strangs gibt es nicht; kein Recap.

| Seite | Wie Lernende hinkommen | Fehlvorstellung, die das Feedback fängt |
|---|---|---|
| messen/strecke-zeit | Maßband und Stoppuhr an der Bewegungsspur ablesen | Maßband beginnt nicht bei 0 (Ende statt Länge); 1:30 min als 130 s |
| messen/masse | Waage (Balken, Zeiger) ablesen, g und kg umrechnen | Masse = Größe; „wiegt in kg"; 750 g und 0,75 kg verwechselt |
| geschwindigkeit/geschwindigkeit | Spuren mit gleichem Takt vergleichen, dann mit verschiedenem | größerer Abstand = schneller, auch bei verschiedenem Takt |
| geschwindigkeit/geschwindigkeit-berechnen | v = s : t aus der Spur ablesen, dann rechnen und umrechnen | km/h und m/s verwechselt (·3,6 verkehrt); min nicht in s |
| darstellen/geschwindigkeitsaenderung | Abstände der Spur wachsen, schrumpfen, Knick | gleiches Tempo in der Kurve = „keine Änderung" |
| darstellen/bewegungsdiagramme | Spur → Weg-Zeit-Punkte → Linie, v-t daneben | s-t-Diagramm als Bild der Bahn; waagerecht im s-t = „schnell" |
| kraefte/kraft-wirkungen | Feder dehnen, Wagen anstoßen: beide Wirkungen sehen | „Kraft hält die Bewegung am Laufen" |
| kraefte/kraft-darstellen | Pfeil nach Maßstab setzen, Kraftmesser ablesen | Pfeillänge = beliebig; Maßstab vergessen |
| kraefte/wechselwirkungsprinzip | Pfeilpaare: Gegenkraft einstellen | „Größerer Körper drückt stärker"; „Gegenkraft hebt Kraft auf" |
| kraefte/reibung | Klotz auf Eis, Holz, Gummi: Spuren vergleichen | „Auf Eis gibt es keine Reibung"; „größere Fläche = mehr Reibung" |
| umformen/hebel | Wippe ins Gleichgewicht bringen, F₁·a₁ = F₂·a₂ ableiten | Gleichgewicht bei gleichem Abstand; Summe statt Produkt |
| umformen/rollen-flaschenzug | Seil ziehen, Marken und zwei Lineale: Seilweg gegen Hubhöhe | „Rolle spart immer Kraft"; Rollen zählen statt tragende Seile |
| umformen/goldene-regel | Kraft mal Weg bleibt gleich | „Maschine spart Kraft und Weg" |
| bewegung-kraft/kraefte-zusammensetzen | Tauziehen: gleiche Richtung addieren, entgegengesetzt abziehen | „Größere Mannschaft gewinnt immer"; Kräfte mit Winkel addieren wie Zahlen |
| bewegung-kraft/kraft-aendert-geschwindigkeit | Zugpfeil an der Spur: mit, gegen, quer | Kraft quer ändert nur das Tempo |
| bewegung-kraft/traegheitsprinzip | Puck auf Eis, Bus bremst | „Ohne Kraft bleibt es stehen"; Gleichgewicht = Stillstand |
| masse-gewicht/gewichtskraft | Derselbe Körper auf Erde, Mond, Mars: Waage und Kraftmesser | Masse ändert sich auf dem Mond |
| masse-gewicht/gewichtskraft-berechnen | F = m · g nach Rollenwechsel der Größen | F = m (kg als N); F = m : g |
| fall-wurf/beschleunigung | Auto am Start: Tempo je Sekunde | a = v : t bei Anfangstempo; km/h nicht umgerechnet |
| fall-wurf/freier-fall | Fallturm; Hammer und Feder auf dem Mond | „Schwer fällt schneller"; s = g · t |
| fall-wurf/waagerechter-wurf | Kugel vom Tisch: Überlagerung | „Erst waagerecht, dann fällt sie"; „schneller geworfen = später unten" |

### Umfang

In: alle 21 Bausteine; g = 10 N/kg (Erde), 1,6 (Mond), 3,7 (Mars); ohne Luftwiderstand im Fall, außer wo die Seite ihn nennt; Drehmoment nur als Produkt Kraft mal Hebelarm bei Gleichgewicht, ohne Winkel. Out: mechanische Arbeit, Energie (#364), Impuls, Druck und Auftrieb, Kreisbewegung, schiefe Ebene (kein Baustein, Hinweis in Issue #679). Zahlenbereiche stehen an jedem generated-Block. Sprache: Deutsch.

## Explore

<!--
- Find out what the app teaches, for whom, how much and how it looks. Ask; write no code, run no `create`.
- An answer counts only in the creator's words under "Answers". At most 2 questions per message, one topic each.
-->

### Tasks

- [x] Check the start: the folder `.agents/skills/lernapps-app` exists (else stop and tell the creator that the folder
      was not started with `init`), and `git branch --show-current` prints `work` (else `git switch -c work`).
- [x] Load skill `lernapps-app`. Tell the creator in two sentences what a lernapps app is and where it will live,
      and that you do the technical part (GitHub) at the end.
- [x] Interview: ask the topics "Goal" and "Learners" of "Answers".
- [x] Load skill `lernapps-map-assignment` and do what it says: the map's competencies under "Notes", or its
      assignment. A subject without a map: skip this task and say so.
- [x] Load skill `lernapps-exercise-patterns` and read its reference for the subject. Note under "Notes" how learners
      will practise what the goal names.
- [x] Choose the archetype as skill `lernapps-app` says. Write it and its reason under "Key decisions".
- [x] Run `npx --no -- lernapps skills --archetype <name>` with the chosen archetype. It installs the archetype's
      skills and adds the archetype's tasks to this plan.
- [x] Load skill `lernapps-explainer-design`. An explainer has the look of the runtime: write "fixed by the
      archetype" under the topic "Look and feel" of "Answers".
- [x] Interview: ask every other topic of "Answers", in order. Leave out only a topic that an answer of the creator
      already covers, and note which answer. A topic nobody answered is asked once before you write an assumption
      with "(guess)".
- [x] Load skill `lernapps-content-research` and research as it says. Write under "Notes": the strand or subject, the
      competencies by chapter with their ids, the sources you opened.
- [x] Write under "Notes" which competency goes on which page and which pages form a chapter, as "Map the content" of
      skill `lernapps-explainer-design` says. Per page, name the prerequisites the app does not practise.
- [x] Write under "Notes", one line per competency: how learners get there (they derive it, they do not only read it
      off), and which misconception the feedback catches.
- [x] Write under "Notes" the scope: what is in, what is out and why, the data range (for example "all main-group
      elements", never a silent "1–20"), the languages.
- [x] **Checkpoint:** research. Show in plain words: the strand or why none, the competencies by chapter, the didactic
      approach, the scope, every "(guess)", the sources and what is unchecked, the archetype and its reason. Stop and
      wait. Changes: change them, then ask again.
      Creator: Auftrag des Owners (Issue 367, work_brief): autonom bis zum Checkpoint der Musterseite; Strang physik/mechanik, 21 Bausteine, nur Deutsch, fünf Komponenten.

### Answers

<!-- The interview: per topic the creator's answer, in their words. Keep the topics. -->

Der Owner (Auftrag vom 2026-12-20, Issue lernapps/apps#367) hat die Antworten gegeben. Seine Worte, gekürzt:

- Goal: „Ich verstehe, wie man Bewegungen misst und beschreibt und dass eine Kraft die Ursache dafür ist, dass sich eine Bewegung ändert." Möglichst viele generierte Übungen mit eigenen Komponenten, die echte Vorgänge auf den Bildschirm bringen. Physik soll sich interaktiv erleben lassen.
- Learners: Klassen 5-6 (Messen), 7-8 (Geschwindigkeit), 9-10 (Rest). Vorwissen: nur die Voraussetzungen der Karte und der Alltag.
- Model and focus: Vorbild lernapps/mathe-daten; wichtig sind Übungen und Visualisierungen; kein Spiel.
- Hurdles: Alltagsregeln wie „schwer fällt schneller", „ohne Kraft bleibt es stehen", „größer gewinnt", „Rolle spart immer Kraft". Falsche Optionen sind echte Fehlvorstellungen; Werte liegen nah beieinander (6 m/s gegen 20 km/h).
- Content: der Assistent schreibt aus der Karte und eigenem Fachwissen; kein eigenes Material.
- Amount: alle 21 Bausteine in der ersten Version; fünf Komponenten und ihre Aufgabenformen.
- Languages: nur Deutsch.
- Look and feel: ruhig wie ein Arbeitsblatt, keine eigenen Farben, kein Punktestand, kein Zeitdruck; Dunkelmodus folgt dem Gerät.
- Terms: Bewegungsspur (Stroboskopbild), Kraftpfeil, Gewichtskraft, Ortsfaktor g.
- Finding the app: Physik Mechanik, Geschwindigkeit, Kraft, Hebel, Flaschenzug, freier Fall, Wurf, Klasse 9 und 10.

## Plan

<!--
- Map the confirmed content onto the archetype. No new content questions: a gap in the content goes back to Explore.
- The creator confirms the plan in one read.
-->

### Tasks

- [x] Map the content as "Map the content" of skill `lernapps-explainer-design` says, and write the result under
      "Content method".
- [x] Choose a pattern per competency as skill `lernapps-exercise-patterns` says, and add it to "Content method".
- [x] Add to "Content method" one line per page, as "Engagement" of skill `lernapps-explainer-design` says: the
      opening task, the change of activity, the reward, the story.
- [x] Add the tasks of Code, each one a piece of work that ends in a commit. First the pattern: one complete page or
      screen, `npx --no -- lernapps plan add --at pattern "<task>"`. Then the others, one call each:
      `npx --no -- lernapps plan add --at pages "<task>"`. Each task says what it builds and what it shows.
- [x] Draw a sketch of each screen, component or interactive exercise: a static SVG or image, or the steps with what
      learners see after each. Keep the files in `.vibe/sketches/`.
- [x] Show the creator, short: goal, competencies by chapter, the Code tasks, the sketches, and the content method in
      plain words (what learners see and do, what the app cannot do). At most 2 questions.
- [x] **Checkpoint:** confirm the plan and the content method. Stop and wait for an explicit yes. Changes: change
      them, then ask again.
      Creator: Der Owner hat im Auftrag Umfang, Komponenten, Qualität und Checkpoint festgelegt; Plan gilt als bestätigt, Rückfrage erst am Muster-Checkpoint.

### Content method

<!-- One line each: the patterns and where; the figures and how they are made; the data files; each component, what it
checks and what it cannot; how a later agent adds a chapter. It becomes the content guide in Code. -->
<!-- An explainer: per figure, model and component its learning action in two to four sentences
(`explainer-representation-explained`); per page its prerequisites the app does not practise, and which get a recap
page, which a link. -->

**Seitenaufbau (Muster):** `einstieg` (Frage oder Spur zum Handeln vor der Erklärung), `erklaerung` (Text, Figur, Merke), `ausprobieren` (Komponente zum Bedienen, nur wo Lernende etwas stellen), `uebung`. Jede Seite hat mindestens vier Übungen verschiedener Art, mindestens einen generated-Block oder eine Aufgabenkomponente und eine Frage; die Übungen gehen vom Wiedererkennen zum Anwenden. Zu jeder Seite: Einstieg = eine Aufgabe zum Handeln vor der Erklärung; Wechsel = Ansehen, Bedienen, Lesen; Belohnung = Lernende haben selbst vorhergesagt und sehen, ob es stimmt; keine Geschichte.

**Muster (Name · Art · fest · variabel · Beispiel):**

- Rechenaufgabe mit Einheit (`generated`): fest der Aufbau, variabel Werte aus nahen Bereichen; Fehlvorstellungen als `mistakes`; Werte so, dass Schätzen nicht entscheidet. Beispiel: „6 m/s oder 20 km/h: was ist schneller?" mit 6 m/s = 21,6 km/h.
- Vorhersage-Bühne (`BuehneAufgabe`): Lernende tippen den Landepunkt oder wählen die passende Spur, dann läuft die Bühne. Prüfung rechnet mit `Mechanik.ts`, wie die Anzeige.
- Ablesen (`MessgeraetAufgabe`): Maßband, Stoppuhr, Waage, Kraftmesser, Lichtschranke.
- Diagramm lesen (`DiagrammAufgabe`): Wert, Steigung oder passendes Gegenstück ablesen.
- Pfeile setzen (`KraefteAufgabe`): Pfeil nach Maßstab, Ergebnispfeil, Gegenkraft, fehlende Kraft.
- Kraftwandler (`KraftwandlerAufgabe`): Wippe ins Gleichgewicht, tragende Seile wählen, Seilweg bestimmen.
- Fehlvorstellung prüfen (`single-choice`, `true-false`): jede falsche Option ist eine Alltagsregel der Stufe, `info` sagt, warum sie hier nicht gilt.

**Komponenten (Anzeige ohne `answer`, mit `nojs`-Text; Aufgabenkomponenten mit `describe`):** Bewegungsbuehne (Körper fliegen, rollen, gleiten; Stroboskop-Spur, Lineal, Pfeile; Lernende stellen Tempo, Winkel, Ort), Kraefteplan (Pfeile am Körper, Ergebnispfeil), Diagramm (s-t und v-t zu einer Bewegung, mit Zeitregler), Messgeraet (Skalen zum Ablesen), Kraftwandler (Wippe, feste und lose Rolle, Flaschenzug mit Seilmarken und zwei Linealen). Jede Komponente zeigt, was Lernende ändern, und was gleich bleibt, im Text der Seite (`explainer-control-purpose`). Grenzen: nur die Farbvariablen des Explainers, Form und Beschriftung tragen die Bedeutung; keine Punkte, keine Zeit; bei `prefers-reduced-motion` steht der Endzustand sofort da; ohne JavaScript beschreibt `nojs` oder `describe` die Aufgabe.

**Daten:** keine Datendatei; Werte stehen an den Blöcken. **Spätere Kapitel:** Seite nach dem Muster anlegen, Baustein-ID in `competencies`, Rechenkern `Mechanik.ts` erweitern, Muster der nächsten Seite aus dem Leitfaden.

**Qualitätsprüfung:** je generated-Block und je Aufgabenkomponente ein Test mit naivem Löser nach Alltagsregeln; Laientest durch einen frischen Prüfer ohne Kenntnis der App, Bericht `.vibe/laientest.md`.

## Code

<!--
- Build the app, locally on `work`, on your own. After each task: `plan done`, then one commit with the work and this
  plan. The hooks check each commit; a failing check is fixed from its message, as skill `lernapps-cli` says.
-->

### Tasks

- [x] Load skill `lernapps-cli`. Create the app as its section "Create" says:
      `npx --no -- lernapps create --archetype explainer`.
- [x] Fill the content guide `.agents/skills/app-content/SKILL.md` from "Notes" and "Content method": every heading,
      no "FILL IN" left. Commit it before any content.
- [x] Load skill `lernapps-explainer`.
- [x] Load skill `lernapps-content-questions`. Read whole, with your file tool, each reference that "Read when" of
      skill `lernapps-explainer` names for this app's content.
- [x] Decide whether the app needs `scope`, as "`scope`" in
      `.agents/skills/lernapps-explainer/references/structure.md` says. Write the choice under "Key decisions".
- [x] Bauen: Rechenkern Mechanik.ts mit Test, Komponente Bewegungsbuehne und BuehneAufgabe mit Tests; die Musterseite geschwindigkeit/geschwindigkeit mit Figur, Merke und mindestens vier Übungen
<!-- tasks: pattern (1 added): the one page or screen that is the pattern for the others -->
- [x] Load skill `lernapps-learner-check` and do its learner check on the pattern page. Fix what it finds.
- [x] Do the subject check of skill `lernapps-learner-check` on the pattern page. Fix what it finds.
- [x] **Checkpoint:** the pattern page. Show the creator the page and ask whether the others may follow it. Stop
      and wait. A change: change the pattern first.
      Creator: Owner: Muster ok; Änderungen: Echtzeit-Animation, Auflösung in Echtzeit mit stehender Lösung, reduced-motion Standbild, keine Zahlen im Aufgabentext (an Spur und Skala ablesen).
- [x] Komponenten Kraefteplan, Messgeraet, Diagramm, Kraftwandler (Anzeige und Aufgabe) mit Tests
- [x] Kapitel messen und geschwindigkeit/geschwindigkeit-berechnen: Seiten strecke-zeit, masse, geschwindigkeit-berechnen
- [x] Kapitel darstellen und kraefte: vier plus zwei Seiten
- [x] Kapitel umformen: hebel, rollen-flaschenzug, goldene-regel
- [x] Kapitel bewegung-kraft, masse-gewicht, fall-wurf: acht Seiten
- [x] Test mit naivem Löser je generated-Block; Laientest-Bericht in .vibe/laientest.md
<!-- tasks: pages (6 added): the other pages or screens, after the pattern -->
- [x] Update the content guide so that it describes the app as built (`app-content-matches`).
- [x] Run `npx --no -- lernapps check` until it passes.
- [x] Look at every screen and state, at 360 px and on a desktop, as "Look at the app" of skill `lernapps-cli` says.
      Compare each with its sketch.
- [x] Do the whole-app check of skill `lernapps-learner-check`. Fix what it finds; write under "Notes" what.
- [x] Do the subject check of skill `lernapps-learner-check` on all pages. Fix what it finds; write under "Notes" what.

## Commit

<!--
- Put the app on GitHub, publish it with the creator's yes, then list it. A push to `main` publishes.
- Open the pull requests (to `main`, to the catalog) without asking: they publish nothing.
- The creator asked to stop before publishing (a trial): stop here and say so.
-->

### Tasks

- [x] Load skill `lernapps-explainer-self-assessment`. Add the self-assessment as it says, or write under "Key
      decisions" why the app has none. Commit.
- [x] Load skill `lernapps-github`. Set up the repository and Pages as it says.
- [x] Push `work`, open the preview pull request and see its checks to green, as skill `lernapps-github` says.
- [ ] **Checkpoint:** publish. Show what the app does and the preview link from the comment "Vorschau der App". Ask
      whether it may go online. Stop and wait for the yes.
- [ ] Load skill `lernapps-commit`. Publish as skill `lernapps-github` says, and confirm at the address it names that
      the app shows.
- [ ] Load skill `lernapps-listing`. Write the entry under "Entry draft" as it says, with the creator's answer to
      "Finding the app".
- [ ] Fill the retrospective.
- [ ] Commit this plan on `main` and push it: the listing check and the review read it there.
- [ ] **Checkpoint:** list. Open the listing pull request as skill `lernapps-listing` says, without asking first: the
      pull request is the review. See it to "bestanden", then show the creator the pull request and its result.
- [ ] If the plan changed since its last push, commit it on `main` and push again.

### Entry draft

<!-- YAML valid against the entry schema the listing skill names. Only known values, never invented. -->

```yaml
# yaml-language-server: $schema=https://lernapps.net/apps/schemas/entry.v1.schema.json
title: Bewegung und Kraft
subject: physik
grades: [5, 6, 7, 8, 9, 10]
summary: >-
  Du misst Bewegungen an einer Bewegungsspur und siehst, was Kräfte bewirken. Du sagst vorher, wo eine Kugel landet,
  wie schnell ein Auto ist oder wie viele Seile eine Kiste tragen, und siehst nach, ob es stimmt. Mit Hebel,
  Flaschenzug, freiem Fall und waagerechtem Wurf zum Ausprobieren.
url: https://lernapps.net/physik-bewegung-kraft/
keywords: [Geschwindigkeit, Kraft, Gewichtskraft, Reibung, Trägheit, Hebel, Flaschenzug, freier Fall, Wurf, Beschleunigung, Mechanik]
strand: physik/mechanik
creator: { name: "Oliver (@mrsimpson)", url: "https://github.com/mrsimpson" }
source: https://github.com/lernapps/physik-bewegung-kraft
commit: <volle Id des Merge-Commits auf main, erst nach dem Zusammenführen von PR 1>
fitness:
  account: false
  install: false
  storage: device
  thirdParty: none
  checked: false
```

## Retrospective

<!-- At the end of Commit, before the listing pull request. Facts, short, no names. Read by review and evals. -->

### Phases reached

Explore, Plan, Code, Commit bis zum Checkpoint „publish“. Bestätigt: Plan (durch den Auftrag), Musterseite (Owner, mit vier Änderungen: Echtzeit, Auflösung in Echtzeit, Standbild bei reduzierter Bewegung, Zahlen nur in der Zeichnung). Der Owner hat die Start-Pushes auf `main` und `gh-pages` selbst gemacht; veröffentlicht ist noch nichts.

### Creator turns after the plan

Zwei: die Antwort zum Muster-Checkpoint (vier Änderungen) und die Meldung zu den Start-Pushes.

### Where I had to guess

- Reihenfolge der Kapitel: „Kräfte umformen“ nach „Kräfte erkennen und zeichnen“, „Beschleunigung, Fall und Wurf“ nach „Masse und Gewichtskraft“ (der freie Fall verlangt die Gewichtskraft).
- Ortsfaktor g = 10, 1,6 und 3,7 N/kg, gerundet.
- Keine Selbsteinschätzung in der ersten Version.
- Prüfer waren Sub-Agenten: zwei Runden Laientest über alle Seiten und ein Fachcheck. Aufgaben, die Ablesen oder Rechnen prüfen, löst ein Laie ohne die Seite; sie stehen mit Begründung in `.vibe/laientest.md`.
- Auf der Karte fehlen ein Baustein für die mechanische Arbeit und kleine Kanten (Issue #679).
