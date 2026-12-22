# Laientest und Fachcheck

Prüfer: frische Sub-Agenten ohne Kenntnis der App. Der Laie kennt Strecke und Zeit messen und den Alltag, sonst nichts.
Stand: Musterseite `geschwindigkeit/geschwindigkeit`. Die übrigen Seiten folgen, jede mit eigenem Durchgang (5 Seeds je Generator).

## Runde 1 (Musterseite, erste Fassung)

Fund: Alle drei Generatoren und beide Fragen waren ohne die Seite lösbar. Grund: Alle Zahlen standen im Aufgabentext, und
„Strecke durch Zeit“ kennt man aus km/h. Die Aufgabe „gleich schnell, immer gleiche Abstände“ war nur Raten.
Fachcheck: „gleichmäßig“ statt „gleichförmig“; Formel v = s : t fehlte; „Takt“ nicht vor dem Regler erklärt; alle 36 Paare
von „Wer ist schneller?“ hatten den Sieger mit der kleineren Strecke („kleinere Strecke gewinnt“ löste alles); „gleich schnell“
kam nie vor; Rückmeldung nannte die Lösungswerte; Zeitmarken liefen bei 360 px zusammen.

Behoben: „gleichförmig“, Formel und Bedingung im Text; Takt und Tempo vor dem Regler erklärt; gleich-schnell-Paare in
`src/data/spuren.yaml`; Rückmeldung ohne Lösungswerte; Zeitmarken nur mit Abstand von 30 px; Abstände der Spur-Aufgabe sind
ganze Meter und stehen nicht im Text; Aufgabe „Fehler finden“ und Vorhersage „Takt ändern“ statt Wahr-Falsch.

## Runde 2 (Musterseite, überarbeitet)

Fund (offen): Weiterhin ohne die Seite lösbar, weil „Strecke durch Zeit“ Alltagswissen ist (km/h) und die Zahlen im Text
stehen. Die Seite lehrt hier vor allem die Darstellung (Bewegungsspur, Takt) und die Fehlvorstellung „größerer Abstand = schneller“.
Danach: Optionen stehen nicht mehr alle an erster Stelle; „Maßstab“ durch „Meterskala“ ersetzt.
Offen für die Entscheidung des Owners: siehe Checkpoint-Frage.

## Runde 3 (ganze App, 21 Seiten): vier Laien-Prüfer und vier Fachprüfer

Prüfer: frische Sub-Agenten, die die App nicht geschrieben haben. Laien kennen den Alltag und die Voraussetzungen der Karte,
lesen nur, was Lernende sehen, lösen zuerst nur den Reiter „Übung“ (je Generator die Aufgaben 1 bis 5), danach die Seite.
Rohberichte: `/tmp/physik-bk/laientest-A.md` bis `-D.md`, `fachcheck-A.md` bis `-D.md`.

Funde (Stand vor der Überarbeitung), nach Art:

1. **Fachliche Fehler und Vorgriffe** (Fachcheck): Eis-Bühne bremste, obwohl der Text „glatt“ sagte; Tisch von 7 bis 20 m;
   Tauziehen zeigt a = F : m vor der Beschleunigung; „Reibung zeigt immer gegen die Bewegung“; Masse als „Stoff“; die
   Kompetenz „Zeit berechnen“ wurde nicht geübt; Läufer-Aufgabe hatte immer dieselbe Lösung.
2. **Anzeige:** Schrift in den Zeichnungen 10,1 px bei 360 px (jetzt 12 px im viewBox, etwa 11,2 px); Lösung erschien in der
   Zeichnung nach falscher Antwort (jetzt nur nach richtiger); Stoppuhr sprang nach „Prüfen“ zurück (entfernt); doppelte
   Punkte bei der Landung (behoben); Knopf „Los“ fehlte, weil `knopf` standardmäßig falsch war (jetzt `ohneKnopf`).
