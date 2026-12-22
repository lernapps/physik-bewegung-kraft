---
# Read by the hooks, the review, the evals. Schema: @lernapps/tooling/guidance/plan-front-matter.v1.schema.json
# Written by `lernapps plan` and the hooks. Never change a key or a value by hand.
# Archetype, as in the app's first plan. Allowed values: explainer, interactive, quiz.
archetype: explainer
# Current phase. Allowed values: explore, plan, code, commit.
phase: commit
# prePushFailures: failed pre-push runs of this increment, written by the hook.
prePushFailures: 0
# failedChecks: failed rules and runs, written by lernapps check and the hooks.
failedChecks: { checks-pass: 2 }
---

# Increment: runde-2

<!--
For you, the assistant. One increment of a published app: new competencies, chapters, pages, rounds, questions, or a
correction. The process is in AGENTS.md; this plan holds the method.
- `npx --no -- lernapps plan next` prints the task to do now, `plan done` ticks it and prints the next one.
- You write only below Goal, Key decisions, Notes, Answers, Content method and Retrospective, in the creator's
  language. Delete the comment of a section once the section is filled.
- The first version's decisions stand: archetype, content method, content guide. Never change an earlier plan.
- Work on the branch `increment/<NN>-<short name>`. Until Commit everything is local: push nothing.
-->

*Started 2026-12-21. Explore, Plan, Code, Commit.*

## Goal