3. **Aufgaben, die ein Laie ohne die Seite löst:** Fast alle Ablese- und Rechenaufgaben. Beispiele: Maßband ablesen, kg in g,
   Strecke durch Zeit, Kraft durch Maßstab, Tauziehen, Last durch Seile. Gründe: „Strecke durch Zeit“ kennt man aus km/h; das
   Ablesen einer Skala lehrt die Zeichnung selbst; die Fehlvorstellungen sind nur zum Teil Alltagsirrtümer. Nur an Fehl-
   vorstellungen scheiterten die Laien: „Lkw drückt stärker“, „Fläche größer, mehr Reibung“, „Kurve mit gleichem Tempo ist
   keine Änderung“, „ohne Kraft bleibt es stehen“, Masse auf dem Mond.
4. **Aufgaben, die sich gegenseitig verraten** (Reihenfolge innerhalb einer Seite) und Rückmeldungen, die die Lösung nennen.

Die Überarbeitung (Runde 4) ersetzt schwache Aufgaben durch Fehler finden, Vorhersage mit Begründung und Aufgaben, die die
Darstellung der Seite brauchen, und schreibt Rückmeldungen um. Der Stand danach steht unten.

## Runde 4 (ganze App nach der Überarbeitung): vier frische Laien-Prüfer

Dieselbe Methode (nur Reiter „Übung“, je Generator die Aufgaben 1 bis 5, danach die Seite bei 1280 und 360 px). Rohberichte:
`/tmp/physik-bk/laientest-A.md` bis `-D.md` (Runde 4), `laientest-runde1-A.md` bis `-D.md` (Runde 3).

**Im ersten Versuch falsch, weil nur die Seite die Antwort liefert (Soll-Zustand):** `tacho-kurve`, `aenderungen-finden`
(Geschwindigkeit hat auch eine Richtung), `wippe-vorhersage` (Produkt statt „gleich weit“), `umhaengen` und `vier-rollen`
(Seile, nicht Rollen, zählen), `kraft-aus-spur` Nr. 2 und 5 („ohne Änderung keine Kraft“), `kurve-gleiches-tempo`
(Fliehkraft), `bremsen-beschleunigung` (Vorzeichen), `vierfache-hoehe` (Wurzel), `fallstrecke-berechnen` Nr. 1 (g · t statt
½ · g · t²). Die Aufgaben `fallzeit-bestimmen`, `fallstrecke-berechnen` und `aufprall-tempo` waren ohne die Formeln der Seite
nicht lösbar.

**Offene Funde (Aufgabe ohne die Seite lösbar), mit Begründung, warum sie bleiben:**

| Aufgaben | Grund |
|---|---|
| `massband-lesen`, `stoppuhr-lesen`, `waage-lesen`, `waage-strich`, `strich-wert`, `kraftmesser-ablesen`, `weg-ablesen`, `tempo-ablesen`, `spur-strecke`, `spur-zeit`, `tempo-lesen` | Der Baustein ist das Ablesen selbst („Ich kann Strecken und Zeiten messen“, „darstellen und ablesen“). Die Zeichnung erklärt sich beim Hinsehen. Die Seite liefert die Einheit und das Verfahren, nicht ein Wissen, das man nicht erraten kann. |
| `spuren-vergleichen`, `laeufer-vergleichen`, `v-aus-km-und-min`, `weg-aus-v-und-t`, `zeit-im-tunnel`, `beschleunigung-berechnen`, `-kmh`, `-lesen` | „Strecke durch Zeit“ kennt man aus km/h. Die Seiten prüfen Rollen der Größen und Umrechnen. Ein Laie mit Dreisatz löst sie mit etwas Aufwand. |
| `wippe-platz`, `hebel-kraft`, `brecheisen-kraft`, `hebel-weg`, `seilweg-lesen`, `seilweg-berechnen`, `zugkraft-aus-seilen`, `seile-noetig` | Die Wippen- und Flaschenzug-Regeln lassen sich aus „Verhältnis umkehren“ ableiten. Die Seiten prüfen die Anwendung. |
| `gesamtkraft-ablesen`, `fehlende-kraft`, `vierte-kraft` | Tauziehen-Alltag; Einstiegsaufgaben. |
| `gesamtkraft-im-winkel` | Braucht Pythagoras aus der Mathematik; dass die Diagonale die Gesamtkraft ist, sagt nur die Seite. |
| `stoppuhr-lesen` | Die Digitalanzeige nennt die Zeit schon. Offen: Digitalanzeige in einem Teil der Aufgaben weglassen. |

Die Rückmeldungen nach falscher Antwort nennen in dieser Runde den Fehler und den Weg, nicht die Lösung (Ausnahmen:
`flaeche-breit`, `lena-waagerecht`: der Satz sagt fast die Lösung). Schrift in den Zeichnungen: 11,1 px und mehr bei 360 px,
nur in den kleinen Auswahl-Diagrammen vorher 9,9 px (jetzt 14 px). Offen: Beschriftungen überlappen bei einzelnen Seeds im
Kraefteplan und Kraftwandler bei 360 px; die Auswahl des KI-Tutors ragt 7 px über den Rand (Laufzeit des Explainers).

**Fazit:** Kein Fund aus dem Bereich „Fehlvorstellung“ ist offen; offen bleiben die Aufgaben, die Ablesen und Rechnen
selbst prüfen. Der Owner entscheidet, ob er sie akzeptiert oder die Seiten dafür umbauen lässt.

## Runde 5: Nachbesserung nach dem Laientest (Auftrag des Owners: Funde zuerst beheben)

Behoben:

- **Aufgaben, die ihre Antwort selbst nannten:** `knete-wurst` (der Text sagte „Nichts geht verloren“), `umrechnen-fehler` (3,6 stand
  in der Frage), `lkw-fahrrad`, `schnittpunkt`, `zug-kuerzer`, `klotz-gleitet`, `jonas-tisch`, `messung-unmoeglich`,
  `vier-seile-vergleich`, `moegliche-gesamtkraft`: Optionen gleich lang und gleich gebaut, jede falsche Option eine echte
  Fehlvorstellung, die richtige an wechselnden Plätzen. Ein Skript prüfte alle Fragen: Die richtige Option ist nirgends mehr die
  deutlich längste (Rest: Unterschiede von bis zu 4 Zeichen).
- **Rückmeldungen mit Lösung:** `flaeche-breit`, `lena-waagerecht`, Rückmeldungen der Mehrfachwahlen: jetzt Hinweis auf den Denkweg.
- **Aufgaben ohne Zahl, die man nicht lösen konnte:** `gewichtskraft-ort`, `masse-aus-kraft` nennen g im Text; `fallzeit-bestimmen`
  nennt g in der Frage; `mistakes` ergänzt.
- **`stoppuhr-lesen`:** Jede Aufgabe außer jeder dritten hat keine Digitalanzeige mehr; Lernende lesen den Sekundenzeiger und
  einen Minutenzähler (springt je Minute) ab. Die Aufgaben mit Digitalanzeige bleiben als Einstieg.
- **Text und Anzeige:** Zeitmarken beim Wurf stehen neben den Punkten (vorher fehlten 1 s, 1,5 s, 2 s); Schrift der kleinen
  Diagramme 14 px; falsche Verweise („drücke Los“, „im Bild“) und unerklärte Wörter (Schwere, Trägheit, Reibung, Start, Tragende
  Seile) behoben.

Weiter offen und dem Owner zur Entscheidung vorgelegt: Ablese- und Rechenaufgaben, die den Baustein selbst prüfen (siehe Tabelle
oben). Überlappungen einzelner Beschriftungen bei 360 px im Kräfteplan und im Kraftwandler (`seile-noetig`, `seilweg-lesen`).

## Runde 2 (Auftrag Runde 2, Epic lernapps/apps#376, Issue #2)