Die Übungen der App brauchen die Seite: Ablesen, Rechnen, Hebel, Flaschenzug und Tauziehen lassen sich nicht mehr mit Alltag und Dreisatz lösen (Issue #2). Jede Komponente wird beim ersten Einsatz mit einer kleinen Geschichte eingeführt und in der ganzen App gleich bedient und beschriftet; nichts Ungenutztes bleibt stehen.

## Key decisions

- Branch `runde-2` ab `origin/main` (Auftrag des Orchestrators), nicht `increment/02-runde-2`, wie die Vorlage des Plans sagt.
- Keine neuen Bausteine, Seiten-IDs, URLs und Tutorregeln bleiben gleich (Auftrag).
- Übungs-IDs bleiben, auch wenn die Art einer Übung wechselt; ein gespeicherter Stand der alten Art darf die Seite nicht brechen (Test oder Browser-Check mit altem localStorage) (Nachtrag des Orchestrators).
- Zusatztest je Generator: keine feste Antwort und nicht „die größte Zahl“ bei mehr als 30 % der 67 Seeds; generierte Auswahl mit mindestens 4 etwa gleich oft richtigen Antworten, sonst Zahl, Reihenfolge oder Auswahl aus mehreren Teilen (Nachtrag des Orchestrators).
- Rückmeldung verrät das Ergebnis auch verdeckt nicht (kein „nicht X“ bei zwei Antworten); sie nennt den Gedanken der Seite (Nachtrag des Orchestrators).
- Alter gespeicherter Stand: Die App speichert auf dem Gerät nur die Wahl des KI-Tutors (keine Selbsteinschätzung, keine Antworten). Aufgabennummern in der Adresse (`?<id>=<n>`) zeigen nach dem Umbau eine andere Aufgabe derselben Übung; nichts bricht. Ein alter Antworttext der früheren Art `rolle` (Auswahl) wird als Zahl gelesen und abgelehnt.
- Sub-Agenten B, C, D in eigenen Worktrees; B und D brachen zweimal am Nutzungslimit ab, ihre Commits sind vollständig zusammengeführt, ihr Bericht fehlt. Was sie gebaut haben, steht in den Commits und im Leitfaden. (guess)

## Notes

Keine neuen Kompetenzen; Strang `physik/mechanik`, 21 Bausteine wie in Plan 01. Quellen: Karte (unverändert), `.vibe/laientest.md` Runden 1 bis 5, Issue #2.

### Stand

- Alle Generatoren haben schon einen naiven Löser (`test/naiv/*.ts` für `generated`, `naiv` in jeder Aufgabenkomponente), 238 Tests grün. Die Löser sind aber Strohmänner („Hebel ändert nichts“); ein Laie mit Dreisatz oder Verhältnis löst die Aufgaben trotzdem. Darum: Aufgaben so umbauen, dass der Dreisatz allein nicht reicht, und je Familie einen zweiten naiven Löser ergänzen, der genau diesen Dreisatz rechnet.

### Didaktischer Ansatz je Aufgabenfamilie (Issue #2)

Grundsatz: Die Aufgabe braucht einen Gedanken, den nur die Seite lehrt, und eine Falle, in die der Alltagsweg führt. Werte stehen nur in der Zeichnung.

| Familie | Aufgaben | Was die Seite lehrt und die Aufgabe jetzt verlangt | Falle des Alltagswegs |
|---|---|---|---|
| Ablesen | `massband-lesen` | Länge = Ende minus Anfang, Gegenstand nie bei 0, Antwort in der anderen Einheit (bleibt); neu: Gegenstand liegt auch mitten auf dem Band mit krummem Anfang | Ende ablesen |
| | `stoppuhr-lesen` | keine Digitalanzeige mehr; neu: zwei Zeigerstände (Start, Stopp), Dauer über die volle Minute | Zeit dezimal abziehen (1:05 − 0:50 = 55 s) |
| | `waage-lesen`, `waage-strich`, `strich-wert` | neu bei der Balkenwaage: Wägestücke auf beiden Seiten (Körper + Wägestück links) | alle Wägestücke rechts addieren |
| | `kraftmesser-ablesen` | neu: Nullpunkt verschoben (Seite hat `nullpunkt`), Zeigerstand ohne Last mitabziehen | Zeiger ablesen |
| | `lichtschranke-lesen` | Uhren als Zeigeruhren statt Digitalanzeige (Auftrag: keine Digitalanzeige) | zweite Uhrzeit statt Differenz |
| Spur, Diagramm | `spur-strecke`, `spur-zeit`, `tempo-lesen`, `spuren-vergleichen`, `weg-ablesen`, `tempo-ablesen` | Takt ist nicht 1 s, Zeit zählt die Abstände, nicht die Punkte; Spuren mit verschiedenem Takt; Tempo aus einem Abschnitt, der nicht bei 0 beginnt | Punkte statt Abstände zählen; größerer Abstand = schneller; s : t vom Ursprung |
| Dreisatz | `laeufer-vergleichen`, `v-aus-km-und-min`, `weg-aus-v-und-t`, `zeit-im-tunnel`, `beschleunigung-berechnen`, `-kmh`, `beschleunigung-lesen` | Werte aus Spur oder Zeichnung statt aus dem Text; zwei Abschnitte (Durchschnitt aus Gesamtweg durch Gesamtzeit); Tunnel: Zuglänge zählt mit; Beschleunigung mit Anfangstempo und km/h | Mittel der Tempi; Zuglänge vergessen; v : t statt Δv : Δt |
| Hebel | `wippe-platz`, `hebel-kraft`, `brecheisen-kraft`, `hebel-weg` | Werte von der Skala am Balken; zwei Lasten auf einer Seite (Summe der Produkte); Kraft nicht am Ende | Verhältnis der Massen umkehren |
| Flaschenzug | `seilweg-lesen`, `seilweg-berechnen`, `zugkraft-aus-seilen`, `seile-noetig` | Zahl der tragenden Seile steht nicht im Text: Lernende zählen sie an der Zeichnung; freies Ende von der festen Rolle trägt nicht, freies Ende von der losen Rolle trägt | Rollen oder alle Seile zählen |
| Tauziehen | `gesamtkraft-ablesen`, `fehlende-kraft`, `vierte-kraft` | Beträge über Pfeillänge und Maßstab (keine Zahlen an den Pfeilen), mehrere Kräfte je Seite, wechselnder Maßstab | Zahl der Kästchen = Newton; größere Seite gewinnt mit voller Kraft |

Overlaps: Kraefteplan und Kraftwandler über alle 67 Seeds bei 360 px automatisch auf überlappende Beschriftungen prüfen (Playwright, Bounding Boxes), dann beheben.

### Komponenten einführen, gleich nutzen, nichts Ungenutztes

- Erster Einsatz und Geschichte: Messgeraet und Bewegungsbuehne (`messen/strecke-zeit`), Kraefteplan (`kraefte/kraft-wirkungen`), Kraftwandler (`umformen/hebel`), Diagramm (`darstellen/bewegungsdiagramme`). Je ein kurzer Absatz vor der Komponente: eine Szene (z. B. „Stell dir vor, ein Spielzeugauto rollt durch ein dunkles Zimmer, eine Kamera blitzt jede Sekunde …“), dann was man sieht, dann was man bedient.
- Je Komponente eine Liste im Leitfaden: Name, Bedienung, Begriffe, Beschriftung, Seite der Einführung. Abgleich aller Seiten danach (Knopf „Los“/„Start“, „Takt“, „Maßstab“ usw.).
- Prüfen je Einsatz: Legende, Regler, Größe, Begriff, die die Seite nicht nutzt, fliegen raus.

### Umfang

In: alle Übungen aus Issue #2 und was der fremde Laientest neu meldet; Einführung, Liste und Abgleich aller fünf Anzeigekomponenten; Overlaps bei 360 px. Out: neue Bausteine, neue Seiten, Englisch, Aussehen.

## Explore

<!--
- All content questions belong here; Plan maps the answers onto the app. Ask; write no code.
- Skip what earlier answers or the app already tell. At most 2 questions per message, one topic each.
-->

### Tasks

- [x] Read the README of the archetype's template (its path is in skill `lernapps-app`): what the app can do now.
      Tell the creator what is new, if it matters for this increment.
- [x] Load the content guide `.agents/skills/app-content/SKILL.md` and read the earlier plans in `.vibe/plans/`: what
      the app teaches, how its content is made, what is open.
- [x] Interview, one topic per question, the creator's words under "Answers": which competencies, chapters or rounds,
      for which school years; hurdles and examples; the amount; any change of look and feel or of terms. No answer:
      ask once more, then write your assumption with "(guess)".
- [x] Load skill `lernapps-content-research`. Research what the content guide does not cover. Write under "Notes":
      the new competencies by chapter with their ids, the sources you opened.
- [x] Write under "Notes" the didactic approach per competency and the scope (in, out, data range).
- [x] The increment needs a kind of content the guide does not cover (a new page structure, screen, component or kind
      of exercise): load skills `lernapps-explainer-design` and `lernapps-exercise-patterns`. Else skip this task.
- [x] **Checkpoint:** research. Show in plain words: the new competencies by chapter, the didactic approach, the
      scope, every "(guess)", the sources and what is unchecked. Stop and wait. Changes: change them, then ask again.
      Creator: Ja, weiter zum Plan. Zweiter naiver Löser je Familie, jeder einzeln ≥ 70 % falsch. Jede Falle muss die Seite vorher lehren, sonst kurzen Block ergänzen oder Falle streichen. Lichtschranke als Zeigeruhr ok, ein Satz: echte haben oft Ziffernanzeige. 360-px-Skript über 67 Seeds: als Fund für lernapps/tooling melden, wenn allgemein tauglich. (Orchestrator)

### Answers

Der Orchestrator spricht für den Owner (Auftrag Runde 2, Epic lernapps/apps#376, Issue #2). Seine Worte, gekürzt:

- Kompetenzen und Kapitel: keine neuen; alle 21 Seiten bleiben, Seiten-IDs, URLs und Tutorregeln gleich.
- Hürden: Ablese-, Dreisatz-, Hebel-/Flaschenzug- und Tauziehen-Aufgaben sind ohne die Seite lösbar; 1 von 3 Stoppuhr-Aufgaben hat eine Digitalanzeige; Beschriftungen überlappen bei einzelnen Seeds (Kraefteplan, Kraftwandler, 360 px).
- Umfang: (1) schwerere Übungen, (2) jede interaktive Komponente beim ersten Einsatz mit einer kleinen Geschichte einführen, dann erst was man sieht und bedient, (3) Komponenten gleich nutzen, Liste je Komponente im Leitfaden, (4) nichts Ungenutztes (Legende, Regler, Größe, Begriff), (5) fremder Laientest und Fachcheck, Funde in `.vibe/laientest.md`, Abschnitt „Runde 2“.
- Übungen: naiver Löser je Generator (≥ 70 % falsch über 67 Seeds); Zahlen aus der Zeichnung nicht im Text; Messgeräte mit Zeiger und Skala, keine Digitalanzeige; Optionen ähnlich lang; Rückmeldung nennt Fehler und Weg, nie das Ergebnis; kein Pool unter 67, wo der Generator mehr hergibt; keine trivialen Übungen; Animationen in Echtzeit.
- Aussehen und Begriffe: unverändert.
- Checkpoint Musterseite (Orchestrator): „Ja, die anderen Seiten folgen dem Muster (Szene vor jeder Komponente, Fallen erst auf der Seite gelehrt, Werte nur in der Zeichnung, Rest begründet).“ Rest „Ablesen ist der Baustein selbst“ gilt nur für messen; in den Kapiteln B–D muss der fremde Laientest an Rechen- und Hebelaufgaben wenigstens teilweise scheitern. Bilder mit dem nächsten Push in `.vibe/sketches/`.

## Plan

<!--
- Map the new content onto the app with the guide's patterns. The creator confirms the plan in one read.
- After the yes you work on your own.
-->

### Tasks

- [x] Load skill `lernapps-content-growth`. Add the tasks of Code as slices, one per competency, in the guide's
      order, one call each: `npx --no -- lernapps plan add --at slices "<task>"`. Say in each which sub-agent may
      write it in parallel, if any.
- [x] Write "Content method": the guide's patterns, figures and components per slice. Anything new: map it as skill
      `lernapps-explainer-design` says, and say why the guide's patterns do not fit.
- [x] Draw a sketch of each new component or interactive exercise, in `.vibe/sketches/`.
- [x] Show the creator, short: goal, new competencies by chapter, slices; in plain words what learners see and do and
      what is new. At most 2 questions.
- [x] **Checkpoint:** confirm the plan and the content method. Stop and wait for an explicit yes. Changes: change
      them, then ask again.
      Creator: Plan: Ja, bau so. Musterseite zuerst, dann Checkpoint Musterseite mit Screenshots (360 px, Desktop) und Bericht des fremden Laientests. Sub-Agenten B, C, D bekommen vor dem Start die Komponentenliste aus der Musterseite. Nach dem Merge alle Tests, 360-px-Skript über 67 Seeds und lernapps-Checks über die ganze App. (Orchestrator)

### Content method

Muster des Leitfadens bleiben (Ablesen `MessgeraetAufgabe`, Vorhersage-Bühne, Diagramm lesen, Pfeile setzen, Kraftwandler, Rechnen mit Einheit). Neu ist nur, was eine Aufgabe zusätzlich verlangt; keine neue Komponente.

- **Einführung je Komponente** (neu im Leitfaden): beim ersten Einsatz ein Text vor der Komponente: (1) Szene in zwei, drei Sätzen, (2) was man sieht, (3) was man bedient. Später nur noch (3), mit denselben Wörtern.
- **Stoppuhr** (strecke-zeit): Zeigeruhr mit Minutenzähler; Aufgabe zeigt zwei Stände (Start, Stopp). Die Seite zeigt vorher an einem Beispiel den Minutenübertrag (1 min 5 s − 50 s = 15 s). Lernaktion: Dauer = Stopp minus Start, in Sekunden.
- **Maßband** (strecke-zeit): Gegenstand beginnt bei einem krummen Wert. Die Seite sagt vorher „Länge = Ende minus Anfang“ (schon da) und zeigt einen krummen Anfang.
- **Spur** (strecke-zeit, geschwindigkeit): Takt 0,2 s bis 2 s; die Seite zeigt vorher: 5 Punkte sind 4 Abstände.
- **Balkenwaage** (masse): Wägestücke auch auf der Seite des Körpers; die Seite zeigt vorher ein Beispiel „links Körper + 50 g, rechts 200 g“.
- **Kraftmesser** (kraft-darstellen): Zeiger steht ohne Last nicht auf 0; die Seite lehrt den Nullpunkt schon (`nullpunkt`), ergänzt „sonst abziehen“.
- **Lichtschranke** (geschwindigkeit-berechnen): zwei Zeigeruhren; ein Satz: echte Lichtschranken zeigen oft Ziffern.
- **Rechnen** (geschwindigkeit-berechnen, beschleunigung): Werte aus Spur oder Zeichnung; Fälle mit zwei Abschnitten, Zuglänge im Tunnel, Anfangstempo; `mistakes` je Falle.
- **Hebel, Wippe** (hebel, goldene-regel): Werte an der Skala; zwei Lasten auf einer Seite; Kraft nicht am Ende.
- **Flaschenzug** (rollen-flaschenzug, goldene-regel): die Zahl der tragenden Seile nur in der Zeichnung; freies Ende oben oder unten; die Seite zeigt beides vorher.
- **Tauziehen** (kraefte-zusammensetzen): Pfeile ohne Zahl, Maßstab an der Zeichnung, mehrere Kräfte je Seite.
- **Prüfung**: je Generator der alte naive Löser und ein Dreisatz-Löser, jeder einzeln ≥ 70 % falsch über Seeds 1 bis 67; Skript prüft Überlappung der Beschriftungen bei 360 px über 67 Seeds; fremder Laientest je Kapitel.

## Code

<!--
- Build locally on the branch, on your own. After each task: `plan done`, then one commit with the work and this
  plan. The hooks check each commit; a failing check is fixed from its message, as skill `lernapps-cli` says.
- What you cannot decide: choose, write it under "Key decisions" with "(guess)", go on.
- The creator asks for a change: say your reading in one sentence first.
-->

### Tasks

- [x] (skipped: Branch runde-2 ab origin/main nach Auftrag des Orchestrators; Plan darauf committet) `git switch -c increment/<NN>-<short name>` from `main`. Commit this plan on it.
- [x] Load skill `lernapps-cli`. Update the app as its section "Update" says. Commit the update alone and fix its
      findings before any content. The update replaces the `lernapps-*` skills: read again those you use.
- [x] Load skill `lernapps-explainer` and the content guide.
- [x] Load skill `lernapps-content-questions`. Read whole, with your file tool, each reference that "Read when" of
      skill `lernapps-explainer` names for this app's content.
- [x] (skipped: Entscheidung aus Plan 01 gilt: kein scope (keine open-task, kein eigenes Material); Runde 2 ändert daran nichts) Decide whether the app needs `scope`, as "`scope`" in
      `.agents/skills/lernapps-explainer/references/structure.md` says. Write the choice under "Key decisions".
- [x] Musterseite messen/strecke-zeit (ich selbst): Einführung von Messgeraet und Bewegungsbuehne mit Geschichte; stoppuhr ohne Digitalanzeige, Dauer aus Start- und Stoppstand über die Minute; massband mit krummem Anfang; spur-strecke und spur-zeit mit Takt ≠ 1 s (Abstände zählen); strich-wert; zweiter naiver Löser (Dreisatz) je Generator; Seite lehrt jede Falle vorher; Skript für Überlappung bei 360 px über 67 Seeds
- [x] Fremder Laientest und Fachcheck auf der Musterseite (zwei Sub-Agenten), Funde in .vibe/laientest.md Runde 2, beheben
- [x] Messgeraet für die übrigen Seiten (ich selbst, vor den Sub-Agenten): messen/masse (Balkenwaage mit Wägestücken auf beiden Seiten, waage-strich, kaese-aepfel), kraftmesser mit verschobenem Nullpunkt (kraefte/kraft-darstellen lehrt ihn), Lichtschranke mit Zeigeruhren und dem Satz zur Ziffernanzeige (geschwindigkeit-berechnen)
- [x] Sub-Agent B (Worktree, Dateien: BuehneAufgabe.*, DiagrammAufgabe.*, Diagramm.vue, test/naiv/geschwindigkeit.ts, fall-wurf.ts, Seiten geschwindigkeit/*, darstellen/*, fall-wurf/*): spuren-vergleichen, tempo-lesen, laeufer-vergleichen, v-aus-km-und-min, weg-aus-v-und-t, zeit-im-tunnel, weg-ablesen, tempo-ablesen, beschleunigung-lesen, -berechnen, -kmh schwerer; Einführung Diagramm mit Geschichte
- [x] Sub-Agent C (Worktree, Dateien: Kraftwandler.vue, KraftwandlerAufgabe.*, WandlerRechnung.ts, test/naiv/umformen.ts, Seiten umformen/*): wippe-platz, hebel-kraft, brecheisen-kraft, hebel-weg, seilweg-lesen, seilweg-berechnen, zugkraft-aus-seilen, seile-noetig schwerer; Einführung Kraftwandler mit Geschichte; keine Überlappung bei 360 px
- [x] Sub-Agent D (Worktree, Dateien: Kraefteplan.vue, KraefteAufgabe.*, Kraefte.ts, test/naiv/bewegung-kraft.ts, kraefte.ts, Seiten bewegung-kraft/*, kraefte/kraft-wirkungen.yaml, reibung.yaml, wechselwirkungsprinzip.yaml): gesamtkraft-ablesen, fehlende-kraft, vierte-kraft schwerer (Pfeillänge und Maßstab); Einführung Kraefteplan mit Geschichte; keine Überlappung bei 360 px
- [x] Zusammenführen (ich): Zweige B, C, D mergen; Liste je Komponente im Leitfaden (Name, Bedienung, Begriffe, Beschriftung, Seite der Einführung); alle Seiten abgleichen; Ungenutztes (Legende, Regler, Größe, Begriff) entfernen; alter localStorage-Stand bricht keine Seite
- [x] Fremder Laientest und Fachcheck je Kapitel auf den überarbeiteten Seiten, Funde in .vibe/laientest.md Runde 2, beheben; Rest je Aufgabe begründen
<!-- tasks: slices (8 added): one per competency, as written in Plan -->
- [x] A new pattern: load skill `lernapps-learner-check`, do its learner check on the page. Fix what it finds.
- [x] A new pattern: do the subject check of skill `lernapps-learner-check` on the page. Fix what it finds.
- [x] **Checkpoint:** the pattern page, after the first slice. Show it to the creator. A new pattern: ask whether
      the others may follow it, and wait.
      Creator: Musterseite: Ja, die anderen Seiten folgen dem Muster (Szene vor jeder Komponente, Fallen erst auf der Seite gelehrt, Werte nur in der Zeichnung, Rest begründet). Bilder angesehen, Freigabe endgültig; Stoppuhr-Aufgabe mit Grund für den Start nicht bei 0 und Toleranz ±1 s. (Orchestrator)
- [x] Update the content guide so that it describes the app as it is now (`app-content-matches`).
- [x] Run `npx --no -- lernapps check` until it passes.
- [x] Look at every changed screen, at 360 px and on a desktop, as "Look at the app" of skill `lernapps-cli` says.

## Commit

<!--
- Publish with the creator's yes. A push to `main` publishes.
- Open the pull requests (to `main`, to the catalog) without asking: they publish nothing.
-->

### Tasks

- [x] (skipped: Die App hat keine Selbsteinschätzung (Entscheidung Plan 01)) If pages or exercises changed, load skill `lernapps-explainer-self-assessment` and update the self-assessment
      as it says. Commit.
- [x] Load skill `lernapps-github`. Push the branch, open the preview pull request and see its checks to green, as it
      says.
- [x] **Checkpoint:** publish. Show what the increment adds and the preview link. Ask whether it may go online. Stop
      and wait for the yes.
      Creator: Der Orchestrator hat PR #4 nach dem zweiten Checkpoint zusammengeführt (squash, main 50152dd). (Orchestrator)
- [x] Load skill `lernapps-commit`. Publish as skill `lernapps-github` says: the pull request squash-merged into
      `main`, the run of `Pages` watched to its end.
- [x] Open the address the job `deploy` printed and confirm the new content. Never use a derived address.
- [x] (skipped: Eintrag unverändert: gleiche Klassenstufen und Zusammenfassung) The app is listed and its entry changes (school years, summary): load skill `lernapps-listing` and write the
      changed entry. Else skip this task.
- [x] Fill the retrospective.
- [x] (skipped: Push auf main ist dieser Sitzung untersagt (Auftrag); der Plan liegt auf runde-2 (neu ab origin/main), der Orchestrator bringt ihn nach main) Commit this plan on `main` and push it. A push of only `.vibe/` publishes nothing.
- [x] (skipped: entry unchanged) The entry changed: open the pull request to the catalog as skill `lernapps-listing` says, without asking first,
      and see it to "bestanden". Else skip this task: `npx --no -- lernapps plan skip "entry unchanged"`.
- [x] **Checkpoint:** list. Tell the creator the result: the pull request and its result, or, when the entry did not
      change, that the catalog takes over the app by itself. Tick it with their reply.
      Creator: PR #4 ist gemergt (50152dd), Pages grün, live. Bitte keine weiteren Änderungen; beende deine Arbeit. (Orchestrator)
- [ ] If the plan changed since its last push, commit it on `main` and push again.

## Retrospective

<!-- At the end of Commit. Facts, short, no names. Read by review and evals. -->

### Phases reached

Explore, Plan, Code, Commit. Checkpoints: Recherche (Ja, mit drei Vorgaben), Plan (Ja), Musterseite (Ja, nach den Bildern endgültig, mit zwei Änderungen an der Stoppuhr-Aufgabe), Veröffentlichen zweimal (beim ersten Mal drei Nachforderungen: Beschleunigungsbühne, Kraftmesser-Skala, Fachprüfung; beim zweiten hat der Orchestrator gemergt). Online bestätigt unter http://lernapps.net/physik-bewegung-kraft/ (Pages-Lauf von 50152dd).

### Creator turns after the plan

Nachrichten des Orchestrators nach der Bestätigung des Plans: Musterseite (Ja), Stoppuhr-Geschichte und Toleranz, nach dem Abbruch am Nutzungslimit zweimal „sichern und weiter“, Veröffentlichen mit drei Nachforderungen, Folge-Issue #5. Dazu acht Nachträge an alle Apps (Übungs-IDs, 30-%-Test, Auswahl mit vier Antworten, Rückmeldung ohne Gegenantwort, Abschnittstitel und Zahlenfelder, Zuordnungen bei 360 px, keine Sperre nach falscher Antwort, Text für Bildschirmleser), alle eingearbeitet.

### Where I had to guess

- Branch `runde-2` statt `increment/02-runde-2` (Auftrag des Orchestrators).
- Lichtschranke mit Zeigeruhren (Zeitskalen) statt Ziffern; die Uhren starten vor dem Losfahren, sonst war Ort durch Uhrzeit immer richtig.
- Sub-Agenten B und D brachen zweimal am Nutzungslimit ab und schrieben keinen Bericht; was sie bauten, habe ich aus ihren Commits gelesen und in den Leitfaden übernommen.
- Seiten mit mehr als 350 Wörtern (13 Seiten, nur Hinweis von `lernapps check`): nicht gekürzt, vor allem durch die Einführungsgeschichten.
- Reste „ohne die Seite lösbar“ (Diagramme, Kraft darstellen, Tauziehen) und kleine offene Punkte: Folge-Issue #5, nach Entscheidung des Orchestrators kein Umbau mehr in diesem PR.
- Prüfskripte in `.vibe/werkzeug/` (Überlappung bei 360 px, Bilder je Komponente), als Fund für lernapps/tooling gemeldet.