Prüfer: frische Sub-Agenten ohne Kontext. Der Laie bekam nur Adresse, Klassenstufe, Vorwissen und die Brief-Vorlage
`lernapps-learner-check/references/page.md` (dazu: zuerst nur den Abschnitt „Übung“ lösen, Aufgaben 1 bis 5). Der
Fachprüfer bekam die Vorlage `subject.md`. Keine Lösungen, keine Absicht.

### Musterseite `messen/strecke-zeit` (nach dem Umbau)

**Laientest, ohne die Seite gelöst:** alle Übungen. `massband-lesen` 1–5, `stoppuhr-lesen` 1–5 (Zeiger auf die Sekunde
genau abgelesen), `zeiger-ohne-minuten`, `strich-wert` 1–5, `spur-strecke`, `spur-zeit`. Die Fallen (Minute als 100 s,
Strich durch Zahl der Striche, Punkte statt Abstände, Anfang vergessen) fing nur die Rückmeldung.

**Behoben:**
- Eingabe mit Einheit („0,13 m“) galt als leer: alle Zahlenfelder lesen jetzt Einheit, Plus, „−“ und Komma.
- Erklärung: „keine Ziffern“ → „keine Ziffernanzeige, sie hat Zeiger“; woher „205 − 50“ kommt, steht jetzt da;
  Umrechnen 38 cm = 0,38 m als Beispiel; ungenutzte Zeilen „1 km = 1000 m“, „1 h = 60 min“ gestrichen; „Merke“ kürzer,
  ohne Wiederholung.
- Stoppuhr zum Ausprobieren: beginnt bei 0, Regler in Sekunden („Zeit: 95 s“) statt „1:35,4 min:s“, Minutenzähler 0 bis
  10 min (vorher 0 bis 30, eine Minute kaum zu sehen), die Uhr läuft nicht über das Ende des Reglers.
- Maßband zum Ausprobieren: ohne die Zeile „Der Gegenstand reicht von … bis …“, Lernende lesen selbst an der Skala ab.
- Bewegungsspur: „4 m/s“ (Klasse 5 kennt m/s nicht) → „in jeder Sekunde 4 m weit“; „Sage vorher“ ohne Feld → „Überlege
  vorher“; „über jedem Punkt steht die Zeit“ → „über den Punkten stehen die Zeiten“.
- Lösungsschritt `strich-wert` ohne „1 Striche“.

**Fachcheck, behoben:** Rückmeldung zu `spur-zeit` nannte für 2,5 s „Zeit am fünften Punkt“ (falsch, dort sind 2 s);
Stoppuhr-Kontext „Spielzeugauto, drei Minuten“ → Runde um den Sportplatz; Option „1 min 03 s“ (keine Fehlvorstellung) →
„23 min 0 s“ (Zahlen am Rand für Minuten gehalten); `strich-wert` steht jetzt vor `massband-lesen` (Teilfertigkeit zuerst).

**Weiter offen, an Sub-Agent B gemeldet (Komponente `Bewegungsbuehne`):** Bei kurzem Takt fehlen Zeitmarken und stehen
gestaffelt, nicht über ihrem Punkt; im Standbild verdeckt das Auto den ersten Punkt; Meterskala nur mit Zahlen, ohne
kleine Striche.

**Rest mit Begründung (ohne die Seite lösbar):**

| Aufgabe | Warum sie bleibt |
|---|---|
| `massband-lesen`, `stoppuhr-lesen`, `strich-wert` | Der Baustein ist „Strecken und Zeiten messen“: Ablesen und Umrechnen selbst. Wer Lineal, Uhr und 1 min = 60 s sicher kann, hat den Baustein schon. Jede Aufgabe verlangt zwei Ablesungen und einen Unterschied, über eine Minute oder einen Strich ohne Zahl; die naiven Löser (Ende ablesen, nicht umrechnen, Zaunpfahl, Minute = 100 s, nur Stopp, nur Sekundenzeiger) liegen je ≥ 70 % falsch. |
| `zeiger-ohne-minuten` | Prüft, dass der Zeiger nur die Sekunden zeigt. Ein Kind, das nur die Digitalanzeige kennt, scheitert hier; ein Erwachsener nicht. |
| `spur-strecke`, `spur-zeit` | Brauchen die Zeichnung (Orte an der Meterskala, Takt aus dem Text). Die Falle „Punkte statt Abstände“ ist die Fehlvorstellung der Stufe; ein LLM-Laie löst sie durch Nachdenken. |

### `messen/masse` (fremder Laientest, Klasse 5)

**Ohne die Seite gelöst:** `kaese-aepfel` (1–5), `balken-kippt`, `knete-wurst`, `waage-lesen` 4 und 5. **Gescheitert ohne
die Seite:** `waage-lesen` 2 und 3 (Gewichtsstück neben dem Körper addiert statt abgezogen), 1 (Zeiger zu kurz).

**Behoben:**
- `waage-strich` widersprach sich („die 0 mitgezählt“, Lösung zählte sie nicht): Die Aufgabe nennt jetzt die Zahl selbst
  („nach der Zahl 2 kg“); die Seite zeigt das Ablesen am Strich an einem Beispiel (3 + 3 · 0,1 = 3,3 kg).
- Zeiger von Waage und Stoppuhr reichen bis in die Striche und liegen unter den Zahlen (verdeckten „7“, „0“, „3,5“).
- Zeigerwaage: Szene „Kuchen backen, Mehl abwiegen“ vor der Komponente; „Masse“ wird dort benannt; die Zeile „Die Waage
  zeigt 3,4 kg“ gestrichen (verriet die Ablesung); „Regler legt etwas auf“ → „Regler spielt die Dinge, die du auflegst“.
- „Körper“ und „Stoff“ erklärt; „auf der Waage oben“ → „im Abschnitt „Ausprobieren““; die Balkenwaage wird jetzt erst im
  Abschnitt „Balkenwaage“ erklärt, direkt vor ihr, das Beispiel 920 g − 50 g steht nur noch einmal; Merke beantwortet
  seine Frage (Einheit dazuschreiben).
- Balkenwaage: Regler heißt „Masse rechts“ und beginnt über dem Gewichtsstück links (keine negative Masse); keine Zeile
  mit der fertigen Summe mehr; „Gewichtsstücke in g“ steht unter der rechten Schale; „1000“ passt in sein Stück; die
  Knete-Waage trägt „Knete“ statt „Körper“.

**Rest mit Begründung:**

| Aufgabe | Warum sie bleibt |
|---|---|
| `kaese-aepfel` | Umrechnen g ↔ kg ist Teil des Bausteins „Masse“; Pool jetzt groß (a in 5-g-Schritten), zwei naive Löser (g + kg, 1 kg = 100 g) liegen je ≥ 70 % falsch. Für einen Erwachsenen trivial, für Klasse 5 die Kernfertigkeit. |
| `balken-kippt`, `knete-wurst` | Prüfen Fehlvorstellungen der Stufe („Form ändert die Masse“, „sinken = genau gleich“); ein Erwachsener löst sie aus dem Alltag. |
| `waage-lesen` (Zeiger) | Ablesen ist der Baustein; die Balkenwaage mit Gewichtsstück links fängt den Alltagsweg. |
| Balkenwaage kippt nie | Die Komponente zeigt nur das Gleichgewicht; Kippen beschreibt der Text. Offen für eine spätere Runde. |

### Kapitel `umformen` (Sub-Agent C hat gebaut; fremder Laientest danach, Klasse 9)

**Ohne die Seite falsch (Übung hält):** `hebel-kraft` 1–5, `brecheisen-kraft` 1–5, `wippe-platz` 1, 2 (3 und 5 nur geraten),
`rolle-kraft` 1, 2, 4, 5, `zugkraft-aus-seilen` 1–5, `seile-noetig` 2–5, `seilweg-lesen` 1–5, `seilweg-berechnen` 1–5,
`hebel-weg` 1–5, `wippe-vorhersage`, `umhaengen`, `vier-rollen`, `vier-seile-vergleich`, `messung-unmoeglich`.
**Ohne die Seite gelöst:** `wippe-platz` 4 („doppelt so schwer, halb so weit“), `rolle-kraft` 3 (feste Rolle), `seile-noetig` 1,
`toms-rechnung`.

**Behoben:**
- `hebel`: „Hebelarm“ mit Formelzeichen a, „Kraftarm“ und „Lastarm“ werden definiert, bevor sie gebraucht werden; F₁, a₁ erklärt;
  „Platz 1,5“ mit Rechnung; „beide ganz nach außen“ → „gleich weit nach außen“ (beide starten auf Platz 4); Einheit von
  „Masse · Platz“ genannt; Satz, dass bei manchen Massen kein Platz passt.
- Rückmeldung `rolle-kraft`: Die Antwort „freies Ende vergessen“ bekam „Nicht jede Rolle halbiert“, die Antwort „kg statt N“
  den Hinweis zum freien Ende. Jetzt nennt die erste Rückmeldung beides, und eine viel zu kleine Antwort bekommt den
  kg-Hinweis.
- „Kraft · Weg“ stand schon auf `rollen-flaschenzug`, ohne dass die Seite es nutzt: Die Zeilen zeigt der Kraftwandler nur noch
  mit `zeigen: [arbeit]`, also auf `goldene-regel`. Gerundete Werte stehen mit „≈“ (vorher „600 N · 0,67 m = 400 N·m“).
- `seilweg-lesen`: Ziel-Beschriftung „0,6 m höher“ statt „0,6 m“ (man las sie als Höhe über dem Boden).
- Text für Bildschirmleser: „1 Seilstück“ statt „1 Seilstücke“.

**Rest mit Begründung:**

| Aufgabe | Warum sie bleibt |
|---|---|
| `wippe-platz` (Fälle mit einem Kind) | Ein Viertel der Fälle hat nur ein Kind links; „doppelt so schwer, halb so weit“ ist dort das Hebelgesetz selbst. Drei Viertel haben zwei Kinder links, dort scheiterte der Laie. |
| `rolle-kraft` (feste Rolle) | Die feste Rolle ändert die Kraft nicht; dass ein Laie das weiß, ist erwünscht. Die Fälle sind so gemischt, dass keine Faustregel öfter als 30 % passt. |
| `seile-noetig` 1 | Bei kleiner Last reicht ein Seil; der Fall gehört zur Mischung (sonst hieße die Faustregel „nie 1“). |
| `toms-rechnung` | Fehler finden mit Begründung; die richtige Option nennt die Hebelarme. Offen für eine spätere Runde. |

**Offen, nicht behoben (für eine spätere Runde gemeldet):** Hebel-Skala bei 360 px klein (Striche alle 0,1 m); feste Rolle im
Modus „schräg nach unten“: „Zugseil“ nah an der 3-m-Marke; die Erklärung „Tragende Seile zählen“ nimmt die lose Rolle und den
Flaschenzug vorweg, bevor man sie ausprobiert; `goldene-regel` wiederholt den Flaschenzug-Versuch der Seite davor.

### Kapitel von Sub-Agent B und D (fremder Laientest, je eine Seite, Klassen 7 und 9)

| Seite | Ohne die Seite falsch | Ohne die Seite gelöst |
|---|---|---|
| `geschwindigkeit/geschwindigkeit-berechnen` | `laeufer-vergleichen` 1–3, `zeit-im-tunnel` 1–3 (Zuglänge, Einheit), `weg-aus-v-und-t` 2–3 (km/h) | `weg-aus-v-und-t` 1 (schon m/s), `v-aus-km-und-min` 1–3, `umrechnen-fehler`, `lichtschranke-lesen` 1–3 |
| `darstellen/bewegungsdiagramme` | keine | alle |
| `fall-wurf/beschleunigung` | `beschleunigung-lesen` 1–3, `beschleunigung-berechnen` 1 und 3 (Vorzeichen), `beschleunigung-kmh` 1–3, `bremsen-beschleunigung` | `tempo-oder-aenderung` |
| `kraefte/kraft-darstellen` | keine | alle |
| `bewegung-kraft/kraefte-zusammensetzen` | keine | alle |
| `masse-gewicht/gewichtskraft-berechnen` | `gewichtskraft-ort` 2–3 (Federwaage mit kg-Skala), `masse-aus-kraft` 2–3, `lena-rechnet` geraten | `gewichtskraft-ort` 1, `masse-aus-kraft` 1, `ortsfaktor-bestimmen` 1–3 |

**Behoben:**
- `lichtschranke-lesen`: Ort der zweiten Schranke durch ihre Uhrzeit war immer richtig, weil der Körper bei 0 s am Ort 0
  losfuhr. Jetzt starten die Uhren 0,2 bis 1 s vor dem Losfahren (Text sagt es), ein dritter naiver Löser (Ort durch
  Uhrzeit) liegt ≥ 70 % falsch und hat eine eigene Rückmeldung.
- `geschwindigkeit-berechnen`: „Die Spur hat dir gezeigt“ ohne Spur auf der Seite → Verweis auf die Seite „Geschwindigkeit“;
  Tipp von `weg-aus-v-und-t` sagt nicht mehr „bringe in m/s“, wenn die Geschwindigkeit schon in m/s steht.
- `bewegungsdiagramme`: „Ort“ und „Δ“ erklärt; Rückmeldung mit fehlendem Wort („des v-t-Diagramms“); Text für
  Bildschirmleser nennt nicht mehr „m/s²“ (Begriff einer späteren Seite).
- `kraft-darstellen`: „wieder die Feder“ nennt die Seite; „Kästchen“ als Abstand der Striche erklärt (die Zeichnung hat
  Striche, kein Raster); Kraftmesser zum Ausprobieren: erst ablesen, dann mit dem Regler vergleichen.
- `gewichtskraft-berechnen`: Die Rückmeldung „Das ist die Masse der Kiste“ widersprach der Seite bei der Federwaage;
  jetzt neutral.
- 360 px (Skript über alle Seiten, 379 Funde): kleine Auswahl-Diagramme (`diagramm-zuordnen`, 294) mit mehr Rand und
  weniger Zahlen an den Achsen; Einheit „m“ an der Lichtschranken-Bahn (60); Angaben der Wurfbühne rechts oben statt
  über der Höhenskala (`fallzeit-bestimmen`, `landepunkt-vorhersagen`, 18).

**Rest mit Begründung (Kapitel von B und D):**

| Aufgaben | Warum sie bleiben |
|---|---|
| `bewegungsdiagramme` (`weg-ablesen`, `tempo-ablesen`, `diagramm-zuordnen`, `diagramm-geschichte`, `schnittpunkt`, `lena-waagerecht`) | Der Baustein ist „Bewegungsdiagramme darstellen und ablesen“. Wer Graphen aus der Mathematik lesen kann, hat ihn. Die Aufgaben verlangen jetzt die Strecke zwischen zwei Zeiten (nicht bis zur späteren) und das Tempo eines Abschnitts mitten in der Fahrt; die naiven Löser (Ort statt Strecke, s : t vom Ursprung) liegen je ≥ 70 % falsch. |
| `kraft-darstellen` (`pfeil-zeichnen`, `kraft-aus-pfeil`, `kraftmesser-ablesen`, `nullpunkt`, `angriffspunkt`) | Maßstab ist Dreisatz, Ablesen ist der Baustein. Die Fallen (Kästchen = Newton, Nullpunkt, Angriffspunkt an der Hand) fangen Kinder der Stufe, nicht einen Erwachsenen. |
| `kraefte-zusammensetzen` (`gesamtkraft-ablesen`, `fehlende-kraft`, `vierte-kraft`, `gesamtkraft-im-winkel`, `moegliche-gesamtkraft`) | Pfeile tragen keine Zahl mehr, Beträge nur über Länge und Maßstab, mehrere Kräfte je Seite; ein Laie mit Tauziehen-Logik und Pythagoras löst sie dennoch. Härter ginge es nur mit schrägen Kräften ohne rechten Winkel (Parallelogramm zeichnen statt rechnen); das braucht einen Umbau von `Kraefteplan` und ist für eine spätere Runde vorgemerkt. |
| `v-aus-km-und-min`, `weg-aus-v-und-t` 1, `ortsfaktor-bestimmen`, `tempo-oder-aenderung` | Je ein Teil der Fälle ist ohne Umrechnung; sie bleiben als Einstieg in der Mischung, sonst hieße die Faustregel „immer umrechnen“. |

**Folge-Issue:** Die Reste „ohne die Seite lösbar“ (Tauziehen mit schrägen Kräften, Diagramme, Kraft darstellen) und die
übrigen offenen Punkte stehen in https://github.com/lernapps/physik-bewegung-kraft/issues/5.

**Offen (für eine spätere Runde, behoben nach dem Checkpoint: Zug-Beschriftung, Beschleunigungsbühne, Kraftmesser-Skala):** Bühnen-Beschriftung „Zug 8 N“ nahe an Zeitmarken (`klotz-ausprobieren`,
`zug-ausprobieren`, 6 Funde); bei „Antrieb“ 1, 2, 4 N liegen die Punkte der Beschleunigungs-Bühne gleich (nur die Zahlen
ändern sich); Kraftmesser auf `gewichtskraft-berechnen` ohne Skala.

### Fachcheck der umgebauten Kapitel (fremder Sub-Agent, nach dem Checkpoint „Veröffentlichen“)

Geprüft: alle 15 Seiten von `geschwindigkeit`, `darstellen`, `fall-wurf`, `kraefte`, `umformen`; je Übung mindestens 5 Aufgaben
nachgerechnet (Flaschenzug: freies Ende nach unten trägt nicht, nach oben von der losen Rolle trägt mit, Umlenkrolle zählt
nicht – alle Aufbauten richtig; `rolle-kraft`, `zugkraft-aus-seilen`, `seilweg-lesen` je 12 Aufgaben, Hebel und Wippe 12).

**Behoben:**
- `diagramm-geschichte`: Bei einer s-t-Kurve, die aus dem Stand schneller wird, galt „am Schluss schneller als am Anfang“
  als falsch, obwohl wahr. Die Aussagen „schneller/langsamer am Schluss“ vergleichen jetzt das Tempo am Ende des letzten
  Abschnitts mit dem am Anfang, auch bei beschleunigten Abschnitten.
- `landepunkt-vorhersagen`: Fallzeiten von genau 1 s (Erde 5 m, Mars 1,85 m) ließen „Weite = Tempo“ zufällig gelten; ersetzt
  durch 7,2 m (Erde) und 7,4 m (Mars).
- Flaschenzug-Rückmeldungen: Der Hinweis „freies Ende nach oben trägt mit“ kommt nur noch, wenn zu wenige Seile gezählt
  wurden (Kraft zu groß, Seilweg zu kurz); „Rollen gezählt“ nennt keine feste Rolle mehr, wo keine ist.
- `reibung`: „Ein schwerer Körper … wird darum stärker gebremst“ → größere Reibungskraft, aber kein kürzerer Bremsweg.
- `kraftmesser-ablesen`: „die Kraft des Körpers“ → „Mit welcher Kraft zieht der Körper am Kraftmesser?“ (eine Kraft steckt
  nicht im Körper).
- `weg-aus-v-und-t`: „Radfahrer mit 12 oder 15 m/s über Minuten“ → Motorroller.

**Offen (Folge-Issue #5):** `aenderung-erkennen` 25 und 33: Beim Bremsen steht der letzte Punkt beim Stillstand (3,67 s),
nicht bei einem Blitz.
